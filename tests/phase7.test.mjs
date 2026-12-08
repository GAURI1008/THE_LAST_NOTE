import assert from "node:assert/strict";
import test from "node:test";

import { SAVE_KEY, SETTINGS } from "../js/config.js";
import {
  chooseOption,
  confirmResult,
  consumeStorageWarning,
  debugCompleteCurrentSetting,
  debugSetLoop,
  debugSkipToFinalDoor,
  debugSpendAllCards,
  enterSetting,
  getState,
  loadGame,
  saveGame,
  startNewGame,
  submitNote,
  unspentCount
} from "../js/engine.js";
import { clearSave, loadState, saveState } from "../js/storage.js";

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

test("storage saves and loads matching version", () => {
  const storage = createMemoryStorage();
  const sample = { version: 1, phase: "hub", loop: 3 };
  assert.equal(saveState(sample, storage).ok, true);

  const loaded = loadState(1, storage);
  assert.equal(loaded.ok, true);
  assert.deepEqual(loaded.state, sample);
});

test("storage discards mismatched version quietly", () => {
  const storage = createMemoryStorage();
  storage.setItem(SAVE_KEY, JSON.stringify({ version: 999, phase: "hub" }));

  const loaded = loadState(1, storage);
  assert.equal(loaded.ok, true);
  assert.equal(loaded.state, null);
  assert.equal(storage.getItem(SAVE_KEY), null);
});

test("storage ignores corrupted JSON without crashing", () => {
  const storage = createMemoryStorage();
  storage.setItem(SAVE_KEY, "{not valid json!!!");

  const loaded = loadState(1, storage);
  assert.equal(loaded.ok, true);
  assert.equal(loaded.state, null);
  assert.equal(storage.getItem(SAVE_KEY), null);
});

test("storage wraps throwing storage calls in try/catch", () => {
  const brokenStorage = {
    getItem() {
      throw new Error("SecurityError");
    },
    setItem() {
      throw new Error("QuotaExceededError");
    },
    removeItem() {
      throw new Error("SecurityError");
    }
  };

  assert.equal(saveState({ version: 1 }, brokenStorage).ok, false);
  assert.equal(loadState(1, brokenStorage).ok, false);
  assert.equal(clearSave(brokenStorage).ok, false);
});

test("engine saveGame shows storage warning once on failure", () => {
  const brokenStorage = {
    setItem() {
      throw new Error("QuotaExceededError");
    }
  };
  startNewGame();
  assert.equal(saveGame(brokenStorage), false);
  assert.equal(consumeStorageWarning(), true);
  assert.equal(saveGame(brokenStorage), false);
  assert.equal(consumeStorageWarning(), false);
});

test("engine loadGame restores mid-gate, note screen, and hub states", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;

  try {
    // 1. Mid-gate (scene, gateIndex 1)
    startNewGame(storage);
    enterSetting("ship");
    chooseOption("spend:devface");
    assert.equal(getState().phase, "scene");
    assert.equal(getState().gateIndex, 1);

    startNewGame({ removeItem() {} });
    assert.equal(loadGame(storage), true);
    assert.equal(getState().phase, "scene");
    assert.equal(getState().currentSetting, "ship");
    assert.equal(getState().gateIndex, 1);
    assert.equal(unspentCount(), 5);

    // 2. Note screen
    chooseOption("try");
    confirmResult();
    assert.equal(getState().phase, "note");
    assert.equal(loadGame(storage), true);
    assert.equal(getState().phase, "note");
    assert.equal(getState().currentSetting, "ship");

    // 3. Hub screen
    submitNote("4-1-7 port");
    assert.equal(getState().phase, "hub");
    assert.equal(getState().loop, 2);
    assert.equal(loadGame(storage), true);
    assert.equal(getState().phase, "hub");
    assert.equal(getState().loop, 2);
    assert.deepEqual(getState().notes, ["4-1-7 port"]);
  } finally {
    delete globalThis.localStorage;
  }
});

test("debug helpers mutate state cleanly", () => {
  const storage = createMemoryStorage();
  globalThis.localStorage = storage;

  try {
    startNewGame(storage);
    enterSetting("ship");
    assert.equal(debugCompleteCurrentSetting(), true);
    assert.equal(getState().phase, "hub");
    assert.deepEqual(getState().completed, ["ship"]);

    assert.equal(debugSetLoop(9), true);
    assert.equal(getState().loop, 9);

    debugSpendAllCards();
    assert.equal(unspentCount(), 0);

    debugSkipToFinalDoor();
    assert.equal(getState().phase, "final");
    assert.equal(getState().completed.length, SETTINGS.length);
  } finally {
    delete globalThis.localStorage;
  }
});
