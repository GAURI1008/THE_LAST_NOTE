import assert from "node:assert/strict";
import test from "node:test";

import { SAVE_KEY } from "../js/config.js";
import {
  attemptPuzzle,
  canUnlockAwakeningEnding,
  chooseDialogueTopic,
  chooseEnding,
  chooseOption,
  confirmResult,
  enterFinalDoor,
  enterSetting,
  getAllCharacterRelationships,
  getCurrentDialogue,
  getCurrentRoom,
  getDiscoveredFragments,
  getEndingDetails,
  getInspectedObjectDetail,
  getJournalData,
  getReconstructionState,
  getState,
  inspectObject,
  inspectReconstructionNode,
  loadGame,
  makePuzzleDecision,
  saveGame,
  startNewGame,
  submitNote
} from "../js/engine.js";

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    }
  };
}

test("Memory-reactive environment shifts room atmosphere and mood when memories are spent", () => {
  startNewGame();
  enterSetting("ship");

  const roomBefore = getCurrentRoom();
  assert.equal(roomBefore.memoryAltered, false);
  assert.equal(roomBefore.visualMood, "normal");
  assert.match(roomBefore.atmosphere, /Salt spray/i);

  // Spend "rain" at ship-1
  chooseOption("spend:rain");
  // Go back to ship-1 on next loop to observe shifted deck
  chooseOption("try");
  confirmResult();
  submitNote("4-1-7");
  enterSetting("ship");

  const roomAfter = getCurrentRoom();
  assert.equal(roomAfter.memoryAltered, true);
  assert.equal(roomAfter.visualMood, "hollow");
  assert.match(roomAfter.atmosphere, /lost its scent/i);
});

test("Memory fragments prevent duplicates, clarify with related clues, and react to sacrificed memories", () => {
  startNewGame();
  enterSetting("ship");

  // Inspect porthole -> discovers frag-ship-radio in fragmented state
  const firstInspect = inspectObject("ship-porthole");
  assert.equal(firstInspect.newlyDiscoveredFragment?.id, "frag-ship-radio");
  assert.equal(firstInspect.newlyDiscoveredFragment?.clarified, false);

  // Re-inspecting does not duplicate the fragment
  const secondInspect = inspectObject("ship-porthole");
  assert.equal(secondInspect.newlyDiscoveredFragment, null);
  assert.equal(getState().discoveredFragments.length, 1);

  // Discover clarifying clues: clue-ship-manifest (ship-1) and clue-ship-lanyard (ship-3)
  inspectObject("ship-manifest");
  chooseOption("spend:rain"); // pass ship-1
  chooseOption("spend:song"); // pass ship-2
  inspectObject("ship-lanyard");

  const clarifiedFrags = getDiscoveredFragments();
  assert.equal(clarifiedFrags.length, 1);
  assert.equal(clarifiedFrags[0].clarified, true);
  assert.match(clarifiedFrags[0].text, /hold the port lifeboat/i);

  // Now sacrifice devface -> fragment shifts to memory-altered version
  chooseOption("try");
  confirmResult();
  submitNote("remember");
  enterSetting("ship");
  chooseOption("spend:devface");

  const shiftedFrags = getDiscoveredFragments();
  assert.equal(shiftedFrags[0].memoryAltered, true);
  assert.match(shiftedFrags[0].text, /dissolves into sea-noise/i);
});

test("Character dialogue enforces clue gates, remembers decisions, and prevents duplicate trust rewards", () => {
  startNewGame();
  enterSetting("hospital");

  const dialogueBefore = getCurrentDialogue();
  assert.equal(dialogueBefore.id, "dialogue-hospital-ella");
  assert.equal(dialogueBefore.trust, 0);

  // Clue-gated topic should be locked before inspecting clipboard
  const lockedAttempt = chooseDialogueTopic("ella-ask-redaction");
  assert.equal(lockedAttempt.ok, false);

  // Ask open topic -> +1 trust
  const openRes = chooseDialogueTopic("ella-why-block");
  assert.equal(openRes.ok, true);
  assert.equal(openRes.firstTime, true);
  assert.equal(openRes.trustDelta, 1);
  assert.equal(getState().relationships.ella, 1);
  assert.equal(getState().choices.ellaBond, "understood_vigil");

  // Re-asking same topic does NOT add trust again
  const repeatRes = chooseDialogueTopic("ella-why-block");
  assert.equal(repeatRes.ok, true);
  assert.equal(repeatRes.firstTime, false);
  assert.equal(repeatRes.trustDelta, 0);
  assert.equal(getState().relationships.ella, 1);

  // Inspect clipboard -> unlocks clue-gated topic
  inspectObject("hospital-clipboard");
  const unlockedRes = chooseDialogueTopic("ella-ask-redaction");
  assert.equal(unlockedRes.ok, true);
  assert.equal(getState().relationships.ella, 2);
});

