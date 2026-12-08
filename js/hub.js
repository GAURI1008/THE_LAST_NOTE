const SVG_NS = "http://www.w3.org/2000/svg";

const THEME_ACCENTS = {
  ship: "#38bdf8",
  hospital: "#6ee7b7",
  library: "#f5b942",
  train: "#c084fc"
};

const MOTE_SEEDS = [
  { x: "12%", y: "74%", size: "3px", dur: "10s", delay: "-2s", dx: "14px" },
  { x: "24%", y: "58%", size: "2.5px", dur: "12s", delay: "-5s", dx: "-10px" },
  { x: "37%", y: "80%", size: "3px", dur: "9s", delay: "-1s", dx: "12px" },
  { x: "50%", y: "66%", size: "3.5px", dur: "11s", delay: "-4s", dx: "-8px" },
  { x: "63%", y: "76%", size: "2.5px", dur: "10.5s", delay: "-7s", dx: "10px" },
  { x: "76%", y: "60%", size: "3px", dur: "13s", delay: "-3s", dx: "-14px" },
  { x: "88%", y: "72%", size: "2.5px", dur: "9.5s", delay: "-6s", dx: "8px" },
  { x: "44%", y: "42%", size: "2px", dur: "14s", delay: "-8s", dx: "6px" },
  { x: "58%", y: "38%", size: "2px", dur: "12.5s", delay: "-2.5s", dx: "-9px" }
];

function createSvgElement(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, String(value));
  }
  return el;
}

function createCaveBackdrop() {
  const backdrop = document.createElement("div");
  backdrop.className = "cave-backdrop";
  backdrop.setAttribute("aria-hidden", "true");

  // Far cavern vault silhouette
  const farSvg = createSvgElement("svg", {
    class: "cave-svg-layer cave-svg-far",
    viewBox: "0 0 1200 520",
    preserveAspectRatio: "none"
  });
  farSvg.append(
    createSvgElement("path", {
      d: "M0,0 L1200,0 L1200,140 Q1060,95 940,125 Q800,72 600,90 Q410,70 265,120 Q130,90 0,145 Z",
      fill: "rgba(18, 17, 29, 0.72)"
    }),
    createSvgElement("path", {
      d: "M0,440 Q210,398 420,422 Q600,388 790,420 Q995,394 1200,435 L1200,520 L0,520 Z",
      fill: "rgba(7, 7, 13, 0.85)"
    })
  );

  // Mid cavern rock ridges and side walls
  const midSvg = createSvgElement("svg", {
    class: "cave-svg-layer cave-svg-mid",
    viewBox: "0 0 1200 520",
    preserveAspectRatio: "none"
  });
  midSvg.append(
    createSvgElement("path", {
      d: "M0,0 L135,0 L118,88 L88,168 L110,275 L76,385 L122,462 L0,520 Z",
      fill: "rgba(11, 11, 19, 0.86)"
    }),
    createSvgElement("path", {
      d: "M1200,0 L1065,0 L1086,92 L1112,175 L1088,280 L1122,388 L1076,464 L1200,520 Z",
      fill: "rgba(11, 11, 19, 0.86)"
    }),
    // Subtle vaulted arch ribs behind the doors
    createSvgElement("path", {
      d: "M170,455 Q600,65 1030,455",
      fill: "none",
      stroke: "rgba(255, 255, 255, 0.04)",
      "stroke-width": "2"
    }),
    createSvgElement("path", {
      d: "M295,460 Q600,125 905,460",
      fill: "none",
      stroke: "rgba(255, 255, 255, 0.035)",
      "stroke-width": "1.5"
    })
  );

  // Foreground hanging stalactites and cave mouth frame
  const foreSvg = createSvgElement("svg", {
    class: "cave-svg-layer cave-svg-fore",
    viewBox: "0 0 1200 520",
    preserveAspectRatio: "none"
  });
  foreSvg.append(
    createSvgElement("path", {
      d: [
        "M0,0 L1200,0 L1200,62",
        "L1142,44 L1116,96 L1085,48 L1030,68 L992,112 L960,52",
        "L890,34 L852,74 L818,30 L740,42 L706,68 L674,26",
        "L600,38 L538,24 L506,72 L470,36 L390,46 L354,92 L322,42",
        "L242,58 L206,108 L172,54 L108,42 L76,88 L46,48 L0,68 Z"
      ].join(" "),
      fill: "#06060b"
    }),
    createSvgElement("path", {
      d: "M0,482 Q165,456 320,478 Q600,462 880,478 Q1035,456 1200,482 L1200,520 L0,520 Z",
      fill: "rgba(5, 5, 9, 0.92)"
    })
  );

  backdrop.append(farSvg, midSvg, foreSvg);
  return backdrop;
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

function isMotionReduced() {
  return (
    document.body?.dataset?.reducedMotion === "true"
    || (typeof window !== "undefined"
      && typeof window.matchMedia === "function"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  );
}

function attachStageParallax(stage) {
  stage.addEventListener("pointermove", event => {
    if (event.pointerType === "touch" || isMotionReduced()) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const normX = (event.clientX - rect.left) / rect.width - 0.5;
    const normY = (event.clientY - rect.top) / rect.height - 0.5;
    stage.style.setProperty("--px", `${(normX * -14).toFixed(2)}px`);
    stage.style.setProperty("--py", `${(normY * -8).toFixed(2)}px`);
  });

  stage.addEventListener("pointerleave", () => {
    stage.style.setProperty("--px", "0px");
    stage.style.setProperty("--py", "0px");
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
 * Builds the interactive Cave Hub sanctuary (four carved-stone memory archways
 * flanking the sealed/unlocked centre door, with reactive lighting and whisper preview).
 * Receives precomputed unlock status so no game rules live here.
 */
export function createHubDoors({
  settings,
  completedIds,
  finalUnlocked,
  onEnterSetting,
  onEnterFinal
}) {
  const stage = document.createElement("section");
  stage.className = finalUnlocked ? "cave-stage is-final-unlocked" : "cave-stage";
  stage.setAttribute("aria-label", "Memory doors");

  const defaultWhisper = finalUnlocked
    ? "The seal has broken. The centre archway waits for you."
    : "Hover or focus a doorway to listen beyond the stone.";

  const whisperBar = document.createElement("div");
  whisperBar.className = "cave-whisper-bar";

  const whisperText = document.createElement("p");
  whisperText.className = "cave-whisper-text";
  whisperText.textContent = defaultWhisper;
  whisperBar.append(whisperText);

  const setCavernFocus = (theme, text) => {
    if (theme) {
      stage.dataset.activeTheme = theme;
    } else {
      delete stage.dataset.activeTheme;
    }
    whisperText.textContent = text || defaultWhisper;
  };

  const resetCavernFocus = () => {
    setCavernFocus(null, defaultWhisper);
  };

  const atmosphereGlow = document.createElement("div");
  atmosphereGlow.className = "cave-atmosphere-glow";
  atmosphereGlow.setAttribute("aria-hidden", "true");

  const mist = document.createElement("div");
  mist.className = "cave-mist";
  mist.setAttribute("aria-hidden", "true");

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

  stage.append(
    createCaveBackdrop(),
    atmosphereGlow,
    mist,
    createCaveMotes(),
    gallery,
    whisperBar
  );

  attachStageParallax(stage);

  return stage;
}
