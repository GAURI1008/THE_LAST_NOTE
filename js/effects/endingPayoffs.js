import { computeSaturation, isReducedMotionEnabled } from "../ui.js";

let activeRafId = null;
let activeTimers = [];

function scheduleTimer(fn, delayMs) {
  const id = setTimeout(fn, delayMs);
  activeTimers.push(id);
  return id;
}

export function clearEndingEffects() {
  if (activeRafId !== null) {
    cancelAnimationFrame(activeRafId);
    activeRafId = null;
  }
  for (const id of activeTimers) {
    clearTimeout(id);
  }
  activeTimers = [];

  if (typeof document === "undefined") return;
  delete document.body.dataset.ending;
  document.getElementById("ending-payoff-layer")?.remove();
}

function animateSaturationPeakAndSettle(startSat, peakSat = 1.2, endSat = 1, durationMs = 4000) {
  const startTime = performance.now();
  const peakPoint = 0.6;

  const step = now => {
    const t = Math.min(1, (now - startTime) / durationMs);
    let sat;
    if (t <= peakPoint) {
      const p = t / peakPoint;
      const eased = 1 - Math.pow(1 - p, 2);
      sat = startSat + (peakSat - startSat) * eased;
    } else {
      const p = (t - peakPoint) / (1 - peakPoint);
      const eased = p * p * (3 - 2 * p);
      sat = peakSat + (endSat - peakSat) * eased;
    }
    document.body.style.setProperty("--sat", sat.toFixed(4));
    if (t < 1) {
      activeRafId = requestAnimationFrame(step);
    } else {
      activeRafId = null;
    }
  };

  activeRafId = requestAnimationFrame(step);
}

function createPayoffLayer() {
  const layer = document.createElement("div");
  layer.id = "ending-payoff-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);
  return layer;
}

function runKeepOrSecretPayoff({ startSat, app, reducedMotion }) {
  const bodyEl = app.querySelector('[data-ending-part="body"]');
  if (reducedMotion) {
    document.body.style.setProperty("--sat", "1");
    if (bodyEl) {
      bodyEl.classList.add("ending-crossfade");
    }
    return;
  }

  document.body.style.setProperty("--sat", String(startSat));
  if (bodyEl) {
    bodyEl.style.opacity = "0";
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        bodyEl.classList.add("ending-text-fadein");
        bodyEl.style.opacity = "1";
      });
    });
  }
  animateSaturationPeakAndSettle(startSat, 1.2, 1, 4000);
}

function runLetGoPayoff({ startSat, app, reducedMotion }) {
  document.body.style.setProperty("--sat", String(startSat));
  const header = app.querySelector('[data-ending-part="header"]');
  const title = app.querySelector('[data-ending-part="title"]');
  const utilityBar = app.querySelector('[data-utility-bar="true"]');
  const actions = app.querySelector('[data-ending-part="actions"]');

  if (reducedMotion) {
    [header, title, utilityBar].forEach(el => {
      if (el) {
        el.classList.add("ending-crossfade");
        el.style.opacity = "0";
      }
    });
    if (actions) {
      actions.classList.add("ending-crossfade", "ending-letgo-action");
    }
    return;
  }

  const steps = [
    { el: header, delay: 600, opacity: "0" },
    { el: title, delay: 1300, opacity: "0" },
    { el: utilityBar, delay: 2000, opacity: "0" },
    { el: actions, delay: 2700, opacity: "0.28", addClass: "ending-letgo-action" }
  ];

  for (const step of steps) {
    if (!step.el) continue;
    step.el.classList.add("ending-ui-fadeout");
    scheduleTimer(() => {
      step.el.style.opacity = step.opacity;
      if (step.addClass) {
        step.el.classList.add(step.addClass);
      }
    }, step.delay);
  }
}

function runFadePayoff({ settings, reducedMotion }) {
  const layer = createPayoffLayer();
  const backdrop = document.createElement("div");
  backdrop.className = "ending-fade-backdrop";

  const doorStrip = document.createElement("div");
  doorStrip.className = "ending-fade-doors";

  const iconEls = settings.map(setting => {
    const icon = document.createElement("span");
    icon.className = "ending-fade-door-icon";
    icon.textContent = setting.door.icon;
    doorStrip.append(icon);
    return icon;
  });

  layer.append(backdrop, doorStrip);

  if (reducedMotion) {
    document.body.style.setProperty("--sat", "0.15");
    backdrop.style.opacity = "0.55";
    iconEls.forEach(icon => icon.classList.add("is-dimmed"));
    return;
  }

  document.body.style.setProperty("--sat", "0.15");
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      backdrop.style.opacity = "0.55";
    });
  });

  iconEls.forEach((icon, index) => {
    scheduleTimer(() => {
      icon.classList.add("is-dimmed");
    }, 550 + index * 650);
  });
}

export function applyEndingPayoff({ ending, memories, settings, app }) {
  clearEndingEffects();
  if (typeof document === "undefined" || !ending) return;

  document.body.dataset.ending = ending;
  const startSat = computeSaturation(memories);
  const reducedMotion = isReducedMotionEnabled();

  if (ending === "keep" || ending === "secret" || ending === "awakening") {
    runKeepOrSecretPayoff({ startSat, app, reducedMotion });
  } else if (ending === "letgo") {
    runLetGoPayoff({ startSat, app, reducedMotion });
  } else if (ending === "fade") {
    runFadePayoff({ settings, reducedMotion });
  }
}
