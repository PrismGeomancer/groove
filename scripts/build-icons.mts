/**
 * Writes src/app/icon.svg (the favicon) from the eye geometry, so the favicon can never
 * drift from the mark. Run: npm run icons
 */
import { writeFileSync } from "node:fs";
import { EYE, eyeSvgMarkup } from "../src/components/brand/eyeGeometry.ts";

// Square tile: the eye (240x160) scaled into a 64x64 rounded --ink square, iris centred.
const s = 58 / (EYE.outer.right - EYE.outer.left);
const x = 32 - EYE.cx * s;
const y = 32 - 77.2 * s; // 77.2 is the visual middle of the lids
const eye = eyeSvgMarkup({ simple: true }).replace(
  "<svg ",
  `<svg x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(EYE.w * s).toFixed(2)}" height="${(EYE.h * s).toFixed(2)}" `,
);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect width="64" height="64" rx="14" fill="#07070A"/>
${eye}
</svg>
`;

writeFileSync(new URL("../src/app/icon.svg", import.meta.url), svg);
console.log("wrote src/app/icon.svg");
