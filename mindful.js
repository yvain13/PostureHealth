// Mindfulness: a 5-minute paced breathing session and a 10-minute guided meditation,
// with a daily tracker. Everything is stored on the phone, next to the posture log.
//
// Why these sessions:
// - Breathing: 4-7-8 (Dr Andrew Weil): in through the nose for 4 s, hold for 7 s, out through the mouth for 8 s.
//   About 3 breaths a minute, with an out-breath twice as long as the in-breath. Slow breathing with a longer
//   out-breath felt more relaxing (Van Diest et al. 2014), and 5 minutes a day of structured breathing with holds
//   or a long exhale lowered anxiety (Balban et al. 2023). The long hold can feel like a lot at first, so the
//   session says to take a normal breath whenever it does.
//   Soft generated background music plays under both sessions (see startMusic).
// - Meditation: a common beginner structure: settle, notice the body and sounds, count breaths 1 to 10,
//   scan the body from head to feet, let the mind rest, then come back slowly.
import { keepAwake, allowSleep } from './wakelock.js';
import { mascot } from './mascot.js';

export const MIND_KEY = 'posi-mind-v1';
const PREFS_KEY = 'posi-mind-prefs-v1';
const MIN_LOG = 60; // a session ended early is logged if it lasted at least a minute

// data[iso] = { breath: seconds, med: seconds, n: sessions }
let data = {};
try { data = JSON.parse(localStorage.getItem(MIND_KEY)) || {}; } catch {}
let prefs = { sound: true, voice: true, music: true };
try { prefs = { ...prefs, ...JSON.parse(localStorage.getItem(PREFS_KEY)) }; } catch {}

const persist = () => localStorage.setItem(MIND_KEY, JSON.stringify(data));
export const mindFor = (iso) => data[iso] || {};
export const mindData = () => data;
export function restoreMind(obj) {
  if (obj && typeof obj === 'object') { Object.assign(data, obj); persist(); }
}

// Breathing pattern: [phase, seconds]. 19-second cycle, 16 breaths (just over 5 minutes).
const PATTERN = [['in', 4], ['hold', 7], ['out', 8]];
const CYCLE = PATTERN.reduce((a, [, d]) => a + d, 0);
const BREATHS = 16;
const CUES = { in: 'Breathe in 🌸', hold: 'Hold 🤍', out: 'Breathe out 🍃' };
// A bell for each phase: a little higher to breathe in, lower to breathe out, softest for the hold.
const BELLS = { in: [440, 0.09], hold: [392, 0.05], out: [330, 0.09] };
const PHASE_EMOJI = { Settle: '🪷', Notice: '👂', Count: '🔢', 'Body scan': '🫧', 'Free mind': '☁️', 'Come back': '🌅', Breathe: '🌸', 'Get comfortable': '🪷' };
const SESSIONS = {
  breath: {
    title: 'Breathe', mins: 5, secs: BREATHS * CYCLE, lead: 9, tag: '4-7-8 breathing',
    done: 'Well done. Notice how you feel now.',
    blurb: 'In for 4, hold for 7, out for 8. A soft bell marks each step, with gentle music underneath.',
    how: ['Sit tall with your shoulders soft, or lie down. Rest the tip of your tongue just behind your top teeth.',
      'Breathe in quietly through your nose as the circle grows, hold while it stays full, then breathe out slowly through your mouth as it shrinks.',
      'The hold can feel long at first. If it does, take a normal breath and join in on the next one. Never strain.'],
    script: [
      [0, 'Get comfortable', 'Breathe in through your nose for four, hold for seven, then breathe out slowly through your mouth for eight.'],
      [100, 'Breathe', 'If a hold feels too long, take a normal breath, then join in again.'],
      [60, 'Breathe', 'Let your shoulders drop on every out-breath.'],
      [150, 'Breathe', 'If your mind wanders, gently come back to the breath.'],
      [240, 'Breathe', 'Soften your jaw and your belly.'],
      [285, 'Breathe', 'Last few breaths.'],
    ],
  },
  med: {
    title: 'Meditate', mins: 10, secs: 600, lead: 0, tag: 'Guided basics',
    done: 'Well done. Take this calm with you into the rest of your day.',
    blurb: 'Settle in, count the breath, scan the body, then let the mind be free.',
    how: ['Sit comfortably on a chair or cushion, back tall but not stiff.', 'Follow the prompts. Turn on the voice guide to keep your eyes closed.',
      'Wandering thoughts are normal. Noticing them is the practice.'],
    script: [
      [0, 'Settle', 'Sit comfortably, back tall but not stiff. Rest your hands on your legs.'],
      [20, 'Settle', 'Take three deep breaths. In through the nose, and out through the mouth.'],
      [45, 'Settle', 'Let your eyes gently close, and let the breath find its natural rhythm.'],
      [70, 'Notice', 'Notice the points of contact. Your feet on the floor, your body on the seat.'],
      [100, 'Notice', 'Notice any sounds around you. Let them come and go.'],
      [130, 'Count', 'Begin silently counting the breath. One as you breathe in, two as you breathe out, up to ten. Then start again at one.'],
      [190, 'Count', 'If you lose count, that is fine. Simply start again at one.'],
      [250, 'Count', 'Thoughts will come. Notice them, and come back to the counting.'],
      [300, 'Body scan', 'Let go of the counting. Bring your attention to the top of your head.'],
      [330, 'Body scan', 'Move slowly down to your face. Soften the forehead, the eyes, the jaw.'],
      [365, 'Body scan', 'Now the neck and shoulders. Let the shoulders drop away from your ears.'],
      [400, 'Body scan', 'The arms and hands. Notice warmth, tingling, or nothing at all.'],
      [435, 'Body scan', 'The chest and upper back. Feel them rise and fall with each breath.'],
      [470, 'Body scan', 'The belly and lower back. Let any tightness soften.'],
      [505, 'Body scan', 'The hips and legs, all the way down to your feet.'],
      [540, 'Free mind', 'Now let the mind be completely free. Nothing to do, nowhere to focus.'],
      [575, 'Come back', 'Come back to the feeling of your body on the seat. Wiggle your fingers and toes.'],
      [592, 'Come back', 'When you are ready, gently open your eyes.'],
    ],
  },
};

