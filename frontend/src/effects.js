// Little sound effects (made with code, no audio files) and confetti.

let ctx = null;
let muted = false;
try {
  muted = localStorage.getItem("lob-muted") === "1";
} catch {
  /* ignore */
}

export const isMuted = () => muted;
export function setMuted(m) {
  muted = m;
  try {
    localStorage.setItem("lob-muted", m ? "1" : "0");
  } catch {
    /* ignore */
  }
  if (m) {
    stopMusic();
    song?.pause();
    window.speechSynthesis?.cancel();
  } else if (song) {
    song.play().catch(() => {});
  } else {
    startMusic(currentStyle);
  }
}

function audio() {
  if (muted) return null;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, start, dur, type = "sine", vol = 0.12, slideTo) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + start;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  tick: () => tone(1400, 0, 0.03, "square", 0.04),
  pop: () => tone(500, 0, 0.12, "sine", 0.15, 900),
  click: () => tone(700, 0, 0.06, "triangle", 0.1),
  whoosh: () => tone(200, 0, 0.35, "sawtooth", 0.03, 900),
  tada: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.35, "triangle", 0.12)),
  soft: () => [392, 330].forEach((f, i) => tone(f, i * 0.12, 0.3, "sine", 0.1)),
};

/* ---------- Stella's voice: accent and greeting based on the country ---------- */

// English accents the browser may have, per country (best first).
const EN_ACCENT = {
  IN: ["en-IN"], PK: ["en-IN"], BD: ["en-IN"], LK: ["en-IN"], NP: ["en-IN"],
  NG: ["en-NG", "en-GH", "en-ZA"], GH: ["en-GH", "en-NG", "en-ZA"], LR: ["en-NG", "en-GH"], SL: ["en-NG", "en-GH"],
  KE: ["en-KE", "en-TZ", "en-ZA"], TZ: ["en-TZ", "en-KE"], UG: ["en-UG", "en-KE"], RW: ["en-KE"],
  ZA: ["en-ZA"], ZW: ["en-ZA"], ZM: ["en-ZA"], BW: ["en-ZA"], NA: ["en-ZA"], MW: ["en-ZA", "en-KE"],
  GB: ["en-GB"], IE: ["en-IE", "en-GB"], AU: ["en-AU"], NZ: ["en-NZ", "en-AU"], SG: ["en-SG"], MY: ["en-SG"],
  PH: ["en-PH"], CA: ["en-CA", "en-US"], US: ["en-US"], JM: ["en-JM", "en-GB"],
};
// Languages written in the Latin alphabet: their voices read English well enough to give a natural accent
const ACCENT_FROM_NATIVE = new Set(["es", "pt", "fr", "de", "it", "nl", "pl", "tr", "id", "ms", "ro", "cs", "sk", "hu", "sv", "nb", "da", "fi", "hr", "vi", "sw", "fil"]);

const normLang = (l = "") => l.replace("_", "-").toLowerCase();
const allVoices = () => window.speechSynthesis?.getVoices() || [];
function findVoice(langs) {
  const voices = allVoices();
  for (const lang of langs) {
    const want = lang.toLowerCase();
    const match = voices.filter((v) => normLang(v.lang) === want || normLang(v.lang).startsWith(`${want}-`) || (want.length === 2 && normLang(v.lang).split("-")[0] === want));
    if (match.length) return match.find((v) => v.localService) || match[0];
  }
  return null;
}
function defaultVoice() {
  const english = allVoices().filter((v) => normLang(v.lang).startsWith("en"));
  const favorites = ["Samantha", "Karen", "Moira", "Tessa", "Google US English", "Microsoft Aria", "Microsoft Jenny"];
  return favorites.map((n) => english.find((v) => v.name.includes(n))).find(Boolean) || english[0] || null;
}

let lineVoice = null; // the accent Stella uses for her lines
let greetVoice = null; // the voice for the local hello
let greeting = "";
let greetSpoken = ""; // what is actually spoken for the hello (may be a phonetic spelling)

if (typeof window !== "undefined" && window.speechSynthesis) {
  lineVoice = defaultVoice();
  window.speechSynthesis.onvoiceschanged = () => {
    if (!lineVoice) lineVoice = defaultVoice();
  };
}

