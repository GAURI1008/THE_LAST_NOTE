import LIBRARY from "./data/library.js";
import SHIP from "./data/ship.js";

// Phase 2 MVP uses [LIBRARY, SHIP]; remaining settings are added in later phases.
export const SETTINGS = [LIBRARY, SHIP];

export const NOTE_MAX_CHARS = 80;
export const KEEP_THRESHOLD = 3; // min unspent cards for "Keep Yourself"
export const MAX_LOOPS = 4 * SETTINGS.length - 2;
export const SAVE_KEY = "lastNote:save:v1";
export const SECRET_WORD = "remember"; // for the secret ending
export const SECRET_MIN_NOTES = 3;
