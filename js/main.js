import { SETTINGS } from "./config.js";
import { renderDebugPanel } from "./debug.js";
import {
  chooseEnding,
  chooseOption,
  confirmResult,
  consumeStorageWarning,
  debugClearSave,
  debugCompleteCurrentSetting,
  debugSetLoop,
  debugSkipToFinalDoor,
  debugSpendAllCards,
  enterFinalDoor,
  enterSetting,
  getCurrentGate,
  getGateChoices,
  getState,
  isFinalDoorUnlocked,
  latestNoteCorrupted,
  loadGame,
  startNewGame,
  submitNote
} from "./engine.js";
import {
  applyColourDrain,
  renderEnding,
  renderFinal,
  renderHub,
  renderNote,
  renderResult,
  renderScene,
  renderUtilityBar
} from "./ui.js";

const app = document.getElementById("app");
const isDebugMode = new URLSearchParams(window.location.search).get("debug") === "1";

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

function handleDebugSpendAll() {
  debugSpendAllCards();
  render();
}

function handleDebugCompleteSetting() {
  debugCompleteCurrentSetting();
  render();
}

function handleDebugSkipToFinal() {
  debugSkipToFinalDoor();
  render();
}

function handleDebugSetLoop(loopValue) {
  debugSetLoop(loopValue);
  render();
}

function handleDebugClearSave() {
  debugClearSave();
  render();
}

function renderExtras() {
  renderUtilityBar(app, {
    onNewGame: handlePlayAgain,
    showStorageWarning: consumeStorageWarning()
  });

  if (isDebugMode) {
    renderDebugPanel(app, getState(), {
      onSpendAll: handleDebugSpendAll,
      onCompleteSetting: handleDebugCompleteSetting,
      onSkipToFinal: handleDebugSkipToFinal,
      onSetLoop: handleDebugSetLoop,
      onClearSave: handleDebugClearSave
    });
  }
}

function render() {
  const state = getState();
  const setting = SETTINGS.find(item => item.id === state.currentSetting) ?? null;
  const isSettingScreen = state.phase === "scene" || state.phase === "result" || state.phase === "note";
  document.body.dataset.theme = isSettingScreen && setting ? setting.theme : "hub";
  applyColourDrain(state.memories);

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
  } else if (state.phase === "result" && setting) {
    renderResult(app, setting, state, handleContinue);
  } else if (state.phase === "note" && setting) {
    renderNote(app, setting, state, latestNoteCorrupted(), handleSealNote);
  } else if (state.phase === "final") {
    renderFinal(app, state, handleChooseEnding);
  } else if (state.phase === "ending") {
    renderEnding(app, state, handlePlayAgain);
  } else {
    const gate = getCurrentGate();
    const choices = getGateChoices();
    if (gate && setting) {
      renderScene(app, setting, state, gate, choices, handleChoose, latestNoteCorrupted());
    }
  }

  renderExtras();
}

loadGame();
render();
