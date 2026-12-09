/**
 * Procedural Web Audio ambient soundscapes for the Four Ancient Doors.
 * Synthesizes subtle, low-volume atmospheric audio per doorway on hover/focus:
 * - ship: distant waves, soft metallic creaking, underwater rumble
 * - hospital: distant clock tick-tock, quiet institutional fluorescent hum
 * - library: gentle page turns, warm magical harmonic hum
 * - train: distant haunting train whistle, subtle railway track ambience
 *
 * Pure UI/effects module: never touches game state or DOM structure.
 */

const SOUND_PREF_KEY = "lastNote:doorAudio:v1";

let audioCtx = null;
let noiseBuffer = null;
let activeDoor = null; // { theme, masterGain, stop() }
let soundEnabled = loadSoundPreference();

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

function ensureAudioContext() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;

  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }

  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }

  return audioCtx;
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

function buildShipSoundscape(ctx, output) {
  const nodes = [];
  const timers = [];

  // 1. Distant ocean waves (slowly swelling lowpass noise)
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

  // 2. Subtle underwater low rumble
  const subOsc = ctx.createOscillator();
  subOsc.type = "sine";
  subOsc.frequency.value = 54;
  const subGain = ctx.createGain();
  subGain.gain.value = 0.11;
  subOsc.connect(subGain);
  subGain.connect(output);
  subOsc.start();
  nodes.push(subOsc);

  // 3. Soft metallic creaking bursts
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

  // 1. Quiet atmospheric corridor & fluorescent hum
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

  // 2. Distant muffled clock tick-tock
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

  // 1. Subtle warm magical harmonic hum (A3 + E4 + A4 soft pad)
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

  // Gentle shimmer LFO on a high airy sine
  const shimmerOsc = ctx.createOscillator();
  shimmerOsc.type = "sine";
  shimmerOsc.frequency.value = 659.25;
  const shimmerGain = ctx.createGain();
  shimmerGain.gain.value = 0.012;
  shimmerOsc.connect(shimmerGain);
  shimmerGain.connect(output);
  shimmerOsc.start();
  nodes.push(shimmerOsc);

  // 2. Soft pages turning (delicate high-passed filtered noise rustle)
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

  // 1. Subtle railway ambience (low rumble + rhythmic muted clack)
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

  // 2. Distant eerie train whistle (muted minor chord horn)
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

const BUILDERS = {
  ship: buildShipSoundscape,
  hospital: buildHospitalSoundscape,
  library: buildLibrarySoundscape,
  train: buildTrainSoundscape
};

export function isDoorAudioEnabled() {
  return soundEnabled;
}

export function setDoorAudioEnabled(enabled) {
  soundEnabled = Boolean(enabled);
  saveSoundPreference(soundEnabled);
  if (!soundEnabled) {
    stopDoorAmbience();
  } else {
    ensureAudioContext();
  }
  return soundEnabled;
}

export function unlockDoorAudio() {
  if (!soundEnabled) return;
  ensureAudioContext();
}

export function startDoorAmbience(theme) {
  if (!soundEnabled || !BUILDERS[theme]) return;
  if (activeDoor?.theme === theme) return;

  stopDoorAmbience();

  const ctx = ensureAudioContext();
  if (!ctx || ctx.state !== "running") return;

  const masterGain = ctx.createGain();
  const now = ctx.currentTime;
  masterGain.gain.setValueAtTime(0.0001, now);
  masterGain.gain.linearRampToValueAtTime(0.55, now + 0.45);
  masterGain.connect(ctx.destination);

  const { nodes, timers } = BUILDERS[theme](ctx, masterGain);

  activeDoor = {
    theme,
    masterGain,
    stop() {
      timers.forEach(id => {
        clearTimeout(id);
        clearInterval(id);
      });
      try {
        const stopAt = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(stopAt);
        masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), stopAt);
        masterGain.gain.exponentialRampToValueAtTime(0.0001, stopAt + 0.25);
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
          masterGain.disconnect();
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
}

/**
 * Plays a one-shot cinematic transition sound when stepping through a doorway.
 * Self-cleans all audio nodes after completion.
 */
export function playDoorTransitionSound(theme) {
  if (!soundEnabled) return;
  const ctx = ensureAudioContext();
  if (!ctx || ctx.state !== "running") return;

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(0.42, now + 0.08);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
  master.connect(ctx.destination);

  if (theme === "ship") {
    // Heavy steel bulkhead unlatch + deep ocean sub-swell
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
    // Swinging door air whoosh + eerie pale fluorescent resonance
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
    // Ancient oak door opening + warm ascending antique-gold harmonic shimmer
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
    // Pneumatic carriage door hiss + dusk violet chord swell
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
    // Final sanctum: deep ethereal stone unsealing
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
  if (!soundEnabled) return;
  const ctx = ensureAudioContext();
  if (!ctx || ctx.state !== "running") return;

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(0.45, now + 0.35);
  master.gain.setValueAtTime(0.45, now + 3.1);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 4.1);
  master.connect(ctx.destination);

  // 1. Deep subterranean cave rumble (brown/pink noise through lowpass + sub-bass)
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

  // 2. Four converging light-stream harmonics (one per memory door)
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

  // 3. Heavy stone slabs parting + silver-white resonance at 2.2s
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
