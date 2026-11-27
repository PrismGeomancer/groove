"use client";

import { useRef } from "react";
import { CoverArt } from "@/components/art/CoverArt";
import { GrooveEye, OnAirLight, Record, Tonearm, type GrooveEyeHandle } from "@/components/brand";
import { EYE } from "@/components/brand/eyeGeometry";
import { PostCard } from "@/components/sections/PostCard";
import { copy, getArtist, posts } from "@/data";
import { blinkFull, blinkResist, deleteLine, gsap, typeLine, useGSAP } from "@/motion";
import timing from "./timing.json";

/*
 * The 15-second launch video, as a page. One GSAP master timeline whose beats all come
 * from timing.json (the soundtrack script reads the same file). It is captured frame by
 * frame: the global GSAP clock is paused and window.__seek(t) steps it, so the real
 * components (the Groove eye, records, tonearm, post cards) render exactly as on the site.
 *   ?live      play in real time (for preview)
 *   ?t=5.2     freeze on one moment
 */

const T = timing;
const c = copy.intro;

declare global {
  interface Window {
    __seek?: (t: number) => void;
    __ready?: boolean;
  }
}

const CARDS = [
  { post: "p02", style: { left: 70, top: 120 } },
  { post: "p05", style: { right: 70, top: 100 } },
  { post: "p04", style: { left: 100, top: 740 } },
  { post: "p03", style: { right: 100, top: 750 } },
] as const;

const SLEEVES = ["tired-eyes", "velvet-3am", "juno-static", "cafecito", "mx-dowse"] as const;

const STATUS = [
  { text: c.status[0], style: { right: 1920 - 640, top: 372 }, align: "right" },
  { text: c.status[1], style: { left: 1280, top: 396 }, align: "left" },
  { text: c.status[2], style: { right: 1920 - 640, top: 600 }, align: "right" },
] as const;

