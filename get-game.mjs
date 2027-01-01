// Vercel runs this while it builds the site (vercel.json): fetches the browser version named in game.json from its GitHub release, checks every file, and puts it into /game/<version>/.
// If anything is missing or wrong the build stops, and the site that is online stays as it is.
import { createHash } from "node:crypto"; import { mkdir, readFile, writeFile } from "node:fs/promises";
const { version, files } = JSON.parse(await readFile("game.json", "utf8"));
if (!(await readFile("play.js", "utf8")).includes(`VERSION = "${version}"`)) throw new Error("play.js asks for another version than game.json");
await mkdir(`game/${version}`, { recursive: true });
await Promise.all(Object.entries(files).map(async ([name, hash]) => {
  const url = `https://github.com/Legomonster4444/forgeborn/releases/download/browser-${version}/${name}`;
  let bytes;
  for (let i = 1; ; i++) {
    try { const r = await fetch(url); if (!r.ok) throw new Error(r.status + " " + url); bytes = Buffer.from(await r.arrayBuffer()); break; }
    catch (e) { if (i === 4) throw e; await new Promise((ok) => setTimeout(ok, 2000 * i)); }
  }
  const got = createHash("sha256").update(bytes).digest("hex");
  if (got !== hash) throw new Error(`${name} is damaged: ${got}`);
  await writeFile(`game/${version}/${name}`, bytes);
  console.log(name, (bytes.length / 1e6).toFixed(1) + " MB");
}));
