import HOSPITAL from "./data/hospital.js";
import LIBRARY from "./data/library.js";
import SHIP from "./data/ship.js";
import TRAIN from "./data/train.js";

export const SETTINGS = [SHIP, HOSPITAL, LIBRARY, TRAIN];

export const NOTE_MAX_CHARS = 80;
export const KEEP_THRESHOLD = 3; // min unspent cards for "Keep Yourself"
export const MAX_LOOPS = 4 * SETTINGS.length - 2;
export const SAVE_KEY = "lastNote:save:v1";
export const SECRET_WORD = "remember"; // for the secret ending
export const SECRET_MIN_NOTES = 3;
export const HOLD_SPEND_MS = 900;

export const TRUST_MIN = -3;
export const TRUST_MAX = 3;
export const AWAKENING_MIN_MYSTERIES = 3;
export const AWAKENING_MIN_FRAGMENTS = 3;
export const AWAKENING_MIN_TRUST_TOTAL = 2;

export const EFFECTS = {
  colourDrain: true,
  endingPayoffs: true,
  candles: true,
  candlelight: true,
  inkBottle: true,
  sealAnimation: true,
  polaroidCards: true,
  ashBurst: true,
  holdToSpend: true,
  storyForgets: true
};
