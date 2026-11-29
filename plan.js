// Shared by the web app (browser) and the reminder sender (GitHub Actions / Node).

// The Monday that starts Week 1 of the "Gentle Restart" block.
// Weeks 1 → 4 get slightly harder; after Week 4 the plan stays at Week 4 until you change it.
export const START_DATE = '2026-11-30';
export const WEEKS = 4;
export const WEEK_NAMES = ['Gentle start', 'Building up', 'Getting stronger', 'Feeling solid'];

// Reminder hours in IST (24h). The GitHub Actions cron fires at these times.
export const SLOTS = [9, 11, 13, 15, 17, 19, 21];

export const EX = {
  // Desk micro-breaks (notifications)
  chinTuck:     { name: 'Chin Tucks', how: 'Sit tall. Pull your head straight back (soft double chin), hold 3 s, release.' },
  shoulderDrop: { name: 'Shoulder Drops', how: 'Lift shoulders toward ears, then let them drop completely away from your ears.' },
  decompress:   { name: '60-s Decompression', how: 'Stop typing, let your arms hang loose, take 5 deep belly breaths. Drop the shoulders on every exhale.' },
  chestOpener:  { name: 'Chest Opener', how: 'Interlace fingers behind your back (or hold a towel) and gently straighten the arms to open the chest.' },

  // Training days
  rope:         { name: 'Jump Rope', how: 'Small, quiet hops on the balls of your feet, wrists doing the turning. Rest as long as you jumped. Use a mat or soft floor, not concrete.' },
  squat:        { name: 'Bodyweight Squats', how: 'Feet shoulder-width, sit back like onto a chair, chest proud, knees track over toes. Stand up by pushing the floor away.' },
  bridge:       { name: 'Glute Bridges', how: 'On your back, knees bent. Drive through the heels and lift the hips by squeezing the glutes, not by arching the back.' },
  deadBug:      { name: 'Dead Bugs', how: 'On your back, arms up, knees over hips. Press the low back gently into the floor, then slowly lower the opposite arm and leg. Exhale as you reach.' },
  ytw:          { name: 'Prone Y-T-W Raises', how: 'Lie face down, forehead on a towel. Lift the arms into a Y, then a T, then a W, squeezing the shoulder blades down and back. Small, slow lifts.' },
  wallAngel:    { name: 'Wall Angels', how: 'Back, head and bum against a wall, arms in a goal-post shape. Slide the arms up and down slowly, keeping them close to the wall.' },
  pullApart:    { name: 'Band Pull-Aparts', how: 'Hold a band (or towel, pulled tight) at chest height, pull it apart by squeezing the shoulder blades together. Control the return.' },
  birdDog:      { name: 'Bird-Dog', how: 'On all fours, extend the opposite arm and leg slowly while keeping the back flat. Alternate sides.' },

  // Mobility / rest days
  catCow:       { name: 'Cat-Cow', how: 'On all fours, move slowly through the spine: round up, then let the belly sink. Breathe with each move.' },
  threadNeedle: { name: 'Thread the Needle', how: 'From all fours, slide one arm under your body and rest the shoulder and temple down. Switch sides.' },
  childWide:    { name: "Child's Pose", how: 'Knees wide, big toes together, sit back toward heels and reach arms forward. Breathe into the lower back.' },
  lowLunge:     { name: 'Low Lunge', how: 'Back knee down, front knee over ankle. Tuck the pelvis and shift forward to stretch the hip flexor.' },
  sphinx:       { name: 'Sphinx Pose', how: 'Lie on your belly, forearms down, elbows under shoulders. Lift the chest gently, keep the neck long.' },
  walk:         { name: 'Easy Walk', how: 'Relaxed pace, arms swinging, shoulders low. Phone in the pocket if you can.' },
};

const i = (ex, dose) => ({ ex, dose });
// Pick the dose for the given week (0-3) from a list of four.
const w = (week, list) => list[Math.min(week, list.length - 1)];

