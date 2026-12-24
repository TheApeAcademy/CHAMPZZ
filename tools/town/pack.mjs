// Compress Blender's output into public/town.  node pack.mjs <work folder>
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { reorder, quantize, meshopt } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const work = process.argv[2];
const out = path.resolve(import.meta.dirname, "../../public/town");
fs.mkdirSync(out, { recursive: true });
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const names = ["town", "champ", "home", "class", "messages", "ears", "game", "profile", "bible", "leaderboard"];
const data = {};
for (const n of names) {
  const doc = await io.read(`${work}/${n}.glb`);
  await doc.transform(reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 8 }), meshopt({ encoder: MeshoptEncoder, level: "high", quantizePosition: 14, quantizeNormal: 8 }));
  fs.writeFileSync(`${out}/${n}.glb`, await io.writeBinary(doc));
  if (fs.existsSync(`${work}/${n}.json`)) data[n] = JSON.parse(fs.readFileSync(`${work}/${n}.json`));
  console.log(n, Math.round(fs.statSync(`${out}/${n}.glb`).size / 1024) + " KB");
}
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
