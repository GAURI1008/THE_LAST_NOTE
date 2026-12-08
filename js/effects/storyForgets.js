import { EFFECTS } from "../config.js";
import { resolveStorySegments } from "../text.js";
import { isReducedMotionEnabled } from "../ui.js";

function appendPlainText(parent, text) {
  parent.append(document.createTextNode(text));
}

/**
 * Appends story text to `parent`, resolving {{cardId:Shown|Fallback}} tokens first
 * and then delegating text insertion to `appendText` (e.g. clue highlighting).
 * Forgotten replacements receive a faint blur and a one-time glitch flicker
 * unless reduced motion is enabled.
 */
export function appendStoryText(parent, text, memories = [], { appendText = appendPlainText } = {}) {
  // Always resolve tokens even if the effect flag is off so raw markup never leaks to the UI.
  const effectiveMemories = EFFECTS.storyForgets ? memories : [];
  const segments = resolveStorySegments(text, effectiveMemories);
  const reducedMotion = isReducedMotionEnabled();

  for (const segment of segments) {
    if (!segment.text) continue;

    if (segment.forgotten) {
      const span = document.createElement("span");
      span.className = "story-forgotten";
      span.dataset.forgottenCard = segment.cardId;
      if (!reducedMotion) {
        span.classList.add("is-glitching");
        span.addEventListener(
          "animationend",
          () => {
            span.classList.remove("is-glitching");
          },
          { once: true }
        );
      }
      appendText(span, segment.text);
      parent.append(span);
    } else {
      appendText(parent, segment.text);
    }
  }
}
