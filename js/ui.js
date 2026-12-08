import { NOTE_MAX_CHARS } from "./config.js";
import { createNoteEditor } from "./notes.js";

function appendClueHighlightedText(parent, text) {
  const parts = text.split(/(\[\[.*?\]\])/g);
  for (const part of parts) {
    if (part.startsWith("[[") && part.endsWith("]]")) {
      const span = document.createElement("span");
      span.className = "clue-highlight";
      span.textContent = part.slice(2, -2);
      parent.append(span);
    } else if (part) {
      parent.append(document.createTextNode(part));
    }
  }
}

function createLayout() {
  const main = document.createElement("main");
  main.className = "min-h-screen flex items-center justify-center p-6";

  const card = document.createElement("section");
  card.className = "max-w-xl w-full space-y-6";

  main.append(card);
  return { main, card };
}

function createSpendWarningBanner() {
  const banner = document.createElement("p");
  banner.setAttribute("role", "status");
  banner.className = "text-sm px-4 py-2.5 rounded-lg border";
  banner.style.borderColor = "var(--accent)";
  banner.style.backgroundColor = "color-mix(in srgb, var(--accent) 12%, transparent)";
  banner.textContent = "Spent memories never return, even if the loop fails.";
  return banner;
}

function createMemoryTray(memories) {
  const section = document.createElement("section");
  section.className = "pt-4 border-t border-current/15 space-y-3";
  section.setAttribute("aria-label", "Memories");

  const heading = document.createElement("h2");
  heading.className = "text-xs uppercase tracking-wider opacity-65";
  heading.textContent = "Memories";
  section.append(heading);

  const grid = document.createElement("div");
  grid.className = "grid grid-cols-2 sm:grid-cols-3 gap-2.5";

  for (const memory of memories) {
    const card = document.createElement("div");
    card.className = "memory-card rounded-lg border border-current/20 px-3 py-2.5 flex flex-col gap-1";
    card.dataset.memoryId = memory.id;
    card.dataset.spent = String(memory.spent);

    if (memory.spent) {
      card.classList.add("is-spent");
    }

    const top = document.createElement("div");
    top.className = "flex items-center gap-2 text-sm";

    const icon = document.createElement("span");
    icon.textContent = memory.icon;
    icon.setAttribute("aria-hidden", "true");

    const label = document.createElement("span");
    label.textContent = memory.text;

    top.append(icon, label);
    card.append(top);

    if (memory.spent) {
      const status = document.createElement("span");
      status.className = "text-[11px] uppercase tracking-wider italic opacity-80";
      status.textContent = "forgotten";
      card.append(status);
    }

    grid.append(card);
  }

  section.append(grid);
  return section;
}

function appendCorruptedNoteText(parent, text) {
  const parts = text.split(/(█+)/g);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith("█")) {
      const span = document.createElement("span");
      span.className = "corrupted-block";
      span.textContent = part;
      parent.append(span);
    } else {
      parent.append(document.createTextNode(part));
    }
  }
}

function createLastNotePanel(noteText, headingText = "Last note") {
  const panel = document.createElement("section");
  panel.className = "rounded-lg border border-current/20 px-4 py-3 space-y-1";
  panel.setAttribute("aria-label", headingText);

  const heading = document.createElement("h2");
  heading.className = "text-xs uppercase tracking-wider opacity-65";
  heading.textContent = headingText;

  const body = document.createElement("p");
  body.className = "font-note text-2xl leading-snug break-words";
  if (noteText) {
    appendCorruptedNoteText(body, noteText);
  } else {
    body.classList.add("opacity-60", "italic");
    body.textContent = "No note yet.";
  }

  panel.append(heading, body);
  return panel;
}

