// Stopwatch with laps. Time is worked out from timestamps, so it stays right if the app is
// backgrounded or reloaded. While it runs, the screen is kept on (see wakelock.js).
import { keepAwake, allowSleep } from './wakelock.js';

const KEY = 'posi-stopwatch-v1';

const fmt = (ms) => {
  const cs = Math.floor(ms / 10) % 100;
  const sec = Math.floor(ms / 1000);
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60;
  const p = (n) => String(n).padStart(2, '0');
  return { main: h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`, cs: `.${p(cs)}` };
};

export function initStopwatch(root) {
  // startAt: when the current run began (null when stopped); acc: time banked from earlier runs;
  // laps: elapsed total at each lap press.
  let s = { startAt: null, acc: 0, laps: [] };
  try { s = { ...s, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {}
  const save = () => localStorage.setItem(KEY, JSON.stringify(s));
  const elapsed = () => s.acc + (s.startAt ? Date.now() - s.startAt : 0);
  const running = () => s.startAt !== null;

  root.innerHTML = `
    <div class="sw-face">
      <div class="sw-time" id="swTime" aria-live="off"></div>
      <div class="sw-awake" id="swAwake">🔆 Screen stays on while it runs</div>
    </div>
    <div class="sw-btns">
      <button class="ghost" id="swLeft"></button>
      <button id="swGo"></button>
    </div>
    <div class="sw-laps" id="swLaps"></div>`;
  const $ = (id) => root.querySelector('#' + id);

  let raf = 0;
  function tick() {
    const t = fmt(elapsed());
    $('swTime').innerHTML = `${t.main}<small>${t.cs}</small>`;
    if (running()) raf = requestAnimationFrame(tick);
  }

  function renderLaps() {
    const splits = s.laps.map((tot, k) => tot - (s.laps[k - 1] || 0));
    const fast = splits.length > 2 ? Math.min(...splits) : null;
    const slow = splits.length > 2 ? Math.max(...splits) : null;
    $('swLaps').innerHTML = splits.map((d, k) => {
      const cls = d === fast ? 'fast' : d === slow ? 'slow' : '';
      const a = fmt(d), b = fmt(s.laps[k]);
      return `<div class="sw-lap ${cls}"><span>Lap ${k + 1}</span><b>${a.main}${a.cs}</b><em>${b.main}${b.cs}</em></div>`;
    }).reverse().join('');
  }

  function render() {
    const on = running();
    $('swGo').textContent = on ? 'Pause' : elapsed() ? 'Resume' : 'Start';
    $('swGo').classList.toggle('stop', on);
    $('swLeft').textContent = on ? 'Lap' : 'Reset';
    $('swLeft').disabled = !on && !elapsed();
    $('swAwake').classList.toggle('on', on);
    root.classList.toggle('running', on);
    renderLaps();
    cancelAnimationFrame(raf);
    tick();
  }

  $('swGo').onclick = () => {
    if (running()) {
      s.acc = elapsed(); s.startAt = null;
      allowSleep('stopwatch');
    } else {
      s.startAt = Date.now();
      keepAwake('stopwatch');
    }
    save(); render();
  };
  $('swLeft').onclick = () => {
    if (running()) s.laps.push(elapsed());
    else s = { startAt: null, acc: 0, laps: [] };
    save(); render();
  };

  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') render(); });
  if (running()) keepAwake('stopwatch');
  render();
}
