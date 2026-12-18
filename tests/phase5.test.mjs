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

test("Section 11.2 four-setting run reaches the final door and Keep Yourself ending", () => {
  startNewGame();
  assert.equal(MAX_LOOPS, 4 * SETTINGS.length - 2);
  assert.equal(getState().phase, "hub");
  assert.equal(isFinalDoorUnlocked(), false);

  // Loop 1: fail Library gate 1, learn ember. Write "ember".
  assert.equal(enterSetting("library"), true);
  chooseOption("try");
  assert.equal(getState().lastResult, "fail");
  confirmResult();
  submitNote("ember");
  assert.equal(getState().loop, 2);
  assert.equal(getState().phase, "hub");

  // Loop 2: use ember, fail gate 2, learn lullaby. Write "ember lullaby".
  enterSetting("library");
  assert.equal(getGateChoices().some(c => c.id === "clue"), true);
  chooseOption("clue");
  chooseOption("try");
  assert.equal(getState().lastResult, "fail");
  confirmResult();
  submitNote("ember lullaby");
  assert.equal(getState().loop, 3);
  assert.equal(getState().phase, "hub");

  // Loop 3: use both clues, spend a card on gate 3. Library complete.
  enterSetting("library");
  chooseOption("clue");
  chooseOption("clue");
  chooseOption("spend:devface");
  assert.equal(getState().lastResult, "success");
  assert.deepEqual(getState().completed, ["library"]);
  confirmResult();
  submitNote("");
  assert.equal(getState().loop, 4);
  assert.equal(getState().phase, "hub");

  // Completed setting cannot be re-entered.
  assert.equal(enterSetting("library"), false);
  assert.equal(isFinalDoorUnlocked(), false);

  // Loop 4: fail Ship gate 1, learn 417. Write "417".
  assert.equal(enterSetting("ship"), true);
  chooseOption("try");
  assert.equal(getState().lastResult, "fail");
  confirmResult();
  submitNote("417");
  assert.equal(getState().loop, 5);
  assert.equal(getState().phase, "hub");

  // Loop 5: use 417, spend a card on gate 2 and a card on gate 3. Ship complete.
  enterSetting("ship");
  chooseOption("clue");
  chooseOption("spend:song");
  chooseOption("spend:mum");
  assert.equal(getState().lastResult, "success");
  assert.deepEqual(getState().completed, ["library", "ship"]);
  confirmResult();
  submitNote("09/22 6 home");

  // Loop 6: complete Hospital using clues only.
  assert.equal(enterSetting("hospital"), true);
  chooseOption("clue");
  chooseOption("clue");
  chooseOption("clue");
  assert.equal(getState().lastResult, "success");
  confirmResult();
  submitNote("12 glass wake");

  // Loop 7: complete Train using clues only.
  assert.equal(enterSetting("train"), true);
  chooseOption("clue");
  chooseOption("clue");
  chooseOption("clue");
  assert.equal(getState().lastResult, "success");
  confirmResult();
  submitNote("");

  // Result: 3 cards spent, final door open, 3 cards unspent.
  assert.equal(unspentCount(), 3);
  assert.equal(unspentCount() >= KEEP_THRESHOLD, true);
  assert.equal(getState().phase, "hub");
  assert.equal(isFinalDoorUnlocked(), true);

  assert.equal(enterFinalDoor(), true);
  assert.equal(getState().phase, "final");

  chooseEnding("remember");
  assert.equal(getState().phase, "ending");
  assert.equal(getState().ending, "keep");
});

test("Section 11.2 zero-spend run hits loop cap and triggers Fade ending", () => {
  startNewGame();

  // Complete Library with 0 spends in 4 loops.
  enterSetting("library");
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
  assert.deepEqual(getState().completed, ["library"]);
  assert.equal(getState().loop, 5);

  // Spend remaining loops failing Ship until exceeding MAX_LOOPS with fewer than 4 settings completed.
  while (getState().loop <= MAX_LOOPS) {
    enterSetting("ship");
    chooseOption("try");
    confirmResult();
    submitNote("417");
  }

  assert.equal(getState().loop, MAX_LOOPS + 1);
  assert.equal(unspentCount(), 6);
  assert.equal(getState().completed.length, 1);
  assert.equal(getState().phase, "ending");
  assert.equal(getState().ending, "fade");
});

test("Completing final setting on exactly loop = MAX_LOOPS still unlocks the final door", () => {
  startNewGame();

  // Complete first three settings cleanly via notes, then pad loops until loop === MAX_LOOPS.
  submitNote("417 port yellow");
  enterSetting("ship");
  chooseOption("clue");
  chooseOption("clue");
  chooseOption("clue");
  confirmResult();
  submitNote("09/22 6 home");

  enterSetting("hospital");
  chooseOption("clue");
  chooseOption("clue");
  chooseOption("clue");
  confirmResult();
  submitNote("ember lullaby left 3");

  enterSetting("library");
  chooseOption("clue");
  chooseOption("clue");
  chooseOption("clue");
  confirmResult();
  submitNote("");

  while (getState().loop < MAX_LOOPS) {
    enterSetting("train");
    chooseOption("try");
    confirmResult();
    submitNote("12 glass wake");
  }

  assert.equal(getState().loop, MAX_LOOPS);
  enterSetting("train");
  chooseOption("clue");
  chooseOption("clue");
  chooseOption("clue");
  confirmResult();
  submitNote("");

  assert.equal(getState().loop, MAX_LOOPS + 1);
  assert.equal(getState().completed.length, SETTINGS.length);
  assert.equal(getState().phase, "hub");
  assert.equal(isFinalDoorUnlocked(), true);
  assert.equal(getState().ending, null);
});
