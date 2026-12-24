# Champ Town, built in Blender

Everything in the 3D town, the flat town map and the building and icon pictures comes from these scripts.

| File | What it makes |
|---|---|
| `town.py`, `ground.py` | Outside: eight buildings, gate, square, pond, playground, pitch, garden, market, campfire, paths |
| `rooms.py` | The eight furnished rooms |
| `champ.py` | The Champ (hair, extras and colours match `src/features/kids/avatar.ts`) and the puppy |
| `kit.py`, `props.py` | Modelling tools and the downloaded props (`CREDITS.md`) |
| `build.py` | Builds, bakes the light, writes models, collisions and hotspots |
| `art.py` | Flat pictures: town map, building sprites, icons |
| `pack.mjs` | Compresses it all into `public/town` and `public/art` |

The app side lives in `src/features/kids/town3d` (`world.ts` is the engine, `life.ts` holds the words).

## Rebuild

Needs Python 3.13 and Node. Blender itself comes from pip.

```bash
python -m venv /tmp/town-venv && /tmp/town-venv/bin/pip install bpy==5.3.1 numpy pillow
```

```bash
cd tools/town && npm install && export TOWN_WORK=/tmp/champ-town
```

```bash
for n in champ home class messages ears game profile bible leaderboard town; do /tmp/town-venv/bin/python build.py $n; done
```

```bash
/tmp/town-venv/bin/python art.py town town_plain meadow school cabin heart_tree arena museum chapel house hall trophy flame rocket coins quiz book bible stone card crew storytime puppy champ
```

```bash
node pack.mjs $TOWN_WORK
```

Quick look at one room without a full build: `python build.py home --preview shot,5,2.4,6,-2,1,-2`.

`art.py town` also prints each building's box on the map. If a building moves, copy the numbers into `src/features/kids/components/village-map.tsx`.

The `jigsaw-*.webp` pictures in `public/art` are screenshots of the running town.

## Names the app relies on

- Meshes are called `<group>__<material>`. Groups `faith` and `plain` show only in clubs with faith mode on or off.
- Hotspot ids: `door:<place>` goes inside, `go:<page>` opens a Champ Town page, `act:<thing>` is something to do.
