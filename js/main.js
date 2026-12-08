import { SETTINGS } from "./config.js";
import {
  chooseEnding,
  chooseOption,
  confirmResult,
  enterFinalDoor,
  enterSetting,
  getCurrentGate,
  getGateChoices,
  getState,
  isFinalDoorUnlocked,
  latestNoteCorrupted,
  startNewGame,
  submitNote
} from "./engine.js";
import {
  renderEnding,
  renderFinal,
  renderHub,
  renderNote,
  renderResult,
  renderScene
} from "./ui.js";

const app = document.getElementById("app");

function handleEnterSetting(settingId) {
  enterSetting(settingId);
  render();
}

function handleEnterFinal() {
  enterFinalDoor();
  render();
}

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

function handleChooseEnding(finalChoice) {
  chooseEnding(finalChoice);
  render();
}

function handlePlayAgain() {
  startNewGame();
  render();
}

function render() {
  const state = getState();
  const setting = SETTINGS.find(item => item.id === state.currentSetting) ?? null;
  const isSettingScreen = state.phase === "scene" || state.phase === "result" || state.phase === "note";
  document.body.dataset.theme = isSettingScreen && setting ? setting.theme : "hub";

  if (state.phase === "hub") {
    renderHub(
      app,
      SETTINGS,
      state,
      latestNoteCorrupted(),
      isFinalDoorUnlocked(),
      handleEnterSetting,
      handleEnterFinal
    );
    return;
  }

  if (state.phase === "result" && setting) {
    renderResult(app, setting, state, handleContinue);
    return;
  }

  if (state.phase === "note" && setting) {
    renderNote(app, setting, state, latestNoteCorrupted(), handleSealNote);
    return;
  }

  if (state.phase === "final") {
    renderFinal(app, state, handleChooseEnding);
    return;
  }

  if (state.phase === "ending") {
    renderEnding(app, state, handlePlayAgain);
    return;
  }

  const gate = getCurrentGate();
  const choices = getGateChoices();
  if (gate && setting) {
    renderScene(app, setting, state, gate, choices, handleChoose, latestNoteCorrupted());
  }
}

startNewGame();
render();
