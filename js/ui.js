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
import { createShipNavPuzzlePanel } from "./scenes/shipPuzzle.js";
import { createShipEnvironmentStage } from "./scenes/shipScene.js";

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
  main.className = "min-h-screen flex items-center justify-center p-4 sm:p-6";

  const card = document.createElement("section");
  card.className = "max-w-xl w-full space-y-5 sm:space-y-6";

  main.append(card);
  return { main, card };
}

function attachModalFocusTrap(dialog) {
  dialog.addEventListener("keydown", event => {
    if (event.key !== "Tab") return;
    const focusables = [...dialog.querySelectorAll(
      'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
    )].filter(el => el.offsetParent !== null);
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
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
  {
    hasSave,
    reducedMotion,
    quickSpend = false,
    onStart,
    onNewGame = null,
    onOpenCredits = null,
    onToggleReducedMotion,
    onToggleQuickSpend
  }
) {
  container.replaceChildren();

  const main = document.createElement("main");
  main.className = "hub-screen title-screen";
  main.append(createCaveWorld());
  attachCaveParallax(main);

  const shell = document.createElement("section");
  shell.className = "cave-title-shell";
  shell.setAttribute("aria-label", "The Last Note title screen");

  const skipTitleReveal = () => {
    shell.classList.add("is-reveal-skipped");
  };
  main.addEventListener("pointerdown", () => {
    skipTitleReveal();
    unlockDoorAudio();
  }, { once: true });

  const header = document.createElement("header");
  header.className = "cave-title-kicker";
  header.textContent = "Interactive Memory Mystery";
  shell.append(header);

  const title = document.createElement("h1");
  title.className = "cave-title-heading";
  title.textContent = "The Last Note";
  shell.append(title);

  const epigraph = document.createElement("p");
  epigraph.className = "cave-title-epigraph";
  epigraph.textContent = "“You have been here before. Only what you write down survives the dark.”";
  shell.append(epigraph);

  const tagline = document.createElement("p");
  tagline.className = "cave-title-tagline";
  tagline.textContent = "Four doors hold the night you forgot. Every loop ends in an 80-character note — and some memories are the price of moving forward.";
  shell.append(tagline);

  const pillars = document.createElement("p");
  pillars.className = "cave-title-pillars";
  pillars.textContent = "Memory · Sacrifice · Identity · Consequences";
  shell.append(pillars);

  const actions = document.createElement("div");
  actions.className = "cave-title-actions";

  const startBtn = document.createElement("button");
  startBtn.type = "button";
  startBtn.dataset.titleStart = "true";
  startBtn.className = "cave-title-start";
  startBtn.textContent = hasSave ? "Continue" : "Start";
  startBtn.addEventListener("click", onStart);
  actions.append(startBtn);

  if (hasSave && onNewGame) {
    const newGameBtn = document.createElement("button");
    newGameBtn.type = "button";
    newGameBtn.dataset.titleNewGame = "true";
    newGameBtn.className = "cave-title-toggle";
    newGameBtn.textContent = "New Game";

    const confirmWrap = document.createElement("span");
    confirmWrap.className = "hidden items-center gap-2";

    const confirmBtn = document.createElement("button");
    confirmBtn.type = "button";
    confirmBtn.dataset.titleConfirmNewGame = "true";
    confirmBtn.className = "cave-title-toggle";
    confirmBtn.style.borderColor = "var(--accent)";
    confirmBtn.textContent = "Confirm reset";

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "cave-title-toggle";
    cancelBtn.textContent = "Cancel";

    newGameBtn.addEventListener("click", () => {
      newGameBtn.classList.add("hidden");
      confirmWrap.classList.remove("hidden");
      confirmWrap.classList.add("inline-flex");
      cancelBtn.focus();
    });

    cancelBtn.addEventListener("click", () => {
      confirmWrap.classList.add("hidden");
      confirmWrap.classList.remove("inline-flex");
      newGameBtn.classList.remove("hidden");
      newGameBtn.focus();
    });

    confirmBtn.addEventListener("click", () => {
      unlockDoorAudio();
      onNewGame();
    });

    confirmWrap.append(confirmBtn, cancelBtn);
    actions.append(newGameBtn, confirmWrap);
  }

  const secondary = document.createElement("div");
  secondary.className = "cave-title-secondary-actions";

  const soundBtn = document.createElement("button");
  soundBtn.type = "button";
  soundBtn.dataset.soundToggle = "true";
  soundBtn.className = "cave-title-toggle";
  const syncTitleSound = () => {
    const enabled = isDoorAudioEnabled();
    soundBtn.setAttribute("aria-pressed", String(enabled));
    soundBtn.textContent = enabled ? "🔊 Sound: On" : "🔇 Sound: Off";
  };
  syncTitleSound();
  soundBtn.addEventListener("click", () => {
    unlockDoorAudio();
    setDoorAudioEnabled(!isDoorAudioEnabled());
    syncTitleSound();
  });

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

  secondary.append(soundBtn, motionBtn, quickSpendBtn);

  if (onOpenCredits) {
    const creditsBtn = document.createElement("button");
    creditsBtn.type = "button";
    creditsBtn.dataset.openCredits = "true";
    creditsBtn.className = "cave-title-toggle";
    creditsBtn.textContent = "Credits";
    creditsBtn.addEventListener("click", onOpenCredits);
    secondary.append(creditsBtn);
  }

  shell.append(actions, secondary);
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

function createExplorationPanel({
  room,
  inspectedDetail,
  memories,
  onInspectObject,
  onCloseInspection
}) {
  const section = document.createElement("section");
  section.className = [
    "explore-section rounded-lg border border-current/20 p-4 space-y-3",
    room.memoryAltered ? "is-memory-altered" : ""
  ].filter(Boolean).join(" ");
  section.dataset.explorationPanel = "true";
  section.dataset.roomMood = room.visualMood ?? "normal";
  section.setAttribute("aria-label", `Explore ${room.name}`);

  const topRow = document.createElement("div");
  topRow.className = "flex flex-wrap items-center justify-between gap-2";

  const titleGroup = document.createElement("div");
  titleGroup.className = "flex flex-wrap items-center gap-2";

  const heading = document.createElement("h2");
  heading.className = "text-xs uppercase tracking-wider opacity-75 font-display";
  heading.textContent = `Explore · ${room.name}`;
  titleGroup.append(heading);

  if (room.memoryAltered) {
    const envBadge = document.createElement("span");
    envBadge.className = "explore-memory-tag text-[10px] uppercase tracking-wider px-2 py-0.5 rounded";
    envBadge.dataset.environmentShifted = "true";
    envBadge.textContent = "Environment shifted";
    titleGroup.append(envBadge);
  }

  const inspectedCount = room.objects.filter(obj => obj.inspected).length;
  const counter = document.createElement("span");
  counter.className = "text-xs opacity-65 tabular-nums";
  counter.textContent = `${inspectedCount} / ${room.objects.length} examined`;

  topRow.append(titleGroup, counter);
  section.append(topRow);

  if (room.atmosphere) {
    const atmo = document.createElement("p");
    atmo.className = "explore-atmosphere font-story italic text-sm opacity-85 leading-relaxed";
    atmo.dataset.roomAtmosphere = "true";
    appendStoryText(atmo, room.atmosphere, memories);
    section.append(atmo);
  }

  const objectGrid = document.createElement("div");
  objectGrid.className = "grid grid-cols-1 sm:grid-cols-3 gap-2.5";

  for (const obj of room.objects) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.exploreObject = obj.id;
    btn.setAttribute("aria-pressed", String(obj.selected));
    btn.className = [
      "explore-object-btn text-left px-3 py-2.5 rounded-lg border transition flex items-center justify-between gap-2",
      obj.selected ? "is-selected" : "",
      obj.inspected ? "is-inspected" : ""
    ].filter(Boolean).join(" ");

    const left = document.createElement("span");
    left.className = "flex items-center gap-2 min-w-0";

    const icon = document.createElement("span");
    icon.textContent = obj.icon;
    icon.setAttribute("aria-hidden", "true");
    icon.className = "shrink-0";

    const name = document.createElement("span");
    name.className = "text-sm truncate";
    name.textContent = obj.name;

    left.append(icon, name);
    btn.append(left);

    if (obj.clueDiscovered) {
      const badge = document.createElement("span");
      badge.className = "explore-clue-dot text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded shrink-0";
      badge.textContent = "Clue";
      btn.append(badge);
    } else if (obj.fragmentDiscovered) {
      const badge = document.createElement("span");
      badge.className = "explore-clue-dot text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded shrink-0";
      badge.textContent = "Echo";
      btn.append(badge);
    } else if (obj.inspected) {
      const seen = document.createElement("span");
      seen.className = "text-[10px] uppercase tracking-wider opacity-55 shrink-0";
      seen.textContent = "Seen";
      btn.append(seen);
    }

    btn.addEventListener("click", () => {
      if (obj.selected && onCloseInspection) {
        onCloseInspection();
      } else if (onInspectObject) {
        onInspectObject(obj.id);
      }
    });

    objectGrid.append(btn);
  }

  section.append(objectGrid);

  if (inspectedDetail) {
    const detail = document.createElement("article");
    detail.className = "explore-detail-card panel-reveal rounded-lg border p-4 space-y-2.5";
    detail.dataset.exploreDetail = inspectedDetail.id;
    detail.setAttribute("aria-live", "polite");

    const detailHeader = document.createElement("div");
    detailHeader.className = "flex items-start justify-between gap-3";

    const titleWrap = document.createElement("div");
    titleWrap.className = "flex flex-wrap items-center gap-2";

    const detailTitle = document.createElement("h3");
    detailTitle.className = "font-display text-sm tracking-wider uppercase";
    detailTitle.textContent = `${inspectedDetail.icon} ${inspectedDetail.name}`;
    titleWrap.append(detailTitle);

    if (inspectedDetail.memoryAltered) {
      const shiftTag = document.createElement("span");
      shiftTag.className = "explore-memory-tag text-[10px] uppercase tracking-wider px-2 py-0.5 rounded";
      shiftTag.textContent = "Memory shifted";
      titleWrap.append(shiftTag);
    }

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.dataset.closeInspection = "true";
    closeBtn.className = "text-xs px-2 py-0.5 rounded border border-current/25 hover:border-current/70 opacity-75 hover:opacity-100 transition shrink-0";
    closeBtn.setAttribute("aria-label", `Close ${inspectedDetail.name} inspection`);
    closeBtn.textContent = "Close";
    if (onCloseInspection) {
      closeBtn.addEventListener("click", onCloseInspection);
    }

    detailHeader.append(titleWrap, closeBtn);
    detail.append(detailHeader);

    const desc = document.createElement("p");
    desc.className = "font-story text-lg leading-relaxed";
    appendStoryText(desc, inspectedDetail.description, memories);
    detail.append(desc);

    if (inspectedDetail.hiddenInfo) {
      const hidden = document.createElement("p");
      hidden.className = "font-story italic text-base opacity-85 border-l-2 pl-3";
      hidden.style.borderColor = "var(--accent)";
      appendStoryText(hidden, inspectedDetail.hiddenInfo, memories);
      detail.append(hidden);
    }

    if (inspectedDetail.clue) {
      const clueBox = document.createElement("div");
      clueBox.className = "explore-clue-box rounded border px-3 py-2 space-y-1";
      clueBox.dataset.discoveredClue = inspectedDetail.clue.id;

      const clueHeader = document.createElement("div");
      clueHeader.className = "flex items-center justify-between gap-2 text-xs uppercase tracking-wider";

      const clueLabel = document.createElement("span");
      clueLabel.style.color = "var(--accent)";
      clueLabel.textContent = `Clue recorded · ${inspectedDetail.clue.title}`;
      clueHeader.append(clueLabel);

      const clueSummary = document.createElement("p");
      clueSummary.className = "text-sm opacity-90 leading-snug";
      appendStoryText(clueSummary, inspectedDetail.clue.summary, memories);

      clueBox.append(clueHeader, clueSummary);
      detail.append(clueBox);
    }

    if (Array.isArray(inspectedDetail.crossLocationNotes) && inspectedDetail.crossLocationNotes.length > 0) {
      for (const crossText of inspectedDetail.crossLocationNotes) {
        const crossBox = document.createElement("div");
        crossBox.className = "cross-location-box rounded border px-3 py-2 space-y-1";
        crossBox.dataset.crossLocationNote = "true";

        const crossLabel = document.createElement("div");
        crossLabel.className = "text-[11px] uppercase tracking-wider";
        crossLabel.style.color = "var(--accent)";
        crossLabel.textContent = "Echo from another door";

        const crossBody = document.createElement("p");
        crossBody.className = "font-story italic text-sm opacity-90 leading-relaxed";
        appendStoryText(crossBody, crossText, memories);

        crossBox.append(crossLabel, crossBody);
        detail.append(crossBox);
      }
    }

    if (inspectedDetail.fragment) {
      const frag = inspectedDetail.fragment;
      const fragBox = document.createElement("div");
      fragBox.className = "fragment-card rounded border px-3.5 py-2.5 space-y-1.5";
      fragBox.dataset.memoryFragment = frag.id;

      const fragTop = document.createElement("div");
      fragTop.className = "flex flex-wrap items-center justify-between gap-2 text-xs";

      const fragTitle = document.createElement("span");
      fragTitle.className = "font-display tracking-wide uppercase";
      fragTitle.style.color = "var(--accent)";
      fragTitle.textContent = `${frag.icon} ${frag.title}`;

      const fragStatus = document.createElement("span");
      fragStatus.className = "text-[10px] uppercase tracking-wider opacity-75";
      if (frag.memoryAltered) {
        fragStatus.textContent = "Memory shifted";
      } else if (frag.clarified) {
        fragStatus.textContent = "Clarified";
      } else if (frag.totalClues > 0) {
        fragStatus.textContent = `Fragmented (${frag.foundClues}/${frag.totalClues} clues)`;
      } else {
        fragStatus.textContent = frag.sourceLabel;
      }

      fragTop.append(fragTitle, fragStatus);

      const fragBody = document.createElement("p");
      fragBody.className = "font-story text-base leading-relaxed opacity-95";
      appendStoryText(fragBody, frag.text, memories);

      fragBox.append(fragTop, fragBody);
      detail.append(fragBox);
    }

    section.append(detail);
  }

  return section;
}

function createDialoguePanel({
  dialogue,
  memories,
  onChooseTopic
}) {
  const section = document.createElement("section");
  section.className = "dialogue-section rounded-lg border p-4 space-y-3";
  section.dataset.dialoguePanel = dialogue.id;
  section.setAttribute("aria-label", `Conversation with ${dialogue.speakerName}`);

  const header = document.createElement("div");
  header.className = "flex flex-wrap items-center justify-between gap-2";

  const speakerWrap = document.createElement("div");
  speakerWrap.className = "flex flex-wrap items-center gap-2";

  const heading = document.createElement("h2");
  heading.className = "text-xs uppercase tracking-wider font-display";
  heading.style.color = "var(--accent)";
  heading.textContent = `${dialogue.icon} ${dialogue.speakerName}`;
  speakerWrap.append(heading);

  const role = document.createElement("span");
  role.className = "text-xs opacity-65";
  role.textContent = `· ${dialogue.role}`;
  speakerWrap.append(role);

  const statusWrap = document.createElement("div");
  statusWrap.className = "flex flex-wrap items-center gap-1.5";

  const trustBadge = document.createElement("span");
  trustBadge.className = "dialogue-trust-badge text-[10px] uppercase tracking-wider px-2 py-0.5 rounded";
  trustBadge.dataset.characterTrust = `${dialogue.characterId}:${dialogue.trust}`;
  trustBadge.textContent = dialogue.trustLabel;
  statusWrap.append(trustBadge);

  if (dialogue.crossLocationTriggered) {
    const crossTag = document.createElement("span");
    crossTag.className = "journal-relevant-tag text-[10px] uppercase tracking-wider px-2 py-0.5 rounded";
    crossTag.textContent = "Remembers your choices";
    statusWrap.append(crossTag);
  } else if (dialogue.memoryAltered) {
    const shiftTag = document.createElement("span");
    shiftTag.className = "explore-memory-tag text-[10px] uppercase tracking-wider px-2 py-0.5 rounded";
    shiftTag.textContent = "Memory shifted";
    statusWrap.append(shiftTag);
  }

  header.append(speakerWrap, statusWrap);
  section.append(header);

  const greetingEl = document.createElement("p");
  greetingEl.className = "font-story text-base leading-relaxed";
  greetingEl.dataset.dialogueGreeting = "true";
  appendStoryText(greetingEl, dialogue.greeting, memories);
  section.append(greetingEl);

  if (dialogue.activeReply) {
    const replyBox = document.createElement("div");
    replyBox.className = "dialogue-reply-box panel-reveal rounded-lg border p-3.5 space-y-2";
    replyBox.dataset.dialogueReply = dialogue.activeReply.topicId;
    replyBox.setAttribute("aria-live", "polite");

    const replyText = document.createElement("p");
    replyText.className = "font-story text-base leading-relaxed";
    appendStoryText(replyText, dialogue.activeReply.reply, memories);
    replyBox.append(replyText);

    if (dialogue.activeReply.insight) {
      const insight = document.createElement("p");
      insight.className = "text-xs italic opacity-80 border-l-2 pl-3";
      insight.style.borderColor = "var(--accent)";
      appendStoryText(insight, dialogue.activeReply.insight, memories);
      replyBox.append(insight);
    }

    section.append(replyBox);
  }

  const topicList = document.createElement("div");
  topicList.className = "flex flex-col gap-2 pt-1";

  for (const topic of dialogue.topics) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.dialogueTopic = topic.id;
    btn.disabled = !topic.unlocked;
    btn.className = [
      "dialogue-topic-btn text-left px-3.5 py-2.5 rounded-lg border text-sm transition flex items-center justify-between gap-2",
      topic.asked ? "is-asked" : "",
      !topic.unlocked ? "opacity-45 cursor-not-allowed" : ""
    ].filter(Boolean).join(" ");

    const label = document.createElement("span");
    label.textContent = topic.label;
    btn.append(label);

    const badge = document.createElement("span");
    badge.className = "text-[10px] uppercase tracking-wider shrink-0 opacity-70";
    if (!topic.unlocked) {
      badge.textContent = "Clue needed";
    } else if (topic.asked) {
      badge.textContent = "Asked";
    } else if (topic.requiresClueId) {
      badge.style.color = "var(--accent)";
      badge.textContent = "Clue unlocked";
    }
    if (badge.textContent) {
      btn.append(badge);
    }

    if (topic.unlocked && onChooseTopic) {
      btn.addEventListener("click", () => onChooseTopic(topic.id));
    }

    topicList.append(btn);
  }

  section.append(topicList);
  return section;
}

function createPuzzlePanel({
  puzzle,
  memories,
  onAttemptPuzzle,
  onMakeDecision,
  onOpenJournal
}) {
  const section = document.createElement("section");
  section.className = [
    "puzzle-section rounded-lg border p-4 space-y-3",
    puzzle.solved ? "is-solved" : ""
  ].filter(Boolean).join(" ");
  section.dataset.puzzlePanel = puzzle.id;
  section.setAttribute("aria-label", `Environmental puzzle: ${puzzle.title}`);

  const topRow = document.createElement("div");
  topRow.className = "flex flex-wrap items-center justify-between gap-2";

  const titleWrap = document.createElement("div");
  titleWrap.className = "flex flex-wrap items-center gap-2";

  const heading = document.createElement("h2");
  heading.className = "text-xs uppercase tracking-wider font-display";
  heading.style.color = "var(--accent)";
  heading.textContent = `${puzzle.icon} ${puzzle.title}`;
  titleWrap.append(heading);

  if (puzzle.memoryAltered) {
    const shiftTag = document.createElement("span");
    shiftTag.className = "explore-memory-tag text-[10px] uppercase tracking-wider px-2 py-0.5 rounded";
    shiftTag.textContent = "Memory shifted";
    titleWrap.append(shiftTag);
  }

  const statusWrap = document.createElement("div");
  statusWrap.className = "flex items-center gap-2 text-xs";

  const statusBadge = document.createElement("span");
  statusBadge.className = puzzle.solved
    ? "puzzle-status-badge is-solved text-[10px] uppercase tracking-wider px-2 py-0.5 rounded"
    : "puzzle-status-badge text-[10px] uppercase tracking-wider px-2 py-0.5 rounded opacity-75";
  if (puzzle.solved && puzzle.decision && !puzzle.decision.chosenId) {
    statusBadge.textContent = "Decision awaits";
  } else if (puzzle.solved) {
    statusBadge.textContent = "Solved";
  } else {
    statusBadge.textContent = `${puzzle.discoveredRelatedCount} / ${puzzle.totalRelatedCount} clues`;
  }
  statusWrap.append(statusBadge);

  if (onOpenJournal && puzzle.discoveredRelatedCount > 0 && !puzzle.solved) {
    const journalLink = document.createElement("button");
    journalLink.type = "button";
    journalLink.dataset.puzzleOpenJournal = "true";
    journalLink.className = "text-[11px] underline underline-offset-2 opacity-75 hover:opacity-100 transition";
    journalLink.textContent = "Check Journal";
    journalLink.addEventListener("click", () => onOpenJournal("clues"));
    statusWrap.append(journalLink);
  }

  topRow.append(titleWrap, statusWrap);
  section.append(topRow);

  const promptEl = document.createElement("p");
  promptEl.className = "font-story text-base leading-relaxed";
  appendStoryText(promptEl, puzzle.prompt, memories);
  section.append(promptEl);

  if (puzzle.memoryInsight?.unlocked && puzzle.memoryInsight.text) {
    const insight = document.createElement("p");
    insight.className = "puzzle-memory-insight font-story italic text-sm opacity-90 border-l-2 pl-3";
    insight.dataset.puzzleMemoryInsight = puzzle.memoryInsight.cardId;
    insight.style.borderColor = "var(--accent)";
    appendStoryText(insight, puzzle.memoryInsight.text, memories);
    section.append(insight);
  }

  if (!puzzle.solved) {
    const attemptList = document.createElement("div");
    attemptList.className = "flex flex-col gap-2 pt-1";

    for (const attempt of puzzle.attempts) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.puzzleAttempt = attempt.id;
      btn.className = "puzzle-attempt-btn text-left px-3.5 py-2.5 rounded-lg border text-sm transition";
      btn.textContent = attempt.label;
      if (onAttemptPuzzle) {
        btn.addEventListener("click", () => onAttemptPuzzle(attempt.id));
      }
      attemptList.append(btn);
    }

    section.append(attemptList);
  }

  if (puzzle.feedback) {
    const feedback = document.createElement("p");
    feedback.setAttribute("role", "status");
    feedback.setAttribute("aria-live", "polite");
    feedback.dataset.puzzleFeedback = puzzle.feedback.status;
    feedback.className = [
      "puzzle-feedback panel-reveal text-sm font-story leading-relaxed px-3.5 py-2.5 rounded-lg border",
      puzzle.feedback.status === "wrong" ? "is-wrong" : "is-solved"
    ].join(" ");
    appendStoryText(feedback, puzzle.feedback.message, memories);
    section.append(feedback);
  }

  if (puzzle.solved && puzzle.decision) {
    const decisionBox = document.createElement("div");
    decisionBox.className = "puzzle-decision-box rounded-lg border p-3.5 space-y-2.5";
    decisionBox.dataset.puzzleDecisionBox = puzzle.decision.key;

    if (!puzzle.decision.chosenId) {
      const decHeading = document.createElement("h3");
      decHeading.className = "text-xs uppercase tracking-wider font-display opacity-80";
      decHeading.textContent = "A Choice That Remains";
      decisionBox.append(decHeading);

      const decPrompt = document.createElement("p");
      decPrompt.className = "font-story text-base leading-relaxed";
      appendStoryText(decPrompt, puzzle.decision.prompt, memories);
      decisionBox.append(decPrompt);

      const optList = document.createElement("div");
      optList.className = "flex flex-col gap-2 pt-1";
      for (const opt of puzzle.decision.options) {
        const optBtn = document.createElement("button");
        optBtn.type = "button";
        optBtn.dataset.puzzleDecision = opt.id;
        optBtn.className = "puzzle-decision-btn text-left px-3.5 py-2.5 rounded-lg border text-sm transition";
        optBtn.textContent = opt.label;
        if (onMakeDecision) {
          optBtn.addEventListener("click", () => onMakeDecision(opt.id));
        }
        optList.append(optBtn);
      }
      decisionBox.append(optList);
    } else if (puzzle.decision.chosenOption) {
      const decHeading = document.createElement("h3");
      decHeading.className = "text-xs uppercase tracking-wider font-display";
      decHeading.style.color = "var(--accent)";
      decHeading.textContent = `Choice recorded · ${puzzle.decision.chosenOption.label}`;
      decisionBox.append(decHeading);

      const decSummary = document.createElement("p");
      decSummary.className = "font-story text-base leading-relaxed";
      decSummary.dataset.puzzleDecided = puzzle.decision.chosenId;
      appendStoryText(decSummary, puzzle.decision.chosenOption.summary, memories);
      decisionBox.append(decSummary);

      if (puzzle.decision.chosenOption.consequenceNote) {
        const note = document.createElement("p");
        note.className = "text-xs italic opacity-75";
        appendStoryText(note, puzzle.decision.chosenOption.consequenceNote, memories);
        decisionBox.append(note);
      }
    }

    section.append(decisionBox);
  }

  return section;
}

