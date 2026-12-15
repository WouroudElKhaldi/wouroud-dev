// Carousels: one frame = one slide, so a single render gives every picture. From drafts/<name>/carousel.json.
import { useCurrentFrame } from "remotion";
import { C, MONO } from "../brand";
import { Canvas, Code, Rich } from "../ui";

export type Slide = { dark?: boolean; title: string; body?: string } & ({ type: "cover" | "text" | "end" } | { type: "code"; file?: string; code: string; focus?: number[]; bad?: number[] });
export type CarouselProps = { handle: string; slides: Slide[] };

export const Carousel = ({ handle, slides }: CarouselProps) => {
  const i = useCurrentFrame();
  const s = slides[i];
  const dark = s.dark ?? true;
  const cover = s.type === "cover";
  const quiet = dark ? C.grey : C.greyOnPaper;
  return (
    <Canvas dark={dark}>
      <div style={{ position: "absolute", inset: "90px 80px 150px", display: "flex", flexDirection: "column", justifyContent: cover ? "flex-end" : "center", gap: 44 }}>
        <div dir="auto" style={{ fontWeight: 800, fontSize: cover ? (s.title.length > 60 ? 104 : 124) : 78, lineHeight: 1.04, letterSpacing: "-0.015em", whiteSpace: "pre-line" }}>
          <Rich text={s.title} />
        </div>
        {s.type === "code" ? <Code code={s.code} title={s.file} focus={s.focus} bad={s.bad} width={920} /> : null}
        {s.body ? <div dir="auto" style={{ fontSize: cover ? 46 : 44, lineHeight: 1.36, fontWeight: 500, color: cover ? quiet : undefined, whiteSpace: "pre-line" }}>{s.body}</div> : null}
      </div>
      <div style={{ position: "absolute", left: 80, right: 80, bottom: 62, display: "flex", justifyContent: "space-between", fontFamily: MONO, fontSize: 28, color: quiet }}>
        <span>{handle}</span>
        <span>{cover ? "swipe →" : `${i + 1}/${slides.length}`}</span>
      </div>
    </Canvas>
  );
};
