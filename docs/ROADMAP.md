# Roadmap

What the product vision asks for, and where the code is. Only features marked live in `src/content/features.ts` may be advertised.

| Place | Live | Still to build |
|---|---|---|
| Champ Town | 3D town, eight film-lit rooms, day and night, six neighbours with daily jobs and stories, baking, fishing, gardening, football, air hockey, hoops, a puppy, a shop, music and sound, flat map, three picture settings | Recorded voices (`docs/VOICE-SCRIPT.md`), walk-in Bible stories, weather and seasons, a weekly event, a weekly class for children with no church |
| My House | Desk, noticeboard, calendar, bookshelf, trophy shelf, wardrobe, furniture earned from jobs and placed anywhere, saved to the child's account | Nothing planned |
| Bible Centre | Reader, search, highlights, saved verses, private notes, word meanings, device read-aloud, six reading plans | Recorded audio, more translations (needs licences) |
| My Class | Lessons, announcements, class work (new, in progress, handed in, reviewed, completed), feedback | Classmates' Champs at their desks (own class only, first names), then a live class the teacher opens, with waves and claps but no typing or voice; photo and file hand-in |
| The Arena | Six games and Road to Champ | Teacher-hosted live games beyond the quiz |
| Joining | Children of 13 and over make their own account, younger ones play as guests until a grown-up or club joins them, adults with or without an email, recovery codes, two-step sign-in, deletion | Nothing planned |
| Parents | Progress, reading, class work, announcements, updates they choose, pickup codes, weekly report | Screen-time settings |
| Town Square, Library, Media House, Creative Studio | Not started | Needs content partners and moderation first |

## Rules the code keeps

- Bible notes, highlights, drafts and the journal can be read only by the child: `bible_marks`, `bible_places`, `work_drafts` and `journal_entries` have own-only policies, tested in `supabase/tests/13_daily_life.test.sql`.
- Opening a reading is not finishing it. The child says when they are done.
- One missed day never breaks a streak (`app.record_activity`).
- Parents can switch off reading, class work and club news. Check-in, pickup and safeguarding always reach them.
- No child-to-child chat.
- Bible text is the World English Bible, unaltered (`tools/bible/build.mjs`).
