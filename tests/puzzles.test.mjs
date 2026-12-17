import assert from "node:assert/strict";
import test from "node:test";

import { SAVE_KEY, SETTINGS } from "../js/config.js";
import { MEMORIES } from "../js/data/memories.js";
import {
  attemptPuzzle,
  chooseEnding,
  chooseOption,
  confirmResult,
  enterFinalDoor,
  enterSetting,
  getActiveGateConsequences,
  getCurrentPuzzle,
  getEndingConsequences,
  getFinalReflections,
  getGateChoices,
  getJournalData,
  getState,
  inspectObject,
  loadGame,
  makePuzzleDecision,
  startNewGame,
  submitNote
} from "../js/engine.js";

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    }
  };
}

test("All four settings define valid environmental puzzles, unique IDs, related clues, and branching decisions", () => {
  const puzzleIds = new Set();
  const decisionKeys = new Set();
  const validMemoryIds = new Set(MEMORIES.map(m => m.id));

  for (const setting of SETTINGS) {
    const puzzles = setting.exploration?.puzzles ?? {};
    const entries = Object.entries(puzzles);
    assert.equal(entries.length, 1, `${setting.id} should define one environmental puzzle`);

    const settingClues = new Set();
    for (const room of Object.values(setting.exploration.rooms ?? {})) {
      for (const obj of room.objects ?? []) {
        if (obj.clue?.id) settingClues.add(obj.clue.id);
      }
    }

    for (const [gateId, puzzle] of entries) {
      assert.ok(setting.gates.some(g => g.id === gateId), `${puzzle.id} targets valid gate ${gateId}`);
      assert.equal(puzzleIds.has(puzzle.id), false, `duplicate puzzle id: ${puzzle.id}`);
      puzzleIds.add(puzzle.id);

      assert.ok(Array.isArray(puzzle.relatedClueIds) && puzzle.relatedClueIds.length >= 2);
      for (const cid of puzzle.relatedClueIds) {
        assert.equal(settingClues.has(cid), true, `${puzzle.id} references unknown clue ${cid}`);
      }

      if (puzzle.memoryShift) {
        assert.equal(validMemoryIds.has(puzzle.memoryShift.cardId), true);
      }
      if (puzzle.memoryInsight) {
        assert.equal(validMemoryIds.has(puzzle.memoryInsight.cardId), true);
      }

      const correctAttempts = (puzzle.attempts ?? []).filter(a => a.correct);
      const wrongAttempts = (puzzle.attempts ?? []).filter(a => !a.correct);
      assert.equal(correctAttempts.length, 1, `${puzzle.id} must have exactly one correct attempt`);
      assert.ok(wrongAttempts.length >= 2, `${puzzle.id} should have at least two distractor attempts`);

      assert.ok(puzzle.decision && puzzle.decision.key);
      assert.equal(decisionKeys.has(puzzle.decision.key), false, `duplicate decision key: ${puzzle.decision.key}`);
      decisionKeys.add(puzzle.decision.key);
      assert.equal(puzzle.decision.options.length, 2, `${puzzle.id} decision should have two meaningful branches`);
    }
  }

  assert.equal(puzzleIds.size, 4);
});

