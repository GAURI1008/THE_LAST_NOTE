import { EFFECTS, SETTINGS } from "./config.js";
import { renderDebugPanel } from "./debug.js";
import { captureCardSnapshot, clearAshBurst, playAshBurst } from "./effects/ashBurst.js";
import { clearCandleCounter, renderCandleCounter, resetCandleCounter } from "./effects/candles.js";
import { clearCandlelight, renderCandlelight } from "./effects/candlelight.js";
import {
  playEndingChord,
  playFragmentAudioCue,
  playMemoryShiftChime,
  playUiInteractionSound,
  startSceneAmbience,
  stopCaveAmbience,
  stopDoorAmbience,
  stopSceneAmbience,
  unlockDoorAudio
} from "./effects/doorAudio.js";
import { applyEndingPayoff, clearEndingEffects } from "./effects/endingPayoffs.js";
import {
  cancelDoorTransition,
  cancelHubOpeningSequence,
  isDoorTransitionActive,
  isHubOpeningActive,
  resetFinalUnlockSequence,
  resetHubOpeningSequence
} from "./hub.js";
import { cancelActiveHold, cancelKeyboardHold, startKeyboardHold } from "./effects/holdToSpend.js";
import { captureNoteSnapshot, clearSealAnimation, playSealAnimation } from "./effects/sealAnimation.js";
import {
  attemptPuzzle,
  chooseDialogueTopic,
  chooseEnding,
  chooseOption,
  closeObjectInspection,
  confirmResult,
  connectClues,
  consumeStorageWarning,
  debugClearSave,
  debugCompleteCurrentSetting,
  debugSetLoop,
  debugSkipToFinalDoor,
  debugSpendAllCards,
  enterFinalDoor,
  enterSetting,
  getActiveGateConsequences,
  getCurrentDialogue,
  getCurrentGate,
  getCurrentPuzzle,
  getCurrentRoom,
  getEndingConsequences,
  getEndingDetails,
  getFinalReflections,
  getGateChoices,
  getInspectedObjectDetail,
  getJournalData,
  getReconstructionState,
  getState,
  inspectObject,
  inspectReconstructionNode,
  isFinalDoorUnlocked,
  latestNoteCorrupted,
  loadGame,
  makePuzzleDecision,
  performObjectAction,
  startNewGame,
  submitNote
} from "./engine.js";
import {
  announceToScreenReader,
  applyColourDrain,
  prefersReducedMotion,
  renderCreditsModal,
  renderEnding,
  renderFinal,
  renderHub,
  renderJournalModal,
  renderNote,
  renderResult,
  renderScene,
  renderTitle,
  renderUtilityBar
} from "./ui.js";

const REDUCED_MOTION_KEY = "lastNote:reducedMotion:v1";
const QUICK_SPEND_KEY = "lastNote:quickSpend:v1";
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

function loadQuickSpendPreference(isReducedMotion) {
  if (isReducedMotion) {
    saveQuickSpendPreference(true);
    return true;
  }
  try {
    const saved = window.localStorage.getItem(QUICK_SPEND_KEY);
    if (saved === "true" || saved === "false") {
      return saved === "true";
    }
  } catch {
    // Ignore storage errors and default to hold-to-spend.
  }
  return false;
}

function saveQuickSpendPreference(enabled) {
  try {
    window.localStorage.setItem(QUICK_SPEND_KEY, String(enabled));
  } catch {
    // Ignore storage errors; preference still applies for this session.
  }
}

let showTitle = true;
let reducedMotion = loadReducedMotionPreference();
let quickSpend = loadQuickSpendPreference(reducedMotion);
let hasSave = false;
let lastKnownFinalUnlocked = false;
let journalOpen = false;
let journalTab = "clues";
let selectedBoardClues = [];
let boardConnectionFeedback = null;
let creditsOpen = false;
let lastEndingPlayed = null;

