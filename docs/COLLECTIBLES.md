# Champ collection

Collectibles are earned by doing, never bought, never random, never traded. Kids own what they earn (with the date and how), and every locked item says exactly how to get it.

## The items

| Item | Set | How to earn it |
|---|---|---|
| Spark | First Steps | First visit to Champ Town |
| Sunny | First Steps | 3 day Fire Streak |
| Splash | First Steps | Finish a whole quest |
| Sprout | Showing Up | Check in at club 4 times |
| Homebase | Showing Up | Check in at club 12 times |
| Rocket | Showing Up | 14 day Fire Streak |
| Kicker | Big Brain | 10 rounds in the Arena or Training |
| Dreamer | Big Brain | 7 reading-plan days |
| Zoom | Big Brain | 5 assignments finished |
| Bloom | Good Heart | Leader award: being kind |
| Big Heart | Good Heart | Leader award: showing up for a friend |
| Echo | Good Heart | Memory verse heard by a leader (faith clubs only) |
| The Champion | Legend | Reach Champ level |

Finishing a set wins a trophy (`set_first_steps`, `set_showing_up`, `set_big_brain`, `set_good_heart`). Faith items only count towards a set in faith clubs, so a non-faith club completes Good Heart with Bloom and Big Heart.

## How it works

- Catalogue: `public.collectibles`. `criteria` holds the rule; `how_to` is the kid-facing line; `awardable` marks leader-only items.
- Ownership: `public.kid_collectibles` (`how` is `earned`, `award` or `legacy`). Kids, their parents and their club's staff can read it; nobody writes it directly.
- Earning: a trigger on `kid_stats` runs `app.evaluate_collectibles` whenever a kid's points or visits change. Every activity already flows through `app.award_points` / `app.record_activity`, so new activities only need a rule here. A trigger on `verse_recordings` handles Echo.
- Leader awards: `public.award_collectible(kid, code, note)`, for teachers and Org Admins in the kid's club, leader-only items only, once per kid, 10 a day per adult. Audited. The note is shown to the child and parent.
- Parents: new items appear in the weekly report (`collectibles_week` in `kid_report`).
- Migration day: kids keep everything the old points rule had unlocked (`how = 'legacy'`, not shown as "new" in reports).

## Adding an item

Insert a row into `collectibles` with a `criteria` the engine understands: `visits`, `streak`, `level`, `quests`, `verses_heard`, `source` (a list of `point_events.source` values and a count) or `award`. Add a pgTAP check in `supabase/tests/12_collectibles.test.sql`.
