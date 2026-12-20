# Daily routine log

A one-page daily routine tracker. Tick off your weekday or weekend routine, mark meals eaten with their protein, log water, sleep, energy and a note, and see every day on a month calendar with streaks and weekday patterns.

The **Plan** tab opens the full routine and meals plan (`plan.html`): weekday and weekend timeline, seven-day high-protein meals, shopping list and batch-cooking tips.

Live page: https://rollychop.github.io/daily-routine/

## Saving

Each day is saved by date. Open **Saving** on the page and paste your [restful-api.dev](https://restful-api.dev/) API key to keep your days online, in a collection of your own (default `daily-routine`). Each day is one object named `YYYY-MM-DD`.

- The key is kept only in your browser's local storage on that device. It is never in this repo.
- The free plan allows 100 requests a day. The page saves a few seconds after your last tap and stops at 95 requests, keeping changes on the device until the next day.
- Without a key, days are saved on the device only. **Copy all days** and **Merge pasted days** move data between devices.
