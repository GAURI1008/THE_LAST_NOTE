import { EFFECTS, HOLD_SPEND_MS, MAX_LOOPS, NOTE_MAX_CHARS } from "./config.js";
import { ENDINGS, FINAL } from "./data/endings.js";
import { attachHoldToSpend } from "./effects/holdToSpend.js";
import {
  getAudioVolume,
  isDoorAudioEnabled,
  setAudioVolume,
  setDoorAudioEnabled,
  startCaveAmbience,
  unlockDoorAudio
} from "./effects/doorAudio.js";
import { buildPolaroidCardContent } from "./effects/polaroidCards.js";
import { appendStoryText } from "./effects/storyForgets.js";
import {
  applyCaveMemoryState,
  attachCaveParallax,
  createCaveMemoryInventory,
  createCaveStoneNote,
  createCaveWorld,
  createHubDoors,
  startHubOpeningSequence
} from "./hub.js";
import { createNoteEditor } from "./notes.js";

let knownSpentIds = null;
let announceTimerId = null;

export function prefersReducedMotion() {
  return typeof window !== "undefined"
    && typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function isReducedMotionEnabled() {
  return (typeof document !== "undefined" && document.body?.dataset?.reducedMotion === "true")
    || prefersReducedMotion();
}

export function announceToScreenReader(message) {
  if (typeof document === "undefined" || !message) return;
  let announcer = document.getElementById("sr-announcer");
  if (!announcer) {
    announcer = document.createElement("p");
    announcer.id = "sr-announcer";
    announcer.className = "sr-only";
    announcer.setAttribute("aria-live", "polite");
    announcer.setAttribute("aria-atomic", "true");
    document.body.append(announcer);
  }
  // Clear first and update on the next tick so screen readers always announce across full re-renders.
  if (announceTimerId !== null) {
    clearTimeout(announceTimerId);
    announceTimerId = null;
  }
  announcer.textContent = "";
  announceTimerId = setTimeout(() => {
    announceTimerId = null;
    announcer.textContent = message;
  }, 20);
}

export function computeSaturation(memories) {
  const total = memories.length || 6;
  const spentCount = memories.filter(memory => memory.spent).length;
  return Number((1 - 0.7 * (spentCount / total)).toFixed(4));
}

export function applyColourDrain(memories) {
  document.body.style.setProperty("--sat", String(computeSaturation(memories)));
}

function appendClueSpans(parent, text) {
  const parts = text.split(/(\[\[.*?\]\])/g);
  for (const part of parts) {
    if (part.startsWith("[[") && part.endsWith("]]")) {
      const mark = document.createElement("mark");
      mark.className = "clue-highlight";
      mark.textContent = part.slice(2, -2);
      parent.append(mark);
    } else if (part) {
      parent.append(document.createTextNode(part));
    }
  }
}

function appendClueHighlightedText(parent, text, memories = []) {
  // Run token resolution first, then clue highlighting on the resolved text.
  appendStoryText(parent, text, memories, { appendText: appendClueSpans });
}

function createLayout() {
  const main = document.createElement("main");
  main.className = "min-h-screen flex items-center justify-center p-6";

  const card = document.createElement("section");
  card.className = "max-w-xl w-full space-y-6";

  main.append(card);
  return { main, card };
}

function createLoopCounterLabel(loop) {
  const label = document.createElement("span");
  if (EFFECTS.candles) {
    label.className = "sr-only";
    label.setAttribute("aria-live", "polite");
    label.textContent = `Loop ${loop} of ${MAX_LOOPS}`;
  } else {
    label.textContent = `Loop ${loop} / ${MAX_LOOPS}`;
  }
  return label;
}

function createSpendWarningBanner() {
  const banner = document.createElement("p");
  banner.setAttribute("role", "status");
  banner.className = "text-sm px-4 py-2.5 rounded-lg border";
  banner.style.borderColor = "var(--accent)";
  banner.style.backgroundColor = "color-mix(in srgb, var(--accent) 12%, transparent)";
  banner.textContent = "Spent memories never return, even if the loop fails.";
  return banner;
}

function createMemoryTray(memories) {
  const section = document.createElement("section");
  section.className = "pt-4 border-t border-current/15 space-y-3";
  section.setAttribute("aria-label", "Memories");

  const heading = document.createElement("h2");
  heading.className = "text-xs uppercase tracking-wider opacity-65";
  heading.textContent = "Memories";
  section.append(heading);

  const grid = document.createElement("div");
  grid.className = EFFECTS.polaroidCards
    ? "grid grid-cols-2 sm:grid-cols-3 gap-3.5 pt-1"
    : "grid grid-cols-2 sm:grid-cols-3 gap-2.5";
  grid.setAttribute("role", "list");

  const isFirstRender = knownSpentIds === null;
  const previousSpent = knownSpentIds ?? new Set();
  const newlySpentNames = [];

  for (const memory of memories) {
    const card = document.createElement("div");
    card.className = EFFECTS.polaroidCards
      ? "memory-card flex flex-col"
      : "memory-card rounded-lg border border-current/20 px-3 py-2.5 flex flex-col gap-1";
    card.setAttribute("role", "listitem");
    card.dataset.memoryId = memory.id;
    card.dataset.spent = String(memory.spent);

    if (memory.spent) {
      card.setAttribute("aria-label", `${memory.text} — forgotten`);
      const newlySpent = !isFirstRender && !previousSpent.has(memory.id);
      if (newlySpent) {
        newlySpentNames.push(memory.text);
      }
      card.classList.add("is-spent");
    }

    if (EFFECTS.polaroidCards) {
      buildPolaroidCardContent(card, memory);
    } else {
      const top = document.createElement("div");
      top.className = "flex items-center gap-2 text-sm";

      const icon = document.createElement("span");
      icon.textContent = memory.icon;
      icon.setAttribute("aria-hidden", "true");

      const label = document.createElement("span");
      label.textContent = memory.text;

      top.append(icon, label);
      card.append(top);

      if (memory.spent) {
        const status = document.createElement("span");
        status.className = "text-[11px] uppercase tracking-wider italic opacity-80";
        status.textContent = "forgotten";
        card.append(status);
      }
    }

    grid.append(card);
  }

  knownSpentIds = new Set(memories.filter(memory => memory.spent).map(memory => memory.id));
  section.append(grid);

  if (newlySpentNames.length > 0) {
    announceToScreenReader(newlySpentNames.map(name => `${name} — forgotten.`).join(" "));
  }

  return section;
}

function appendCorruptedNoteText(parent, text) {
  const parts = text.split(/(█+)/g);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith("█")) {
      const span = document.createElement("span");
      span.className = "corrupted-block";
      span.textContent = part;
      parent.append(span);
    } else {
      parent.append(document.createTextNode(part));
    }
  }
}

