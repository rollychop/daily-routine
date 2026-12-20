# Daily routine log

A phone-first daily routine tracker that installs like an app and works offline. Tick off your weekday or weekend routine, mark meals eaten with their protein, log water, sleep, energy, weight and a note, and see every day on a month calendar with streaks, a 30-day protein chart and weekday patterns.

**Open it:** https://rollychop.github.io/daily-routine/

<p>
<img src="https://rollychop.github.io/daily-routine/shots/day-light.png" width="200" alt="Day view">
<img src="https://rollychop.github.io/daily-routine/shots/calendar-light.png" width="200" alt="Calendar view">
<img src="https://rollychop.github.io/daily-routine/shots/day-dark.png" width="200" alt="Day view, dark">
<img src="https://rollychop.github.io/daily-routine/shots/edit-light.png" width="200" alt="Edit your plan">
</p>

The screenshots use sample data and are taken by the test run on every deploy.

## Install it on your phone

- **Android (Chrome):** open the link and tap **Install** on the banner, or use the menu → **Install app**.
- **iPhone (Safari):** tap **Share** → **Add to Home Screen**. The installed app keeps its own copy of your days, so download a backup in Safari first and restore it in the app, or turn on sync.

The app opens full screen, works with no internet, and shows **New version ready** when an update is out. Long-press the icon for shortcuts to Today, Calendar, Plan and Settings.

## What it does

- **Day:** tap a block to tick it off, hold it to mark it skipped. The block you're in now shows how much time is left. Work blocks don't count toward your score.
- **Meals:** tap when eaten. Quick buttons add protein from food that isn't on the plan (egg, milk, curd, chicken).
- **Body:** water glasses, sleep, energy and weight.
- **Calendar:** each day shaded by how much you did, a dot when you hit your protein goal, current and longest streak, a 30-day protein chart and your weakest weekday.
- **Plan:** the full weekday and weekend timeline with tips (it follows your edited routine), the seven-day meal plan with recipes, a shopping list and batch-cooking tips.
- **Settings:** edit your routine, meals and daily goals (protein, water, sleep), choose when a new day starts (default 4 am, so a late night still counts as the same day), light or dark look, add your routine to your phone's calendar as reminders (.ics), and download or restore a backup or a CSV for spreadsheets.
- Swipe the Day view, or use ← → on a keyboard, to move between days. **T** jumps to today.

Editing your plan doesn't change the scores of days you already logged.

## Where your data is kept

- **On your device**, in the app's own IndexedDB database: one record per day, plus your plan. It works offline and has no request limits. The app asks the browser to keep this storage, so it isn't cleared when space runs low.
- Days saved by earlier versions (in browser storage) move into the database by themselves the first time you open the new version.
- **Moving to another phone or computer:** Settings → **Download backup**, then **Restore from file** on the other device.
- **restful-api.dev is no longer used.** If a device still has your old key, Settings offers **Bring in my days** once, then removes the key.
- **Claude page copy:** inside Claude, days also save to your Claude account.

## Development

No build step: `index.html` (the app), `plan.html` (the Plan tab), `sw.js` (offline cache), `manifest.webmanifest`, `icons/`, `fonts/`.

- **Tests:** `npm i --no-save playwright @axe-core/playwright && npx playwright install chromium && node tests/e2e.mjs` checks the manifest and icons, the service worker and offline use, saving in IndexedDB (and moving old data in), two open tabs staying in step, the back button, plan editing, backup, accessibility (axe) and writes the screenshots to `shots/`.
- **Deploy:** every push runs the tests in GitHub Actions; pushes to `main` deploy to GitHub Pages. The deploy stamps the commit id into `sw.js`, so installed apps get each new version.
- **Icons:** `python3 tools/make-icons.py` redraws all icon sizes (any, maskable, Apple touch, favicons) from one design.
- **Look:** the same design system as Quilt Tally: paper background, white groups, one mat green accent, the yellow ruler strip under a result, Instrument Sans.
- **Font:** Instrument Sans, self-hosted, under the SIL Open Font License 1.1.
