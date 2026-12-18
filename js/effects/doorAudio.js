/**
 * Environmental & doorway audio engine for Last Note.
 *
 * Loads lightweight audio assets from `assets/sounds/` and mixes them through
 * a single Web Audio master bus with mute and volume controls. If any asset is
 * missing or fails to decode, it silently falls back to subtle procedural
 * synthesis so audio never blocks gameplay.
 *
 * Pure UI/effects module: never touches game state or DOM structure.
 */

const SOUND_PREF_KEY = "lastNote:doorAudio:v1";
const VOLUME_PREF_KEY = "lastNote:audioVolume:v1";
const DEFAULT_VOLUME = 0.45;

const SOUND_FILES = {
  caveAmbience: "assets/sounds/cave-ambience.wav",
  distantWind: "assets/sounds/distant-wind.wav",
  waterDrip: "assets/sounds/water-drip.wav",
  stoneMovement: "assets/sounds/stone-movement.wav",
  doorCreak: "assets/sounds/door-creak.wav",
  ship: "assets/sounds/ship-ambience.wav",
  hospital: "assets/sounds/hospital-clock.wav",
  library: "assets/sounds/library-pages.wav",
  train: "assets/sounds/train-whistle.wav",
  final: "assets/sounds/fifth-door-rumble.wav"
};

let audioCtx = null;
let masterBus = null;
let noiseBuffer = null;
let hasUserInteracted = false;
let soundEnabled = loadSoundPreference();
let masterVolume = loadVolumePreference();

let activeDoor = null; // { theme, masterGain, stop() }
let activeCave = null; // { busGain, stop(), setDucked(bool) }
let activeScene = null; // { theme, filter, gain, stop() }
let caveAmbienceDesired = false;
let desiredScene = null; // { theme, memoryLossRatio }
let visibilityBound = false;

const decodedBuffers = new Map(); // key -> AudioBuffer | null
const pendingLoads = new Map(); // key -> Promise<AudioBuffer | null>

function loadSoundPreference() {
  try {
    const saved = window.localStorage.getItem(SOUND_PREF_KEY);
    if (saved === "false") return false;
  } catch {
    // Ignore storage errors and default to enabled.
  }
  return true;
}

function saveSoundPreference(enabled) {
  try {
    window.localStorage.setItem(SOUND_PREF_KEY, String(enabled));
  } catch {
    // Ignore storage errors; preference still applies for this session.
  }
}

function clampVolume(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return DEFAULT_VOLUME;
  return Math.min(1, Math.max(0, parsed));
}

function loadVolumePreference() {
  try {
    const saved = window.localStorage.getItem(VOLUME_PREF_KEY);
    if (saved !== null) return clampVolume(saved);
  } catch {
    // Ignore storage errors and use subtle default volume.
  }
  return DEFAULT_VOLUME;
}

function saveVolumePreference(volume) {
  try {
    window.localStorage.setItem(VOLUME_PREF_KEY, volume.toFixed(2));
  } catch {
    // Ignore storage errors; preference still applies for this session.
  }
}

function syncMasterBusGain() {
  if (!audioCtx || !masterBus) return;
  const target = soundEnabled ? Math.max(0.0001, masterVolume) : 0.0001;
  try {
    const now = audioCtx.currentTime;
    masterBus.gain.cancelScheduledValues(now);
    masterBus.gain.setTargetAtTime(target, now, 0.04);
  } catch {
    masterBus.gain.value = soundEnabled ? masterVolume : 0;
  }
}

function ensureAudioContext() {
  if (typeof window === "undefined" || !hasUserInteracted) return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;

  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
      masterBus = audioCtx.createGain();
      masterBus.gain.value = soundEnabled ? masterVolume : 0;
      masterBus.connect(audioCtx.destination);
    } catch {
      return null;
    }
  }

  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }

  if (!visibilityBound && typeof document !== "undefined") {
    visibilityBound = true;
    document.addEventListener("visibilitychange", () => {
      if (!audioCtx) return;
      if (document.hidden) {
        if (audioCtx.state === "running") {
          audioCtx.suspend().catch(() => {});
        }
      } else if (soundEnabled && hasUserInteracted && audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
    });
  }

  return audioCtx;
}

function getMasterOutput(ctx) {
  return masterBus ?? ctx.destination;
}

/**
 * Fetches and decodes a sound asset once. Returns null on any network,
 * CORS, missing-file, or decode error so callers can fall back gracefully.
 */