function createLastNotePanel(noteText, headingText = "Last note") {
  const panel = document.createElement("section");
  panel.className = "rounded-lg border border-current/20 px-4 py-3 space-y-1";
  panel.setAttribute("aria-label", headingText);

  const heading = document.createElement("h2");
  heading.className = "text-xs uppercase tracking-wider opacity-65";
  heading.textContent = headingText;

  const body = document.createElement("p");
  body.className = "font-note text-2xl leading-snug break-words";
  if (noteText) {
    appendCorruptedNoteText(body, noteText);
  } else {
    body.classList.add("opacity-60", "italic");
    body.textContent = "No note yet.";
  }

  panel.append(heading, body);
  return panel;
}

export function renderTitle(
  container,
  { hasSave, reducedMotion, quickSpend = false, onStart, onToggleReducedMotion, onToggleQuickSpend }
) {
  container.replaceChildren();

  const main = document.createElement("main");
  main.className = "hub-screen title-screen";
  main.append(createCaveWorld());
  attachCaveParallax(main);

  const shell = document.createElement("section");
  shell.className = "cave-title-shell";

  const header = document.createElement("header");
  header.className = "cave-title-kicker";
  header.textContent = "Interactive Memory Fiction";
  shell.append(header);

  const title = document.createElement("h1");
  title.className = "cave-title-heading";
  title.textContent = "Last Note";
  shell.append(title);

  const tagline = document.createElement("p");
  tagline.className = "cave-title-tagline";
  tagline.textContent = "Every loop ends in an 80-character note. Some memories are the price of moving forward.";
  shell.append(tagline);

  const actions = document.createElement("div");
  actions.className = "cave-title-actions";

  const startBtn = document.createElement("button");
  startBtn.type = "button";
  startBtn.dataset.titleStart = "true";
  startBtn.className = "cave-title-start";
  startBtn.textContent = hasSave ? "Continue" : "Start";
  startBtn.addEventListener("click", onStart);

  const motionBtn = document.createElement("button");
  motionBtn.type = "button";
  motionBtn.dataset.reducedMotionToggle = "true";
  motionBtn.setAttribute("aria-pressed", String(reducedMotion));
  motionBtn.className = "cave-title-toggle";
  motionBtn.textContent = `Reduced motion: ${reducedMotion ? "On" : "Off"}`;
  motionBtn.addEventListener("click", onToggleReducedMotion);

  const quickSpendBtn = document.createElement("button");
  quickSpendBtn.type = "button";
  quickSpendBtn.dataset.quickSpendToggle = "true";
  quickSpendBtn.setAttribute("aria-pressed", String(quickSpend));
  quickSpendBtn.className = "cave-title-toggle";
  quickSpendBtn.textContent = `Quick spend: ${quickSpend ? "On" : "Off"}`;
  if (onToggleQuickSpend) {
    quickSpendBtn.addEventListener("click", onToggleQuickSpend);
  }

  actions.append(startBtn, motionBtn, quickSpendBtn);
  shell.append(actions);
  main.append(shell);
  container.append(main);
}

