import assert from "node:assert/strict";
import test from "node:test";

import { SAVE_KEY, SETTINGS } from "../js/config.js";
import {
  chooseOption,
  closeObjectInspection,
  confirmResult,
  enterSetting,
  getCurrentRoom,
  getDiscoveredClues,
  getInspectedObjectDetail,
  getJournalData,
  getState,
  inspectObject,
  loadGame,
  startNewGame,
  submitNote
} from "../js/engine.js";
import { resolveStoryText } from "../js/text.js";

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

test("The Ship exploration exposes interactive objects, collects clues, and updates Journal", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;

  try {
    startNewGame(storage);
    assert.equal(enterSetting("ship"), true);

    const room = getCurrentRoom();
    assert.ok(room, "Ship gate 1 should expose an exploration room");
    assert.equal(room.gateId, "ship-1");
    assert.ok(room.objects.length >= 2);
    assert.equal(getDiscoveredClues().length, 0);

    const firstResult = inspectObject("ship-brass-plate");
    assert.equal(firstResult.inspected, true);
    assert.equal(firstResult.newlyDiscoveredClue?.id, "clue-ship-lockplate");
    assert.deepEqual(getState().discoveredClues, ["clue-ship-lockplate"]);
    assert.deepEqual(getState().inspectedObjects, ["ship-brass-plate"]);

    // Inspecting the same object again should not duplicate the clue.
    const repeatResult = inspectObject("ship-brass-plate");
    assert.equal(repeatResult.inspected, true);
    assert.equal(repeatResult.newlyDiscoveredClue, null);
    assert.deepEqual(getState().discoveredClues, ["clue-ship-lockplate"]);

    const detail = getInspectedObjectDetail();
    assert.equal(detail.id, "ship-brass-plate");
    assert.equal(detail.memoryAltered, false);
    assert.ok(detail.description.length > 0);
    assert.ok(detail.hiddenInfo.length > 0);

    assert.equal(closeObjectInspection(), true);
    assert.equal(getInspectedObjectDetail(), null);

    const journal = getJournalData();
    assert.equal(journal.clues.length, 1);
    assert.equal(journal.clues[0].id, "clue-ship-lockplate");
    assert.ok(journal.unresolvedMysteries.some(m => m.id === "mystery-ship-cabin"));
  } finally {
    delete globalThis.localStorage;
  }
});

test("Discovered clues persist across loops and page refreshes", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;

  try {
    startNewGame(storage);
    enterSetting("ship");
    inspectObject("ship-brass-plate");
    inspectObject("ship-manifest");
    assert.deepEqual(getState().discoveredClues, ["clue-ship-lockplate", "clue-ship-manifest"]);

    // Fail the loop and write a note; clues must persist into Loop 2.
    chooseOption("try");
    confirmResult();
    submitNote("4-1-7");
    assert.equal(getState().loop, 2);
    assert.deepEqual(getState().discoveredClues, ["clue-ship-lockplate", "clue-ship-manifest"]);
    assert.equal(getState().selectedObjectId, null);

    // Simulate page refresh by resetting in-memory state and loading from storage.
    startNewGame({ removeItem() {} });
    assert.equal(getState().discoveredClues.length, 0);

    assert.equal(loadGame(storage), true);
    assert.equal(getState().version, 2);
    assert.equal(getState().loop, 2);
    assert.deepEqual(getState().discoveredClues, ["clue-ship-lockplate", "clue-ship-manifest"]);
    assert.deepEqual(getState().inspectedObjects, ["ship-brass-plate", "ship-manifest"]);

    const journal = getJournalData();
    assert.equal(journal.clues.length, 2);
    assert.equal(journal.notes.length, 1);
    assert.equal(journal.notes[0].text, "4-1-7");
  } finally {
    delete globalThis.localStorage;
  }
});

test("Legacy v1 save migrates safely to v2 without losing progress", () => {
  const storage = createMemoryStorage();
  const legacyV1Save = {
    version: 1,
    phase: "hub",
    loop: 4,
    memories: [{ id: "devface", spent: true }],
    notes: ["4-1-7", "port"],
    completed: ["ship"],
    fragments: ["A yellow jacket with a torn name tag: D."],
    currentSetting: null,
    gateIndex: 0,
    lastResult: null,
    lastText: "",
    warnedAboutSpending: true,
    showSpendWarning: false,
    ending: null
  };
  storage.setItem(SAVE_KEY, JSON.stringify(legacyV1Save));

  assert.equal(loadGame(storage), true);
  const state = getState();
  assert.equal(state.version, 2);
  assert.equal(state.loop, 4);
  assert.deepEqual(state.completed, ["ship"]);
  assert.deepEqual(state.notes, ["4-1-7", "port"]);
  assert.equal(state.memories.find(m => m.id === "devface").spent, true);
  assert.deepEqual(state.discoveredClues, []);
  assert.deepEqual(state.inspectedObjects, []);

  // Verify storage was upgraded to version 2.
  const persisted = JSON.parse(storage.getItem(SAVE_KEY));
  assert.equal(persisted.version, 2);
});

