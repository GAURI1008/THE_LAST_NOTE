/**
 * Renders the ?debug=1 panel. Receives callbacks so it never mutates state directly.
 */
export function renderDebugPanel(container, state, {
  onSpendAll,
  onCompleteSetting,
  onSkipToFinal,
  onSetLoop,
  onClearSave
}) {
  const panel = document.createElement("aside");
  panel.setAttribute("aria-label", "Debug mode");
  panel.dataset.debugPanel = "true";
  panel.className = "mt-6 rounded-lg border border-dashed border-current/35 p-4 space-y-3 text-xs";

  const heading = document.createElement("div");
  heading.className = "flex items-center justify-between uppercase tracking-wider opacity-75 font-semibold";
  heading.textContent = "Debug Mode";
  panel.append(heading);

  const actions = document.createElement("div");
  actions.className = "flex flex-wrap gap-2";

  const makeBtn = (label, onClick, disabled = false) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.disabled = disabled;
    btn.className = disabled
      ? "px-2.5 py-1.5 rounded border border-current/15 opacity-40 cursor-not-allowed"
      : "px-2.5 py-1.5 rounded border border-current/35 hover:border-current/80 transition";
    btn.textContent = label;
    if (!disabled) {
      btn.addEventListener("click", onClick);
    }
    return btn;
  };

  actions.append(
    makeBtn("Spend all cards", onSpendAll),
    makeBtn("Complete current setting", onCompleteSetting, !state.currentSetting),
    makeBtn("Skip to final door", onSkipToFinal),
    makeBtn("Clear save", onClearSave)
  );

  const loopForm = document.createElement("form");
  loopForm.className = "flex items-center gap-1.5";

  const loopInput = document.createElement("input");
  loopInput.type = "number";
  loopInput.min = "1";
  loopInput.value = String(state.loop);
  loopInput.setAttribute("aria-label", "Set loop number");
  loopInput.className = "w-16 px-2 py-1 rounded border border-current/35 bg-transparent text-inherit";

  const loopBtn = document.createElement("button");
  loopBtn.type = "submit";
  loopBtn.className = "px-2.5 py-1.5 rounded border border-current/35 hover:border-current/80 transition";
  loopBtn.textContent = "Set loop";

  loopForm.addEventListener("submit", event => {
    event.preventDefault();
    onSetLoop(loopInput.value);
  });

  loopForm.append(loopInput, loopBtn);
  actions.append(loopForm);
  panel.append(actions);

  const drainRow = document.createElement("label");
  drainRow.className = "flex items-center gap-2.5 pt-1";

  const drainLabel = document.createElement("span");
  drainLabel.className = "opacity-75 whitespace-nowrap";
  drainLabel.textContent = "Drain preview (--sat)";

  const currentSat = Number.parseFloat(document.body.style.getPropertyValue("--sat")) || 1;
  const drainSlider = document.createElement("input");
  drainSlider.type = "range";
  drainSlider.min = "0";
  drainSlider.max = "1.2";
  drainSlider.step = "0.05";
  drainSlider.value = String(currentSat);
  drainSlider.dataset.debugDrainSlider = "true";
  drainSlider.setAttribute("aria-label", "Preview colour drain saturation");
  drainSlider.className = "flex-1 accent-current";

  const drainValue = document.createElement("span");
  drainValue.dataset.debugDrainValue = "true";
  drainValue.className = "tabular-nums w-10 text-right opacity-80";
  drainValue.textContent = currentSat.toFixed(2);

  drainSlider.addEventListener("input", () => {
    const val = Number.parseFloat(drainSlider.value);
    document.body.style.setProperty("--sat", String(val));
    drainValue.textContent = val.toFixed(2);
  });

  drainRow.append(drainLabel, drainSlider, drainValue);
  panel.append(drainRow);

  const stateHeading = document.createElement("div");
  stateHeading.className = "uppercase tracking-wider opacity-65";
  stateHeading.textContent = "State JSON";
  panel.append(stateHeading);

  const pre = document.createElement("pre");
  pre.dataset.debugState = "true";
  pre.className = "p-3 rounded border border-current/20 overflow-x-auto max-h-64 text-[11px] leading-relaxed bg-black/25";
  pre.textContent = JSON.stringify(state, null, 2);
  panel.append(pre);

  const host = container.querySelector("main > section") ?? container;
  host.append(panel);
}
