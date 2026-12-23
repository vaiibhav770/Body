# upgrated — Physique, Calisthenics & Fatigue Tracker

A fast, zero-dependency, offline-first web app built for physique check-ins, equipment-aware workouts, calisthenics skill progressions, daily streaks, and high-rep fatigue tracking.

## Privacy Guarantee (Zero Photo Retention)
- Uploaded physique photos, lighting/aspect canvas checks, self-assessment checklists, and check-in notes live **strictly in temporary browser RAM** (`URL.createObjectURL`).
- **Nothing** from Physique Lab is ever saved to `localStorage`, `IndexedDB`, cookies, or any server.
- Closing/reloading the page or clicking **Wipe Now** immediately revokes object URLs and clears memory.
- Only non-sensitive workout data (streak dates, selected split/equipment, skill step progress, and daily rep logs) is kept locally in `localStorage`. You can inspect or reset it anytime via **Storage Inspector**.

## Features
1. **Overview & Streak System** — Current/longest streak, 7-day check-in strip, 28-day activity heatmap, and quick KPIs.
2. **Physique Lab (RAM Only)** — Side-by-side & draggable Before/After slider, symmetry grid overlay, mirror toggle, lighting/aspect consistency check, ephemeral checklist, and copyable text summary.
3. **Smart Routine Builder** — Pick your split (PPL, Upper/Lower, Full Body, Calisthenics, Home Burner), goal, level, and exact equipment you own. Includes one-click **Swap Exercise** and direct jump to the Fatigue Counter.
4. **Calisthenics Skills Academy** — 7 step-by-step skill trees (Handstand, L-Sit, Bar Muscle-Up, Pistol Squat, Front Lever, Planche, Human Flag) with drills, common mistakes, and mastery tracking.
5. **Fatigue Workout Counter** — Fast tap counter for push-ups, pull-ups, dips, squats, and custom exercises, with RPE/failure gauge, live set drop-off bar chart, Web Audio rest timer, and keyboard shortcuts (`Space`, `Enter`, `Z`, `R`).

## Run Locally
Either open `index.html` directly in your browser, or run:

```bash
npm start
```

Then visit `http://127.0.0.1:3000`.