const HUB_THEME_COLORS = {
  ship: "#3d7ea6",
  hospital: "#95b8a8",
  library: "#c8a252",
  train: "#9478b5"
};

export function renderHub(
  container,
  settings,
  state,
  latestNote,
  finalUnlocked,
  onEnterSetting,
  onEnterFinal
) {
  container.replaceChildren();

  const isDebug = typeof window !== "undefined"
    && new URLSearchParams(window.location.search).get("debug") === "1";

  const main = document.createElement("main");
  main.className = [
    "hub-screen",
    finalUnlocked ? "is-final-unlocked" : "",
    isDebug ? "has-debug" : ""
  ].filter(Boolean).join(" ");

  main.append(createCaveWorld());
  applyCaveMemoryState(main, {
    memories: state.memories,
    completedIds: state.completed,
    totalSettings: settings.length
  });
  attachCaveParallax(main);

  const shell = document.createElement("section");
  shell.className = "cave-hub-shell";

  const header = document.createElement("header");
  header.className = "cave-hub-header";

  const titleGroup = document.createElement("div");
  titleGroup.className = "cave-hub-title-group";

  const kicker = document.createElement("h1");
  kicker.className = "cave-hub-kicker";
  kicker.textContent = "The Forgotten Cave";

  const intro = document.createElement("p");
  intro.className = "cave-hub-intro";
  intro.textContent = finalUnlocked
    ? "All fragments are in place. The centre door stands open."
    : "Choose a memory door to enter.";

  titleGroup.append(kicker, intro);

  const meta = document.createElement("div");
  meta.className = "flex items-center gap-3";

  const progressPill = document.createElement("div");
  progressPill.className = "cave-hub-progress-pill";

  const dots = document.createElement("span");
  dots.className = "cave-hub-progress-dots";
  dots.setAttribute("aria-hidden", "true");
  for (const setting of settings) {
    const dot = document.createElement("span");
    const isLit = state.completed.includes(setting.id);
    dot.className = isLit ? "cave-hub-progress-dot is-lit" : "cave-hub-progress-dot";
    dot.style.setProperty("--dot-accent", HUB_THEME_COLORS[setting.theme] ?? "var(--accent)");
    dots.append(dot);
  }

  const progressText = document.createElement("span");
  progressText.textContent = `${state.completed.length} / ${settings.length} restored`;
  progressPill.append(dots, progressText);

  const audioControls = document.createElement("div");
  audioControls.className = "cave-audio-controls";
  audioControls.setAttribute("role", "group");
  audioControls.setAttribute("aria-label", "Audio controls");

  const soundBtn = document.createElement("button");
  soundBtn.type = "button";
  soundBtn.className = "cave-sound-toggle";
  soundBtn.dataset.soundToggle = "true";

  const volumeSlider = document.createElement("input");
  volumeSlider.type = "range";
  volumeSlider.className = "cave-volume-slider";
  volumeSlider.dataset.soundVolume = "true";
  volumeSlider.min = "0";
  volumeSlider.max = "100";
  volumeSlider.step = "5";
  volumeSlider.setAttribute("aria-label", "Sound volume");

  const syncAudioControls = (enabled, volume) => {
    const pct = Math.round(volume * 100);
    soundBtn.setAttribute("aria-pressed", String(enabled));
    soundBtn.setAttribute("aria-label", enabled ? "Mute sound" : "Unmute sound");
    soundBtn.textContent = enabled ? "🔊 Sound" : "🔇 Muted";
    volumeSlider.value = String(enabled ? pct : 0);
    volumeSlider.setAttribute("aria-valuetext", enabled ? `${pct}%` : "Muted");
    audioControls.classList.toggle("is-muted", !enabled);
  };

  syncAudioControls(isDoorAudioEnabled(), getAudioVolume());

  soundBtn.addEventListener("click", () => {
    unlockDoorAudio();
    const next = setDoorAudioEnabled(!isDoorAudioEnabled());
    if (next && getAudioVolume() === 0) {
      setAudioVolume(0.45);
    }
    syncAudioControls(next, getAudioVolume());
  });

  volumeSlider.addEventListener("input", () => {
    unlockDoorAudio();
    const raw = Number(volumeSlider.value) / 100;
    const clamped = setAudioVolume(raw);
    const shouldEnable = clamped > 0;
    if (isDoorAudioEnabled() !== shouldEnable) {
      setDoorAudioEnabled(shouldEnable);
    }
    syncAudioControls(isDoorAudioEnabled(), clamped);
  });

  audioControls.append(soundBtn, volumeSlider);

  const loopLabel = createLoopCounterLabel(state.loop);
  meta.append(audioControls, progressPill, loopLabel);

  main.addEventListener("pointerdown", unlockDoorAudio, { once: true });
  main.addEventListener("keydown", unlockDoorAudio, { once: true });

  header.append(titleGroup, meta);
  shell.append(header);

  shell.append(
    createHubDoors({
      settings,
      completedIds: state.completed,
      finalUnlocked,
      onEnterSetting,
      onEnterFinal,
      onAnnounce: announceToScreenReader,
      onThemeChange: (theme, focusCoords) => {
        if (theme) {
          main.dataset.activeTheme = theme;
          if (focusCoords) {
            main.style.setProperty("--focus-x", focusCoords.fx);
            main.style.setProperty("--focus-y", focusCoords.fy);
          }
        } else {
          delete main.dataset.activeTheme;
        }
      }
    })
  );

  const lowerGrid = document.createElement("div");
  lowerGrid.className = "cave-lower-grid";

  const stoneNote = createCaveStoneNote({
    noteText: latestNote,
    noteCount: state.notes.length
  });

  const isFirstRender = knownSpentIds === null;
  const previousSpent = knownSpentIds ?? new Set();
  const memoryInventory = createCaveMemoryInventory(state.memories, {
    previouslySpentIds: previousSpent,
    isFirstRender
  });
  knownSpentIds = new Set(state.memories.filter(memory => memory.spent).map(memory => memory.id));

  if (memoryInventory.newlySpentNames.length > 0) {
    announceToScreenReader(
      memoryInventory.newlySpentNames.map(name => `${name} — forgotten.`).join(" ")
    );
  }

  lowerGrid.append(stoneNote, memoryInventory.element);
  shell.append(lowerGrid);

  main.append(shell);
  container.append(main);

  const startedOpening = startHubOpeningSequence(main, { state });
  if (!startedOpening) {
    startCaveAmbience();
  }
}

