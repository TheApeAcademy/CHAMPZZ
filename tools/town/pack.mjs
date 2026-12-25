// Compress Blender's output into public/town.  node pack.mjs <work folder>
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { reorder, quantize, meshopt, weld, prune } from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const work = process.argv[2];
const out = path.resolve(import.meta.dirname, "../../public/town");
fs.mkdirSync(out, { recursive: true });
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
// node pack.mjs <work folder> [names…]: with names, only those are packed again.
const all = ["town", "champ", "home", "class", "messages", "ears", "game", "profile", "bible", "leaderboard", "things", "decor", "props", "extras", "noah", "arkin", "den", "sea"], only = process.argv.slice(3);
// The Bible stories keep their facts in a file of their own, fetched the first time a kid opens one.
const TALES = ["noah", "arkin", "den", "sea"], tales = fs.existsSync(`${out}/tales.json`) ? JSON.parse(fs.readFileSync(`${out}/tales.json`)) : {};
const names = only.length ? all.filter((n) => only.includes(n)) : all;
const data = only.length ? JSON.parse(fs.readFileSync(`${out}/town.json`)) : {};
const FILM = { quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 16, quantizeColor: 8 };
for (const n of names) {
  const doc = await io.read(`${work}/${n}.glb`);
  await doc.transform(reorder({ encoder: MeshoptEncoder }), quantize(FILM), meshopt({ encoder: MeshoptEncoder, level: "high", ...FILM }));
  fs.writeFileSync(`${out}/${n}.glb`, await io.writeBinary(doc));
  if (fs.existsSync(`${work}/${n}.json`)) (TALES.includes(n) ? tales : data)[n] = JSON.parse(fs.readFileSync(`${work}/${n}.json`));
  console.log(n, Math.round(fs.statSync(`${out}/${n}.glb`).size / 1024) + " KB");
  for (const when of ["day", "night"]) if (fs.existsSync(`${work}/${n}-${when}.png`)) {
    const src = `${work}/${n}-${when}.png`;
    await sharp(src).webp({ quality: 86, effort: 5 }).toFile(`${out}/${n}-${when}.webp`);
    await sharp(src).resize(1024).webp({ quality: 82, effort: 5 }).toFile(`${out}/${n}-${when}-small.webp`);
    console.log(` ${when}`, Math.round(fs.statSync(`${out}/${n}-${when}.webp`).size / 1024) + " KB");
  }
}
// The same model with far fewer triangles: the town for budget phones (quality.ts decides who gets it), and people seen from a distance.
async function lite(name, keep, off, to = `${name}-lite`) {
  const doc = await io.read(`${work}/${name}.glb`);
  await doc.transform(weld());
  // Permissive lets it join faces across hard edges: every bevelled box has them, so nothing shrinks without it.
  let was = 0, now = 0; const seen = new Set();
  for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
    const idx = p.getIndices(); if (seen.has(idx)) continue; seen.add(idx);
    const from = new Uint32Array(idx.getArray()), pos = p.getAttribute("POSITION"), P = new Float32Array(pos.getArray()), N = p.getAttribute("NORMAL"), C = p.getAttribute("COLOR_0"), n = pos.getCount(), A = new Float32Array(n * 6), e = [];
    for (let i = 0; i < n; i++) { N.getElement(i, e); A.set(e.slice(0, 3), i * 6); if (C) { C.getElement(i, e); A.set(e.slice(0, 3), i * 6 + 3); } }
    const [idx2] = MeshoptSimplifier.simplifyWithAttributes(from, P, 3, A, 6, [0.25, 0.25, 0.25, 1, 1, 1], null, Math.floor((from.length / 3) * keep) * 3, off, ["Permissive", "ErrorAbsolute"]);
    idx.setArray(new Uint32Array(idx2)); was += from.length / 3; now += idx2.length / 3;
  }
  console.log(`${to}: ${was} triangles down to ${now}`);
  await doc.transform(prune(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 8 }), meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 14, quantizeNormal: 8 }));
  fs.writeFileSync(`${out}/${to}.glb`, await io.writeBinary(doc));
  console.log(` ${Math.round(fs.statSync(`${out}/${to}.glb`).size / 1024)} KB`);
}
if (names.includes("town")) await lite("town", 0.35, 0.05);
if (names.includes("champ")) await lite("champ", 0.2, 0.008);
for (const [n, k, l] of [["beasts", 0.34, 0.12], ["cast", 0.6, 0.2]]) if (!only.length || only.includes(n)) { await lite(n, k, 0.004, n); await lite(n, l, 0.012); if (n === "beasts") tales.pivots = JSON.parse(fs.readFileSync(`${work}/beasts.json`)).pivots; }
fs.writeFileSync(`${out}/tales.json`, JSON.stringify(tales));
await sharp(`${work}/surfaces.png`).webp({ quality: 80, effort: 6 }).toFile(`${out}/surfaces.webp`);
if (only.length) { fs.writeFileSync(`${out}/town.json`, JSON.stringify(data)); process.exit(0); }
fs.writeFileSync(`${out}/town.json`, JSON.stringify(data));
for (const [name, w, q] of [["ground", 2448, 72], ["ground-small", 1224, 70]]) {
  await sharp(`${work}/ground_lit.png`).resize(w).webp({ quality: q }).toFile(`${out}/${name}.webp`);
  console.log(name, Math.round(fs.statSync(`${out}/${name}.webp`).size / 1024) + " KB");
}
// Flat pictures from art.py. Sprites have a transparent background.
const art = path.resolve(out, "../art");
fs.mkdirSync(art, { recursive: true });
for (const f of fs.existsSync(`${work}/art`) ? fs.readdirSync(`${work}/art`) : []) {
  if (!f.endsWith(".png") || f === "base.png") continue;
  const name = f.slice(0, -4).replace("_", "-"), map = /^(town|meadow)/.test(name);
  await sharp(`${work}/art/${f}`).resize({ width: map ? 1344 : 480, height: map ? undefined : 480, fit: "inside" }).webp({ quality: map ? 74 : 84, alphaQuality: 90, effort: 6 }).toFile(`${art}/${name}.webp`);
  if (map) await sharp(`${work}/art/${f}`).resize(768).webp({ quality: 74, effort: 6 }).toFile(`${art}/${name}-small.webp`);
}
// Bible story pictures and the teacher, from scenes.py.
const landing = path.resolve(out, "../landing"), scenes = `${work}/scenes`;
for (const f of fs.existsSync(scenes) ? fs.readdirSync(scenes) : []) {
  if (!f.endsWith(".png")) continue;
  const name = f.slice(0, -4);
  if (name === "teacher") await sharp(`${scenes}/${f}`).resize({ height: 960 }).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(`${landing}/teacher-wave.webp`);
  else await sharp(`${scenes}/${f}`).resize({ width: 600 }).webp({ quality: 78, effort: 6 }).toFile(`${art}/story-${name}.webp`);
}
