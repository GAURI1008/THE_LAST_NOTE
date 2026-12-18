import {
  playDoorTransitionSound,
  playFinalUnlockSequenceSound,
  playStoneMovementSound,
  playWaterDropletSound,
  startCaveAmbience,
  startDoorAmbience,
  stopDoorAmbience
} from "./effects/doorAudio.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const DOOR_TRANSITION_MS = 920;
const DOOR_TRANSITION_REDUCED_MS = 180;

let activeTransitionTimers = [];
let hasPlayedFinalUnlockSequence = false;

let activeOpeningTimers = [];
let activeOpeningCleanup = null;
let hasPlayedHubOpening = false;

export function isDoorTransitionActive() {
  return activeTransitionTimers.length > 0;
}

export function cancelDoorTransition() {
  for (const timerId of activeTransitionTimers) {
    clearTimeout(timerId);
  }
  activeTransitionTimers = [];
}

export function resetFinalUnlockSequence() {
  hasPlayedFinalUnlockSequence = false;
}

export function isHubOpeningActive() {
  return activeOpeningCleanup !== null;
}

export function cancelHubOpeningSequence() {
  for (const timerId of activeOpeningTimers) {
    clearTimeout(timerId);
  }
  activeOpeningTimers = [];
  if (activeOpeningCleanup) {
    const cleanup = activeOpeningCleanup;
    activeOpeningCleanup = null;
    cleanup();
  }
}

export function resetHubOpeningSequence() {
  cancelHubOpeningSequence();
  hasPlayedHubOpening = false;
}

/**
 * Uses existing game state to decide whether the cinematic Hub opening should play:
 * only on a fresh Loop 1 entry with no completed doors, no notes, and no spent memories.
 */
export function shouldPlayHubOpening(state) {
  if (hasPlayedHubOpening || !state) return false;
  const isFreshRun = state.loop === 1
    && Array.isArray(state.completed) && state.completed.length === 0
    && Array.isArray(state.notes) && state.notes.length === 0
    && Array.isArray(state.memories) && state.memories.every(memory => !memory.spent);
  return isFreshRun;
}

function scheduleOpeningStep(fn, delayMs) {
  const id = setTimeout(() => {
    activeOpeningTimers = activeOpeningTimers.filter(item => item !== id);
    fn();
  }, delayMs);
  activeOpeningTimers.push(id);
  return id;
}

/**
 * Runs the 10-second cinematic Hub introduction on a fresh game entry:
 * 0-2s: near darkness + faint water droplet + no visible menu buttons
 * 2-4s: cave reveals, fog & particles emerge, camera settles
 * 4-6s: four memory doors illuminate sequentially (blue, green, gold, purple)
 * 6-8s: serif lines ("You have been here before." / "But what did you leave behind?")
 * 8-10s: "CHOOSE A MEMORY TO ENTER" and full player control
 */
export function startHubOpeningSequence(hubMain, { state, onComplete } = {}) {
  if (!hubMain || !shouldPlayHubOpening(state)) {
    return false;
  }

  hasPlayedHubOpening = true;

  // Respect reduced-motion preferences: skip animation and give immediate full control.
  if (isMotionReduced()) {
    startCaveAmbience();
    onComplete?.();
    return false;
  }

  cancelHubOpeningSequence();

  hubMain.classList.add("is-opening-intro");
  hubMain.dataset.openingPhase = "darkness";
  document.body?.classList.add("is-hub-opening");

  const veil = document.createElement("div");
  veil.className = "cave-opening-veil";
  veil.setAttribute("aria-hidden", "true");

  const captionLayer = document.createElement("div");
  captionLayer.className = "cave-opening-captions";
  captionLayer.setAttribute("aria-live", "polite");

  const lineOne = document.createElement("p");
  lineOne.className = "cave-opening-line cave-opening-line--first";
  lineOne.textContent = "You have been here before.";

  const lineTwo = document.createElement("p");
  lineTwo.className = "cave-opening-line cave-opening-line--second";
  lineTwo.textContent = "But what did you leave behind?";

  const promptLine = document.createElement("p");
  promptLine.className = "cave-opening-prompt";
  promptLine.textContent = "CHOOSE A MEMORY TO ENTER";

  captionLayer.append(lineOne, lineTwo, promptLine);

  const skipBtn = document.createElement("button");
  skipBtn.type = "button";
  skipBtn.className = "cave-opening-skip";
  skipBtn.dataset.openingSkip = "true";
  skipBtn.textContent = "Skip intro";

  hubMain.append(veil, captionLayer, skipBtn);

  const memoryDoors = ["ship", "hospital", "library", "train"]
    .map(theme => hubMain.querySelector(`.ancient-door--${theme}`))
    .filter(Boolean);

  let finished = false;

  const finishIntro = () => {
    if (finished) return;
    finished = true;

    for (const timerId of activeOpeningTimers) {
      clearTimeout(timerId);
    }
    activeOpeningTimers = [];
    activeOpeningCleanup = null;

    document.removeEventListener("keydown", handleSkipKey);
    document.body?.classList.remove("is-hub-opening");
    hubMain.classList.remove("is-opening-intro", "is-opening-control-ready");
    delete hubMain.dataset.openingPhase;
    delete hubMain.dataset.openingTheme;
    for (const door of memoryDoors) {
      door.classList.remove("is-opening-lit");
    }
    veil.remove();
    captionLayer.remove();
    skipBtn.remove();
    startCaveAmbience();
    onComplete?.();
  };

  const handleSkipKey = event => {
    if (event.key === "Escape" || event.key === " " || event.key === "Enter") {
      event.preventDefault();
      finishIntro();
    }
  };

  const handleSkipClick = () => {
    if (hubMain.dataset.openingPhase === "darkness") return;
    finishIntro();
  };

  skipBtn.addEventListener("click", finishIntro);
  veil.addEventListener("click", handleSkipClick);
  document.addEventListener("keydown", handleSkipKey);

  activeOpeningCleanup = () => {
    finished = true;
    document.removeEventListener("keydown", handleSkipKey);
    veil.removeEventListener("click", handleSkipClick);
    document.body?.classList.remove("is-hub-opening");
    hubMain.classList.remove("is-opening-intro", "is-opening-control-ready");
    delete hubMain.dataset.openingPhase;
    delete hubMain.dataset.openingTheme;
    for (const door of memoryDoors) {
      door.classList.remove("is-opening-lit");
    }
    veil.remove();
    captionLayer.remove();
    skipBtn.remove();
  };

  // 0–2s: Nearly complete darkness + faint water-droplet sound, zero menu buttons.
  scheduleOpeningStep(() => {
    if (!hubMain.isConnected) return;
    playWaterDropletSound(0.28);
  }, 450);

  scheduleOpeningStep(() => {
    if (!hubMain.isConnected) return;
    playWaterDropletSound(0.14);
  }, 1450);

  // 2–4s: Cave becomes visible, fog & particles emerge, camera settles into position.
  scheduleOpeningStep(() => {
    if (!hubMain.isConnected) return;
    hubMain.dataset.openingPhase = "reveal";
    skipBtn.classList.add("is-visible");
    startCaveAmbience();
    playStoneMovementSound(0.11);
  }, 2000);

  // 4–6s: Four doors illuminate one after another (blue, green, gold, purple).
  scheduleOpeningStep(() => {
    if (!hubMain.isConnected) return;
    hubMain.dataset.openingPhase = "doors";
  }, 4000);

  const doorThemes = ["ship", "hospital", "library", "train"];
  doorThemes.forEach((theme, idx) => {
    scheduleOpeningStep(() => {
      if (!hubMain.isConnected) return;
      const door = hubMain.querySelector(`.ancient-door--${theme}`);
      if (door) door.classList.add("is-opening-lit");
      hubMain.dataset.openingTheme = theme;
    }, 4100 + idx * 450);
  });

  // 6–8s: Display serif lines one after another.
  scheduleOpeningStep(() => {
    if (!hubMain.isConnected) return;
    hubMain.dataset.openingPhase = "text";
    delete hubMain.dataset.openingTheme;
    lineOne.classList.add("is-visible");
  }, 6000);

  scheduleOpeningStep(() => {
    if (!hubMain.isConnected) return;
    lineTwo.classList.add("is-visible");
  }, 7000);

  // 8–10s: Clear previous lines cleanly, then display "CHOOSE A MEMORY TO ENTER" and hand over full control.
  scheduleOpeningStep(() => {
    if (!hubMain.isConnected) return;
    lineOne.classList.add("is-fading");
    lineTwo.classList.add("is-fading");
    skipBtn.classList.remove("is-visible");
  }, 7800);

  scheduleOpeningStep(() => {
    if (!hubMain.isConnected) return;
    hubMain.dataset.openingPhase = "prompt";
    promptLine.classList.add("is-visible");
  }, 8250);

  scheduleOpeningStep(() => {
    if (!hubMain.isConnected) return;
    document.body?.classList.remove("is-hub-opening");
    hubMain.classList.add("is-opening-control-ready");
  }, 8700);

  scheduleOpeningStep(() => {
    finishIntro();
  }, 9950);

  return true;
}

function scheduleTransitionStep(fn, delayMs) {
  const id = setTimeout(() => {
    activeTransitionTimers = activeTransitionTimers.filter(item => item !== id);
    fn();
  }, delayMs);
  activeTransitionTimers.push(id);
  return id;
}

/**
 * Derives a short atmospheric subtitle directly from existing setting.intro text
 * without introducing any duplicate story data.
 */
function deriveDoorSubtitle(intro = "") {
  const sentences = intro.match(/[^.!?]+[.!?]/g)?.map(s => s.trim()).filter(Boolean) ?? [];
  if (sentences.length === 0) return intro.trim();
  if (sentences.length >= 2 && `${sentences[0]} ${sentences[1]}`.length <= 46) {
    return `${sentences[0]} ${sentences[1]}`;
  }
  return sentences[0];
}

const THEME_ACCENTS = {
  ship: "#3d7ea6",
  hospital: "#95b8a8",
  library: "#c8a252",
  train: "#9478b5"
};

