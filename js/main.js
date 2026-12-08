import { SETTINGS } from "./config.js";
import {
  chooseOption,
  confirmResult,
  enterSetting,
  getCurrentGate,
  getGateChoices,
  getState,
  latestNoteCorrupted,
  startNewGame,
  submitNote
} from "./engine.js";
import { renderNote, renderResult, renderScene } from "./ui.js";

const app = document.getElementById("app");

function handleChoose(choiceId) {
  chooseOption(choiceId);
  render();
}

function handleContinue() {
  confirmResult();
  render();
}

function handleSealNote(text) {
  submitNote(text);
  render();
}

function render() {
  const state = getState();
  const setting = SETTINGS.find(item => item.id === state.currentSetting) ?? SETTINGS[0];
  document.body.dataset.theme = setting.theme;

  if (state.phase === "result") {
    renderResult(app, setting, state, handleContinue);
    return;
  }

  if (state.phase === "note") {
    renderNote(app, setting, state, latestNoteCorrupted(), handleSealNote);
    return;
  }

  const gate = getCurrentGate();
  const choices = getGateChoices();
  if (gate) {
    renderScene(app, setting, state, gate, choices, handleChoose, latestNoteCorrupted());
  }
}

startNewGame();
enterSetting(SETTINGS[0].id);
render();
