import assert from "node:assert/strict";
import test from "node:test";

import { KEEP_THRESHOLD, SAVE_KEY, SECRET_MIN_NOTES, SECRET_WORD, SETTINGS } from "../js/config.js";
import {
  attemptPuzzle,
  canUnlockAwakeningEnding,
  chooseDialogueTopic,
  chooseEnding,
  chooseOption,
  confirmResult,
  enterFinalDoor,
  enterSetting,
  getCurrentDialogue,
  getCurrentPuzzle,
  getCurrentRoom,
  getEndingDetails,
  getState,
  inspectObject,
  inspectReconstructionNode,
  loadGame,
  makePuzzleDecision,
  startNewGame,
  submitNote,
  unspentCount
} from "../js/engine.js";

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: key => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: key => store.delete(key)
  };
}

function completeAllFourDoorsWithClues({ secretNotes = false } = {}) {
  const prefix = secretNotes ? `${SECRET_WORD} ` : "";

  submitNote(`${prefix}417 port yellow`);
  enterSetting("ship");
  chooseOption("clue");
  chooseOption("clue");
  chooseOption("clue");
  confirmResult();

  submitNote(`${prefix}09/22 6 home`);
  enterSetting("hospital");
  chooseOption("clue");
  chooseOption("clue");
  chooseOption("clue");
  confirmResult();

  submitNote(`${prefix}ember lullaby left 3`);
  enterSetting("library");
  chooseOption("clue");
  chooseOption("clue");
  chooseOption("clue");
  confirmResult();

  submitNote(`${prefix}12 glass wake`);
  enterSetting("train");
  chooseOption("clue");
  chooseOption("clue");
  chooseOption("clue");
  confirmResult();
  submitNote("");
}

test("Secret 'The Last Note' ending unlocks with SECRET_MIN_NOTES containing SECRET_WORD", () => {
  startNewGame();
  completeAllFourDoorsWithClues({ secretNotes: true });

  const hits = getState().notes.filter(n => n.toLowerCase().includes(SECRET_WORD)).length;
  assert.ok(hits >= SECRET_MIN_NOTES);
  assert.ok(unspentCount() >= KEEP_THRESHOLD);

  assert.equal(enterFinalDoor(), true);
  chooseEnding("remember");
  assert.equal(getState().phase, "ending");
  assert.equal(getState().ending, "secret");

  const details = getEndingDetails();
  assert.equal(details.endingId, "secret");
  assert.equal(details.title, "The Last Note");
  assert.ok(details.variationLines.length >= 1);
  assert.equal(details.stats.unspentMemories, 6);
});

test("Choosing 'remember' with fewer than KEEP_THRESHOLD unspent memories falls back to Let Go", () => {
  startNewGame();

  enterSetting("ship");
  chooseOption("spend:devface");
  chooseOption("spend:song");
  chooseOption("spend:mum");
  confirmResult();
  submitNote("09/22 6 home");

  enterSetting("hospital");
  chooseOption("spend:rain");
  chooseOption("clue");
  chooseOption("clue");
  confirmResult();
  submitNote("ember lullaby left 3");

  enterSetting("library");
  chooseOption("clue");
  chooseOption("clue");
  chooseOption("clue");
  confirmResult();
  submitNote("12 glass wake");

  enterSetting("train");
  chooseOption("clue");
  chooseOption("clue");
  chooseOption("clue");
  confirmResult();
  submitNote("");

  assert.equal(unspentCount(), 2);
  assert.ok(unspentCount() < KEEP_THRESHOLD);
  assert.equal(enterFinalDoor(), true);

  chooseEnding("remember");
  assert.equal(getState().phase, "ending");
  assert.equal(getState().ending, "letgo");

  const details = getEndingDetails();
  assert.equal(details.endingId, "letgo");
  assert.ok(details.variationLines.some(line => line.includes("trading away")));
});

test("chooseEnding is ignored outside the final phase", () => {
  startNewGame();
  assert.equal(getState().phase, "hub");
  chooseEnding("remember");
  assert.equal(getState().phase, "hub");
  assert.equal(getState().ending, null);
});