const MOTE_SEEDS = [
  { x: "9%", y: "76%", size: "2.5px", dur: "11s", delay: "-2s", dx: "16px", tier: 1 },
  { x: "18%", y: "52%", size: "2px", dur: "13s", delay: "-5s", dx: "-12px", tier: 2 },
  { x: "27%", y: "68%", size: "3px", dur: "10s", delay: "-1s", dx: "14px", tier: 3 },
  { x: "38%", y: "82%", size: "2.5px", dur: "12s", delay: "-4s", dx: "-10px", tier: 4 },
  { x: "48%", y: "60%", size: "3px", dur: "11.5s", delay: "-7s", dx: "12px", tier: 5 },
  { x: "57%", y: "74%", size: "2.5px", dur: "10.5s", delay: "-3s", dx: "-14px", tier: 6 },
  { x: "68%", y: "55%", size: "2px", dur: "14s", delay: "-6s", dx: "10px", tier: 1 },
  { x: "78%", y: "78%", size: "3px", dur: "9.5s", delay: "-8s", dx: "-12px", tier: 2 },
  { x: "89%", y: "64%", size: "2.5px", dur: "12.5s", delay: "-2.5s", dx: "8px", tier: 3 },
  { x: "42%", y: "34%", size: "2px", dur: "15s", delay: "-9s", dx: "7px", tier: 4 },
  { x: "61%", y: "32%", size: "2px", dur: "13.5s", delay: "-4.5s", dx: "-9px", tier: 5 },
  { x: "24%", y: "36%", size: "2.5px", dur: "14.5s", delay: "-6.5s", dx: "9px", tier: 6 }
];

function isMotionReduced() {
  return (
    document.body?.dataset?.reducedMotion === "true"
    || (typeof window !== "undefined"
      && typeof window.matchMedia === "function"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  );
}

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    node.setAttribute(key, String(value));
  }
  return node;
}

function createCaveMotes() {
  const container = document.createElement("div");
  container.className = "cave-motes";
  container.setAttribute("aria-hidden", "true");

  for (const seed of MOTE_SEEDS) {
    const mote = document.createElement("span");
    mote.className = "cave-mote";
    mote.dataset.moteTier = String(seed.tier);
    mote.style.setProperty("--mote-x", seed.x);
    mote.style.setProperty("--mote-y", seed.y);
    mote.style.setProperty("--mote-size", seed.size);
    mote.style.setProperty("--mote-dur", seed.dur);
    mote.style.setProperty("--mote-delay", seed.delay);
    mote.style.setProperty("--mote-dx", seed.dx);
    container.append(mote);
  }

  return container;
}

/**
 * Subtle bioluminescent veins, crystal glints, and ancient etched wall marks.
 * Six tiers correspond to the six memories; as memories are spent, these
 * small cave-wall details progressively fade away from the cavern.
 */
function createCaveWallDetails() {
  const svg = svgEl("svg", {
    class: "cave-world-details",
    viewBox: "0 0 1600 900",
    preserveAspectRatio: "xMidYMid slice",
    "aria-hidden": "true"
  });

  // Tier 1: Upper-left bioluminescent mineral vein & crystal glint
  const tier1 = svgEl("g", { class: "cave-wall-detail", "data-detail-tier": "1" });
  tier1.append(
    svgEl("path", { d: "M128,170 Q158,212 146,266 Q162,298 152,334", fill: "none", stroke: "#d8c8a0", "stroke-width": "1.2", opacity: "0.42" }),
    svgEl("circle", { cx: "148", cy: "222", r: "2.4", fill: "#f5e6be", opacity: "0.7" }),
    svgEl("circle", { cx: "154", cy: "294", r: "1.8", fill: "#e6d3a7", opacity: "0.55" })
  );

  // Tier 2: Upper-right etched memory constellation & mineral flecks
  const tier2 = svgEl("g", { class: "cave-wall-detail", "data-detail-tier": "2" });
  tier2.append(
    svgEl("path", { d: "M1452,188 L1420,224 L1444,264 L1412,306", fill: "none", stroke: "#d9c9a6", "stroke-width": "1.1", "stroke-dasharray": "4 5", opacity: "0.4" }),
    svgEl("circle", { cx: "1420", cy: "224", r: "2.2", fill: "#f7ecd0", opacity: "0.68" }),
    svgEl("circle", { cx: "1444", cy: "264", r: "2", fill: "#e6d3a7", opacity: "0.58" })
  );

  // Tier 3: High cavern ceiling stalactite shimmer points
  const tier3 = svgEl("g", { class: "cave-wall-detail", "data-detail-tier": "3" });
  tier3.append(
    svgEl("path", { d: "M535,66 L542,102 L549,68", fill: "none", stroke: "#d9c89e", "stroke-width": "1.1", opacity: "0.36" }),
    svgEl("path", { d: "M1044,72 L1051,108 L1058,74", fill: "none", stroke: "#d9c89e", "stroke-width": "1.1", opacity: "0.36" }),
    svgEl("circle", { cx: "542", cy: "104", r: "2", fill: "#f7ecd0", opacity: "0.65" }),
    svgEl("circle", { cx: "1051", cy: "110", r: "2", fill: "#f7ecd0", opacity: "0.65" })
  );

  // Tier 4: Left mid-wall carved tally marks & faint glowing moss filament
  const tier4 = svgEl("g", { class: "cave-wall-detail", "data-detail-tier": "4" });
  tier4.append(
    svgEl("path", { d: "M96,460 L104,484 M108,458 L116,482 M120,460 L128,484 M92,474 L132,468", fill: "none", stroke: "#e5d5b0", "stroke-width": "1.1", opacity: "0.38" }),
    svgEl("path", { d: "M108,522 Q128,554 114,590", fill: "none", stroke: "#c7d4e8", "stroke-width": "1", opacity: "0.32" })
  );

  // Tier 5: Right mid-wall carved spiral & mineral shimmer
  const tier5 = svgEl("g", { class: "cave-wall-detail", "data-detail-tier": "5" });
  tier5.append(
    svgEl("path", { d: "M1476,476 A14,14 0 1,1 1462,490 A8,8 0 1,1 1470,482", fill: "none", stroke: "#e5d5b0", "stroke-width": "1.15", opacity: "0.4" }),
    svgEl("circle", { cx: "1476", cy: "546", r: "2.1", fill: "#f5e6be", opacity: "0.58" }),
    svgEl("circle", { cx: "1460", cy: "564", r: "1.6", fill: "#d9c89e", opacity: "0.48" })
  );

  // Tier 6: Upper central keystone halo & distant rock fissures
  const tier6 = svgEl("g", { class: "cave-wall-detail", "data-detail-tier": "6" });
  tier6.append(
    svgEl("path", { d: "M752,118 Q800,96 848,118", fill: "none", stroke: "#eadcb8", "stroke-width": "1.2", opacity: "0.42" }),
    svgEl("circle", { cx: "800", cy: "105", r: "2.6", fill: "#fef3c7", opacity: "0.7" }),
    svgEl("path", { d: "M786,105 L770,105 M814,105 L830,105", fill: "none", stroke: "#eadcb8", "stroke-width": "1", opacity: "0.35" })
  );

  svg.append(tier1, tier2, tier3, tier4, tier5, tier6);
  return svg;
}

function createForegroundParallaxLayer() {
  const svg = svgEl("svg", {
    class: "cave-world-fore",
    viewBox: "0 0 1600 900",
    preserveAspectRatio: "none"
  });

  const defs = svgEl("defs");
  const grad = svgEl("linearGradient", { id: "cave-fore-rock", x1: "0%", y1: "0%", x2: "0%", y2: "100%" });
  grad.append(
    svgEl("stop", { offset: "0%", "stop-color": "#030307", "stop-opacity": "0.94" }),
    svgEl("stop", { offset: "100%", "stop-color": "#05060c", "stop-opacity": "0.78" })
  );
  defs.append(grad);

  const upperLeftRock = svgEl("path", {
    d: "M0,0 L460,0 Q340,28 245,62 Q170,90 120,168 Q75,245 62,380 Q44,540 78,720 L110,900 L0,900 Z",
    fill: "url(#cave-fore-rock)"
  });

  const upperRightRock = svgEl("path", {
    d: "M1600,0 L1140,0 Q1260,28 1355,62 Q1430,90 1480,168 Q1525,245 1538,380 Q1556,540 1522,720 L1490,900 L1600,900 Z",
    fill: "url(#cave-fore-rock)"
  });

  svg.append(defs, upperLeftRock, upperRightRock);
  return svg;
}

/**
 * Builds the full-screen first-person cave backdrop layers:
 * high-resolution textured cavern artwork, reactive atmospheric lighting,
 * dual volumetric ground-fog layers, foreground rock parallax framing,
 * and floating dust/spore particles.
 */
export function createCaveWorld() {
  const world = document.createElement("div");
  world.className = "cave-world";
  world.setAttribute("aria-hidden", "true");

  const bg = document.createElement("div");
  bg.className = "cave-world-bg";

  const glow = document.createElement("div");
  glow.className = "cave-world-glow";

  const wallLight = document.createElement("div");
  wallLight.className = "cave-world-wall-light";

  const fogBack = document.createElement("div");
  fogBack.className = "cave-world-fog cave-world-fog--back";

  const fogFront = document.createElement("div");
  fogFront.className = "cave-world-fog cave-world-fog--front";

  world.append(
    bg,
    glow,
    wallLight,
    createCaveWallDetails(),
    fogBack,
    createForegroundParallaxLayer(),
    fogFront,
    createCaveMotes()
  );
  return world;
}

/**
 * Derives subtle atmospheric progression properties strictly from actual saved game state
 * so the cave visibly remembers spent memories and completed doors across reloads.
 */
export function applyCaveMemoryState(hubMain, { memories = [], completedIds = [], totalSettings = 4 } = {}) {
  const totalMemories = memories.length || 6;
  const spentCount = memories.filter(memory => memory.spent).length;
  const completedCount = completedIds.length;
  const drainRatio = Math.min(1, Math.max(0, spentCount / totalMemories));
  const progressRatio = Math.min(1, Math.max(0, completedCount / Math.max(1, totalSettings)));

  hubMain.dataset.spentCount = String(spentCount);
  hubMain.dataset.completedCount = String(completedCount);

  // Keep cave brightness above 0.82 even at 6/6 spent so navigation always stays clear.
  hubMain.style.setProperty("--cave-memory-ratio", (1 - drainRatio).toFixed(3));
  hubMain.style.setProperty("--cave-brightness", (1.06 - drainRatio * 0.24).toFixed(3));
  hubMain.style.setProperty("--cave-saturation", (1.08 - drainRatio * 0.34).toFixed(3));
  hubMain.style.setProperty("--cave-light-scale", (1.18 - drainRatio * 0.54).toFixed(3));
  hubMain.style.setProperty("--cave-door-glow-scale", (1.16 - drainRatio * 0.38).toFixed(3));
  hubMain.style.setProperty("--cave-mote-opacity", (1 - drainRatio * 0.7).toFixed(3));
  hubMain.style.setProperty("--cave-progress-ratio", progressRatio.toFixed(3));
}

/**
 * Attaches gentle first-person camera parallax directly to the Hub <main> element
 * so listeners are automatically garbage-collected when leaving the Hub.
 */