function loadSoundBuffer(key) {
  if (!SOUND_FILES[key] || typeof fetch !== "function") {
    return Promise.resolve(null);
  }
  if (decodedBuffers.has(key)) {
    return Promise.resolve(decodedBuffers.get(key));
  }
  if (pendingLoads.has(key)) {
    return pendingLoads.get(key);
  }

  const ctx = ensureAudioContext();
  if (!ctx) return Promise.resolve(null);

  const promise = fetch(SOUND_FILES[key])
    .then(response => {
      if (!response.ok) return null;
      return response.arrayBuffer();
    })
    .then(arrayBuffer => {
      if (!arrayBuffer) return null;
      return ctx.decodeAudioData(arrayBuffer);
    })
    .then(audioBuffer => {
      decodedBuffers.set(key, audioBuffer ?? null);
      pendingLoads.delete(key);
      return audioBuffer ?? null;
    })
    .catch(() => {
      // Missing or unreadable audio file: record null and never interrupt gameplay.
      decodedBuffers.set(key, null);
      pendingLoads.delete(key);
      return null;
    });

  pendingLoads.set(key, promise);
  return promise;
}

function preloadCoreCaveSounds() {
  ["caveAmbience", "distantWind", "waterDrip", "stoneMovement", "doorCreak"].forEach(key => {
    loadSoundBuffer(key);
  });
}

function getNoiseBuffer(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Pink-tinted noise for warmer atmospheric filtering.
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.950 * b2 + white * 0.048;
    data[i] = (b0 + b1 + b2 + white * 0.05) * 0.65;
  }
  noiseBuffer = buffer;
  return buffer;
}

function createLoopingNoise(ctx) {
  const source = ctx.createBufferSource();
  source.buffer = getNoiseBuffer(ctx);
  source.loop = true;
  return source;
}

/* ==========================================================================
   Procedural Fallbacks (used if an audio file is missing or still loading)
   ========================================================================== */

function playProceduralWaterDrip(ctx, output, gainScale = 0.24) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(720 + Math.random() * 140, now);
  osc.frequency.exponentialRampToValueAtTime(1920 + Math.random() * 260, now + 0.045);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(gainScale, now + 0.006);
  env.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

  osc.connect(env);
  env.connect(output);
  osc.start(now);
  osc.stop(now + 0.11);

  // Faint cave echo
  const echo = ctx.createOscillator();
  echo.type = "sine";
  echo.frequency.setValueAtTime(1320, now + 0.16);
  echo.frequency.exponentialRampToValueAtTime(980, now + 0.24);
  const echoEnv = ctx.createGain();
  echoEnv.gain.setValueAtTime(0.0001, now + 0.16);
  echoEnv.gain.linearRampToValueAtTime(gainScale * 0.28, now + 0.175);
  echoEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
  echo.connect(echoEnv);
  echoEnv.connect(output);
  echo.start(now + 0.16);
  echo.stop(now + 0.3);
}

function playProceduralStoneMovement(ctx, output, gainScale = 0.2) {
  const now = ctx.currentTime;
  const src = createLoopingNoise(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(175, now);
  bp.frequency.linearRampToValueAtTime(115, now + 1.4);
  bp.Q.value = 1.9;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(gainScale, now + 0.28);
  env.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);

  src.connect(bp);
  bp.connect(env);
  env.connect(output);
  src.start(now);
  src.stop(now + 1.6);
}

function buildShipSoundscape(ctx, output) {
  const nodes = [];
  const timers = [];

  const waveNoise = createLoopingNoise(ctx);
  const waveFilter = ctx.createBiquadFilter();
  waveFilter.type = "lowpass";
  waveFilter.frequency.value = 260;
  waveFilter.Q.value = 1.1;

  const waveGain = ctx.createGain();
  waveGain.gain.value = 0.22;

  const waveLfo = ctx.createOscillator();
  waveLfo.type = "sine";
  waveLfo.frequency.value = 0.14;
  const waveLfoDepth = ctx.createGain();
  waveLfoDepth.gain.value = 135;
  waveLfo.connect(waveLfoDepth);
  waveLfoDepth.connect(waveFilter.frequency);

  waveNoise.connect(waveFilter);
  waveFilter.connect(waveGain);
  waveGain.connect(output);
  waveNoise.start();
  waveLfo.start();
  nodes.push(waveNoise, waveLfo);

  const subOsc = ctx.createOscillator();
  subOsc.type = "sine";
  subOsc.frequency.value = 54;
  const subGain = ctx.createGain();
  subGain.gain.value = 0.11;
  subOsc.connect(subGain);
  subGain.connect(output);
  subOsc.start();
  nodes.push(subOsc);

  const triggerCreak = () => {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(145 + Math.random() * 40, now);
    osc.frequency.exponentialRampToValueAtTime(92 + Math.random() * 20, now + 0.9);

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 420;
    bp.Q.value = 9;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.055, now + 0.22);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);

    osc.connect(bp);
    bp.connect(env);
    env.connect(output);
    osc.start(now);
    osc.stop(now + 1.0);
  };

  timers.push(setTimeout(triggerCreak, 350));
  timers.push(setInterval(triggerCreak, 3600));

  return { nodes, timers };
}

