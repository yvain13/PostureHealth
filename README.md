# Sage · Posture Buddy

An iPhone home-screen web app (PWA) hosted on GitHub Pages. Every 2 hours between **9 AM and 9 PM IST** it sends a posture reminder with the exercise names in the notification. Tap the notification to see how to do each one.

It follows a 4-week Gentle Restart plan (core, glutes, upper back, jump rope, rest days), with a calendar to tick off days, rate how your back feels and keep notes.

## How it works

iOS can't schedule notifications from a web app on its own, so a free **GitHub Actions** cron job acts as the push server:

```
GitHub Actions (cron, every 15 min)  →  scripts/send.mjs  →  Web Push  →  iPhone notification
                                                                       ↓ tap
                                                          index.html?d=<date>&h=<hour>
```

- `plan.js` holds the 2-week plan, the exercise how-tos, and the reminder schedule. The app and the sender both use it.
- `index.html` shows what to do right now, today's reminder timeline, and the full plan.
- `sw.js` is the service worker: it receives pushes, opens the app when a notification is tapped, and caches the app for offline use.
- `scripts/send.mjs` works out the current IST slot and sends the push.
- `scripts/gen-keys.mjs` generates the VAPID keys (one-time).

## Reminder schedule (IST)

Every day, notifications cover only the desk micro-breaks. Yoga, strength and runs are done in the morning, so they aren't notified; the app still shows that day's session for reference.

| Time | Reminder |
|---|---|
| 9 AM | Morning set-up: Chin Tucks · Shoulder Drops, plus what today's session is |
| 11 AM, 3 PM, 5 PM, 7 PM | Posture reset: Chin Tucks · Shoulder Drops · 60-s Decompression |
| 1 PM | Lunch: Chest Opener · Chin Tucks · Shoulder Drops |
| 9 PM | Wind-down: Shoulder Drops · 60-s Decompression |

## Gentle Restart plan (4 weeks)

Built around what's already working: glute bridges, dead bugs, a little upper-back work, 1–1.5 min of jump rope, and squats. Each week adds a bit more, and after Week 4 the plan stays at Week 4 levels.

| Day | Session |
|---|---|
| Mon, Thu | 💪 Upper Back & Core: Rope, Squats, Glute Bridges, Dead Bugs, Prone Y-T-W, Wall Angels |
| Tue, Fri | 🍑 Glutes & Core: Rope, Squats, Glute Bridges, Dead Bugs, Bird-Dog, Band Pull-Aparts |
| Wed, Sun | 🌙 Rest: optional walk, Cat-Cow, Child's Pose |
| Sat | 🌈 Fun Move & Stretch: Rope intervals, Squats, Low Lunge, Thread the Needle, Sphinx |

| | Week 1 | Week 2 | Week 3 | Week 4+ |
|---|---|---|---|---|
| Jump rope | 3 × 30 s | 4 × 30 s | 4 × 45 s | 5 × 45 s |
| Squats | 2 × 10 | 2 × 12 | 3 × 12 | 3 × 15 |
| Glute bridges | 2 × 12 | 3 × 12 | 3 × 12, 3 s squeeze | 3 × 15, 3 s squeeze |
| Dead bugs | 2 × 6/side | 2 × 8/side | 3 × 8/side | 3 × 10/side |

Week 1 starts on `START_DATE` in `plan.js` (Monday 30 Nov 2026). Rope is done in short rounds with rest in between, and the rest days give the shins and lower back time to adapt.

## The app

- **Today**: tick off each exercise. When everything is ticked, or you tap **Mark day complete**, the day gets a ✕ on the calendar.
- **🧘 Mindfulness**: two sessions with a full-screen, calm player, and a tracker (daily rings, streak, minutes this week, a 7-day dot strip).
  - **Breathe, 5 min**: 4-7-8 breathing: in through the nose for 4 s, hold for 7 s, out through the mouth for 8 s (16 breaths, about 3 a minute). An orb grows, holds and shrinks with the breath, and a soft singing-bowl bell marks each step: higher to breathe in, lower to breathe out, softest for the hold. A longer out-breath than in-breath felt more relaxing in a study by Van Diest et al. (2014), and 5 minutes a day of structured breathing with holds or a long exhale lowered anxiety (Balban et al., 2023). If a hold feels too long, take a normal breath and join in again.
  - **Background music** (🎵, on by default) plays softly under both sessions. It is generated live in the browser (a slow chord pad in the same key as the bells, with the odd soft high note), so there are no music files and it never loops audibly.
  - **Meditate, 10 min**: a guided beginner structure: settle, notice the body and sounds, count breaths 1 to 10, scan the body from head to feet, let the mind rest, then come back slowly. Prompts appear on screen and can be read aloud (🗣️ voice guide) so you can keep your eyes closed; a chime marks each new part.
  - **Sage's voice** is pre-recorded with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), an open-source neural voice, into `voice/*.mp3` (about 650 KB). Each file is named after a hash of its prompt. If you change a prompt in `mindful.js`, re-record with `python scripts/voice.py` (setup steps are at the top of that script); until then that line uses the phone's best installed voice.
  - Ending a session early still logs it if it lasted at least a minute. Mindful minutes show in the day sheet, the Claude summary and the backup.
