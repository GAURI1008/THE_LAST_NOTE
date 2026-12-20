import {
  AWAKENING_MIN_FRAGMENTS,
  AWAKENING_MIN_MYSTERIES,
  AWAKENING_MIN_TRUST_TOTAL,
  KEEP_THRESHOLD,
  MAX_LOOPS,
  NOTE_MAX_CHARS,
  SECRET_MIN_NOTES,
  SECRET_WORD,
  SETTINGS,
  TRUST_MAX,
  TRUST_MIN
} from "./config.js";
import { CHARACTERS } from "./data/characters.js";
import {
  ENDING_CONSEQUENCES,
  ENDING_VARIATIONS,
  ENDINGS,
  FINAL_REFLECTIONS,
  RECONSTRUCTION_ROOM
} from "./data/endings.js";
import { MEMORY_FRAGMENTS } from "./data/fragments.js";
import { MEMORIES } from "./data/memories.js";
import { clampNoteText, corruptNote as applyNoteCorruption } from "./notes.js";
import { clearSave, loadState, saveState } from "./storage.js";

const STATE_VERSION = 3;
const ACCEPTED_SAVE_VERSIONS = [1, 2, STATE_VERSION];
const VALID_PHASES = new Set(["hub", "scene", "result", "note", "final", "ending"]);
const CHARACTER_IDS = Object.keys(CHARACTERS);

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
    selectedObjectId: null,
    solvedPuzzles: {},
    puzzleAttempts: {},
    puzzleFeedback: null,
    choices: {},
    relationships: Object.fromEntries(CHARACTER_IDS.map(id => [id, 0])),
    dialogueHistory: {},
    discoveredFragments: [],
    visitedSettings: [],
    reconstructionVisited: [],
    activeReconstructionNodeId: null,
    objectInteractions: {},
    clueConnections: []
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

function clampTrust(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(TRUST_MIN, Math.min(TRUST_MAX, Math.round(value)));
}

function adjustTrust(characterId, delta) {
  if (!characterId || !CHARACTERS[characterId] || !Number.isFinite(delta) || delta === 0) return;
  const current = state.relationships[characterId] ?? 0;
  state.relationships[characterId] = clampTrust(current + delta);
}

export function evaluateCondition(condition, targetState = state) {
  if (!condition || typeof condition !== "object") return false;
  if (condition.visitedSetting && !(targetState.visitedSettings ?? []).includes(condition.visitedSetting)) {
    return false;
  }
  if (condition.completedSetting && !(targetState.completed ?? []).includes(condition.completedSetting)) {
    return false;
  }
  if (condition.choice) {
    const actual = targetState.choices?.[condition.choice.key];
    if (actual !== condition.choice.value) return false;
  }
  if (condition.clueId && !(targetState.discoveredClues ?? []).includes(condition.clueId)) {
    return false;
  }
  if (condition.interaction) {
    const actions = targetState.objectInteractions?.[condition.interaction.objectId] ?? [];
    if (!actions.includes(condition.interaction.actionId)) return false;
  }
  if (condition.memorySpent && !isMemorySpent(condition.memorySpent, targetState.memories)) {
    return false;
  }
  if (condition.memoryKept && isMemorySpent(condition.memoryKept, targetState.memories)) {
    return false;
  }
  if (condition.minTrust) {
    const score = targetState.relationships?.[condition.minTrust.characterId] ?? 0;
    if (score < condition.minTrust.value) return false;
  }
  if (condition.maxTrust) {
    const score = targetState.relationships?.[condition.maxTrust.characterId] ?? 0;
    if (score > condition.maxTrust.value) return false;
  }
  return true;
}

