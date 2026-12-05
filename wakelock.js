// Keeps the screen on while the stopwatch or a mindfulness session is running.
// Uses the Screen Wake Lock API (Safari 16.4+, and iPhone home-screen apps from iOS 18.4).
// Where that is missing or refused, it plays a tiny silent looping video, which stops iOS dimming the screen.
// Several features can hold the lock at once; the screen may sleep again only when all have released it.

const holders = new Set();
let lock = null;
let video = null;

function fallbackVideo() {
  if (!video) {
    video = document.createElement('video');
    video.src = './keepawake.mp4';
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('aria-hidden', 'true');
    Object.assign(video.style, { position: 'fixed', width: '1px', height: '1px', opacity: '0.01', pointerEvents: 'none', left: '0', bottom: '0' });
    document.body.appendChild(video);
  }
  return video.play().catch(() => {});
}

async function acquire() {
  if (lock || document.visibilityState !== 'visible') return;
  if ('wakeLock' in navigator) {
    try {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; });
      return;
    } catch { /* fall through to the video */ }
  }
  await fallbackVideo();
}

function releaseAll() {
  lock?.release().catch(() => {});
  lock = null;
  video?.pause();
}

// The browser drops the lock when the app goes to the background; take it again on return.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && holders.size) acquire();
});

// Call from a tap handler the first time, so iOS allows the fallback video to play.
export function keepAwake(who) {
  holders.add(who);
  acquire();
}

export function allowSleep(who) {
  holders.delete(who);
  if (!holders.size) releaseAll();
}