// ---------- Sound and voice ----------
let ac = null;
function audio() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
// A soft singing-bowl bell: a few inharmonic partials, each a pair of slightly detuned sines
// (the gentle "wah-wah" shimmer of a real bowl), with a quick strike and a long fade.
function bell(freq = 528, vol = 0.1, dur = 5) {
  const a = prefs.sound && audio();
  if (!a) return;
  const t = a.currentTime;
  const out = a.createGain();
  out.gain.value = vol;
  out.connect(a.destination);
  for (const [ratio, amp, decay] of [[1, 1, 1], [2.32, 0.4, 0.7], [4.25, 0.18, 0.45], [6.63, 0.07, 0.3]]) {
    for (const detune of [-0.6, 0.6]) {
      const o = a.createOscillator(), g = a.createGain();
      o.type = 'sine';
      o.frequency.value = freq * ratio + detune * ratio;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(amp / 2, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur * decay);
      o.connect(g).connect(out);
      o.start(t); o.stop(t + dur * decay + 0.05);
    }
  }
}
const chime = () => bell(528, 0.16, 6);

// ---------- Background music ----------
// Generated live, so there are no music files and it never loops audibly: a slow, warm chord pad
// (A minor 9 → F major 7 → C add 9 → G 6, all in the same key as the bells), with now and then a
// soft high note, through a gentle low-pass filter and an echo.
const MUSIC_VOL = 0.05;
const CHORDS = [[45, 52, 59, 60, 64], [41, 48, 57, 60, 64], [48, 55, 62, 64, 67], [43, 50, 59, 62, 64]];
const SPARKLE = [69, 72, 74, 76, 79, 81]; // A minor pentatonic, up high
const CHORD_SECS = 12;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
let music = null;

function playChord() {
  const a = ac, m = music;
  if (!a || !m) return;
  const notes = CHORDS[m.k++ % CHORDS.length], t = a.currentTime, end = t + CHORD_SECS + 6;
  for (const n of notes) {
    for (const [type, detune, amp] of [['triangle', -4, 0.11], ['sine', 4, 0.14]]) {
      const o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.value = hz(n); o.detune.value = detune;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(amp, t + 4);           // slow swell in
      g.gain.setValueAtTime(amp, t + CHORD_SECS);
      g.gain.exponentialRampToValueAtTime(0.0001, end);           // overlaps the next chord
      o.connect(g).connect(m.lp);
      o.start(t); o.stop(end + 0.1);
    }
  }
  // One or two soft high notes somewhere in the chord.
  for (let k = 0; k < 1 + (Math.random() < 0.5); k++) {
    const at = t + 2 + Math.random() * (CHORD_SECS - 4);
    const o = a.createOscillator(), g = a.createGain();
    o.type = 'sine'; o.frequency.value = hz(SPARKLE[Math.floor(Math.random() * SPARKLE.length)]);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.05, at + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 4);
    o.connect(g).connect(m.lp);
    o.start(at); o.stop(at + 4.1);
  }
}