// Pick Stella's accent for a country and the voice for her hello in the chosen language.
// language = { name, tts, greeting } from languages.js. Returns the hello text.
export function setCountryVoice(country, language) {
  const iso2 = country?.iso2 || "";
  const lang = language?.tts || "";
  const base = lang.split("-")[0];
  const native = lang ? findVoice([lang, base]) : null;
  if (lang.startsWith("en-")) lineVoice = findVoice([lang, ...(EN_ACCENT[iso2] || [])]) || defaultVoice();
  else if (EN_ACCENT[iso2] && !(native && ACCENT_FROM_NATIVE.has(base))) lineVoice = findVoice(EN_ACCENT[iso2]) || defaultVoice();
  else if (native && ACCENT_FROM_NATIVE.has(base)) lineVoice = native;
  else if (country?.region === "South Asia") lineVoice = findVoice(["en-IN"]) || defaultVoice();
  else if (country?.region === "Sub-Saharan Africa") lineVoice = findVoice(["en-NG", "en-KE", "en-ZA", "en-GH"]) || defaultVoice();
  else lineVoice = defaultVoice();
  greeting = language?.greeting || "";
  // Best: this device has a voice for the language, so the hello is said like a native speaker.
  // Otherwise Stella sounds it out from a phonetic spelling (or reads Latin-alphabet hellos as written).
  const latin = /^[\p{Script=Latin}\p{P}\p{M}\s]+$/u.test(greeting);
  if (native) {
    greetVoice = native;
    greetSpoken = greeting;
  } else {
    greetVoice = lineVoice;
    greetSpoken = language?.say || (latin ? greeting : "");
  }
  return greeting;
}

const cleanForSpeech = (text) => text.replace(/\p{Extended_Pictographic}|️|‍/gu, "").replace(/\s+/g, " ").trim();

function say(text, voice, interrupt, { pitch = 1.35, rate = 1.0 } = {}) {
  if (muted || !text || !window.speechSynthesis) return;
  const clean = cleanForSpeech(text);
  if (!clean) return;
  if (interrupt) window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(clean);
  if (voice) {
    u.voice = voice;
    u.lang = voice.lang;
  }
  u.onstart = () => duck(true);
  // When a line ends, only turn the music back up if Stella isn't already saying the next one
  const done = () => setTimeout(() => !window.speechSynthesis.speaking && duck(false), 120);
  u.onend = done;
  u.onerror = done;
  u.pitch = pitch; // Stella is a little higher: cartoon bird energy
  u.rate = rate;
  u.volume = 0.95;
  window.speechSynthesis.speak(u);
}

export function speak(text) {
  say(text, lineVoice, true);
}

// Other characters talk too (your crush, the interviewer), in a different voice from Stella's.
const MALE_NAMES = /daniel|alex|fred|rishi|aaron|arthur|tom|ralph|reed|rocko|eddy|grandpa|oliver|thomas|jorge|diego|juan|luca|male|guy|david|mark|george|james|lee|nicolas|thomas/i;
const FEMALE_NAMES = /samantha|karen|moira|tessa|veena|fiona|victoria|allison|ava|susan|zoe|flo|sandy|shelley|female|zira|aria|jenny|kate|serena|amelie|anna|paulina|monica|luciana|lekha|sara|joana|alice|ellen|melina|yuna|ting/i;

function characterVoice(gender) {
  const stella = lineVoice;
  const lang = normLang(stella?.lang || "en-US");
  const base = lang.split("-")[0];
  const names = gender === "boy" ? MALE_NAMES : FEMALE_NAMES;
  const pool = allVoices().filter((v) => v !== stella);
  return (
    pool.find((v) => normLang(v.lang) === lang && names.test(v.name)) ||
    pool.find((v) => normLang(v.lang).split("-")[0] === base && names.test(v.name)) ||
    pool.find((v) => normLang(v.lang) === lang) ||
    pool.find((v) => normLang(v.lang).startsWith("en") && names.test(v.name)) ||
    stella
  );
}

export function speakAs(text, { gender = "girl", role = "crush" } = {}) {
  const voice = characterVoice(gender);
  const same = voice === lineVoice; // no other voice on this device: change the pitch so it still sounds different
  const pitch = role === "boss" ? (same ? 0.8 : 0.95) : gender === "boy" ? (same ? 0.75 : 0.95) : same ? 1.1 : 1.15;
  say(text, voice, true, { pitch, rate: role === "boss" ? 0.95 : 1.05 });
}

// The reveal: hello in the local language (if the browser has that voice), then the line in the accent.
export function speakWithGreeting(text) {
  if (greetSpoken && greetVoice) {
    say(greetSpoken, greetVoice, true);
    say(text, lineVoice, false);
  } else {
    say(text, lineVoice, true);
  }
}

/* ---------- Background music: original loops in the style of each region ----------
   (Real popular songs are copyrighted, so these tunes are written for this game.) */