- **⏱️ Stopwatch**: start, pause, laps (fastest lap in green, slowest in peach) and reset. It keeps the right time if the app is backgrounded or reloaded.
- **Screen stays on** while the stopwatch runs or a mindfulness session is open (`wakelock.js`). It uses the Screen Wake Lock API, and where that is missing (iPhone home-screen apps before iOS 18.4) it plays a tiny silent video (`keepawake.mp4`) to stop the screen dimming.
- **Calendar**: tap any day to see its plan, tick items, rate how your back feels (1–5) and add notes. Use **🎙️ Speak** where the browser supports speech-to-text; otherwise use the iPhone keyboard's dictation mic.
- **Is it helping?**: back-feel ratings over the last 14 days next to the days you completed.
- **My data**: everything is stored on the phone (`localStorage`). **Copy summary for Claude** gives you a Markdown log to paste into a chat. **Download backup** saves JSON, and **Restore** loads it back.
- The mascot, Sage, lives in `mascot.js`. The icons are rendered from it.

## Setup

1. **Generate keys** (already done; only needed again if you want new keys):
   ```sh
   node scripts/gen-keys.mjs
   ```
   This writes the public key to `config.js` and both keys to `vapid-private.txt`, which is git-ignored and must never be committed.

2. **Push to GitHub** and turn on Pages: **Settings → Pages → Deploy from a branch → `main` / root**. The repo must be public to use Pages on a free plan.

3. **Add the keys as repo secrets**: **Settings → Secrets and variables → Actions**:
   - `VAPID_PUBLIC_KEY`
   - `VAPID_PRIVATE_KEY`

   Copy both from `vapid-private.txt`.

4. **Install on iPhone** (iOS 16.4 or later): open `https://<username>.github.io/<repo>/` in Safari, tap **Share → Add to Home Screen**, then open the app from the home screen. Push only works from the home-screen app.

5. **Subscribe**: in the app, tap **Enable notifications** → Allow → **Copy**. Save what you copied as a third secret named `PUSH_SUBSCRIPTION`.
   For more than one device, use a JSON array: `[{...}, {...}]`.

6. **Test**: **Actions → Posture reminders → Run workflow**. Enter an hour (`9`, `11`, `13`, `15`, `17`, `19` or `21`) to send that slot's reminder now.

## Customising

- **Exercises / plan**: edit `EX` and `sessionFor()` in `plan.js`.
- **Reminder content per hour**: edit `reminderFor()` in `plan.js`.
- **Reminder times**: change `SLOTS` in `plan.js` **and** the cron line in `.github/workflows/reminders.yml`. Cron times are in UTC, and IST is UTC + 5:30.
- **Restart the block**: set `START_DATE` to a Monday.

Preview a reminder locally without sending it (dry run, since no subscription is set):

```sh
FORCE_SLOT=19 node scripts/send.mjs
```

## Things to know

- GitHub's scheduled jobs are often late and sometimes skipped. The workflow therefore runs every 15 minutes, and each run sends the slot that is due unless it has already been sent (tracked with an Actions cache key such as `sent-2026-10-26-11`). A reminder can arrive up to about 15–30 minutes after its time.
- GitHub turns off scheduled workflows after **60 days without a commit** to the repo. Make a small commit now and then, or re-enable it under Actions.
- If you reinstall the app or clear its data, the subscription changes. Repeat step 5. A failed run in the Actions log usually means the subscription has expired.

---

*For general wellness only, not medical advice. See a professional if pain persists.*