function buildHospitalSoundscape(ctx, output) {
  const nodes = [];
  const timers = [];

  const humOsc = ctx.createOscillator();
  humOsc.type = "sine";
  humOsc.frequency.value = 120;
  const humGain = ctx.createGain();
  humGain.gain.value = 0.04;
  humOsc.connect(humGain);
  humGain.connect(output);
  humOsc.start();
  nodes.push(humOsc);

  const airNoise = createLoopingNoise(ctx);
  const airFilter = ctx.createBiquadFilter();
  airFilter.type = "bandpass";
  airFilter.frequency.value = 680;
  airFilter.Q.value = 0.9;
  const airGain = ctx.createGain();
  airGain.gain.value = 0.06;
  airNoise.connect(airFilter);
  airFilter.connect(airGain);
  airGain.connect(output);
  airNoise.start();
  nodes.push(airNoise);

  let isTick = true;
  const triggerTick = () => {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(isTick ? 1180 : 940, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.032);
    isTick = !isTick;

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1050;
    bp.Q.value = 2.5;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.085, now + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

    osc.connect(bp);
    bp.connect(env);
    env.connect(output);
    osc.start(now);
    osc.stop(now + 0.055);
  };

  timers.push(setTimeout(triggerTick, 180));
  timers.push(setInterval(triggerTick, 1000));

  return { nodes, timers };
}

function buildLibrarySoundscape(ctx, output) {
  const nodes = [];
  const timers = [];

  const freqs = [220, 329.63, 440];
  freqs.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.value = idx === 0 ? 0.055 : 0.025;
    osc.connect(gain);
    gain.connect(output);
    osc.start();
    nodes.push(osc);
  });

  const shimmerOsc = ctx.createOscillator();
  shimmerOsc.type = "sine";
  shimmerOsc.frequency.value = 659.25;
  const shimmerGain = ctx.createGain();
  shimmerGain.gain.value = 0.012;
  shimmerOsc.connect(shimmerGain);
  shimmerGain.connect(output);
  shimmerOsc.start();
  nodes.push(shimmerOsc);

  const triggerPageTurn = () => {
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);

    const hp = ctx.createBiquadFilter();
    hp.type = "bandpass";
    hp.frequency.setValueAtTime(1600, now);
    hp.frequency.linearRampToValueAtTime(2800, now + 0.24);
    hp.Q.value = 1.8;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.09, now + 0.06);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    src.connect(hp);
    hp.connect(env);
    env.connect(output);
    src.start(now, Math.random() * 1.5, 0.38);
  };

  timers.push(setTimeout(triggerPageTurn, 450));
  timers.push(setInterval(triggerPageTurn, 3200));

  return { nodes, timers };
}

function buildTrainSoundscape(ctx, output) {
  const nodes = [];
  const timers = [];

  const railNoise = createLoopingNoise(ctx);
  const railFilter = ctx.createBiquadFilter();
  railFilter.type = "lowpass";
  railFilter.frequency.value = 190;
  const railGain = ctx.createGain();
  railGain.gain.value = 0.16;
  railNoise.connect(railFilter);
  railFilter.connect(railGain);
  railGain.connect(output);
  railNoise.start();
  nodes.push(railNoise);

  const triggerClack = () => {
    const now = ctx.currentTime;
    [0, 0.14].forEach(offset => {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(95, now + offset);
      osc.frequency.exponentialRampToValueAtTime(42, now + offset + 0.05);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, now + offset);
      env.gain.linearRampToValueAtTime(0.075, now + offset + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.06);

      osc.connect(env);
      env.connect(output);
      osc.start(now + offset);
      osc.stop(now + offset + 0.07);
    });
  };
  timers.push(setInterval(triggerClack, 1100));

  const triggerWhistle = () => {
    const now = ctx.currentTime;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 620;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.055, now + 0.45);
    env.gain.setValueAtTime(0.048, now + 1.1);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 2.0);
    lp.connect(env);
    env.connect(output);

    [311.13, 369.99, 466.16].forEach(freq => {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 0.985, now + 2.0);
      osc.connect(lp);
      osc.start(now);
      osc.stop(now + 2.05);
    });
  };

  timers.push(setTimeout(triggerWhistle, 260));
  timers.push(setInterval(triggerWhistle, 4800));

  return { nodes, timers };
}

function buildFinalDoorSoundscape(ctx, output) {
  const nodes = [];
  const timers = [];

  const rumble = createLoopingNoise(ctx);
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 105;
  const rGain = ctx.createGain();
  rGain.gain.value = 0.28;
  rumble.connect(lp);
  lp.connect(rGain);
  rGain.connect(output);
  rumble.start();
  nodes.push(rumble);

  const sub = ctx.createOscillator();
  sub.type = "sine";
  sub.frequency.value = 42;
  const subGain = ctx.createGain();
  subGain.gain.value = 0.14;
  sub.connect(subGain);
  subGain.connect(output);
  sub.start();
  nodes.push(sub);

  return { nodes, timers };
}

