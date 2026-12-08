import { SETTINGS } from "./config.js";
import { renderGatePreview } from "./ui.js";

const app = document.getElementById("app");
const firstSetting = SETTINGS[0];
const firstGate = firstSetting.gates[0];

document.body.dataset.theme = firstSetting.theme;

renderGatePreview(app, firstGate, () => {
  // Phase 2 will wire try-choice handling through the engine.
});
