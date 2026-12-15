// Search the free CC0 sound library (public/sfx/lib, from tools/sfx-get.mjs) and build a listening file.
// node tools/sfx.mjs whoosh                 → matching sounds (path usable with staticFile())
// node tools/sfx.mjs tap --listen           → also writes out/sfx-listen/tap.mp3: the first 12 matches, 0.6 s apart, with a
//                                             spoken-free numbered order matching the printed list
// node tools/sfx.mjs page turn --online     → search Freesound.org (CC0 only, under 8 s), when the local library has nothing good
// node tools/sfx.mjs page turn --online --get 3 → download result 3 (HQ preview mp3) to public/sfx/freesound/ + CREDITS.md
//                                             Needs FREESOUND_API_KEY in .env (free: freesound.org/apiv2/apply). CC0 only, so no credit is required.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { ffmpegFull } from "./lib.mjs";

const SYN = {
  whoosh: ["swish", "swoosh", "woosh", "whoosh", "swing", "slide", "zoom"],
  tap: ["click", "tap", "select", "switch", "toggle", "press"],
  pop: ["pop", "bubble", "drop", "plop"],
  coin: ["coin", "coins", "chip", "chips", "cash", "money", "handle"],
  chime: ["chime", "glass", "bell", "confirmation", "jingle", "success", "ding"],
  error: ["error", "fail", "wrong", "denied", "back"],
  buzz: ["buzz", "vibrate", "phone", "beep", "digital"],
  door: ["door", "open", "close", "creak"],
  impact: ["impact", "hit", "thud", "punch", "slam"],
  paper: ["paper", "page", "book", "flip", "cloth"],
  step: ["footstep", "step", "walk"],
  notify: ["notification", "alert", "ping", "confirmation", "maximize"],
};
const args = process.argv.slice(2);
const listen = args.includes("--listen");
const q = args.filter((a) => !a.startsWith("--")).join(" ").toLowerCase();
if (!q) throw new Error("usage: node tools/sfx.mjs <word> [--listen] [--online [--get N]]");
if (args.includes("--online")) {
  let key = ""; try { key = (fs.readFileSync(".env", "utf8").match(/^\s*FREESOUND_API_KEY\s*=\s*["']?([^"'\r\n]+)/m) || [])[1]?.trim() || ""; } catch { /* no .env */ }
  if (!key) { console.log("No FREESOUND_API_KEY in .env yet (free: make an account on freesound.org, then freesound.org/apiv2/apply)."); process.exit(1); }
  const get = args.includes("--get") ? Number(args[args.indexOf("--get") + 1]) : 0, words = q.replace(/\b\d+\b/g, "").trim();
  const u = new URL("https://freesound.org/apiv2/search/text/");
  u.search = new URLSearchParams({ query: words, filter: 'license:"Creative Commons 0" duration:[0 TO 8]', fields: "id,name,username,license,duration,previews,avg_rating,num_downloads,url", sort: "rating_desc", page_size: "15", token: key });
  const r = await fetch(u, { signal: AbortSignal.timeout(30e3) }); if (!r.ok) { console.log(`Freesound said ${r.status}`); process.exit(1); }
  const res = (await r.json()).results || [];
  if (!get) { res.forEach((s, i) => console.log(String(i + 1).padStart(2), `${s.name} (${s.duration.toFixed(1)} s, by ${s.username}, ${s.num_downloads} downloads)`)); console.log(`${res.length} CC0 sounds on Freesound. Download one: add --get N`); process.exit(0); }
  const s = res[get - 1]; if (!s) { console.log("no such number"); process.exit(1); }
  const dir = path.resolve("public", "sfx", "freesound"); fs.mkdirSync(dir, { recursive: true });
  const name = `${s.id}-${s.name.toLowerCase().replace(/\.[a-z0-9]+$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40)}.mp3`;
  const a = await fetch(s.previews["preview-hq-mp3"], { signal: AbortSignal.timeout(60e3) }); fs.writeFileSync(path.join(dir, name), Buffer.from(await a.arrayBuffer()));
  const cred = path.join(dir, "CREDITS.md"); if (!fs.existsSync(cred)) fs.writeFileSync(cred, "# Freesound sounds (all CC0: free for any use, no credit required; listed so we know where each came from)\n\n");
  fs.appendFileSync(cred, `- ${name}: "${s.name}" by ${s.username}, ${s.license}, ${s.url}\n`);
  console.log(`saved public/sfx/freesound/${name} (use staticFile("sfx/freesound/${name}"))`); process.exit(0);
}
const index = JSON.parse(fs.readFileSync("public/sfx/lib/index.json", "utf8"));
const terms = q.split(/\s+/).flatMap((t) => SYN[t] ?? [t]);
const hits = index
  .map((s) => ({ ...s, score: terms.filter((t) => s.words.some((w) => w.startsWith(t))).length }))
  .filter((s) => s.score > 0)
  .sort((a, b) => b.score - a.score || a.file.localeCompare(b.file));
hits.slice(0, 40).forEach((s, i) => console.log(String(i + 1).padStart(2), s.file));
console.log(`${hits.length} matches${hits.length > 40 ? " (first 40 shown)" : ""}. All CC0: free for ads, no credit needed.`);

if (listen && hits.length) {
  const ff = ffmpegFull();
  const dir = path.resolve("out", "sfx-listen");
  fs.mkdirSync(dir, { recursive: true });
  const pick = hits.slice(0, 12);
  const inputs = pick.flatMap((s) => ["-i", path.resolve("public", s.file)]);
  const chain = pick.map((_, i) => `[${i}:a]aresample=44100,aformat=channel_layouts=stereo,apad=pad_dur=0.6[a${i}]`).join(";");
  const cat = pick.map((_, i) => `[a${i}]`).join("") + `concat=n=${pick.length}:v=0:a=1[out]`;
  const out = path.join(dir, `${q.replace(/\W+/g, "-")}.mp3`);
  execFileSync(ff, ["-loglevel", "error", "-y", ...inputs, "-filter_complex", `${chain};${cat}`, "-map", "[out]", "-b:a", "192k", out]);
  console.log("listen:", path.relative(process.cwd(), out), "(in the order above)");
}
