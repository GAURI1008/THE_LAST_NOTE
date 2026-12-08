import {
  KEEP_THRESHOLD,
  MAX_LOOPS,
  NOTE_MAX_CHARS,
  SECRET_MIN_NOTES,
  SECRET_WORD,
  SETTINGS
} from "./config.js";
import { MEMORIES } from "./data/memories.js";
import { clampNoteText, corruptNote as applyNoteCorruption } from "./notes.js";
import { clearSave, loadState, saveState } from "./storage.js";

const STATE_VERSION = 1;
const VALID_PHASES = new Set(["hub", "scene", "result", "note", "final", "ending"]);

let state = createInitialState();
let hasWarnedStorage = false;
let storageWarningPending = false;

function createInitialState() {
  return {
    version: STATE_VERSION,
    phase: "hub",
    loop: 1,
    memories: MEMORIES.map(memory => ({ ...memory, keywords: [...memory.keywords], spent: false })),
    notes: [],
    completed: [],
    fragments: [],
    currentSetting: null,
    gateIndex: 0,
    lastResult: null,
    lastText: "",
    warnedAboutSpending: false,
    showSpendWarning: false,
    ending: null
  };
}

function findCurrentSetting() {
  return SETTINGS.find(setting => setting.id === state.currentSetting) ?? null;
}

export function getState() {
  return state;
}

export function saveGame(storage) {
  const result = saveState(state, storage);
  if (!result.ok && !hasWarnedStorage) {
    hasWarnedStorage = true;
    storageWarningPending = true;
  }
  return result.ok;
}

export function consumeStorageWarning() {
  if (!storageWarningPending) return false;
  storageWarningPending = false;
  return true;
}

function hydrateState(saved) {
  const base = createInitialState();
  const savedMemories = new Map(
    Array.isArray(saved.memories) ? saved.memories.map(m => [m.id, Boolean(m.spent)]) : []
  );

  return {
    ...base,
    version: STATE_VERSION,
    phase: VALID_PHASES.has(saved.phase) ? saved.phase : "hub",
    loop: Number.isInteger(saved.loop) && saved.loop >= 1 ? saved.loop : 1,
    memories: base.memories.map(m => ({
      ...m,
      spent: savedMemories.get(m.id) ?? false
    })),
    notes: Array.isArray(saved.notes) ? saved.notes.map(n => String(n)) : [],
    completed: Array.isArray(saved.completed) ? saved.completed.filter(id => typeof id === "string") : [],
    fragments: Array.isArray(saved.fragments) ? saved.fragments.filter(f => typeof f === "string") : [],
    currentSetting: typeof saved.currentSetting === "string" ? saved.currentSetting : null,
    gateIndex: Number.isInteger(saved.gateIndex) && saved.gateIndex >= 0 ? saved.gateIndex : 0,
    lastResult: saved.lastResult === "success" || saved.lastResult === "fail" ? saved.lastResult : null,
    lastText: typeof saved.lastText === "string" ? saved.lastText : "",
    warnedAboutSpending: Boolean(saved.warnedAboutSpending),
    showSpendWarning: Boolean(saved.showSpendWarning),
    ending: typeof saved.ending === "string" ? saved.ending : null
  };
}

export function loadGame(storage) {
  const result = loadState(STATE_VERSION, storage);
  if (result.state) {
    state = hydrateState(result.state);
    return true;
  }
  state = createInitialState();
  return false;
}

export function startNewGame(storage) {
  state = createInitialState();
  clearSave(storage);
  return state;
}

export function enterSetting(settingId) {
  const setting = SETTINGS.find(item => item.id === settingId);
  if (!setting || state.completed.includes(settingId)) {
    return false;
  }
  state.currentSetting = settingId;
  state.gateIndex = 0;
  state.phase = "scene";
  state.lastResult = null;
  state.lastText = "";
  state.showSpendWarning = false;
  saveGame();
  return true;
}

export function getCurrentGate() {
  const setting = findCurrentSetting();
  if (!setting) return null;
  return setting.gates[state.gateIndex] ?? null;
}

export function corruptNote(note, memories = state.memories) {
  return applyNoteCorruption(note, memories);
}

export function latestNoteCorrupted() {
  const latest = state.notes[state.notes.length - 1] ?? "";
  return corruptNote(latest, state.memories);
}

export function unspentCount() {
  return state.memories.filter(m => !m.spent).length;
}