test("Cross-location consequences connect Ship -> Hospital -> Library -> Train", () => {
  startNewGame();

  // 1. Ship: solve puzzle and choose trust_mara, grab Mara's lanyard clue
  enterSetting("ship");
  chooseOption("spend:rain"); // ship-1 -> ship-2
  attemptPuzzle("port-417");
  makePuzzleDecision("trust_mara");
  assert.equal(getState().relationships.mara, 1);

  chooseOption("spend:song"); // ship-2 -> ship-3
  inspectObject("ship-lanyard");
  chooseOption("consequence:ship-3:trust_mara"); // finish ship
  confirmResult();
  submitNote("ship done");

  // 2. Hospital: Ella reacts to Mara's flare and unlocks cross-location Mara topic
  enterSetting("hospital");
  const ellaDialogue = getCurrentDialogue();
  assert.equal(ellaDialogue.crossLocationTriggered, true);
  assert.match(ellaDialogue.greeting, /crimson storm flare/i);

  const maraTopic = chooseDialogueTopic("ella-mention-mara");
  assert.equal(maraTopic.ok, true);
  assert.match(maraTopic.reply, /soaked boots/i);

  // Solve hospital puzzle and choose hide_record
  chooseOption("try");
  confirmResult();
  submitNote("ella");
  enterSetting("hospital");
  chooseOption("clue"); // pass hospital-1 -> hospital-2
  attemptPuzzle("intake-rescue");
  makePuzzleDecision("hide_record");
  chooseOption("try");
  confirmResult();
  submitNote("0-9-2-2");

  // 3. Library: Ledger gains cross-location note & Keeper reacts to hide_record
  enterSetting("library");
  inspectObject("library-ledger");
  const ledgerDetail = getInspectedObjectDetail("library-ledger");
  assert.ok(ledgerDetail.crossLocationNotes.some(n => /beneath the mattress/i.test(n)));

  chooseOption("try");
  confirmResult();
  submitNote("ember");
  enterSetting("library");
  chooseOption("clue"); // library-1 -> library-2
  attemptPuzzle("ember-lullaby");
  makePuzzleDecision("preserve_archive");
  chooseOption("try");
  confirmResult();
  submitNote("lullaby");
  enterSetting("library");
  chooseOption("try");
  confirmResult();
  submitNote("ember");
  enterSetting("library");
  chooseOption("clue"); // library-1 -> library-2
  chooseOption("try");
  confirmResult();
  submitNote("lullaby");

  // Reach library-3 via spend:school not needed — let's jump into train to check preserve_archive consequence
  enterSetting("train");
  chooseOption("try");
  confirmResult();
  submitNote("12");
  enterSetting("train");
  chooseOption("clue"); // train-1 -> train-2
  const linaDialogue = getCurrentDialogue();
  assert.equal(linaDialogue.crossLocationTriggered, true);
  assert.match(linaDialogue.greeting, /left the ledger open/i);
});

