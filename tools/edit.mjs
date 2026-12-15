// Raw video → first cut. Cleans the picture and sound, writes down every word, removes the silences.
//   node tools/edit.mjs footage/inbox/IMG_1234.MOV --name why-my-code-works
//     --lang en|ar|auto   spoken language (default en)
//     --gap 0.35          pauses longer than this are cut (seconds)
//     --fit crop|blur     how a sideways video fills the phone screen (default blur, so screen recordings stay whole)
//     --sound             a video for a sound you add in the app: no transcript, no cuts, exported silent
//     --force             start the edit over (otherwise an existing edit.json is never overwritten)
// Writes public/footage/<name>.mp4 (clean copy), drafts/<name>/edit.json and drafts/<name>/transcript.md.
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { speechSegments, untighten } from "../src/edit/timeline.ts";
import { ffLog, loudness, probe, ROOT, run, ffmpeg, toLoudness } from "./lib.mjs";

const started = process.env.INIT_CWD ?? ROOT;
const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: { name: { type: "string" }, lang: { type: "string", default: "en" }, gap: { type: "string", default: "0.35" }, fit: { type: "string", default: "blur" }, sound: { type: "boolean" }, force: { type: "boolean" } },
});
const input = [path.resolve(started, positionals[0] ?? ""), path.resolve(ROOT, positionals[0] ?? "")].find((f) => positionals[0] && fs.existsSync(f));
if (!input || !/^[a-z0-9-]+$/.test(o.name ?? "")) {
  console.error("Usage: node tools/edit.mjs <video> --name short-name   (small letters, numbers and dashes)");
  process.exit(1);
}
const gap = Number(o.gap);
if (!(gap > 0)) throw new Error(`--gap must be a number of seconds, got "${o.gap}"`);
const dir = path.join("drafts", o.name);
const json = path.join(dir, "edit.json");
if (fs.existsSync(json) && !o.force) {
  console.error(`${json} already exists. Change that file, or add --force to start this edit over.`);
  process.exit(1);
}
fs.mkdirSync(dir, { recursive: true });
fs.mkdirSync("out", { recursive: true });

// 1. A clean 1080x1920, 30 fps copy. Phone HDR is converted to normal colours, or it looks washed out.
const info = probe(input);
const talk = !o.sound && info.hasAudio;
if (!o.sound && !info.hasAudio) console.log("This video has no sound, so it is treated as a --sound video.");
const tone = info.hdr ? "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv," : "";
const cover = "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920";
const picture =
  info.landscape && o.fit === "blur"
    ? `[0:v]${tone}fps=30,split[a][b];[a]${cover},boxblur=40:2,eq=brightness=-0.15[bg];[b]scale=1080:-2[fg];[bg][fg]overlay=0:(H-h)/2,setsar=1,format=yuv420p[v]`
    : `[0:v]${tone}fps=30,${cover},setsar=1,format=yuv420p[v]`;
// Voice: rumble out, light hiss removal, then an even loudness.
const cleanVoice = "highpass=f=75,afftdn=nr=10:nf=-40";
let audio = ["-an"];
if (info.hasAudio) {
  const wav = path.join("out", `${o.name}-clean.wav`);
  run(ffmpeg, ["-v", "error", "-y", "-i", input, "-vn", "-af", cleanVoice, "-ar", "48000", wav]);
  const m = loudness(wav);
  // A silent track measures as -inf: leave it alone.
  audio = ["-af", Number.isFinite(Number(m.input_i)) ? `${cleanVoice},${toLoudness(m, -16)}` : cleanVoice, "-c:a", "aac", "-b:a", "192k", "-ar", "48000"];
  fs.rmSync(wav);
}
const clean = path.join("public", "footage", `${o.name}.mp4`);
console.log("1/3 Cleaning the picture and sound…");
run(ffmpeg, ["-v", "error", "-y", "-i", input, "-filter_complex", picture, "-map", "[v]", ...(info.hasAudio ? ["-map", "0:a:0"] : []), "-c:v", "libx264", "-crf", "17", "-preset", "fast", "-g", "15", ...audio, "-movflags", "+faststart", clean]);
const { duration } = probe(clean);

