import { EFFECTS, SETTINGS } from "./config.js";
import { renderDebugPanel } from "./debug.js";
import { clearCandleCounter, renderCandleCounter } from "./effects/candles.js";
import { clearCandlelight, renderCandlelight } from "./effects/candlelight.js";
import { applyEndingPayoff, clearEndingEffects } from "./effects/endingPayoffs.js";
import { captureNoteSnapshot, playSealAnimation } from "./effects/sealAnimation.js";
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
  prefersReducedMotion,
  renderEnding,
  renderFinal,
  renderHub,
  renderNote,
  renderResult,
  renderScene,
  renderTitle,
  renderUtilityBar
} from "./ui.js";

const REDUCED_MOTION_KEY = "lastNote:reducedMotion:v1";
const app = document.getElementById("app");
const isDebugMode = new URLSearchParams(window.location.search).get("debug") === "1";

function loadReducedMotionPreference() {
  try {
    const saved = window.localStorage.getItem(REDUCED_MOTION_KEY);
    if (saved === "true" || saved === "false") {
      return saved === "true";
    }
  } catch {
    // Ignore storage errors and fall back to OS preference.
  }
  return prefersReducedMotion();
}

function saveReducedMotionPreference(enabled) {
  try {
    window.localStorage.setItem(REDUCED_MOTION_KEY, String(enabled));
  } catch {
    // Ignore storage errors; preference still applies for this session.
  }
}

let showTitle = true;
let reducedMotion = loadReducedMotionPreference();
let hasSave = false;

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
  const snapshot = EFFECTS.sealAnimation ? captureNoteSnapshot(app, text) : null;
  submitNote(text);
  render();
  if (EFFECTS.sealAnimation && snapshot) {
    playSealAnimation(snapshot);
  }
}

function handleChooseEnding(finalChoice) {
  chooseEnding(finalChoice);
  render();
}

function handleStartFromTitle() {
  showTitle = false;
  render();
}

function handleToggleReducedMotion() {
  reducedMotion = !reducedMotion;
  saveReducedMotionPreference(reducedMotion);
  render();
  app.querySelector('[data-reduced-motion-toggle="true"]')?.focus();
}

function handlePlayAgain() {
  startNewGame();
  hasSave = false;
  showTitle = false;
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

function handleGlobalKeydown(event) {
  if (showTitle || event.ctrlKey || event.metaKey || event.altKey) return;

  const tagName = event.target?.tagName;
  if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") {
    return;
  }

  const state = getState();
  if (state.phase === "scene" || state.phase === "final") {
    if (event.key >= "1" && event.key <= "4") {
      const choiceBtn = app.querySelector(`[data-choice-index="${event.key}"]`);
      if (choiceBtn && !choiceBtn.disabled) {
        event.preventDefault();
        choiceBtn.click();
      }
    }
    return;
  }

  if (state.phase === "hub") {
    const isNext = event.key === "ArrowRight" || event.key === "ArrowDown";
    const isPrev = event.key === "ArrowLeft" || event.key === "ArrowUp";
    if (!isNext && !isPrev) return;

    const doors = [...app.querySelectorAll(".hub-door:not(:disabled)")];
    if (doors.length === 0) return;

    event.preventDefault();
    const currentIndex = doors.indexOf(document.activeElement);
    if (currentIndex === -1) {
      doors[isNext ? 0 : doors.length - 1].focus();
    } else {
      const step = isNext ? 1 : -1;
      const nextIndex = (currentIndex + step + doors.length) % doors.length;
      doors[nextIndex].focus();
    }
  }
}

function render() {
  const state = getState();
  const setting = SETTINGS.find(item => item.id === state.currentSetting) ?? null;
  const isSettingScreen = !showTitle && (state.phase === "scene" || state.phase === "result" || state.phase === "note");
  const isEndingScreen = !showTitle && state.phase === "ending";
  document.body.dataset.theme = isSettingScreen && setting ? setting.theme : "hub";
  document.body.dataset.reducedMotion = String(reducedMotion);

  if (!isEndingScreen) {
    clearEndingEffects();
    if (EFFECTS.colourDrain) {
      applyColourDrain(state.memories);
    }
    if (EFFECTS.candlelight) {
      renderCandlelight();
    } else {
      clearCandlelight();
    }
  } else {
    clearCandlelight();
  }

  if (showTitle) {
    clearCandleCounter();
    renderTitle(app, {
      hasSave,
      reducedMotion,
      onStart: handleStartFromTitle,
      onToggleReducedMotion: handleToggleReducedMotion
    });
    return;
  }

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

  const showCandles = EFFECTS.candles
    && (state.phase === "hub" || state.phase === "scene" || state.phase === "note");
  if (showCandles) {
    renderCandleCounter({ loop: state.loop });
  } else {
    clearCandleCounter();
  }

  if (isEndingScreen && EFFECTS.endingPayoffs) {
    applyEndingPayoff({
      ending: state.ending,
      memories: state.memories,
      settings: SETTINGS,
      app
    });
  }
}

hasSave = loadGame();
document.addEventListener("keydown", handleGlobalKeydown);
render();