function createHoldProgressRing() {
  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "20");
  svg.setAttribute("height", "20");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("spend-hold-ring");

  const track = document.createElementNS(svgNS, "circle");
  track.setAttribute("cx", "12");
  track.setAttribute("cy", "12");
  track.setAttribute("r", "9");
  track.classList.add("spend-hold-track");

  const progress = document.createElementNS(svgNS, "circle");
  progress.setAttribute("cx", "12");
  progress.setAttribute("cy", "12");
  progress.setAttribute("r", "9");
  progress.classList.add("spend-hold-progress");

  svg.append(track, progress);
  return svg;
}

export function renderScene(
  container,
  setting,
  state,
  gate,
  choices,
  onChoose,
  latestNote = "",
  { quickSpend = false } = {}
) {
  container.replaceChildren();
  const { main, card } = createLayout();
  main.classList.add("scene-enter-fade");

  const header = document.createElement("header");
  header.className = "flex items-center justify-between text-sm uppercase tracking-wider opacity-75";

  const title = document.createElement("span");
  title.className = "font-display tracking-widest";
  title.textContent = `${setting.door.icon} ${setting.title}`;

  const progress = document.createElement("span");
  progress.textContent = EFFECTS.candles
    ? `Gate ${state.gateIndex + 1} / ${setting.gates.length}`
    : `Gate ${state.gateIndex + 1} / ${setting.gates.length} · Loop ${state.loop} / ${MAX_LOOPS}`;

  header.append(title, progress);
  if (EFFECTS.candles) {
    header.append(createLoopCounterLabel(state.loop));
  }
  card.append(header);

  if (state.showSpendWarning) {
    card.append(createSpendWarningBanner());
  }

  if (state.lastText) {
    const passNote = document.createElement("p");
    passNote.className = "font-story italic text-base opacity-85 border-l-2 pl-4";
    passNote.style.borderColor = "var(--accent)";
    appendStoryText(passNote, state.lastText, state.memories);
    card.append(passNote);
  }

  const gateText = document.createElement("p");
  gateText.className = "font-story text-xl leading-relaxed";
  appendStoryText(gateText, gate.text, state.memories);
  card.append(gateText);

  const choiceList = document.createElement("div");
  choiceList.className = "flex flex-col gap-3 pt-2";

  const closeAllQuickConfirms = () => {
    choiceList.querySelectorAll(".spend-confirm-row").forEach(row => {
      row.classList.add("hidden");
      row.classList.remove("flex");
    });
    choiceList.querySelectorAll('[data-choice-kind="spend"]').forEach(btn => {
      btn.dataset.confirming = "false";
      btn.setAttribute("aria-expanded", "false");
    });
  };

  choices.forEach((choice, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "w-full text-left px-5 py-3.5 rounded-lg border border-current/30 hover:border-current/70 transition flex items-center justify-between gap-3";
    button.dataset.choiceKind = choice.kind;
    button.dataset.choiceIndex = String(index + 1);
    button.setAttribute("aria-keyshortcuts", String(index + 1));

    const left = document.createElement("span");
    left.className = "flex items-center gap-3";

    const keyHint = document.createElement("kbd");
    keyHint.className = "text-xs tabular-nums opacity-50 border border-current/25 rounded px-1.5 py-0.5";
    keyHint.setAttribute("aria-hidden", "true");
    keyHint.textContent = String(index + 1);

    const label = document.createElement("span");
    if (choice.kind === "clue") {
      label.textContent = choice.label;
    } else {
      appendStoryText(label, choice.label, state.memories);
    }

    left.append(keyHint, label);
    button.append(left);

    if (choice.kind === "clue") {
      const badge = document.createElement("span");
      badge.className = "text-xs uppercase tracking-wider px-2 py-0.5 rounded shrink-0";
      badge.style.backgroundColor = "color-mix(in srgb, var(--accent) 20%, transparent)";
      badge.style.color = "var(--accent)";
      badge.textContent = "Clue";
      button.append(badge);
      button.addEventListener("click", () => onChoose(choice.id));
      choiceList.append(button);
      return;
    }

    if (choice.kind === "spend") {
      const useHold = EFFECTS.holdToSpend && !quickSpend;
      const right = document.createElement("span");
      right.className = "flex items-center gap-2 shrink-0";

      const badge = document.createElement("span");
      badge.className = "text-xs uppercase tracking-wider opacity-65";
      badge.textContent = useHold ? "Hold" : "Memory";
      right.append(badge);

      if (useHold) {
        button.classList.add("spend-hold-btn");
        button.dataset.spendMode = "hold";
        right.append(createHoldProgressRing());
        button.append(right);
        attachHoldToSpend(button, {
          durationMs: HOLD_SPEND_MS,
          onConfirm: () => onChoose(choice.id)
        });
        choiceList.append(button);
        return;
      }

      button.append(right);

      if (quickSpend) {
        button.dataset.spendMode = "quick";
        button.dataset.confirming = "false";
        button.setAttribute("aria-expanded", "false");

        const wrapper = document.createElement("div");
        wrapper.className = "space-y-2";

        const confirmRow = document.createElement("div");
        confirmRow.className = "spend-confirm-row hidden items-center justify-between gap-2 px-4 py-2.5 rounded-lg border text-xs";
        confirmRow.dataset.spendConfirmFor = String(index + 1);

        const promptText = document.createElement("span");
        promptText.className = "opacity-85";
        promptText.textContent = "Spend this memory permanently?";

        const confirmActions = document.createElement("span");
        confirmActions.className = "flex items-center gap-2 shrink-0";

        const confirmBtn = document.createElement("button");
        confirmBtn.type = "button";
        confirmBtn.dataset.confirmSpend = choice.id;
        confirmBtn.className = "px-3 py-1 rounded border border-current/55 hover:border-current font-medium transition";
        confirmBtn.style.borderColor = "var(--accent)";
        confirmBtn.textContent = "Confirm spend";

        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.dataset.cancelSpend = choice.id;
        cancelBtn.className = "px-2.5 py-1 rounded border border-current/25 opacity-75 hover:opacity-100 transition";
        cancelBtn.textContent = "Cancel";

        button.addEventListener("click", () => {
          if (button.dataset.confirming === "true") {
            onChoose(choice.id);
            return;
          }
          closeAllQuickConfirms();
          button.dataset.confirming = "true";
          button.setAttribute("aria-expanded", "true");
          confirmRow.classList.remove("hidden");
          confirmRow.classList.add("flex");
          confirmBtn.focus();
        });

        confirmBtn.addEventListener("click", () => onChoose(choice.id));

        const cancelConfirm = () => {
          closeAllQuickConfirms();
          button.focus();
        };

        cancelBtn.addEventListener("click", cancelConfirm);
        confirmRow.addEventListener("keydown", event => {
          if (event.key === "Escape") {
            event.preventDefault();
            cancelConfirm();
          }
        });

        confirmActions.append(confirmBtn, cancelBtn);
        confirmRow.append(promptText, confirmActions);
        wrapper.append(button, confirmRow);
        choiceList.append(wrapper);
        return;
      }

      button.addEventListener("click", () => onChoose(choice.id));
      choiceList.append(button);
      return;
    }

    button.addEventListener("click", () => onChoose(choice.id));
    choiceList.append(button);
  });

  card.append(choiceList);
  card.append(createLastNotePanel(latestNote, "Last note"));
  card.append(createMemoryTray(state.memories));
  container.append(main);
}

