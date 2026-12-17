import { MAX_LOOPS } from "../config.js";
import { isReducedMotionEnabled } from "../ui.js";

const LAYER_ID = "candle-loop-layer";
const SNUFF_DURATION_MS = 900;

let lastKnownLoop = null;
let snuffTimerId = null;

function clearSnuffTimer() {
  if (snuffTimerId !== null) {
    clearTimeout(snuffTimerId);
    snuffTimerId = null;
  }
}

function createCandleElement(index) {
  const candle = document.createElement("span");
  candle.className = "candle is-unlit";
  candle.dataset.candleIndex = String(index);

  const smoke = document.createElement("span");
  smoke.className = "candle-smoke";

  const flame = document.createElement("span");
  flame.className = "candle-flame";

  const wick = document.createElement("span");
  wick.className = "candle-wick";

  const wax = document.createElement("span");
  wax.className = "candle-wax";

  candle.append(smoke, flame, wick, wax);
  return candle;
}

function ensureCandleLayer(maxLoops) {
  let layer = document.getElementById(LAYER_ID);
  if (layer && layer.querySelectorAll(".candle").length === maxLoops) {
    return layer;
  }

  layer?.remove();
  layer = document.createElement("div");
  layer.id = LAYER_ID;
  layer.setAttribute("aria-hidden", "true");

  const row = document.createElement("div");
  row.className = "candle-row";

  for (let i = 1; i <= maxLoops; i += 1) {
    row.append(createCandleElement(i));
  }

  layer.append(row);
  // Attach directly to document.body outside <main> so <main>'s filter does not break position:fixed.
  document.body.append(layer);
  return layer;
}

function applyCandleState(candle, stateClass) {
  candle.classList.remove("is-snuffed", "is-snuffing", "is-current", "is-unlit");
  candle.classList.add(stateClass);
}

export function renderCandleCounter({ loop, maxLoops = MAX_LOOPS }) {
  if (typeof document === "undefined") return;

  const clampedLoop = Math.max(1, Math.min(loop, maxLoops + 1));
  const reducedMotion = isReducedMotionEnabled();
  const layer = ensureCandleLayer(maxLoops);
  document.body.classList.add("has-candle-bar");

  const didIncrease = lastKnownLoop !== null && clampedLoop > lastKnownLoop;
  const candles = layer.querySelectorAll(".candle");

  if (didIncrease && !reducedMotion) {
    clearSnuffTimer();
  }

  const snuffingCandles = [];
  candles.forEach(candle => {
    const index = Number.parseInt(candle.dataset.candleIndex ?? "0", 10);
    if (index < clampedLoop) {
      if (didIncrease && !reducedMotion && index >= lastKnownLoop) {
        applyCandleState(candle, "is-snuffing");
        snuffingCandles.push(candle);
      } else {
        applyCandleState(candle, "is-snuffed");
      }
    } else if (index === clampedLoop) {
      applyCandleState(candle, "is-current");
    } else {
      applyCandleState(candle, "is-unlit");
    }
  });

  if (snuffingCandles.length > 0) {
    snuffTimerId = setTimeout(() => {
      snuffTimerId = null;
      for (const candle of snuffingCandles) {
        if (candle.isConnected && candle.classList.contains("is-snuffing")) {
          applyCandleState(candle, "is-snuffed");
        }
      }
    }, SNUFF_DURATION_MS);
  }

  lastKnownLoop = clampedLoop;
}

export function clearCandleCounter() {
  clearSnuffTimer();
  if (typeof document === "undefined") return;
  document.body.classList.remove("has-candle-bar");
  document.getElementById(LAYER_ID)?.remove();
}

export function resetCandleCounter() {
  lastKnownLoop = null;
  clearCandleCounter();
}
