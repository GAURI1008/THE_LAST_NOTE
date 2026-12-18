import { isReducedMotionEnabled } from "../ui.js";

const LAYER_ID = "seal-animation-layer";
const FULL_DURATION_MS = 1350;
const REDUCED_DURATION_MS = 650;

let cleanupTimerId = null;

function clearActiveSealLayer() {
  if (cleanupTimerId !== null) {
    clearTimeout(cleanupTimerId);
    cleanupTimerId = null;
  }
  if (typeof document !== "undefined") {
    document.getElementById(LAYER_ID)?.remove();
  }
}

export function clearSealAnimation() {
  clearActiveSealLayer();
}

/**
 * Captures the note paper's position and theme variables before submitNote/render
 * replaces the Note DOM.
 */
export function captureNoteSnapshot(container, text = "") {
  if (typeof document === "undefined") return null;

  const textarea = container?.querySelector('[data-note-paper="true"]');
  const rect = textarea?.getBoundingClientRect() ?? null;
  const styles = typeof window.getComputedStyle === "function"
    ? window.getComputedStyle(document.body)
    : null;

  return {
    text: String(text ?? ""),
    rect: rect
      ? {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height
        }
      : null,
    bg: styles?.getPropertyValue("--bg").trim() || "",
    textColor: styles?.getPropertyValue("--text").trim() || "",
    accent: styles?.getPropertyValue("--accent").trim() || ""
  };
}

function createPaperThird(className, text, isBlank) {
  const third = document.createElement("div");
  third.className = `seal-paper-third ${className}`;

  const copy = document.createElement("p");
  copy.className = isBlank ? "seal-paper-text is-blank" : "seal-paper-text";
  copy.textContent = isBlank ? "(blank note)" : text;
  third.append(copy);

  return third;
}

/**
 * Plays the note-sealing overlay on document.body (outside <main>) while the
 * Hub or Ending renders underneath. Safe to interrupt by page refresh.
 */
export function playSealAnimation(snapshot = {}) {
  if (typeof document === "undefined") return;
  clearActiveSealLayer();

  const layer = document.createElement("div");
  layer.id = LAYER_ID;
  layer.setAttribute("aria-hidden", "true");

  if (snapshot.bg) layer.style.setProperty("--seal-bg", snapshot.bg);
  if (snapshot.textColor) layer.style.setProperty("--seal-text", snapshot.textColor);
  if (snapshot.accent) layer.style.setProperty("--seal-accent", snapshot.accent);

  const reducedMotion = isReducedMotionEnabled();
  if (reducedMotion) {
    layer.classList.add("is-reduced-motion");
    const badge = document.createElement("div");
    badge.className = "seal-reduced-badge";
    badge.textContent = "Sealed";
    layer.append(badge);
    document.body.append(layer);

    cleanupTimerId = setTimeout(() => {
      cleanupTimerId = null;
      layer.remove();
    }, REDUCED_DURATION_MS);
    return;
  }

  const stage = document.createElement("div");
  stage.className = "seal-stage";

  if (snapshot.rect) {
    const startDx = snapshot.rect.left + snapshot.rect.width / 2 - window.innerWidth / 2;
    const startDy = snapshot.rect.top + snapshot.rect.height / 2 - window.innerHeight / 2;
    stage.style.setProperty("--seal-start-x", `${Math.round(startDx)}px`);
    stage.style.setProperty("--seal-start-y", `${Math.round(startDy)}px`);
  }

  const envelope = document.createElement("div");
  envelope.className = "seal-envelope";

  const envelopeBack = document.createElement("div");
  envelopeBack.className = "seal-envelope-back";

  const rawText = String(snapshot.text ?? "").trim();
  const isBlank = rawText.length === 0;

  const paper = document.createElement("div");
  paper.className = "seal-paper";
  paper.append(
    createPaperThird("seal-paper-third--top", rawText, isBlank),
    createPaperThird("seal-paper-third--mid", rawText, isBlank),
    createPaperThird("seal-paper-third--bot", rawText, isBlank)
  );

  const envelopePocket = document.createElement("div");
  envelopePocket.className = "seal-envelope-pocket";

  const envelopeFlap = document.createElement("div");
  envelopeFlap.className = "seal-envelope-flap";

  const waxSeal = document.createElement("div");
  waxSeal.className = "seal-wax";

  const waxInner = document.createElement("span");
  waxInner.className = "seal-wax-emblem";
  waxInner.textContent = "✦";
  waxSeal.append(waxInner);

  envelope.append(envelopeBack, paper, envelopePocket, envelopeFlap, waxSeal);
  stage.append(envelope);
  layer.append(stage);
  document.body.append(layer);

  cleanupTimerId = setTimeout(() => {
    cleanupTimerId = null;
    layer.remove();
  }, FULL_DURATION_MS);
}
