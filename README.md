# Sun Devil Summit

A daily ASU deep-cut trivia climb. 7 prompts a day, 25 seconds each, and rarer answers score more. Every point climbs you up A Mountain.

Unofficial fan-made game. Not affiliated with or endorsed by Arizona State University.

## How it works

- `index.html`: the page and game logic. `prompts.js`: the prompt bank. `scene.js`: the full-screen pixel-art A Mountain backdrop. `sounds.js`: 8-bit game-day sounds, synthesized in the browser.
- A new set of 7 prompts appears at midnight Arizona time. Each day is numbered from Summit #1 (Dec 21, 2026).
- Points start from hand-set rarity levels (10 to 100). Once 20 players have answered a prompt, points come from how rare each answer really is among players.

## Adding prompts

Add an entry to `window.ASU_PROMPTS` in `prompts.js`:

```js
{
  q: "Name an ASU ...",
  answers: [
    [tier, "Display name", "alias 1", "alias 2"],  // tier 1 = common ... 5 = deep cut
  ],
},
```

Each prompt's crowd stats are keyed to its question text, so rewording a question starts its stats over.

## Online leaderboard (Supabase)

1. Create a free project at supabase.com.
2. In its SQL Editor, run `supabase-setup.sql`.
3. Put the project URL and the "anon public" key into `SUPABASE_URL` and `SUPABASE_ANON_KEY` near the bottom of `index.html`.

Without these, the game still works, just with no shared leaderboard.