function handleInspectObject(objectId) {
  unlockDoorAudio();
  const result = inspectObject(objectId);
  if (!result.inspected) return;
  render();
  const announcements = [];
  if (result.newlyDiscoveredClue) {
    playUiInteractionSound("clue");
    announcements.push(`Clue discovered: ${result.newlyDiscoveredClue.title}. Added to Investigation Journal.`);
  } else if (!result.newlyDiscoveredFragment) {
    playUiInteractionSound("inspect");
  }
  if (result.newlyDiscoveredFragment) {
    playFragmentAudioCue(result.newlyDiscoveredFragment.kind, {
      memoryAltered: result.newlyDiscoveredFragment.memoryAltered
    });
    announcements.push(`Memory fragment uncovered: ${result.newlyDiscoveredFragment.title}.`);
  }
  if (announcements.length > 0) {
    announceToScreenReader(announcements.join(" "));
  }
  app.querySelector(`[data-explore-object="${objectId}"]`)?.focus();
}

function handleChooseDialogueTopic(topicId) {
  unlockDoorAudio();
  const result = chooseDialogueTopic(topicId);
  if (!result.ok) return;
  playUiInteractionSound("dialogue");
  render();
  announceToScreenReader(`${result.speakerName} responds. ${result.insight || ""}`.trim());
  app.querySelector(`[data-dialogue-topic="${topicId}"]`)?.focus();
}

function handleInspectReconstructionNode(nodeId) {
  unlockDoorAudio();
  const updated = inspectReconstructionNode(nodeId);
  if (!updated) return;
  playFragmentAudioCue("flashback", { memoryAltered: false });
  render();
  const node = updated.nodes.find(n => n.id === nodeId);
  if (node) {
    announceToScreenReader(`Revisited ${node.title}. ${updated.visitedCount} of ${updated.totalCount} memories connected.`);
  }
  app.querySelector(`[data-recon-node="${nodeId}"]`)?.focus();
}

function handleCloseInspection() {
  if (!closeObjectInspection()) return;
  render();
}

function handlePerformObjectAction(objectId, actionId) {
  unlockDoorAudio();
  const result = performObjectAction(objectId, actionId);
  if (!result.ok) return;
  render();

  if (result.audioCue === "recording") {
    playFragmentAudioCue("recording", { memoryAltered: false });
  } else if (result.audioCue === "paper") {
    playFragmentAudioCue("letter", { memoryAltered: false });
  } else if (result.newlyDiscoveredClue) {
    playUiInteractionSound("clue");
  } else {
    playUiInteractionSound("inspect");
  }

  const parts = [];
  if (result.resultText) parts.push(result.resultText);
  if (result.handwritingNote) parts.push(`Note reads: ${result.handwritingNote}`);
  if (parts.length > 0) {
    announceToScreenReader(parts.join(" "));
  }
  app.querySelector(`[data-object-action="${actionId}"]`)?.focus();
}

function handleToggleBoardClue(clueId) {
  boardConnectionFeedback = null;
  if (selectedBoardClues.includes(clueId)) {
    selectedBoardClues = selectedBoardClues.filter(id => id !== clueId);
  } else if (selectedBoardClues.length >= 2) {
    selectedBoardClues = [selectedBoardClues[1], clueId];
  } else {
    selectedBoardClues = [...selectedBoardClues, clueId];
  }
  render();
  app.querySelector(`[data-board-clue="${clueId}"]`)?.focus();
}

function handleConnectBoardClues(clueIdA, clueIdB) {
  unlockDoorAudio();
  const result = connectClues(clueIdA, clueIdB);
  boardConnectionFeedback = {
    matched: Boolean(result.matched),
    message: result.message
  };
  if (result.matched) {
    playUiInteractionSound("clue");
    selectedBoardClues = [];
  } else {
    playUiInteractionSound("puzzleWrong");
  }
  render();
  announceToScreenReader(result.message);
}

function handleAttemptPuzzle(attemptId) {
  unlockDoorAudio();
  const result = attemptPuzzle(attemptId);
  if (!result.ok) return;
  playUiInteractionSound(result.solved ? "puzzleSolved" : "puzzleWrong");
  render();
  announceToScreenReader(
    result.solved
      ? `Puzzle solved. ${result.feedback}`
      : `Incorrect attempt. ${result.feedback}`
  );
  if (result.solved) {
    app.querySelector("[data-puzzle-decision]")?.focus();
  } else {
    app.querySelector(`[data-puzzle-attempt="${attemptId}"]`)?.focus();
  }
}

