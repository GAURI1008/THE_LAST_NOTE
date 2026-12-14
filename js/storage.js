import { SAVE_KEY } from "./config.js";

function getDefaultStorage() {
  return typeof globalThis !== "undefined" ? globalThis.localStorage : undefined;
}

/**
 * Persists the serialized game state. Returns { ok: false } if storage is
 * unavailable or throws (e.g. quota exceeded, private mode restrictions).
 */
export function saveState(state, storage = getDefaultStorage()) {
  try {
    if (!storage || typeof storage.setItem !== "function") {
      return { ok: false, error: new Error("Storage unavailable") };
    }
    storage.setItem(SAVE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (error) {
    return { ok: false, error };
  }
}

/**
 * Loads the saved game state if present and matching expectedVersion
 * (or any version in options.acceptedVersions for safe migration).
 * Corrupted JSON or mismatched versions are discarded quietly without crashing.
 */
export function loadState(expectedVersion, storage = getDefaultStorage(), options = {}) {
  let raw = null;
  try {
    if (!storage || typeof storage.getItem !== "function") {
      return { ok: false, state: null, error: new Error("Storage unavailable") };
    }
    raw = storage.getItem(SAVE_KEY);
  } catch (error) {
    return { ok: false, state: null, error };
  }

  if (!raw) {
    return { ok: true, state: null };
  }

  const acceptedVersions = Array.isArray(options.acceptedVersions) && options.acceptedVersions.length > 0
    ? options.acceptedVersions
    : [expectedVersion];

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      clearSave(storage);
      return { ok: true, state: null };
    }
    if (!acceptedVersions.includes(parsed.version)) {
      // Discard outdated or incompatible save versions quietly.
      clearSave(storage);
      return { ok: true, state: null };
    }
    return { ok: true, state: parsed };
  } catch {
    // Corrupted JSON must not crash the game; ignore it safely.
    clearSave(storage);
    return { ok: true, state: null };
  }
}

/**
 * Removes any saved game state from storage.
 */
export function clearSave(storage = getDefaultStorage()) {
  try {
    if (!storage || typeof storage.removeItem !== "function") {
      return { ok: false, error: new Error("Storage unavailable") };
    }
    storage.removeItem(SAVE_KEY);
    return { ok: true };
  } catch (error) {
    return { ok: false, error };
  }
}