test("Ship navigation puzzle connects clues, handles wrong attempts, unlocks decision, and affects Ship gate 3", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;

  try {
    startNewGame(storage);
    enterSetting("ship");

    inspectObject("ship-brass-plate");
    inspectObject("ship-manifest");
    chooseOption("spend:rain");

    inspectObject("ship-signpost");
    const puzzleBefore = getCurrentPuzzle();
    assert.ok(puzzleBefore);
    assert.equal(puzzleBefore.id, "puzzle-ship-nav");
    assert.equal(puzzleBefore.solved, false);
    assert.equal(puzzleBefore.discoveredRelatedCount, 3);
    assert.equal(puzzleBefore.totalRelatedCount, 3);
    assert.equal(puzzleBefore.memoryInsight.unlocked, false);

    // Journal flags discovered clues relevant to the active unsolved puzzle.
    const journalDuring = getJournalData();
    assert.equal(
      journalDuring.clues.find(c => c.id === "clue-ship-signpost")?.relevantToActivePuzzle,
      true
    );

    const wrong = attemptPuzzle("starboard-208");
    assert.equal(wrong.ok, true);
    assert.equal(wrong.solved, false);
    assert.equal(getCurrentPuzzle().attemptsCount, 1);
    assert.equal(getCurrentPuzzle().feedback.status, "wrong");

    const right = attemptPuzzle("port-417");
    assert.equal(right.ok, true);
    assert.equal(right.solved, true);
    assert.equal(getCurrentPuzzle().solved, true);

    const decision = makePuzzleDecision("trust_mara");
    assert.equal(decision.ok, true);
    assert.equal(getState().choices.shipDecision, "trust_mara");

    // Decision is persistent and cannot be overwritten.
    assert.equal(makePuzzleDecision("search_berths").ok, false);
    assert.equal(getState().choices.shipDecision, "trust_mara");

    // Journal updates once solved and decided.
    const journalAfter = getJournalData();
    const shipJournalPuzzle = journalAfter.puzzles.find(p => p.id === "puzzle-ship-nav");
    assert.equal(shipJournalPuzzle.solved, true);
    assert.equal(shipJournalPuzzle.decisionLabel, "Fire the flare for Mara's lifeboat");

    // Advance to gate 3 -> trust_mara unlocks lifeline bonus choice.
    chooseOption("spend:song");
    const gate3Choices = getGateChoices();
    const bonus = gate3Choices.find(c => c.kind === "consequence");
    assert.ok(bonus, "Trusting Mara should unlock a consequence choice at ship-3");

    chooseOption(bonus.id);
    assert.equal(getState().phase, "result");
    assert.equal(getState().lastResult, "success");
    assert.ok(getState().completed.includes("ship"));
  } finally {
    delete globalThis.localStorage;
  }
});

test("Memory sacrifice alters puzzle presentation and insights without blocking progression", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;

  try {
    startNewGame(storage);
    enterSetting("ship");
    chooseOption("spend:devface");

    const puzzle = getCurrentPuzzle();
    assert.equal(puzzle.memoryAltered, true, "Spending devface shifts Ship puzzle prompt");
    assert.equal(puzzle.memoryInsight.unlocked, true, "Unspent rain unlocks sensory memory insight");
    assert.ok(puzzle.memoryInsight.text.includes("rain"));

    assert.equal(attemptPuzzle("port-417").solved, true);
    const dec = makePuzzleDecision("search_berths");
    assert.equal(dec.ok, true);
    assert.match(dec.summary, /face had already slipped away/);
  } finally {
    delete globalThis.localStorage;
  }
});