function startMusic() {
  const a = prefs.music && audio();
  if (!a || music) return;
  const t = a.currentTime;
  const master = a.createGain();
  master.gain.setValueAtTime(0.0001, t);
  master.gain.exponentialRampToValueAtTime(MUSIC_VOL, t + 5);
  const lp = a.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 1100; lp.Q.value = 0.4;
  const lfo = a.createOscillator(), lfoAmt = a.createGain(); // the filter slowly opens and closes
  lfo.frequency.value = 0.04; lfoAmt.gain.value = 400;
  lfo.connect(lfoAmt).connect(lp.frequency); lfo.start();
  const delay = a.createDelay(2), fb = a.createGain(), wet = a.createGain();
  delay.delayTime.value = 0.85; fb.gain.value = 0.35; wet.gain.value = 0.45;
  lp.connect(master);
  lp.connect(delay); delay.connect(fb).connect(delay); delay.connect(wet).connect(master);
  master.connect(a.destination);
  music = { master, lp, lfo, k: 0, timer: 0 };
  playChord();
  music.timer = setInterval(playChord, CHORD_SECS * 1000);
}

function stopMusic(fade = 2) {
  const m = music, a = ac;
  if (!m || !a) return;
  music = null;
  clearInterval(m.timer);
  const t = a.currentTime;
  m.master.gain.cancelScheduledValues(t);
  m.master.gain.setValueAtTime(Math.max(m.master.gain.value, 0.0001), t);
  m.master.gain.exponentialRampToValueAtTime(0.0001, t + fade);
  setTimeout(() => { try { m.lfo.stop(); m.master.disconnect(); } catch {} }, fade * 1000 + 200);
}
// Sage's voice: each prompt was recorded once with Kokoro (an open-source neural voice) into
// voice/<hash>.mp3 by scripts/voice.py. The file name is a hash of the text, so if a prompt's wording
// changes and nobody re-records it, that line falls back to the phone's own best voice.
export function voiceId(text) {
  let h = 0x811c9dc5; // FNV-1a, 32-bit
  for (const ch of new TextEncoder().encode(text)) { h ^= ch; h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
const clips = new Map(); // text -> Promise<AudioBuffer | null>
function loadClip(text) {
  if (!clips.has(text)) {
    const a = audio();
    clips.set(text, !a ? Promise.resolve(null) : fetch(`./voice/${voiceId(text)}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
      .then((b) => new Promise((ok, no) => a.decodeAudioData(b, ok, no)))
      .catch(() => null));
  }
  return clips.get(text);
}
function preloadVoice(S) {
  if (!prefs.voice) return;
  for (const [, , text] of S.script) loadClip(text);
  loadClip(S.done);
}
let voiceSrc = null, sayToken = 0;
function hush() {
  sayToken++;
  try { voiceSrc?.stop(); } catch {}
  voiceSrc = null;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}
let bestVoice;
function systemVoice() {
  if (bestVoice !== undefined) return bestVoice;
  const vs = ('speechSynthesis' in window ? speechSynthesis.getVoices() : []).filter((v) => /^en/i.test(v.lang));
  const score = (v) => (/premium/i.test(v.name) ? 4 : /enhanced|neural|natural/i.test(v.name) ? 3 : 0) + (/^(Ava|Zoe|Samantha|Karen|Serena|Kate)/.test(v.name) ? 1 : 0);
  bestVoice = vs.sort((a, b) => score(b) - score(a))[0] || null;
  return bestVoice;
}
if ('speechSynthesis' in window) speechSynthesis.addEventListener?.('voiceschanged', () => { bestVoice = undefined; });
async function say(text) {
  if (!prefs.voice) return;
  hush();
  const token = sayToken;
  const buf = await loadClip(text);
  if (token !== sayToken || !prefs.voice) return; // something newer was said, or the session paused
  const a = audio();
  if (buf && a) {
    const src = a.createBufferSource(), g = a.createGain();
    g.gain.value = 0.9;
    src.buffer = buf;
    src.connect(g).connect(a.destination);
    src.start();
    voiceSrc = src;
    return;
  }
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  const v = systemVoice();
  if (v) u.voice = v; else u.lang = 'en-GB';
  u.rate = 0.9;
  speechSynthesis.speak(u);
}

// ---------- Helpers ----------
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
const ease = (p) => (1 - Math.cos(Math.PI * p)) / 2;
const mins = (sec) => Math.round((sec || 0) / 60);
const calmSage = (size = 100) => mascot('calm', { size });
const happySage = (size = 100) => mascot('happy', { size });

// ---------- Tracker card ----------
let ctx = null; // { root, today, addDays, toast, onChange }

export function initMindful(opts) {
  ctx = opts;
  ctx.root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mind]');
    if (b) openPlayer(b.dataset.mind);
  });
  buildPlayer();
  renderMind();
}

function mindStreak() {
  const { today, addDays } = ctx;
  let d = today, s = 0;
  const did = (iso) => ((mindFor(iso).breath || 0) + (mindFor(iso).med || 0)) >= MIN_LOG;
  if (!did(d)) d = addDays(d, -1);
  while (did(d) && s < 1000) { s++; d = addDays(d, -1); }
  return s;
}

function ring(frac, color, label, value, goal) {
  const r = 26, c = 2 * Math.PI * r, f = Math.min(1, frac);
  return `<div class="mring">
    <svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="${r}" fill="none" stroke="var(--line)" stroke-width="7"/>
      <circle cx="32" cy="32" r="${r}" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round"
        stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/></svg>
    <div class="mring-in">${f >= 1 ? '✓' : value}<small>${f >= 1 ? '' : '/' + goal}</small></div>
    <span>${label}</span></div>`;
}

export function renderMind() {
  const { root, today, addDays } = ctx;
  const t = mindFor(today);
  const week = Array.from({ length: 7 }, (_, k) => addDays(today, k - 6));
  const weekMins = week.reduce((a, d) => a + mins((mindFor(d).breath || 0) + (mindFor(d).med || 0)), 0);
  const L = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  root.innerHTML = `
    <div class="mtop">
      ${ring((t.breath || 0) / SESSIONS.breath.secs, 'var(--m-orange)', 'Breathing', mins(t.breath), 5)}
      ${ring((t.med || 0) / SESSIONS.med.secs, 'var(--m-blue)', 'Meditation', mins(t.med), 10)}
      <div class="mstat"><b>🔥 ${mindStreak()}</b><span>day streak</span><b>${weekMins}</b><span>min this week</span></div>
    </div>
    <div class="mtiles">
      ${['breath', 'med'].map((k) => {
        const S = SESSIONS[k], done = (t[k] || 0) >= S.secs;
        return `<button class="mtile ${k}" data-mind="${k}">
          <span class="mt-art" aria-hidden="true">${k === 'breath' ? '<i></i><i></i><i></i>' : '<i></i><i></i>'}${calmSage(84)}</span>
          ${done ? '<span class="mt-done">✓ Done today</span>' : ''}
          <b>${S.title}</b><span>${S.mins} min · ${S.tag}</span><span class="mt-play">▶</span>
        </button>`;
      }).join('')}
    </div>
    <div class="mweek">${week.map((d) => {
      const m = mindFor(d);
      const dow = new Date(d + 'T12:00:00Z').getUTCDay();
      return `<div class="${d === today ? 'today' : ''}">${L[dow]}
        <i class="${(m.breath || 0) >= SESSIONS.breath.secs ? 'b' : (m.breath || 0) >= MIN_LOG ? 'b half' : ''}"></i>
        <i class="${(m.med || 0) >= SESSIONS.med.secs ? 'm' : (m.med || 0) >= MIN_LOG ? 'm half' : ''}"></i></div>`;
    }).join('')}</div>
    <p class="hint">Orange dot = breathing, blue dot = meditation. Faded dot = a shorter session.</p>`;
}

// ---------- Player ----------
let P = null;   // player element
let run = null; // { kind, S, startAt, acc, said, phase }
let raf = 0;

function buildPlayer() {
  P = document.createElement('div');
  P.className = 'mplayer';
  P.hidden = true;
  P.setAttribute('role', 'dialog');
  P.setAttribute('aria-modal', 'true');
  document.body.appendChild(P);
  P.addEventListener('click', onPlayerClick);
}

const elapsed = () => (run.acc + (run.startAt ? Date.now() - run.startAt : 0)) / 1000;
const sessionTime = () => Math.max(0, elapsed() - run.S.lead);

const floaties = `<div class="mp-floaties" aria-hidden="true"><i>✨</i><i>🌸</i><i>⭐</i><i>🫧</i><i>💛</i><i>✨</i></div>`;
function topBar() {
  return `${floaties}<div class="mp-top">
    <button class="mp-btn" data-p="close" aria-label="Close">✕</button>
    <span class="mp-kicker">${run.S.title} · ${run.S.mins} min</span>
    <button class="mp-btn ${prefs.sound ? '' : 'off'}" data-p="sound" aria-label="Sound">${prefs.sound ? '🔔' : '🔕'}</button>
    <button class="mp-btn ${prefs.voice ? '' : 'off'}" data-p="voice" aria-label="Voice guide">${prefs.voice ? '🗣️' : '🤐'}</button>
    <button class="mp-btn ${prefs.music ? '' : 'off'}" data-p="music" aria-label="Background music">${prefs.music ? '🎵' : '🔇'}</button>
  </div>`;
}

function openPlayer(kind) {
  const S = SESSIONS[kind];
  run = { kind, S, startAt: null, acc: 0, said: -1, phase: '', started: false };
  P.className = `mplayer ${kind}`;
  P.innerHTML = `${topBar()}
    <div class="mp-intro">
      <div class="orb-wrap small"><div class="halo"></div><div class="orb">${calmSage(110)}</div></div>
      <h2>${S.title}</h2>
      <p class="mp-blurb">${S.blurb}</p>
      <ul>${S.how.map((h) => `<li>${h}</li>`).join('')}</ul>
      <button class="mp-start" data-p="start">▶ Begin · ${S.mins} min</button>
    </div>`;
  P.hidden = false;
  document.documentElement.classList.add('noscroll');
}

function startRun() {
  // Play through the speaker even with the ring/silent switch on (Safari 16.4+).
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  audio(); // unlock audio on this tap (iOS needs a user gesture)
  hush();
  preloadVoice(run.S);
  startMusic();
  run.started = true;
  run.startAt = Date.now();
  keepAwake('mindful');
  P.innerHTML = `${topBar()}
    <div class="mp-stage">
      <div class="orb-wrap"><div class="halo h1"></div><div class="halo h2"></div><div class="orb" id="mpOrb">${calmSage(200)}</div></div>
      <div class="mp-cue" id="mpCue"></div>
      <div class="mp-sub" id="mpSub"></div>
      <p class="mp-prompt" id="mpPrompt"></p>
    </div>
    <div class="mp-bottom">
      <div class="mp-bar"><i id="mpBar"></i></div>
      <div class="mp-times"><span id="mpEl">0:00</span><span id="mpLeft"></span></div>
      <button class="mp-play" data-p="pause" id="mpPlay" aria-label="Pause">❚❚</button>
    </div>`;
  chime();
  loop();
}

function loop() {
  cancelAnimationFrame(raf);
  if (!run?.started) return;
  const S = run.S, e = elapsed(), t = sessionTime();
  const q = (id) => P.querySelector('#' + id);
  if (!q('mpOrb')) return;

  // Script prompt (speak each one once; after a long pause in the background, only the latest).
  let idx = -1;
  for (let k = 0; k < S.script.length; k++) if (t >= S.script[k][0]) idx = k;
  if (idx > run.said) {
    run.said = idx;
    say(S.script[idx][2]);
    if (run.kind === 'med' && idx > 0 && S.script[idx][1] !== S.script[idx - 1][1]) chime();
  }
  const [, phaseName, prompt] = S.script[Math.max(0, idx)];
  q('mpPrompt').textContent = prompt;

  let scale, cue, sub;
  if (run.kind === 'breath') {
    if (e < S.lead) {
      scale = 0.55; cue = 'Get ready ✨'; sub = String(Math.ceil(S.lead - e));
    } else {
      // Which phase of the cycle are we in, and how far through it?
      let c = t % CYCLE, k = 0;
      while (c >= PATTERN[k][1]) { c -= PATTERN[k][1]; k++; }
      const [name, dur] = PATTERN[k], p = c / dur;
      scale = name === 'in' ? 0.55 + 0.45 * ease(p) : name === 'hold' ? 1 : name === 'out' ? 1 - 0.45 * ease(p) : 0.55;
      cue = CUES[name];
      const n = Math.min(Math.floor(t / CYCLE) + 1, BREATHS);
      sub = `${Math.ceil(dur - c)} · breath ${n} of ${BREATHS}`;
      const ph = `${Math.floor(t / CYCLE)}-${name}`;
      if (ph !== run.phase && run.startAt) {
        run.phase = ph;
        bell(...BELLS[name]);
      }
    }
  } else {
    scale = 0.9 + 0.05 * Math.sin((t * 2 * Math.PI) / 10);
    cue = `${phaseName} ${PHASE_EMOJI[phaseName] || ''}`;
    sub = '';
  }
  q('mpOrb').style.transform = `scale(${scale.toFixed(4)})`;
  q('mpCue').textContent = run.startAt ? cue : 'Paused 💤';
  q('mpSub').textContent = sub;
  q('mpBar').style.width = `${Math.min(100, (t / S.secs) * 100)}%`;
  q('mpEl').textContent = mmss(t);
  q('mpLeft').textContent = '-' + mmss(Math.max(0, S.secs - t));

  if (t >= S.secs) return finish(S.secs);
  if (run.startAt) raf = requestAnimationFrame(loop);
}

function togglePause() {
  const btn = P.querySelector('#mpPlay');
  if (run.startAt) {
    run.acc += Date.now() - run.startAt; run.startAt = null;
    hush();
    stopMusic(1.5);
    btn.textContent = '▶'; btn.setAttribute('aria-label', 'Resume');
    loop();
  } else {
    run.startAt = Date.now();
    startMusic();
    btn.textContent = '❚❚'; btn.setAttribute('aria-label', 'Pause');
    loop();
  }
}

function log(kind, secs) {
  const r = data[ctx.today] ||= {};
  r[kind] = (r[kind] || 0) + Math.round(secs);
  r.n = (r.n || 0) + 1;
  persist();
  renderMind();
  ctx.onChange?.();
}

function finish(secs) {
  cancelAnimationFrame(raf);
  const kind = run.kind, S = run.S;
  run.started = false;
  allowSleep('mindful');
  chime();
  stopMusic(8);
  log(kind, secs);
  const t = mindFor(ctx.today);
  say(S.done);
  P.innerHTML = `${topBar()}
    <div class="mp-intro mp-done">
      <div class="orb-wrap small"><div class="halo"></div><div class="orb">${happySage(120)}</div></div>
      <h2>Nice work 🌿</h2>
      <p class="mp-blurb">Sage is so proud of you${ctx.name?.() ? ', ' + esc(ctx.name()) : ''} 💛</p>
      <p class="mp-blurb">${Math.round(secs / 60)} mindful minute${Math.round(secs / 60) === 1 ? '' : 's'} of ${S.title.toLowerCase() === 'breathe' ? 'breathing' : 'meditation'}.</p>
      <div class="mp-chips"><span>🫁 ${mins(t.breath)}/5 min</span><span>🧘 ${mins(t.med)}/10 min</span><span>🔥 ${mindStreak()}-day streak</span></div>
      <button class="mp-start" data-p="close">Done</button>
    </div>`;
}

function closePlayer() {
  cancelAnimationFrame(raf);
  hush();
  stopMusic(1);
  if (run?.started) {
    const t = sessionTime();
    if (t >= MIN_LOG) { log(run.kind, t); ctx.toast?.(`Logged ${Math.round(t / 60)} min 🌿`); }
  }
  allowSleep('mindful');
  run = null;
  P.hidden = true;
  P.innerHTML = '';
  document.documentElement.classList.remove('noscroll');
}

function onPlayerClick(e) {
  const b = e.target.closest('[data-p]');
  if (!b || !run) return;
  switch (b.dataset.p) {
    case 'close': return closePlayer();
    case 'start': return startRun();
    case 'pause': return togglePause();
    case 'sound':
      prefs.sound = !prefs.sound; break;
    case 'voice':
      prefs.voice = !prefs.voice;
      if (!prefs.voice) hush(); else if (run.started) preloadVoice(run.S);
      break;
    case 'music':
      prefs.music = !prefs.music;
      if (!prefs.music) stopMusic(1.5); else if (run.started && run.startAt) startMusic();
      break;
  }
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  b.classList.toggle('off', !prefs[b.dataset.p]);
  b.textContent = { sound: prefs.sound ? '🔔' : '🔕', voice: prefs.voice ? '🗣️' : '🤐', music: prefs.music ? '🎵' : '🔇' }[b.dataset.p];
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && run?.started) loop();
});