const BUILDERS = {
  ship: buildShipSoundscape,
  hospital: buildHospitalSoundscape,
  library: buildLibrarySoundscape,
  train: buildTrainSoundscape,
  final: buildFinalDoorSoundscape
};

/* ==========================================================================
   Public Audio Controls & Preferences
   ========================================================================== */

export function isDoorAudioEnabled() {
  return soundEnabled;
}

export function getAudioVolume() {
  return masterVolume;
}

export function setAudioVolume(volume) {
  masterVolume = clampVolume(volume);
  saveVolumePreference(masterVolume);
  syncMasterBusGain();
  return masterVolume;
}

export function setDoorAudioEnabled(enabled) {
  soundEnabled = Boolean(enabled);
  saveSoundPreference(soundEnabled);
  if (!soundEnabled) {
    stopDoorAmbience();
    stopSceneAmbience({ keepDesired: true });
    stopCaveAmbience({ keepDesired: true });
    syncMasterBusGain();
  } else {
    hasUserInteracted = true;
    ensureAudioContext();
    syncMasterBusGain();
    if (caveAmbienceDesired) {
      startCaveAmbience();
    } else if (desiredScene) {
      startSceneAmbience(desiredScene.theme, { memoryLossRatio: desiredScene.memoryLossRatio });
    }
  }
  return soundEnabled;
}

export function unlockDoorAudio() {
  hasUserInteracted = true;
  if (!soundEnabled) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;
  syncMasterBusGain();
  preloadCoreCaveSounds();
  if (caveAmbienceDesired && !activeCave) {
    startCaveAmbience();
  } else if (desiredScene && !activeScene) {
    startSceneAmbience(desiredScene.theme, { memoryLossRatio: desiredScene.memoryLossRatio });
  }
}

/* ==========================================================================
   One-Shot Environmental Sounds (Water Drip, Stone Shift, Door Creak)
   ========================================================================== */

function playBufferOneShot(key, gainValue, fallbackFn) {
  if (!soundEnabled || !hasUserInteracted) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;

  const trigger = buffer => {
    if (!soundEnabled || !ctx || ctx.state !== "running") return;
    const output = getMasterOutput(ctx);
    if (buffer) {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const g = ctx.createGain();
      g.gain.value = gainValue;
      src.connect(g);
      g.connect(output);
      src.start();
    } else if (fallbackFn) {
      fallbackFn(ctx, output);
    }
  };

  if (decodedBuffers.has(key)) {
    trigger(decodedBuffers.get(key));
  } else {
    loadSoundBuffer(key).then(buffer => {
      trigger(buffer);
    });
  }
}

export function playWaterDropletSound(gainValue = 0.28) {
  playBufferOneShot("waterDrip", gainValue, (ctx, output) => {
    playProceduralWaterDrip(ctx, output, gainValue * 0.85);
  });
}

export function playStoneMovementSound(gainValue = 0.22) {
  playBufferOneShot("stoneMovement", gainValue, (ctx, output) => {
    playProceduralStoneMovement(ctx, output, gainValue);
  });
}

/* ==========================================================================
   Continuous Cave Ambience (Cavern Hum, Distant Wind, Occasional Drips)
   ========================================================================== */

