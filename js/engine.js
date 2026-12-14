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

const STATE_VERSION = 2;
const ACCEPTED_SAVE_VERSIONS = [1, STATE_VERSION];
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
    ending: null,
    discoveredClues: [],
    inspectedObjects: [],
    selectedObjectId: null
  };
}

function uniqueStrings(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    if (typeof item === "string" && item.length > 0 && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

function isMemorySpent(cardId, memories = state.memories) {
  if (!cardId) return false;
  return memories.some(memory => memory.id === cardId && memory.spent);
}

function collectAllClueEntries() {
  const entries = [];
  for (const setting of SETTINGS) {
    const rooms = setting.exploration?.rooms;
    if (!rooms || typeof rooms !== "object") continue;
    for (const room of Object.values(rooms)) {
      for (const obj of room.objects ?? []) {
        if (!obj.clue) continue;
        entries.push({
          clue: obj.clue,
          object: obj,
          setting
        });
      }
    }
  }
  return entries;
}

function resolveClueView(clue, memories = state.memories) {
  const shift = clue.memoryShift;
  const shifted = Boolean(shift && isMemorySpent(shift.cardId, memories));
  return {
    id: clue.id,
    title: shifted && shift.title ? shift.title : clue.title,
    summary: shifted && shift.summary ? shift.summary : clue.summary,
    mysteryId: clue.mysteryId ?? null,
    memoryAltered: shifted
  };
}

function resolveObjectView(object, memories = state.memories) {
  const shift = object.memoryShift;
  const objectShifted = Boolean(shift && isMemorySpent(shift.cardId, memories));
  const resolvedClue = object.clue ? resolveClueView(object.clue, memories) : null;
  return {
    id: object.id,
    name: object.name,
    icon: object.icon,
    description: objectShifted && shift.description ? shift.description : object.description,
    hiddenInfo: objectShifted && shift.hiddenInfo !== undefined
      ? shift.hiddenInfo
      : (object.hiddenInfo ?? ""),
    memoryAltered: objectShifted || Boolean(resolvedClue?.memoryAltered),
    clue: resolvedClue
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
    ending: typeof saved.ending === "string" ? saved.ending : null,
    discoveredClues: uniqueStrings(saved.discoveredClues),
    inspectedObjects: uniqueStrings(saved.inspectedObjects),
    selectedObjectId: typeof saved.selectedObjectId === "string" ? saved.selectedObjectId : null
  };
}

export function loadGame(storage) {
  const result = loadState(STATE_VERSION, storage, { acceptedVersions: ACCEPTED_SAVE_VERSIONS });
  if (result.state) {
    state = hydrateState(result.state);
    // Persist migrated v1 saves in the current schema so future loads stay up to date.
    if (result.state.version !== STATE_VERSION) {
      saveGame(storage);
    }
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
  state.selectedObjectId = null;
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
    state.selectedObjectId = null;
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
    state.selectedObjectId = null;
  } else {
    state.gateIndex += 1;
    state.phase = "scene";
    state.lastResult = null;
    state.lastText = gate.pass;
    state.selectedObjectId = null;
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
  state.selectedObjectId = null;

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
  state.selectedObjectId = null;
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
  state.selectedObjectId = null;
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

export function getCurrentRoom() {
  const setting = findCurrentSetting();
  const gate = getCurrentGate();
  if (!setting || !gate) return null;
  const room = setting.exploration?.rooms?.[gate.id];
  if (!room || !Array.isArray(room.objects) || room.objects.length === 0) {
    return null;
  }

  return {
    gateId: gate.id,
    name: room.name,
    objects: room.objects.map(obj => ({
      id: obj.id,
      name: obj.name,
      icon: obj.icon,
      inspected: state.inspectedObjects.includes(obj.id),
      hasClue: Boolean(obj.clue),
      clueDiscovered: Boolean(obj.clue && state.discoveredClues.includes(obj.clue.id)),
      selected: state.selectedObjectId === obj.id
    }))
  };
}

export function getInspectedObjectDetail(objectId = state.selectedObjectId) {
  if (!objectId) return null;
  const setting = findCurrentSetting();
  const gate = getCurrentGate();
  if (!setting || !gate) return null;
  const room = setting.exploration?.rooms?.[gate.id];
  const rawObject = room?.objects?.find(obj => obj.id === objectId) ?? null;
  if (!rawObject) return null;

  return {
    ...resolveObjectView(rawObject, state.memories),
    inspected: state.inspectedObjects.includes(rawObject.id),
    clueDiscovered: Boolean(rawObject.clue && state.discoveredClues.includes(rawObject.clue.id))
  };
}

export function inspectObject(objectId) {
  if (state.phase !== "scene") {
    return { inspected: false, objectId: null, newlyDiscoveredClue: null };
  }
  const setting = findCurrentSetting();
  const gate = getCurrentGate();
  const room = setting?.exploration?.rooms?.[gate?.id];
  const rawObject = room?.objects?.find(obj => obj.id === objectId) ?? null;
  if (!rawObject) {
    return { inspected: false, objectId: null, newlyDiscoveredClue: null };
  }

  state.selectedObjectId = rawObject.id;
  if (!state.inspectedObjects.includes(rawObject.id)) {
    state.inspectedObjects.push(rawObject.id);
  }

  let newlyDiscoveredClue = null;
  if (rawObject.clue && !state.discoveredClues.includes(rawObject.clue.id)) {
    state.discoveredClues.push(rawObject.clue.id);
    newlyDiscoveredClue = resolveClueView(rawObject.clue, state.memories);
  }

  saveGame();
  return {
    inspected: true,
    objectId: rawObject.id,
    newlyDiscoveredClue
  };
}

export function closeObjectInspection() {
  if (state.selectedObjectId === null) return false;
  state.selectedObjectId = null;
  saveGame();
  return true;
}

export function getDiscoveredClues() {
  const discoveredSet = new Set(state.discoveredClues);
  const allEntries = collectAllClueEntries();
  const byId = new Map(allEntries.map(entry => [entry.clue.id, entry]));

  const clues = [];
  for (const clueId of state.discoveredClues) {
    if (!discoveredSet.has(clueId)) continue;
    const entry = byId.get(clueId);
    if (!entry) continue;
    const resolved = resolveClueView(entry.clue, state.memories);
    clues.push({
      ...resolved,
      settingId: entry.setting.id,
      settingTitle: entry.setting.title,
      settingTheme: entry.setting.theme,
      settingIcon: entry.setting.door.icon,
      objectName: entry.object.name
    });
  }
  return clues;
}

export function getJournalData() {
  const allClueEntries = collectAllClueEntries();
  const discoveredSet = new Set(state.discoveredClues);
  const clues = getDiscoveredClues();
  const notes = state.notes.map((raw, index) => ({
    loop: index + 1,
    text: corruptNote(raw, state.memories),
    isEmpty: raw.trim().length === 0
  }));

  const unresolvedMysteries = [];
  const resolvedMysteries = [];

  for (const setting of SETTINGS) {
    const mysteries = setting.exploration?.mysteries ?? [];
    for (const mystery of mysteries) {
      const clueIds = Array.isArray(mystery.clueIds) ? mystery.clueIds : [];
      const foundCount = clueIds.filter(id => discoveredSet.has(id)).length;
      const isResolved = clueIds.length > 0 && foundCount >= clueIds.length;
      const entry = {
        id: mystery.id,
        title: mystery.title,
        prompt: mystery.prompt,
        resolution: mystery.resolution ?? "",
        settingId: setting.id,
        settingTitle: setting.title,
        settingTheme: setting.theme,
        settingIcon: setting.door.icon,
        foundCount,
        totalCount: clueIds.length,
        resolved: isResolved
      };
      if (isResolved) {
        resolvedMysteries.push(entry);
      } else {
        unresolvedMysteries.push(entry);
      }
    }
  }

  return {
    clues,
    totalClues: allClueEntries.length,
    notes,
    unresolvedMysteries,
    resolvedMysteries
  };
}
