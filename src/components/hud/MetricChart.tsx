"use client";

import { useState } from "react";

/** "0.250" -> "0.25", "0.000" -> "0", but "10" stays "10". */
const tickLabel = (s: string) => (/^-?\d+\.\d+$/.test(s) ? s.replace(/\.?0+$/, "") || "0" : s);

/**
 * Single-series training curve (one metric per chart: loss and accuracy have different scales, so they
 * are never put on a shared or dual axis). Thin 2px line, recessive grid, crosshair + tooltip on hover.
 */
export function MetricChart({
  title, values, color = "#5ef2ff", domain, format = (v) => v.toFixed(3), maxX, height = 120,
}: {
  title: string;
  values: number[];
  color?: string;
  /** Fixed y range, e.g. [0, 1] for accuracy. Defaults to [0, max]. */
  domain?: [number, number];
  format?: (v: number) => string;
  /** Planned number of epochs, so the x axis doesn't rescale while training. */
  maxX?: number;
  height?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 300;
  const H = height;
  const pad = { l: 34, r: 8, t: 8, b: 18 };
  const finite = values.filter((v) => Number.isFinite(v));
  const [y0, y1] = domain ?? [0, Math.max(1e-6, ...finite) * 1.1];
  const n = Math.max(maxX ?? values.length, 2);
  const x = (i: number) => pad.l + (i / (n - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (Math.min(y1, Math.max(y0, v)) - y0) / (y1 - y0 || 1)) * (H - pad.t - pad.b);
  const pts = values.map((v, i) => (Number.isFinite(v) ? `${x(i)},${y(v)}` : null)).filter(Boolean).join(" ");
  const last = values.length ? values[values.length - 1] : null;
  const ticks = [y0, (y0 + y1) / 2, y1];

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!values.length) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const i = Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (n - 1));
    setHover(i >= 0 && i < values.length ? i : null);
  };

  return (
    <figure className="w-full">
      <figcaption className="mb-1 flex items-baseline justify-between gap-2 text-xs">
        <span className="font-display font-semibold uppercase tracking-wider text-muted">{title}</span>
        <span className="font-display text-sm font-bold tabular-nums text-ink">{last === null ? "—" : Number.isFinite(last) ? format(last) : "∞"}</span>
      </figcaption>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-none" onPointerMove={onMove} onPointerLeave={() => setHover(null)} role="img" aria-label={`${title} by epoch`}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#2c3a80" strokeWidth={1} strokeDasharray={t === y0 ? undefined : "3 3"} opacity={0.6} />
              <text x={pad.l - 5} y={y(t) + 3} textAnchor="end" fontSize={9} fill="#8f9bd0">{tickLabel(format(t))}</text>
            </g>
          ))}
          <text x={W - pad.r} y={H - 4} textAnchor="end" fontSize={9} fill="#8f9bd0">epoch</text>
          {pts && <polyline points={pts} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />}
          {last !== null && Number.isFinite(last) && <circle cx={x(values.length - 1)} cy={y(last)} r={4} fill={color} stroke="#0a0f2c" strokeWidth={2} />}
          {hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} stroke="#e8ecff" strokeWidth={1} opacity={0.4} />
              {Number.isFinite(values[hover]) && <circle cx={x(hover)} cy={y(values[hover])} r={4} fill={color} stroke="#0a0f2c" strokeWidth={2} />}
            </g>
          )}
        </svg>
        {hover !== null && (
          <div
            className="pointer-events-none absolute top-0 -translate-x-1/2 rounded bg-night-950/95 px-2 py-1 text-[11px] whitespace-nowrap text-ink ring-1 ring-line"
            style={{ left: `${(x(hover) / W) * 100}%` }}
          >
            Epoch {hover + 1}: <b className="tabular-nums">{Number.isFinite(values[hover]) ? format(values[hover]) : "∞"}</b>
          </div>
        )}
      </div>
    </figure>
  );
}