export function startCaveAmbience() {
  caveAmbienceDesired = true;
  if (!soundEnabled || !hasUserInteracted || activeCave) return;

  const ctx = ensureAudioContext();
  if (!ctx) return;

  const busGain = ctx.createGain();
  const now = ctx.currentTime;
  busGain.gain.setValueAtTime(0.0001, now);
  busGain.gain.linearRampToValueAtTime(0.36, now + 1.8);
  busGain.connect(getMasterOutput(ctx));

  const nodes = [];
  const timers = [];
  let stopped = false;

  const attachLoopingLayer = (key, gainLevel, fallbackLowpassHz) => {
    loadSoundBuffer(key).then(buffer => {
      if (stopped || !soundEnabled) return;
      if (buffer) {
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        const g = ctx.createGain();
        g.gain.value = gainLevel;
        src.connect(g);
        g.connect(busGain);
        src.start();
        nodes.push(src);
      } else {
        // Subtle procedural fallback if WAV is unavailable
        const src = createLoopingNoise(ctx);
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = fallbackLowpassHz;
        const g = ctx.createGain();
        g.gain.value = gainLevel * 0.45;
        src.connect(lp);
        lp.connect(g);
        g.connect(busGain);
        src.start();
        nodes.push(src);
      }
    });
  };

  attachLoopingLayer("caveAmbience", 0.52, 145);
  attachLoopingLayer("distantWind", 0.22, 340);

  // Schedule occasional gentle cave water droplets so the cavern feels alive.
  const scheduleNextDrip = () => {
    if (stopped) return;
    const delay = 5800 + Math.random() * 5200;
    const id = setTimeout(() => {
      if (stopped) return;
      if (!activeDoor) {
        playWaterDropletSound(0.18 + Math.random() * 0.08);
      }
      scheduleNextDrip();
    }, delay);
    timers.push(id);
  };
  scheduleNextDrip();

  // Occasional subtle stone settling in the deep cavern.
  const scheduleNextStone = () => {
    if (stopped) return;
    const delay = 22000 + Math.random() * 14000;
    const id = setTimeout(() => {
      if (stopped) return;
      if (!activeDoor) {
        playStoneMovementSound(0.11);
      }
      scheduleNextStone();
    }, delay);
    timers.push(id);
  };
  scheduleNextStone();

  activeCave = {
    busGain,
    setDucked(ducked) {
      if (stopped) return;
      try {
        const t = ctx.currentTime;
        busGain.gain.cancelScheduledValues(t);
        busGain.gain.setTargetAtTime(ducked ? 0.14 : 0.36, t, 0.25);
      } catch {
        // Ignore ramp errors if context closed.
      }
    },
    stop() {
      stopped = true;
      timers.forEach(id => clearTimeout(id));
      try {
        const t = ctx.currentTime;
        busGain.gain.cancelScheduledValues(t);
        busGain.gain.setValueAtTime(Math.max(busGain.gain.value, 0.0001), t);
        busGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      } catch {
        // Ignore ramp errors if context closed.
      }
      setTimeout(() => {
        nodes.forEach(node => {
          try {
            node.stop();
          } catch {
            // Already stopped.
          }
          try {
            node.disconnect();
          } catch {
            // Already disconnected.
          }
        });
        try {
          busGain.disconnect();
        } catch {
          // Already disconnected.
        }
      }, 480);
    }
  };
}

export function stopCaveAmbience({ keepDesired = false } = {}) {
  if (!keepDesired) {
    caveAmbienceDesired = false;
  }
  if (!activeCave) return;
  const current = activeCave;
  activeCave = null;
  current.stop();
}

/* ==========================================================================
   Per-Door Hover Ambience (Ship, Hospital, Library, Train, Fifth Door)
   ========================================================================== */

export function startDoorAmbience(theme) {
  if (!soundEnabled || !hasUserInteracted || !BUILDERS[theme]) return;
  if (activeDoor?.theme === theme) return;

  stopDoorAmbience();

  const ctx = ensureAudioContext();
  if (!ctx || ctx.state !== "running") return;

  activeCave?.setDucked(true);

  const doorGain = ctx.createGain();
  const now = ctx.currentTime;
  doorGain.gain.setValueAtTime(0.0001, now);
  doorGain.gain.linearRampToValueAtTime(0.55, now + 0.45);
  doorGain.connect(getMasterOutput(ctx));

  const nodes = [];
  const timers = [];
  let stopped = false;

  const startLoopFromBuffer = buffer => {
    if (stopped || !soundEnabled) return;
    if (buffer) {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(doorGain);
      src.start();
      nodes.push(src);
    } else {
      const built = BUILDERS[theme](ctx, doorGain);
      nodes.push(...built.nodes);
      timers.push(...built.timers);
    }
  };

  if (decodedBuffers.has(theme)) {
    startLoopFromBuffer(decodedBuffers.get(theme));
  } else {
    loadSoundBuffer(theme).then(startLoopFromBuffer);
  }

  activeDoor = {
    theme,
    masterGain: doorGain,
    stop() {
      stopped = true;
      timers.forEach(id => {
        clearTimeout(id);
        clearInterval(id);
      });
      try {
        const stopAt = ctx.currentTime;
        doorGain.gain.cancelScheduledValues(stopAt);
        doorGain.gain.setValueAtTime(Math.max(doorGain.gain.value, 0.0001), stopAt);
        doorGain.gain.exponentialRampToValueAtTime(0.0001, stopAt + 0.25);
      } catch {
        // Ignore ramp errors if context closed.
      }
      setTimeout(() => {
        nodes.forEach(node => {
          try {
            node.stop();
          } catch {
            // Already stopped.
          }
          try {
            node.disconnect();
          } catch {
            // Already disconnected.
          }
        });
        try {
          doorGain.disconnect();
        } catch {
          // Already disconnected.
        }
      }, 280);
    }
  };
}

export function stopDoorAmbience() {
  if (!activeDoor) return;
  const current = activeDoor;
  activeDoor = null;
  current.stop();
  activeCave?.setDucked(false);
}

