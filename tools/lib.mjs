// Shared helpers: finding ffmpeg, running programs, reading video info, loudness.
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(ROOT);

// The full ffmpeg (winget install --id Gyan.FFmpeg -e --scope user), from PATH or from where winget puts it.
export function ffmpegFull() {
  if (spawnSync("ffmpeg", ["-version"]).status === 0) return "ffmpeg";
  const pkgs = path.join(process.env.LOCALAPPDATA ?? "", "Microsoft", "WinGet", "Packages");
  const found = fs.existsSync(pkgs) && fs.globSync("Gyan.FFmpeg*/*/bin/ffmpeg.exe", { cwd: pkgs })[0];
  if (!found) throw new Error("ffmpeg is missing. Install it with: winget install --id Gyan.FFmpeg -e --scope user");
  return path.join(pkgs, found);
}
export const ffmpeg = ffmpegFull();
const ffprobe = ffmpeg.replace(/ffmpeg(\.exe)?$/, "ffprobe$1");

export const run = (bin, args) => execFileSync(bin, args, { stdio: ["ignore", "ignore", "inherit"] });
/** ffmpeg prints its measurements on stderr. */
export const ffLog = (args) => {
  const r = spawnSync(ffmpeg, ["-hide_banner", "-nostats", ...args], { encoding: "utf8", maxBuffer: 64e6 });
  if (r.status !== 0) throw new Error(`ffmpeg failed:\n${r.stderr.slice(-1500)}`);
  return r.stderr;
};

export function probe(file) {
  const j = JSON.parse(execFileSync(ffprobe, ["-v", "error", "-show_streams", "-show_format", "-of", "json", file], { encoding: "utf8" }));
  const v = j.streams.find((s) => s.codec_type === "video");
  const turn = Math.abs(v?.side_data_list?.find((s) => s.rotation !== undefined)?.rotation ?? 0) % 180 === 90;
  return {
    duration: Number(j.format.duration),
    hasAudio: j.streams.some((s) => s.codec_type === "audio"),
    landscape: v ? (turn ? v.height > v.width : v.width > v.height) : false,
    hdr: ["arib-std-b67", "smpte2084"].includes(v?.color_transfer),
  };
}

export function loudness(file) {
  const t = ffLog(["-i", file, "-vn", "-af", "loudnorm=print_format=json", "-f", "null", "-"]);
  return JSON.parse(t.slice(t.lastIndexOf("{"), t.lastIndexOf("}") + 1));
}
/** The loudnorm filter that brings a measured file to `target` LUFS in one clean pass. */
export const toLoudness = (m, target) =>
  `loudnorm=I=${target}:TP=-1.5:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`;
