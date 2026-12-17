import { isReducedMotionEnabled } from "../ui.js";

const LAYER_ID = "candlelight-layer";
const FLICKER_INTERVAL_MS = 190; // ~5.2 changes per second
const LERP_SPEED = 12;
const FLICKER_MIN = 0.95;
const FLICKER_MAX = 1.05;

let layerEl = null;
let rafId = null;
let listenersAttached = false;
let lastFrameTime = 0;
let lastFlickerTime = 0;

let currentX = 0;
let currentY = 0;
let targetX = 0;
let targetY = 0;
let currentFlicker = 1;
let targetFlicker = 1;
let hasPointerPosition = false;

function getViewportCenter() {
  return {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2
  };
}

function isFinePointer() {
  return typeof window.matchMedia === "function"
    && window.matchMedia("(pointer: fine)").matches;
}

function nextFlickerTarget() {
  return FLICKER_MIN + Math.random() * (FLICKER_MAX - FLICKER_MIN);
}

function applyLayerVars() {
  if (!layerEl) return;
  layerEl.style.setProperty("--mx", `${currentX.toFixed(1)}px`);
  layerEl.style.setProperty("--my", `${currentY.toFixed(1)}px`);
  layerEl.style.setProperty("--candle-flicker", currentFlicker.toFixed(4));
}

function handlePointerMove(event) {
  if (event.pointerType === "touch") return;
  if (!isFinePointer() && event.pointerType !== "mouse") return;
  hasPointerPosition = true;
  targetX = event.clientX;
  targetY = event.clientY;
}

function handleTouchPoint(event) {
  const touch = event.touches?.[0];
  if (!touch) return;
  hasPointerPosition = true;
  targetX = touch.clientX;
  targetY = touch.clientY;
}

function handleTouchEnd() {
  hasPointerPosition = false;
  const center = getViewportCenter();
  targetX = center.x;
  targetY = center.y;
}

function handleResize() {
  if (hasPointerPosition) return;
  const center = getViewportCenter();
  targetX = center.x;
  targetY = center.y;
  if (isReducedMotionEnabled()) {
    currentX = center.x;
    currentY = center.y;
    applyLayerVars();
  }
}

function handleVisibilityChange() {
  if (document.hidden) {
    stopAnimation();
  } else if (layerEl && !isReducedMotionEnabled() && rafId === null) {
    lastFrameTime = 0;
    rafId = requestAnimationFrame(stepFrame);
  }
}

function attachListeners() {
  if (listenersAttached) return;
  window.addEventListener("pointermove", handlePointerMove, { passive: true });
  window.addEventListener("touchstart", handleTouchPoint, { passive: true });
  window.addEventListener("touchmove", handleTouchPoint, { passive: true });
  window.addEventListener("touchend", handleTouchEnd, { passive: true });
  window.addEventListener("touchcancel", handleTouchEnd, { passive: true });
  window.addEventListener("resize", handleResize, { passive: true });
  document.addEventListener("visibilitychange", handleVisibilityChange);
  listenersAttached = true;
}

function detachListeners() {
  if (!listenersAttached) return;
  window.removeEventListener("pointermove", handlePointerMove);
  window.removeEventListener("touchstart", handleTouchPoint);
  window.removeEventListener("touchmove", handleTouchPoint);
  window.removeEventListener("touchend", handleTouchEnd);
  window.removeEventListener("touchcancel", handleTouchEnd);
  window.removeEventListener("resize", handleResize);
  document.removeEventListener("visibilitychange", handleVisibilityChange);
  listenersAttached = false;
}

function stepFrame(now) {
  if (!layerEl || isReducedMotionEnabled()) {
    rafId = null;
    return;
  }

  const dt = lastFrameTime ? Math.min(0.1, (now - lastFrameTime) / 1000) : 0.016;
  lastFrameTime = now;

  const alpha = 1 - Math.exp(-LERP_SPEED * dt);
  currentX += (targetX - currentX) * alpha;
  currentY += (targetY - currentY) * alpha;

  if (now - lastFlickerTime >= FLICKER_INTERVAL_MS) {
    lastFlickerTime = now;
    targetFlicker = nextFlickerTarget();
  }
  currentFlicker += (targetFlicker - currentFlicker) * Math.min(1, alpha * 0.9);

  applyLayerVars();
  rafId = requestAnimationFrame(stepFrame);
}

function ensureLayer() {
  let layer = document.getElementById(LAYER_ID);
  if (!layer) {
    layer = document.createElement("div");
    layer.id = LAYER_ID;
    layer.setAttribute("aria-hidden", "true");
    // Attach directly to document.body outside <main> so <main>'s filter does not break position:fixed.
    document.body.append(layer);

    const center = getViewportCenter();
    currentX = center.x;
    currentY = center.y;
    targetX = center.x;
    targetY = center.y;
    currentFlicker = 1;
    targetFlicker = 1;
    hasPointerPosition = false;
  }
  layerEl = layer;
  return layer;
}

function stopAnimation() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  lastFrameTime = 0;
}

export function renderCandlelight() {
  if (typeof document === "undefined") return;

  const layer = ensureLayer();
  document.body.classList.add("has-candlelight");

  if (isReducedMotionEnabled()) {
    stopAnimation();
    detachListeners();
    layer.classList.add("is-reduced-motion");
    const center = getViewportCenter();
    currentX = center.x;
    currentY = center.y;
    currentFlicker = 1;
    applyLayerVars();
    return;
  }

  layer.classList.remove("is-reduced-motion");
  attachListeners();
  applyLayerVars();

  if (rafId === null) {
    lastFrameTime = 0;
    lastFlickerTime = 0;
    rafId = requestAnimationFrame(stepFrame);
  }
}

export function clearCandlelight() {
  stopAnimation();
  detachListeners();
  layerEl = null;
  hasPointerPosition = false;
  if (typeof document === "undefined") return;
  document.body.classList.remove("has-candlelight");
  document.getElementById(LAYER_ID)?.remove();
}
