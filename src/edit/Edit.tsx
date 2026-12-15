// Your own footage, edited: cuts, alternating punch-ins, captions, hook title, cutaways and sounds.
// Everything comes from drafts/<name>/edit.json (made by tools/edit.mjs, then improved by hand).
import { AbsoluteFill, Audio, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, DISPLAY, REEL, SAFE } from "../brand";
import { Code, ease, Fonts, Rich, Select } from "../ui";
import { captionLines, place, placeWords, toFrame, type OutWord, type Segment, type Word } from "./timeline";

type Timed = { from: number; to: number };
export type Overlay = Timed & { text: string; pos?: "top" | "middle" | "bottom"; style?: "label" | "meme" };
export type Cutaway = Timed & { src?: string; code?: string; title?: string; focus?: number[]; bad?: number[]; mode?: "full" | "card" };
export type EditProps = {
  source: string; // file in public/, e.g. "footage/my-video.mp4"
  mode: "talk" | "sound"; // sound = made for a sound you add in the app: the video is exported silent
  hook?: string; // title over the first seconds; *word* gets the selection frame
  hookSeconds?: number;
  captions?: boolean;
  segments: Segment[];
  words: Word[];
  texts?: Overlay[];
  cutaways?: Cutaway[];
  sfx?: { at: number; file: string; volume?: number }[];
};

const shadow = "0 4px 18px rgba(0,0,0,.65), 0 0 4px rgba(0,0,0,.8)";
const inSafe = { left: SAFE.left, right: SAFE.right } as const;

