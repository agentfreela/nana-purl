const noise = (ctx) => {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 7;
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 16807) % 2147483647;
    data[i] = (seed / 2147483647) * 2 - 1;
  }
  return buffer;
};

function tone(ctx, out, { at, hz, to = hz, long, loud, shape = "sine", rise = 0.002 }) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = shape;
  osc.frequency.setValueAtTime(hz, at);
  if (to !== hz) osc.frequency.exponentialRampToValueAtTime(to, at + long);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(loud, at + rise);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + long);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + long + 0.02);
}

function hiss(ctx, out, hush, { at, hz, to = hz, q = 1, long, loud, type = "bandpass", from = 0 }) {
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = hush;
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(hz, at);
  if (to !== hz) filter.frequency.exponentialRampToValueAtTime(to, at + long);
  gain.gain.setValueAtTime(loud, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + long);
  source.connect(filter).connect(gain).connect(out);
  source.start(at, from, long + 0.02);
}

const NOTE = { G3: 196, A3: 220, B3: 246.9, C4: 261.6, D4: 293.7, E4: 329.6, F4: 349.2, G4: 392, A4: 440, B4: 493.9, C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G5: 784 };
const JINGLE = "E5 1 E5 1 E5 2 E5 1 E5 1 E5 2 E5 1 G5 1 C5 1.5 D5 .5 E5 4 F5 1 F5 1 F5 1.5 F5 .5 F5 1 E5 1 E5 1 E5 .5 E5 .5 E5 1 D5 1 D5 1 E5 1 D5 2 G5 2 E5 1 E5 1 E5 2 E5 1 E5 1 E5 2 E5 1 G5 1 C5 1.5 D5 .5 E5 4 F5 1 F5 1 F5 1.5 F5 .5 F5 1 E5 1 E5 1 E5 .5 E5 .5 G5 1 G5 1 F5 1 D5 1 C5 4".split(" ");
const CHORDS = "C C C C F C G G C C C C F C G C".split(" ");
const OOMPAH = { C: ["C4", "E4", "G4"], F: ["A3", "F4", "C5"], G: ["G3", "D4", "B4"] };
export const BEAT = 0.29;

export const SOUNDS = {
  clack(ctx, out, hush, at, { n = 0 } = {}) {
    const hz = [1580, 1830, 1690, 1940][n % 4];
    tone(ctx, out, { at, hz, long: 0.04, loud: 0.04, shape: "triangle" });
    tone(ctx, out, { at: at + 0.032, hz: hz * 1.31, long: 0.026, loud: 0.02, shape: "sine" });
    hiss(ctx, out, hush, { at, hz: 2500, q: 1.2, long: 0.02, loud: 0.085, from: (n % 9) * 0.05 });
  },
  press(ctx, out, hush, at) {
    tone(ctx, out, { at, hz: 210, to: 96, long: 0.11, loud: 0.2 });
    hiss(ctx, out, hush, { at, hz: 900, q: 0.8, long: 0.04, loud: 0.08 });
  },
  drop(ctx, out, hush, at, { n = 0 } = {}) {
    const hz = [620, 190, 330, 260, 150][n % 5];
    tone(ctx, out, { at, hz, to: hz * 0.6, long: 0.09, loud: 0.13 });
    hiss(ctx, out, hush, { at, hz: n === 1 ? 700 : 1500, q: 0.8, long: 0.05, loud: 0.07, from: n * 0.07 });
    if (n === 3) for (const [k, high] of [3120, 4210, 3650].entries()) tone(ctx, out, { at: at + k * 0.045, hz: high, long: 0.16, loud: 0.012 });
    if (n === 4) for (const high of [1318, 1976]) tone(ctx, out, { at: at + 0.02, hz: high, long: 0.7, loud: 0.022 });
  },
  alarm(ctx, out, hush, at) {
    for (let k = 0; k < 26; k++) for (const [hz, loud] of [[k % 2 ? 1175 : 988, 0.026], [k % 2 ? 2480 : 2090, 0.007]]) tone(ctx, out, { at: at + k * 0.042, hz, long: 0.12, loud: loud * Math.min(1, 0.3 + k * 0.08) });
  },
  rip(ctx, out, hush, at, { n = 0 } = {}) {
    hiss(ctx, out, hush, { at, hz: 700 + (n % 5) * 90, to: 2300, q: 2.4, long: 0.06, loud: 0.13, from: (n % 11) * 0.04 });
  },
  bells(ctx, out, hush, at) {
    for (const [k, hz] of [5230, 6120, 6890, 7540].entries()) tone(ctx, out, { at: at + k * 0.004, hz, long: 0.12, loud: 0.011 });
    hiss(ctx, out, hush, { at, hz: 7000, type: "highpass", long: 0.07, loud: 0.028 });
  },
  purr(ctx, out, hush, at) {
    for (let k = 0; k < 34; k++) hiss(ctx, out, hush, { at: at + k * 0.041, hz: 170, q: 1.2, long: 0.036, loud: 0.34 * Math.sin((k / 34) * Math.PI), from: (k % 9) * 0.05 });
  },
  tada(ctx, out, hush, at) {
    ["C5", "E5", "G5"].forEach((n, k) => music(ctx, out, at + k * 0.09, NOTE[n], 0.8, 0.09));
  },
  tune(ctx, out, hush, at) {
    let when = at;
    for (let i = 0; i < JINGLE.length; i += 2) {
      music(ctx, out, when, NOTE[JINGLE[i]], 0.9, 0.1);
      when += Number(JINGLE[i + 1]) * BEAT;
    }
    for (let b = 0; b < 64; b++) {
      const chord = OOMPAH[CHORDS[b >> 2]];
      if (b % 2 === 0) tone(ctx, out, { at: at + b * BEAT, hz: NOTE[chord[0]] / 2, long: 0.22, loud: 0.1, shape: "triangle" });
      else for (const n of chord.slice(1)) tone(ctx, out, { at: at + b * BEAT, hz: NOTE[n], long: 0.13, loud: 0.026, shape: "triangle" });
      SOUNDS.bells(ctx, out, hush, at + b * BEAT);
    }
  },
};
export const TUNE_LONG = 64 * BEAT;

function music(ctx, out, at, hz, long, loud) {
  for (const [ratio, level, fade] of [[1, 1, 1], [3.01, 0.32, 0.5], [6.2, 0.12, 0.22]]) tone(ctx, out, { at, hz: hz * ratio, long: long * fade, loud: loud * level });
}

export function createBand(log) {
  let ctx = null;
  let out = null;
  let hush = null;
  let on = false;
  const open = () => {
    if (ctx) return;
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = 0.9;
    out.connect(ctx.destination);
    hush = noise(ctx);
  };
  return {
    get on() {
      return on;
    },
    enable() {
      on = true;
      if (!log) open();
    },
    play(name, options) {
      if (log) return void log(name, options);
      if (!on) return;
      open();
      if (ctx.state === "suspended") ctx.resume();
      SOUNDS[name](ctx, out, hush, ctx.currentTime + 0.01, options);
    },
    stop() {
      if (!ctx) return;
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
      const old = ctx;
      ctx = null;
      setTimeout(() => old.close(), 200);
    },
  };
}

export async function record(events, seconds, rate = 48000) {
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate);
  const out = ctx.createGain();
  out.gain.value = 0.9;
  out.connect(ctx.destination);
  const hush = noise(ctx);
  for (const { at, name, options } of events) if (at < seconds) SOUNDS[name](ctx, out, hush, at, options);
  return ctx.startRendering();
}
