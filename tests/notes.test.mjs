import assert from "node:assert/strict";
import test from "node:test";

import { NOTE_MAX_CHARS, SETTINGS } from "../js/config.js";
import {
  chooseOption,
  confirmResult,
  enterSetting,
  getGateChoices,
  getState,
  latestNoteCorrupted,
  startNewGame,
  submitNote
} from "../js/engine.js";
import { clampNoteText, corruptNote } from "../js/notes.js";

test("corruptNote leaves unspent keywords intact and blurs spent whole words only", () => {
  const memories = [
    { id: "rain", keywords: ["rain"], spent: false },
    { id: "devface", keywords: ["Dev", "brother"], spent: true }
  ];

  assert.equal(corruptNote("rain and Dev", memories), "rain and ███");

  const withRainSpent = [
    { id: "rain", keywords: ["rain"], spent: true }
  ];
  assert.equal(
    corruptNote("Take the train in the rain, Rainy day", withRainSpent),
    "Take the train in the ████, Rainy day"
  );
});

test("corruptNote escapes regex special characters in keywords", () => {
  const memories = [{ id: "custom", keywords: ["a+b"], spent: true }];
  assert.equal(corruptNote("aab", memories), "aab");
});

test("Phase 2 test note is removed and failing then writing a clue unlocks clue option next loop", () => {
  startNewGame();
  enterSetting(SETTINGS[0].id);

  assert.deepEqual(getState().notes, []);
  assert.equal(
    getGateChoices().some(choice => choice.kind === "clue"),
    false,
    "clue should not appear before any note is written"
  );

  chooseOption("try");
  assert.equal(getState().phase, "result");
  assert.equal(getState().lastResult, "fail");

  confirmResult();
  assert.equal(getState().phase, "note");

  submitNote("Ask for the ember shelf");
  assert.equal(getState().loop, 2);
  assert.equal(getState().phase, "hub");
  assert.equal(enterSetting(SETTINGS[0].id), true);
  assert.equal(getState().phase, "scene");
  assert.equal(
    getGateChoices().some(choice => choice.kind === "clue"),
    true,
    "clue should appear after sealing note with ember"
  );
});

test("clue matching uses only the latest note after corruption", () => {
  startNewGame();
  enterSetting(SETTINGS[0].id);

  submitNote("ember");
  enterSetting(SETTINGS[0].id);
  assert.equal(getGateChoices().some(choice => choice.kind === "clue"), true);

  // Writing a newer note without "ember" replaces the active note for clue matching.
  submitNote("lullaby");
  enterSetting(SETTINGS[0].id);
  assert.equal(getGateChoices().some(choice => choice.kind === "clue"), false);

  // Spend "rain" (gate 1) and verify "rain" is corrupted in latestNoteCorrupted while "train" is not.
  chooseOption("spend:rain");
  submitNote("rain train ember");
  enterSetting(SETTINGS[0].id);
  assert.equal(latestNoteCorrupted(), "████ train ember");
  assert.equal(getGateChoices().some(choice => choice.kind === "clue"), true);
});

test("empty notes are allowed and notes over 80 chars are clamped", () => {
  startNewGame();
  enterSetting(SETTINGS[0].id);

  submitNote("");
  assert.equal(getState().notes.at(-1), "");
  assert.equal(getState().loop, 2);

  const overlong = "x".repeat(NOTE_MAX_CHARS + 25);
  assert.equal(clampNoteText(overlong).length, NOTE_MAX_CHARS);
  submitNote(overlong);
  assert.equal(getState().notes.at(-1).length, NOTE_MAX_CHARS);
});