const Clip = ({ src, start, frames, zoom, muted }: { src: string; start: number; frames: number; zoom: number; muted: boolean }) => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  // Two-frame fades at each cut, so cuts never click.
  const volume = (f: number) => (frames < 6 ? 1 : interpolate(f, [0, 2, frames - 2, frames], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  return (
    <AbsoluteFill style={{ transform: `scale(${zoom + (frame / frames) * 0.015})`, transformOrigin: "50% 35%" }}>
      <OffthreadVideo
        src={staticFile(src)}
        trimBefore={Math.round(start * fps)}
        muted={muted}
        volume={volume}
        style={{ width: "100%", height: "100%", objectFit: "cover" }}
      />
    </AbsoluteFill>
  );
};

const Captions = ({ words }: { words: OutWord[] }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = captionLines(words, fps);
  const i = lines.findLastIndex((l) => l[0].from <= frame);
  const line = lines[i];
  if (!line || frame > line[line.length - 1].to + fps * 0.5) return null;
  return (
    <div
      dir="auto"
      style={{ position: "absolute", ...inSafe, bottom: SAFE.bottom + 40, textAlign: "center", fontFamily: DISPLAY, fontWeight: 800, fontSize: 80, lineHeight: 1.12, color: "#fff", textShadow: shadow }}
    >
      {line.map((w, n) => {
        const on = ease(frame, w.from, 4);
        return (
          <span key={n} style={{ opacity: 0.35 + 0.65 * on }}>
            {w.key ? <Select grow={on}>{w.text}</Select> : w.text}{" "}
          </span>
        );
      })}
    </div>
  );
};

const Title = ({ text, frames }: { text: string; frames: number }) => {
  const frame = useCurrentFrame();
  const out = interpolate(frame, [frames - 5, frames], [1, 0], { extrapolateLeft: "clamp" });
  return (
    <div style={{ position: "absolute", ...inSafe, top: SAFE.top, opacity: out }}>
      <div dir="auto" style={{ background: C.paper, color: C.ink, borderRadius: 14, padding: "30px 38px", fontFamily: DISPLAY, fontWeight: 800, fontSize: 78, lineHeight: 1.08, whiteSpace: "pre-line" }}>
        <Rich text={text} grow={ease(frame, 5, 9)} />
      </div>
    </div>
  );
};

const Label = ({ o }: { o: Overlay }) => {
  const grow = ease(useCurrentFrame(), 0, 5);
  const pos = o.pos === "bottom" ? { bottom: SAFE.bottom + 40 } : o.pos === "middle" ? { top: "44%" } : { top: SAFE.top };
  const meme = o.style === "meme";
  return (
    <div dir="auto" style={{ position: "absolute", ...inSafe, ...pos, textAlign: "center", fontFamily: DISPLAY, fontWeight: 800, fontSize: meme ? 70 : 58, lineHeight: 1.15 }}>
      <span
        style={
          meme
            ? { color: "#fff", textShadow: shadow, whiteSpace: "pre-line" }
            : { display: "inline-block", background: C.paper, color: C.ink, borderRadius: 12, padding: "16px 28px", whiteSpace: "pre-line", opacity: grow }
        }
      >
        <Rich text={o.text} grow={grow} />
      </span>
    </div>
  );
};

const Cut = ({ c, frames }: { c: Cutaway; frames: number }) => {
  const frame = useCurrentFrame();
  const inn = ease(frame, 0, 7);
  if (c.code)
    return (
      <AbsoluteFill style={{ background: `rgba(23,24,28,${0.8 * inn})`, alignItems: "center", justifyContent: "center", paddingBottom: 240, opacity: inn }}>
        <Code code={c.code} title={c.title} focus={c.focus} bad={c.bad} shown={Math.min(1, frame / Math.max(1, frames * 0.45))} />
      </AbsoluteFill>
    );
  if (!c.src) return null;
  const style = { width: "100%", height: "100%", objectFit: "cover" } as const;
  const media = /\.(mp4|mov|webm)$/i.test(c.src) ? <OffthreadVideo muted src={staticFile(c.src)} style={style} /> : <Img src={staticFile(c.src)} style={style} />;
  if (c.mode === "card")
    return (
      <div style={{ position: "absolute", left: SAFE.left, width: REEL.width - SAFE.left * 2, top: SAFE.top, height: 620, borderRadius: 18, overflow: "hidden", border: `6px solid ${C.paper}`, opacity: inn }}>
        {media}
      </div>
    );
  return <AbsoluteFill style={{ overflow: "hidden", transform: `scale(${1 + (frame / frames) * 0.05})` }}>{media}</AbsoluteFill>;
};

export const Edit = (p: EditProps) => {
  const { fps } = useVideoConfig();
  const placed = place(p.segments, fps);
  const span = (t: Timed) => {
    const from = toFrame(placed, t.from, fps);
    return { from, durationInFrames: Math.max(1, toFrame(placed, t.to, fps) - from) };
  };
  const hookFrames = Math.round((p.hookSeconds ?? 2.8) * fps);
  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <Fonts />
      {placed.map((s, i) => (
        <Sequence key={i} from={s.from} durationInFrames={s.frames} premountFor={fps}>
          <Clip src={p.source} start={s.start} frames={s.frames} zoom={s.zoom ?? (p.mode === "sound" ? 1 : i % 2 ? 1.1 : 1)} muted={p.mode === "sound"} />
        </Sequence>
      ))}
      {(p.cutaways ?? []).map((c, i) => {
        const s = span(c);
        return (
          <Sequence key={i} {...s} premountFor={fps}>
            <Cut c={c} frames={s.durationInFrames} />
          </Sequence>
        );
      })}
      {p.captions !== false && p.mode === "talk" ? <Captions words={placeWords(placed, p.words, fps)} /> : null}
      {(p.texts ?? []).map((o, i) => (
        <Sequence key={i} {...span(o)}>
          <Label o={o} />
        </Sequence>
      ))}
      {p.hook ? (
        <Sequence durationInFrames={hookFrames}>
          <Title text={p.hook} frames={hookFrames} />
        </Sequence>
      ) : null}
      {(p.sfx ?? []).map((s, i) => (
        <Sequence key={i} from={toFrame(placed, s.at, fps)}>
          <Audio src={staticFile(s.file)} volume={s.volume ?? 0.35} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
