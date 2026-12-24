# Roadmap

What the product vision asks for, and where the code is. Only features marked live in `src/content/features.ts` may be advertised.

| Place | Live | Still to build |
|---|---|---|
| Champ Town | 3D town, eight rooms, day and night, flat map, three picture settings | Seasonal events, supervised group play |
| My House | Desk, noticeboard, calendar, bookshelf, trophy shelf, wardrobe | Earned furniture and decorations |
| Bible Centre | Reader, search, highlights, saved verses, private notes, word meanings, device read-aloud, six reading plans | Recorded audio, more translations (needs licences) |
| My Class | Lessons, announcements, class work (new, in progress, handed in, reviewed, completed), feedback | Photo and file hand-in for class work |
| The Arena | Six games and Road to Champ | Teacher-hosted live games beyond the quiz |
| Joining | Children make their own account, adults with or without an email, recovery codes, two-step sign-in, deletion | Nothing planned |
| Parents | Progress, reading, class work, announcements, updates they choose, pickup codes, weekly report | Screen-time settings |
| Town Square, Library, Media House, Creative Studio | Not started | Needs content partners and moderation first |

## Rules the code keeps

- Bible notes, highlights, drafts and the journal can be read only by the child: `bible_marks`, `bible_places`, `work_drafts` and `journal_entries` have own-only policies, tested in `supabase/tests/13_daily_life.test.sql`.
- Opening a reading is not finishing it. The child says when they are done.
- One missed day never breaks a streak (`app.record_activity`).
- Parents can switch off reading, class work and club news. Check-in, pickup and safeguarding always reach them.
- No child-to-child chat.
- Bible text is the World English Bible, unaltered (`tools/bible/build.mjs`).
