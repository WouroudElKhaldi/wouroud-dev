import assert from "node:assert/strict";
import { test } from "node:test";
import { captionLines, place, placeWords, speechSegments, toFrame, totalFrames, untighten } from "../src/edit/timeline.ts";

const FPS = 30;
const segs = [
  { start: 1, end: 3 },
  { start: 3, end: 5, drop: true },
  { start: 6, end: 7 },
];

test("dropped parts take no time", () => {
  const p = place(segs, FPS);
  assert.deepEqual(p.map((x) => [x.from, x.frames]), [[0, 60], [60, 30]]);
  assert.equal(totalFrames(p), 90);
});

test("a moment that was cut snaps to the next kept moment", () => {
  const p = place(segs, FPS);
  assert.equal(toFrame(p, 2, FPS), 30);
  assert.equal(toFrame(p, 4, FPS), 60);
  assert.equal(toFrame(p, 6.5, FPS), 75);
  assert.equal(toFrame(p, 99, FPS), 90);
});

test("words follow their segment, and cut words disappear", () => {
  const out = placeWords(place(segs, FPS), [
    { text: "kept", start: 1.5, end: 2 },
    { text: "cut", start: 3.5, end: 4 },
    { text: "late", start: 5.9, end: 6.4 }, // starts a little before the cut: clamped
  ], FPS);
  assert.deepEqual(out.map((w) => [w.text, w.from, w.to]), [["kept", 15, 30], ["late", 60, 72]]);
});

test("caption lines break at sentences, pauses and length", () => {
  const w = (text: string, from: number, to: number) => ({ text, from, to });
  const lines = captionLines([w("It", 0, 5), w("works.", 5, 10), w("On", 10, 15), w("my", 15, 20), w("machine", 60, 70)], FPS);
  assert.deepEqual(lines.map((l) => l.map((x) => x.text).join(" ")), ["It works.", "On my", "machine"]);
});

test("caption lines break where the video was cut", () => {
  const lines = captionLines([{ text: "second,", from: 0, to: 5, part: 0 }, { text: "there", from: 6, to: 9, part: 1 }], FPS);
  assert.equal(lines.length, 2);
});

test("words heard without the silences go back to their place in the recording", () => {
  const words = untighten([{ start: 1, end: 2 }, { start: 5, end: 6 }], [{ text: "a", start: 0.2, end: 0.5 }, { text: "b", start: 1.5, end: 1.8 }]);
  assert.deepEqual(words.map((w) => [w.text, w.start, +w.end.toFixed(2)]), [["a", 1.2, 1.5], ["b", 5.5, 5.8]]);
});

test("long silences are removed, short pauses stay", () => {
  const s = speechSegments([{ start: 0, end: 1 }, { start: 2, end: 2.2 }, { start: 3, end: 5 }], 6);
  assert.deepEqual(s, [{ start: 0.9, end: 3.1 }, { start: 4.9, end: 6 }]);
});
