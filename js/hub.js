/**
 * Builds the Hub door grid (one door per setting plus the sealed/unlocked centre door).
 * Receives precomputed unlock status so no game rules live here.
 */
export function createHubDoors({
  settings,
  completedIds,
  finalUnlocked,
  onEnterSetting,
  onEnterFinal
}) {
  const section = document.createElement("section");
  section.className = "space-y-4";
  section.setAttribute("aria-label", "Memory doors");

  const grid = document.createElement("div");
  grid.className = "grid grid-cols-1 sm:grid-cols-2 gap-3";

  for (const setting of settings) {
    const isCompleted = completedIds.includes(setting.id);
    const door = document.createElement("button");
    door.type = "button";
    door.dataset.settingId = setting.id;
    door.dataset.doorTheme = setting.theme;
    door.dataset.completed = String(isCompleted);
    door.disabled = isCompleted;
    door.className = isCompleted
      ? "hub-door is-completed w-full text-left px-5 py-4 rounded-lg border border-current/15 opacity-40 cursor-not-allowed flex items-center justify-between gap-3"
      : "hub-door w-full text-left px-5 py-4 rounded-lg border border-current/30 hover:border-current/80 transition flex items-center justify-between gap-3";

    const left = document.createElement("span");
    left.className = "flex items-center gap-3 text-base font-medium";

    const icon = document.createElement("span");
    icon.textContent = setting.door.icon;
    icon.setAttribute("aria-hidden", "true");

    const label = document.createElement("span");
    label.textContent = setting.door.label;

    left.append(icon, label);
    door.append(left);

    const status = document.createElement("span");
    status.className = "text-xs uppercase tracking-wider opacity-70";
    status.textContent = isCompleted ? "Restored" : "Enter";
    door.append(status);

    if (!isCompleted) {
      door.addEventListener("click", () => onEnterSetting(setting.id));
    }

    grid.append(door);
  }

  section.append(grid);

  const centreWrapper = document.createElement("div");
  centreWrapper.className = "flex justify-center pt-1";

  const finalDoor = document.createElement("button");
  finalDoor.type = "button";
  finalDoor.dataset.finalDoor = "true";
  finalDoor.dataset.unlocked = String(finalUnlocked);
  finalDoor.disabled = !finalUnlocked;
  finalDoor.className = finalUnlocked
    ? "hub-door hub-final-door is-unlocked w-full sm:w-2/3 px-6 py-4 rounded-lg border-2 transition flex items-center justify-between gap-3 font-medium"
    : "hub-door hub-final-door is-sealed w-full sm:w-2/3 px-6 py-4 rounded-lg border border-current/20 opacity-50 cursor-not-allowed flex items-center justify-between gap-3";

  if (finalUnlocked) {
    finalDoor.style.borderColor = "var(--accent)";
  }

  const finalLeft = document.createElement("span");
  finalLeft.className = "flex items-center gap-3";

  const finalIcon = document.createElement("span");
  finalIcon.textContent = finalUnlocked ? "🚪" : "🔒";
  finalIcon.setAttribute("aria-hidden", "true");

  const finalLabel = document.createElement("span");
  finalLabel.textContent = finalUnlocked ? "The Final Door" : "Sealed Centre Door";

  finalLeft.append(finalIcon, finalLabel);
  finalDoor.append(finalLeft);

  const finalStatus = document.createElement("span");
  finalStatus.className = "text-xs uppercase tracking-wider opacity-75";
  finalStatus.textContent = finalUnlocked
    ? "Open"
    : `${completedIds.length} / ${settings.length} fragments`;
  finalDoor.append(finalStatus);

  if (finalUnlocked) {
    finalDoor.addEventListener("click", onEnterFinal);
  }

  centreWrapper.append(finalDoor);
  section.append(centreWrapper);

  return section;
}