export function renderScene(container, setting, state, gate, choices, onChoose, latestNote = "") {
  container.replaceChildren();
  const { main, card } = createLayout();

  const header = document.createElement("header");
  header.className = "flex items-center justify-between text-sm uppercase tracking-wider opacity-75";

  const title = document.createElement("span");
  title.textContent = `${setting.door.icon} ${setting.title}`;

  const progress = document.createElement("span");
  progress.textContent = `Gate ${state.gateIndex + 1} / ${setting.gates.length}`;

  header.append(title, progress);
  card.append(header);

  if (state.showSpendWarning) {
    card.append(createSpendWarningBanner());
  }

  if (state.lastText) {
    const passNote = document.createElement("p");
    passNote.className = "font-story italic text-base opacity-85 border-l-2 pl-4";
    passNote.style.borderColor = "var(--accent)";
    passNote.textContent = state.lastText;
    card.append(passNote);
  }

  const gateText = document.createElement("p");
  gateText.className = "font-story text-xl leading-relaxed";
  gateText.textContent = gate.text;
  card.append(gateText);

  const choiceList = document.createElement("div");
  choiceList.className = "flex flex-col gap-3 pt-2";

  for (const choice of choices) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "w-full text-left px-5 py-3.5 rounded-lg border border-current/30 hover:border-current/70 transition flex items-center justify-between gap-3";
    button.dataset.choiceKind = choice.kind;

    const label = document.createElement("span");
    label.textContent = choice.label;
    button.append(label);

    if (choice.kind === "clue") {
      const badge = document.createElement("span");
      badge.className = "text-xs uppercase tracking-wider px-2 py-0.5 rounded";
      badge.style.backgroundColor = "color-mix(in srgb, var(--accent) 20%, transparent)";
      badge.style.color = "var(--accent)";
      badge.textContent = "Clue";
      button.append(badge);
    } else if (choice.kind === "spend") {
      const badge = document.createElement("span");
      badge.className = "text-xs uppercase tracking-wider opacity-65";
      badge.textContent = "Memory";
      button.append(badge);
    }

    button.addEventListener("click", () => onChoose(choice.id));
    choiceList.append(button);
  }

  card.append(choiceList);
  card.append(createLastNotePanel(latestNote, "Last note"));
  card.append(createMemoryTray(state.memories));
  container.append(main);
}

export function renderResult(container, setting, state, onContinue) {
  container.replaceChildren();
  const { main, card } = createLayout();

  const header = document.createElement("header");
  header.className = "text-sm uppercase tracking-wider opacity-75";
  header.textContent = state.lastResult === "success"
    ? `${setting.title} — Restored`
    : `${setting.title} — Loop Failed`;
  card.append(header);

  if (state.showSpendWarning) {
    card.append(createSpendWarningBanner());
  }

  const resultText = document.createElement("p");
  resultText.className = "font-story text-xl leading-relaxed";

  if (state.lastResult === "fail") {
    appendClueHighlightedText(resultText, state.lastText);
  } else {
    resultText.textContent = state.lastText;
  }
  card.append(resultText);

  if (state.lastResult === "success") {
    const fragmentBox = document.createElement("p");
    fragmentBox.className = "text-sm italic opacity-85 border-l-2 pl-4";
    fragmentBox.style.borderColor = "var(--accent)";
    fragmentBox.textContent = `Fragment earned: "${setting.success.fragment}"`;
    card.append(fragmentBox);
  }

  const continueBtn = document.createElement("button");
  continueBtn.type = "button";
  continueBtn.className = "px-6 py-3 rounded-lg border border-current/40 hover:border-current/80 transition font-medium";
  continueBtn.textContent = "Continue";
  continueBtn.addEventListener("click", onContinue);
  card.append(continueBtn);

  container.append(main);
}

export function renderNote(container, setting, state, previousNote, onSubmit) {
  container.replaceChildren();
  const { main, card } = createLayout();

  const header = document.createElement("header");
  header.className = "flex items-center justify-between text-sm uppercase tracking-wider opacity-75";

  const title = document.createElement("span");
  title.textContent = `${setting.door.icon} ${setting.title}`;

  const loopLabel = document.createElement("span");
  loopLabel.textContent = `Loop ${state.loop}`;

  header.append(title, loopLabel);
  card.append(header);

  card.append(createLastNotePanel(previousNote, "Previous note"));

  const editor = createNoteEditor({
    maxChars: NOTE_MAX_CHARS,
    onSubmit
  });
  card.append(editor.element);
  card.append(createMemoryTray(state.memories));

  container.append(main);
  editor.textarea.focus();
}