export function attachCaveParallax(hubMain) {
  let pendingRaf = null;
  let nextPx = "0px";
  let nextPy = "0px";

  const flush = () => {
    pendingRaf = null;
    if (!hubMain.isConnected) return;
    hubMain.style.setProperty("--px", nextPx);
    hubMain.style.setProperty("--py", nextPy);
  };

  hubMain.addEventListener("pointermove", event => {
    if (event.pointerType === "touch" || isMotionReduced()) return;
    const rect = hubMain.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const normX = (event.clientX - rect.left) / rect.width - 0.5;
    const normY = (event.clientY - rect.top) / rect.height - 0.5;
    nextPx = `${(normX * -18).toFixed(2)}px`;
    nextPy = `${(normY * -10).toFixed(2)}px`;
    if (pendingRaf === null) {
      pendingRaf = requestAnimationFrame(flush);
    }
  }, { passive: true });

  hubMain.addEventListener("pointerleave", () => {
    nextPx = "0px";
    nextPy = "0px";
    if (pendingRaf === null) {
      pendingRaf = requestAnimationFrame(flush);
    }
  });
}

/* ==========================================================================
   Bespoke Architectural SVG Doorways (One Unique World per Door)
   ========================================================================== */

/**
 * DOOR 01: THE SHIP
 * Weathered steel watertight bulkhead entrance with rivets, rust & water stains,
 * barred porthole, central wheel latch, and cold deep-ocean blue light leaking
 * through the frame edges.
 */
function buildShipDoorArtwork() {
  const svg = svgEl("svg", {
    class: "door-art door-art--ship",
    viewBox: "0 0 200 300",
    preserveAspectRatio: "xMidYMax meet",
    "aria-hidden": "true"
  });

  const defs = svgEl("defs");

  const steelGrad = svgEl("linearGradient", { id: "ship-steel", x1: "0%", y1: "0%", x2: "100%", y2: "100%" });
  steelGrad.append(
    svgEl("stop", { offset: "0%", "stop-color": "#1a2936" }),
    svgEl("stop", { offset: "45%", "stop-color": "#101b26" }),
    svgEl("stop", { offset: "100%", "stop-color": "#091018" })
  );

  const blueLeak = svgEl("radialGradient", { id: "ship-blue-leak", cx: "50%", cy: "38%", r: "62%" });
  blueLeak.append(
    svgEl("stop", { offset: "0%", "stop-color": "#7dd3fc", "stop-opacity": "0.95" }),
    svgEl("stop", { offset: "45%", "stop-color": "#0284c7", "stop-opacity": "0.65" }),
    svgEl("stop", { offset: "100%", "stop-color": "#082f49", "stop-opacity": "0.05" })
  );

  const rustGrad = svgEl("linearGradient", { id: "ship-rust", x1: "0%", y1: "0%", x2: "0%", y2: "100%" });
  rustGrad.append(
    svgEl("stop", { offset: "0%", "stop-color": "#7c2d12", "stop-opacity": "0.52" }),
    svgEl("stop", { offset: "65%", "stop-color": "#451a03", "stop-opacity": "0.28" }),
    svgEl("stop", { offset: "100%", "stop-color": "#1c1917", "stop-opacity": "0" })
  );

  defs.append(steelGrad, blueLeak, rustGrad);
  svg.append(defs);

  // Carved stone recess behind the bulkhead
  svg.append(
    svgEl("path", {
      d: "M10,298 L10,66 Q10,12 100,12 Q190,12 190,66 L190,298 Z",
      fill: "#050a10",
      stroke: "#1c2d3d",
      "stroke-width": "3"
    })
  );

  // Cold blue light leaking around the steel bulkhead edges
  svg.append(
    svgEl("rect", {
      class: "door-svg-glow",
      x: "23",
      y: "26",
      width: "154",
      height: "266",
      rx: "28",
      fill: "url(#ship-blue-leak)"
    })
  );

  // Movable heavy steel hatch body (subtly shifts with metallic movement)
  const hatch = svgEl("g", { class: "door-ship-hatch" });

  // Outer watertight frame
  hatch.append(
    svgEl("rect", {
      x: "28",
      y: "31",
      width: "144",
      height: "260",
      rx: "24",
      fill: "url(#ship-steel)",
      stroke: "#38bdf8",
      "stroke-opacity": "0.35",
      "stroke-width": "2"
    }),
    // Inner recessed steel plate
    svgEl("rect", {
      x: "40",
      y: "44",
      width: "120",
      height: "234",
      rx: "16",
      fill: "#0d1722",
      stroke: "#263b4d",
      "stroke-width": "2"
    })
  );

  // Rust patches & vertical water stains
  hatch.append(
    svgEl("path", { d: "M42,48 Q64,62 56,120 Q48,142 42,158 Z", fill: "url(#ship-rust)" }),
    svgEl("path", { d: "M158,136 Q138,162 146,232 Q152,256 158,274 Z", fill: "url(#ship-rust)" }),
    svgEl("rect", { x: "66", y: "126", width: "4", height: "98", rx: "2", fill: "#0c4a6e", opacity: "0.38" }),
    svgEl("rect", { x: "128", y: "146", width: "3", height: "86", rx: "1.5", fill: "#0c4a6e", opacity: "0.32" }),
    svgEl("rect", { x: "98", y: "184", width: "3", height: "76", rx: "1.5", fill: "#7c2d12", opacity: "0.28" })
  );

  // Glowing ocean-blue porthole with crossed iron grille
  hatch.append(
    svgEl("circle", { cx: "100", cy: "104", r: "31", fill: "#1b2b38", stroke: "#3b5266", "stroke-width": "3" }),
    svgEl("circle", { class: "door-svg-glow", cx: "100", cy: "104", r: "24", fill: "url(#ship-blue-leak)" }),
    svgEl("line", { x1: "76", y1: "104", x2: "124", y2: "104", stroke: "#0b1520", "stroke-width": "3.5" }),
    svgEl("line", { x1: "100", y1: "80", x2: "100", y2: "128", stroke: "#0b1520", "stroke-width": "3.5" }),
    svgEl("circle", { cx: "100", cy: "104", r: "24", fill: "none", stroke: "#7dd3fc", "stroke-opacity": "0.55", "stroke-width": "1.5" })
  );

  // Watertight bulkhead wheel latch
  hatch.append(
    svgEl("circle", { cx: "100", cy: "194", r: "20", fill: "none", stroke: "#475d70", "stroke-width": "3.5" }),
    svgEl("circle", { cx: "100", cy: "194", r: "6", fill: "#283a4a", stroke: "#647e94", "stroke-width": "1.5" }),
    svgEl("line", { x1: "100", y1: "174", x2: "100", y2: "214", stroke: "#475d70", "stroke-width": "2.5" }),
    svgEl("line", { x1: "80", y1: "194", x2: "120", y2: "194", stroke: "#475d70", "stroke-width": "2.5" }),
    // Heavy side dogging latches
    svgEl("rect", { x: "30", y: "110", width: "12", height: "26", rx: "3", fill: "#2a3e4f", stroke: "#091018" }),
    svgEl("rect", { x: "30", y: "210", width: "12", height: "26", rx: "3", fill: "#2a3e4f", stroke: "#091018" }),
    svgEl("rect", { x: "158", y: "156", width: "13", height: "34", rx: "3", fill: "#324a5e", stroke: "#091018" })
  );

  // Corroded rivets along the steel perimeter
  const rivets = [
    [35, 58], [35, 92], [35, 152], [35, 190], [35, 256],
    [165, 58], [165, 92], [165, 134], [165, 210], [165, 256],
    [62, 37], [100, 36], [138, 37]
  ];
  for (const [cx, cy] of rivets) {
    hatch.append(svgEl("circle", { cx, cy, r: "2.3", fill: "#5a748a", opacity: "0.72" }));
  }

  // Raised watertight coaming threshold
  hatch.append(
    svgEl("rect", { x: "20", y: "285", width: "160", height: "13", rx: "3", fill: "#16232e", stroke: "#38bdf8", "stroke-opacity": "0.28" })
  );

  svg.append(hatch);
  return svg;
}

/**
 * DOOR 02: THE HOSPITAL
 * Worn institutional double swinging doors with overhead fluorescent transom,
 * wired-glass vision panes, scuffed push plates, and eerie pale green-white glow.
 */
