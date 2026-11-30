// A packs/_source/<pack>/ alatti JSON forrásokból lefordítja a compendiumokat (LevelDB) a packs/<pack>/ mappába.
// Használat: npm run packs        (Foundry legyen leállítva, különben zárolva lehet az adatbázis)
// Visszafelé (Foundryban szerkesztett pack → JSON): npm run packs:unpack
import { compilePack, extractPack } from "@foundryvtt/foundryvtt-cli";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const SOURCE = join(ROOT, "packs", "_source");
const PACKS = ["fortelyok", "felszerelesek", "allatok", "lovak", "puszta-nepe"];
const unpack = process.argv.includes("--unpack");

let locked = 0;
for (const pack of PACKS) {
  const src = join(SOURCE, pack);
  const dest = join(ROOT, "packs", pack);
  try {
    if (unpack) {
      await extractPack(dest, src, { clean: true, log: true });
      continue;
    }
    if (!existsSync(src)) mkdirSync(src, { recursive: true });
    const count = readdirSync(src).filter((f) => f.endsWith(".json")).length;
    await compilePack(src, dest, { log: false });
    console.log(`${pack}: ${count} dokumentum`);
  } catch (err) {
    if (err?.code !== "LEVEL_LOCKED" && err?.cause?.code !== "LEVEL_LOCKED") throw err;
    locked++;
    console.warn(`${pack}: KIHAGYVA – a Foundry zárolja (lépj vissza a Setup képernyőre vagy zárd be a Foundryt).`);
  }
}
if (locked) process.exitCode = 1;
