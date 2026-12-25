# Champ Town, built in Blender

Everything in the 3D town, the flat town map and the building and icon pictures comes from these scripts.

| File | What it makes |
|---|---|
| `town.py`, `ground.py` | Outside: eight buildings, gate, square, pond, playground, pitch, garden, market, campfire, paths |
| `interiors.py`, `furnish.py` | The eight furnished rooms and the furniture in them |
| `film.py`, `textures.py` | Lights each room like a film, by day and by night, and makes the wood, cloth and metal surfaces |
| `people.py` | The Champ (hair, extras and colours match `src/features/kids/avatar.ts`), the six neighbours and the puppy |
| `things.py` | Everything kids hold, cook, catch, grow and buy |
| `stories.py`, `scenes.py`, `beasts.py`, `cast.py` | The sets, animals and people for the stories of Noah, Daniel and Moses |
| `extras.py` | What comes and goes outside: treehouse, carousel, news board, letterbox, and things for each season and weekly event |
| `art3d.mjs` | Colouring pages and stickers for the Creative Studio, drawn from the models above. Needs the dev server on port 3100 |
| `sounds.py` | Packs the recordings into one file |
| `rooms.py`, `champ.py` | The first, simpler rooms and Champ. Only `art.py` still uses them, for the flat map |
| `kit.py`, `props.py` | Modelling tools and the downloaded props (`CREDITS.md`) |
| `build.py` | Builds, bakes the light, writes models, collisions and hotspots |
| `art.py` | Flat pictures: town map, building sprites, icons |
| `pack.mjs` | Compresses it all into `public/town` and `public/art` |

The app side lives in `src/features/kids/town3d` (`world.ts` is the engine, `play.ts` runs the activities, `story.ts` holds the neighbours, jobs, shop and recipes, `save.ts` is what is remembered, `tales.ts` acts out the Bible stories, `yard.ts` is weather, seasons, events and building together, `school.ts` is My Class, `calendar.ts` and `lessons.ts` decide what each week holds).

## Rebuild

Needs Python 3.13 and Node. Blender itself comes from pip.

```bash
python -m venv /tmp/town-venv && /tmp/town-venv/bin/pip install bpy==5.3.1 numpy pillow
```

```bash
cd tools/town && npm install && export TOWN_WORK=/tmp/champ-town
```

```bash
for n in champ things town; do /tmp/town-venv/bin/python build.py $n; done
```

```bash
for n in home class messages ears game profile bible leaderboard; do /tmp/town-venv/bin/python film.py $n; done
```

```bash
/tmp/town-venv/bin/python art.py town town_plain meadow school cabin heart_tree arena museum chapel house hall trophy flame rocket coins quiz book bible stone card crew storytime puppy champ
```

```bash
node pack.mjs $TOWN_WORK
```

Quick look at one room without a full build: `python film.py home --quick`.

`art.py town` also prints each building's box on the map. If a building moves, copy the numbers into `src/features/kids/components/village-map.tsx`.

The `jigsaw-*.webp` pictures in `public/art` are screenshots of the running town.

## Names the app relies on

- Meshes are called `<group>__<material>`. Groups `faith` and `plain` show only in clubs with faith mode on or off.
- Hotspot ids: `door:<place>` goes inside, `go:<page>` opens a Champ Town page, `act:<thing>` is something to do.
