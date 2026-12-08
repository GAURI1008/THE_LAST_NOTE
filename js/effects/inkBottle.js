import { isReducedMotionEnabled } from "../ui.js";

const SVG_NS = "http://www.w3.org/2000/svg";
let nextClipId = 0;

/**
 * Computes the remaining ink fraction in [0, 1] from typed character count.
 */
export function computeInkLevel(length, maxChars) {
  if (!maxChars || maxChars <= 0) return 0;
  return Math.max(0, Math.min(1, 1 - length / maxChars));
}

function createSvgElement(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    node.setAttribute(key, String(value));
  }
  return node;
}

/**
 * Builds a decorative SVG ink bottle whose fill level tracks 1 - length / maxChars
 * via CSS transform: scaleY(var(--ink-level)).
 */
export function createInkBottle() {
  const wrapper = document.createElement("div");
  wrapper.className = "ink-bottle";
  wrapper.setAttribute("aria-hidden", "true");
  wrapper.style.setProperty("--ink-level", "1");

  const clipId = `ink-bottle-cavity-${++nextClipId}`;

  const svg = createSvgElement("svg", {
    viewBox: "0 0 36 44",
    width: "32",
    height: "40",
    class: "ink-bottle-svg"
  });

  const defs = createSvgElement("defs");
  const clipPath = createSvgElement("clipPath", {
    id: clipId,
    clipPathUnits: "userSpaceOnUse"
  });
  const cavityPath = createSvgElement("path", {
    d: "M 8 19.5 C 8 17.2 10.8 15.2 14 14.2 L 14 12 L 22 12 L 22 14.2 C 25.2 15.2 28 17.2 28 19.5 L 28 38.5 C 28 39.6 27.1 40.5 26 40.5 L 10 40.5 C 8.9 40.5 8 39.6 8 38.5 Z"
  });
  clipPath.append(cavityPath);
  defs.append(clipPath);

  const inkGroup = createSvgElement("g", {
    "clip-path": `url(#${clipId})`
  });
  const inkFill = createSvgElement("rect", {
    x: "7",
    y: "16",
    width: "22",
    height: "25",
    class: "ink-bottle-fill"
  });
  inkGroup.append(inkFill);

  const bottleOutline = createSvgElement("path", {
    d: "M 12 4 L 24 4 L 24 7 L 23 7.5 L 23 12.5 C 26.8 13.8 30 16.5 30 19.5 L 30 39 C 30 40.9 28.4 42.5 26.5 42.5 L 9.5 42.5 C 7.6 42.5 6 40.9 6 39 L 6 19.5 C 6 16.5 9.2 13.8 13 12.5 L 13 7.5 L 12 7 Z",
    class: "ink-bottle-outline"
  });

  const rimLine = createSvgElement("line", {
    x1: "11.5",
    y1: "7",
    x2: "24.5",
    y2: "7",
    class: "ink-bottle-rim"
  });

  const glassHighlight = createSvgElement("path", {
    d: "M 9.5 20.5 L 9.5 36.5",
    class: "ink-bottle-highlight"
  });

  svg.append(defs, inkGroup, bottleOutline, rimLine, glassHighlight);
  wrapper.append(svg);

  const update = (length, maxChars) => {
    const level = computeInkLevel(length, maxChars);
    wrapper.style.setProperty("--ink-level", level.toFixed(4));
    wrapper.classList.toggle("is-low", level > 0 && level <= 0.2);
    wrapper.classList.toggle("is-empty", level <= 0);
    wrapper.classList.toggle("is-reduced-motion", isReducedMotionEnabled());
  };

  update(0, 1);
  return { element: wrapper, update };
}
