const SVG_NS = "http://www.w3.org/2000/svg";

const THEME_ACCENTS = {
  ship: "#38bdf8",
  hospital: "#6ee7b7",
  library: "#f5b942",
  train: "#c084fc"
};

const MOTE_SEEDS = [
  { x: "9%", y: "76%", size: "2.5px", dur: "11s", delay: "-2s", dx: "16px" },
  { x: "18%", y: "52%", size: "2px", dur: "13s", delay: "-5s", dx: "-12px" },
  { x: "27%", y: "68%", size: "3px", dur: "10s", delay: "-1s", dx: "14px" },
  { x: "38%", y: "82%", size: "2.5px", dur: "12s", delay: "-4s", dx: "-10px" },
  { x: "48%", y: "60%", size: "3px", dur: "11.5s", delay: "-7s", dx: "12px" },
  { x: "57%", y: "74%", size: "2.5px", dur: "10.5s", delay: "-3s", dx: "-14px" },
  { x: "68%", y: "55%", size: "2px", dur: "14s", delay: "-6s", dx: "10px" },
  { x: "78%", y: "78%", size: "3px", dur: "9.5s", delay: "-8s", dx: "-12px" },
  { x: "89%", y: "64%", size: "2.5px", dur: "12.5s", delay: "-2.5s", dx: "8px" },
  { x: "42%", y: "34%", size: "2px", dur: "15s", delay: "-9s", dx: "7px" },
  { x: "61%", y: "32%", size: "2px", dur: "13.5s", delay: "-4.5s", dx: "-9px" }
];

