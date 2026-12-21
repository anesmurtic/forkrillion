// ===== LOCKED DAILY SCHEDULE =====
// Every player sees the same 7 prompts for the whole day (midnight to midnight, Arizona time).
// Days listed here are locked: editing or adding prompts can never change them.
// Days not listed are picked automatically from the active (non-retired) prompts in prompts.js.
//
// Rule for updates: before changing prompts.js, add today's and tomorrow's prompt ids from the
// live site here (open the live site and run  Forkrillion.lockDays(today, today + 1)  in the console,
// then paste the result below). Never delete or rename a prompt id that appears here: mark it
// `retired: true` in prompts.js instead.
window.ASU_SCHEDULE = {
  1: ["name-a-desert-plant-you-ll-see-around-asu", "name-a-major-sports-or-concert-venue-in-the-phoenix-area", "name-a-tempe-spot-near-asu", "name-an-asu-campus-or-location", "name-a-building-on-asu-s-downtown-phoenix-campus", "name-an-olympic-swimmer-who-swam-or-trained-at-asu", "name-an-asu-president-any-era"],
};