export default function LaunchVideo() {
  const root = useRef<HTMLDivElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const clockBlock = useRef<HTMLDivElement>(null);
  const onAirLit = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLSpanElement>(null);
  const caret = useRef<HTMLSpanElement>(null);
  const eyeBox = useRef<HTMLDivElement>(null);
  const eye = useRef<GrooveEyeHandle>(null);
  const statuses = useRef<(HTMLSpanElement | null)[]>([]);
  const status4 = useRef<HTMLSpanElement>(null);
  const fans = useRef<HTMLSpanElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const roster = useRef<HTMLDivElement>(null);
  const tease = useRef<HTMLDivElement>(null);
  const arm = useRef<SVGGElement>(null);
  const armBox = useRef<HTMLDivElement>(null);
  const endLines = useRef<(HTMLSpanElement | null)[]>([]);
  const tagline = useRef<HTMLSpanElement>(null);
  const taglineCaret = useRef<HTMLSpanElement>(null);
  const cta = useRef<HTMLDivElement>(null);
  const endMeta = useRef<HTMLParagraphElement>(null);

  useGSAP(
    () => {
      const q = new URLSearchParams(window.location.search);
      const live = q.has("live");
      if (!live) gsap.globalTimeline.pause();
      const base = gsap.globalTimeline.time();

      const handle = eye.current!;
      const lid = handle.lid;
      const $ = (sel: string) => root.current!.querySelectorAll<HTMLElement>(sel);

      const centreOffset = (el: Element) => {
        const a = el.getBoundingClientRect();
        const b = eyeBox.current!.getBoundingClientRect();
        return { x: b.left + b.width / 2 - (a.left + a.width / 2), y: b.top + b.height / 2 - (a.top + a.height / 2) };
      };

      const tl = gsap.timeline();

      // ─── 0 · everyone's asleep ────────────────────────────────────────────────
      tl.set(caret.current, { autoAlpha: 0 }, 0);
      tl.fromTo(clock.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25 }, T.clockIn);
      const setClock = (v: string, strong = false) => {
        clock.current!.textContent = v;
        if (strong) clock.current!.style.color = "var(--paper)";
      };
      T.clockTicks.forEach((at, i) => tl.call(setClock, [c.clock[i + 1]!], at));
      tl.call(setClock, [c.clock[3]!, true], T.three);

      // ON AIR: two flickers, then steady
      const lit = onAirLit.current!;
      tl.set(lit, { autoAlpha: 0 }, 0)
        .to(lit, { autoAlpha: 0.9, duration: 0.04, ease: "none" }, T.three)
        .to(lit, { autoAlpha: 0.1, duration: 0.06, ease: "none" }, T.three + 0.09)
        .to(lit, { autoAlpha: 0.75, duration: 0.03, ease: "none" }, T.three + 0.2)
        .to(lit, { autoAlpha: 0, duration: 0.04, ease: "none" }, T.three + 0.27)
        .to(lit, { autoAlpha: 1, duration: 0.25, ease: "power2.out" }, T.three + 0.38);

      tl.set(caret.current, { autoAlpha: 1 }, T.three);
      tl.add(typeLine(line.current!, c.asleep, { cps: T.typeCps }), T.asleepAt);
      tl.add(deleteLine(line.current!, { cps: 70 }), T.deleteAt);
      tl.add(typeLine(line.current!, c.notEveryone, { cps: T.typeCps }), T.retypeAt);

      // the eye opens and the record starts to turn
      tl.fromTo(eyeBox.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, T.eyeOpenAt);
      tl.to(lid, { open: 1, duration: T.eyeOpenDur, ease: "power2.inOut", onUpdate: handle.render }, T.eyeOpenAt);
      // The iris is driven from this timeline (not the eye's own spin) so any frame can be
      // rendered on its own and still match a sequential run.
      tl.to(
        handle.iris,
        { rotation: "+=360", svgOrigin: `${EYE.cx} ${EYE.cy}`, duration: 5, ease: "none", repeat: 3 },
        T.spinAt,
      );

      // ─── 1 · the agent wakes up ───────────────────────────────────────────────
      tl.to([line.current, caret.current], { autoAlpha: 0, duration: 0.2 }, T.agent - 0.1);
      const sEls = [...statuses.current, status4.current].filter(Boolean) as HTMLSpanElement[];
      sEls.forEach((el, i) => {
        const at = T.agent + i * T.statusGap;
        tl.set(el, { autoAlpha: 1 }, at);
        tl.add(typeLine(el, `› ${c.status[i]}`, { cps: T.statusCps }), at);
      });

      const cardEls = cards.current.filter(Boolean) as HTMLDivElement[];
      cardEls.forEach((el, i) => {
        const o = centreOffset(el);
        tl.fromTo(
          el,
          { x: o.x, y: o.y, scale: 0.12, rotation: i % 2 ? 14 : -14, autoAlpha: 0 },
          { x: 0, y: 0, scale: 1, rotation: i % 2 ? 2.2 : -2.2, autoAlpha: 1, duration: 0.55, ease: "back.out(1.5)" },
          T.cardsAt[i],
        );
      });

      const fanState = { n: 1 };
      tl.set(fans.current, { autoAlpha: 1 }, T.fansAt);
      tl.to(
        fanState,
        {
          n: T.fansTarget,
          duration: T.fansEnd - T.fansAt,
          ease: "expo.in",
          onUpdate: () => {
            fans.current!.textContent = `› ${c.fans(Math.max(1, Math.round(fanState.n)))}`;
          },
        },
        T.fansAt,
      );

      // it resists the blink; everything collapses into the iris
      const resist = blinkResist(lid, handle.render);
      tl.add(resist.timeScale(resist.duration() / T.resistDur), T.resist);
      tl.to(
        [...sEls, fans.current, ...cardEls],
        {
          x: (_i: number, el: Element) => (cardEls.includes(el as HTMLDivElement) ? centreOffset(el).x : centreOffset(el).x),
          y: (_i: number, el: Element) => centreOffset(el).y,
          scale: 0.08,
          autoAlpha: 0,
          duration: 0.45,
          ease: "power3.in",
          stagger: 0.035,
        },
        T.collapseAt,
      );

      // the locked groove flares, and we fall into the iris
      tl.to(clockBlock.current, { autoAlpha: 0, duration: 0.3 }, T.zoomAt - 0.15);
      tl.add(handle.flare().timeScale(1.7), T.flareAt);
      tl.to(eyeBox.current, { scale: 4.4, duration: T.zoomDur, ease: "power3.in" }, T.zoomAt);

      // ─── 2 · the roster ───────────────────────────────────────────────────────
      tl.fromTo(
        roster.current,
        { clipPath: "circle(0% at 50% 46%)" },
        { clipPath: "circle(110% at 50% 46%)", duration: 0.5, ease: "power3.inOut" },
        T.rosterAt,
      );
      tl.set(eyeBox.current, { autoAlpha: 0 }, T.rosterAt + 0.5);
      tl.from($("[data-roster-head]"), { autoAlpha: 0, y: 14, duration: 0.4, stagger: 0.08 }, T.sleevesAt - 0.1);
      tl.from(
        $("[data-sleeve]"),
        { yPercent: 18, autoAlpha: 0, duration: 0.55, ease: "power3.out", stagger: 0.09 },
        T.sleevesAt,
      );
      tl.from(
        $("[data-disc]"),
        { x: -170, duration: 0.6, ease: "power3.out", stagger: 0.06 },
        T.recordsAt,
      );
      tl.from(
        $("[data-sleeve-meta]"),
        { autoAlpha: 0, y: 10, duration: 0.35, stagger: 0.09 },
        T.sleevesAt + 0.25,
      );
      tl.from(
        $("[data-roster-line]"),
        { yPercent: 115, duration: 0.6, ease: "power3.out", stagger: 0.12 },
        T.headlineAt,
      );
      tl.from($("[data-roster-sub]"), { autoAlpha: 0, duration: 0.4 }, T.headlineAt + 0.45);
      $("[data-tick]").forEach((el, i) => {
        tl.fromTo(
          el,
          { autoAlpha: 0, scale: 1.7, y: 6 },
          { autoAlpha: 1, scale: 1, y: 0, duration: 0.22, ease: "back.out(2)" },
          T.ticksAt + i * T.tickStep,
        );
      });

      // ─── 3 · side B, coming soon (1 second) ───────────────────────────────────
      tl.set(tease.current, { xPercent: 100 }, 0);
      tl.fromTo(
        tease.current,
        { xPercent: 100 },
        { xPercent: 0, duration: 0.25, ease: "power3.out" },
        T.teaseAt,
      );
      tl.from($("[data-tease-item]"), { autoAlpha: 0, x: 40, duration: 0.3, stagger: 0.07, ease: "power3.out" }, T.teaseAt + 0.18);
      tl.from($("[data-tease-disc]"), { scale: 0.86, rotation: -40, duration: 0.5, ease: "power3.out" }, T.teaseAt);
      tl.to(tease.current, { xPercent: -100, duration: 0.2, ease: "power2.in" }, T.teaseHoldEnd);
      tl.set(roster.current, { autoAlpha: 0 }, T.teaseHoldEnd + 0.2);

      // ─── 4 · the needle drops, locked in the groove ───────────────────────────
      tl.set(eyeBox.current, { scale: 1.2, autoAlpha: 0 }, T.eyeBackAt - 0.01);
      tl.to(eyeBox.current, { autoAlpha: 1, scale: 1.12, duration: 0.45, ease: "power2.out" }, T.eyeBackAt);
      tl.set(arm.current, { rotation: -30, svgOrigin: "92 34" }, 0);
      tl.fromTo(armBox.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, T.armAt);
      tl.to(arm.current, { rotation: 0, svgOrigin: "92 34", duration: T.dropAt - T.armAt, ease: "power2.inOut" }, T.armAt);
      tl.to(arm.current, { rotation: -1.4, svgOrigin: "92 34", duration: 0.07, ease: "power1.out" }, T.dropAt);
      tl.to(arm.current, { rotation: 0, svgOrigin: "92 34", duration: 0.12, ease: "power1.in" }, T.dropAt + 0.07);
      tl.add(handle.flare().timeScale(1.5), T.lockAt);
      tl.set([line.current, caret.current], { autoAlpha: 1 }, T.lockedTextAt);
      tl.add(typeLine(line.current!, c.locked, { cps: T.lockedCps }), T.lockedTextAt);

      // ─── 5 · end card ─────────────────────────────────────────────────────────
      tl.to([line.current, caret.current], { autoAlpha: 0, duration: 0.25 }, T.endAt - 0.05);
      tl.to(armBox.current, { autoAlpha: 0, x: 60, duration: 0.35, ease: "power2.in" }, T.endAt);
      tl.to(eyeBox.current, { y: -284, scale: 0.5, duration: 0.7, ease: "power3.inOut" }, T.eyeUpAt);
      tl.set(endLines.current, { yPercent: 112 }, 0);
      endLines.current.forEach((el, i) => {
        tl.fromTo(el, { yPercent: 112 }, { yPercent: 0, duration: 0.7, ease: "power3.out" }, T.headlineEndAt + i * 0.14);
      });
      tl.set(taglineCaret.current, { autoAlpha: 1 }, T.taglineAt);
      tl.add(typeLine(tagline.current!, copy.closing.line, { cps: T.taglineCps }), T.taglineAt);
      tl.set(taglineCaret.current, { autoAlpha: 0 }, T.ctaAt + 0.1);
      tl.fromTo(
        cta.current,
        { autoAlpha: 0, scale: 0.88, y: 14 },
        { autoAlpha: 1, scale: 1, y: 0, duration: 0.5, ease: "back.out(1.8)" },
        T.ctaAt,
      );
      tl.fromTo(endMeta.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, T.ctaAt + 0.2);
      const full = blinkFull(lid, handle.render);
      tl.add(full.timeScale(full.duration() / T.blinkDur), T.blinkAt);

      tl.set({}, {}, T.duration);

      // Frame stepping for the capture script.
      window.__seek = (t: number) => {
        if (live) return;
        gsap.globalTimeline.time(base + t, false);
        // CSS animations (caret, grain, pulses) follow the same clock.
        document.getAnimations().forEach((a) => {
          a.pause();
          a.currentTime = t * 1000;
        });
      };
      const tParam = q.get("t");
      document.fonts.ready.then(() => {
        if (tParam !== null) window.__seek?.(Number(tParam));
        else window.__seek?.(0);
        window.__ready = true;
      });
    },
    { scope: root },
  );

  const sleeveArtists = SLEEVES.map((id) => getArtist(id));
  const cardPosts = CARDS.map((cd) => posts.find((p) => p.id === cd.post)!);
  const mono = "font-mono tracking-[0.06em]";

  return (
    <div ref={root} className="fixed inset-0 overflow-hidden bg-ink text-paper" style={{ width: 1920, height: 1080 }}>
      {/* Clock + ON AIR */}
      <div ref={clockBlock} className="absolute inset-x-0 top-[78px] flex flex-col items-center gap-7">
        <span ref={clock} className={`invisible text-[52px] tracking-[0.14em] text-paper-dim tabular-nums ${mono}`}>
          {c.clock[0]}
        </span>
        <div className="relative scale-[1.55]">
          <OnAirLight on={false} size="lg" />
          <div ref={onAirLit} className="absolute inset-0 invisible">
            <OnAirLight on flicker={false} size="lg" />
          </div>
        </div>
      </div>

      {/* Post cards that fly out of the iris */}
      {CARDS.map((cd, i) => (
        <div
          key={cd.post}
          ref={(el) => {
            cards.current[i] = el;
          }}
          className="invisible absolute origin-center"
          style={{ ...cd.style, transform: "scale(1.0)" }}
        >
          <PostCard post={cardPosts[i]!} />
        </div>
      ))}

      {/* The Groove eye */}
      <div ref={eyeBox} className="invisible absolute left-1/2 top-[500px] will-change-transform" style={{ width: 560, marginLeft: -280, marginTop: -187 }}>
        <GrooveEye ref={eye} size="100%" lidOpen={0} spinning={false} blink="none" period={5} />
      </div>

      {/* Status lines */}
      {STATUS.map((s, i) => (
        <span
          key={s.text}
          ref={(el) => {
            statuses.current[i] = el;
          }}
          className={`invisible absolute whitespace-nowrap text-[26px] text-paper-dim ${mono}`}
          style={{ ...s.style, textAlign: s.align }}
        />
      ))}
      <span
        ref={status4}
        className={`invisible absolute inset-x-0 top-[742px] text-center text-[26px] text-paper-dim ${mono}`}
      />
      <span
        ref={fans}
        className={`invisible absolute left-[1280px] top-[610px] text-[30px] text-onair tabular-nums ${mono}`}
      />

      {/* typeLine slot */}
      <p className={`absolute inset-x-0 top-[800px] h-12 text-center text-[40px] text-paper ${mono}`}>
        <span ref={line} />
        <span ref={caret} className="caret invisible !h-[0.9em]" />
      </p>

      {/* Tonearm */}
      <div ref={armBox} className="invisible absolute" style={{ left: 913, top: 10 }}>
        <Tonearm height={580} armRef={arm} />
      </div>

      {/* Roster */}
      <div ref={roster} className="absolute inset-0 bg-ink" style={{ clipPath: "circle(0% at 50% 46%)" }}>
        <div className={`absolute left-[110px] top-[84px] flex items-center gap-4 text-[24px] uppercase text-paper-dim ${mono}`} data-roster-head>
          <span aria-hidden className="live-dot" />
          <span>The roster</span>
        </div>
        <div className={`absolute right-[110px] top-[84px] text-[24px] uppercase text-paper-dim ${mono}`} data-roster-head>
          GRV-001 · Side A
        </div>

        <div className="absolute left-[110px] top-[190px] flex gap-[60px]">
          {sleeveArtists.map((a) => (
            <div key={a.id} className="relative h-[270px] w-[270px]">
              <div data-disc className="absolute inset-0 translate-x-[100px]">
                <Record size={270} mode="always" period={4} catalogNo={a.catalogNo} labelColors={[a.palette[1], a.palette[0]]} />
              </div>
              <div data-sleeve className="relative h-full w-full overflow-hidden rounded-[6px] border border-line-strong shadow-[14px_0_30px_-8px_rgb(0_0_0/0.7)]">
                <CoverArt artist={a} aspect="square" />
              </div>
              <div data-sleeve-meta className="absolute left-0 top-[290px] w-[270px]">
                <p className="font-expanded text-[28px] uppercase leading-none tracking-[0.04em]">{a.name}</p>
                <p className={`mt-3 flex items-center gap-4 text-[22px] ${mono}`}>
                  <span className="text-paper-dim">{a.ticker}</span>
                  <span data-tick className="text-onair">
                    +1%
                  </span>
                </p>
              </div>
            </div>
          ))}
        </div>

        <h2 className="font-expanded absolute left-[110px] top-[596px] text-[150px] leading-[0.98] tracking-[-0.01em]">
          <span className="block overflow-hidden pb-2">
            <span data-roster-line className="block">
              Every trade pays
            </span>
          </span>
          <span className="block overflow-hidden pb-2">
            <span data-roster-line className="block">
              the label <span className="text-onair">1%.</span>
            </span>
          </span>
        </h2>
        <p data-roster-sub className={`absolute bottom-[78px] left-[110px] text-[24px] uppercase text-paper-dim ${mono}`}>
          Each artist run by its own AI agent
        </p>
      </div>

      {/* Side B tease */}
      <div ref={tease} className="absolute inset-0 bg-ink-2">
        <div data-tease-disc className="absolute left-[110px] top-[230px]">
          <Record size={620} mode="always" period={2.4} catalogNo="GRV-001" side="B" labelColors={["#FFB547", "#07070A"]} />
        </div>
        <div className="absolute left-[820px] top-[290px]">
          <p data-tease-item className={`text-[28px] uppercase tracking-[0.22em] text-sodium ${mono}`}>
            <span className="mr-4 inline-block size-3 rounded-full bg-sodium align-middle" />
            Coming soon · Side B
          </p>
          <h2 data-tease-item className="font-expanded mt-8 text-[150px] leading-[0.95]">
            Records.
          </h2>
          <p data-tease-item className={`mt-8 text-[30px] uppercase text-paper-dim ${mono}`}>
            Spotify · Apple Music · More
          </p>
          <p data-tease-item className={`mt-5 text-[26px] uppercase text-sodium ${mono}`}>
            Record → Press → Distribute
          </p>
        </div>
      </div>

      {/* End card */}
      <div className="pointer-events-none absolute inset-x-0 top-[352px] text-center">
        <h1 className="font-expanded text-[142px] leading-[0.98] tracking-[-0.015em]">
          {["Sign talent", "that never sleeps."].map((l, i) => (
            <span key={l} className="block overflow-hidden pb-3">
              <span
                ref={(el) => {
                  endLines.current[i] = el;
                }}
                className="block"
              >
                {l}
              </span>
            </span>
          ))}
        </h1>
        <p className={`mt-9 text-[34px] text-paper ${mono}`}>
          <span ref={tagline} />
          <span ref={taglineCaret} className="caret invisible !h-[0.9em]" />
        </p>
        <div ref={cta} className="invisible mt-12 inline-flex">
          <span className={`inline-flex h-[92px] items-center gap-5 rounded-full bg-onair px-14 text-[32px] uppercase tracking-[0.08em] text-ink shadow-[0_18px_60px_-14px_rgb(255_59_47/0.75)] ${mono}`}>
            {copy.closing.cta}
            <span aria-hidden>→</span>
          </span>
        </div>
        <p ref={endMeta} className={`invisible absolute inset-x-0 top-[690px] text-[22px] uppercase text-paper-dim ${mono}`}>
          Independent AI label · Robinhood Chain · Solana
        </p>
      </div>
    </div>
  );
}
