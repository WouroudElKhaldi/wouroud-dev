// Renders everything a piece has. Never overwrites an older version.
//   node tools/render.mjs <name>            every JSON in drafts/<name>/
//   node tools/render.mjs <name> cover      only that one: edit, faceless, carousel or cover
// edit/faceless → vN.mp4 + vN-sheet.png (frames to check) · carousel → vN-slides/01.png… + vN-linkedin.pdf · cover → vN-cover.png
import fs from "node:fs";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import { ffmpeg, loudness, probe, run, toLoudness } from "./lib.mjs";

const [name, only] = process.argv.slice(2);
const dir = path.join("drafts", name ?? "");
const kinds = ["edit", "faceless", "carousel", "cover"].filter((k) => (!only || k === only) && fs.existsSync(path.join(dir, `${k}.json`)));
if (!name || !kinds.length) {
  console.error(`Nothing to render${name ? ` in ${dir}` : ""}. Usage: node tools/render.mjs <name> [edit|faceless|carousel|cover]`);
  process.exit(1);
}
const v = `v${Math.max(0, ...fs.readdirSync(dir).map((f) => Number(/^v(\d+)/.exec(f)?.[1] ?? 0))) + 1}`;
const remotion = (cmd, id, props, ...args) => run(process.execPath, ["node_modules/@remotion/cli/remotion-cli.js", cmd, "src/index.ts", id, ...args, `--props=${props}`, "--log=error"]);

for (const kind of kinds) {
  const props = path.join(dir, `${kind}.json`);
  const data = JSON.parse(fs.readFileSync(props, "utf8"));
  if (kind === "cover") {
    remotion("still", "Cover", props, path.join(dir, `${v}-cover.png`));
    console.log(path.join(dir, `${v}-cover.png`));
  } else if (kind === "carousel") {
    const out = path.join(dir, `${v}-slides`);
    remotion("render", "Carousel", props, out, "--sequence", "--image-format=png");
    const pdf = await PDFDocument.create();
    const files = fs.readdirSync(out).filter((f) => f.endsWith(".png")).sort((a, b) => Number(/\d+/.exec(a)) - Number(/\d+/.exec(b)));
    for (const [i, f] of files.entries()) {
      const to = path.join(out, `${String(i + 1).padStart(2, "0")}.png`);
      fs.renameSync(path.join(out, f), to);
      const img = await pdf.embedPng(fs.readFileSync(to));
      pdf.addPage([img.width, img.height]).drawImage(img, { x: 0, y: 0 });
    }
    pdf.setTitle(data.slides[0].title.replace(/[*\n]/g, " ").replace(/\s+/g, " ").trim());
    pdf.setAuthor("Wouroud El Khaldi");
    fs.writeFileSync(path.join(dir, `${v}-linkedin.pdf`), await pdf.save());
    console.log(`${out} (${files.length} slides)\n${path.join(dir, `${v}-linkedin.pdf`)}`);
  } else {
    const raw = path.join("out", `${name}-${kind}.mp4`);
    const final = path.join(dir, `${v}.mp4`);
    // A video for a sound from the app goes out with no audio track, so nothing fights the sound.
    const silent = kind === "edit" ? data.mode === "sound" && !data.sfx?.length : !data.scenes.some((s) => s.sfx);
    remotion("render", kind === "edit" ? "Edit" : "Faceless", props, raw, "--crf=17", ...(silent ? ["--muted"] : []));
    const m = silent ? null : loudness(raw);
    const level = m && Number.isFinite(Number(m.input_i)) && kind === "edit" && data.mode === "talk";
    run(ffmpeg, ["-v", "error", "-y", "-i", raw, "-c:v", "copy", ...(silent ? ["-an"] : level ? ["-af", toLoudness(m, -14), "-ar", "48000", "-c:a", "aac", "-b:a", "192k"] : ["-c:a", "copy"]), "-movflags", "+faststart", final]);
    fs.rmSync(raw);
    const { duration } = probe(final);
    run(ffmpeg, ["-v", "error", "-y", "-i", final, "-vf", `fps=${12 / duration},scale=270:-1,tile=6x2:padding=6`, "-frames:v", "1", "-update", "1", path.join(dir, `${v}-sheet.png`)]);
    console.log(`${final} (${duration.toFixed(1)} s${silent ? ", no sound: add it in the app" : ""})\n${path.join(dir, `${v}-sheet.png`)}`);
  }
}