test("Sacrificing a memory alters related object descriptions and Journal clues", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;

  try {
    startNewGame(storage);
    enterSetting("ship");
    inspectObject("ship-brass-plate");

    const beforeDetail = getInspectedObjectDetail("ship-brass-plate");
    const beforeClue = getDiscoveredClues().find(c => c.id === "clue-ship-lockplate");
    assert.equal(beforeDetail.memoryAltered, false);
    assert.equal(beforeClue.memoryAltered, false);
    assert.match(resolveStoryText(beforeDetail.hiddenInfo, getState().memories), /Dev/);

    // Spend devface to pass gate 1 -> devface is now sacrificed.
    chooseOption("spend:devface");
    // Now inspect Ship gate 2 jacket (also shifts on devface) and check Journal clue for lockplate.
    inspectObject("ship-yellow-jacket");
    const shiftedJacket = getInspectedObjectDetail("ship-yellow-jacket");
    assert.equal(shiftedJacket.memoryAltered, true);
    assert.doesNotMatch(resolveStoryText(shiftedJacket.description, getState().memories), /\bDev\b/);

    const afterClue = getDiscoveredClues().find(c => c.id === "clue-ship-lockplate");
    assert.equal(afterClue.memoryAltered, true);
    assert.notEqual(afterClue.summary, beforeClue.summary);
  } finally {
    delete globalThis.localStorage;
  }
});

test("All four settings define valid exploration rooms, unique objects/clues, and mysteries", () => {
  const objectIds = new Set();
  const clueIds = new Set();

  for (const setting of SETTINGS) {
    assert.ok(setting.exploration, `${setting.id} should define exploration data`);
    assert.ok(
      Array.isArray(setting.exploration.mysteries) && setting.exploration.mysteries.length >= 1,
      `${setting.id} should define at least one mystery`
    );

    const settingClues = new Set();
    for (const gate of setting.gates) {
      const room = setting.exploration.rooms?.[gate.id];
      assert.ok(room, `${setting.id} missing room for gate ${gate.id}`);
      assert.ok(room.objects.length >= 2, `${gate.id} should have at least 2 interactive objects`);

      for (const obj of room.objects) {
        assert.equal(objectIds.has(obj.id), false, `duplicate object id: ${obj.id}`);
        objectIds.add(obj.id);
        assert.ok(obj.name && obj.description, `${obj.id} must have name and description`);

        if (obj.clue) {
          assert.equal(clueIds.has(obj.clue.id), false, `duplicate clue id: ${obj.clue.id}`);
          clueIds.add(obj.clue.id);
          settingClues.add(obj.clue.id);
        }
      }
    }

    for (const mystery of setting.exploration.mysteries) {
      assert.ok(mystery.clueIds.length >= 2, `${mystery.id} should reference multiple clues`);
      for (const cid of mystery.clueIds) {
        assert.equal(settingClues.has(cid), true, `${mystery.id} references unknown clue ${cid}`);
      }
    }
  }

  assert.equal(SETTINGS.length, 4);
  assert.ok(clueIds.size >= 16);
});

test("Discovering all clues for a location resolves its mystery in the Investigation Journal", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;

  try {
    startNewGame(storage);
    enterSetting("hospital");

    inspectObject("hospital-clipboard");
    assert.equal(getJournalData().unresolvedMysteries.some(m => m.id === "mystery-hospital-ward"), true);

    chooseOption("spend:song");
    inspectObject("hospital-chart");
    inspectObject("hospital-wall-scratch");

    chooseOption("spend:name");
    inspectObject("hospital-phone");

    const journal = getJournalData();
    assert.equal(journal.unresolvedMysteries.some(m => m.id === "mystery-hospital-ward"), false);
    const resolved = journal.resolvedMysteries.find(m => m.id === "mystery-hospital-ward");
    assert.ok(resolved, "Hospital mystery should be resolved once all its clues are found");
    assert.equal(resolved.foundCount, resolved.totalCount);

    // Memory shifts also apply to Hospital clues when song/name were spent.
    const chartClue = journal.clues.find(c => c.id === "clue-hospital-chart");
    const clipboardClue = journal.clues.find(c => c.id === "clue-hospital-clipboard");
    assert.equal(chartClue.memoryAltered, true);
    assert.equal(clipboardClue.memoryAltered, true);
  } finally {
    delete globalThis.localStorage;
  }
});

test("Journal notes reflect spent-memory corruption and preserve literal user input", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;

  try {
    startNewGame(storage);
    enterSetting("library");
    inspectObject("library-ledger");
    chooseOption("spend:rain");
    chooseOption("try");
    confirmResult();
    submitNote("<b>rain</b> in the train");

    const journal = getJournalData();
    assert.equal(journal.notes.length, 1);
    assert.equal(journal.notes[0].text, "<b>████</b> in the train");
    assert.equal(journal.clues.length, 1);
    assert.equal(journal.clues[0].settingId, "library");
  } finally {
    delete globalThis.localStorage;
  }
});
