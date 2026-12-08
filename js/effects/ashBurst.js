import { isReducedMotionEnabled } from "../ui.js";

const CANVAS_ID = "ash-burst-canvas";
const PARTICLE_COUNT = 54;
const PADDING_X = 72;
const PADDING_TOP = 110;
const PADDING_BOTTOM = 44;

let activeFrameId = null;

export function clearAshBurst() {
  if (activeFrameId !== null) {
    cancelAnimationFrame(activeFrameId);
    activeFrameId = null;
  }
  if (typeof document !== "undefined") {
    document.getElementById(CANVAS_ID)?.remove();
  }
}

/**
 * Captures the card's viewport rect and current theme colors before chooseOption
 * and render() replace the DOM.
 */
export function captureCardSnapshot(container, cardId) {
  if (typeof document === "undefined" || !cardId) return null;

  const card = container?.querySelector(`.memory-card[data-memory-id="${cardId}"]`);
  const rect = card?.getBoundingClientRect() ?? null;
  const styles = typeof window.getComputedStyle === "function"
    ? window.getComputedStyle(document.body)
    : null;

  return {
    cardId,
    rect: rect
      ? {
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height
        }
      : null,
    accent: styles?.getPropertyValue("--accent").trim() || "#f5b942",
    textColor: styles?.getPropertyValue("--text").trim() || "#e8e6f0"
  };
}

function resolveCardRect(snapshot, container, cardId) {
  const postCard = container?.querySelector(`.memory-card[data-memory-id="${cardId}"]`);
  if (postCard) {
    const r = postCard.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) {
      return { left: r.left, top: r.top, width: r.width, height: r.height };
    }
  }
  return snapshot?.rect ?? null;
}

function createAshParticles(cardRect, canvasLeft, canvasTop, accentColor) {
  const palette = ["#f2eee6", "#cfc9be", "#948e85", "#5a5650", "#3a3734"];
  const particles = [];

  for (let i = 0; i < PARTICLE_COUNT; i += 1) {
    const isEmber = i < 10;
    const localX = cardRect.left - canvasLeft + Math.random() * cardRect.width;
    const localY = cardRect.top - canvasTop + Math.random() * cardRect.height;

    particles.push({
      x: localX,
      y: localY,
      vx: (Math.random() - 0.5) * 34,
      vy: -(24 + Math.random() * 58),
      swayAmp: 6 + Math.random() * 14,
      swayFreq: 2 + Math.random() * 3.5,
      swayPhase: Math.random() * Math.PI * 2,
      size: isEmber ? 2.2 + Math.random() * 2.4 : 2.5 + Math.random() * 4.5,
      aspect: 0.45 + Math.random() * 0.55,
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 4.2,
      delay: Math.random() * 160,
      life: 720 + Math.random() * 480,
      color: isEmber ? accentColor : palette[Math.floor(Math.random() * palette.length)],
      isEmber
    });
  }

  return particles;
}

/**
 * Plays an ash-particle burst over the spent memory card on a fixed canvas
 * attached directly to document.body (outside <main> so filter doesn't break fixed).
 */
export function playAshBurst(snapshot, container, cardId) {
  if (typeof document === "undefined" || isReducedMotionEnabled()) return;

  const rect = resolveCardRect(snapshot, container, cardId);
  if (!rect || rect.width <= 0 || rect.height <= 0) return;

  clearAshBurst();

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const left = Math.max(0, Math.floor(rect.left - PADDING_X));
  const top = Math.max(0, Math.floor(rect.top - PADDING_TOP));
  const right = Math.min(vw, Math.ceil(rect.left + rect.width + PADDING_X));
  const bottom = Math.min(vh, Math.ceil(rect.top + rect.height + PADDING_BOTTOM));
  const width = Math.max(1, right - left);
  const height = Math.max(1, bottom - top);

  const canvas = document.createElement("canvas");
  canvas.id = CANVAS_ID;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.left = `${left}px`;
  canvas.style.top = `${top}px`;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);

  // Attach directly to document.body outside <main> so <main>'s filter does not break position:fixed.
  document.body.append(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    return;
  }
  ctx.scale(dpr, dpr);

  const accentColor = snapshot?.accent || "#f5b942";
  const particles = createAshParticles(rect, left, top, accentColor);
  const startTime = performance.now();

  function tick(now) {
    const elapsed = now - startTime;
    ctx.clearRect(0, 0, width, height);

    let alive = false;
    for (const p of particles) {
      const localTime = elapsed - p.delay;
      if (localTime < 0) {
        alive = true;
        continue;
      }
      const progress = localTime / p.life;
      if (progress >= 1) continue;

      alive = true;
      const t = localTime / 1000;
      const sway = Math.sin(t * p.swayFreq + p.swayPhase) * p.swayAmp * progress;
      const x = p.x + p.vx * t + sway;
      const y = p.y + p.vy * t - 12 * t * t;
      const alpha = progress < 0.15
        ? progress / 0.15
        : Math.max(0, 1 - (progress - 0.15) / 0.85);

      ctx.save();
      ctx.globalAlpha = alpha * (p.isEmber ? 0.95 : 0.82);
      ctx.translate(x, y);
      ctx.rotate(p.angle + p.spin * t);
      ctx.fillStyle = p.isEmber && progress > 0.45 ? "#948e85" : p.color;

      const w = p.size * (1 - progress * 0.35);
      const h = w * p.aspect;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.restore();
    }

    if (alive && canvas.isConnected) {
      activeFrameId = requestAnimationFrame(tick);
    } else {
      activeFrameId = null;
      canvas.remove();
    }
  }

  activeFrameId = requestAnimationFrame(tick);
}