function handleMakePuzzleDecision(optionId) {
  unlockDoorAudio();
  const result = makePuzzleDecision(optionId);
  if (!result.ok) return;
  playUiInteractionSound("clue");
  render();
  announceToScreenReader(`Choice recorded. ${result.summary}`);
  app.querySelector("[data-puzzle-panel]")?.focus?.();
}

function handleOpenCredits() {
  creditsOpen = true;
  render();
  app.querySelector('[data-close-credits="true"]')?.focus();
}

function handleCloseCredits() {
  if (!creditsOpen) return;
  creditsOpen = false;
  render();
  app.querySelector('[data-open-credits="true"]')?.focus();
}

function handleReturnToTitle() {
  cancelDoorTransition();
  cancelHubOpeningSequence();
  clearAshBurst();
  clearSealAnimation();
  creditsOpen = false;
  journalOpen = false;
  hasSave = getState().phase !== "ending";
  showTitle = true;
  render();
}

function handleOpenJournal(tab = journalTab) {
  journalTab = tab;
  journalOpen = true;
  render();
  app.querySelector(`[data-journal-tab="${journalTab}"]`)?.focus();
}

function handleCloseJournal() {
  if (!journalOpen) return;
  journalOpen = false;
  boardConnectionFeedback = null;
  render();
  app.querySelector('[data-open-journal="true"]')?.focus();
}

function handleSelectJournalTab(tab) {
  journalTab = tab;
  boardConnectionFeedback = null;
  render();
  app.querySelector(`[data-journal-tab="${tab}"]`)?.focus();
}

function handleEnterSetting(settingId) {
  enterSetting(settingId);
  render();
}

function handleEnterFinal() {
  enterFinalDoor();
  render();
}

function handleChoose(choiceId) {
  const isSpend = typeof choiceId === "string" && choiceId.startsWith("spend:");
  const cardId = isSpend ? choiceId.slice("spend:".length) : null;
  const wasUnspent = cardId
    ? getState().memories.some(memory => memory.id === cardId && !memory.spent)
    : false;
  const cardSnapshot = wasUnspent && EFFECTS.ashBurst
    ? captureCardSnapshot(app, cardId)
    : null;

  chooseOption(choiceId);

  const afterState = getState();
  const spentCard = wasUnspent
    ? afterState.memories.find(memory => memory.id === cardId && memory.spent) ?? null
    : null;

  render();

  if (spentCard) {
    playMemoryShiftChime();
    if (EFFECTS.ashBurst) {
      playAshBurst(cardSnapshot, app, cardId);
    }
    announceToScreenReader(`${spentCard.text} — memory spent and forgotten. The environment shifts around you.`);
  }
}

function handleContinue() {
  confirmResult();
  render();
}

function handleSealNote(text) {
  unlockDoorAudio();
  const snapshot = EFFECTS.sealAnimation ? captureNoteSnapshot(app, text) : null;
  playUiInteractionSound("noteSeal");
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
  unlockDoorAudio();
  if (getState().phase === "ending") {
    handlePlayAgain();
    return;
  }
  showTitle = false;
  render();
}

function handleToggleReducedMotion() {
  reducedMotion = !reducedMotion;
  saveReducedMotionPreference(reducedMotion);
  if (reducedMotion) {
    quickSpend = true;
    saveQuickSpendPreference(true);
  }
  render();
  announceToScreenReader(reducedMotion ? "Reduced motion enabled." : "Reduced motion disabled.");
  app.querySelector('[data-reduced-motion-toggle="true"]')?.focus();
}

function handleToggleQuickSpend() {
  quickSpend = !quickSpend;
  saveQuickSpendPreference(quickSpend);
  render();
  announceToScreenReader(quickSpend ? "Quick spend enabled." : "Quick spend disabled.");
  app.querySelector('[data-quick-spend-toggle="true"]')?.focus();
}

