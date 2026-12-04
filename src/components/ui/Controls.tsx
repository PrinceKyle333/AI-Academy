"use client";

import { audio } from "@/lib/audio";

export function Slider({ label, value, onChange, disabled }: { label: string; value: number; onChange: (v: number) => void; disabled?: boolean }) {
  const pct = Math.round(value * 100);
  return (
    <label className={`block ${disabled ? "opacity-40" : ""}`}>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="text-ink">{label}</span>
        <span className="font-display tabular-nums text-holo">{pct}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={pct}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        onPointerUp={() => audio.play("blip")}
        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-night-700 accent-holo"
        style={{ background: `linear-gradient(to right, var(--color-holo) ${pct}%, var(--color-night-700) ${pct}%)` }}
      />
    </label>
  );
}

export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div>
      <div className="mb-2 text-sm text-ink">{label}</div>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button
            key={o.value}
            role="radio"
            aria-checked={value === o.value}
            onClick={() => {
              audio.play("click");
              onChange(o.value);
            }}
            className={`chamfer-sm px-3.5 py-2 font-display text-xs font-semibold uppercase tracking-wider transition ${
              value === o.value ? "bg-holo text-night-950" : "bg-night-800 text-muted hover:bg-night-700 hover:text-ink"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Toggle({ label, description, checked, onChange }: { label: string; description?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => {
        audio.play("click");
        onChange(!checked);
      }}
      className="flex w-full items-center justify-between gap-4 text-left"
    >
      <span>
        <span className="block text-sm text-ink">{label}</span>
        {description && <span className="block text-xs text-muted">{description}</span>}
      </span>
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? "bg-holo" : "bg-night-700"}`}>
        <span className={`absolute top-1 h-4 w-4 rounded-full bg-night-950 transition-all ${checked ? "left-6" : "left-1 bg-muted"}`} />
      </span>
    </button>
  );
}