// 2. Cut the silences first: the speech-to-text stretches words over long pauses, so it must not hear them.
let words = [];
let segments = [{ start: 0, end: duration }];
const round = (n) => Math.round(n * 100) / 100;
if (talk) {
  console.log("2/3 Cutting the silences…");
  const log = ffLog(["-i", clean, "-vn", "-af", `silencedetect=noise=-36dB:d=${Math.min(gap, 0.25)}`, "-f", "null", "-"]);
  const starts = [...log.matchAll(/silence_start: (-?[\d.]+)/g)].map((m) => Math.max(0, Number(m[1])));
  const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  const silences = starts.map((start, i) => ({ start, end: ends[i] ?? duration }));
  const spoken = speechSegments(silences, duration, gap);

  // 3. Words, on this computer (whisper.cpp): nothing is uploaded anywhere.
  console.log("3/3 Writing down what you said…");
  const big = "tools/whisper/models/ggml-large-v3-turbo-q5_0.bin";
  const model = fs.existsSync(big) ? big : "tools/whisper/models/ggml-base.en.bin";
  if (o.lang !== "en" && model !== big) throw new Error("Languages other than English need the large model: see README, Setup.");
  const wav = path.join("out", `${o.name}-16k.wav`);
  const base = path.join("out", `${o.name}-words`);
  const keep = spoken.map((s) => `between(t,${s.start},${s.end})`).join("+") || "0";
  run(ffmpeg, ["-v", "error", "-y", "-i", clean, "-vn", "-af", `asetnsamples=n=240,aselect='${keep}',asetpts=N/SR/TB`, "-ac", "1", "-ar", "16000", wav]);
  if (spoken.length) {
    run("tools/whisper/bin/Release/whisper-cli.exe", ["-m", model, "-f", wav, "-l", o.lang, "-ml", "1", "-sow", "-ojf", "-of", base, "-np", "-t", "8", "-nfa", "-dtw", model === big ? "large.v3.turbo" : "base.en"]);
    const heard = JSON.parse(fs.readFileSync(`${base}.json`, "utf8"))
      .transcription.map((t) => ({ text: t.text.trim(), start: t.offsets.from / 1000, end: t.offsets.to / 1000 }))
      .filter((w) => w.text && !/^[[(♪].*[\])♪]$/.test(w.text));
    words = untighten(spoken, heard).map((w) => ({ ...w, start: round(w.start), end: round(w.end) }));
  }
  segments = spoken.map((s) => {
    const text = words.filter((w) => (w.start + w.end) / 2 >= s.start && (w.start + w.end) / 2 < s.end).map((w) => w.text).join(" ");
    // Sound without words (a cough, a chair, the phone being put down) is left out, but stays in the file to bring back.
    return { start: round(s.start), end: round(s.end), text, ...(text ? {} : { drop: true }) };
  });
}

const edit = { source: `footage/${o.name}.mp4`, mode: talk ? "talk" : "sound", hook: "", captions: talk, texts: [], cutaways: [], sfx: [], segments, words };
fs.writeFileSync(json, JSON.stringify(edit, null, 1).replace(/\{\n\s+("text"|"start")[^{}]*\}/g, (m) => m.replace(/\n\s*/g, " ")));
const kept = segments.filter((s) => !s.drop).reduce((n, s) => n + s.end - s.start, 0);
fs.writeFileSync(
  path.join(dir, "transcript.md"),
  `# ${o.name}\n\n${duration.toFixed(1)} s recorded, ${kept.toFixed(1)} s after the automatic cut. Numbers match \`segments\` in edit.json (first = 0).\n\n` +
    segments.map((s, i) => `${i}. \`${s.start.toFixed(2)} to ${s.end.toFixed(2)}\` ${s.drop ? "*(dropped: no words)*" : (s.text ?? "")}`).join("\n") + "\n",
);
console.log(`Done: ${duration.toFixed(1)} s → ${kept.toFixed(1)} s, ${words.length} words.\nNext: read ${path.join(dir, "transcript.md")}, improve ${json}, then node tools/render.mjs ${o.name}`);
