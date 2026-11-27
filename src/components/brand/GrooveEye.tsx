"use client";

import { useEffect, useId, useImperativeHandle, useRef, type Ref } from "react";
import {
  blinkFull,
  blinkResist,
  gsap,
  useGSAP,
  useInView,
  useReducedMotion,
  type Lid,
} from "@/motion";
import { EYE, GROOVES, eyeClipPath, groovePaths, lidsPath } from "./eyeGeometry";

export type BlinkMode = "resist" | "full" | "none";

export interface GrooveEyeHandle {
  /** The whole svg, for Flip / zoom transitions. */
  root: SVGSVGElement | null;
  /** The rotating record group. */
  iris: SVGGElement | null;
  /** Sets the lid immediately (0 = slit, 1 = open). */
  setLid: (open: number) => void;
  /** Returns the lid proxy so external timelines (the intro) can tween it. */
  lid: Lid;
  render: () => void;
  blinkResist: () => gsap.core.Timeline;
  blinkFull: () => gsap.core.Timeline;
  /** The locked groove flares bright red for a moment. */
  flare: () => gsap.core.Timeline;
  startSpin: () => void;
  stopSpin: () => void;
}

export interface GrooveEyeProps {
  /** Width in px (number) or any CSS length. Height follows the 3:2 viewBox. */
  size?: number | string;
  spinning?: boolean;
  blink?: BlinkMode;
  /** Initial / controlled lid opening, 0–1. */
  lidOpen?: number;
  /** Seconds per revolution. */
  period?: number;
  /**
   * "simple" drops the grooves and enlarges the locked groove so the mark survives small sizes
   * (nav, 16–64px). "auto" picks simple below 100px.
   */
  detail?: "auto" | "full" | "simple";
  /** When set, the mark is announced with this label; otherwise it's decorative. */
  title?: string;
  className?: string;
  ref?: Ref<GrooveEyeHandle>;
}