function resolveFragmentView(fragment, targetState = state) {
  if (!fragment) return null;
  const shift = fragment.memoryShift;
  const memoryAltered = Boolean(shift && isMemorySpent(shift.cardId, targetState.memories));
  const requiredClues = Array.isArray(fragment.clarifiedByClues) ? fragment.clarifiedByClues : [];
  const discoveredSet = new Set(targetState.discoveredClues ?? []);
  const foundClues = requiredClues.filter(id => discoveredSet.has(id)).length;
  const clarified = requiredClues.length > 0 && foundClues >= requiredClues.length;

  let text = fragment.text;
  if (memoryAltered && shift.text) {
    text = shift.text;
  } else if (clarified && fragment.clearText) {
    text = fragment.clearText;
  }

  return {
    id: fragment.id,
    settingId: fragment.settingId,
    kind: fragment.kind,
    icon: fragment.icon,
    title: fragment.title,
    sourceLabel: fragment.sourceLabel,
    text,
    clarified: clarified && !memoryAltered,
    memoryAltered,
    foundClues,
    totalClues: requiredClues.length
  };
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
  const crossNotes = (object.crossLocationNotes ?? [])
    .filter(entry => evaluateCondition(entry.condition, state))
    .map(entry => entry.text);
  const rawFragment = object.fragmentId ? MEMORY_FRAGMENTS[object.fragmentId] ?? null : null;
  const resolvedFragment = rawFragment ? resolveFragmentView(rawFragment, state) : null;

  // Clue shifts let discovering one clue change how you read another object in the scene.
  const activeClueShifts = (object.clueShifts ?? []).filter(entry => {
    if (entry.requiresClueId && !(state.discoveredClues ?? []).includes(entry.requiresClueId)) {
      return false;
    }
    if (entry.condition && !evaluateCondition(entry.condition, state)) {
      return false;
    }
    return true;
  });
  const latestClueShift = activeClueShifts[activeClueShifts.length - 1] ?? null;

  const baseDescription = objectShifted && shift.description
    ? shift.description
    : (latestClueShift?.description ?? object.description);
  const baseHiddenInfo = objectShifted && shift.hiddenInfo !== undefined
    ? shift.hiddenInfo
    : (latestClueShift?.hiddenInfo ?? object.hiddenInfo ?? "");

  const performedIds = new Set(state.objectInteractions?.[object.id] ?? []);
  const actions = (object.interactions ?? []).map(action => {
    const completed = performedIds.has(action.id);
    const actionShift = action.memoryShift;
    const actionMemoryAltered = Boolean(actionShift && isMemorySpent(actionShift.cardId, memories));
    return {
      id: action.id,
      label: action.label,
      doneLabel: action.doneLabel ?? action.label,
      completed,
      audioCue: action.audioCue ?? "inspect",
      resultText: actionMemoryAltered && actionShift.resultText
        ? actionShift.resultText
        : (action.resultText ?? ""),
      handwritingNote: actionMemoryAltered && actionShift.handwritingNote !== undefined
        ? actionShift.handwritingNote
        : (action.handwritingNote ?? ""),
      photoCaption: action.photoCaption ?? "",
      contradiction: action.contradiction ?? ""
    };
  });

  return {
    id: object.id,
    name: object.name,
    icon: object.icon,
    description: baseDescription,
    hiddenInfo: baseHiddenInfo,
    memoryAltered: objectShifted || Boolean(resolvedClue?.memoryAltered),
    clueShifted: Boolean(latestClueShift && !objectShifted),
    clueShiftLabel: latestClueShift?.label ?? "",
    clue: resolvedClue,
    crossLocationNotes: crossNotes,
    fragment: resolvedFragment,
    closeup: object.closeup ? { ...object.closeup } : null,
    actions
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

function sanitizeSolvedPuzzles(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  for (const [puzzleId, entry] of Object.entries(raw)) {
    if (typeof puzzleId !== "string" || !entry || typeof entry !== "object") continue;
    if (entry.solved !== true) continue;
    out[puzzleId] = {
      solved: true,
      attemptId: typeof entry.attemptId === "string" ? entry.attemptId : "",
      decisionId: typeof entry.decisionId === "string" ? entry.decisionId : null,
      memoryAltered: Boolean(entry.memoryAltered)
    };
  }
  return out;
}

function sanitizePuzzleAttempts(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  for (const [puzzleId, count] of Object.entries(raw)) {
    if (typeof puzzleId === "string" && Number.isInteger(count) && count >= 0) {
      out[puzzleId] = count;
    }
  }
  return out;
}

function sanitizeChoices(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof key === "string" && key.length > 0 && typeof value === "string" && value.length > 0) {
      out[key] = value;
    }
  }
  return out;
}

function sanitizeRelationships(raw) {
  const out = Object.fromEntries(CHARACTER_IDS.map(id => [id, 0]));
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const id of CHARACTER_IDS) {
    if (typeof raw[id] === "number" && Number.isFinite(raw[id])) {
      out[id] = clampTrust(raw[id]);
    }
  }
  return out;
}

function sanitizeDialogueHistory(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  for (const [dialogueId, entry] of Object.entries(raw)) {
    if (typeof dialogueId !== "string" || !entry || typeof entry !== "object") continue;
    out[dialogueId] = {
      askedTopics: uniqueStrings(entry.askedTopics),
      lastTopicId: typeof entry.lastTopicId === "string" ? entry.lastTopicId : null
    };
  }
  return out;
}

function sanitizeObjectInteractions(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out = {};
  for (const [objectId, actions] of Object.entries(raw)) {
    if (typeof objectId !== "string" || objectId.length === 0) continue;
    const clean = uniqueStrings(actions);
    if (clean.length > 0) {
      out[objectId] = clean;
    }
  }
  return out;
}