function handlePlayAgain() {
  cancelDoorTransition();
  cancelHubOpeningSequence();
  resetFinalUnlockSequence();
  resetHubOpeningSequence();
  clearAshBurst();
  clearSealAnimation();
  resetCandleCounter();
  startNewGame();
  hasSave = false;
  showTitle = false;
  journalOpen = false;
  creditsOpen = false;
  lastEndingPlayed = null;
  journalTab = "clues";
  selectedBoardClues = [];
  boardConnectionFeedback = null;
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
  const state = getState();
  renderUtilityBar(app, {
    onNewGame: handlePlayAgain,
    showStorageWarning: consumeStorageWarning(),
    reducedMotion,
    onToggleReducedMotion: handleToggleReducedMotion,
    quickSpend,
    onToggleQuickSpend: handleToggleQuickSpend,
    journalClueCount: state.discoveredClues.length,
    onOpenJournal: handleOpenJournal
  });

  if (journalOpen) {
    renderJournalModal(app, getJournalData(), state, {
      activeTab: journalTab,
      onSelectTab: handleSelectJournalTab,
      onClose: handleCloseJournal,
      selectedClueIds: selectedBoardClues,
      onToggleClueSelection: handleToggleBoardClue,
      onConnectClues: handleConnectBoardClues,
      connectionFeedback: boardConnectionFeedback
    });
  }

  if (creditsOpen) {
    renderCreditsModal(app, {
      onClose: handleCloseCredits
    });
  }

  if (isDebugMode) {
    renderDebugPanel(app, state, {
      onSpendAll: handleDebugSpendAll,
      onCompleteSetting: handleDebugCompleteSetting,
      onSkipToFinal: handleDebugSkipToFinal,
      onSetLoop: handleDebugSetLoop,
      onClearSave: handleDebugClearSave
    });
  }
}