function buildHospitalDoorArtwork() {
  const svg = svgEl("svg", {
    class: "door-art door-art--hospital",
    viewBox: "0 0 200 300",
    preserveAspectRatio: "xMidYMax meet",
    "aria-hidden": "true"
  });

  const defs = svgEl("defs");

  const hospGlow = svgEl("radialGradient", { id: "hosp-green-glow", cx: "50%", cy: "30%", r: "68%" });
  hospGlow.append(
    svgEl("stop", { offset: "0%", "stop-color": "#ecfdf5", "stop-opacity": "0.95" }),
    svgEl("stop", { offset: "45%", "stop-color": "#6ee7b7", "stop-opacity": "0.6" }),
    svgEl("stop", { offset: "100%", "stop-color": "#064e3b", "stop-opacity": "0.08" })
  );

  const doorPanel = svgEl("linearGradient", { id: "hosp-panel", x1: "0%", y1: "0%", x2: "0%", y2: "100%" });
  doorPanel.append(
    svgEl("stop", { offset: "0%", "stop-color": "#1c2b26" }),
    svgEl("stop", { offset: "60%", "stop-color": "#121d1a" }),
    svgEl("stop", { offset: "100%", "stop-color": "#0a110f" })
  );

  defs.append(hospGlow, doorPanel);
  svg.append(defs);

  // Worn tiled institutional stone surround
  svg.append(
    svgEl("rect", {
      x: "12",
      y: "14",
      width: "176",
      height: "284",
      rx: "6",
      fill: "#09100e",
      stroke: "#263b34",
      "stroke-width": "3"
    })
  );

  // Subtle tile crack lines on surround
  svg.append(
    svgEl("path", { d: "M14,68 L26,74 L20,86", fill: "none", stroke: "#344e45", "stroke-width": "1", opacity: "0.7" }),
    svgEl("path", { d: "M186,192 L176,204 L182,216", fill: "none", stroke: "#344e45", "stroke-width": "1", opacity: "0.65" })
  );

  // Overhead flickering transom window
  svg.append(
    svgEl("rect", { x: "26", y: "26", width: "148", height: "34", rx: "2", fill: "#0c1814", stroke: "#3c5e52", "stroke-width": "2" }),
    svgEl("rect", { class: "door-svg-glow door-hospital-flicker", x: "30", y: "30", width: "140", height: "26", fill: "url(#hosp-green-glow)" }),
    // Slightly crooked fluorescent tube inside transom
    svgEl("line", {
      class: "door-hospital-flicker",
      x1: "44",
      y1: "42",
      x2: "156",
      y2: "45",
      stroke: "#ecfdf5",
      "stroke-width": "3.5",
      "stroke-linecap": "round"
    })
  );

  // Pale green light leaking behind the double doors
  svg.append(
    svgEl("rect", {
      class: "door-svg-glow door-hospital-flicker",
      x: "26",
      y: "68",
      width: "148",
      height: "224",
      fill: "url(#hosp-green-glow)",
      opacity: "0.65"
    })
  );

  // Left & Right double swinging hospital doors (with narrow glowing center seam)
  const leftDoor = svgEl("g", { class: "door-hosp-leaf door-hosp-leaf--left" });
  leftDoor.append(
    svgEl("rect", { x: "28", y: "70", width: "70", height: "220", fill: "url(#hosp-panel)", stroke: "#2b423a", "stroke-width": "1.5" }),
    // Wired-glass observation window
    svgEl("rect", { class: "door-svg-glow door-hospital-flicker", x: "42", y: "88", width: "42", height: "72", rx: "3", fill: "url(#hosp-green-glow)" }),
    // Wire mesh inside glass
    svgEl("path", {
      d: "M42,106 L84,106 M42,124 L84,124 M42,142 L84,142 M56,88 L56,160 M70,88 L70,160",
      stroke: "#11241e",
      "stroke-width": "0.9",
      opacity: "0.65"
    }),
    svgEl("rect", { x: "42", y: "88", width: "42", height: "72", rx: "3", fill: "none", stroke: "#587d70", "stroke-width": "1.5" }),
    // Tarnished metal push plate
    svgEl("rect", { x: "78", y: "182", width: "12", height: "42", rx: "2", fill: "#385249", opacity: "0.85" }),
    // Scuffed lower kick plate
    svgEl("rect", { x: "30", y: "252", width: "66", height: "36", fill: "#1b2924", opacity: "0.85" })
  );

  const rightDoor = svgEl("g", { class: "door-hosp-leaf door-hosp-leaf--right" });
  rightDoor.append(
    svgEl("rect", { x: "102", y: "70", width: "70", height: "220", fill: "url(#hosp-panel)", stroke: "#2b423a", "stroke-width": "1.5" }),
    svgEl("rect", { class: "door-svg-glow door-hospital-flicker", x: "116", y: "88", width: "42", height: "72", rx: "3", fill: "url(#hosp-green-glow)" }),
    svgEl("path", {
      d: "M116,106 L158,106 M116,124 L158,124 M116,142 L158,142 M130,88 L130,160 M144,88 L144,160",
      stroke: "#11241e",
      "stroke-width": "0.9",
      opacity: "0.65"
    }),
    svgEl("rect", { x: "116", y: "88", width: "42", height: "72", rx: "3", fill: "none", stroke: "#587d70", "stroke-width": "1.5" }),
    svgEl("rect", { x: "110", y: "182", width: "12", height: "42", rx: "2", fill: "#385249", opacity: "0.85" }),
    svgEl("rect", { x: "104", y: "252", width: "66", height: "36", fill: "#1b2924", opacity: "0.85" })
  );

  // Bright pale green center gap between swinging doors
  const seam = svgEl("rect", {
    class: "door-svg-glow door-hospital-flicker",
    x: "98.5",
    y: "70",
    width: "3",
    height: "220",
    fill: "#d1fae5"
  });

  // Threshold sill
  const sill = svgEl("rect", { x: "18", y: "288", width: "164", height: "10", rx: "2", fill: "#16241f", stroke: "#6ee7b7", "stroke-opacity": "0.25" });

  svg.append(leftDoor, rightDoor, seam, sill);
  return svg;
}

/**
 * DOOR 03: THE LIBRARY
 * Ancient arched oak wooden double doorway with carved gothic stone lintel,
 * intricate engraved symbols, brass ring knockers, and warm antique gold
 * light escaping from within.
 */
function buildLibraryDoorArtwork() {
  const svg = svgEl("svg", {
    class: "door-art door-art--library",
    viewBox: "0 0 200 300",
    preserveAspectRatio: "xMidYMax meet",
    "aria-hidden": "true"
  });

  const defs = svgEl("defs");

  const goldGlow = svgEl("radialGradient", { id: "lib-gold-glow", cx: "50%", cy: "45%", r: "62%" });
  goldGlow.append(
    svgEl("stop", { offset: "0%", "stop-color": "#fef3c7", "stop-opacity": "0.98" }),
    svgEl("stop", { offset: "42%", "stop-color": "#f59e0b", "stop-opacity": "0.72" }),
    svgEl("stop", { offset: "100%", "stop-color": "#451a03", "stop-opacity": "0.08" })
  );

  const woodGrad = svgEl("linearGradient", { id: "lib-wood", x1: "0%", y1: "0%", x2: "100%", y2: "100%" });
  woodGrad.append(
    svgEl("stop", { offset: "0%", "stop-color": "#2c1d12" }),
    svgEl("stop", { offset: "50%", "stop-color": "#1d120a" }),
    svgEl("stop", { offset: "100%", "stop-color": "#110a05" })
  );

  defs.append(goldGlow, woodGrad);
  svg.append(defs);

  // Carved pointed-arch stone surround
  svg.append(
    svgEl("path", {
      d: "M12,298 L12,118 Q12,34 100,10 Q188,34 188,118 L188,298 Z",
      fill: "#120c07",
      stroke: "#5c3d1e",
      "stroke-width": "3"
    })
  );

  // Warm golden glow escaping from behind the arched wooden doors
  svg.append(
    svgEl("path", {
      class: "door-svg-glow",
      d: "M24,292 L24,120 Q24,46 100,24 Q176,46 176,120 L176,292 Z",
      fill: "url(#lib-gold-glow)"
    })
  );

  // Left & right arched wooden leaves with slight central parting
  const leftLeaf = svgEl("g", { class: "door-lib-leaf door-lib-leaf--left" });
  leftLeaf.append(
    svgEl("path", {
      d: "M28,290 L28,120 Q28,54 97,32 L97,290 Z",
      fill: "url(#lib-wood)",
      stroke: "#784d22",
      "stroke-width": "1.6"
    })
  );

  const rightLeaf = svgEl("g", { class: "door-lib-leaf door-lib-leaf--right" });
  rightLeaf.append(
    svgEl("path", {
      d: "M103,290 L103,32 Q172,54 172,120 L172,290 Z",
      fill: "url(#lib-wood)",
      stroke: "#784d22",
      "stroke-width": "1.6"
    })
  );

  // Intricate engraved occult/archival symbols glowing softly in antique gold
  const leftEngravings = svgEl("g", {
    class: "door-library-runes",
    fill: "none",
    stroke: "#f5b942",
    "stroke-width": "1.35",
    "stroke-linecap": "round"
  });
  leftEngravings.append(
    svgEl("path", { d: "M42,130 L64,92 L84,130 L64,168 Z" }),
    svgEl("circle", { cx: "64", cy: "130", r: "11" }),
    svgEl("path", { d: "M48,208 L80,208 L80,266 L48,266 Z" }),
    svgEl("path", { d: "M64,216 L64,258 M54,228 L74,228 M54,246 L74,246" }),
    svgEl("circle", { cx: "82", cy: "184", r: "7.5", stroke: "#d99b2e", "stroke-width": "2.4" }),
    svgEl("circle", { cx: "82", cy: "177", r: "2.5", fill: "#f5b942", stroke: "none" })
  );
  leftLeaf.append(leftEngravings);

  const rightEngravings = svgEl("g", {
    class: "door-library-runes",
    fill: "none",
    stroke: "#f5b942",
    "stroke-width": "1.35",
    "stroke-linecap": "round"
  });
  rightEngravings.append(
    svgEl("path", { d: "M116,130 L136,92 L158,130 L136,168 Z" }),
    svgEl("circle", { cx: "136", cy: "130", r: "11" }),
    svgEl("path", { d: "M120,208 L152,208 L152,266 L120,266 Z" }),
    svgEl("path", { d: "M136,216 L136,258 M126,228 L146,228 M126,246 L146,246" }),
    svgEl("circle", { cx: "118", cy: "184", r: "7.5", stroke: "#d99b2e", "stroke-width": "2.4" }),
    svgEl("circle", { cx: "118", cy: "177", r: "2.5", fill: "#f5b942", stroke: "none" })
  );
  rightLeaf.append(rightEngravings);

  // Bright warm golden light seam between the wooden doors
  svg.append(
    leftLeaf,
    rightLeaf,
    svgEl("rect", {
      class: "door-svg-glow",
      x: "97.5",
      y: "32",
      width: "5",
      height: "258",
      fill: "#fde68a"
    })
  );

  // Arch apex carved sun/eye emblem
  const apexRune = svgEl("g", {
    class: "door-library-runes",
    fill: "none",
    stroke: "#f5b942",
    "stroke-width": "1.35",
    "stroke-linecap": "round"
  });
  apexRune.append(
    svgEl("path", { d: "M84,56 Q100,42 116,56 Q100,70 84,56 Z" }),
    svgEl("circle", { cx: "100", cy: "56", r: "3.5", fill: "#fde68a" })
  );
  svg.append(apexRune);

  // Worn stone threshold step
  svg.append(
    svgEl("rect", { x: "16", y: "287", width: "168", height: "11", rx: "3", fill: "#21150b", stroke: "#f5b942", "stroke-opacity": "0.3" })
  );

  svg.append(svgEl("path", { d: "M92,14 L100,24 L108,14", fill: "none", stroke: "#f5b942", "stroke-width": "1.6", opacity: "0.7" }));
  return svg;
}

/**
 * DOOR 04: THE TRAIN
 * Old railway carriage vestibule entrance with corrugated gangway ribs,
 * destination transom, arched frosted glass carriage window, surreal purple
 * and lavender dusk light, and a faint moving shadow silhouette behind the glass.
 */