/**
 * Plays a one-shot cinematic transition sound when stepping through a doorway.
 * Layers subtle door-creak / stone-movement assets with theme-specific cues.
 */
export function playDoorTransitionSound(theme) {
  if (!soundEnabled || !hasUserInteracted) return;
  const ctx = ensureAudioContext();
  if (!ctx || ctx.state !== "running") return;

  if (theme === "final") {
    playStoneMovementSound(0.32);
  } else {
    playBufferOneShot("doorCreak", 0.24, null);
  }

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(0.42, now + 0.08);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
  master.connect(getMasterOutput(ctx));

  if (theme === "ship") {
    const clang = ctx.createOscillator();
    clang.type = "sawtooth";
    clang.frequency.setValueAtTime(165, now);
    clang.frequency.exponentialRampToValueAtTime(64, now + 0.55);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 340;
    bp.Q.value = 6;
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.45, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    clang.connect(bp);
    bp.connect(cGain);
    cGain.connect(master);
    clang.start(now);
    clang.stop(now + 0.7);

    const rush = createLoopingNoise(ctx);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(160, now);
    lp.frequency.exponentialRampToValueAtTime(620, now + 0.7);
    lp.frequency.exponentialRampToValueAtTime(140, now + 1.3);
    rush.connect(lp);
    lp.connect(master);
    rush.start(now);
    rush.stop(now + 1.35);
  } else if (theme === "hospital") {
    const whoosh = createLoopingNoise(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(320, now);
    bp.frequency.exponentialRampToValueAtTime(980, now + 0.45);
    bp.frequency.exponentialRampToValueAtTime(260, now + 1.1);
    bp.Q.value = 1.6;
    whoosh.connect(bp);
    bp.connect(master);
    whoosh.start(now);
    whoosh.stop(now + 1.2);

    [240, 482].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      const g = ctx.createGain();
      g.gain.value = idx === 0 ? 0.14 : 0.08;
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 1.25);
    });
  } else if (theme === "library") {
    const notes = [220, 277.18, 329.63, 440, 554.37];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      const start = now + idx * 0.06;
      osc.frequency.setValueAtTime(freq, start);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.11, start + 0.16);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 1.05);
      osc.connect(g);
      g.connect(master);
      osc.start(start);
      osc.stop(start + 1.1);
    });
  } else if (theme === "train") {
    const hiss = createLoopingNoise(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(1400, now);
    hp.frequency.exponentialRampToValueAtTime(600, now + 0.65);
    const hGain = ctx.createGain();
    hGain.gain.setValueAtTime(0.32, now);
    hGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    hiss.connect(hp);
    hp.connect(hGain);
    hGain.connect(master);
    hiss.start(now);
    hiss.stop(now + 0.75);

    [233.08, 311.13, 369.99].forEach(freq => {
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + 0.08);
      osc.frequency.linearRampToValueAtTime(freq * 1.015, now + 1.2);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 740;
      const g = ctx.createGain();
      g.gain.value = 0.12;
      osc.connect(lp);
      lp.connect(g);
      g.connect(master);
      osc.start(now + 0.08);
      osc.stop(now + 1.25);
    });
  } else {
    [146.83, 220, 293.66, 440].forEach(freq => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      const g = ctx.createGain();
      g.gain.value = 0.11;
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + 1.3);
    });
  }

  setTimeout(() => {
    try {
      master.disconnect();
    } catch {
      // Already disconnected.
    }
  }, 1500);
}

/**
 * Plays the multi-stage cinematic audio for the Fifth Door unlocking sequence:
 * 0.0s: deep subterranean cave rumble
 * 0.6s: four-colour harmonic convergence shimmer
 * 2.2s: heavy ancient stone grinding open + silver chord bloom
 */
