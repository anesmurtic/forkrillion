# Forkrillion

The daily ASU deep-cut trivia climb. 7 ASU prompts a day, 25 seconds each, and rarer answers climb higher up A Mountain (about 300 ft to the top).

Unofficial fan-made game. Not affiliated with or endorsed by Arizona State University.

## How it works

- `index.html`: the page and game logic. `prompts.js`: the prompt bank. `schedule.js`: the locked daily schedule. `scene.js`: the full-screen pixel-art A Mountain backdrop. `sounds.js`: game-day sounds, synthesized in the browser.
- Everyone gets the same 7 prompts for the whole day. A new set appears at midnight Arizona time. Days are numbered from Forkrillion #1 (Dec 21, 2026).
- Rarity tiers: Campus Tour (10), Manzy Rookie (25), Palm Walker (50), Inferno Regular (75), 1 in a Forkrillion (100). A miss is Off the Trail (0).
- Points start from those hand-set tiers. Once 20 players have answered a prompt, points come from how rare each answer really is among players.
- Past days can be replayed (unranked) from Past climbs. Today's and future prompts can't be previewed.

## Adding prompts

Rules: every prompt must be about ASU itself, not just Arizona in general.

1. **Lock today and tomorrow first.** Open the live site, run `Forkrillion.lockDays(Forkrillion.today(), Forkrillion.today() + 1)` in the browser console, and merge the result into `window.ASU_SCHEDULE` in `schedule.js`. That guarantees the edit can't change a day people are already playing.
2. Add the new prompt at the end of `window.ASU_PROMPTS` in `prompts.js`:

```js
{
  q: "Name an ASU ...",
  answers: [
    [tier, "Display name (optional fun fact shown in results)", "alias 1", "alias 2"],  // tier 1 = common ... 5 = deep cut
  ],
},
```

3. Never delete a prompt that has been played. Mark it `retired: true` instead, so locked days and replays still work.

Each prompt's crowd stats are keyed to its question text, so rewording a question starts its stats over.

## Online leaderboard (Supabase)

1. Create a free project at supabase.com.
2. In its SQL Editor, run `supabase-setup.sql`.
3. Put the project URL and the publishable key into `SUPABASE_URL` and `SUPABASE_ANON_KEY` near the bottom of `index.html`.

Without these, the game still works, just with no shared leaderboard.

## Local testing

Serve the folder over `http://127.0.0.1` and add `?test` to play today's prompts without saving a score.
