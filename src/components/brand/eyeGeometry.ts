/*
 * Groove eye geometry ("Wide Awake"), shared by the React component, the favicon and the
 * social images. viewBox 0 0 240 160, iris centred on (120, 80). The lids are the solid
 * area between an outer almond and the opening, each made of two cubic curves.
 * The upper lid's control heights are interpolated by `open` (0 = shut, 1 = open,
 * >1 = wide, used for the snap-back overshoot).
 */

export const EYE = {
  w: 240,
  h: 160,
  cx: 120,
  cy: 80,
  cornerY: 82.6,
  outer: { left: 10, right: 230, c1: 60.2, c2: 179.8, lowerC: 149.6 },
  inner: { left: 25.8, right: 214.2, c1: 68.6, c2: 171.4, lowerC: 132.8 },
  upper: { outerOpen: 1.3, outerShut: 114, innerOpen: 25.3, innerShut: 132.8 },
  /** The locked groove, at full detail and at small sizes. */
  locked: { r: 15.3, w: 8.6 },
  lockedSimple: { r: 24.9, w: 15.8 },
  pupilR: 3.1,
} as const;

/** The grooves around the locked groove. Each is broken twice: the vinyl glint. */
export const GROOVES = {
  radii: [26.8, 35.4],
  w: 3.35,
  arcs: [
    [62, 208],
    [242, 388],
  ],
} as const;

const f = (n: number) => Math.round(n * 100) / 100;
const mix = (shut: number, open: number, t: number) => f(shut + (open - shut) * t);

type Edge = { left: number; right: number; c1: number; c2: number };

/** One lid edge, drawn left to right, or right to left when `reverse`. */
function edge({ left, right, c1, c2 }: Edge, c: number, reverse = false): string {
  const y = EYE.cornerY;
  return reverse ? `C${c2} ${c} ${c1} ${c} ${left} ${y}` : `C${c1} ${c} ${c2} ${c} ${right} ${y}`;
}

const upperOuterC = (open: number) => mix(EYE.upper.outerShut, EYE.upper.outerOpen, open);
const upperInnerC = (open: number) => mix(EYE.upper.innerShut, EYE.upper.innerOpen, open);

/**
 * Both lids as one shape, so the corners stay sharp and seamless: the outer almond with
 * the opening cut out of it (fill with the even-odd rule).
 */
export function lidsPath(open: number): string {
  const { outer, cornerY } = EYE;
  return `M${outer.left} ${cornerY} ${edge(outer, upperOuterC(open))} ${edge(outer, outer.lowerC, true)} Z ${eyeClipPath(open)}`;
}

/** The opening between the lids, used as the iris clip. */
export function eyeClipPath(open: number): string {
  const { inner, cornerY } = EYE;
  return `M${inner.left} ${cornerY} ${edge(inner, upperInnerC(open))} ${edge(inner, inner.lowerC, true)} Z`;
}

export function arcPath(r: number, from: number, to: number): string {
  const point = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return `${f(EYE.cx + r * Math.cos(a))} ${f(EYE.cy + r * Math.sin(a))}`;
  };
  return `M${point(from)} A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${point(to)}`;
}

export function groovePaths(): string {
  return GROOVES.radii
    .flatMap((r) => GROOVES.arcs.map(([from, to]) => arcPath(r, from, to)))
    .join(" ");
}

/**
 * Static SVG markup of the open eye, for favicons and social images (no CSS variables,
 * no motion). `simple` drops the grooves so it survives 16-64px.
 */
export function eyeSvgMarkup({ simple = false }: { simple?: boolean } = {}): string {
  const { cx, cy } = EYE;
  const ring = simple ? EYE.lockedSimple : EYE.locked;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${EYE.w} ${EYE.h}">`,
    `<defs><clipPath id="c"><path d="${eyeClipPath(1)}"/></clipPath></defs>`,
    `<g clip-path="url(#c)">`,
    simple
      ? ""
      : `<path d="${groovePaths()}" fill="none" stroke="#EDE8DD" stroke-width="${GROOVES.w}"/>`,
    `<circle cx="${cx}" cy="${cy}" r="${ring.r}" fill="none" stroke="#FF3B2F" stroke-width="${ring.w}"/>`,
    simple ? "" : `<circle cx="${cx}" cy="${cy}" r="${EYE.pupilR}" fill="#EDE8DD"/>`,
    `</g>`,
    `<path d="${lidsPath(1)}" fill="#EDE8DD" fill-rule="evenodd"/>`,
    `</svg>`,
  ].join("");
}