export function getGateChoices() {
  const gate = getCurrentGate();
  if (!gate) return [];

  const choices = [];

  for (const cardId of gate.spend.cards) {
    const card = state.memories.find(m => m.id === cardId);
    if (!card || card.spent) continue;
    const label = gate.spend.lines?.[cardId] ?? `Spend "${card.text}" to get through`;
    choices.push({
      kind: "spend",
      id: `spend:${cardId}`,
      label,
      cardId
    });
  }

  const noteText = latestNoteCorrupted();
  if (gate.clue && new RegExp(gate.clue.pattern, "i").test(noteText)) {
    choices.push({
      kind: "clue",
      id: "clue",
      label: gate.clue.label
    });
  }

  choices.push({
    kind: "try",
    id: "try",
    label: gate.tryLabel
  });

  return choices;
}

export function chooseOption(choiceId) {
  const setting = findCurrentSetting();
  const gate = getCurrentGate();
  if (!setting || !gate) return state;

  state.showSpendWarning = false;

  if (choiceId === "try") {
    state.phase = "result";
    state.lastResult = "fail";
    state.lastText = gate.fail.text;
    saveGame();
    return state;
  }

  let validPass = choiceId === "clue";

  if (choiceId.startsWith("spend:")) {
    const cardId = choiceId.slice("spend:".length);
    const card = state.memories.find(m => m.id === cardId && !m.spent);
    if (card && gate.spend.cards.includes(cardId)) {
      card.spent = true;
      validPass = true;
      if (!state.warnedAboutSpending) {
        state.warnedAboutSpending = true;
        state.showSpendWarning = true;
      }
    }
  }

  if (!validPass) return state;

  const isLastGate = state.gateIndex >= setting.gates.length - 1;
  if (isLastGate) {
    if (!state.completed.includes(setting.id)) {
      state.completed.push(setting.id);
      state.fragments.push(setting.success.fragment);
    }
    state.phase = "result";
    state.lastResult = "success";
    state.lastText = setting.success.text;
  } else {
    state.gateIndex += 1;
    state.phase = "scene";
    state.lastResult = null;
    state.lastText = gate.pass;
  }

  saveGame();
  return state;
}

export function confirmResult() {
  state.showSpendWarning = false;
  state.phase = "note";
  saveGame();
  return state;
}

export function submitNote(text) {
  state.notes.push(clampNoteText(text, NOTE_MAX_CHARS));
  state.loop += 1;
  state.currentSetting = null;
  state.gateIndex = 0;
  state.lastResult = null;
  state.lastText = "";
  state.showSpendWarning = false;

  // Check fragments before the loop cap so completing the final setting on loop === MAX_LOOPS still unlocks the final door.
  if (state.completed.length === SETTINGS.length) {
    state.phase = "hub";
  } else if (state.loop > MAX_LOOPS) {
    state.ending = "fade";
    state.phase = "ending";
  } else {
    state.phase = "hub";
  }

  saveGame();
  return state;
}

export function isFinalDoorUnlocked() {
  return state.completed.length === SETTINGS.length;
}

export function enterFinalDoor() {
  if (!isFinalDoorUnlocked()) {
    return false;
  }
  state.phase = "final";
  saveGame();
  return true;
}

export function pickEnding(targetState, finalChoice) {
  const unspent = targetState.memories.filter(m => !m.spent).length;
  if (finalChoice === "remember" && unspent >= KEEP_THRESHOLD) {
    const hits = targetState.notes.filter(n => n.toLowerCase().includes(SECRET_WORD)).length;
    return hits >= SECRET_MIN_NOTES ? "secret" : "keep";
  }
  return "letgo";
}

export function chooseEnding(finalChoice) {
  if (state.phase !== "final") {
    return state;
  }
  state.ending = pickEnding(state, finalChoice);
  state.phase = "ending";
  saveGame();
  return state;
}

export function debugSpendAllCards() {
  for (const memory of state.memories) {
    memory.spent = true;
  }
  saveGame();
  return state;
}

export function debugCompleteCurrentSetting() {
  const setting = findCurrentSetting();
  if (!setting) return false;
  if (!state.completed.includes(setting.id)) {
    state.completed.push(setting.id);
    state.fragments.push(setting.success.fragment);
  }
  state.currentSetting = null;
  state.gateIndex = 0;
  state.lastResult = null;
  state.lastText = "";
  state.showSpendWarning = false;
  state.phase = "hub";
  saveGame();
  return true;
}

export function debugSkipToFinalDoor() {
  for (const setting of SETTINGS) {
    if (!state.completed.includes(setting.id)) {
      state.completed.push(setting.id);
      state.fragments.push(setting.success.fragment);
    }
  }
  state.currentSetting = null;
  state.gateIndex = 0;
  state.lastResult = null;
  state.lastText = "";
  state.showSpendWarning = false;
  state.ending = null;
  state.phase = "final";
  saveGame();
  return state;
}

export function debugSetLoop(loopNumber) {
  const parsed = Number.parseInt(loopNumber, 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return false;
  }
  state.loop = parsed;
  saveGame();
  return true;
}

export function debugClearSave(storage) {
  return clearSave(storage);
}
