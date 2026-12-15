// The maths of an edit: which parts of the recording stay, and where every word lands after the cuts.
// Pure functions, used by the video (src/edit/Edit.tsx), the tools and the tests.
// Every time in edit.json is in seconds OF THE RECORDING, so nothing has to be re-timed when a cut changes.

export type Word = { text: string; start: number; end: number; key?: boolean };
export type Segment = { start: number; end: number; text?: string; drop?: boolean; zoom?: number };
export type Placed = { from: number; frames: number; start: number; end: number; zoom?: number };
export type OutWord = { text: string; from: number; to: number; key?: boolean; part?: number }; // part = which kept segment

/** Kept segments in order, each with its first frame and length in the finished video. */
export const place = (segments: Segment[], fps: number): Placed[] => {
  let from = 0;
  const out: Placed[] = [];
  for (const s of segments) {
    const frames = Math.round((s.end - s.start) * fps);
    if (s.drop || frames < 1) continue;
    out.push({ from, frames, start: s.start, end: s.end, zoom: s.zoom });
    from += frames;
  }
  return out;
};

export const totalFrames = (placed: Placed[]) => placed.reduce((n, p) => n + p.frames, 0);

/** Recording second → frame in the finished video. A moment that was cut snaps to the next kept moment. */
export const toFrame = (placed: Placed[], second: number, fps: number): number => {
  for (const p of placed) {
    if (second < p.start) return p.from;
    if (second < p.end) return Math.min(p.from + Math.round((second - p.start) * fps), p.from + p.frames);
  }
  return totalFrames(placed);
};

/** Words that survived the cuts, in frames of the finished video. */
export const placeWords = (placed: Placed[], words: Word[], fps: number): OutWord[] =>
  words.flatMap((w) => {
    const mid = (w.start + w.end) / 2;
    const p = placed.find((x) => mid >= x.start && mid < x.end);
    if (!p) return [];
    const at = (s: number) => p.from + Math.round((Math.min(Math.max(s, p.start), p.end) - p.start) * fps);
    const from = at(w.start);
    return [{ text: w.text, key: w.key, part: placed.indexOf(p), from, to: Math.max(from + 1, at(w.end)) }];
  });

/** Short caption lines: a new one after a cut, a pause, the end of a sentence, or when the line is full. */
export const captionLines = (words: OutWord[], fps: number, maxWords = 4, maxChars = 20): OutWord[][] => {
  const lines: OutWord[][] = [];
  let line: OutWord[] = [];
  for (const w of words) {
    const prev = line.at(-1);
    const chars = line.reduce((n, x) => n + x.text.length + 1, 0) + w.text.length;
    if (prev && (prev.part !== w.part || line.length >= maxWords || chars > maxChars || w.from - prev.to > fps * 0.6 || /[.!?؟…]$/.test(prev.text))) {
      lines.push(line);
      line = [];
    }
    line.push(w);
  }
  if (line.length) lines.push(line);
  return lines;
};

/** The parts that aren't silence, with a little air around each, joined when the pause between them is short. */
export const speechSegments = (silences: { start: number; end: number }[], duration: number, gap = 0.35, pad = 0.1): Segment[] => {
  const out: Segment[] = [];
  let cursor = 0;
  const add = (start: number, end: number) => {
    const s = { start: Math.max(0, start - pad), end: Math.min(duration, end + pad) };
    if (end - start < 0.08) return;
    const last = out.at(-1);
    if (last && s.start <= last.end) last.end = s.end;
    else out.push(s);
  };
  for (const s of silences) {
    if (s.end - s.start < gap) continue;
    add(cursor, s.start);
    cursor = s.end;
  }
  add(cursor, duration);
  return out;
};

/** Words heard in the tightened audio (silences already out) → their times in the recording. */
export const untighten = (segments: Segment[], words: Word[]): Word[] => {
  const total = segments.reduce((n, s) => n + s.end - s.start, 0);
  return words.flatMap((w) => {
    let before = 0;
    const mid = Math.min((w.start + w.end) / 2, total - 0.001);
    for (const s of segments) {
      const length = s.end - s.start;
      if (mid < before + length) {
        const at = (t: number) => s.start + Math.min(Math.max(t - before, 0), length);
        return [{ ...w, start: at(w.start), end: at(w.end) }];
      }
      before += length;
    }
    return [];
  });
};