function buildTrainDoorArtwork() {
  const svg = svgEl("svg", {
    class: "door-art door-art--train",
    viewBox: "0 0 200 300",
    preserveAspectRatio: "xMidYMax meet",
    "aria-hidden": "true"
  });

  const defs = svgEl("defs");

  const duskGlow = svgEl("radialGradient", { id: "train-dusk-glow", cx: "50%", cy: "36%", r: "65%" });
  duskGlow.append(
    svgEl("stop", { offset: "0%", "stop-color": "#f3e8ff", "stop-opacity": "0.95" }),
    svgEl("stop", { offset: "45%", "stop-color": "#a855f7", "stop-opacity": "0.72" }),
    svgEl("stop", { offset: "100%", "stop-color": "#2e1065", "stop-opacity": "0.1" })
  );

  const carriageMetal = svgEl("linearGradient", { id: "train-metal", x1: "0%", y1: "0%", x2: "100%", y2: "100%" });
  carriageMetal.append(
    svgEl("stop", { offset: "0%", "stop-color": "#221a30" }),
    svgEl("stop", { offset: "55%", "stop-color": "#140f1f" }),
    svgEl("stop", { offset: "100%", "stop-color": "#0b0812" })
  );

  const windowClip = svgEl("clipPath", { id: "train-window-clip" });
  windowClip.append(
    svgEl("path", { d: "M58,176 L58,104 Q58,76 100,76 Q142,76 142,104 L142,176 Z" })
  );

  defs.append(duskGlow, carriageMetal, windowClip);
  svg.append(defs);

  // Corrugated accordion gangway bellows framing the carriage entrance
  svg.append(
    svgEl("path", {
      d: "M12,298 L12,48 Q12,14 100,14 Q188,14 188,48 L188,298 Z",
      fill: "#0b0813",
      stroke: "#3b2859",
      "stroke-width": "3"
    })
  );

  for (let y = 52; y <= 268; y += 22) {
    svg.append(
      svgEl("line", { x1: "14", y1: y, x2: "30", y2: y + 6, stroke: "#2a1d42", "stroke-width": "2" }),
      svgEl("line", { x1: "186", y1: y, x2: "170", y2: y + 6, stroke: "#2a1d42", "stroke-width": "2" })
    );
  }

  // Purple-lavender dusk light leaking around the carriage door
  svg.append(
    svgEl("rect", {
      class: "door-svg-glow",
      x: "30",
      y: "34",
      width: "140",
      height: "256",
      rx: "14",
      fill: "url(#train-dusk-glow)",
      opacity: "0.7"
    })
  );

  // Main carriage vestibule sliding door assembly
  const carriageLeaf = svgEl("g", { class: "door-train-leaf" });

  carriageLeaf.append(
    svgEl("rect", {
      x: "35",
      y: "39",
      width: "130",
      height: "250",
      rx: "10",
      fill: "url(#train-metal)",
      stroke: "#c084fc",
      "stroke-opacity": "0.35",
      "stroke-width": "1.8"
    })
  );

  // Vintage destination-board transom at top of carriage
  carriageLeaf.append(
    svgEl("rect", { x: "52", y: "47", width: "96", height: "16", rx: "3", fill: "#0e0918", stroke: "#6d4c9c", "stroke-width": "1.2" }),
    svgEl("line", { x1: "64", y1: "55", x2: "136", y2: "55", stroke: "#d8b4fe", "stroke-width": "1.5", "stroke-dasharray": "8 5", opacity: "0.7" })
  );

  // Arched carriage window with surreal lavender light + moving shadow silhouette behind glass
  carriageLeaf.append(
    svgEl("path", {
      class: "door-svg-glow",
      d: "M58,176 L58,104 Q58,76 100,76 Q142,76 142,104 L142,176 Z",
      fill: "url(#train-dusk-glow)"
    })
  );

  const shadowGroup = svgEl("g", { "clip-path": "url(#train-window-clip)" });
  // Distant perspective rail horizon lines inside the surreal window
  shadowGroup.append(
    svgEl("line", { x1: "58", y1: "152", x2: "142", y2: "152", stroke: "#581c87", "stroke-width": "1", opacity: "0.45" }),
    svgEl("path", {
      class: "door-train-shadow",
      d: "M88,180 L90,132 Q90,118 100,118 Q110,118 110,132 L112,180 Z M100,98 A9,10 0 1,1 99.9,98 Z",
      fill: "#120720",
      opacity: "0.62"
    })
  );
  carriageLeaf.append(shadowGroup);

  // Brass/iron arched window trim
  carriageLeaf.append(
    svgEl("path", {
      d: "M58,176 L58,104 Q58,76 100,76 Q142,76 142,104 L142,176 Z",
      fill: "none",
      stroke: "#a78bfa",
      "stroke-opacity": "0.65",
      "stroke-width": "2.2"
    })
  );

  // Lower recessed carriage paneling & brass grab handle
  carriageLeaf.append(
    svgEl("rect", { x: "52", y: "194", width: "96", height: "78", rx: "4", fill: "#120d1c", stroke: "#3b2859", "stroke-width": "1.4" }),
    svgEl("rect", { x: "145", y: "178", width: "8", height: "34", rx: "3", fill: "#7c5ca8", opacity: "0.85" })
  );

  svg.append(
    carriageLeaf,
    // Iron vestibule step plate
    svgEl("rect", { x: "20", y: "286", width: "160", height: "12", rx: "2", fill: "#171124", stroke: "#c084fc", "stroke-opacity": "0.32" })
  );

  return svg;
}

const DOOR_ARTWORK_BUILDERS = {
  ship: buildShipDoorArtwork,
  hospital: buildHospitalDoorArtwork,
  library: buildLibraryDoorArtwork,
  train: buildTrainDoorArtwork
};

function createDoorAtmosphereLayers(theme) {
  const layer = document.createElement("span");
  layer.className = `door-atmosphere door-atmosphere--${theme}`;
  layer.setAttribute("aria-hidden", "true");

  if (theme === "ship") {
    const droplets = [
      { x: "22%", delay: "-0.4s", dur: "3.4s" },
      { x: "38%", delay: "-1.9s", dur: "4.1s" },
      { x: "66%", delay: "-1.1s", dur: "3.7s" },
      { x: "80%", delay: "-2.6s", dur: "4.5s" },
      { x: "52%", delay: "-0.8s", dur: "3.9s" }
    ];
    for (const d of droplets) {
      const drop = document.createElement("span");
      drop.className = "door-water-drop";
      drop.style.setProperty("--drop-x", d.x);
      drop.style.setProperty("--drop-delay", d.delay);
      drop.style.setProperty("--drop-dur", d.dur);
      layer.append(drop);
    }
  } else if (theme === "hospital") {
    const mistA = document.createElement("span");
    mistA.className = "door-mist door-mist--a";
    const mistB = document.createElement("span");
    mistB.className = "door-mist door-mist--b";
    layer.append(mistA, mistB);
  } else if (theme === "library") {
    const motes = [
      { x: "24%", y: "68%", dx: "-14px", dy: "-48px", delay: "-0.5s", dur: "5.2s", page: false },
      { x: "44%", y: "56%", dx: "12px", dy: "-58px", delay: "-2.1s", dur: "6.0s", page: false },
      { x: "58%", y: "74%", dx: "-10px", dy: "-54px", delay: "-1.3s", dur: "4.8s", page: false },
      { x: "74%", y: "62%", dx: "16px", dy: "-50px", delay: "-3.4s", dur: "5.6s", page: false },
      { x: "36%", y: "42%", dx: "18px", dy: "-42px", delay: "-2.8s", dur: "6.6s", page: true },
      { x: "64%", y: "48%", dx: "-16px", dy: "-46px", delay: "-0.9s", dur: "7.2s", page: true }
    ];
    for (const m of motes) {
      const particle = document.createElement("span");
      particle.className = m.page ? "door-gold-page" : "door-gold-spark";
      particle.style.setProperty("--p-x", m.x);
      particle.style.setProperty("--p-y", m.y);
      particle.style.setProperty("--p-dx", m.dx);
      particle.style.setProperty("--p-dy", m.dy);
      particle.style.setProperty("--p-delay", m.delay);
      particle.style.setProperty("--p-dur", m.dur);
      layer.append(particle);
    }
  } else if (theme === "train") {
    const mist = document.createElement("span");
    mist.className = "door-train-mist";
    layer.append(mist);
  }

  return layer;
}

function createMemoryArchway({ setting, slotIndex, isCompleted, onEnterSetting, onInspect, onLeave, onAnnounce }) {
  const displayTitle = setting.door.label.toUpperCase();
  const shortcutNum = slotIndex + 1;
  const door = document.createElement("button");
  door.type = "button";
  door.dataset.settingId = setting.id;
  door.dataset.doorTheme = setting.theme;
  door.dataset.doorSlot = String(slotIndex);
  door.dataset.completed = String(isCompleted);
  // Keep restored doors focusable via aria-disabled so keyboard & screen-reader users can inspect their state.
  door.setAttribute("aria-disabled", String(isCompleted));
  if (!isCompleted) {
    door.setAttribute("aria-keyshortcuts", String(shortcutNum));
  }
  door.setAttribute(
    "aria-label",
    isCompleted
      ? `${displayTitle} — Restored. Memory already completed.`
      : `${displayTitle} — Open memory door. Press ${shortcutNum} or Enter to enter.`
  );
  door.className = isCompleted
    ? `hub-door cave-door ancient-door ancient-door--${setting.theme} is-completed`
    : `hub-door cave-door ancient-door ancient-door--${setting.theme}`;

  // Outer carved stone niche & ambient aura
  const aura = document.createElement("span");
  aura.className = "ancient-door-aura";
  aura.setAttribute("aria-hidden", "true");

  // Bespoke physical architectural doorway SVG
  const archShell = document.createElement("span");
  archShell.className = "ancient-door-arch";
  archShell.setAttribute("aria-hidden", "true");

  const artworkBuilder = DOOR_ARTWORK_BUILDERS[setting.theme];
  if (artworkBuilder) {
    archShell.append(artworkBuilder());
  }
  archShell.append(createDoorAtmosphereLayers(setting.theme));

  if (isCompleted) {
    const visitedMark = document.createElement("span");
    visitedMark.className = "ancient-door-visited-mark";
    visitedMark.setAttribute("aria-hidden", "true");
    visitedMark.title = "Visited and restored";
    archShell.append(visitedMark);
  }

  // Wet ground reflection cast directly onto the cave floor
  const reflection = document.createElement("span");
  reflection.className = `ancient-door-reflection ancient-door-reflection--${setting.theme}`;
  reflection.setAttribute("aria-hidden", "true");

  // Physical threshold nameplate (subtly carved at rest, illuminates as THE SHIP / etc. on hover/focus)
  const plate = document.createElement("span");
  plate.className = "ancient-door-plate";

  const titleEl = document.createElement("span");
  titleEl.className = "ancient-door-title";
  titleEl.textContent = displayTitle;

  const subtitleEl = document.createElement("span");
  subtitleEl.className = "ancient-door-subtitle";
  subtitleEl.textContent = deriveDoorSubtitle(setting.intro);

  const statusEl = document.createElement("span");
  statusEl.className = "ancient-door-status";
  statusEl.textContent = isCompleted ? "✓ Restored" : `[${shortcutNum}] Enter`;

  plate.append(titleEl, subtitleEl, statusEl);
  door.append(aura, archShell, reflection, plate);

  if (isCompleted) {
    const restoredMessage = `${displayTitle} is already restored.`;
    door.addEventListener("focus", () => {
      if (isDoorTransitionActive()) return;
      onInspect(null, restoredMessage, door);
    });
    door.addEventListener("blur", () => {
      if (isDoorTransitionActive()) return;
      onLeave();
    });
    door.addEventListener("click", () => {
      if (isDoorTransitionActive()) return;
      onInspect(null, restoredMessage, door);
      onAnnounce?.(restoredMessage);
    });
  } else {
    let transientTimer = null;

    const handleInspect = () => {
      if (isDoorTransitionActive()) return;
      onInspect(setting.theme, setting.intro, door);
      startDoorAmbience(setting.theme);

      if (!isMotionReduced()) {
        if (setting.theme === "hospital") {
          door.classList.remove("is-hover-flicker");
          void door.offsetWidth;
          door.classList.add("is-hover-flicker");
          clearTimeout(transientTimer);
          transientTimer = setTimeout(() => door.classList.remove("is-hover-flicker"), 520);
        } else if (setting.theme === "train") {
          door.classList.remove("is-shadow-pass");
          void door.offsetWidth;
          door.classList.add("is-shadow-pass");
          clearTimeout(transientTimer);
          transientTimer = setTimeout(() => door.classList.remove("is-shadow-pass"), 1400);
        }
      }
    };

    const handleLeave = () => {
      if (isDoorTransitionActive()) return;
      stopDoorAmbience();
      onLeave();
    };

    door.addEventListener("pointerdown", event => {
      // Touch feedback: illuminate the cave toward the tapped door before entry
      if (event.pointerType === "touch") {
        handleInspect();
      }
    });
    door.addEventListener("click", () => {
      if (isDoorTransitionActive()) return;
      onEnterSetting(setting.id, door, setting.theme);
    });
    door.addEventListener("mouseenter", handleInspect);
    door.addEventListener("focus", handleInspect);
    door.addEventListener("mouseleave", handleLeave);
    door.addEventListener("blur", handleLeave);
  }

  return door;
}

