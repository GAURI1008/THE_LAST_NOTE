import assert from "node:assert/strict";
import test from "node:test";

import {
  chooseOption,
  connectClues,
  enterSetting,
  getCurrentRoom,
  getInspectedObjectDetail,
  getJournalData,
  getState,
  inspectObject,
  loadGame,
  performObjectAction,
  startNewGame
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

test("Ship objects expose hotspots, interactive actions, and clueShifts that persist across save/load", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;

  try {
    startNewGame(storage);
    assert.equal(enterSetting("ship"), true);

    const roomBefore = getCurrentRoom();
    assert.ok(roomBefore.objects.every(obj => obj.hotspot && typeof obj.hotspot.x === "number"));

    // Inspecting lockplate before manifest: clueShifted is false.
    inspectObject("ship-brass-plate");
    const lockBefore = getInspectedObjectDetail("ship-brass-plate");
    assert.equal(lockBefore.clueShifted, false);
    assert.equal(lockBefore.actions.length, 1);
    assert.equal(lockBefore.actions[0].completed, false);

    // Performing interactive action reveals the handwritten note and persists.
    const act1 = performObjectAction("ship-brass-plate", "trace-dials");
    assert.equal(act1.ok, true);
    assert.equal(act1.firstTime, true);
    assert.ok(act1.handwritingNote.includes("417"));

    const actRepeat = performObjectAction("ship-brass-plate", "trace-dials");
    assert.equal(actRepeat.ok, true);
    assert.equal(actRepeat.firstTime, false);

    // Discovering the boarding stub shifts how the brass lockplate reads.
    inspectObject("ship-manifest");
    const lockAfter = getInspectedObjectDetail("ship-brass-plate");
    assert.equal(lockAfter.clueShifted, true);
    assert.ok(lockAfter.description.includes("keep something in"));

    // Reload from storage and confirm action state persists.
    startNewGame({ removeItem() {} });
    assert.equal(loadGame(storage), true);
    assert.deepEqual(getState().objectInteractions["ship-brass-plate"], ["trace-dials"]);
  } finally {
    delete globalThis.localStorage;
  }
});

test("Journal Case Board connects valid Ship clues, rejects unrelated pairs, and persists", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;

  try {
    startNewGame(storage);
    enterSetting("ship");

    inspectObject("ship-brass-plate");
    inspectObject("ship-manifest");
    chooseOption("spend:rain");
    inspectObject("ship-yellow-jacket");

    // Unrelated pair (lockplate + jacket) should not match a connection.
    const miss = connectClues("clue-ship-lockplate", "clue-ship-jacket");
    assert.equal(miss.ok, true);
    assert.equal(miss.matched, false);

    // Valid pair (lockplate + manifest) should match and log a deduction.
    const hit = connectClues("clue-ship-lockplate", "clue-ship-manifest");
    assert.equal(hit.ok, true);
    assert.equal(hit.matched, true);
    assert.equal(hit.alreadyConnected, false);
    assert.equal(hit.connection.id, "conn-ship-417-contradiction");

    // Duplicate connection attempt is idempotent.
    const dup = connectClues("clue-ship-manifest", "clue-ship-lockplate");
    assert.equal(dup.ok, true);
    assert.equal(dup.matched, true);
    assert.equal(dup.alreadyConnected, true);

    const journal = getJournalData();
    assert.equal(journal.connections.length, 1);
    assert.equal(journal.connections[0].id, "conn-ship-417-contradiction");

    // Reload from storage and verify connection persists.
    startNewGame({ removeItem() {} });
    assert.equal(loadGame(storage), true);
    assert.deepEqual(getState().clueConnections, ["conn-ship-417-contradiction"]);
  } finally {
    delete globalThis.localStorage;
  }
});