function hydrateState(saved) {
  const base = createInitialState();
  const validSettingIds = new Set(SETTINGS.map(s => s.id));
  const savedMemories = new Map(
    Array.isArray(saved.memories) ? saved.memories.map(m => [m.id, Boolean(m.spent)]) : []
  );
  const completed = uniqueStrings(saved.completed).filter(id => validSettingIds.has(id));
  const rawSetting = typeof saved.currentSetting === "string" && validSettingIds.has(saved.currentSetting)
    ? saved.currentSetting
    : null;
  const settingObj = rawSetting ? SETTINGS.find(s => s.id === rawSetting) ?? null : null;
  const maxGateIdx = settingObj ? Math.max(0, settingObj.gates.length - 1) : 0;
  const rawGateIndex = Number.isInteger(saved.gateIndex) && saved.gateIndex >= 0
    ? Math.min(saved.gateIndex, maxGateIdx)
    : 0;

  let phase = VALID_PHASES.has(saved.phase) ? saved.phase : "hub";
  // Guard against a save pointing to a setting phase without a valid setting or an ending phase without an ending.
  if ((phase === "scene" || phase === "result" || phase === "note") && !settingObj) {
    phase = "hub";
  }
  if (phase === "ending" && (typeof saved.ending !== "string" || !ENDINGS[saved.ending])) {
    phase = "hub";
  }
  if (phase === "final" && completed.length < SETTINGS.length) {
    phase = "hub";
  }

  const visitedSeed = uniqueStrings([
    ...(Array.isArray(saved.visitedSettings) ? saved.visitedSettings : []),
    ...completed,
    ...(rawSetting ? [rawSetting] : [])
  ]).filter(id => validSettingIds.has(id));

  return {
    ...base,
    version: STATE_VERSION,
    phase,
    loop: Number.isInteger(saved.loop) && saved.loop >= 1 ? saved.loop : 1,
    memories: base.memories.map(m => ({
      ...m,
      spent: savedMemories.get(m.id) ?? false
    })),
    notes: Array.isArray(saved.notes) ? saved.notes.map(n => String(n)) : [],
    completed,
    fragments: Array.isArray(saved.fragments) ? saved.fragments.filter(f => typeof f === "string") : [],
    currentSetting: rawSetting,
    gateIndex: rawGateIndex,
    lastResult: saved.lastResult === "success" || saved.lastResult === "fail" ? saved.lastResult : null,
    lastText: typeof saved.lastText === "string" ? saved.lastText : "",
    warnedAboutSpending: Boolean(saved.warnedAboutSpending),
    showSpendWarning: Boolean(saved.showSpendWarning),
    ending: typeof saved.ending === "string" && ENDINGS[saved.ending] ? saved.ending : null,
    discoveredClues: uniqueStrings(saved.discoveredClues),
    inspectedObjects: uniqueStrings(saved.inspectedObjects),
    selectedObjectId: typeof saved.selectedObjectId === "string" ? saved.selectedObjectId : null,
    solvedPuzzles: sanitizeSolvedPuzzles(saved.solvedPuzzles),
    puzzleAttempts: sanitizePuzzleAttempts(saved.puzzleAttempts),
    puzzleFeedback: null,
    choices: sanitizeChoices(saved.choices),
    relationships: sanitizeRelationships(saved.relationships),
    dialogueHistory: sanitizeDialogueHistory(saved.dialogueHistory),
    discoveredFragments: uniqueStrings(saved.discoveredFragments),
    visitedSettings: visitedSeed,
    reconstructionVisited: uniqueStrings(saved.reconstructionVisited),
    activeReconstructionNodeId: typeof saved.activeReconstructionNodeId === "string" ? saved.activeReconstructionNodeId : null,
    objectInteractions: sanitizeObjectInteractions(saved.objectInteractions),
    clueConnections: uniqueStrings(saved.clueConnections)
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
  if (!state.visitedSettings.includes(settingId)) {
    state.visitedSettings.push(settingId);
  }
  state.gateIndex = 0;
  state.phase = "scene";
  state.lastResult = null;
  state.lastText = "";
  state.showSpendWarning = false;
  state.selectedObjectId = null;
  state.puzzleFeedback = null;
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

export function getActiveGateConsequences() {
  const gate = getCurrentGate();
  if (!gate || !gate.consequences || typeof gate.consequences !== "object") {
    return { sceneNotes: [], bonusChoices: [] };
  }

  const sceneNotes = [];
  const bonusChoices = [];

  for (const [choiceKey, branches] of Object.entries(gate.consequences)) {
    const chosenValue = state.choices[choiceKey];
    if (!chosenValue || !branches || typeof branches !== "object") continue;
    const branch = branches[chosenValue];
    if (!branch) continue;
    if (branch.sceneNote) {
      sceneNotes.push(branch.sceneNote);
    }
    if (branch.bonusChoice && branch.bonusChoice.id && branch.bonusChoice.label) {
      bonusChoices.push({
        id: branch.bonusChoice.id,
        label: branch.bonusChoice.label,
        badge: branch.bonusChoice.badge ?? "Choice",
        pass: branch.bonusChoice.pass ?? gate.pass
      });
    }
  }

  return { sceneNotes, bonusChoices };
}

export function getGateChoices() {
  const gate = getCurrentGate();
  if (!gate) return [];

  const choices = [];

  const { bonusChoices } = getActiveGateConsequences();
  for (const bonus of bonusChoices) {
    choices.push({
      kind: "consequence",
      id: bonus.id,
      label: bonus.label,
      badge: bonus.badge
    });
  }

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
    state.puzzleFeedback = null;
    saveGame();
    return state;
  }

  let validPass = choiceId === "clue";
  let passText = gate.pass;

  if (!validPass) {
    const { bonusChoices } = getActiveGateConsequences();
    const matchedBonus = bonusChoices.find(item => item.id === choiceId);
    if (matchedBonus) {
      validPass = true;
      passText = matchedBonus.pass ?? gate.pass;
    }
  }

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
    state.puzzleFeedback = null;
  } else {
    state.gateIndex += 1;
    state.phase = "scene";
    state.lastResult = null;
    state.lastText = passText;
    state.selectedObjectId = null;
    state.puzzleFeedback = null;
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
  state.puzzleFeedback = null;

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

function countResolvedMysteries(targetState = state) {
  const discoveredSet = new Set(targetState.discoveredClues ?? []);
  let count = 0;
  for (const setting of SETTINGS) {
    for (const mystery of setting.exploration?.mysteries ?? []) {
      const clueIds = Array.isArray(mystery.clueIds) ? mystery.clueIds : [];
      if (clueIds.length > 0 && clueIds.every(id => discoveredSet.has(id))) {
        count += 1;
      }
    }
  }
  return count;
}

function getTotalPositiveTrust(targetState = state) {
  const rels = targetState.relationships ?? {};
  let total = 0;
  for (const id of CHARACTER_IDS) {
    const score = rels[id] ?? 0;
    if (score > 0) total += score;
  }
  return total;
}

export function canUnlockAwakeningEnding(targetState = state) {
  const unspent = (targetState.memories ?? []).filter(m => !m.spent).length;
  if (unspent < KEEP_THRESHOLD) return false;
  if (countResolvedMysteries(targetState) < AWAKENING_MIN_MYSTERIES) return false;
  if ((targetState.discoveredFragments ?? []).length < AWAKENING_MIN_FRAGMENTS) return false;
  if (getTotalPositiveTrust(targetState) < AWAKENING_MIN_TRUST_TOTAL) return false;
  const visitedNodes = targetState.reconstructionVisited ?? [];
  return RECONSTRUCTION_ROOM.nodes.every(node => visitedNodes.includes(node.id));
}

export function pickEnding(targetState, finalChoice) {
  if (finalChoice === "reconcile" && canUnlockAwakeningEnding(targetState)) {
    return "awakening";
  }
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

  const activeShifts = (room.environmentShifts ?? []).filter(shift =>
    isMemorySpent(shift.cardId, state.memories)
  );
  const primaryShift = activeShifts[0] ?? null;
  const atmosphere = primaryShift?.atmosphere ?? room.atmosphere ?? "";
  const visualMood = primaryShift?.visualMood ?? "normal";

  return {
    gateId: gate.id,
    name: room.name,
    atmosphere,
    visualMood,
    memoryAltered: activeShifts.length > 0,
    activeMemoryShifts: activeShifts.map(shift => shift.cardId),
    activeChoices: { ...state.choices },
    objects: room.objects.map(obj => {
      const objShifted = Boolean(obj.memoryShift && isMemorySpent(obj.memoryShift.cardId, state.memories));
      const hasCrossNote = (obj.crossLocationNotes ?? []).some(entry =>
        evaluateCondition(entry.condition, state)
      );
      const hasClueShift = (obj.clueShifts ?? []).some(entry => {
        if (entry.requiresClueId && !(state.discoveredClues ?? []).includes(entry.requiresClueId)) {
          return false;
        }
        return !entry.condition || evaluateCondition(entry.condition, state);
      });
      const performedIds = new Set(state.objectInteractions?.[obj.id] ?? []);
      const totalActions = Array.isArray(obj.interactions) ? obj.interactions.length : 0;
      const completedActions = (obj.interactions ?? []).filter(a => performedIds.has(a.id)).length;

      return {
        id: obj.id,
        name: obj.name,
        icon: obj.icon,
        inspected: state.inspectedObjects.includes(obj.id),
        hasClue: Boolean(obj.clue),
        clueDiscovered: Boolean(obj.clue && state.discoveredClues.includes(obj.clue.id)),
        hasFragment: Boolean(obj.fragmentId),
        fragmentDiscovered: Boolean(obj.fragmentId && state.discoveredFragments.includes(obj.fragmentId)),
        memoryAltered: objShifted,
        clueShifted: hasClueShift && !objShifted,
        hasCrossLocationNote: hasCrossNote,
        hasPendingAction: totalActions > completedActions,
        completedActions,
        completedActionIds: [...performedIds],
        totalActions,
        hotspot: obj.hotspot ? { ...obj.hotspot } : null,
        selected: state.selectedObjectId === obj.id
      };
    })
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

  let newlyDiscoveredFragment = null;
  if (
    rawObject.fragmentId
    && MEMORY_FRAGMENTS[rawObject.fragmentId]
    && !state.discoveredFragments.includes(rawObject.fragmentId)
  ) {
    state.discoveredFragments.push(rawObject.fragmentId);
    newlyDiscoveredFragment = resolveFragmentView(MEMORY_FRAGMENTS[rawObject.fragmentId], state);
  }

  saveGame();
  return {
    inspected: true,
    objectId: rawObject.id,
    newlyDiscoveredClue,
    newlyDiscoveredFragment
  };
}

export function closeObjectInspection() {
  if (state.selectedObjectId === null) return false;
  state.selectedObjectId = null;
  saveGame();
  return true;
}

export function performObjectAction(objectId, actionId) {
  if (state.phase !== "scene" || !objectId || !actionId) {
    return { ok: false, firstTime: false };
  }
  const setting = findCurrentSetting();
  const gate = getCurrentGate();
  const room = setting?.exploration?.rooms?.[gate?.id];
  const rawObject = room?.objects?.find(obj => obj.id === objectId) ?? null;
  if (!rawObject) {
    return { ok: false, firstTime: false };
  }
  const rawAction = (rawObject.interactions ?? []).find(item => item.id === actionId) ?? null;
  if (!rawAction) {
    return { ok: false, firstTime: false };
  }

  state.selectedObjectId = rawObject.id;
  if (!state.inspectedObjects.includes(rawObject.id)) {
    state.inspectedObjects.push(rawObject.id);
  }
  if (!state.objectInteractions[rawObject.id]) {
    state.objectInteractions[rawObject.id] = [];
  }
  const firstTime = !state.objectInteractions[rawObject.id].includes(rawAction.id);
  if (firstTime) {
    state.objectInteractions[rawObject.id].push(rawAction.id);
  }

  let newlyDiscoveredClue = null;
  if (rawObject.clue && !state.discoveredClues.includes(rawObject.clue.id)) {
    state.discoveredClues.push(rawObject.clue.id);
    newlyDiscoveredClue = resolveClueView(rawObject.clue, state.memories);
  }

  let newlyDiscoveredFragment = null;
  const fragmentId = rawAction.revealsFragmentId ?? rawObject.fragmentId ?? null;
  if (
    fragmentId
    && MEMORY_FRAGMENTS[fragmentId]
    && !state.discoveredFragments.includes(fragmentId)
  ) {
    state.discoveredFragments.push(fragmentId);
    newlyDiscoveredFragment = resolveFragmentView(MEMORY_FRAGMENTS[fragmentId], state);
  }

  const actionShift = rawAction.memoryShift;
  const memoryAltered = Boolean(actionShift && isMemorySpent(actionShift.cardId, state.memories));
  const resultText = memoryAltered && actionShift.resultText
    ? actionShift.resultText
    : (rawAction.resultText ?? "");

  saveGame();
  return {
    ok: true,
    firstTime,
    objectId: rawObject.id,
    actionId: rawAction.id,
    audioCue: rawAction.audioCue ?? "inspect",
    resultText,
    handwritingNote: rawAction.handwritingNote ?? "",
    newlyDiscoveredClue,
    newlyDiscoveredFragment
  };
}

function collectAllClueConnections() {
  const entries = [];
  for (const setting of SETTINGS) {
    const connections = setting.exploration?.connections;
    if (!Array.isArray(connections)) continue;
    for (const conn of connections) {
      if (!conn || !conn.id || !Array.isArray(conn.clueIds) || conn.clueIds.length !== 2) continue;
      entries.push({
        ...conn,
        settingId: setting.id,
        settingTitle: setting.title,
        settingIcon: setting.door.icon
      });
    }
  }
  return entries;
}

export function connectClues(clueIdA, clueIdB) {
  if (!clueIdA || !clueIdB || clueIdA === clueIdB) {
    return {
      ok: false,
      matched: false,
      alreadyConnected: false,
      connection: null,
      message: "Choose two different clues to compare."
    };
  }
  const discovered = new Set(state.discoveredClues ?? []);
  if (!discovered.has(clueIdA) || !discovered.has(clueIdB)) {
    return {
      ok: false,
      matched: false,
      alreadyConnected: false,
      connection: null,
      message: "You can only connect clues you have already uncovered."
    };
  }

  const allConnections = collectAllClueConnections();
  const matched = allConnections.find(conn => {
    const [first, second] = conn.clueIds;
    return (first === clueIdA && second === clueIdB) || (first === clueIdB && second === clueIdA);
  }) ?? null;

  if (!matched) {
    return {
      ok: true,
      matched: false,
      alreadyConnected: false,
      connection: null,
      message: "Those two details don't link cleanly yet—look for a shared number, name, or contradiction."
    };
  }

  const alreadyConnected = state.clueConnections.includes(matched.id);
  if (!alreadyConnected) {
    state.clueConnections.push(matched.id);
    saveGame();
  }

  return {
    ok: true,
    matched: true,
    alreadyConnected,
    connection: {
      id: matched.id,
      title: matched.title,
      deduction: matched.deduction,
      question: matched.question ?? "",
      clueIds: [...matched.clueIds],
      settingId: matched.settingId,
      settingTitle: matched.settingTitle,
      settingIcon: matched.settingIcon
    },
    message: alreadyConnected
      ? "You already pinned this connection in your notebook."
      : `Connection logged: ${matched.title}`
  };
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

function findRawCurrentPuzzle() {
  if (state.phase !== "scene") return null;
  const setting = findCurrentSetting();
  const gate = getCurrentGate();
  if (!setting || !gate) return null;
  return setting.exploration?.puzzles?.[gate.id] ?? null;
}

function collectAllPuzzles() {
  const entries = [];
  for (const setting of SETTINGS) {
    const puzzles = setting.exploration?.puzzles;
    if (!puzzles || typeof puzzles !== "object") continue;
    for (const [gateId, puzzle] of Object.entries(puzzles)) {
      if (!puzzle || !puzzle.id) continue;
      entries.push({ setting, gateId, puzzle });
    }
  }
  return entries;
}

function resolveDecisionOption(option, memories = state.memories) {
  const variant = option.memoryVariant;
  const shifted = Boolean(variant && isMemorySpent(variant.cardId, memories));
  return {
    id: option.id,
    label: option.label,
    summary: shifted && variant.summary ? variant.summary : option.summary,
    consequenceNote: option.consequenceNote ?? "",
    memoryAltered: shifted
  };
}

export function getCurrentPuzzle() {
  const raw = findRawCurrentPuzzle();
  if (!raw) return null;

  const discoveredSet = new Set(state.discoveredClues);
  const allClueEntries = collectAllClueEntries();
  const clueById = new Map(allClueEntries.map(entry => [entry.clue.id, entry.clue]));

  const shift = raw.memoryShift;
  const memoryAltered = Boolean(shift && isMemorySpent(shift.cardId, state.memories));
  const prompt = memoryAltered && shift.prompt ? shift.prompt : raw.prompt;

  let memoryInsight = null;
  if (raw.memoryInsight) {
    const spent = isMemorySpent(raw.memoryInsight.cardId, state.memories);
    memoryInsight = {
      cardId: raw.memoryInsight.cardId,
      unlocked: !spent,
      text: spent ? "" : raw.memoryInsight.text
    };
  }

  const relatedClueIds = Array.isArray(raw.relatedClueIds) ? raw.relatedClueIds : [];
  const relatedClues = relatedClueIds.map(clueId => {
    const discovered = discoveredSet.has(clueId);
    const clueData = clueById.get(clueId);
    const resolved = discovered && clueData ? resolveClueView(clueData, state.memories) : null;
    return {
      id: clueId,
      discovered,
      title: resolved ? resolved.title : null
    };
  });

  const solvedRecord = state.solvedPuzzles[raw.id] ?? null;
  const solved = Boolean(solvedRecord?.solved);
  const attemptsCount = state.puzzleAttempts[raw.id] ?? 0;
  const feedback = state.puzzleFeedback?.puzzleId === raw.id ? { ...state.puzzleFeedback } : null;

  let decision = null;
  if (raw.decision) {
    const decisionShift = raw.decision.memoryShift;
    const decisionMemoryAltered = Boolean(decisionShift && isMemorySpent(decisionShift.cardId, state.memories));
    const chosenId = state.choices[raw.decision.key] ?? null;
    const rawChosen = chosenId
      ? (raw.decision.options ?? []).find(opt => opt.id === chosenId) ?? null
      : null;

    decision = {
      key: raw.decision.key,
      prompt: decisionMemoryAltered && decisionShift.prompt ? decisionShift.prompt : raw.decision.prompt,
      memoryAltered: decisionMemoryAltered,
      chosenId,
      chosenOption: rawChosen ? resolveDecisionOption(rawChosen, state.memories) : null,
      options: (raw.decision.options ?? []).map(opt => ({
        id: opt.id,
        label: opt.label
      }))
    };
  }

  return {
    id: raw.id,
    title: raw.title,
    icon: raw.icon,
    prompt,
    memoryAltered,
    memoryInsight,
    relatedClues,
    discoveredRelatedCount: relatedClues.filter(c => c.discovered).length,
    totalRelatedCount: relatedClues.length,
    solved,
    attemptsCount,
    attempts: (raw.attempts ?? []).map(attempt => ({
      id: attempt.id,
      label: attempt.label
    })),
    feedback,
    decision,
    journalSolvedSummary: raw.journalSolvedSummary ?? ""
  };
}

export function attemptPuzzle(attemptId) {
  const raw = findRawCurrentPuzzle();
  if (!raw) {
    return { ok: false, solved: false, feedback: "" };
  }
  if (state.solvedPuzzles[raw.id]?.solved) {
    return { ok: false, solved: true, feedback: "" };
  }

  const attempt = (raw.attempts ?? []).find(item => item.id === attemptId);
  if (!attempt) {
    return { ok: false, solved: false, feedback: "" };
  }

  if (attempt.correct) {
    const shift = raw.memoryShift;
    const memoryAltered = Boolean(shift && isMemorySpent(shift.cardId, state.memories));
    state.solvedPuzzles[raw.id] = {
      solved: true,
      attemptId: attempt.id,
      decisionId: raw.decision ? (state.choices[raw.decision.key] ?? null) : null,
      memoryAltered
    };
    state.puzzleFeedback = {
      puzzleId: raw.id,
      status: "solved",
      message: attempt.feedback
    };
    saveGame();
    return { ok: true, solved: true, feedback: attempt.feedback };
  }

  state.puzzleAttempts[raw.id] = (state.puzzleAttempts[raw.id] ?? 0) + 1;
  state.puzzleFeedback = {
    puzzleId: raw.id,
    status: "wrong",
    message: attempt.feedback
  };
  saveGame();
  return { ok: true, solved: false, feedback: attempt.feedback };
}

export function makePuzzleDecision(optionId) {
  const raw = findRawCurrentPuzzle();
  if (!raw || !raw.decision || !state.solvedPuzzles[raw.id]?.solved) {
    return { ok: false, key: null, optionId: null, summary: "" };
  }

  const decisionKey = raw.decision.key;
  if (state.choices[decisionKey]) {
    return { ok: false, key: decisionKey, optionId: state.choices[decisionKey], summary: "" };
  }

  const rawOption = (raw.decision.options ?? []).find(opt => opt.id === optionId);
  if (!rawOption) {
    return { ok: false, key: decisionKey, optionId: null, summary: "" };
  }

  state.choices[decisionKey] = rawOption.id;
  state.solvedPuzzles[raw.id].decisionId = rawOption.id;

  if (rawOption.trustEffects && typeof rawOption.trustEffects === "object") {
    for (const [charId, delta] of Object.entries(rawOption.trustEffects)) {
      adjustTrust(charId, delta);
    }
  }

  const resolved = resolveDecisionOption(rawOption, state.memories);
  state.puzzleFeedback = {
    puzzleId: raw.id,
    status: "decided",
    message: resolved.summary
  };
  saveGame();
  return {
    ok: true,
    key: decisionKey,
    optionId: rawOption.id,
    summary: resolved.summary
  };
}

export function getCharacterRelationship(characterId, targetState = state) {
  const char = CHARACTERS[characterId];
  if (!char) return null;
  const trust = clampTrust(targetState.relationships?.[characterId] ?? 0);
  const tier = char.trustTiers.find(t => trust >= t.min && trust <= t.max) ?? char.trustTiers[0];
  return {
    id: char.id,
    name: char.name,
    role: char.role,
    settingId: char.settingId,
    icon: char.icon,
    personality: char.personality,
    trust,
    tierLabel: tier.label,
    tierSummary: tier.summary
  };
}

export function getAllCharacterRelationships(targetState = state) {
  return CHARACTER_IDS.map(id => getCharacterRelationship(id, targetState));
}

function findRawCurrentDialogue() {
  if (state.phase !== "scene") return null;
  const setting = findCurrentSetting();
  const gate = getCurrentGate();
  if (!setting || !gate) return null;
  return setting.exploration?.dialogues?.[gate.id] ?? null;
}

function isDialogueTopicUnlocked(topic) {
  if (topic.requiresClueId && !state.discoveredClues.includes(topic.requiresClueId)) {
    return false;
  }
  if (topic.requiresInteraction) {
    const actions = state.objectInteractions?.[topic.requiresInteraction.objectId] ?? [];
    if (!actions.includes(topic.requiresInteraction.actionId)) {
      return false;
    }
  }
  return true;
}

function resolveDialogueTopic(topic, askedSet) {
  const unlocked = isDialogueTopicUnlocked(topic);
  const shift = topic.memoryShift;
  const memoryAltered = Boolean(shift && isMemorySpent(shift.cardId, state.memories));
  return {
    id: topic.id,
    label: topic.label,
    unlocked,
    requiresClueId: topic.requiresClueId ?? null,
    requiresInteraction: topic.requiresInteraction ?? null,
    asked: askedSet.has(topic.id),
    reply: memoryAltered && shift.reply ? shift.reply : topic.reply,
    insight: topic.insight ?? "",
    memoryAltered
  };
}

export function getCurrentDialogue() {
  const raw = findRawCurrentDialogue();
  if (!raw) return null;

  const history = state.dialogueHistory[raw.id] ?? { askedTopics: [], lastTopicId: null };
  const askedSet = new Set(history.askedTopics);
  const relationship = getCharacterRelationship(raw.characterId, state);

  const matchedCross = (raw.crossLocationGreetings ?? []).find(entry =>
    evaluateCondition(entry.condition, state)
  );
  const memoryShifted = Boolean(raw.memoryShift && isMemorySpent(raw.memoryShift.cardId, state.memories));

  let greeting = raw.greeting;
  if (matchedCross?.greeting) {
    greeting = matchedCross.greeting;
  } else if (memoryShifted && raw.memoryShift.greeting) {
    greeting = raw.memoryShift.greeting;
  }

  const topics = (raw.topics ?? []).map(topic => resolveDialogueTopic(topic, askedSet));
  const activeTopic = history.lastTopicId
    ? topics.find(t => t.id === history.lastTopicId && t.asked) ?? null
    : null;

  return {
    id: raw.id,
    characterId: raw.characterId,
    speakerName: raw.speakerName,
    icon: raw.icon,
    role: raw.role,
    trust: relationship?.trust ?? 0,
    trustLabel: relationship?.tierLabel ?? "Cautious",
    greeting,
    memoryAltered: memoryShifted && !matchedCross,
    crossLocationTriggered: Boolean(matchedCross),
    topics,
    activeReply: activeTopic
      ? {
          topicId: activeTopic.id,
          label: activeTopic.label,
          reply: activeTopic.reply,
          insight: activeTopic.insight,
          memoryAltered: activeTopic.memoryAltered
        }
      : null
  };
}

export function chooseDialogueTopic(topicId) {
  const raw = findRawCurrentDialogue();
  if (!raw) {
    return { ok: false, firstTime: false, topicId: null, reply: "", insight: "", trustDelta: 0 };
  }

  const topic = (raw.topics ?? []).find(item => item.id === topicId);
  if (!topic) {
    return { ok: false, firstTime: false, topicId: null, reply: "", insight: "", trustDelta: 0 };
  }

  if (!isDialogueTopicUnlocked(topic)) {
    return { ok: false, firstTime: false, topicId: null, reply: "", insight: "", trustDelta: 0 };
  }

  if (!state.dialogueHistory[raw.id]) {
    state.dialogueHistory[raw.id] = { askedTopics: [], lastTopicId: null };
  }

  const history = state.dialogueHistory[raw.id];
  const firstTime = !history.askedTopics.includes(topic.id);
  let appliedDelta = 0;

  if (firstTime) {
    history.askedTopics.push(topic.id);
    if (Number.isFinite(topic.trustDelta) && topic.trustDelta !== 0) {
      adjustTrust(raw.characterId, topic.trustDelta);
      appliedDelta = topic.trustDelta;
    }
    if (topic.choiceKey && topic.choiceValue && !state.choices[topic.choiceKey]) {
      state.choices[topic.choiceKey] = topic.choiceValue;
    }
    if (
      topic.fragmentId
      && MEMORY_FRAGMENTS[topic.fragmentId]
      && !state.discoveredFragments.includes(topic.fragmentId)
    ) {
      state.discoveredFragments.push(topic.fragmentId);
    }
  }

  history.lastTopicId = topic.id;
  const resolved = resolveDialogueTopic(topic, new Set(history.askedTopics));
  saveGame();

  return {
    ok: true,
    firstTime,
    topicId: topic.id,
    speakerName: raw.speakerName,
    reply: resolved.reply,
    insight: resolved.insight,
    trustDelta: appliedDelta
  };
}

export function getDiscoveredFragments(targetState = state) {
  const out = [];
  for (const fragmentId of targetState.discoveredFragments ?? []) {
    const raw = MEMORY_FRAGMENTS[fragmentId];
    if (!raw) continue;
    const setting = SETTINGS.find(s => s.id === raw.settingId);
    out.push({
      ...resolveFragmentView(raw, targetState),
      settingTitle: setting?.title ?? "",
      settingIcon: setting?.door?.icon ?? ""
    });
  }
  return out;
}

export function getReconstructionState(targetState = state) {
  const discoveredSet = new Set(targetState.discoveredClues ?? []);
  const visitedSet = new Set(targetState.reconstructionVisited ?? []);

  const nodes = RECONSTRUCTION_ROOM.nodes.map(node => {
    const setting = SETTINGS.find(s => s.id === node.settingId);
    const mystery = setting?.exploration?.mysteries?.find(m => m.id === node.mysteryId);
    const clueIds = mystery?.clueIds ?? [];
    const mysteryResolved = clueIds.length > 0 && clueIds.every(id => discoveredSet.has(id));
    const memoryAltered = Boolean(node.memoryShift && isMemorySpent(node.memoryShift.cardId, targetState.memories));
    const relationship = getCharacterRelationship(node.characterId, targetState);

    let text = node.baseText;
    if (memoryAltered && node.memoryShift.text) {
      text = node.memoryShift.text;
    } else if (mysteryResolved && node.resolvedText) {
      text = node.resolvedText;
    }

    return {
      id: node.id,
      settingId: node.settingId,
      icon: node.icon,
      title: node.title,
      subtitle: node.subtitle,
      visited: visitedSet.has(node.id),
      active: targetState.activeReconstructionNodeId === node.id,
      mysteryResolved,
      memoryAltered,
      text,
      connectionLine: node.connectionLine,
      characterName: relationship?.name ?? "",
      characterTrustLabel: relationship?.tierLabel ?? ""
    };
  });

  const visitedCount = nodes.filter(n => n.visited).length;
  const totalCount = nodes.length;
  const allVisited = visitedCount >= totalCount;

  return {
    title: RECONSTRUCTION_ROOM.title,
    intro: RECONSTRUCTION_ROOM.intro,
    nodes,
    visitedCount,
    totalCount,
    allVisited,
    canUnlockAwakening: canUnlockAwakeningEnding(targetState),
    secretChoice: RECONSTRUCTION_ROOM.secretChoice
  };
}

export function inspectReconstructionNode(nodeId) {
  if (state.phase !== "final") return null;
  const exists = RECONSTRUCTION_ROOM.nodes.some(node => node.id === nodeId);
  if (!exists) return null;

  if (!state.reconstructionVisited.includes(nodeId)) {
    state.reconstructionVisited.push(nodeId);
  }
  state.activeReconstructionNodeId = nodeId;
  saveGame();
  return getReconstructionState(state);
}

export function getEndingDetails(targetState = state) {
  const endingId = targetState.ending ?? "letgo";
  const base = ENDINGS[endingId] ?? ENDINGS.letgo;
  const unspent = (targetState.memories ?? []).filter(m => !m.spent).length;
  const spentCount = (targetState.memories ?? []).length - unspent;
  const positiveTrust = getTotalPositiveTrust(targetState);
  const resolvedMysteries = countResolvedMysteries(targetState);
  const variationLines = [];

  if (endingId === "keep") {
    if (spentCount === 0) {
      variationLines.push(ENDING_VARIATIONS.keep.fullMemory);
    } else {
      variationLines.push(ENDING_VARIATIONS.keep.memoryScar);
    }
    if (positiveTrust >= 2) {
      variationLines.push(ENDING_VARIATIONS.keep.highTrust);
    }
  } else if (endingId === "letgo") {
    if (spentCount >= 3) {
      variationLines.push(ENDING_VARIATIONS.letgo.memoryScar);
    }
    if (positiveTrust >= 2) {
      variationLines.push(ENDING_VARIATIONS.letgo.highTrust);
    }
  } else if (endingId === "fade") {
    if (resolvedMysteries >= 1 || (targetState.discoveredFragments ?? []).length >= 1) {
      variationLines.push(ENDING_VARIATIONS.fade.partialTruth);
    } else {
      variationLines.push(ENDING_VARIATIONS.fade.memoryScar);
    }
  } else if (endingId === "secret") {
    variationLines.push(ENDING_VARIATIONS.secret.note);
  } else if (endingId === "awakening") {
    variationLines.push(ENDING_VARIATIONS.awakening.fullReconciliation);
  }

  return {
    endingId,
    title: base.title,
    text: base.text,
    variationLines,
    consequences: getEndingConsequences(),
    relationships: getAllCharacterRelationships(targetState),
    stats: {
      unspentMemories: unspent,
      totalMemories: (targetState.memories ?? []).length,
      resolvedMysteries,
      discoveredFragments: (targetState.discoveredFragments ?? []).length
    }
  };
}

export function getFinalReflections() {
  const reflections = [];
  for (const [key, branches] of Object.entries(FINAL_REFLECTIONS)) {
    const chosen = state.choices[key];
    if (chosen && branches[chosen]) {
      reflections.push({ key, choiceId: chosen, text: branches[chosen] });
    }
  }
  return reflections;
}

export function getEndingConsequences() {
  const echoes = [];
  for (const [key, branches] of Object.entries(ENDING_CONSEQUENCES)) {
    const chosen = state.choices[key];
    if (chosen && branches[chosen]) {
      echoes.push({ key, choiceId: chosen, text: branches[chosen] });
    }
  }
  return echoes;
}

export function getJournalData() {
  const allClueEntries = collectAllClueEntries();
  const discoveredSet = new Set(state.discoveredClues);
  const activePuzzle = findRawCurrentPuzzle();
  const activeUnsolvedClueIds = new Set(
    activePuzzle && !state.solvedPuzzles[activePuzzle.id]?.solved
      ? (activePuzzle.relatedClueIds ?? [])
      : []
  );

  const clues = getDiscoveredClues().map(clue => ({
    ...clue,
    relevantToActivePuzzle: activeUnsolvedClueIds.has(clue.id)
  }));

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

  const puzzles = collectAllPuzzles().map(({ setting, puzzle }) => {
    const relatedIds = Array.isArray(puzzle.relatedClueIds) ? puzzle.relatedClueIds : [];
    const foundRelatedClues = relatedIds.filter(id => discoveredSet.has(id)).length;
    const solved = Boolean(state.solvedPuzzles[puzzle.id]?.solved);
    const chosenId = puzzle.decision ? (state.choices[puzzle.decision.key] ?? null) : null;
    const rawChosen = chosenId
      ? (puzzle.decision.options ?? []).find(opt => opt.id === chosenId) ?? null
      : null;
    const resolvedDecision = rawChosen ? resolveDecisionOption(rawChosen, state.memories) : null;

    return {
      id: puzzle.id,
      title: puzzle.title,
      icon: puzzle.icon,
      settingId: setting.id,
      settingTitle: setting.title,
      settingIcon: setting.door.icon,
      solved,
      foundRelatedClues,
      totalRelatedClues: relatedIds.length,
      solvedSummary: solved ? (puzzle.journalSolvedSummary ?? "") : "",
      decisionLabel: resolvedDecision ? resolvedDecision.label : null,
      decisionSummary: resolvedDecision ? resolvedDecision.summary : null,
      consequenceNote: resolvedDecision ? resolvedDecision.consequenceNote : null,
      memoryAltered: Boolean(resolvedDecision?.memoryAltered || state.solvedPuzzles[puzzle.id]?.memoryAltered)
    };
  });

  const characters = getAllCharacterRelationships(state).map(rel => {
    const insights = [];
    for (const setting of SETTINGS) {
      const dialogues = setting.exploration?.dialogues ?? {};
      for (const dialogue of Object.values(dialogues)) {
        if (dialogue.characterId !== rel.id) continue;
        const asked = state.dialogueHistory[dialogue.id]?.askedTopics ?? [];
        for (const topic of dialogue.topics ?? []) {
          if (asked.includes(topic.id) && topic.insight) {
            insights.push(topic.insight);
          }
        }
      }
    }
    return {
      ...rel,
      met: insights.length > 0 || state.visitedSettings.includes(rel.settingId),
      insights
    };
  });

  const discoveredFragments = getDiscoveredFragments(state);
  const allConnections = collectAllClueConnections();
  const connectedSet = new Set(state.clueConnections ?? []);
  const connections = allConnections
    .filter(conn => connectedSet.has(conn.id))
    .map(conn => ({
      id: conn.id,
      title: conn.title,
      deduction: conn.deduction,
      question: conn.question ?? "",
      clueIds: [...conn.clueIds],
      settingId: conn.settingId,
      settingTitle: conn.settingTitle,
      settingIcon: conn.settingIcon
    }));

  return {
    clues,
    totalClues: allClueEntries.length,
    notes,
    unresolvedMysteries,
    resolvedMysteries,
    puzzles,
    characters,
    fragments: discoveredFragments,
    totalFragments: Object.keys(MEMORY_FRAGMENTS).length,
    connections,
    totalConnections: allConnections.length
  };
}