/**
 * THE FIFTH DOOR: THE SEALED DOOR
 * Enormous ancient black basalt monolith towering over the four memory entrances,
 * deeply engraved with mysterious geometric & runic symbols, a very faint silver-white
 * glow, a subtle lock seal, and two colossal parting stone leaves.
 */
function buildFinalSealedDoorArtwork() {
  const svg = svgEl("svg", {
    class: "door-art door-art--final",
    viewBox: "0 0 240 360",
    preserveAspectRatio: "xMidYMax meet",
    "aria-hidden": "true"
  });

  const defs = svgEl("defs");

  const obsidianGrad = svgEl("linearGradient", { id: "final-obsidian", x1: "0%", y1: "0%", x2: "100%", y2: "100%" });
  obsidianGrad.append(
    svgEl("stop", { offset: "0%", "stop-color": "#11131d" }),
    svgEl("stop", { offset: "50%", "stop-color": "#080910" }),
    svgEl("stop", { offset: "100%", "stop-color": "#030408" })
  );

  const silverRadiance = svgEl("radialGradient", { id: "final-silver-radiance", cx: "50%", cy: "48%", r: "56%" });
  silverRadiance.append(
    svgEl("stop", { offset: "0%", "stop-color": "#ffffff", "stop-opacity": "0.98" }),
    svgEl("stop", { offset: "45%", "stop-color": "#e2e8f0", "stop-opacity": "0.7" }),
    svgEl("stop", { offset: "100%", "stop-color": "#94a3b8", "stop-opacity": "0.05" })
  );

  defs.append(obsidianGrad, silverRadiance);
  svg.append(defs);

  // Massive outer stepped black stone monolith frame (almost invisible in darkness)
  svg.append(
    svgEl("path", {
      d: "M8,358 L8,110 Q8,14 120,6 Q232,14 232,110 L232,358 Z",
      fill: "#04050a",
      stroke: "rgba(226, 232, 240, 0.14)",
      "stroke-width": "2"
    }),
    svgEl("path", {
      d: "M22,354 L22,116 Q22,30 120,22 Q218,30 218,116 L218,354 Z",
      fill: "#06070d",
      stroke: "rgba(226, 232, 240, 0.1)",
      "stroke-width": "1.5"
    })
  );

  // Radiant silver-white interior revealed as the colossal stone leaves part
  svg.append(
    svgEl("path", {
      class: "final-door-radiance",
      d: "M30,350 L30,118 Q30,40 120,32 Q210,40 210,118 L210,350 Z",
      fill: "url(#final-silver-radiance)"
    })
  );

  // Left monumental black stone slab
  const leftSlab = svgEl("g", { class: "final-stone-leaf final-stone-leaf--left" });
  leftSlab.append(
    svgEl("path", {
      d: "M30,350 L30,118 Q30,42 119,34 L119,350 Z",
      fill: "url(#final-obsidian)",
      stroke: "rgba(226, 232, 240, 0.13)",
      "stroke-width": "1.2"
    })
  );

  // Right monumental black stone slab
  const rightSlab = svgEl("g", { class: "final-stone-leaf final-stone-leaf--right" });
  rightSlab.append(
    svgEl("path", {
      d: "M121,350 L121,34 Q210,42 210,118 L210,350 Z",
      fill: "url(#final-obsidian)",
      stroke: "rgba(226, 232, 240, 0.13)",
      "stroke-width": "1.2"
    })
  );

  // Deeply engraved mysterious symbols on left & right stone slabs
  const leftSymbols = svgEl("g", {
    class: "final-stone-symbols",
    fill: "none",
    stroke: "#e2e8f0",
    "stroke-width": "1.35",
    "stroke-linecap": "round"
  });
  leftSymbols.append(
    // Outer arcane semi-rings & geometric sigils
    svgEl("path", { d: "M119,112 A66,66 0 0,0 119,244" }),
    svgEl("path", { d: "M119,130 A48,48 0 0,0 119,226" }),
    svgEl("path", { d: "M64,178 L98,144 L98,212 Z" }),
    // Vertical carved monolith runes & conduit lines
    svgEl("path", { d: "M52,256 L52,334 M44,274 L60,274 M46,296 L58,288 M44,316 L60,316" }),
    svgEl("path", { d: "M84,262 L84,344 M84,262 L106,240" }),
    svgEl("path", { d: "M66,86 L96,68 L96,104 Z" }),
    svgEl("circle", { cx: "76", cy: "178", r: "5" })
  );
  leftSlab.append(leftSymbols);

  const rightSymbols = svgEl("g", {
    class: "final-stone-symbols",
    fill: "none",
    stroke: "#e2e8f0",
    "stroke-width": "1.35",
    "stroke-linecap": "round"
  });
  rightSymbols.append(
    svgEl("path", { d: "M121,112 A66,66 0 0,1 121,244" }),
    svgEl("path", { d: "M121,130 A48,48 0 0,1 121,226" }),
    svgEl("path", { d: "M176,178 L142,144 L142,212 Z" }),
    svgEl("path", { d: "M188,256 L188,334 M180,274 L196,274 M182,288 L194,296 M180,316 L196,316" }),
    svgEl("path", { d: "M156,262 L156,344 M156,262 L134,240" }),
    svgEl("path", { d: "M174,86 L144,68 L144,104 Z" }),
    svgEl("circle", { cx: "164", cy: "178", r: "5" })
  );
  rightSlab.append(rightSymbols);

  // Faint silver vertical seam between the two stone slabs
  const seam = svgEl("line", {
    class: "final-stone-seam",
    x1: "120",
    y1: "36",
    x2: "120",
    y2: "348",
    stroke: "#f8fafc",
    "stroke-width": "1.6"
  });

  // Central carved silver seal & subtle lock sigil
  const centralSeal = svgEl("g", { class: "final-lock-sigil" });
  centralSeal.append(
    svgEl("circle", { cx: "120", cy: "178", r: "24", fill: "#07080f", stroke: "#e2e8f0", "stroke-width": "1.6" }),
    svgEl("circle", { cx: "120", cy: "178", r: "16", fill: "none", stroke: "#cbd5e1", "stroke-width": "1", "stroke-dasharray": "4 3" }),
    // Subtle minimalist engraved padlock silhouette
    svgEl("path", { d: "M114,177 L114,172 A6,6 0 0,1 126,172 L126,177", fill: "none", stroke: "#f8fafc", "stroke-width": "1.8", "stroke-linecap": "round" }),
    svgEl("rect", { x: "111", y: "177", width: "18", height: "13", rx: "2.5", fill: "#0d101c", stroke: "#f8fafc", "stroke-width": "1.6" }),
    svgEl("circle", { cx: "120", cy: "183.5", r: "2", fill: "#f8fafc" })
  );

  // Massive carved stone threshold plinth
  const plinth = svgEl("rect", {
    x: "12",
    y: "348",
    width: "216",
    height: "11",
    rx: "2",
    fill: "#0a0c14",
    stroke: "rgba(226, 232, 240, 0.16)"
  });

  svg.append(leftSlab, rightSlab, seam, centralSeal, plinth);
  return svg;
}

/**
 * SVG overlay across the wet cave floor for the four coloured light streams
 * that travel from each memory door and converge at the Fifth Door upon unlocking.
 */
function createFloorLightStreams() {
  const svg = svgEl("svg", {
    class: "cave-floor-streams",
    viewBox: "0 0 1000 220",
    preserveAspectRatio: "none",
    "aria-hidden": "true"
  });

  const streams = [
    { theme: "ship", color: "#3d7ea6", d: "M95,40 Q180,175 500,56" },
    { theme: "hospital", color: "#95b8a8", d: "M295,46 Q365,148 500,56" },
    { theme: "library", color: "#c8a252", d: "M705,46 Q635,148 500,56" },
    { theme: "train", color: "#9478b5", d: "M905,40 Q820,175 500,56" }
  ];

  for (const s of streams) {
    svg.append(
      svgEl("path", {
        class: `cave-light-stream cave-light-stream--${s.theme}`,
        d: s.d,
        pathLength: "1000",
        fill: "none",
        stroke: s.color,
        "stroke-width": "7",
        "stroke-linecap": "round"
      })
    );
  }

  // Silver-white convergence burst at the base of the Fifth Door
  svg.append(
    svgEl("circle", {
      class: "cave-stream-convergence",
      cx: "500",
      cy: "56",
      r: "24",
      fill: "#f8fafc"
    })
  );

  return svg;
}