export function renderResult(container, setting, state, onContinue) {
  container.replaceChildren();
  const { main, card } = createLayout();

  const header = document.createElement("header");
  header.className = "text-sm uppercase tracking-wider opacity-75";
  header.textContent = state.lastResult === "success"
    ? `${setting.title} — Restored`
    : `${setting.title} — Loop Failed`;
  card.append(header);

  if (state.showSpendWarning) {
    card.append(createSpendWarningBanner());
  }

  const resultText = document.createElement("p");
  resultText.className = "font-story text-xl leading-relaxed";

  if (state.lastResult === "fail") {
    appendClueHighlightedText(resultText, state.lastText, state.memories);
  } else {
    appendStoryText(resultText, state.lastText, state.memories);
  }
  card.append(resultText);

  if (state.lastResult === "success") {
    const fragmentBox = document.createElement("p");
    fragmentBox.className = "text-sm italic opacity-85 border-l-2 pl-4";
    fragmentBox.style.borderColor = "var(--accent)";
    fragmentBox.append(document.createTextNode('Fragment earned: "'));
    appendStoryText(fragmentBox, setting.success.fragment, state.memories);
    fragmentBox.append(document.createTextNode('"'));
    card.append(fragmentBox);
  }

  const continueBtn = document.createElement("button");
  continueBtn.type = "button";
  continueBtn.className = "px-6 py-3 rounded-lg border border-current/40 hover:border-current/80 transition font-medium";
  continueBtn.textContent = "Continue";
  continueBtn.addEventListener("click", onContinue);
  card.append(continueBtn);

  container.append(main);
}