const STYLES = {
  pop: {
    bpm: 112, mel: "triangle", melDecay: 0.22,
    melody: [
      [72, 0, 76, 0, 79, 0, 76, 0, 72, 0, 76, 0, 79, 0, 76, 0], [74, 0, 77, 0, 81, 0, 77, 0, 74, 0, 77, 0, 81, 0, 77, 0],
      [76, 0, 79, 0, 84, 0, 79, 0, 76, 0, 79, 0, 84, 0, 79, 0], [77, 0, 76, 0, 74, 0, 72, 0, 71, 0, 72, 0, 74, 0, 0, 0],
    ],
    bass: [48, 50, 48, 43], bassSteps: [0, 4, 8, 12],
    drums: { kick: "x.......x.......", hat: "..x...x...x...x." },
  },
  southAsia: {
    bpm: 96, mel: "sawtooth", melDecay: 0.35, filter: 1800,
    melody: [
      [60, 0, 0, 0, 61, 0, 64, 0, 65, 0, 67, 0, 0, 0, 65, 0], [67, 0, 68, 0, 67, 0, 65, 0, 64, 0, 0, 0, 61, 0, 60, 0],
      [72, 0, 0, 0, 71, 0, 68, 0, 67, 0, 0, 0, 68, 0, 67, 0], [65, 0, 64, 0, 61, 0, 64, 0, 60, 0, 0, 0, 0, 0, 0, 0],
    ],
    drone: [48, 55],
    drums: { tablaLow: "x.....x.x.....x.", tablaHigh: "..x.x.....x.x..x" },
  },
  africa: {
    bpm: 104, mel: "marimba", melDecay: 0.25,
    melody: [
      [72, 0, 0, 76, 0, 0, 79, 0, 0, 0, 76, 0, 74, 0, 72, 0], [69, 0, 0, 72, 0, 0, 74, 0, 0, 0, 72, 0, 69, 0, 67, 0],
      [72, 0, 0, 76, 0, 0, 79, 0, 81, 0, 79, 0, 76, 0, 74, 0], [76, 0, 74, 0, 72, 0, 69, 0, 72, 0, 0, 0, 0, 0, 0, 0],
    ],
    logdrum: [48, 45, 41, 43], logSteps: [0, 3, 6, 10, 12],
    drums: { kick: "x...x...x...x...", snare: "....x.......x...", hat: "x.xxx.xxx.xxx.xx" },
  },
  latin: {
    bpm: 95, mel: "square", melDecay: 0.18, filter: 2200,
    melody: [
      [69, 0, 72, 0, 76, 0, 72, 0, 74, 0, 72, 0, 71, 0, 69, 0], [72, 0, 76, 0, 77, 0, 76, 0, 74, 0, 72, 0, 71, 0, 0, 0],
      [69, 0, 72, 0, 76, 0, 79, 0, 77, 0, 76, 0, 74, 0, 72, 0], [71, 0, 72, 0, 74, 0, 71, 0, 69, 0, 0, 0, 0, 0, 0, 0],
    ],
    bass: [45, 41, 48, 40], bassSteps: [0, 3, 8, 11],
    drums: { kick: "x...x...x...x...", snare: "...x..x....x..x.", hat: "x.x.x.x.x.x.x.x." },
  },
  eastAsia: {
    bpm: 84, mel: "pluck", melDecay: 0.45,
    melody: [
      [72, 0, 74, 0, 76, 0, 0, 0, 79, 0, 76, 0, 74, 0, 0, 0], [72, 0, 69, 0, 67, 0, 0, 0, 69, 0, 72, 0, 74, 0, 0, 0],
      [76, 0, 79, 0, 81, 0, 0, 0, 79, 0, 76, 0, 79, 0, 0, 0], [74, 0, 72, 0, 69, 0, 72, 0, 72, 0, 0, 0, 0, 0, 0, 0],
    ],
    pads: [[48, 55], [45, 52], [41, 48], [43, 50]],
    drums: { wood: "x.......x...x..." },
  },
  middleEast: {
    bpm: 100, mel: "triangle", melDecay: 0.28,
    melody: [
      [62, 0, 63, 0, 66, 0, 67, 0, 69, 0, 0, 0, 67, 0, 66, 0], [67, 0, 69, 0, 70, 0, 69, 0, 67, 0, 66, 0, 63, 0, 62, 0],
      [74, 0, 0, 0, 72, 0, 70, 0, 69, 0, 0, 0, 70, 0, 69, 0], [67, 0, 66, 0, 63, 0, 66, 0, 62, 0, 0, 0, 0, 0, 0, 0],
    ],
    bass: [50, 50, 50, 50], bassSteps: [0, 6, 8],
    drums: { doum: "x.........x.....", tek: "....x.x.....x.x." },
  },
};

