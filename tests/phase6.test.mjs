import assert from "node:assert/strict";
import test from "node:test";

import { KEEP_THRESHOLD, MAX_LOOPS, SETTINGS } from "../js/config.js";
import {
  chooseEnding,
  chooseOption,
  confirmResult,
  enterFinalDoor,
  enterSetting,
  getGateChoices,
  getState,
  isFinalDoorUnlocked,
  startNewGame,
  submitNote,
  unspentCount
} from "../js/engine.js";

function completeAllFourSettingsWithTwoSpends() {
  startNewGame();

  // The Ship (Loops 1-3, 1 spend: mum)
  assert.equal(enterSetting("ship"), true);
  chooseOption("try");
  confirmResult();
  submitNote("4-1-7");

  enterSetting("ship");
  assert.equal(getGateChoices().some(c => c.id === "clue"), true);
  chooseOption("clue");
  chooseOption("try");
  confirmResult();
  submitNote("4-1-7 port");

  enterSetting("ship");
  chooseOption("clue");
  chooseOption("clue");
  chooseOption("spend:mum");
  assert.equal(getState().lastResult, "success");
  confirmResult();
  submitNote("");

  // The Hospital (Loops 4-6, 1 spend: devface)
  assert.equal(enterSetting("hospital"), true);
  chooseOption("try");
  confirmResult();
  submitNote("ella");

  enterSetting("hospital");
  assert.equal(getGateChoices().some(c => c.id === "clue"), true);
  chooseOption("clue");
  chooseOption("try");
  confirmResult();
  submitNote("ella 0-9-2-2");

  enterSetting("hospital");
  chooseOption("clue");
  chooseOption("clue");
  chooseOption("spend:devface");
  assert.equal(getState().lastResult, "success");
  confirmResult();
  submitNote("");

  // The Library (Loops 7-10, 0 spends)
  assert.equal(enterSetting("library"), true);
  chooseOption("try");
  confirmResult();
  submitNote("ember");

  enterSetting("library");
  chooseOption("clue");
  chooseOption("try");
  confirmResult();
  submitNote("ember lullaby");

  enterSetting("library");
  chooseOption("clue");
  chooseOption("clue");
  chooseOption("try");
  confirmResult();
  submitNote("ember lullaby left 3");

  enterSetting("library");
  chooseOption("clue");
  chooseOption("clue");
  chooseOption("clue");
  assert.equal(getState().lastResult, "success");
  confirmResult();
  submitNote("");

  // The Train (Loops 11-14, 0 spends)
  assert.equal(enterSetting("train"), true);
  chooseOption("try");
  confirmResult();
  submitNote("12");

  enterSetting("train");
  chooseOption("clue");
  chooseOption("try");
  confirmResult();
  submitNote("12 lina");

  enterSetting("train");
  chooseOption("clue");
  chooseOption("clue");
  chooseOption("try");
  confirmResult();
  submitNote("12 lina hold");

  enterSetting("train");
  chooseOption("clue");
  chooseOption("clue");
  chooseOption("clue");
  assert.equal(getState().lastResult, "success");
  confirmResult();
  submitNote("");
}

test("Phase 6 config sets all 4 settings and MAX_LOOPS = 14", () => {
  assert.deepEqual(
    SETTINGS.map(s => s.id),
    ["ship", "hospital", "library", "train"]
  );
  assert.equal(MAX_LOOPS, 14);
});

test("All four doors yield 4 fragments, unlock final door on loop 14, and reach Keep Yourself", () => {
  completeAllFourSettingsWithTwoSpends();

  const state = getState();
  assert.deepEqual(state.completed, ["ship", "hospital", "library", "train"]);
  assert.equal(state.fragments.length, 4);
  assert.equal(state.loop, MAX_LOOPS + 1);
  assert.equal(unspentCount() >= KEEP_THRESHOLD, true);
  assert.equal(state.phase, "hub");
  assert.equal(isFinalDoorUnlocked(), true);

  assert.equal(enterFinalDoor(), true);
  assert.equal(getState().phase, "final");

  chooseEnding("remember");
  assert.equal(getState().phase, "ending");
  assert.equal(getState().ending, "keep");
});

test("Final door choice Let go reaches Let Go ending", () => {
  completeAllFourSettingsWithTwoSpends();
  assert.equal(enterFinalDoor(), true);
  chooseEnding("letgo");
  assert.equal(getState().phase, "ending");
  assert.equal(getState().ending, "letgo");
});

test("Exceeding MAX_LOOPS = 14 with fewer than 4 fragments triggers Fade ending", () => {
  startNewGame();
  for (let i = 0; i < MAX_LOOPS; i += 1) {
    enterSetting("ship");
    chooseOption("try");
    confirmResult();
    submitNote("");
  }
  assert.equal(getState().loop, MAX_LOOPS + 1);
  assert.equal(getState().phase, "ending");
  assert.equal(getState().ending, "fade");
});