export function renderNote(container, setting, state, previousNote, onSubmit) {
  container.replaceChildren();
  const { main, card } = createLayout();

  const header = document.createElement("header");
  header.className = "flex items-center justify-between text-sm uppercase tracking-wider opacity-75";

  const title = document.createElement("span");
  title.className = "font-display tracking-widest";
  title.textContent = `${setting.door.icon} ${setting.title}`;

  const loopLabel = createLoopCounterLabel(state.loop);

  header.append(title, loopLabel);
  card.append(header);

  card.append(createLastNotePanel(previousNote, "Previous note"));

  const editor = createNoteEditor({
    maxChars: NOTE_MAX_CHARS,
    onSubmit
  });
  card.append(editor.element);
  card.append(createMemoryTray(state.memories));

  container.append(main);
  editor.textarea.focus();
}

export function renderFinal(container, state, onChooseEnding) {
  container.replaceChildren();
  const { main, card } = createLayout();
  main.classList.add("scene-enter-fade");

  const header = document.createElement("header");
  header.className = "text-sm uppercase tracking-wider opacity-75";
  header.textContent = "The Final Door";
  card.append(header);

  const keeperLine = document.createElement("p");
  keeperLine.className = "font-story text-xl leading-relaxed";
  appendStoryText(keeperLine, FINAL.keeper, state.memories);
  card.append(keeperLine);

  const choices = document.createElement("div");
  choices.className = "flex flex-col sm:flex-row gap-3 pt-2";

  FINAL.choices.forEach((choice, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.finalChoice = choice.id;
    button.dataset.choiceIndex = String(index + 1);
    button.setAttribute("aria-keyshortcuts", String(index + 1));
    button.className = "flex-1 px-6 py-4 rounded-lg border border-current/40 hover:border-current/80 transition font-medium text-center";
    button.textContent = `${index + 1}. ${choice.label}`;
    button.addEventListener("click", () => onChooseEnding(choice.id));
    choices.append(button);
  });

  card.append(choices);
  container.append(main);
}