test("Full playthrough unlocks Final Reconstruction and secret Awakening ending, while preserving existing endings", () => {
  startNewGame();

  // Helper to complete a setting cleanly without spending memories (using clue notes)
  // 1. Ship
  enterSetting("ship");
  inspectObject("ship-brass-plate");
  inspectObject("ship-porthole"); // frag-ship-radio
  inspectObject("ship-manifest");
  chooseOption("try");
  confirmResult();
  submitNote("4-1-7 remember");

  enterSetting("ship");
  chooseOption("clue"); // -> ship-2
  inspectObject("ship-yellow-jacket"); // frag-ship-note + clue-ship-jacket
  inspectObject("ship-signpost");
  attemptPuzzle("port-417");
  makePuzzleDecision("trust_mara"); // mara +1
  chooseOption("try");
  confirmResult();
  submitNote("port");

  enterSetting("ship");
  chooseOption("spend:rain"); // 1 spend total (5 unspent left) -> ship-2
  chooseOption("clue"); // port -> ship-3
  inspectObject("ship-lanyard"); // resolves ship mystery!
  chooseDialogueTopic("mara-why-hold"); // mara +2
  chooseDialogueTopic("mara-ask-cabin"); // mara +3
  chooseOption("consequence:ship-3:trust_mara"); // completes Ship
  confirmResult();
  submitNote("ella remember");

  // 2. Hospital
  enterSetting("hospital");
  inspectObject("hospital-clipboard"); // frag-hospital-memo
  chooseDialogueTopic("ella-why-block"); // ella +1
  chooseDialogueTopic("ella-ask-redaction"); // ella +2
  chooseOption("clue"); // ella -> hospital-2
  inspectObject("hospital-chart");
  inspectObject("hospital-wall-scratch");
  attemptPuzzle("intake-rescue");
  makePuzzleDecision("reveal_truth"); // ella +3
  chooseOption("try");
  confirmResult();
  submitNote("0-9-2-2");

  enterSetting("hospital");
  chooseOption("spend:song"); // 2 spends total (4 unspent left) -> hospital-2
  chooseOption("clue"); // 0-9-2-2 -> hospital-3
  inspectObject("hospital-phone"); // resolves hospital mystery!
  inspectObject("hospital-chair"); // frag-hospital-letter
  chooseOption("consequence:hospital-3:reveal_truth"); // completes Hospital
  confirmResult();
  submitNote("ember remember");

  // 3. Library
  enterSetting("library");
  inspectObject("library-ledger"); // frag-library-flashback
  chooseOption("clue"); // ember -> library-2
  inspectObject("library-glass-case");
  inspectObject("library-bookmark"); // frag-library-ribbon
  attemptPuzzle("ember-lullaby");
  makePuzzleDecision("preserve_archive"); // keeper +1
  chooseOption("try");
  confirmResult();
  submitNote("lullaby");

  enterSetting("library");
  chooseOption("spend:school"); // 3 spends total (3 unspent left == KEEP_THRESHOLD) -> library-2
  chooseOption("clue"); // lullaby -> library-3
  inspectObject("library-margin-note");
  inspectObject("library-mirror"); // resolves library mystery!
  chooseDialogueTopic("keeper-confront-mirror"); // keeper +2
  chooseOption("consequence:library-3:preserve_archive"); // completes Library
  confirmResult();
  submitNote("seat 12");

  // 4. Train
  enterSetting("train");
  inspectObject("train-seat-plaque");
  inspectObject("train-ticket"); // frag-train-announcement
  chooseOption("clue"); // seat 12 -> train-2
  inspectObject("train-door-carving");
  inspectObject("train-timetable");
  chooseDialogueTopic("lina-why-loop"); // lina +1
  attemptPuzzle("seat12-lina-choose");
  makePuzzleDecision("trust_lina"); // lina +2
  chooseOption("try");
  confirmResult();
  submitNote("lina");

  // Complete train using notes on loop 10-11 (well within MAX_LOOPS=14)
  enterSetting("train");
  chooseOption("try");
  confirmResult();
  submitNote("12 lina");

  enterSetting("train");
  chooseOption("clue"); // 12 -> train-2
  chooseOption("clue"); // lina -> train-3
  inspectObject("train-misted-glass"); // resolves train mystery!
  inspectObject("train-luggage-rack"); // frag-train-flashback
  chooseOption("consequence:train-3:trust_lina"); // completes Train!
  confirmResult();
  submitNote("home");

  assert.equal(getState().completed.length, 4);
  assert.equal(enterFinalDoor(), true);
  assert.equal(getState().phase, "final");

  // Before visiting reconstruction nodes, Awakening is not unlocked yet
  assert.equal(canUnlockAwakeningEnding(), false);

  const reconBefore = getReconstructionState();
  assert.equal(reconBefore.visitedCount, 0);
  assert.equal(reconBefore.totalCount, 4);

  // Visit all 4 reconstruction nodes
  for (const node of reconBefore.nodes) {
    inspectReconstructionNode(node.id);
  }

  const reconAfter = getReconstructionState();
  assert.equal(reconAfter.allVisited, true);
  assert.equal(reconAfter.canUnlockAwakening, true);

  // Journal includes People & Fragments
  const journal = getJournalData();
  assert.equal(journal.characters.length, 4);
  assert.ok(journal.fragments.length >= 6);

  // Choosing "reconcile" triggers the new secret Awakening ending
  chooseEnding("reconcile");
  assert.equal(getState().ending, "awakening");
  const details = getEndingDetails();
  assert.equal(details.title, "The Unbroken Morning");
  assert.ok(details.variationLines.length >= 1);
});

test("Save/load persists Phase 3 state and migrates pre-Phase-3 v3 saves cleanly", () => {
  const storage = createMemoryStorage();
  startNewGame(storage);

  enterSetting("hospital");
  inspectObject("hospital-clipboard");
  chooseDialogueTopic("ella-why-block");
  assert.equal(saveGame(storage), true);

  startNewGame();
  assert.equal(getState().relationships.ella, 0);
  assert.equal(getState().discoveredFragments.length, 0);

  assert.equal(loadGame(storage), true);
  assert.equal(getState().relationships.ella, 1);
  assert.ok(getState().discoveredFragments.includes("frag-hospital-memo"));
  assert.ok(getState().visitedSettings.includes("hospital"));
  assert.ok(getState().dialogueHistory["dialogue-hospital-ella"].askedTopics.includes("ella-why-block"));

  // Test loading a pre-Phase-3 v3 save lacking Phase 3 keys
  const prePhase3Save = {
    version: 3,
    phase: "hub",
    loop: 4,
    memories: [{ id: "rain", spent: true }],
    notes: ["4-1-7"],
    completed: ["ship"],
    fragments: ["A yellow jacket with a torn name tag: D."],
    currentSetting: null,
    gateIndex: 0,
    discoveredClues: ["clue-ship-lockplate"],
    inspectedObjects: ["ship-brass-plate"],
    solvedPuzzles: {},
    choices: { shipDecision: "trust_mara" }
  };
  storage.setItem(SAVE_KEY, JSON.stringify(prePhase3Save));

  assert.equal(loadGame(storage), true);
  const migrated = getState();
  assert.equal(migrated.completed.includes("ship"), true);
  assert.equal(migrated.visitedSettings.includes("ship"), true);
  assert.equal(migrated.relationships.mara, 0);
  assert.deepEqual(migrated.discoveredFragments, []);
  assert.deepEqual(migrated.reconstructionVisited, []);
});
