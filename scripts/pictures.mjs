/**
 * Copies the pictures of the words from OpenMoji to public/pictures: only the ones
 * that a lesson uses. Run it after every change of a "picture" in data/lessons:
 *
 *   npm run pictures
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

/** OpenMoji draws with black lines. This is the dark blue of the app. */
const LINES = "#14233f";

const project = path.join(import.meta.dirname, "..");
const lessonsFolder = path.join(project, "data", "lessons");
const picturesFolder = path.join(project, "public", "pictures");
const openmoji = JSON.parse(
  readFileSync(path.join(project, "node_modules", "@iconify-json", "openmoji", "icons.json"), "utf8"),
);

const lessons = readdirSync(lessonsFolder)
  .filter((name) => name.endsWith(".json"))
  .map((name) => JSON.parse(readFileSync(path.join(lessonsFolder, name), "utf8")));
const names = [...new Set(lessons.flatMap(({ items }) => items.flatMap(({ picture }) => picture ?? [])))].sort();

const missing = names.filter((name) => !Object.hasOwn(openmoji.icons, name));
if (missing.length > 0) {
  console.error(`OpenMoji has no picture with this name: ${missing.join(", ")}`);
  process.exit(1);
}

mkdirSync(picturesFolder, { recursive: true });
for (const file of readdirSync(picturesFolder)) {
  if (!names.includes(path.parse(file).name)) rmSync(path.join(picturesFolder, file));
}
for (const name of names) {
  const lines = openmoji.icons[name].body.replace(/\b(stroke|fill)="(?:#000|#000000|black)"/g, `$1="${LINES}"`);
  // A shape without a colour is black too, so the whole picture has the colour of the lines.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${openmoji.width} ${openmoji.height}" fill="${LINES}">${lines}</svg>\n`;
  writeFileSync(path.join(picturesFolder, `${name}.svg`), svg);
}
console.log(`${names.length} pictures are in public/pictures.`);
