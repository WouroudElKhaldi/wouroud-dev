// Single source of truth for colours, fonts and safe areas. Described in identity/look.md: change both together.
import { staticFile } from "remotion";

export const C = {
  ink: "#17181C", // dark canvas, text on paper
  ink2: "#23252B", // panels on the dark canvas
  line: "#3A3D46", // borders and dots on dark
  paper: "#F7F2E9", // cream canvas, text on ink
  paper2: "#EAE2D3", // panels and dots on cream
  lilac: "#B79BF5", // the lead colour: the selection frame (soft, never dark purple)
  butter: "#F6CF65", // second accent: warnings, jokes, "look here"
  mint: "#6FD6B4", // works / passes / strings in code
  coral: "#FF7E6B", // bugs, errors, the bad version
  grey: "#9A9CA6", // quiet text on ink
  greyOnPaper: "#6A675F", // quiet text on cream
} as const;

export const FPS = 30;
export const REEL = { width: 1080, height: 1920 } as const;
export const SLIDE = { width: 1080, height: 1350 } as const; // 4:5, for Instagram carousels and the LinkedIn PDF

// One box that stays clear of the buttons on Instagram, TikTok and Shorts (platforms don't publish exact numbers: kept generous).
export const SAFE = { top: 230, bottom: 400, left: 80, right: 150 } as const;

export const DISPLAY = '"Bricolage Grotesque", "IBM Plex Sans Arabic", sans-serif';
export const MONO = '"JetBrains Mono", "IBM Plex Sans Arabic", monospace';

const face = (family: string, weight: string, file: string) =>
  `@font-face{font-family:"${family}";font-weight:${weight};src:url(${staticFile(`fonts/${file}`)}) format("woff2");font-display:block;}`;

export const fontFaceCss = () =>
  [
    face("Bricolage Grotesque", "200 800", "bricolage.woff2"),
    face("JetBrains Mono", "100 800", "jetbrains-mono.woff2"),
    face("IBM Plex Sans Arabic", "600", "plex-arabic-600.woff2"),
    face("IBM Plex Sans Arabic", "700 800", "plex-arabic-700.woff2"),
  ].join("\n");
