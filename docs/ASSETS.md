# Art and where it comes from

## Ours

- `public/town/` and `public/art/`: the 3D town, the town map, the building pictures and the icons. All rendered from our own Blender scripts in `tools/town` (props used are CC0, listed in `tools/town/CREDITS.md`).
- `public/landing/`: the crew art made for Champzz (Daye, Conor, Ellie, the group cutout, leader, parents).

## Still to replace before real families see the site

- `public/landing/teacher.webp` carries a visible creator watermark. Replace or license it. Used on the landing page, sign up, Sunday School and the guide.
- Bible scenes and book covers in `public/placeholders/`: `scene-*.webp`, `landing/scenes-*.webp`, `landing/journey-*.webp`. Their source is not recorded. Confirm they are Banks's originals or swap them. Find them: `grep -rn "placeholders/" src`.

Everything else in `public/placeholders/` is old borrowed art that no page uses any more. Delete it before launch, since the files can still be opened by address.
