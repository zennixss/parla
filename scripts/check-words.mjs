// Validates the word bank: format, duplicates, sentence blanks. Run: node scripts/check-words.mjs
import fs from "node:fs";
const levels = ["a1", "a2", "b1", "b2", "c1", "c2"];
const seen = new Map(); let total = 0, bad = 0;
for (const l of levels) {
  const f = `public/js/words/${l}.js`;
  if (!fs.existsSync(f)) { console.log(l, "missing"); continue; }
  const src = (await import("../" + f)).default;
  const lines = src.split("\n").map((s) => s.trim()).filter(Boolean);
  for (const line of lines) {
    const [w, def, ex, miss] = line.split("|");
    const err = [];
    if (!w || !def || !ex) err.push("missing field");
    if (ex && (ex.match(/___/g) || []).length !== 1) err.push("needs one ___");
    if (seen.has(w?.toLowerCase())) err.push("duplicate of " + seen.get(w.toLowerCase()));
    if (miss && miss.split(",").some((m) => m.toLowerCase() === w.toLowerCase())) err.push("miss = word");
    if (err.length) { bad++; console.log(`${l}: ${line}\n   -> ${err.join(", ")}`); }
    seen.set(w?.toLowerCase(), l);
  }
  console.log(l, lines.length); total += lines.length;
}
console.log("TOTAL", total, "problems", bad);
process.exit(bad ? 1 : 0);
