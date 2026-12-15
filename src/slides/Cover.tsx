// Reel cover. Text stays in the middle 3:4, because the profile grid crops the rest. From drafts/<name>/cover.json.
import { AbsoluteFill, Img, staticFile } from "remotion";
import { C } from "../brand";
import { Canvas, Rich } from "../ui";

export type CoverProps = { title: string; image?: string; dark?: boolean };

export const Cover = ({ title, image, dark }: CoverProps) => (
  <Canvas dark={dark}>
    {image ? (
      <>
        <Img src={staticFile(image)} style={{ position: "absolute", width: "100%", height: "100%", objectFit: "cover" }} />
        <AbsoluteFill style={{ background: "linear-gradient(transparent 38%, rgba(23,24,28,.92) 74%)" }} />
      </>
    ) : null}
    <div dir="auto" style={{ position: "absolute", left: 90, right: 90, top: 300, bottom: 320, display: "flex", flexDirection: "column", justifyContent: image ? "flex-end" : "center", fontWeight: 800, fontSize: title.length > 45 ? 116 : 140, lineHeight: 1.03, color: image ? C.paper : undefined, whiteSpace: "pre-line" }}>
      <div>
        <Rich text={title} />
      </div>
    </div>
  </Canvas>
);