function createFinalSanctumDoor({ settings, completedIds, finalUnlocked, onEnterFinal, onInspect, onLeave, onAnnounce }) {
  const finalDoor = document.createElement("button");
  finalDoor.type = "button";
  finalDoor.dataset.finalDoor = "true";
  finalDoor.dataset.unlocked = String(finalUnlocked);
  // Keep sealed monolith focusable via aria-disabled so keyboard & screen-reader users can inspect lock status.
  finalDoor.setAttribute("aria-disabled", String(!finalUnlocked));
  finalDoor.setAttribute(
    "aria-label",
    finalUnlocked
      ? "THE FINAL DOOR — Unlocked. Step through to the final choice."
      : `THE FINAL DOOR — Sealed. Four memories. One truth. ${completedIds.length} of ${settings.length} completed.`
  );
  finalDoor.className = finalUnlocked
    ? "hub-door hub-final-door cave-door cave-final-door sealed-monolith is-unlocked"
    : "hub-door hub-final-door cave-door cave-final-door sealed-monolith is-sealed";

  const aura = document.createElement("span");
  aura.className = "final-monolith-aura";
  aura.setAttribute("aria-hidden", "true");

  const archShell = document.createElement("span");
  archShell.className = "final-monolith-arch";
  archShell.setAttribute("aria-hidden", "true");
  archShell.append(buildFinalSealedDoorArtwork());

  const reflection = document.createElement("span");
  reflection.className = "final-monolith-reflection";
  reflection.setAttribute("aria-hidden", "true");

  const plate = document.createElement("span");
  plate.className = "final-monolith-plate";

  const titleRow = document.createElement("span");
  titleRow.className = "final-monolith-title-row";

  if (!finalUnlocked) {
    const lockBadge = document.createElement("span");
    lockBadge.className = "final-lock-badge";
    lockBadge.setAttribute("aria-hidden", "true");
    lockBadge.textContent = "🔒";
    titleRow.append(lockBadge);
  }

  const label = document.createElement("span");
  label.className = "final-monolith-title";
  label.textContent = "THE FINAL DOOR";
  titleRow.append(label);

  const hint = document.createElement("span");
  hint.className = "final-monolith-hint";
  hint.textContent = finalUnlocked
    ? "✦ Unlocked — Step through"
    : `Sealed · ${completedIds.length} / ${settings.length} restored`;

  const runeSockets = document.createElement("span");
  runeSockets.className = "cave-rune-sockets";
  runeSockets.setAttribute("aria-hidden", "true");

  for (const setting of settings) {
    const lit = completedIds.includes(setting.id);
    const socket = document.createElement("span");
    socket.className = lit ? "cave-rune-socket is-lit" : "cave-rune-socket";
    socket.style.setProperty("--rune-color", THEME_ACCENTS[setting.theme] ?? "#e2e8f0");
    runeSockets.append(socket);
  }

  plate.append(titleRow, hint, runeSockets);
  finalDoor.append(aura, archShell, reflection, plate);

  if (finalUnlocked) {
    const finalWhisper = "Four memories. One truth. The ancient black stone stands open.";
    finalDoor.addEventListener("click", () => {
      if (isDoorTransitionActive()) return;
      onEnterFinal(finalDoor, "final");
    });
    finalDoor.addEventListener("mouseenter", () => {
      if (isDoorTransitionActive()) return;
      onInspect("final", finalWhisper, finalDoor);
      startDoorAmbience("final");
    });
    finalDoor.addEventListener("focus", () => {
      if (isDoorTransitionActive()) return;
      onInspect("final", finalWhisper, finalDoor);
      startDoorAmbience("final");
    });
    finalDoor.addEventListener("mouseleave", () => {
      if (isDoorTransitionActive()) return;
      stopDoorAmbience();
      onLeave();
    });
    finalDoor.addEventListener("blur", () => {
      if (isDoorTransitionActive()) return;
      stopDoorAmbience();
      onLeave();
    });
  } else {
    const sealedMessage = `The Final Door is sealed. ${completedIds.length} of ${settings.length} memory doors restored.`;
    finalDoor.addEventListener("focus", () => {
      if (isDoorTransitionActive()) return;
      onInspect(null, sealedMessage, finalDoor);
    });
    finalDoor.addEventListener("blur", () => {
      if (isDoorTransitionActive()) return;
      onLeave();
    });
    finalDoor.addEventListener("click", () => {
      if (isDoorTransitionActive()) return;
      onInspect(null, sealedMessage, finalDoor);
      onAnnounce?.(sealedMessage);
    });
  }

  return finalDoor;
}

/**
 * Builds the Four Ancient Doors carved into the distant cave wall (flanking the
 * central Sealed Sanctum), plus the subtle floating whisper caption over the wet cave floor.
 * Receives precomputed unlock status so no game rules live here.
 */
export function createHubDoors({
  settings,
  completedIds,
  finalUnlocked,
  onEnterSetting,
  onEnterFinal,
  onThemeChange,
  onAnnounce
}) {
  const stage = document.createElement("section");
  stage.className = "cave-stage";
  stage.setAttribute("aria-label", "Cave doorways — use Arrow keys or numbers 1 to 4 to navigate");

  const defaultWhisper = finalUnlocked
    ? "The seal has broken. The centre archway waits for you."
    : "Approach an ancient doorway carved into the cavern wall.";

  const whisperBar = document.createElement("div");
  whisperBar.className = "cave-whisper-bar";

  const whisperText = document.createElement("p");
  whisperText.className = "cave-whisper-text";
  whisperText.textContent = defaultWhisper;
  whisperBar.append(whisperText);

  const setCavernFocus = (theme, text, doorEl = null) => {
    let focusCoords = null;
    if (doorEl && typeof window !== "undefined") {
      const rect = doorEl.getBoundingClientRect();
      if (rect.width && rect.height && window.innerWidth && window.innerHeight) {
        const fx = ((rect.left + rect.width / 2) / window.innerWidth) * 100;
        const fy = ((rect.top + rect.height * 0.45) / window.innerHeight) * 100;
        focusCoords = { fx: `${fx.toFixed(1)}%`, fy: `${fy.toFixed(1)}%` };
      }
    }
    onThemeChange?.(theme, focusCoords);
    whisperText.textContent = text || defaultWhisper;
  };

  const resetCavernFocus = () => {
    setCavernFocus(null, defaultWhisper, null);
  };

  const gallery = document.createElement("div");
  gallery.className = "cave-arch-gallery";

  const triggerCinematicEntry = (doorEl, theme, commitNavigation) => {
    if (isDoorTransitionActive()) return;

    stopDoorAmbience();
    playDoorTransitionSound(theme);

    const hubMain = stage.closest("main.hub-screen");
    const reduced = isMotionReduced();
    const duration = reduced ? DOOR_TRANSITION_REDUCED_MS : DOOR_TRANSITION_MS;

    gallery.dataset.transitioning = "true";
    gallery.setAttribute("aria-busy", "true");

    if (hubMain) {
      hubMain.dataset.activeTheme = theme;
      hubMain.classList.add("is-entering-door");

      if (doorEl && !reduced && typeof window !== "undefined") {
        const rect = doorEl.getBoundingClientRect();
        const dx = (window.innerWidth / 2 - (rect.left + rect.width / 2)) * 0.62;
        const dy = (window.innerHeight / 2 - (rect.top + rect.height * 0.48)) * 0.52;
        hubMain.style.setProperty("--cam-tx", `${dx.toFixed(1)}px`);
        hubMain.style.setProperty("--cam-ty", `${dy.toFixed(1)}px`);
      }

      const veil = document.createElement("div");
      veil.className = `cave-transition-veil cave-transition-veil--${theme}`;
      veil.setAttribute("aria-hidden", "true");
      hubMain.append(veil);
      // Force layout so the veil opacity transition triggers smoothly on the next frame.
      void veil.offsetWidth;
      veil.classList.add("is-active");
    }

    const allDoors = [...gallery.querySelectorAll(".hub-door")];
    for (const candidate of allDoors) {
      if (candidate === doorEl) {
        candidate.classList.add("is-selected");
      } else {
        candidate.classList.add("is-dimmed");
      }
    }

    scheduleTransitionStep(() => {
      commitNavigation();
    }, duration);
  };

  const handleEnterSetting = (settingId, doorEl, theme) => {
    triggerCinematicEntry(doorEl, theme, () => onEnterSetting(settingId));
  };

  const handleEnterFinal = (doorEl, theme) => {
    triggerCinematicEntry(doorEl, theme, () => onEnterFinal());
  };

  const midpoint = Math.ceil(settings.length / 2);
  const leftSettings = settings.slice(0, midpoint);
  const rightSettings = settings.slice(midpoint);

  leftSettings.forEach((setting, index) => {
    gallery.append(
      createMemoryArchway({
        setting,
        slotIndex: index,
        isCompleted: completedIds.includes(setting.id),
        onEnterSetting: handleEnterSetting,
        onInspect: setCavernFocus,
        onLeave: resetCavernFocus,
        onAnnounce
      })
    );
  });

  const finalDoorEl = createFinalSanctumDoor({
    settings,
    completedIds,
    finalUnlocked,
    onEnterFinal: handleEnterFinal,
    onInspect: setCavernFocus,
    onLeave: resetCavernFocus,
    onAnnounce
  });
  gallery.append(finalDoorEl);

  rightSettings.forEach((setting, index) => {
    gallery.append(
      createMemoryArchway({
        setting,
        slotIndex: midpoint + index,
        isCompleted: completedIds.includes(setting.id),
        onEnterSetting: handleEnterSetting,
        onInspect: setCavernFocus,
        onLeave: resetCavernFocus,
        onAnnounce
      })
    );
  });

  const floorStreams = createFloorLightStreams();
  stage.append(gallery, floorStreams, whisperBar);

  if (!finalUnlocked) {
    hasPlayedFinalUnlockSequence = false;
  } else if (!hasPlayedFinalUnlockSequence) {
    // Cinematic unlocking sequence triggered strictly when existing engine logic confirms all 4 memories are complete.
    hasPlayedFinalUnlockSequence = true;
    gallery.dataset.transitioning = "true";
    gallery.setAttribute("aria-busy", "true");

    const reduced = isMotionReduced();
    scheduleTransitionStep(() => {
      const hubMain = stage.closest("main.hub-screen");
      if (!hubMain || !stage.isConnected) return;

      stopDoorAmbience();
      playFinalUnlockSequenceSound();
      hubMain.dataset.activeTheme = "final";
      hubMain.classList.add("is-unlocking-final");
      whisperText.textContent = "Four memories. One truth. The cavern begins to tremble...";

      if (reduced) {
        hubMain.classList.add("is-streams-flowing", "is-symbols-ignited", "is-final-opening");
        finalDoorEl.classList.add("is-selected");
        const veil = document.createElement("div");
        veil.className = "cave-transition-veil cave-transition-veil--final is-active";
        veil.setAttribute("aria-hidden", "true");
        hubMain.append(veil);
        scheduleTransitionStep(() => onEnterFinal(), 420);
        return;
      }

      // Beat 1: Subtle cave rumble
      hubMain.classList.add("is-cave-rumble");

      // Beat 2: Four coloured light streams travel across the cave floor toward the Fifth Door
      scheduleTransitionStep(() => {
        if (!stage.isConnected) return;
        hubMain.classList.add("is-streams-flowing");
        whisperText.textContent = "Four streams of light converge across the stone...";
      }, 450);

      // Beat 3: All four streams converge -> engraved symbols illuminate & cave shakes gently
      scheduleTransitionStep(() => {
        if (!stage.isConnected) return;
        hubMain.classList.add("is-symbols-ignited", "is-cave-shake");
        whisperText.textContent = "The ancient seal breaks.";
      }, 1650);

      // Beat 4: Colossal black stone door slowly opens & reveals silver radiance
      scheduleTransitionStep(() => {
        if (!stage.isConnected) return;
        hubMain.classList.remove("is-cave-rumble", "is-cave-shake");
        hubMain.classList.add("is-final-opening");
        finalDoorEl.classList.add("is-selected");

        const veil = document.createElement("div");
        veil.className = "cave-transition-veil cave-transition-veil--final";
        veil.setAttribute("aria-hidden", "true");
        hubMain.append(veil);
        void veil.offsetWidth;
        veil.classList.add("is-active");
      }, 2500);

      // Beat 5: Reveal the existing final choice smoothly
      scheduleTransitionStep(() => {
        if (!stage.isConnected) return;
        onEnterFinal();
      }, 3850);
    }, 520);
  }

  return stage;
}