export function styleForRegion(region = "") {
  if (region.startsWith("South Asia")) return "southAsia";
  if (region.startsWith("Sub-Saharan")) return "africa";
  if (region.startsWith("Latin America")) return "latin";
  if (region.startsWith("East Asia")) return "eastAsia";
  if (region.startsWith("Middle East")) return "middleEast";
  return "pop";
}

let music = null;
let noiseBuf = null;
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

function noise(a) {
  if (!noiseBuf) {
    noiseBuf = a.createBuffer(1, a.sampleRate * 0.5, a.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const src = a.createBufferSource();
  src.buffer = noiseBuf;
  return src;
}

function voiceNote(a, out, midi, t, dur, kind, vol, filter) {
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let dest = g;
  if (filter) {
    const f = a.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = filter;
    g.connect(f);
    dest = f;
  }
  dest.connect(out);
  const oscs = kind === "marimba" ? [["sine", 1], ["sine", 4]] : kind === "pluck" ? [["triangle", 1], ["sine", 2]] : [[kind, 1]];
  for (const [type, mult] of oscs) {
    const o = a.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(hz(midi) * mult, t);
    if (kind === "sawtooth") o.frequency.setValueAtTime(hz(midi) * 0.97, t), o.frequency.linearRampToValueAtTime(hz(midi), t + 0.06); // little sitar-like bend
    const og = a.createGain();
    og.gain.value = mult === 1 ? 1 : 0.25;
    o.connect(og).connect(g);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
}

function drum(a, out, kind, t) {
  const g = a.createGain();
  g.connect(out);
  const tone = (f0, f1, dur, vol, type = "sine") => {
    const o = a.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    o.start(t);
    o.stop(t + dur + 0.02);
  };
  const hiss = (cut, dur, vol) => {
    const n = noise(a);
    const f = a.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = cut;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f).connect(g);
    n.start(t);
    n.stop(t + dur + 0.02);
  };
  if (kind === "kick") tone(150, 45, 0.18, 0.9);
  else if (kind === "snare") hiss(1500, 0.12, 0.5);
  else if (kind === "hat") hiss(6500, 0.035, 0.25);
  else if (kind === "tablaLow") tone(130, 75, 0.3, 0.8);
  else if (kind === "tablaHigh") tone(900, 650, 0.09, 0.4, "triangle");
  else if (kind === "wood") tone(1300, 1100, 0.06, 0.35);
  else if (kind === "doum") tone(110, 65, 0.25, 0.9);
  else if (kind === "tek") hiss(3000, 0.05, 0.45);
}

export function startMusic(styleName = "pop") {
  if (muted) return;
  if (music?.style === styleName) return;
  stopMusic();
  const a = audio();
  if (!a) return;
  const st = STYLES[styleName] || STYLES.pop;
  const master = a.createGain();
  master.gain.value = 0.045;
  master.connect(a.destination);
  const sixteenth = 60 / st.bpm / 4;
  let step = 0;
  let t = a.currentTime + 0.1;
  // Notes are scheduled a little ahead of time so the music never stutters.
  const timer = setInterval(() => {
    while (t < a.currentTime + 0.4) {
      const bar = Math.floor(step / 16) % st.melody.length;
      const i = step % 16;
      const n = st.melody[bar][i];
      if (n) voiceNote(a, master, n, t, st.melDecay + 0.1, st.mel, 0.55, st.filter);
      if (st.bass && st.bassSteps.includes(i)) voiceNote(a, master, st.bass[bar], t, 0.28, "square", 0.22, 600);
      if (st.logdrum && st.logSteps.includes(i)) {
        const o = a.createOscillator();
        const g = a.createGain();
        o.frequency.setValueAtTime(hz(st.logdrum[bar]) * 1.5, t);
        o.frequency.exponentialRampToValueAtTime(hz(st.logdrum[bar]), t + 0.08);
        g.gain.setValueAtTime(0.7, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
        o.connect(g).connect(master);
        o.start(t);
        o.stop(t + 0.4);
      }
      if (i === 0 && st.drone) st.drone.forEach((m) => voiceNote(a, master, m, t, sixteenth * 16, "sine", 0.18));
      if (i === 0 && st.pads) st.pads[bar].forEach((m) => voiceNote(a, master, m, t, sixteenth * 16, "sine", 0.12));
      for (const [kind, pattern] of Object.entries(st.drums || {})) if (pattern[i] === "x") drum(a, master, kind, t);
      t += sixteenth;
      step += 1;
    }
  }, 100);
  music = { timer, master, style: styleName };
}

export function stopMusic() {
  if (!music) return;
  clearInterval(music.timer);
  try {
    music.master.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
  } catch {
    /* ignore */
  }
  music = null;
}

/* ---------- A song from the country: Deezer's official 30-second preview, looped ---------- */

let song = null;
const SONG_VOLUME = 0.18; // background level
const SONG_DUCKED = 0.05; // while Stella is talking
let talking = false;

// Turn the music down while Stella talks, and back up when she stops.
function duck(quiet) {
  talking = quiet;
  if (song) fade(song, quiet ? SONG_DUCKED : SONG_VOLUME);
  try {
    if (music) music.master.gain.setTargetAtTime(quiet ? 0.015 : 0.045, ctx.currentTime, 0.15);
  } catch {
    /* ignore */
  }
}
function fade(audio, target) {
  clearInterval(audio._fade);
  audio._fade = setInterval(() => {
    const step = (target - audio.volume) * 0.35;
    if (Math.abs(target - audio.volume) < 0.01) {
      audio.volume = target;
      clearInterval(audio._fade);
    } else {
      audio.volume = Math.min(1, Math.max(0, audio.volume + step));
    }
  }, 40);
}
// One music player for the whole game. Browsers (Safari especially) only allow sound that a tap
// started, so we "unlock" this player during the Be born tap; the song can then start by itself
// a few seconds later when it arrives.
const SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";
let player = null;
let songToken = 0;

export function unlockAudio() {
  audio(); // also wakes up the sound-effects engine during the tap
  if (!player) {
    player = new Audio();
    player.loop = true;
  }
  if (!song) {
    player.src = SILENT;
    player.play().catch(() => {});
  }
}

// onBlocked: the browser still refused to start sound by itself (the player needs one tap).
// onError: the preview link didn't load (for example it expired).
export function playSong(track, { onBlocked, onError } = {}) {
  stopMusic();
  if (!player) {
    player = new Audio();
    player.loop = true;
  }
  const token = ++songToken;
  song = player;
  player.pause();
  player.src = track.preview;
  player.volume = talking ? SONG_DUCKED : SONG_VOLUME;
  player.onerror = () => {
    if (token !== songToken) return; // an old song we already replaced
    console.warn("Song failed to load", { title: track.title, code: player.error?.code });
    onError?.();
  };
  if (!muted) {
    player.play().catch((err) => {
      if (token !== songToken) return;
      console.warn("Song didn't start", err.name);
      if (err.name === "NotAllowedError") onBlocked?.();
    });
  }
  return player;
}

export function resumeSong() {
  return song ? song.play() : Promise.resolve();
}

// The pause/play button on the song bar. Returns true if the song is now playing.
export function toggleSong() {
  if (!song) return false;
  if (song.paused) {
    song.play().catch(() => {});
    return true;
  }
  song.pause();
  return false;
}

export function stopSong() {
  songToken += 1;
  if (!song) return;
  song.pause();
  song.onerror = null;
  song = null;
}

let currentStyle = "pop";
export function playRegionMusic(region) {
  currentStyle = styleForRegion(region);
  startMusic(currentStyle);
}

const COLORS = ["#ffd23f", "#ff6b9a", "#5be0ff", "#8be36b", "#b46bff", "#ff9f43"];

export function confetti(amount = 140) {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.createElement("canvas");
  canvas.className = "confetti";
  document.body.appendChild(canvas);
  const c = canvas.getContext("2d");
  const W = (canvas.width = window.innerWidth);
  const H = (canvas.height = window.innerHeight);
  const parts = Array.from({ length: amount }, () => ({
    x: W / 2 + (Math.random() - 0.5) * 80,
    y: H * 0.35,
    vx: (Math.random() - 0.5) * 14,
    vy: -Math.random() * 14 - 4,
    size: 5 + Math.random() * 7,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    color: COLORS[(Math.random() * COLORS.length) | 0],
  }));
  const start = performance.now();
  function frame(now) {
    c.clearRect(0, 0, W, H);
    for (const p of parts) {
      p.vy += 0.35;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      c.fillStyle = p.color;
      c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      c.restore();
    }
    if (now - start < 3200) requestAnimationFrame(frame);
    else canvas.remove();
  }
  requestAnimationFrame(frame);
}
