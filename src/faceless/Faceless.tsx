// Reels without filming: big lines, code that types itself, A vs B, and chats. From drafts/<name>/faceless.json.
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, MONO, SAFE } from "../brand";
import { Canvas, Code, ease, Rich } from "../ui";

export type Scene = { seconds: number; dark?: boolean; sfx?: string } & (
  | { type: "line"; text: string; time?: string; small?: string }
  | { type: "code"; text?: string; title?: string; code: string; focus?: number[]; bad?: number[] }
  | { type: "vs"; text?: string; left: { label: string; text: string }; right: { label: string; text: string } }
  | { type: "chat"; title: string; messages: { me?: boolean; text: string }[] }
);
export type FacelessProps = { scenes: Scene[] };

const Big = ({ text, size = 108 }: { text: string; size?: number }) => {
  const f = useCurrentFrame();
  return (
    <div dir="auto" style={{ fontWeight: 800, fontSize: size, lineHeight: 1.06, whiteSpace: "pre-line", transform: `translateY(${(1 - ease(f, 0, 7)) * 40}px)` }}>
      <Rich text={text} grow={ease(f, 6, 9)} />
    </div>
  );
};

const View = ({ s }: { s: Scene }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dark = s.dark ?? true;
  const quiet = dark ? C.grey : C.greyOnPaper;
  const box = { position: "absolute", left: SAFE.left, right: SAFE.left, top: SAFE.top, bottom: SAFE.bottom, display: "flex", flexDirection: "column", justifyContent: "center", gap: 56 } as const;
  return (
    <Canvas dark={dark}>
      <div style={box}>
        {s.type === "line" ? (
          <>
            {s.time ? <div style={{ fontFamily: MONO, fontSize: 64, fontWeight: 600, color: dark ? C.butter : C.greyOnPaper, marginBottom: -20 }}>{s.time}</div> : null}
            <Big text={s.text} size={s.text.length > 60 ? 108 : 132} />
            {s.small ? <div dir="auto" style={{ fontSize: 56, lineHeight: 1.3, fontWeight: 500, color: quiet, opacity: ease(f, 12, 8) }}>{s.small}</div> : null}
          </>
        ) : null}
        {s.type === "code" ? (
          <>
            {s.text ? <Big text={s.text} size={120} /> : null}
            <Code max={62} code={s.code} title={s.title} focus={f > s.seconds * fps * 0.5 ? s.focus : undefined} bad={f > s.seconds * fps * 0.5 ? s.bad : undefined} shown={ease(f, 4, s.seconds * fps * 0.4)} />
          </>
        ) : null}
        {s.type === "vs" ? (
          <>
            {s.text ? <Big text={s.text} size={76} /> : null}
            {[s.left, s.right].map((side, i) => (
              <div key={i} style={{ opacity: ease(f, i * s.seconds * fps * 0.35, 7), background: i ? C.lilac : dark ? C.ink2 : C.paper2, color: i ? C.ink : undefined, borderRadius: 18, padding: "38px 44px" }}>
                <div style={{ fontFamily: MONO, fontSize: 36, opacity: 0.75, marginBottom: 14 }}>{side.label}</div>
                <div dir="auto" style={{ fontSize: 62, fontWeight: 800, lineHeight: 1.12 }}>{side.text}</div>
              </div>
            ))}
          </>
        ) : null}
        {s.type === "chat" ? (
          <>
            <div style={{ fontFamily: MONO, fontSize: 46, color: quiet }}>{s.title}</div>
            {s.messages.map((m, i) => (
              <div
                key={i}
                dir="auto"
                style={{ alignSelf: m.me ? "flex-end" : "flex-start", maxWidth: 820, background: m.me ? C.lilac : dark ? C.ink2 : C.paper2, color: m.me ? C.ink : undefined, borderRadius: 30, padding: "26px 36px", fontSize: 64, lineHeight: 1.2, fontWeight: 600, marginTop: -20, opacity: ease(f, (i * s.seconds * fps * 0.8) / s.messages.length, 4) }}
              >
                {m.text}
              </div>
            ))}
          </>
        ) : null}
      </div>
    </Canvas>
  );
};

export const Faceless = ({ scenes }: FacelessProps) => {
  const { fps } = useVideoConfig();
  let at = 0;
  return (
    <AbsoluteFill>
      {scenes.map((s, i) => {
        const from = at;
        const frames = Math.round(s.seconds * fps);
        at += frames;
        return (
          <Sequence key={i} from={from} durationInFrames={frames}>
            <View s={s} />
            {s.sfx ? <Audio src={staticFile(s.sfx)} volume={0.35} /> : null}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