function isMotionReduced() {
  return (
    document.body?.dataset?.reducedMotion === "true"
    || (typeof window !== "undefined"
      && typeof window.matchMedia === "function"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  );
}

function createCaveMotes() {
  const container = document.createElement("div");
  container.className = "cave-motes";
  container.setAttribute("aria-hidden", "true");

  for (const seed of MOTE_SEEDS) {
    const mote = document.createElement("span");
    mote.className = "cave-mote";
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

function createForegroundParallaxLayer() {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "cave-world-fore");
  svg.setAttribute("viewBox", "0 0 1600 900");
  svg.setAttribute("preserveAspectRatio", "none");

  const defs = document.createElementNS(SVG_NS, "defs");
  const grad = document.createElementNS(SVG_NS, "linearGradient");
  grad.setAttribute("id", "cave-fore-rock");
  grad.setAttribute("x1", "0%");
  grad.setAttribute("y1", "0%");
  grad.setAttribute("x2", "0%");
  grad.setAttribute("y2", "100%");

  const stop1 = document.createElementNS(SVG_NS, "stop");
  stop1.setAttribute("offset", "0%");
  stop1.setAttribute("stop-color", "#030307");
  stop1.setAttribute("stop-opacity", "0.94");

  const stop2 = document.createElementNS(SVG_NS, "stop");
  stop2.setAttribute("offset", "100%");
  stop2.setAttribute("stop-color", "#05060c");
  stop2.setAttribute("stop-opacity", "0.78");

  grad.append(stop1, stop2);
  defs.append(grad);

  const upperLeftRock = document.createElementNS(SVG_NS, "path");
  upperLeftRock.setAttribute(
    "d",
    "M0,0 L460,0 Q340,28 245,62 Q170,90 120,168 Q75,245 62,380 Q44,540 78,720 L110,900 L0,900 Z"
  );
  upperLeftRock.setAttribute("fill", "url(#cave-fore-rock)");

  const upperRightRock = document.createElementNS(SVG_NS, "path");
  upperRightRock.setAttribute(
    "d",
    "M1600,0 L1140,0 Q1260,28 1355,62 Q1430,90 1480,168 Q1525,245 1538,380 Q1556,540 1522,720 L1490,900 L1600,900 Z"
  );
  upperRightRock.setAttribute("fill", "url(#cave-fore-rock)");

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

  const fogBack = document.createElement("div");
  fogBack.className = "cave-world-fog cave-world-fog--back";

  const fogFront = document.createElement("div");
  fogFront.className = "cave-world-fog cave-world-fog--front";

  world.append(bg, glow, fogBack, createForegroundParallaxLayer(), fogFront, createCaveMotes());
  return world;
}

/**
 * Attaches gentle first-person camera parallax directly to the Hub <main> element
 * so listeners are automatically garbage-collected when leaving the Hub.
 */
export function attachCaveParallax(hubMain) {
  hubMain.addEventListener("pointermove", event => {
    if (event.pointerType === "touch" || isMotionReduced()) return;
    const rect = hubMain.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const normX = (event.clientX - rect.left) / rect.width - 0.5;
    const normY = (event.clientY - rect.top) / rect.height - 0.5;
    hubMain.style.setProperty("--px", `${(normX * -18).toFixed(2)}px`);
    hubMain.style.setProperty("--py", `${(normY * -10).toFixed(2)}px`);
  });

  hubMain.addEventListener("pointerleave", () => {
    hubMain.style.setProperty("--px", "0px");
    hubMain.style.setProperty("--py", "0px");
  });
}

function createMemoryArchway({ setting, slotIndex, isCompleted, onEnterSetting, onInspect, onLeave }) {
  const door = document.createElement("button");
  door.type = "button";
  door.dataset.settingId = setting.id;
  door.dataset.doorTheme = setting.theme;
  door.dataset.doorSlot = String(slotIndex);
  door.dataset.completed = String(isCompleted);
  door.disabled = isCompleted;
  door.className = isCompleted
    ? "hub-door cave-door is-completed"
    : "hub-door cave-door";

  const frame = document.createElement("span");
  frame.className = "cave-door-frame";
  frame.setAttribute("aria-hidden", "true");

  const portal = document.createElement("span");
  portal.className = "cave-door-portal";
  frame.append(portal);

  const content = document.createElement("span");
  content.className = "cave-door-content";

  const emblem = document.createElement("span");
  emblem.className = "cave-door-emblem";
  emblem.textContent = setting.door.icon;
  emblem.setAttribute("aria-hidden", "true");

  const label = document.createElement("span");
  label.className = "cave-door-label";
  label.textContent = setting.door.label;

  const status = document.createElement("span");
  status.className = "cave-door-status";
  status.textContent = isCompleted ? "Restored" : "Enter";

  content.append(emblem, label, status);
  door.append(frame, content);

  if (!isCompleted) {
    door.addEventListener("click", () => onEnterSetting(setting.id));
    door.addEventListener("mouseenter", () => onInspect(setting.theme, setting.intro));
    door.addEventListener("focus", () => onInspect(setting.theme, setting.intro));
    door.addEventListener("mouseleave", onLeave);
    door.addEventListener("blur", onLeave);
  }

  return door;
}

function createFinalSanctumDoor({ settings, completedIds, finalUnlocked, onEnterFinal, onInspect, onLeave }) {
  const finalDoor = document.createElement("button");
  finalDoor.type = "button";
  finalDoor.dataset.finalDoor = "true";
  finalDoor.dataset.unlocked = String(finalUnlocked);
  finalDoor.disabled = !finalUnlocked;
  finalDoor.className = finalUnlocked
    ? "hub-door hub-final-door cave-door cave-final-door is-unlocked"
    : "hub-door hub-final-door cave-door cave-final-door is-sealed";

  const frame = document.createElement("span");
  frame.className = "cave-door-frame";
  frame.setAttribute("aria-hidden", "true");

  const portal = document.createElement("span");
  portal.className = "cave-door-portal";
  frame.append(portal);

  const content = document.createElement("span");
  content.className = "cave-door-content";

  const emblem = document.createElement("span");
  emblem.className = "cave-door-emblem";
  emblem.textContent = finalUnlocked ? "🚪" : "🔒";
  emblem.setAttribute("aria-hidden", "true");

  const label = document.createElement("span");
  label.className = "cave-door-label";
  label.textContent = finalUnlocked ? "The Final Door" : "Sealed Centre Door";

  const runeSockets = document.createElement("span");
  runeSockets.className = "cave-rune-sockets";
  runeSockets.setAttribute("aria-hidden", "true");

  for (const setting of settings) {
    const lit = completedIds.includes(setting.id);
    const socket = document.createElement("span");
    socket.className = lit ? "cave-rune-socket is-lit" : "cave-rune-socket";
    socket.style.setProperty("--rune-color", THEME_ACCENTS[setting.theme] ?? "var(--accent)");
    runeSockets.append(socket);
  }

  const status = document.createElement("span");
  status.className = "cave-door-status";
  status.textContent = finalUnlocked
    ? "Open"
    : `${completedIds.length} / ${settings.length} fragments`;

  content.append(emblem, label, runeSockets, status);
  finalDoor.append(frame, content);

  if (finalUnlocked) {
    const finalWhisper = "Four fragments glow in the stone. Step through to face what remains.";
    finalDoor.addEventListener("click", onEnterFinal);
    finalDoor.addEventListener("mouseenter", () => onInspect("final", finalWhisper));
    finalDoor.addEventListener("focus", () => onInspect("final", finalWhisper));
    finalDoor.addEventListener("mouseleave", onLeave);
    finalDoor.addEventListener("blur", onLeave);
  }

  return finalDoor;
}

/**
 * Builds the ancient carved-stone doorways standing directly inside the Forgotten Cave,
 * plus the subtle floating whisper caption over the wet cave floor.
 * Receives precomputed unlock status so no game rules live here.
 */
export function createHubDoors({
  settings,
  completedIds,
  finalUnlocked,
  onEnterSetting,
  onEnterFinal,
  onThemeChange
}) {
  const stage = document.createElement("section");
  stage.className = "cave-stage";
  stage.setAttribute("aria-label", "Memory doors");

  const defaultWhisper = finalUnlocked
    ? "The seal has broken. The centre archway waits for you."
    : "Step closer to a doorway to listen beyond the stone.";

  const whisperBar = document.createElement("div");
  whisperBar.className = "cave-whisper-bar";

  const whisperText = document.createElement("p");
  whisperText.className = "cave-whisper-text";
  whisperText.textContent = defaultWhisper;
  whisperBar.append(whisperText);

  const setCavernFocus = (theme, text) => {
    onThemeChange?.(theme);
    whisperText.textContent = text || defaultWhisper;
  };

  const resetCavernFocus = () => {
    setCavernFocus(null, defaultWhisper);
  };

  const gallery = document.createElement("div");
  gallery.className = "cave-arch-gallery";

  const midpoint = Math.ceil(settings.length / 2);
  const leftSettings = settings.slice(0, midpoint);
  const rightSettings = settings.slice(midpoint);

  leftSettings.forEach((setting, index) => {
    gallery.append(
      createMemoryArchway({
        setting,
        slotIndex: index,
        isCompleted: completedIds.includes(setting.id),
        onEnterSetting,
        onInspect: setCavernFocus,
        onLeave: resetCavernFocus
      })
    );
  });

  gallery.append(
    createFinalSanctumDoor({
      settings,
      completedIds,
      finalUnlocked,
      onEnterFinal,
      onInspect: setCavernFocus,
      onLeave: resetCavernFocus
    })
  );

  rightSettings.forEach((setting, index) => {
    gallery.append(
      createMemoryArchway({
        setting,
        slotIndex: midpoint + index,
        isCompleted: completedIds.includes(setting.id),
        onEnterSetting,
        onInspect: setCavernFocus,
        onLeave: resetCavernFocus
      })
    );
  });

  stage.append(gallery, whisperBar);
  return stage;
}
