"use client";
import { useEffect, useRef } from "react";

/**
 * Глобус из точек с кольцом: шар виден частью справа и медленно вращается.
 * В тёмной теме точки светлые и видны звёзды, в светлой точки тёмные.
 * При «уменьшить движение» в системе глобус стоит на месте.
 */
export function Globe({ variant = "home" }: { variant?: "home" | "site" }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    const root = cv?.parentElement;
    const ctx = cv?.getContext("2d");
    if (!cv || !root || !ctx) return;
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const P: [number, number, number, boolean][] = [];
    for (let i = 0; i < 2200; i++) {
      const y = 1 - (2 * (i + 0.5)) / 2200;
      const r = Math.sqrt(1 - y * y);
      const th = i * 2.399963;
      const x = Math.cos(th) * r;
      const z = Math.sin(th) * r;
      const k = rnd();
      P.push([x, y, z, Math.sin(x * 5 + k) * Math.cos(y * 4) + Math.sin(z * 6) > 0.2]);
    }
    const S = Array.from({ length: 40 }, () => [rnd(), rnd(), rnd()]);
    const geo = (W: number, H: number): [number, number, number] =>
      variant === "site"
        ? W > 760
          ? [W * 0.72, H * 0.62, Math.min(W * 0.3, H * 0.66)]
          : [W * 0.62, H * 0.3, Math.min(W * 0.6, H * 0.36)]
        : W > 640
          ? [W * 0.84, H * 0.62, Math.min(W * 0.24, H * 0.7)]
          : [W * 0.8, H * 0.22, Math.min(W * 0.34, H * 0.3)];
    let W = 0;
    let H = 0;
    let rot = 0.9;
    let raf = 0;
    let last = 0;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");

    function draw() {
      if (!W || !ctx) return;
      const light = document.documentElement.dataset.theme === "light";
      const ink = light ? "11,11,12" : "255,255,255";
      const [cx, cy, R] = geo(W, H);
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.35);
      g.addColorStop(0, `rgba(${ink},${light ? 0.08 : 0.16})`);
      g.addColorStop(1, `rgba(${ink},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.35, 0, 6.3);
      ctx.fill();
      ctx.fillStyle = `rgb(${ink})`;
      if (!light)
        for (const s of S) {
          ctx.globalAlpha = s[2] * 0.5 + 0.15;
          ctx.beginPath();
          ctx.arc(s[0] * W, s[1] * H, s[2] * 0.7 + 0.3, 0, 6.3);
          ctx.fill();
        }
      const c = Math.cos(rot);
      const sn = Math.sin(rot);
      const t = 0.35;
      const ct = Math.cos(t);
      const st = Math.sin(t);
      for (const p of P) {
        const X = p[0] * c + p[2] * sn;
        const Z = -p[0] * sn + p[2] * c;
        const Y = p[1] * ct - Z * st;
        const Z2 = p[1] * st + Z * ct;
        if (Z2 < -0.15) continue;
        ctx.globalAlpha = ((Z2 + 0.15) / 1.15) * (p[3] ? 1 : 0.35) * (light ? 0.9 : 1);
        ctx.beginPath();
        ctx.arc(cx + X * R, cy - Y * R, p[3] ? 1.5 : 1, 0, 6.3);
        ctx.fill();
      }
      ctx.globalAlpha = light ? 0.3 : 0.2;
      ctx.strokeStyle = `rgb(${ink})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, R * 1.18, R * 0.32, (-14 * Math.PI) / 180, 0, 6.3);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    function size() {
      if (!root || !cv || !ctx) return;
      const r = root.getBoundingClientRect();
      const d = Math.min(2, window.devicePixelRatio || 1);
      W = r.width;
      H = r.height;
      if (!W) return;
      cv.width = W * d;
      cv.height = H * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      draw();
    }
    function tick(ts: number) {
      if (ts - last > 80) {
        rot += 0.006;
        draw();
        last = ts;
      }
      raf = requestAnimationFrame(tick);
    }
    function run() {
      cancelAnimationFrame(raf);
      if (!still.matches && !document.hidden) raf = requestAnimationFrame(tick);
    }
    size();
    run();
    const ro = new ResizeObserver(size);
    ro.observe(root);
    const mo = new MutationObserver(draw);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    still.addEventListener("change", run);
    document.addEventListener("visibilitychange", run);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      still.removeEventListener("change", run);
      document.removeEventListener("visibilitychange", run);
    };
  }, [variant]);
  return <canvas ref={ref} aria-hidden="true" />;
}