// Day 0 = Monday ... 6 = Sunday.
// Two strength days pairs (A/B), one light fun day, two rest days. Rest days sit between
// the hard days so the glutes, core and shins (from the rope) get time to adapt.
export function sessionFor(week, day) {
  const rope = w(week, ['3 × 30 s', '4 × 30 s', '4 × 45 s', '5 × 45 s']);
  const squat = w(week, ['2 × 10', '2 × 12', '3 × 12', '3 × 15']);
  const bridge = w(week, ['2 × 12', '3 × 12', '3 × 12, 3 s squeeze', '3 × 15, 3 s squeeze']);
  const deadBug = w(week, ['2 × 6/side', '2 × 8/side', '3 × 8/side', '3 × 10/side, slow']);

  const upperBack = {
    type: 'train', emoji: '💪', title: 'Upper Back & Core', mins: w(week, [15, 18, 20, 22]),
    items: [
      i('rope', rope), i('squat', squat), i('bridge', bridge), i('deadBug', deadBug),
      i('ytw', w(week, ['1 × 6 each', '2 × 6 each', '2 × 8 each', '3 × 8 each'])),
      i('wallAngel', w(week, ['1 × 8', '2 × 8', '2 × 10', '2 × 12'])),
    ],
    note: 'Rope first as a warm-up. Squats can go between rope rounds.',
  };
  const glutes = {
    type: 'train', emoji: '🍑', title: 'Glutes & Core', mins: w(week, [15, 18, 20, 22]),
    items: [
      i('rope', rope), i('squat', squat), i('bridge', bridge), i('deadBug', deadBug),
      i('birdDog', w(week, ['2 × 6/side', '2 × 8/side', '3 × 8/side', '3 × 8/side, 3 s hold'])),
      i('pullApart', w(week, ['2 × 12', '2 × 15', '3 × 15', '3 × 20'])),
    ],
    note: 'Slow and controlled beats fast. Stop if your lower back pinches.',
  };
  const rest = {
    type: 'rest', emoji: '🌙', title: 'Rest Day', mins: 10,
    items: [i('walk', '10–20 min'), i('catCow', '5 slow rounds'), i('childWide', '1–2 min')],
    note: 'Rest is part of the plan: muscles and shins get stronger while you recover. These are optional and gentle.',
  };
  const fun = {
    type: 'light', emoji: '🌈', title: 'Fun Move & Stretch', mins: 15,
    items: [
      i('rope', w(week, ['5 × 30 s', '6 × 30 s', '5 × 45 s', '6 × 45 s'])), i('squat', squat),
      i('lowLunge', '1 min/side'), i('threadNeedle', '1 min/side'), i('sphinx', '1–2 min'),
    ],
    note: 'Play some music. This one should feel easy and fun.',
  };
  return [upperBack, glutes, rest, upperBack, glutes, fun, rest][day];
}

export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// A Date whose UTC getters read as IST wall-clock time.
export function istNow(ms = Date.now()) {
  return new Date(ms + 5.5 * 3600e3);
}

// Info for a date given as an IST Date (UTC getters = IST) or an ISO string 'YYYY-MM-DD'.
export function dayInfo(ist) {
  const iso = typeof ist === 'string' ? ist : ist.toISOString().slice(0, 10);
  const d = new Date(iso + 'T12:00:00Z');
  const day = (d.getUTCDay() + 6) % 7;
  const diffDays = Math.floor((Date.parse(iso) - Date.parse(START_DATE)) / 86400e3);
  const week = Math.min(WEEKS - 1, Math.max(0, Math.floor(diffDays / 7)));
  return { iso, day, week, beforeStart: diffDays < 0, session: sessionFor(week, day) };
}

export const fmt = (items) => items.map((x) => `${EX[x.ex].name} (${x.dose})`).join(' · ');

const DESK = [i('chinTuck', '5 × 3 s'), i('shoulderDrop', '5')];

// What to do at a given IST hour. Returns null when there is no reminder.
// Only the daily desk micro-breaks are notified. The 9 AM one also says what today's session is.
export function reminderFor(info, hour) {
  let r = null;
  if (hour === 9) {
    const s = info.session;
    const extra = s.type === 'rest' ? 'Today is a rest day 🌙 Just the desk breaks.' : `Today: ${s.emoji} ${s.title} · ${s.mins} min`;
    r = { title: 'Morning posture set-up', items: DESK, extra };
  } else if (hour === 13) r = { title: 'Lunch chest opener', items: [i('chestOpener', '30 s × 2'), ...DESK] };
  else if (hour === 21) r = { title: 'Wind-down', items: [i('shoulderDrop', '5'), i('decompress', '5 breaths')] };
  else if (SLOTS.includes(hour)) r = { title: 'Posture reset', items: [...DESK, i('decompress', '5 breaths')] };
  if (!r) return null;
  const body = [fmt(r.items), r.extra].filter(Boolean).join('\n');
  return { ...r, hour, body };
}

export function scheduleFor(info) {
  return SLOTS.map((h) => reminderFor(info, h)).filter(Boolean);
}