export function playFinalUnlockSequenceSound() {
  if (!soundEnabled || !hasUserInteracted) return;
  const ctx = ensureAudioContext();
  if (!ctx || ctx.state !== "running") return;

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(0.45, now + 0.35);
  master.gain.setValueAtTime(0.45, now + 3.1);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 4.1);
  master.connect(getMasterOutput(ctx));

  const rumbleNoise = createLoopingNoise(ctx);
  const rumbleLp = ctx.createBiquadFilter();
  rumbleLp.type = "lowpass";
  rumbleLp.frequency.setValueAtTime(95, now);
  rumbleLp.frequency.linearRampToValueAtTime(165, now + 2.2);
  rumbleLp.frequency.exponentialRampToValueAtTime(70, now + 3.9);
  const rumbleGain = ctx.createGain();
  rumbleGain.gain.setValueAtTime(0.001, now);
  rumbleGain.gain.linearRampToValueAtTime(0.42, now + 0.5);
  rumbleGain.gain.linearRampToValueAtTime(0.55, now + 2.4);
  rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + 3.9);
  rumbleNoise.connect(rumbleLp);
  rumbleLp.connect(rumbleGain);
  rumbleGain.connect(master);
  rumbleNoise.start(now);
  rumbleNoise.stop(now + 4.0);

  const sub = ctx.createOscillator();
  sub.type = "sine";
  sub.frequency.setValueAtTime(42, now);
  sub.frequency.linearRampToValueAtTime(54, now + 2.5);
  const subGain = ctx.createGain();
  subGain.gain.value = 0.24;
  sub.connect(subGain);
  subGain.connect(master);
  sub.start(now);
  sub.stop(now + 3.9);

  const streamNotes = [196.0, 246.94, 293.66, 392.0];
  streamNotes.forEach((freq, idx) => {
    const start = now + 0.45 + idx * 0.16;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.linearRampToValueAtTime(freq * 1.005, start + 2.4);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1100;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(0.09, start + 0.9);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 2.9);
    osc.connect(lp);
    lp.connect(g);
    g.connect(master);
    osc.start(start);
    osc.stop(start + 3.0);
  });

  const stoneStart = now + 2.2;
  const stoneNoise = createLoopingNoise(ctx);
  const stoneBp = ctx.createBiquadFilter();
  stoneBp.type = "bandpass";
  stoneBp.frequency.setValueAtTime(210, stoneStart);
  stoneBp.frequency.linearRampToValueAtTime(140, stoneStart + 1.4);
  stoneBp.Q.value = 2.4;
  const stoneGain = ctx.createGain();
  stoneGain.gain.setValueAtTime(0.0001, stoneStart);
  stoneGain.gain.linearRampToValueAtTime(0.38, stoneStart + 0.25);
  stoneGain.gain.exponentialRampToValueAtTime(0.0001, stoneStart + 1.55);
  stoneNoise.connect(stoneBp);
  stoneBp.connect(stoneGain);
  stoneGain.connect(master);
  stoneNoise.start(stoneStart);
  stoneNoise.stop(stoneStart + 1.6);

  setTimeout(() => {
    try {
      master.disconnect();
    } catch {
      // Already disconnected.
    }
  }, 4300);
}

/* ==========================================================================
   Phase 3: Memory-Reactive Scene Ambience & Fragment Audio Cues
   ========================================================================== */

export function startSceneAmbience(theme, { memoryLossRatio = 0 } = {}) {
  const clampedLoss = Math.max(0, Math.min(1, Number(memoryLossRatio) || 0));
  if (BUILDERS[theme]) {
    desiredScene = { theme, memoryLossRatio: clampedLoss };
  }
  if (!soundEnabled || !hasUserInteracted || !BUILDERS[theme]) return;
  const targetCutoff = Math.round(1800 - clampedLoss * 1250);

  if (activeScene && activeScene.theme === theme) {
    try {
      const ctx = ensureAudioContext();
      if (ctx) {
        activeScene.filter.frequency.setTargetAtTime(targetCutoff, ctx.currentTime, 0.35);
      }
    } catch {
      // Ignore filter update errors.
    }
    return;
  }

  stopSceneAmbience({ keepDesired: true });
  const ctx = ensureAudioContext();
  if (!ctx || ctx.state !== "running") return;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = targetCutoff;

  const sceneGain = ctx.createGain();
  const now = ctx.currentTime;
  sceneGain.gain.setValueAtTime(0.0001, now);
  sceneGain.gain.linearRampToValueAtTime(0.16, now + 0.9);

  filter.connect(sceneGain);
  sceneGain.connect(getMasterOutput(ctx));

  const built = BUILDERS[theme](ctx, filter);
  let stopped = false;

  activeScene = {
    theme,
    filter,
    gain: sceneGain,
    stop() {
      if (stopped) return;
      stopped = true;
      (built.timers ?? []).forEach(id => {
        clearTimeout(id);
        clearInterval(id);
      });
      try {
        const t = ctx.currentTime;
        sceneGain.gain.cancelScheduledValues(t);
        sceneGain.gain.setValueAtTime(Math.max(sceneGain.gain.value, 0.0001), t);
        sceneGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      } catch {
        // Ignore ramp errors.
      }
      setTimeout(() => {
        (built.nodes ?? []).forEach(node => {
          try {
            node.stop();
          } catch {
            // Already stopped.
          }
          try {
            node.disconnect();
          } catch {
            // Already disconnected.
          }
        });
        try {
          filter.disconnect();
          sceneGain.disconnect();
        } catch {
          // Already disconnected.
        }
      }, 380);
    }
  };
}

export function stopSceneAmbience({ keepDesired = false } = {}) {
  if (!keepDesired) {
    desiredScene = null;
  }
  if (!activeScene) return;
  const current = activeScene;
  activeScene = null;
  current.stop();
}

