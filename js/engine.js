import { SETTINGS } from "./config.js";
import { MEMORIES } from "./data/memories.js";

// Temporary test note for Phase 2 so clue matching can be verified before Phase 4 (Notes).
const PHASE2_TEST_NOTE = "ember";

let state = createInitialState();

function createInitialState() {
  return {
    version: 1,
    phase: "title",
    loop: 1,
    memories: MEMORIES.map(memory => ({ ...memory, keywords: [...memory.keywords], spent: false })),
    notes: [PHASE2_TEST_NOTE],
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

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findCurrentSetting() {
  return SETTINGS.find(setting => setting.id === state.currentSetting) ?? null;
}

export function getState() {
  return state;
}

export function startNewGame() {
  state = createInitialState();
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
  return true;
}

export function getCurrentGate() {
  const setting = findCurrentSetting();
  if (!setting) return null;
  return setting.gates[state.gateIndex] ?? null;
}

export function corruptNote(note, memories = state.memories) {
  let out = note;
  for (const mem of memories.filter(m => m.spent)) {
    for (const word of mem.keywords) {
      // Word boundaries prevent partial matches like "rain" corrupting "train".
      const re = new RegExp(`\\b${escapeRegExp(word)}\\b`, "gi");
      out = out.replace(re, match => "█".repeat(match.length));
    }
  }
  return out;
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

  return state;
}

export function confirmResult() {
  state.showSpendWarning = false;

  // Phase 2 has no Note or Hub screens yet, so Continue loops back to gate 1 for testing.
  if (state.lastResult === "success") {
    startNewGame();
    enterSetting(SETTINGS[0].id);
    return state;
  }

  state.gateIndex = 0;
  state.phase = "scene";
  state.lastResult = null;
  state.lastText = "";
  return state;
}