/* ==========================================================================
   THE MEMORY INVENTORY — Floating Translucent Memory Fragments
   ========================================================================== */

function buildMemoryFragmentGlyph(memoryId) {
  const svg = svgEl("svg", {
    class: "cave-fragment-glyph",
    viewBox: "0 0 32 32",
    "aria-hidden": "true"
  });

  const strokeAttrs = {
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.55",
    "stroke-linecap": "round",
    "stroke-linejoin": "round"
  };

  if (memoryId === "name") {
    // Engraved seal / identity crest
    svg.append(
      svgEl("path", { ...strokeAttrs, d: "M16 4 L25 9.5 L25 22.5 L16 28 L7 22.5 L7 9.5 Z" }),
      svgEl("circle", { ...strokeAttrs, cx: "16", cy: "14", r: "3.2" }),
      svgEl("path", { ...strokeAttrs, d: "M11.5 22.5 Q16 18.5 20.5 22.5" })
    );
  } else if (memoryId === "devface") {
    // Warm portrait medallion & twin star glint
    svg.append(
      svgEl("circle", { ...strokeAttrs, cx: "16", cy: "16", r: "10.5" }),
      svgEl("circle", { ...strokeAttrs, cx: "16", cy: "13", r: "3.3" }),
      svgEl("path", { ...strokeAttrs, d: "M10.5 22.8 Q16 18.2 21.5 22.8" }),
      svgEl("circle", { cx: "23.5", cy: "8.5", r: "1.3", fill: "currentColor" })
    );
  } else if (memoryId === "mum") {
    // Gentle voice resonance waves
    svg.append(
      svgEl("circle", { cx: "9.5", cy: "16", r: "2.3", fill: "currentColor" }),
      svgEl("path", { ...strokeAttrs, d: "M14.5 11.5 A6.5 6.5 0 0 1 14.5 20.5" }),
      svgEl("path", { ...strokeAttrs, d: "M18.5 8.5 A10.5 10.5 0 0 1 18.5 23.5" }),
      svgEl("path", { ...strokeAttrs, d: "M22.5 6 A14 14 0 0 1 22.5 26" })
    );
  } else if (memoryId === "rain") {
    // Luminous raindrop & water ripple
    svg.append(
      svgEl("path", { ...strokeAttrs, d: "M16 5 C16 5 9.5 13 9.5 18 A6.5 6.5 0 0 0 22.5 18 C22.5 13 16 5 16 5 Z" }),
      svgEl("path", { ...strokeAttrs, d: "M13 18.5 A3.2 3.2 0 0 0 16 21.5" }),
      svgEl("path", { ...strokeAttrs, d: "M8 26.5 Q16 28.5 24 26.5", opacity: "0.7" })
    );
  } else if (memoryId === "school") {
    // Open storybook / first day chime
    svg.append(
      svgEl("path", { ...strokeAttrs, d: "M6 9.5 Q11 8 16 11 Q21 8 26 9.5 L26 23.5 Q21 22 16 24.5 Q11 22 6 23.5 Z" }),
      svgEl("line", { ...strokeAttrs, x1: "16", y1: "11", x2: "16", y2: "24.5" }),
      svgEl("path", { ...strokeAttrs, d: "M9.5 14 L13 14.8 M19 14.8 L22.5 14", opacity: "0.75" })
    );
  } else {
    // "song" — Graceful hummed musical note & wave
    svg.append(
      svgEl("path", { ...strokeAttrs, d: "M13 22 L13 9 L23 7 L23 19.5" }),
      svgEl("ellipse", { ...strokeAttrs, cx: "10.5", cy: "22.5", rx: "2.8", ry: "2.2" }),
      svgEl("ellipse", { ...strokeAttrs, cx: "20.5", cy: "20", rx: "2.8", ry: "2.2" }),
      svgEl("path", { ...strokeAttrs, d: "M13 13 L23 11", opacity: "0.75" })
    );
  }

  return svg;
}

function buildFragmentCracksSvg() {
  const svg = svgEl("svg", {
    class: "cave-fragment-cracks",
    viewBox: "0 0 80 56",
    preserveAspectRatio: "none",
    "aria-hidden": "true"
  });

  svg.append(
    svgEl("path", {
      d: "M14 2 L28 19 L22 33 L35 54 M28 19 L46 25 L62 12 M46 25 L54 44 L68 53",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "1.15",
      "stroke-linecap": "round",
      "stroke-linejoin": "round"
    })
  );

  return svg;
}

const FRAGMENT_DUST_SEEDS = [
  { x: "22%", y: "42%", dx: "-10px", dy: "-18px", delay: "0s" },
  { x: "44%", y: "28%", dx: "6px", dy: "-22px", delay: "0.4s" },
  { x: "66%", y: "36%", dx: "12px", dy: "-16px", delay: "0.8s" },
  { x: "34%", y: "62%", dx: "-8px", dy: "-14px", delay: "1.2s" },
  { x: "58%", y: "58%", dx: "9px", dy: "-20px", delay: "1.6s" }
];

/**
 * Renders the six floating translucent golden/ivory memory fragments near the bottom
 * of the cave Hub. Always derives directly from actual state.memories without
 * mutating state or introducing any new memory-spending logic.
 */
export function createCaveMemoryInventory(
  memories,
  { previouslySpentIds = new Set(), isFirstRender = true } = {}
) {
  const section = document.createElement("section");
  section.className = "cave-memory-inventory";
  section.setAttribute("aria-label", "Memories");

  const list = document.createElement("div");
  list.className = "cave-memory-fragments";
  list.setAttribute("role", "list");

  const newlySpentNames = [];

  memories.forEach((memory, index) => {
    const fragment = document.createElement("div");
    const isSpent = Boolean(memory.spent);
    const newlySpent = isSpent && !isFirstRender && !previouslySpentIds.has(memory.id);
    if (newlySpent) {
      newlySpentNames.push(memory.text);
    }

    fragment.className = [
      "cave-memory-fragment",
      isSpent ? "is-spent" : "is-intact",
      newlySpent ? "is-newly-spent" : ""
    ].filter(Boolean).join(" ");
    fragment.setAttribute("role", "listitem");
    fragment.dataset.memoryId = memory.id;
    fragment.dataset.spent = String(isSpent);
    fragment.style.setProperty("--float-delay", `${(-index * 0.85).toFixed(2)}s`);
    fragment.setAttribute(
      "aria-label",
      isSpent ? `${memory.text} — forgotten` : `${memory.text} — intact`
    );

    const shard = document.createElement("span");
    shard.className = "cave-fragment-shard";
    shard.setAttribute("aria-hidden", "true");
    shard.append(buildMemoryFragmentGlyph(memory.id));

    if (isSpent) {
      shard.append(buildFragmentCracksSvg());
      const dustLayer = document.createElement("span");
      dustLayer.className = "cave-fragment-dissolve";
      for (const seed of FRAGMENT_DUST_SEEDS) {
        const mote = document.createElement("span");
        mote.className = "cave-fragment-dust";
        mote.style.setProperty("--dust-x", seed.x);
        mote.style.setProperty("--dust-y", seed.y);
        mote.style.setProperty("--dust-dx", seed.dx);
        mote.style.setProperty("--dust-dy", seed.dy);
        mote.style.setProperty("--dust-delay", seed.delay);
        dustLayer.append(mote);
      }
      shard.append(dustLayer);
    }

    const label = document.createElement("span");
    label.className = "cave-fragment-label";
    label.textContent = memory.text;

    fragment.append(shard, label);

    if (isSpent) {
      const srStatus = document.createElement("span");
      srStatus.className = "sr-only";
      srStatus.textContent = " — forgotten";
      fragment.append(srStatus);
    }

    list.append(fragment);
  });

  section.append(list);
  return { element: section, newlySpentNames };
}

/* ==========================================================================
   THE NOTE FROM THE PAST — Aged Parchment Resting on a Cave Stone
   ========================================================================== */

function appendSafeCorruptedNote(parent, text) {
  // Only splits already-corrupted text returned by notes.js/engine.js; never recreates corruption rules.
  const parts = String(text ?? "").split(/(█+)/g);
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

/**
 * Displays the player's actual saved latest note (already corrupted by notes.js via engine.js)
 * as an aged torn-edge parchment message resting on a small carved cave stone surface.
 */
export function createCaveStoneNote({ noteText = "", noteCount = 0 } = {}) {
  const hasSavedNote = Boolean(noteText);
  const section = document.createElement("section");
  section.className = hasSavedNote ? "cave-stone-note has-note" : "cave-stone-note is-empty";
  section.setAttribute("aria-label", "Note from the past");
  section.dataset.hasNote = String(hasSavedNote);
  section.dataset.noteCount = String(noteCount);

  const warmGlow = document.createElement("span");
  warmGlow.className = "cave-stone-glow";
  warmGlow.setAttribute("aria-hidden", "true");

  const stoneLedge = document.createElement("div");
  stoneLedge.className = "cave-stone-ledge";

  // Small pebble weight holding the upper corner of the parchment to the rock
  const pebble = document.createElement("span");
  pebble.className = "cave-stone-pebble";
  pebble.setAttribute("aria-hidden", "true");

  const parchmentWrap = document.createElement("div");
  parchmentWrap.className = "cave-parchment-wrap";

  const parchment = document.createElement("div");
  parchment.className = "cave-parchment";

  const heading = document.createElement("h2");
  heading.className = "cave-parchment-heading";
  heading.textContent = noteCount > 0 ? `Note from the past` : "Stone ledge";

  const body = document.createElement("p");
  body.className = "cave-parchment-body font-note";

  if (hasSavedNote) {
    appendSafeCorruptedNote(body, noteText);
  } else {
    body.classList.add("is-empty");
    body.textContent = "No note left yet.";
  }

  parchment.append(heading, body);
  parchmentWrap.append(parchment);
  stoneLedge.append(parchmentWrap, pebble);
  section.append(warmGlow, stoneLedge);

  return section;
}
