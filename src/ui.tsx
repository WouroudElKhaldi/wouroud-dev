// The shared look: the canvas, the selection frame, rich text and code. Every composition uses these.
import type { CSSProperties, ReactNode } from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { C, DISPLAY, fontFaceCss, MONO } from "./brand";

export const Fonts = () => <style>{fontFaceCss()}</style>;

/** A design tool's dotted canvas, dark or cream. */
export const Canvas = ({ dark = true, children }: { dark?: boolean; children?: ReactNode }) => (
  <AbsoluteFill
    style={{
      backgroundColor: dark ? C.ink : C.paper,
      backgroundImage: `radial-gradient(${dark ? C.line : "#D9CFBC"} 2.2px, transparent 2.6px)`,
      backgroundSize: "45px 45px",
      color: dark ? C.paper : C.ink,
      fontFamily: DISPLAY,
    }}
  >
    <Fonts />
    {children}
  </AbsoluteFill>
);

/** The signature: one word selected like a layer in a design tool. `grow` (0 to 1) draws it open. */
export const Select = ({ children, color = C.lilac, grow = 1, fill = true }: { children: ReactNode; color?: string; grow?: number; fill?: boolean }) => {
  const handle = (pos: CSSProperties) => (
    <span
      style={{
        position: "absolute",
        width: "0.2em",
        height: "0.2em",
        background: "#fff",
        border: `0.045em solid ${color}`,
        transform: `translate(-50%, -50%) scale(${grow})`,
        ...pos,
      }}
    />
  );
  return (
    <span style={{ position: "relative", display: "inline-block", whiteSpace: "nowrap", padding: "0 0.14em", margin: "0.06em 0.06em" }}>
      <span
        style={{
          position: "absolute",
          inset: 0,
          border: `0.05em solid ${color}`,
          background: fill ? `${color}38` : undefined,
          clipPath: `inset(-20% ${(1 - grow) * 100}% -20% -20%)`,
        }}
      />
      {handle({ left: 0, top: 0 })}
      {handle({ left: "100%", top: 0 })}
      {handle({ left: 0, top: "100%" })}
      {handle({ left: "100%", top: "100%" })}
      <span style={{ position: "relative" }}>{children}</span>
    </span>
  );
};

/** Text where *this part* gets the selection frame. */
export const Rich = ({ text, color, grow = 1 }: { text: string; color?: string; grow?: number }) => (
  <>
    {text.split(/(\*[^*]+\*)/).map((part, i) =>
      part.startsWith("*") && part.endsWith("*") && part.length > 2 ? (
        <Select key={i} color={color} grow={grow}>
          {part.slice(1, -1)}
        </Select>
      ) : (
        <span key={i}>{part}</span>
      ),
    )}
  </>
);

const TOKEN =
  /(\/\/.*$|--.*$|#\s.*$)|("[^"]*"|'[^']*'|`[^`]*`)|\b(const|let|var|function|return|if|else|for|while|await|async|import|from|export|default|new|try|catch|throw|class|extends|type|interface|true|false|null|undefined|SELECT|FROM|WHERE|AND|INSERT|INTO|UPDATE|SET|ALTER|TABLE|ADD|CONSTRAINT|EXCLUDE|USING|WITH|CREATE|INDEX|ON|BEGIN|COMMIT|public|private|foreach|fn|def)\b|\b(\d[\d_.]*)\b/g;

const colour = (line: string) => {
  const out: ReactNode[] = [];
  let at = 0;
  for (const m of line.matchAll(TOKEN)) {
    if (m.index > at) out.push(line.slice(at, m.index));
    const c = m[1] ? C.grey : m[2] ? C.mint : m[3] ? C.lilac : C.butter;
    out.push(
      <span key={m.index} style={{ color: c }}>
        {m[0]}
      </span>,
    );
    at = m.index + m[0].length;
  }
  out.push(line.slice(at));
  return out;
};

export type CodeProps = { code: string; title?: string; focus?: number[]; bad?: number[]; shown?: number; width?: number; max?: number };

/** A code panel that picks its own font size so the longest line fits. `shown` (0 to 1) types it in. */
export const Code = ({ code, title, focus, bad, shown = 1, width = 920, max = 44 }: CodeProps) => {
  const lines = code.replace(/\n$/, "").split("\n");
  const longest = Math.max(...lines.map((l) => l.length), 18);
  const size = Math.min(max, (width - 96) / (longest * 0.602));
  let left = Math.round(code.length * shown);
  return (
    <div style={{ width, background: C.ink2, border: `3px solid ${C.line}`, borderRadius: 18, overflow: "hidden", color: C.paper, textAlign: "left", direction: "ltr" }}>
      {title ? (
        <div style={{ fontFamily: MONO, fontSize: 28, color: C.grey, padding: "20px 34px", borderBottom: `3px solid ${C.line}` }}>{title}</div>
      ) : null}
      <div style={{ padding: "30px 0", fontFamily: MONO, fontSize: size, lineHeight: 1.6, fontWeight: 500 }}>
        {lines.map((l, i) => {
          const visible = l.slice(0, Math.max(0, left));
          left -= l.length + 1;
          const isBad = bad?.includes(i + 1);
          const on = focus?.includes(i + 1);
          return (
            <div
              key={i}
              style={{
                whiteSpace: "pre",
                minHeight: "1.6em",
                padding: "0 34px",
                borderLeft: `8px solid ${isBad ? C.coral : on ? C.lilac : "transparent"}`,
                background: isBad ? `${C.coral}26` : on ? `${C.lilac}26` : undefined,
                opacity: focus?.length && !on && !isBad ? 0.55 : 1,
              }}
            >
              {colour(visible)}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ease = (frame: number, from: number, frames = 8) =>
  interpolate(frame, [from, from + frames], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (t) => 1 - (1 - t) ** 3 });