export function renderEnding(container, state, onPlayAgain) {
  container.replaceChildren();
  const { main, card } = createLayout();

  const endingData = ENDINGS[state.ending] ?? ENDINGS.letgo;

  const header = document.createElement("header");
  header.className = "text-sm uppercase tracking-wider opacity-75";
  header.dataset.endingPart = "header";
  header.textContent = "Ending";
  card.append(header);

  const title = document.createElement("h1");
  title.className = "font-display text-3xl font-medium tracking-wide";
  title.dataset.endingPart = "title";
  title.textContent = endingData.title;
  card.append(title);

  if (state.ending === "secret") {
    const bodyGroup = document.createElement("div");
    bodyGroup.className = "space-y-6";
    bodyGroup.dataset.endingPart = "body";

    const list = document.createElement("div");
    list.className = "space-y-3";
    for (const note of state.notes) {
      if (!note) continue;
      const item = document.createElement("p");
      item.className = "font-note text-2xl leading-snug border-l-2 pl-4";
      item.style.borderColor = "var(--accent)";
      item.textContent = note;
      list.append(item);
    }
    bodyGroup.append(list);

    const closing = document.createElement("p");
    closing.className = "font-story text-xl leading-relaxed italic";
    closing.textContent = "You were never alone in here.";
    bodyGroup.append(closing);
    card.append(bodyGroup);
  } else {
    const body = document.createElement("p");
    body.className = "font-story text-xl leading-relaxed";
    body.dataset.endingPart = "body";
    appendStoryText(body, endingData.text, state.memories);
    card.append(body);
  }

  const playAgainBtn = document.createElement("button");
  playAgainBtn.type = "button";
  playAgainBtn.dataset.endingPart = "actions";
  playAgainBtn.className = "font-display tracking-widest uppercase text-xs px-6 py-3 rounded-sm border border-current/25 hover:border-current/60 transition";
  playAgainBtn.textContent = "Play again";
  playAgainBtn.addEventListener("click", onPlayAgain);
  card.append(playAgainBtn);

  container.append(main);
}