export function playFragmentAudioCue(kind = "recording", { memoryAltered = false } = {}) {
  if (!soundEnabled || !hasUserInteracted) return;
  const ctx = ensureAudioContext();
  if (!ctx || ctx.state !== "running") return;

  const now = ctx.currentTime;
  const output = getMasterOutput(ctx);
  const detuneFactor = memoryAltered ? 0.96 : 1;

  const chords = {
    recording: [293.66, 440.0],
    letter: [261.63, 329.63, 392.0],
    flashback: [220.0, 277.18, 329.63, 440.0]
  };
  const notes = chords[kind] ?? chords.recording;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = memoryAltered ? 620 : 1450;
  filter.connect(output);

  notes.forEach((freq, idx) => {
    const start = now + idx * 0.09;
    const osc = ctx.createOscillator();
    osc.type = kind === "recording" ? "triangle" : "sine";
    osc.frequency.setValueAtTime(freq * detuneFactor, start);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(0.075, start + 0.08);
    env.gain.exponentialRampToValueAtTime(0.0001, start + 1.1);

    osc.connect(env);
    env.connect(filter);
    osc.start(start);
    osc.stop(start + 1.15);
  });
}

export function playMemoryShiftChime() {
  if (!soundEnabled || !hasUserInteracted) return;
  const ctx = ensureAudioContext();
  if (!ctx || ctx.state !== "running") return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(196, now);
  osc.frequency.exponentialRampToValueAtTime(146.83, now + 0.8);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(0.09, now + 0.06);
  env.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);

  osc.connect(env);
  env.connect(getMasterOutput(ctx));
  osc.start(now);
  osc.stop(now + 1.0);
}

/* ==========================================================================
   Phase 4: Subtle UI Interaction Cues & Ending Chords
   ========================================================================== */

export function playUiInteractionSound(kind = "inspect") {
  if (!soundEnabled || !hasUserInteracted) return;
  const ctx = ensureAudioContext();
  if (!ctx || ctx.state !== "running") return;

  const now = ctx.currentTime;
  const output = getMasterOutput(ctx);

  if (kind === "clue") {
    [392.0, 523.25].forEach((freq, idx) => {
      const start = now + idx * 0.07;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.06, start + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
      osc.connect(env);
      env.connect(output);
      osc.start(start);
      osc.stop(start + 0.6);
    });
    return;
  }

  if (kind === "puzzleSolved") {
    [293.66, 369.99, 440.0].forEach((freq, idx) => {
      const start = now + idx * 0.085;
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 1200;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.07, start + 0.03);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.85);
      osc.connect(lp);
      lp.connect(env);
      env.connect(output);
      osc.start(start);
      osc.stop(start + 0.9);
    });
    return;
  }

  if (kind === "puzzleWrong") {
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(155, now);
    osc.frequency.exponentialRampToValueAtTime(118, now + 0.22);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.065, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    osc.connect(env);
    env.connect(output);
    osc.start(now);
    osc.stop(now + 0.28);
    return;
  }

  if (kind === "noteSeal") {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.16);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.08, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    osc.connect(env);
    env.connect(output);
    osc.start(now);
    osc.stop(now + 0.24);
    return;
  }

  if (kind === "dialogue") {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.12);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.038, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(env);
    env.connect(output);
    osc.start(now);
    osc.stop(now + 0.18);
    return;
  }

  // Default subtle tactile inspection / UI tap.
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(420, now);
  osc.frequency.exponentialRampToValueAtTime(260, now + 0.065);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(0.036, now + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
  osc.connect(env);
  env.connect(output);
  osc.start(now);
  osc.stop(now + 0.09);
}

export function playEndingChord(endingId = "keep") {
  if (!soundEnabled || !hasUserInteracted) return;
  const ctx = ensureAudioContext();
  if (!ctx || ctx.state !== "running") return;

  const now = ctx.currentTime;
  const output = getMasterOutput(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = endingId === "fade" ? 560 : 1280;
  filter.connect(output);

  const chordMap = {
    awakening: [220.0, 277.18, 329.63, 440.0, 554.37],
    secret: [220.0, 293.66, 329.63, 440.0],
    keep: [220.0, 277.18, 329.63, 440.0],
    letgo: [293.66, 392.0, 440.0, 587.33],
    fade: [146.83, 174.61, 220.0]
  };
  const freqs = chordMap[endingId] ?? chordMap.keep;

  freqs.forEach((freq, idx) => {
    const start = now + idx * 0.14;
    const osc = ctx.createOscillator();
    osc.type = endingId === "fade" ? "sine" : "triangle";
    osc.frequency.setValueAtTime(freq, start);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(0.055, start + 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, start + 3.2);
    osc.connect(env);
    env.connect(filter);
    osc.start(start);
    osc.stop(start + 3.3);
  });
}