test("Corrupted or out-of-bounds saved phases/settings hydrate safely to Hub without soft-locking", () => {
  const storage = createMemoryStorage();

  // Case 1: scene phase with nonexistent setting ID
  storage.setItem(SAVE_KEY, JSON.stringify({
    version: 3,
    phase: "scene",
    currentSetting: "nonexistent-door",
    gateIndex: 99,
    loop: 3
  }));
  assert.equal(loadGame(storage), true);
  assert.equal(getState().phase, "hub");
  assert.equal(getState().currentSetting, null);
  assert.equal(getState().gateIndex, 0);

  // Case 2: scene phase with valid setting but out-of-bounds gateIndex
  storage.setItem(SAVE_KEY, JSON.stringify({
    version: 3,
    phase: "scene",
    currentSetting: "ship",
    gateIndex: 42,
    loop: 2
  }));
  assert.equal(loadGame(storage), true);
  assert.equal(getState().phase, "scene");
  assert.equal(getState().currentSetting, "ship");
  assert.equal(getState().gateIndex, SETTINGS[0].gates.length - 1);

  // Case 3: ending phase with invalid ending ID
  storage.setItem(SAVE_KEY, JSON.stringify({
    version: 3,
    phase: "ending",
    ending: "invalid-ending"
  }));
  assert.equal(loadGame(storage), true);
  assert.equal(getState().phase, "hub");
  assert.equal(getState().ending, null);

  // Case 4: final phase without all 4 completed settings
  storage.setItem(SAVE_KEY, JSON.stringify({
    version: 3,
    phase: "final",
    completed: ["ship"]
  }));
  assert.equal(loadGame(storage), true);
  assert.equal(getState().phase, "hub");
});

test("startNewGame completely resets all exploration, puzzle, dialogue, and reconstruction state", () => {
  const storage = createMemoryStorage();
  startNewGame(storage);

  enterSetting("ship");
  const room = getCurrentRoom();
  const clueObj = room.objects.find(o => o.hasClue) ?? room.objects[0];
  inspectObject(clueObj.id);
  const dialogue = getCurrentDialogue();
  if (dialogue) {
    const topic = dialogue.topics.find(t => t.unlocked);
    if (topic) chooseDialogueTopic(topic.id);
  }
  chooseOption("spend:devface");
  const puzzle = getCurrentPuzzle();
  if (puzzle) {
    for (const attempt of puzzle.attempts) {
      const res = attemptPuzzle(attempt.id);
      if (res.solved) break;
    }
    const updatedPuzzle = getCurrentPuzzle();
    if (updatedPuzzle?.decision?.options?.[0]) {
      makePuzzleDecision(updatedPuzzle.decision.options[0].id);
    }
  }

  assert.ok(getState().discoveredClues.length > 0);
  assert.ok(Object.keys(getState().solvedPuzzles).length > 0);
  assert.ok(Object.keys(getState().choices).length > 0);
  assert.equal(unspentCount(), 5);

  startNewGame(storage);
  const fresh = getState();
  assert.equal(fresh.phase, "hub");
  assert.equal(fresh.loop, 1);
  assert.deepEqual(fresh.discoveredClues, []);
  assert.deepEqual(fresh.inspectedObjects, []);
  assert.deepEqual(fresh.solvedPuzzles, {});
  assert.deepEqual(fresh.choices, {});
  assert.deepEqual(fresh.discoveredFragments, []);
  assert.deepEqual(fresh.reconstructionVisited, []);
  assert.equal(unspentCount(), 6);
  assert.equal(canUnlockAwakeningEnding(fresh), false);
});

test("Final reconstruction node inspection persists across save/load", () => {
  const storage = createMemoryStorage();
  startNewGame(storage);
  completeAllFourDoorsWithClues();
  enterFinalDoor();
  inspectReconstructionNode("recon-ship");
  inspectReconstructionNode("recon-hospital");

  // Save explicitly to our mock storage
  storage.setItem(SAVE_KEY, JSON.stringify(getState()));
  startNewGame();
  assert.equal(getState().phase, "hub");

  assert.equal(loadGame(storage), true);
  assert.equal(getState().phase, "final");
  assert.deepEqual(getState().reconstructionVisited, ["recon-ship", "recon-hospital"]);
  assert.equal(getState().activeReconstructionNodeId, "recon-hospital");
});
