// Writes docs/VOICE-SCRIPT.md, the lines to record: node --experimental-strip-types tools/town/voice-script.mjs
import { writeFileSync } from "node:fs";
const { NEIGHBOURS, JOBS, INTRO } = await import("../../src/features/kids/town3d/story.ts");
const HOW = { bisi: "Warm, motherly, always about to laugh.", okoro: "Old, slow and gentle. Enjoys every word.", femi: "Young, bright, a little out of breath.", musa: "Grandfather. Quiet and deep, never in a hurry.", ada: "Lively coach. Big encouragement, never shouting.", teju: "Quick and funny. Always halfway through an idea." };
let n = 0; const row = ([id, t]) => { n++; return `| \`${id}\` | ${t} |`; }, out = [];
for (const [who, p] of Object.entries(NEIGHBOURS)) {
  const mine = JOBS.filter((j) => j.who === who), lines = [
    ...(who === "bisi" ? INTRO : []), [`${who}_first`, p.first], ...p.hello.map((t, i) => [`${who}_h${i + 1}`, t]),
    ...mine.flatMap((j) => [[`${j.id}_ask`, j.ask], [`${j.id}_todo`, `${j.todo}, then come back to me. No rush!`], [`${j.id}_thanks`, j.thanks]]), ...p.story,
    [`${who}_yum`, "For me? Mmm! That is the kindest thing anyone has done all day."],
    ...["letter", "parcel"].filter((w) => JOBS.some((j) => j.task.do === "post" && j.task.what === w && j.task.to.includes(`who:${who}`))).map((w) => [`${who}_got_${w}`, w === "letter" ? "A letter, for me? You have made my whole day." : "A present! I am going to guess what it is before I open it."])];
  out.push(`## ${p.name}, ${p.job.toLowerCase()}\n\n${HOW[who]}\n\n| File name | Line |\n|---|---|\n${lines.map(row).join("\n")}\n`);
}
writeFileSync(new URL("../../docs/VOICE-SCRIPT.md", import.meta.url), `# Voice script for Champ Town

${n} short lines, six people. One person can do two or three of them: for example one woman for Mama Bisi, Coach Ada and Auntie Teju, and one man for Mr Okoro, Femi and Uncle Musa.

- Record on a phone in a quiet room with soft things in it, such as a bedroom. Hold it a hand's width away.
- Say each line twice and leave a second of silence between lines.
- Speak a little slower than normal. Some listeners are five.
- Save one file per line with the file name below, or send one long recording per person, in this order.
- Everyone who records needs to agree in writing that Champzz can use their voice.

Until a line is recorded, the phone or tablet reads it out in its own voice.

${out.join("\n")}`);
console.log(n, "lines");
