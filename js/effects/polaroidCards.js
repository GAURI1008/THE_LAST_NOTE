const cardRotations = new Map();

/**
 * Returns a stable random rotation in [-3, 3] degrees for a given memory ID
 * so polaroid cards keep their natural tilt across re-renders.
 */
export function getPolaroidRotation(memoryId) {
  if (!cardRotations.has(memoryId)) {
    const angle = Number((Math.random() * 6 - 3).toFixed(2));
    cardRotations.set(memoryId, angle);
  }
  return cardRotations.get(memoryId);
}

/**
 * Populates a non-interactive .memory-card div with polaroid framing,
 * random rotation, photo window, caption, and optional forgotten status.
 */
export function buildPolaroidCardContent(card, memory) {
  card.classList.add("memory-polaroid");
  card.style.setProperty("--card-rot", `${getPolaroidRotation(memory.id)}deg`);

  const photo = document.createElement("div");
  photo.className = "memory-polaroid-photo";
  photo.setAttribute("aria-hidden", "true");

  const icon = document.createElement("span");
  icon.className = "memory-polaroid-icon";
  icon.textContent = memory.icon;
  photo.append(icon);

  const caption = document.createElement("div");
  caption.className = "memory-polaroid-caption";

  const label = document.createElement("span");
  label.className = "memory-polaroid-label font-note";
  label.textContent = memory.text;
  caption.append(label);

  if (memory.spent) {
    const status = document.createElement("span");
    status.className = "memory-polaroid-status";
    status.textContent = "forgotten";
    caption.append(status);
  }

  card.append(photo, caption);
}