export function GrooveEye({
  size = 240,
  spinning = true,
  blink = "resist",
  lidOpen = 1,
  period = 14,
  detail = "auto",
  title,
  className,
  ref,
}: GrooveEyeProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const ids = { clip: `eye-clip-${uid}`, glow: `eye-glow-${uid}` };

  const svgRef = useRef<SVGSVGElement>(null);
  const irisRef = useRef<SVGGElement>(null);
  const lockRef = useRef<SVGGElement>(null);
  const flareRef = useRef<SVGCircleElement>(null);
  const clipRef = useRef<SVGPathElement>(null);
  const lidsRef = useRef<SVGPathElement>(null);
  const lid = useRef<Lid>({ open: lidOpen }).current;
  const spinTween = useRef<gsap.core.Tween | null>(null);
  const loopTween = useRef<gsap.core.Tween | null>(null);

  const reduced = useReducedMotion();
  const inView = useInView(svgRef);

  const render = () => {
    clipRef.current?.setAttribute("d", eyeClipPath(lid.open));
    lidsRef.current?.setAttribute("d", lidsPath(lid.open));
  };

  // Controlled lid (styleguide slider, intro start state).
  useEffect(() => {
    lid.open = lidOpen;
    render();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lidOpen]);

  // Tweens are created on first use, not on mount: an SVG transform measures its element,
  // and several eyes (footer, closing CTA) start far off-screen.
  const { contextSafe } = useGSAP(
    () => {
      spinTween.current = null;
      loopTween.current = null;
    },
    { scope: svgRef, dependencies: [period], revertOnUpdate: true },
  );
  const ensureTweens = contextSafe(() => {
    spinTween.current ??= gsap.to(irisRef.current, {
      rotation: "+=360",
      svgOrigin: `${EYE.cx} ${EYE.cy}`,
      duration: period,
      ease: "none",
      repeat: -1,
      paused: true,
    });
    // The locked groove circles endlessly, on its own clock.
    loopTween.current ??= gsap.to(lockRef.current, {
      rotation: "+=360",
      svgOrigin: `${EYE.cx} ${EYE.cy}`,
      duration: 2.4,
      ease: "none",
      repeat: -1,
      paused: true,
    });
  });

  // Spin only while visible and allowed.
  useEffect(() => {
    const active = inView && !reduced;
    if (active) ensureTweens();
    if (active && spinning) spinTween.current?.play();
    else spinTween.current?.pause();
    if (active) loopTween.current?.play();
    else loopTween.current?.pause();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, reduced, spinning]);

  // Blink scheduling: resist every 6–9s; "full" blinks once on first sight, then resists.
  const playedFull = useRef(false);
  useEffect(() => {
    if (reduced || blink === "none" || !inView) return;
    let call: gsap.core.Tween | null = null;
    let tl: gsap.core.Timeline | null = null;
    const schedule = () => {
      call = gsap.delayedCall(gsap.utils.random(6, 9), () => {
        tl = blinkResist(lid, render);
        tl.eventCallback("onComplete", schedule);
      });
    };
    if (blink === "full" && !playedFull.current) {
      playedFull.current = true;
      call = gsap.delayedCall(0.6, () => {
        tl = blinkFull(lid, render);
        tl.eventCallback("onComplete", schedule);
      });
    } else {
      schedule();
    }
    return () => {
      call?.kill();
      tl?.kill();
      lid.open = Math.max(lid.open, lidOpen);
      render();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blink, reduced, inView]);

  useImperativeHandle(ref, () => ({
    get root() {
      return svgRef.current;
    },
    get iris() {
      return irisRef.current;
    },
    lid,
    render,
    setLid: (open: number) => {
      lid.open = open;
      render();
    },
    blinkResist: contextSafe(() => blinkResist(lid, render)) as () => gsap.core.Timeline,
    blinkFull: contextSafe(() => blinkFull(lid, render)) as () => gsap.core.Timeline,
    flare: contextSafe(() =>
      gsap
        .timeline()
        .fromTo(
          flareRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.18, ease: "power2.out" },
        )
        .to(flareRef.current, { opacity: 0, duration: 0.9, ease: "power2.inOut" }, "+=0.15"),
    ) as () => gsap.core.Timeline,
    startSpin: () => {
      ensureTweens();
      spinTween.current?.play();
    },
    stopSpin: () => spinTween.current?.pause(),
  }));

  const width = typeof size === "number" ? `${size}px` : size;
  const simple =
    detail === "simple" || (detail === "auto" && typeof size === "number" && size < 100);
  const ring = simple ? EYE.lockedSimple : EYE.locked;
  const a11y = title
    ? { role: "img" as const, "aria-label": title }
    : { "aria-hidden": true as const };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${EYE.w} ${EYE.h}`}
      className={className}
      style={{ width, height: "auto", aspectRatio: `${EYE.w} / ${EYE.h}`, overflow: "visible" }}
      focusable="false"
      {...a11y}
    >
      <defs>
        <clipPath id={ids.clip}>
          <path ref={clipRef} d={eyeClipPath(lidOpen)} />
        </clipPath>
        <filter id={ids.glow} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <g clipPath={`url(#${ids.clip})`}>
        {/* The record. Everything in this group turns. */}
        <g ref={irisRef}>
          {/* Invisible disc: keeps the group's bounds centred on the spindle. */}
          <circle cx={EYE.cx} cy={EYE.cy} r={GROOVES.radii[1] + GROOVES.w} fill="none" />
          {!simple && (
            <path d={groovePaths()} fill="none" stroke="var(--paper)" strokeWidth={GROOVES.w} />
          )}
        </g>

        {/* The locked groove: a red ring with a bright pulse that never stops. */}
        <circle
          cx={EYE.cx}
          cy={EYE.cy}
          r={ring.r}
          fill="none"
          stroke="var(--onair)"
          strokeWidth={ring.w}
        />
        <g ref={lockRef} filter={`url(#${ids.glow})`}>
          <circle
            cx={EYE.cx}
            cy={EYE.cy}
            r={ring.r}
            fill="none"
            stroke="#ff8a7a"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeDasharray={`${(2 * Math.PI * ring.r * 0.16).toFixed(2)} 999`}
          />
        </g>
        <circle
          ref={flareRef}
          cx={EYE.cx}
          cy={EYE.cy}
          r={ring.r}
          fill="none"
          stroke="var(--onair)"
          strokeWidth={ring.w + 3}
          opacity="0"
          filter={`url(#${ids.glow})`}
        />

        {/* Spindle: the pupil. */}
        {!simple && <circle cx={EYE.cx} cy={EYE.cy} r={EYE.pupilR} fill="var(--paper)" />}
      </g>

      {/* Lids. The upper one is heavier. */}
      <path ref={lidsRef} d={lidsPath(lidOpen)} fill="var(--paper)" fillRule="evenodd" />
    </svg>
  );
}