test("Hospital, Library, and Train puzzles work with cross-setting consequences and save/load persistence", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;

  try {
    startNewGame(storage);

    // 1. Ship -> choose search_berths (creates cross-setting consequence in Hospital gate 2)
    enterSetting("ship");
    chooseOption("spend:devface");
    assert.equal(attemptPuzzle("port-417").solved, true);
    assert.equal(makePuzzleDecision("search_berths").ok, true);
    chooseOption("try");
    confirmResult();
    submitNote("ella 0-9-2-2 home");

    // 2. Hospital -> gate 2 should reflect Ship's search_berths consequence; solve dossier & hide_record
    enterSetting("hospital");
    inspectObject("hospital-clipboard");
    chooseOption("clue"); // ella
    const hosp2Notes = getActiveGateConsequences().sceneNotes;
    assert.equal(hosp2Notes.length, 1, "Ship search_berths should surface in Hospital gate 2");
    assert.match(hosp2Notes[0], /berth tag/);

    const hospPuzzle = getCurrentPuzzle();
    assert.equal(hospPuzzle.id, "puzzle-hospital-record");
    assert.equal(hospPuzzle.memoryInsight.unlocked, true, "Unspent name unlocks Hospital memory insight");
    assert.equal(attemptPuzzle("intake-walkin").solved, false);
    assert.equal(attemptPuzzle("intake-rescue").solved, true);
    assert.equal(makePuzzleDecision("hide_record").ok, true);

    // Complete Hospital using note clues
    chooseOption("clue"); // 0-9-2-2
    chooseOption("clue"); // home
    confirmResult();
    submitNote("ember lullaby left 3");

    // 3. Library -> solve archive puzzle, seal_archive, verify Hospital hide_record echoes at library-3
    enterSetting("library");
    inspectObject("library-ledger");
    chooseOption("clue"); // ember
    inspectObject("library-glass-case");
    const libPuzzle = getCurrentPuzzle();
    assert.equal(libPuzzle.id, "puzzle-library-archive");
    assert.equal(libPuzzle.memoryInsight.unlocked, true, "Unspent song unlocks Library memory insight");
    assert.equal(attemptPuzzle("ember-forget").solved, false);
    assert.equal(attemptPuzzle("ember-lullaby").solved, true);
    assert.equal(makePuzzleDecision("seal_archive").ok, true);

    chooseOption("clue"); // lullaby
    const lib3Notes = getActiveGateConsequences().sceneNotes;
    assert.ok(
      lib3Notes.some(n => n.includes("mattress")),
      "Hospital hide_record consequence should echo at Library gate 3"
    );
    chooseOption("clue"); // left 3
    confirmResult();
    submitNote("seat 12 lina hold");

    // 4. Train -> verify Library seal_archive echoes at train-2, solve journey puzzle, trust_lina unlocks train-3
    enterSetting("train");
    inspectObject("train-seat-plaque");
    chooseOption("clue"); // seat 12
    const train2Notes = getActiveGateConsequences().sceneNotes;
    assert.ok(
      train2Notes.some(n => n.includes("soot")),
      "Library seal_archive consequence should echo at Train gate 2"
    );

    const trainPuzzle = getCurrentPuzzle();
    assert.equal(trainPuzzle.id, "puzzle-train-journey");
    assert.equal(trainPuzzle.memoryInsight.unlocked, true, "Unspent mum unlocks Train memory insight");
    assert.equal(attemptPuzzle("pull-brake").solved, false);
    assert.equal(attemptPuzzle("seat12-lina-choose").solved, true);
    assert.equal(makePuzzleDecision("trust_lina").ok, true);

    // Simulate reload right before advancing to train-3 to verify full save/load persistence.
    startNewGame({ removeItem() {} });
    assert.equal(loadGame(storage), true);
    assert.equal(getState().version, 3);
    assert.equal(getState().choices.shipDecision, "search_berths");
    assert.equal(getState().choices.hospitalDecision, "hide_record");
    assert.equal(getState().choices.libraryDecision, "seal_archive");
    assert.equal(getState().choices.trainDecision, "trust_lina");
    assert.equal(getCurrentPuzzle().solved, true);
    assert.equal(getCurrentPuzzle().decision.chosenId, "trust_lina");

    chooseOption("clue"); // lina
    const train3Bonus = getGateChoices().find(c => c.kind === "consequence");
    assert.ok(train3Bonus, "Trusting Lina should unlock consequence option at train-3");
    chooseOption(train3Bonus.id);
    confirmResult();
    submitNote("4-1-7 port mara");

    // Finish Ship to unlock Final Door
    enterSetting("ship");
    chooseOption("clue"); // 4-1-7
    chooseOption("clue"); // port
    chooseOption("clue"); // mara
    confirmResult();
    submitNote("done");

    // Final Door reflections and Ending consequences should include all four choices.
    assert.equal(enterFinalDoor(), true);
    const reflections = getFinalReflections();
    assert.equal(reflections.length, 4);

    chooseEnding("remember");
    assert.equal(getState().phase, "ending");
    assert.equal(getState().ending, "keep");
    const echoes = getEndingConsequences();
    assert.equal(echoes.length, 4);
  } finally {
    delete globalThis.localStorage;
  }
});

test("Legacy v2 save migrates safely to v3 without losing exploration or loop progress", () => {
  const storage = createMemoryStorage();
  const legacyV2Save = {
    version: 2,
    phase: "hub",
    loop: 5,
    memories: [{ id: "rain", spent: true }],
    notes: ["4-1-7"],
    completed: ["ship"],
    fragments: ["A yellow jacket with a torn name tag: D."],
    currentSetting: null,
    gateIndex: 0,
    lastResult: null,
    lastText: "",
    warnedAboutSpending: true,
    showSpendWarning: false,
    ending: null,
    discoveredClues: ["clue-ship-lockplate", "clue-ship-manifest"],
    inspectedObjects: ["ship-brass-plate", "ship-manifest"],
    selectedObjectId: null
  };
  storage.setItem(SAVE_KEY, JSON.stringify(legacyV2Save));

  assert.equal(loadGame(storage), true);
  const state = getState();
  assert.equal(state.version, 3);
  assert.equal(state.loop, 5);
  assert.deepEqual(state.discoveredClues, ["clue-ship-lockplate", "clue-ship-manifest"]);
  assert.deepEqual(state.solvedPuzzles, {});
  assert.deepEqual(state.choices, {});

  const persisted = JSON.parse(storage.getItem(SAVE_KEY));
  assert.equal(persisted.version, 3);
});
