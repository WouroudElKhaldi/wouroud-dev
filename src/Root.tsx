import { Composition, Still } from "remotion";
import { FPS, REEL, SLIDE } from "./brand";
import { Edit, type EditProps } from "./edit/Edit";
import { place, totalFrames } from "./edit/timeline";
import { Faceless, type FacelessProps } from "./faceless/Faceless";
import { Carousel, type CarouselProps } from "./slides/Carousel";
import { Cover, type CoverProps } from "./slides/Cover";

// The defaults only fill the Studio preview. Real pieces pass their own JSON: node tools/render.mjs <name>
const edit: EditProps = { source: "footage/none.mp4", mode: "talk", segments: [], words: [] };
const faceless: FacelessProps = { scenes: [{ type: "line", seconds: 3, text: "Designed by a *developer*" }] };
const carousel: CarouselProps = { handle: "@its.wouroud.dev", slides: [{ type: "cover", title: "Designed by a *developer*" }] };
const cover: CoverProps = { title: "Designed by a *developer*" };

export const RemotionRoot = () => (
  <>
    <Composition id="Edit" component={Edit} {...REEL} fps={FPS} durationInFrames={30} defaultProps={edit} calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, totalFrames(place(props.segments, FPS))) })} />
    <Composition id="Faceless" component={Faceless} {...REEL} fps={FPS} durationInFrames={90} defaultProps={faceless} calculateMetadata={({ props }) => ({ durationInFrames: props.scenes.reduce((n, s) => n + Math.round(s.seconds * FPS), 0) })} />
    <Composition id="Carousel" component={Carousel} {...SLIDE} fps={1} durationInFrames={1} defaultProps={carousel} calculateMetadata={({ props }) => ({ durationInFrames: props.slides.length })} />
    <Still id="Cover" component={Cover} {...REEL} defaultProps={cover} />
  </>
);
