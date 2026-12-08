import { HOLD_SPEND_MS } from "../config.js";

const buttonHandlers = new WeakMap();
let activeHold = null;

function resetButtonHoldVisuals(button) {
  if (!button) return;
  button.classList.remove("is-holding");
  button.style.setProperty("--hold-progress", "0");
}

/**
 * Cancels any in-progress hold without triggering the spend action.
 */
export function cancelActiveHold() {
  if (!activeHold) return;
  const current = activeHold;
  activeHold = null;
  if (current.frameId !== null) {
    cancelAnimationFrame(current.frameId);
  }
  resetButtonHoldVisuals(current.button);
}

function beginHold(button, source, { durationMs = HOLD_SPEND_MS, onConfirm }) {
  if (!button || button.disabled || !button.isConnected) return;

  // Ignore duplicate starts from the exact same input source.
  if (activeHold && activeHold.button === button && activeHold.source === source) {
    return;
  }

  cancelActiveHold();

  const startTime = performance.now();
  button.classList.add("is-holding");
  button.style.setProperty("--hold-progress", "0");

  const holdState = {
    button,
    source,
    frameId: null
  };
  activeHold = holdState;

  function step(now) {
    if (activeHold !== holdState || !button.isConnected || button.disabled) {
      if (activeHold === holdState) {
        cancelActiveHold();
      }
      return;
    }

    const progress = Math.min(1, (now - startTime) / durationMs);
    button.style.setProperty("--hold-progress", progress.toFixed(4));

    if (progress >= 1) {
      activeHold = null;
      resetButtonHoldVisuals(button);
      onConfirm();
      return;
    }

    holdState.frameId = requestAnimationFrame(step);
  }

  holdState.frameId = requestAnimationFrame(step);
}

/**
 * Attaches press-and-hold (pointer + Space/Enter on focus) to a SPEND choice button.
 * Releasing early cancels with no cost.
 */
export function attachHoldToSpend(button, { durationMs = HOLD_SPEND_MS, onConfirm }) {
  const config = { durationMs, onConfirm };
  buttonHandlers.set(button, config);

  button.addEventListener("pointerdown", event => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    button.focus({ preventScroll: true });
    beginHold(button, `pointer:${event.pointerId}`, config);
  });

  const endPointerHold = event => {
    if (activeHold && activeHold.source === `pointer:${event.pointerId}`) {
      cancelActiveHold();
    }
  };

  button.addEventListener("pointerup", endPointerHold);
  button.addEventListener("pointercancel", endPointerHold);
  button.addEventListener("pointerleave", endPointerHold);

  button.addEventListener("keydown", event => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (event.repeat) return;
    beginHold(button, `key:${event.key}`, config);
  });

  button.addEventListener("keyup", event => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (activeHold && activeHold.source === `key:${event.key}`) {
      cancelActiveHold();
    }
  });

  button.addEventListener("contextmenu", event => {
    event.preventDefault();
  });

  button.addEventListener("blur", () => {
    if (activeHold && activeHold.button === button) {
      cancelActiveHold();
    }
  });
}

/**
 * Starts a hold triggered by a global number key (1-4) on a SPEND button.
 */
export function startKeyboardHold(button, key) {
  const config = buttonHandlers.get(button);
  if (!config) return false;
  beginHold(button, `shortcut:${key}`, config);
  return true;
}

/**
 * Cancels an active global number key (1-4) hold if released before completion.
 */
export function cancelKeyboardHold(key) {
  if (activeHold && activeHold.source === `shortcut:${key}`) {
    cancelActiveHold();
  }
}
