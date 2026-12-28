"use client";
import { useEffect, useId, useRef } from "react";

/**
 * Nagy szöveges linkek, amelyeken a kurzort lomhán követi a lámpafény, és a betűk megfodrozódnak alatta.
 * A világítandó szöveg `.fs-szo` osztályt kap. A fény csak a betűkben látszik, a háttéren nem.
 */
export function FenySor({ as: Tag = "div", children, ...rest }: { as?: "div" | "nav"; children: React.ReactNode; className?: string; "aria-label"?: string }) {
  const box = useRef<HTMLElement>(null);
  const map = useRef<SVGFEDisplacementMapElement>(null);
  const id = `hullam${useId().replace(/\W/g, "")}`;

  useEffect(() => {
    const el = box.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, last = 0, inside = false, ripple = 0, phase = 0, radius = 0;
    let word: HTMLElement | null = null;
    const to = { x: 0, y: 0 }, at = { x: 0, y: 0, vx: 0, vy: 0 };

    const frame = (now: number) => {
      const dt = last ? Math.min(.032, Math.max(0, (now - last) / 1000)) : .016;
      last = now;
      for (const [p, v] of [["x", "vx"], ["y", "vy"]] as const) {
        at[v] += ((to[p] - at[p]) * 130 - at[v] * 17) * dt;
        at[p] += at[v] * dt;
      }
      radius += ((inside ? 1 : 0) - radius) * Math.min(1, dt * 7);
      ripple *= Math.exp(-dt * 3.6);
      phase += dt * 11;
      const stretch = Math.min(1, Math.hypot(at.vx, at.vy) / 1400);
      for (const w of el.querySelectorAll<HTMLElement>(".fs-szo")) {
        const r = w.getBoundingClientRect();
        w.style.setProperty("--fx", `${at.x - r.left}px`);
        w.style.setProperty("--fy", `${at.y - r.top}px`);
        w.style.setProperty("--frx", `${radius * (190 + 130 * stretch)}px`);
        w.style.setProperty("--fry", `${radius * 105}px`);
      }
      if (word) {
        const live = ripple > .02;
        word.style.filter = live ? `url(#${id})` : "";
        if (live) map.current?.setAttribute("scale", (parseFloat(getComputedStyle(word).fontSize) * .42 * ripple * Math.cos(phase)).toFixed(2));
      }
      raf = inside || radius > .01 || ripple > .02 ? requestAnimationFrame(frame) : 0;
    };
    const run = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
    const pick = (target: EventTarget | null) => {
      const next = (target as Element | null)?.closest("a")?.querySelector<HTMLElement>(".fs-szo") ?? null;
      if (!next || next === word) return;
      if (word) word.style.filter = "";
      word = next; ripple = 1; phase = 0;
    };
    const move = (e: PointerEvent) => {
      if (!inside) { inside = true; if (radius < .05) Object.assign(at, { x: e.clientX, y: e.clientY, vx: 0, vy: 0 }); }
      ripple = Math.min(1, ripple + Math.hypot(e.movementX, e.movementY) * .0035);
      to.x = e.clientX; to.y = e.clientY;
      pick(e.target); run();
    };
    const down = (e: PointerEvent) => { ripple = 1; phase = 0; move(e); };
    const leave = () => { inside = false; word = word && (word.style.filter = "", null); ripple = 0; run(); };
    const focus = (e: FocusEvent) => { if ((e.target as Element).matches(":focus-visible")) { pick(e.target); run(); } };

    el.addEventListener("pointermove", move);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointercancel", leave);
    el.addEventListener("focusin", focus);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointercancel", leave);
      el.removeEventListener("focusin", focus);
    };
  }, [id]);

  return (
    <Tag ref={box as React.RefObject<HTMLDivElement>} {...rest}>
      {children}
      <svg className="fs-szuro" width="0" height="0" aria-hidden focusable="false">
        <filter id={id} x="-10%" y="-40%" width="120%" height="180%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.009 0.014" numOctaves={1} seed={4} />
          {/* Átlátszatlan és elsimított zaj: enélkül recés lenne a betűk széle. */}
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1" />
          <feGaussianBlur stdDeviation="5" result="viz" />
          <feDisplacementMap ref={map} in="SourceGraphic" in2="viz" scale="0" xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation=".45" />
        </filter>
      </svg>
    </Tag>
  );
}