export function renderScene(
  container,
  setting,
  state,
  gate,
  choices,
  onChoose,
  latestNote = "",
  {
    quickSpend = false,
    room = null,
    inspectedDetail = null,
    onInspectObject = null,
    onCloseInspection = null,
    onPerformObjectAction = null,
    dialogue = null,
    onChooseDialogueTopic = null,
    puzzle = null,
    onAttemptPuzzle = null,
    onMakeDecision = null,
    onOpenJournal = null,
    consequenceNotes = []
  } = {}
) {
  container.replaceChildren();
  const { main, card } = createLayout();
  main.classList.add("scene-enter-fade");
  if (setting.id === "ship") {
    card.className = "ship-scene-shell space-y-5 sm:space-y-6";
  }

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

  if (Array.isArray(consequenceNotes) && consequenceNotes.length > 0) {
    for (const noteText of consequenceNotes) {
      const consequenceNote = document.createElement("p");
      consequenceNote.className = "consequence-note font-story italic text-base leading-relaxed border-l-2 pl-4 py-1";
      consequenceNote.dataset.consequenceNote = "true";
      consequenceNote.style.borderColor = "var(--accent)";
      appendStoryText(consequenceNote, noteText, state.memories);
      card.append(consequenceNote);
    }
  }

  if (room) {
    if (setting.id === "ship") {
      card.append(
        createShipEnvironmentStage({
          room,
          inspectedDetail,
          memories: state.memories,
          onInspectObject,
          onCloseInspection,
          onPerformObjectAction,
          onOpenJournal
        })
      );
    } else {
      card.append(
        createExplorationPanel({
          room,
          inspectedDetail,
          memories: state.memories,
          onInspectObject,
          onCloseInspection
        })
      );
    }
  }

  if (dialogue) {
    card.append(
      createDialoguePanel({
        dialogue,
        memories: state.memories,
        onChooseTopic: onChooseDialogueTopic
      })
    );
  }

  if (puzzle) {
    if (puzzle.id === "puzzle-ship-nav") {
      card.append(
        createShipNavPuzzlePanel({
          puzzle,
          memories: state.memories,
          onAttemptPuzzle,
          onMakeDecision,
          onOpenJournal
        })
      );
    } else {
      card.append(
        createPuzzlePanel({
          puzzle,
          memories: state.memories,
          onAttemptPuzzle,
          onMakeDecision,
          onOpenJournal
        })
      );
    }
  }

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

    if (choice.kind === "clue" || choice.kind === "consequence") {
      const badge = document.createElement("span");
      badge.className = "text-xs uppercase tracking-wider px-2 py-0.5 rounded shrink-0";
      badge.style.backgroundColor = "color-mix(in srgb, var(--accent) 20%, transparent)";
      badge.style.color = "var(--accent)";
      badge.textContent = choice.kind === "consequence" ? (choice.badge ?? "Choice") : "Clue";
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
  main.classList.add("scene-enter-fade");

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
  main.classList.add("scene-enter-fade");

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

export function renderFinal(
  container,
  state,
  onChooseEnding,
  { reflections = [], reconstruction = null, onInspectReconstructionNode = null } = {}
) {
  container.replaceChildren();
  const { main, card } = createLayout();
  main.classList.add("scene-enter-fade");

  const header = document.createElement("header");
  header.className = "flex items-center justify-between gap-2 text-sm uppercase tracking-wider opacity-75";

  const titleSpan = document.createElement("span");
  titleSpan.className = "font-display tracking-widest";
  titleSpan.textContent = reconstruction?.title ?? "The Final Door";
  header.append(titleSpan);

  if (reconstruction) {
    const progress = document.createElement("span");
    progress.className = "text-xs tabular-nums";
    progress.dataset.reconProgress = `${reconstruction.visitedCount}/${reconstruction.totalCount}`;
    progress.textContent = `${reconstruction.visitedCount} / ${reconstruction.totalCount} revisited`;
    header.append(progress);
  }
  card.append(header);

  const keeperLine = document.createElement("p");
  keeperLine.className = "font-story text-xl leading-relaxed";
  appendStoryText(keeperLine, FINAL.keeper, state.memories);
  card.append(keeperLine);

  if (reconstruction) {
    const reconSection = document.createElement("section");
    reconSection.className = "recon-section rounded-lg border p-4 space-y-3";
    reconSection.dataset.reconstructionRoom = "true";
    reconSection.setAttribute("aria-label", "Final memory reconstruction");

    const intro = document.createElement("p");
    intro.className = "font-story italic text-base opacity-85 leading-relaxed";
    intro.textContent = reconstruction.intro;
    reconSection.append(intro);

    const grid = document.createElement("div");
    grid.className = "grid grid-cols-1 sm:grid-cols-2 gap-2.5";

    for (const node of reconstruction.nodes) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.reconNode = node.id;
      btn.setAttribute("aria-pressed", String(node.active));
      btn.className = [
        "recon-node-btn text-left px-3.5 py-3 rounded-lg border transition space-y-1",
        node.active ? "is-active" : "",
        node.visited ? "is-visited" : ""
      ].filter(Boolean).join(" ");

      const top = document.createElement("div");
      top.className = "flex items-center justify-between gap-2";

      const label = document.createElement("span");
      label.className = "font-display text-xs uppercase tracking-wider";
      label.textContent = `${node.icon} ${node.title}`;

      const badge = document.createElement("span");
      badge.className = "text-[10px] uppercase tracking-wider opacity-70";
      badge.textContent = node.visited ? "Revisited" : "Examine";

      top.append(label, badge);

      const sub = document.createElement("div");
      sub.className = "text-xs opacity-65";
      sub.textContent = node.subtitle;

      btn.append(top, sub);
      if (onInspectReconstructionNode) {
        btn.addEventListener("click", () => onInspectReconstructionNode(node.id));
      }
      grid.append(btn);
    }

    reconSection.append(grid);

    const activeNode = reconstruction.nodes.find(n => n.active) ?? null;
    if (activeNode) {
      const detail = document.createElement("article");
      detail.className = "recon-detail-card panel-reveal rounded-lg border p-4 space-y-2.5";
      detail.dataset.reconDetail = activeNode.id;
      detail.setAttribute("aria-live", "polite");

      const detailHeader = document.createElement("div");
      detailHeader.className = "flex flex-wrap items-center justify-between gap-2 text-xs";

      const heading = document.createElement("h3");
      heading.className = "font-display uppercase tracking-wider";
      heading.style.color = "var(--accent)";
      heading.textContent = `${activeNode.icon} ${activeNode.title} · ${activeNode.subtitle}`;

      const meta = document.createElement("span");
      meta.className = "opacity-75";
      meta.textContent = activeNode.characterName
        ? `${activeNode.characterName} (${activeNode.characterTrustLabel})`
        : "";

      detailHeader.append(heading, meta);
      detail.append(detailHeader);

      const body = document.createElement("p");
      body.className = "font-story text-lg leading-relaxed";
      appendStoryText(body, activeNode.text, state.memories);
      detail.append(body);

      const thread = document.createElement("p");
      thread.className = "font-story italic text-sm opacity-85 border-l-2 pl-3";
      thread.style.borderColor = "var(--accent)";
      appendStoryText(thread, activeNode.connectionLine, state.memories);
      detail.append(thread);

      reconSection.append(detail);
    }

    card.append(reconSection);
  }

  if (Array.isArray(reflections) && reflections.length > 0) {
    const reflectionList = document.createElement("div");
    reflectionList.className = "space-y-2 border-l-2 pl-4";
    reflectionList.dataset.finalReflections = "true";
    reflectionList.style.borderColor = "var(--accent)";
    for (const reflection of reflections) {
      const line = document.createElement("p");
      line.className = "font-story italic text-base opacity-85 leading-relaxed";
      appendStoryText(line, reflection.text, state.memories);
      reflectionList.append(line);
    }
    card.append(reflectionList);
  }

  const choices = document.createElement("div");
  choices.className = "flex flex-col gap-3 pt-2";

  const baseRow = document.createElement("div");
  baseRow.className = "flex flex-col sm:flex-row gap-3";

  FINAL.choices.forEach((choice, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.finalChoice = choice.id;
    button.dataset.choiceIndex = String(index + 1);
    button.setAttribute("aria-keyshortcuts", String(index + 1));
    button.className = "flex-1 px-6 py-4 rounded-lg border border-current/40 hover:border-current/80 transition font-medium text-center";
    button.textContent = `${index + 1}. ${choice.label}`;
    button.addEventListener("click", () => onChooseEnding(choice.id));
    baseRow.append(button);
  });
  choices.append(baseRow);

  if (reconstruction?.canUnlockAwakening && reconstruction.secretChoice) {
    const secretBtn = document.createElement("button");
    secretBtn.type = "button";
    secretBtn.dataset.finalChoice = reconstruction.secretChoice.id;
    secretBtn.dataset.choiceIndex = "3";
    secretBtn.setAttribute("aria-keyshortcuts", "3");
    secretBtn.className = "recon-secret-choice w-full px-6 py-4 rounded-lg border transition font-medium text-center";
    secretBtn.textContent = `3. ${reconstruction.secretChoice.label}`;
    secretBtn.addEventListener("click", () => onChooseEnding(reconstruction.secretChoice.id));
    choices.append(secretBtn);
  }

  card.append(choices);
  container.append(main);
}

export function renderEnding(
  container,
  state,
  onPlayAgain,
  { consequences = [], endingDetails = null, onReturnTitle = null, onOpenCredits = null } = {}
) {
  container.replaceChildren();
  const { main, card } = createLayout();
  main.classList.add("scene-enter-fade");

  const endingData = ENDINGS[state.ending] ?? ENDINGS.letgo;

  const header = document.createElement("header");
  header.className = "text-sm uppercase tracking-wider opacity-75";
  header.dataset.endingPart = "header";
  header.textContent = (state.ending === "awakening" || state.ending === "secret")
    ? "Secret Ending"
    : "Ending";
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

  const variations = endingDetails?.variationLines ?? [];
  if (variations.length > 0) {
    const varWrap = document.createElement("div");
    varWrap.className = "space-y-2";
    varWrap.dataset.endingVariations = "true";
    for (const line of variations) {
      const p = document.createElement("p");
      p.className = "font-story italic text-base opacity-90 leading-relaxed";
      appendStoryText(p, line, state.memories);
      varWrap.append(p);
    }
    card.append(varWrap);
  }

  if (Array.isArray(consequences) && consequences.length > 0) {
    const echoSection = document.createElement("section");
    echoSection.className = "pt-3 border-t border-current/15 space-y-2.5";
    echoSection.dataset.endingConsequences = "true";
    echoSection.setAttribute("aria-label", "Echoes of your choices");

    const echoHeading = document.createElement("h2");
    echoHeading.className = "text-xs uppercase tracking-wider opacity-65 font-display";
    echoHeading.textContent = "Echoes of Your Choices";
    echoSection.append(echoHeading);

    for (const echo of consequences) {
      const p = document.createElement("p");
      p.className = "font-story italic text-base opacity-85 leading-relaxed border-l-2 pl-3.5";
      p.style.borderColor = "var(--accent)";
      appendStoryText(p, echo.text, state.memories);
      echoSection.append(p);
    }
    card.append(echoSection);
  }

  if (endingDetails?.stats) {
    const stats = endingDetails.stats;
    const statsStrip = document.createElement("div");
    statsStrip.className = "ending-stats-strip";
    statsStrip.dataset.endingStats = "true";
    statsStrip.setAttribute("aria-label", "Journey summary");

    const items = [
      `Memories kept: ${stats.unspentMemories} / ${stats.totalMemories}`,
      `Mysteries uncovered: ${stats.resolvedMysteries} / 4`,
      `Echoes found: ${stats.discoveredFragments}`,
      `Loops: ${Math.max(1, state.loop - 1)}`
    ];
    for (const text of items) {
      const span = document.createElement("span");
      span.textContent = text;
      statsStrip.append(span);
    }
    card.append(statsStrip);
  }

  const actionsRow = document.createElement("div");
  actionsRow.className = "ending-actions-row";
  actionsRow.dataset.endingPart = "actions";

  const playAgainBtn = document.createElement("button");
  playAgainBtn.type = "button";
  playAgainBtn.dataset.endingPlayAgain = "true";
  playAgainBtn.className = "font-display tracking-widest uppercase text-xs px-6 py-3 rounded border border-current/45 hover:border-current/85 transition";
  playAgainBtn.textContent = "Play again";
  playAgainBtn.addEventListener("click", onPlayAgain);
  actionsRow.append(playAgainBtn);

  if (onReturnTitle) {
    const titleBtn = document.createElement("button");
    titleBtn.type = "button";
    titleBtn.dataset.endingReturnTitle = "true";
    titleBtn.className = "font-display tracking-widest uppercase text-xs px-5 py-3 rounded border border-current/25 hover:border-current/65 opacity-85 hover:opacity-100 transition";
    titleBtn.textContent = "Title screen";
    titleBtn.addEventListener("click", onReturnTitle);
    actionsRow.append(titleBtn);
  }

  if (onOpenCredits) {
    const creditsBtn = document.createElement("button");
    creditsBtn.type = "button";
    creditsBtn.dataset.openCredits = "true";
    creditsBtn.className = "font-display tracking-widest uppercase text-xs px-5 py-3 rounded border border-current/25 hover:border-current/65 opacity-85 hover:opacity-100 transition";
    creditsBtn.textContent = "Credits";
    creditsBtn.addEventListener("click", onOpenCredits);
    actionsRow.append(creditsBtn);
  }

  card.append(actionsRow);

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
    onToggleQuickSpend,
    journalClueCount = 0,
    onOpenJournal = null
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

  // Consistent mute + volume controls for non-hub screens (hub has its own header audio controls).
  if (!container.querySelector("[data-sound-toggle]")) {
    const audioGroup = document.createElement("div");
    audioGroup.className = "utility-audio-controls";
    audioGroup.setAttribute("role", "group");
    audioGroup.setAttribute("aria-label", "Audio controls");

    const soundBtn = document.createElement("button");
    soundBtn.type = "button";
    soundBtn.dataset.soundToggle = "true";
    soundBtn.className = "px-2 py-1 rounded text-xs opacity-85 hover:opacity-100 transition";

    const volumeSlider = document.createElement("input");
    volumeSlider.type = "range";
    volumeSlider.className = "utility-volume-slider";
    volumeSlider.dataset.soundVolume = "true";
    volumeSlider.min = "0";
    volumeSlider.max = "100";
    volumeSlider.step = "5";
    volumeSlider.setAttribute("aria-label", "Sound volume");

    const syncSoundUI = (enabled, volume) => {
      const pct = Math.round(volume * 100);
      soundBtn.setAttribute("aria-pressed", String(enabled));
      soundBtn.setAttribute("aria-label", enabled ? "Mute sound" : "Unmute sound");
      soundBtn.textContent = enabled ? "🔊 Sound" : "🔇 Muted";
      volumeSlider.value = String(enabled ? pct : 0);
      volumeSlider.setAttribute("aria-valuetext", enabled ? `${pct}%` : "Muted");
      audioGroup.classList.toggle("is-muted", !enabled);
    };

    syncSoundUI(isDoorAudioEnabled(), getAudioVolume());

    soundBtn.addEventListener("click", () => {
      unlockDoorAudio();
      const next = setDoorAudioEnabled(!isDoorAudioEnabled());
      if (next && getAudioVolume() === 0) {
        setAudioVolume(0.45);
      }
      syncSoundUI(next, getAudioVolume());
    });

    volumeSlider.addEventListener("input", () => {
      unlockDoorAudio();
      const raw = Number(volumeSlider.value) / 100;
      const clamped = setAudioVolume(raw);
      const shouldEnable = clamped > 0;
      if (isDoorAudioEnabled() !== shouldEnable) {
        setDoorAudioEnabled(shouldEnable);
      }
      syncSoundUI(isDoorAudioEnabled(), clamped);
    });

    audioGroup.append(soundBtn, volumeSlider);
    bar.append(audioGroup);
  }

  if (onOpenJournal) {
    const journalBtn = document.createElement("button");
    journalBtn.type = "button";
    journalBtn.dataset.openJournal = "true";
    journalBtn.setAttribute("aria-keyshortcuts", "j");
    journalBtn.className = "journal-trigger-btn px-3 py-1.5 rounded border transition font-medium";
    journalBtn.textContent = journalClueCount > 0
      ? `Journal (${journalClueCount})`
      : "Journal";
    journalBtn.addEventListener("click", () => onOpenJournal());
    bar.append(journalBtn);
  }

  if (onToggleReducedMotion) {
    const motionBtn = document.createElement("button");
    motionBtn.type = "button";
    motionBtn.dataset.reducedMotionToggle = "true";
    motionBtn.setAttribute("aria-pressed", String(reducedMotion));
    motionBtn.className = "px-3 py-1.5 rounded border border-current/25 hover:border-current/70 opacity-80 hover:opacity-100 transition";
    motionBtn.textContent = `Reduced motion: ${reducedMotion ? "On" : "Off"}`;
    motionBtn.addEventListener("click", onToggleReducedMotion);
    bar.append(motionBtn);
  }

  if (onToggleQuickSpend) {
    const quickSpendBtn = document.createElement("button");
    quickSpendBtn.type = "button";
    quickSpendBtn.dataset.quickSpendToggle = "true";
    quickSpendBtn.setAttribute("aria-pressed", String(quickSpend));
    quickSpendBtn.className = "px-3 py-1.5 rounded border border-current/25 hover:border-current/70 opacity-80 hover:opacity-100 transition";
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

export function renderJournalModal(
  container,
  journalData,
  state,
  {
    activeTab = "clues",
    onSelectTab,
    onClose,
    selectedClueIds = [],
    onToggleClueSelection = null,
    onConnectClues = null,
    connectionFeedback = null
  }
) {
  const backdrop = document.createElement("div");
  backdrop.className = "journal-backdrop";
  backdrop.dataset.journalModal = "true";
  backdrop.addEventListener("click", event => {
    if (event.target === backdrop && onClose) {
      onClose();
    }
  });

  const dialog = document.createElement("section");
  dialog.className = "journal-dialog notebook-folio";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-labelledby", "journal-modal-title");

  const header = document.createElement("header");
  header.className = "flex items-start justify-between gap-4 border-b border-current/15 pb-3";

  const titleGroup = document.createElement("div");
  titleGroup.className = "space-y-0.5";

  const title = document.createElement("h2");
  title.id = "journal-modal-title";
  title.className = "font-display text-lg tracking-widest uppercase";
  title.textContent = "Investigation Notebook";

  const solvedPuzzlesCount = (journalData.puzzles ?? []).filter(p => p.solved).length;
  const totalPuzzlesCount = (journalData.puzzles ?? []).length;
  const fragmentCount = (journalData.fragments ?? []).length;
  const totalFragmentsCount = journalData.totalFragments ?? 0;
  const connectionCount = (journalData.connections ?? []).length;
  const totalConnectionsCount = journalData.totalConnections ?? 0;

  const subtitle = document.createElement("p");
  subtitle.className = "text-xs opacity-70";
  subtitle.textContent = `${journalData.clues.length} / ${journalData.totalClues} clues · ${connectionCount} / ${totalConnectionsCount} links · ${fragmentCount} / ${totalFragmentsCount} echoes · ${solvedPuzzlesCount} / ${totalPuzzlesCount} puzzles · ${journalData.notes.length} notes`;

  titleGroup.append(title, subtitle);

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.dataset.closeJournal = "true";
  closeBtn.className = "px-3 py-1.5 rounded border border-current/30 hover:border-current/75 text-xs uppercase tracking-wider transition";
  closeBtn.setAttribute("aria-label", "Close Investigation Notebook");
  closeBtn.textContent = "Close";
  if (onClose) {
    closeBtn.addEventListener("click", onClose);
  }

  header.append(titleGroup, closeBtn);
  dialog.append(header);

  const tabs = [
    { id: "clues", label: `Clues (${journalData.clues.length})` },
    { id: "board", label: `Case Board (${connectionCount})` },
    { id: "fragments", label: `Echoes (${fragmentCount})` },
    { id: "people", label: "People" },
    { id: "puzzles", label: `Puzzles (${solvedPuzzlesCount}/${totalPuzzlesCount})` },
    { id: "notes", label: `Notes (${journalData.notes.length})` },
    { id: "mysteries", label: `Questions (${journalData.unresolvedMysteries.length})` }
  ];

  const tabBar = document.createElement("div");
  tabBar.className = "flex flex-wrap gap-2 pt-3";
  tabBar.setAttribute("role", "tablist");
  tabBar.setAttribute("aria-label", "Journal sections");

  for (const tab of tabs) {
    const isActive = activeTab === tab.id;
    const tabBtn = document.createElement("button");
    tabBtn.type = "button";
    tabBtn.role = "tab";
    tabBtn.id = `journal-tab-${tab.id}`;
    tabBtn.dataset.journalTab = tab.id;
    tabBtn.setAttribute("aria-selected", String(isActive));
    tabBtn.setAttribute("aria-controls", `journal-panel-${tab.id}`);
    tabBtn.className = isActive
      ? "journal-tab is-active px-3 py-1.5 rounded border text-xs uppercase tracking-wider transition"
      : "journal-tab px-3 py-1.5 rounded border border-current/25 text-xs uppercase tracking-wider opacity-75 hover:opacity-100 transition";
    tabBtn.textContent = tab.label;
    if (onSelectTab) {
      tabBtn.addEventListener("click", () => onSelectTab(tab.id));
    }
    tabBar.append(tabBtn);
  }
  dialog.append(tabBar);

  const body = document.createElement("div");
  body.id = `journal-panel-${activeTab}`;
  body.setAttribute("role", "tabpanel");
  body.setAttribute("aria-labelledby", `journal-tab-${activeTab}`);
  body.className = "journal-body pt-4 space-y-3";

  if (activeTab === "clues") {
    if (journalData.clues.length === 0) {
      const empty = document.createElement("p");
      empty.className = "font-story italic text-base opacity-70";
      empty.textContent = "No clues recorded yet. Inspect objects inside any memory door to gather clues.";
      body.append(empty);
    } else {
      for (const clue of journalData.clues) {
        const item = document.createElement("article");
        item.className = "rounded-lg border border-current/20 p-3.5 space-y-1.5";
        item.dataset.journalClue = clue.id;

        const meta = document.createElement("div");
        meta.className = "flex flex-wrap items-center justify-between gap-2 text-xs opacity-75";

        const source = document.createElement("span");
        source.textContent = `${clue.settingIcon} ${clue.settingTitle} · ${clue.objectName}`;
        meta.append(source);

        const tags = document.createElement("span");
        tags.className = "flex flex-wrap items-center gap-1.5";

        if (clue.relevantToActivePuzzle) {
          const relTag = document.createElement("span");
          relTag.className = "journal-relevant-tag text-[10px] uppercase tracking-wider px-2 py-0.5 rounded";
          relTag.dataset.relevantToPuzzle = "true";
          relTag.textContent = "Relevant to puzzle";
          tags.append(relTag);
        }

        if (clue.memoryAltered) {
          const tag = document.createElement("span");
          tag.className = "explore-memory-tag text-[10px] uppercase tracking-wider px-2 py-0.5 rounded";
          tag.textContent = "Memory shifted";
          tags.append(tag);
        }

        if (tags.childNodes.length > 0) {
          meta.append(tags);
        }

        const heading = document.createElement("h3");
        heading.className = "font-display text-sm tracking-wide";
        heading.style.color = "var(--accent)";
        heading.textContent = clue.title;

        const summary = document.createElement("p");
        summary.className = "font-story text-base leading-relaxed";
        appendStoryText(summary, clue.summary, state.memories);

        item.append(meta, heading, summary);
        body.append(item);
      }
    }
  } else if (activeTab === "board") {
    const intro = document.createElement("p");
    intro.className = "font-story italic text-base opacity-85 leading-relaxed";
    intro.textContent = "Select two clues you have collected to test whether they connect. Theories never solve locks automatically—they help you see what contradicts your memory.";
    body.append(intro);

    if (journalData.clues.length < 2) {
      const empty = document.createElement("p");
      empty.className = "font-story italic text-base opacity-70";
      empty.textContent = "Discover at least two clues to start pinning connections on the Case Board.";
      body.append(empty);
    } else {
      const picker = document.createElement("div");
      picker.className = "notebook-board-picker space-y-2.5";

      const clueGrid = document.createElement("div");
      clueGrid.className = "grid grid-cols-1 sm:grid-cols-2 gap-2";

      for (const clue of journalData.clues) {
        const isSelected = selectedClueIds.includes(clue.id);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.boardClue = clue.id;
        btn.setAttribute("aria-pressed", String(isSelected));
        btn.className = [
          "notebook-evidence-pin text-left px-3 py-2.5 rounded border transition space-y-0.5",
          isSelected ? "is-selected" : ""
        ].filter(Boolean).join(" ");

        const top = document.createElement("div");
        top.className = "text-[10px] uppercase tracking-wider opacity-70";
        top.textContent = `${clue.settingTitle} · ${clue.objectName}`;

        const heading = document.createElement("div");
        heading.className = "font-display text-xs tracking-wide";
        heading.style.color = isSelected ? "var(--accent)" : "var(--text)";
        heading.textContent = clue.title;

        btn.append(top, heading);
        if (onToggleClueSelection) {
          btn.addEventListener("click", () => onToggleClueSelection(clue.id));
        }
        clueGrid.append(btn);
      }

      const actionRow = document.createElement("div");
      actionRow.className = "flex flex-wrap items-center justify-between gap-2 pt-1";

      const statusText = document.createElement("span");
      statusText.className = "text-xs opacity-75";
      statusText.textContent = selectedClueIds.length === 2
        ? "Two clues selected — ready to compare."
        : `Selected ${selectedClueIds.length} / 2 clues`;

      const linkBtn = document.createElement("button");
      linkBtn.type = "button";
      linkBtn.dataset.connectCluesBtn = "true";
      linkBtn.disabled = selectedClueIds.length !== 2;
      linkBtn.className = "notebook-link-btn px-4 py-1.5 rounded border text-xs uppercase tracking-wider transition disabled:opacity-40 disabled:cursor-not-allowed";
      linkBtn.textContent = "Test Connection";
      if (onConnectClues) {
        linkBtn.addEventListener("click", () => onConnectClues(selectedClueIds[0], selectedClueIds[1]));
      }

      actionRow.append(statusText, linkBtn);
      picker.append(clueGrid, actionRow);

      if (connectionFeedback) {
        const fb = document.createElement("p");
        fb.setAttribute("role", "status");
        fb.setAttribute("aria-live", "polite");
        fb.dataset.boardFeedback = connectionFeedback.matched ? "matched" : "miss";
        fb.className = [
          "notebook-board-feedback font-story text-sm px-3 py-2 rounded border",
          connectionFeedback.matched ? "is-matched" : "is-miss"
        ].join(" ");
        fb.textContent = connectionFeedback.message;
        picker.append(fb);
      }

      body.append(picker);
    }

    const pinned = journalData.connections ?? [];
    if (pinned.length > 0) {
      const heading = document.createElement("h3");
      heading.className = "text-xs uppercase tracking-wider opacity-70 pt-3";
      heading.textContent = "Pinned Deductions";
      body.append(heading);

      for (const conn of pinned) {
        const card = document.createElement("article");
        card.className = "notebook-deduction-card rounded border p-3.5 space-y-2";
        card.dataset.journalConnection = conn.id;

        const titleEl = document.createElement("h4");
        titleEl.className = "font-display text-sm tracking-wide";
        titleEl.style.color = "var(--accent)";
        titleEl.textContent = `${conn.settingIcon} ${conn.title}`;

        const ded = document.createElement("p");
        ded.className = "font-story text-base leading-relaxed";
        appendStoryText(ded, conn.deduction, state.memories);

        card.append(titleEl, ded);

        if (conn.question) {
          const q = document.createElement("p");
          q.className = "font-note text-xl leading-snug opacity-90 border-l-2 pl-3";
          q.style.borderColor = "var(--accent)";
          appendStoryText(q, conn.question, state.memories);
          card.append(q);
        }

        body.append(card);
      }
    }
  } else if (activeTab === "fragments") {
    const frags = journalData.fragments ?? [];
    if (frags.length === 0) {
      const empty = document.createElement("p");
      empty.className = "font-story italic text-base opacity-70";
      empty.textContent = "No memory fragments discovered yet. Examine personal objects and recordings inside the four doors.";
      body.append(empty);
    } else {
      for (const frag of frags) {
        const card = document.createElement("article");
        card.className = "fragment-card rounded-lg border p-3.5 space-y-1.5";
        card.dataset.journalFragment = frag.id;

        const top = document.createElement("div");
        top.className = "flex flex-wrap items-center justify-between gap-2 text-xs opacity-75";

        const source = document.createElement("span");
        source.textContent = `${frag.settingIcon} ${frag.settingTitle} · ${frag.sourceLabel}`;

        const status = document.createElement("span");
        status.className = "uppercase tracking-wider text-[10px]";
        if (frag.memoryAltered) {
          status.textContent = "Memory shifted";
        } else if (frag.clarified) {
          status.style.color = "var(--accent)";
          status.textContent = "Clarified";
        } else {
          status.textContent = `Fragmented (${frag.foundClues}/${frag.totalClues} clues)`;
        }

        top.append(source, status);

        const heading = document.createElement("h3");
        heading.className = "font-display text-sm tracking-wide";
        heading.style.color = "var(--accent)";
        heading.textContent = `${frag.icon} ${frag.title}`;

        const text = document.createElement("p");
        text.className = "font-story text-base leading-relaxed";
        appendStoryText(text, frag.text, state.memories);

        card.append(top, heading, text);
        body.append(card);
      }
    }
  } else if (activeTab === "people") {
    const people = journalData.characters ?? [];
    for (const person of people) {
      const card = document.createElement("article");
      card.className = "rounded-lg border border-current/20 p-3.5 space-y-2";
      card.dataset.journalCharacter = person.id;

      const top = document.createElement("div");
      top.className = "flex flex-wrap items-center justify-between gap-2";

      const nameEl = document.createElement("h3");
      nameEl.className = "font-display text-sm tracking-wide";
      nameEl.style.color = "var(--accent)";
      nameEl.textContent = `${person.icon} ${person.name} · ${person.role}`;

      const tier = document.createElement("span");
      tier.className = "dialogue-trust-badge text-[10px] uppercase tracking-wider px-2 py-0.5 rounded";
      tier.textContent = person.met ? person.tierLabel : "Unmet";

      top.append(nameEl, tier);
      card.append(top);

      const summary = document.createElement("p");
      summary.className = "font-story text-base leading-relaxed opacity-90";
      summary.textContent = person.met ? person.tierSummary : "You have not yet spoken with them.";
      card.append(summary);

      if (person.insights.length > 0) {
        const list = document.createElement("ul");
        list.className = "space-y-1 pt-1";
        for (const insight of person.insights) {
          const li = document.createElement("li");
          li.className = "font-story italic text-sm opacity-85 border-l-2 pl-3";
          li.style.borderColor = "var(--accent)";
          appendStoryText(li, insight, state.memories);
          list.append(li);
        }
        card.append(list);
      }

      body.append(card);
    }
  } else if (activeTab === "puzzles") {
    const puzzleEntries = journalData.puzzles ?? [];
    if (puzzleEntries.length === 0) {
      const empty = document.createElement("p");
      empty.className = "font-story italic text-base opacity-70";
      empty.textContent = "No environmental puzzles recorded yet.";
      body.append(empty);
    } else {
      for (const puzzle of puzzleEntries) {
        const card = document.createElement("article");
        card.className = "rounded-lg border p-3.5 space-y-1.5";
        card.style.borderColor = puzzle.solved
          ? "color-mix(in srgb, var(--accent) 45%, transparent)"
          : "color-mix(in srgb, var(--text) 20%, transparent)";
        card.dataset.journalPuzzle = puzzle.id;

        const top = document.createElement("div");
        top.className = "flex items-center justify-between gap-2 text-xs";

        const loc = document.createElement("span");
        loc.className = "opacity-75";
        loc.textContent = `${puzzle.settingIcon} ${puzzle.settingTitle}`;

        const status = document.createElement("span");
        if (puzzle.solved) {
          status.style.color = "var(--accent)";
          status.textContent = puzzle.decisionLabel ? "Solved & Decided" : "Solved";
        } else {
          status.className = "opacity-70 tabular-nums";
          status.textContent = `${puzzle.foundRelatedClues} / ${puzzle.totalRelatedClues} clues`;
        }

        top.append(loc, status);

        const titleEl = document.createElement("h3");
        titleEl.className = "font-display text-sm tracking-wide";
        titleEl.textContent = `${puzzle.icon} ${puzzle.title}`;

        card.append(top, titleEl);

        if (puzzle.solved) {
          const solvedText = document.createElement("p");
          solvedText.className = "font-story text-base leading-relaxed";
          appendStoryText(solvedText, puzzle.solvedSummary, state.memories);
          card.append(solvedText);

          if (puzzle.decisionSummary) {
            const decBox = document.createElement("p");
            decBox.className = "font-story italic text-sm opacity-90 border-l-2 pl-3";
            decBox.style.borderColor = "var(--accent)";
            appendStoryText(decBox, puzzle.decisionSummary, state.memories);
            card.append(decBox);
          }
        } else {
          const hint = document.createElement("p");
          hint.className = "font-story italic text-sm opacity-75";
          hint.textContent = puzzle.foundRelatedClues > 0
            ? "You have gathered clues connected to this puzzle. Return to examine it closely."
            : "Inspect objects in this memory door to uncover clues connected to this puzzle.";
          card.append(hint);
        }

        body.append(card);
      }
    }
  } else if (activeTab === "notes") {
    if (journalData.notes.length === 0) {
      const empty = document.createElement("p");
      empty.className = "font-story italic text-base opacity-70";
      empty.textContent = "No notes written yet. At the end of each loop, your sealed note will appear here.";
      body.append(empty);
    } else {
      for (const note of [...journalData.notes].reverse()) {
        const item = document.createElement("article");
        item.className = "rounded-lg border border-current/20 px-4 py-3 space-y-1";

        const label = document.createElement("div");
        label.className = "text-xs uppercase tracking-wider opacity-65";
        label.textContent = `Loop ${note.loop}`;

        const text = document.createElement("p");
        text.className = "font-note text-2xl leading-snug break-words";
        if (note.isEmpty) {
          text.classList.add("opacity-55", "italic");
          text.textContent = "(Left blank)";
        } else {
          appendCorruptedNoteText(text, note.text);
        }

        item.append(label, text);
        body.append(item);
      }
    }
  } else {
    const unresolvedHeading = document.createElement("h3");
    unresolvedHeading.className = "text-xs uppercase tracking-wider opacity-70";
    unresolvedHeading.textContent = "Unresolved Mysteries";
    body.append(unresolvedHeading);

    if (journalData.unresolvedMysteries.length === 0) {
      const allSolved = document.createElement("p");
      allSolved.className = "font-story italic text-base opacity-75";
      allSolved.textContent = "Every mystery across the four doors has been uncovered.";
      body.append(allSolved);
    } else {
      for (const mystery of journalData.unresolvedMysteries) {
        const card = document.createElement("article");
        card.className = "rounded-lg border border-current/20 p-3.5 space-y-1.5";
        card.dataset.journalMystery = mystery.id;

        const top = document.createElement("div");
        top.className = "flex items-center justify-between gap-2 text-xs opacity-75";

        const loc = document.createElement("span");
        loc.textContent = `${mystery.settingIcon} ${mystery.settingTitle}`;

        const prog = document.createElement("span");
        prog.className = "tabular-nums";
        prog.textContent = `${mystery.foundCount} / ${mystery.totalCount} clues`;

        top.append(loc, prog);

        const titleEl = document.createElement("h4");
        titleEl.className = "font-display text-sm tracking-wide";
        titleEl.textContent = mystery.title;

        const promptEl = document.createElement("p");
        promptEl.className = "font-story text-base leading-relaxed opacity-90";
        appendStoryText(promptEl, mystery.prompt, state.memories);

        card.append(top, titleEl, promptEl);
        body.append(card);
      }
    }

    if (journalData.resolvedMysteries.length > 0) {
      const resolvedHeading = document.createElement("h3");
      resolvedHeading.className = "text-xs uppercase tracking-wider opacity-70 pt-3";
      resolvedHeading.textContent = "Uncovered Truths";
      body.append(resolvedHeading);

      for (const mystery of journalData.resolvedMysteries) {
        const card = document.createElement("article");
        card.className = "rounded-lg border p-3.5 space-y-1.5";
        card.style.borderColor = "color-mix(in srgb, var(--accent) 45%, transparent)";
        card.dataset.journalMystery = mystery.id;

        const top = document.createElement("div");
        top.className = "flex items-center justify-between gap-2 text-xs";

        const loc = document.createElement("span");
        loc.className = "opacity-75";
        loc.textContent = `${mystery.settingIcon} ${mystery.settingTitle}`;

        const badge = document.createElement("span");
        badge.style.color = "var(--accent)";
        badge.textContent = "Resolved";

        top.append(loc, badge);

        const titleEl = document.createElement("h4");
        titleEl.className = "font-display text-sm tracking-wide";
        titleEl.textContent = mystery.title;

        const resEl = document.createElement("p");
        resEl.className = "font-story text-base leading-relaxed";
        appendStoryText(resEl, mystery.resolution, state.memories);

        card.append(top, titleEl, resEl);
        body.append(card);
      }
    }
  }

  dialog.append(body);
  attachModalFocusTrap(dialog);

  tabBar.addEventListener("keydown", event => {
    const tabIds = tabs.map(t => t.id);
    const currentIdx = tabIds.indexOf(activeTab);
    if (currentIdx === -1) return;
    let nextIdx = null;
    if (event.key === "ArrowRight") nextIdx = (currentIdx + 1) % tabIds.length;
    else if (event.key === "ArrowLeft") nextIdx = (currentIdx - 1 + tabIds.length) % tabIds.length;
    else if (event.key === "Home") nextIdx = 0;
    else if (event.key === "End") nextIdx = tabIds.length - 1;
    if (nextIdx !== null && onSelectTab) {
      event.preventDefault();
      onSelectTab(tabIds[nextIdx]);
    }
  });

  backdrop.append(dialog);
  container.append(backdrop);
}

export function renderCreditsModal(container, { onClose } = {}) {
  const backdrop = document.createElement("div");
  backdrop.className = "journal-backdrop";
  backdrop.dataset.creditsModal = "true";
  backdrop.addEventListener("click", event => {
    if (event.target === backdrop && onClose) {
      onClose();
    }
  });

  const dialog = document.createElement("section");
  dialog.className = "journal-dialog credits-dialog panel-reveal";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-labelledby", "credits-modal-title");

  const header = document.createElement("header");
  header.className = "flex items-start justify-between gap-4 border-b border-current/15 pb-3";

  const titleGroup = document.createElement("div");
  titleGroup.className = "space-y-0.5";

  const title = document.createElement("h2");
  title.id = "credits-modal-title";
  title.className = "font-display text-lg tracking-widest uppercase";
  title.textContent = "The Last Note";

  const subtitle = document.createElement("p");
  subtitle.className = "text-xs uppercase tracking-widest opacity-65";
  subtitle.textContent = "Memory · Sacrifice · Identity · Consequences";

  titleGroup.append(title, subtitle);

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.dataset.closeCredits = "true";
  closeBtn.className = "px-3 py-1.5 rounded border border-current/30 hover:border-current/75 text-xs uppercase tracking-wider transition";
  closeBtn.setAttribute("aria-label", "Close Credits");
  closeBtn.textContent = "Close";
  if (onClose) {
    closeBtn.addEventListener("click", onClose);
  }

  header.append(titleGroup, closeBtn);
  dialog.append(header);

  const body = document.createElement("div");
  body.className = "journal-body pt-4 space-y-4 text-sm";

  const about = document.createElement("p");
  about.className = "font-story text-lg leading-relaxed opacity-90";
  about.textContent = "An interactive mystery about what we choose to hold onto, what we trade away to survive the dark, and the notes we leave for ourselves when memory fails.";
  body.append(about);

  const sections = [
    {
      heading: "Design, Story & Engineering",
      items: [
        "Created as an original interactive narrative experience in HTML, CSS, and vanilla ES Modules.",
        "Environmental artwork, ancient doorway SVGs, memory-reactive effects, and procedural Web Audio soundscapes crafted specifically for The Last Note."
      ]
    },
    {
      heading: "Third-Party Assets & Libraries",
      items: [
        "Typography: Cinzel, Cormorant Garamond, and Caveat served via Google Fonts (SIL Open Font License 1.1).",
        "Utility Styling: Tailwind CSS (MIT License).",
        "Audio: Original bundled WAV ambience loops and procedural Web Audio API synthesis."
      ]
    },
    {
      heading: "Accessibility & Controls",
      items: [
        "Keyboard shortcuts: 1–4 for choices and doors, Arrow keys to navigate, J for Investigation Journal, Esc to close panels.",
        "Supports Reduced Motion, Quick Spend mode, screen-reader live announcements, and full audio mute/volume controls."
      ]
    }
  ];

  for (const sec of sections) {
    const block = document.createElement("section");
    block.className = "space-y-1.5 border-t border-current/15 pt-3";

    const h3 = document.createElement("h3");
    h3.className = "font-display text-xs uppercase tracking-widest";
    h3.style.color = "var(--accent)";
    h3.textContent = sec.heading;
    block.append(h3);

    const list = document.createElement("ul");
    list.className = "space-y-1 opacity-85 leading-relaxed";
    for (const line of sec.items) {
      const li = document.createElement("li");
      li.textContent = line;
      list.append(li);
    }
    block.append(list);
    body.append(block);
  }

  const closing = document.createElement("p");
  closing.className = "font-story italic text-base opacity-75 border-t border-current/15 pt-3 text-center";
  closing.textContent = "Thank you for remembering.";
  body.append(closing);

  dialog.append(body);
  attachModalFocusTrap(dialog);
  backdrop.append(dialog);
  container.append(backdrop);
}