function handleGlobalKeydown(event) {
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  if (creditsOpen) {
    if (event.key === "Escape") {
      event.preventDefault();
      handleCloseCredits();
    }
    return;
  }

  if (showTitle) return;

  if (journalOpen) {
    if (event.key === "Escape") {
      event.preventDefault();
      handleCloseJournal();
    }
    return;
  }

  const tagName = event.target?.tagName;
  if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") {
    return;
  }

  if (event.key === "Escape") {
    if (getState().selectedObjectId) {
      event.preventDefault();
      handleCloseInspection();
      return;
    }
  }

  if (event.key === "j" || event.key === "J") {
    event.preventDefault();
    if (!event.repeat) {
      handleOpenJournal();
    }
    return;
  }

  const state = getState();
  if (state.phase === "result" && event.key === "Enter" && tagName !== "BUTTON") {
    event.preventDefault();
    handleContinue();
    return;
  }
  if (state.phase === "scene" || state.phase === "final") {
    if (event.key >= "1" && event.key <= "4") {
      const choiceBtn = app.querySelector(`[data-choice-index="${event.key}"]`);
      if (choiceBtn && !choiceBtn.disabled) {
        event.preventDefault();
        if (event.repeat) return;
        if (
          state.phase === "scene"
          && choiceBtn.dataset.choiceKind === "spend"
          && choiceBtn.dataset.spendMode === "hold"
        ) {
          startKeyboardHold(choiceBtn, event.key);
        } else {
          choiceBtn.click();
        }
      }
      return;
    }

    const isNext = event.key === "ArrowDown" || event.key === "ArrowRight";
    const isPrev = event.key === "ArrowUp" || event.key === "ArrowLeft";
    if (isNext || isPrev) {
      const choices = [...app.querySelectorAll("[data-choice-index]:not(:disabled)")];
      if (choices.length === 0) return;
      event.preventDefault();
      const currentIndex = choices.indexOf(document.activeElement);
      if (currentIndex === -1) {
        choices[isNext ? 0 : choices.length - 1].focus();
      } else {
        const step = isNext ? 1 : -1;
        choices[(currentIndex + step + choices.length) % choices.length].focus();
      }
    }
    return;
  }

  if (state.phase === "hub") {
    if (isDoorTransitionActive() || isHubOpeningActive()) {
      return;
    }

    if (event.key >= "1" && event.key <= "4") {
      const slotIndex = Number(event.key) - 1;
      const door = app.querySelector(`.ancient-door[data-door-slot="${slotIndex}"]`);
      if (door) {
        event.preventDefault();
        if (event.repeat) return;
        door.focus();
        door.click();
      }
      return;
    }

    const isNext = event.key === "ArrowRight" || event.key === "ArrowDown";
    const isPrev = event.key === "ArrowLeft" || event.key === "ArrowUp";
    const isFirst = event.key === "Home";
    const isLast = event.key === "End";
    if (!isNext && !isPrev && !isFirst && !isLast) return;

    const doors = [...app.querySelectorAll(".hub-door")];
    if (doors.length === 0) return;

    event.preventDefault();
    if (isFirst) {
      doors[0].focus();
      return;
    }
    if (isLast) {
      doors[doors.length - 1].focus();
      return;
    }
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

function handleGlobalKeyup(event) {
  if (event.key >= "1" && event.key <= "4") {
    cancelKeyboardHold(event.key);
  }
}

function render() {
  cancelActiveHold();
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

  if (showTitle || state.phase !== "hub") {
    cancelDoorTransition();
    cancelHubOpeningSequence();
    stopDoorAmbience();
    stopCaveAmbience();
  }

  if (!showTitle && (state.phase === "scene" || state.phase === "result" || state.phase === "note") && setting) {
    const spentRatio = state.memories.length > 0
      ? state.memories.filter(m => m.spent).length / state.memories.length
      : 0;
    startSceneAmbience(setting.theme, { memoryLossRatio: spentRatio });
  } else if (!showTitle && state.phase === "final") {
    startSceneAmbience("final", { memoryLossRatio: 0.25 });
  } else {
    stopSceneAmbience();
  }

  if (showTitle) {
    clearCandleCounter();
    renderTitle(app, {
      hasSave,
      reducedMotion,
      quickSpend,
      onStart: handleStartFromTitle,
      onNewGame: handlePlayAgain,
      onOpenCredits: handleOpenCredits,
      onToggleReducedMotion: handleToggleReducedMotion,
      onToggleQuickSpend: handleToggleQuickSpend
    });
    if (creditsOpen) {
      renderCreditsModal(app, { onClose: handleCloseCredits });
    }
    return;
  }

  if (state.phase === "hub") {
    const finalUnlocked = isFinalDoorUnlocked();
    renderHub(
      app,
      SETTINGS,
      state,
      latestNoteCorrupted(),
      finalUnlocked,
      handleEnterSetting,
      handleEnterFinal
    );
    if (finalUnlocked && !lastKnownFinalUnlocked) {
      announceToScreenReader("All four memory doors are restored. The Final Door is now unlocked.");
    }
    lastKnownFinalUnlocked = finalUnlocked;
  } else if (state.phase === "result" && setting) {
    renderResult(app, setting, state, handleContinue);
  } else if (state.phase === "note" && setting) {
    renderNote(app, setting, state, latestNoteCorrupted(), handleSealNote);
  } else if (state.phase === "final") {
    renderFinal(app, state, handleChooseEnding, {
      reflections: getFinalReflections(),
      reconstruction: getReconstructionState(),
      onInspectReconstructionNode: handleInspectReconstructionNode
    });
  } else if (state.phase === "ending") {
    renderEnding(app, state, handlePlayAgain, {
      consequences: getEndingConsequences(),
      endingDetails: getEndingDetails(),
      onReturnTitle: handleReturnToTitle,
      onOpenCredits: handleOpenCredits
    });
    if (lastEndingPlayed !== state.ending) {
      lastEndingPlayed = state.ending;
      playEndingChord(state.ending);
    }
  } else {
    const gate = getCurrentGate();
    const choices = getGateChoices();
    const { sceneNotes } = getActiveGateConsequences();
    if (gate && setting) {
      renderScene(app, setting, state, gate, choices, handleChoose, latestNoteCorrupted(), {
        quickSpend,
        room: getCurrentRoom(),
        inspectedDetail: getInspectedObjectDetail(),
        onInspectObject: handleInspectObject,
        onCloseInspection: handleCloseInspection,
        onPerformObjectAction: handlePerformObjectAction,
        dialogue: getCurrentDialogue(),
        onChooseDialogueTopic: handleChooseDialogueTopic,
        puzzle: getCurrentPuzzle(),
        onAttemptPuzzle: handleAttemptPuzzle,
        onMakeDecision: handleMakePuzzleDecision,
        onOpenJournal: handleOpenJournal,
        consequenceNotes: sceneNotes
      });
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
document.addEventListener("keyup", handleGlobalKeyup);
window.addEventListener("blur", cancelActiveHold);
render();
