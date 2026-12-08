import { EFFECTS, NOTE_MAX_CHARS } from "./config.js";
import { createInkBottle } from "./effects/inkBottle.js";

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Replaces spent memory keywords in a note with block characters,
 * using word boundaries so partial words like "rain" do not corrupt "train".
 */
export function corruptNote(note, memories = []) {
  let out = String(note ?? "");
  for (const mem of memories.filter(m => m.spent)) {
    for (const word of mem.keywords) {
      const re = new RegExp(`\\b${escapeRegExp(word)}\\b`, "gi");
      out = out.replace(re, match => "█".repeat(match.length));
    }
  }
  return out;
}

export function clampNoteText(text, maxChars = NOTE_MAX_CHARS) {
  return String(text ?? "").slice(0, maxChars);
}

export function formatNoteCounter(length, maxChars = NOTE_MAX_CHARS) {
  const remaining = Math.max(0, maxChars - length);
  return `${remaining} ${remaining === 1 ? "character" : "characters"} left`;
}

/**
 * Builds the note textarea, live character counter, and "Seal note" button
 * without touching game state.
 */
export function createNoteEditor({ maxChars = NOTE_MAX_CHARS, onSubmit }) {
  const wrapper = document.createElement("div");
  wrapper.className = "space-y-3";

  const label = document.createElement("label");
  label.className = "block text-xs uppercase tracking-wider opacity-70";
  label.textContent = "Note for your next self";

  const textarea = document.createElement("textarea");
  textarea.rows = 3;
  textarea.maxLength = maxChars;
  textarea.placeholder = "Write a clue to remember (or leave blank)...";
  textarea.setAttribute("aria-label", "Note for your next self");
  textarea.dataset.notePaper = "true";
  textarea.className = "font-note text-2xl w-full rounded-lg border border-current/30 bg-transparent px-4 py-3 focus:border-current/80 resize-none";

  const footer = document.createElement("div");
  footer.className = "flex items-center justify-between gap-4";

  const inkBottle = EFFECTS.inkBottle ? createInkBottle() : null;

  const counter = document.createElement("span");
  counter.className = EFFECTS.inkBottle ? "sr-only" : "text-xs tabular-nums opacity-70";
  counter.setAttribute("aria-live", "polite");
  counter.textContent = formatNoteCounter(0, maxChars);

  const submitButton = document.createElement("button");
  submitButton.type = "button";
  submitButton.className = "px-6 py-3 rounded-lg border border-current/40 hover:border-current/80 transition font-medium";
  submitButton.textContent = "Seal note";

  const syncCounter = () => {
    // Enforce the hard cap even if input bypasses native maxLength.
    if (textarea.value.length > maxChars) {
      textarea.value = clampNoteText(textarea.value, maxChars);
    }
    counter.textContent = formatNoteCounter(textarea.value.length, maxChars);
    inkBottle?.update(textarea.value.length, maxChars);
  };

  const handleSeal = () => {
    syncCounter();
    onSubmit(clampNoteText(textarea.value, maxChars));
  };

  textarea.addEventListener("input", syncCounter);
  textarea.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      handleSeal();
    }
  });
  submitButton.addEventListener("click", handleSeal);

  if (inkBottle) {
    footer.append(inkBottle.element, counter, submitButton);
  } else {
    footer.append(counter, submitButton);
  }
  wrapper.append(label, textarea, footer);

  return { element: wrapper, textarea, counter, submitButton };
}