export function renderUtilityBar(
  container,
  {
    onNewGame,
    showStorageWarning,
    reducedMotion = false,
    onToggleReducedMotion,
    quickSpend = false,
    onToggleQuickSpend
  }
) {
  const host = container.querySelector("main > section") ?? container;

  if (showStorageWarning) {
    const notice = document.createElement("p");
    notice.setAttribute("role", "status");
    notice.dataset.storageWarning = "true";
    notice.className = "text-xs px-3 py-2 rounded border border-current/30 opacity-80";
    notice.textContent = "Progress won't be saved.";
    host.append(notice);
  }

  const bar = document.createElement("div");
  bar.dataset.utilityBar = "true";
  bar.setAttribute("role", "region");
  bar.setAttribute("aria-label", "Game preferences and controls");
  bar.className = "pt-2 flex flex-wrap items-center justify-end gap-2 text-xs";

  if (onToggleReducedMotion) {
    const motionBtn = document.createElement("button");
    motionBtn.type = "button";
    motionBtn.dataset.reducedMotionToggle = "true";
    motionBtn.setAttribute("aria-pressed", String(reducedMotion));
    motionBtn.className = "px-3 py-1.5 rounded-sm border border-current/25 hover:border-current/70 opacity-80 hover:opacity-100 transition";
    motionBtn.textContent = `Reduced motion: ${reducedMotion ? "On" : "Off"}`;
    motionBtn.addEventListener("click", onToggleReducedMotion);
    bar.append(motionBtn);
  }

  if (onToggleQuickSpend) {
    const quickSpendBtn = document.createElement("button");
    quickSpendBtn.type = "button";
    quickSpendBtn.dataset.quickSpendToggle = "true";
    quickSpendBtn.setAttribute("aria-pressed", String(quickSpend));
    quickSpendBtn.className = "px-3 py-1.5 rounded-sm border border-current/25 hover:border-current/70 opacity-80 hover:opacity-100 transition";
    quickSpendBtn.textContent = `Quick spend: ${quickSpend ? "On" : "Off"}`;
    quickSpendBtn.addEventListener("click", onToggleQuickSpend);
    bar.append(quickSpendBtn);
  }

  const newGameBtn = document.createElement("button");
  newGameBtn.type = "button";
  newGameBtn.dataset.newGame = "true";
  newGameBtn.className = "px-3 py-1.5 rounded border border-current/25 hover:border-current/70 opacity-75 hover:opacity-100 transition";
  newGameBtn.textContent = "New Game";

  const confirmBox = document.createElement("span");
  confirmBox.className = "hidden items-center gap-2";

  const promptText = document.createElement("span");
  promptText.className = "opacity-75";
  promptText.textContent = "Reset progress?";

  const confirmBtn = document.createElement("button");
  confirmBtn.type = "button";
  confirmBtn.dataset.confirmNewGame = "true";
  confirmBtn.className = "px-2.5 py-1 rounded border border-current/50 hover:border-current font-medium transition";
  confirmBtn.textContent = "Confirm";

  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.dataset.cancelNewGame = "true";
  cancelBtn.className = "px-2.5 py-1 rounded border border-current/20 opacity-70 hover:opacity-100 transition";
  cancelBtn.textContent = "Cancel";

  newGameBtn.addEventListener("click", () => {
    newGameBtn.classList.add("hidden");
    confirmBox.classList.remove("hidden");
    confirmBox.classList.add("flex");
    cancelBtn.focus();
  });

  cancelBtn.addEventListener("click", () => {
    confirmBox.classList.add("hidden");
    confirmBox.classList.remove("flex");
    newGameBtn.classList.remove("hidden");
    newGameBtn.focus();
  });

  confirmBtn.addEventListener("click", () => {
    onNewGame();
  });

  confirmBox.append(promptText, confirmBtn, cancelBtn);
  bar.append(newGameBtn, confirmBox);
  host.append(bar);
}
