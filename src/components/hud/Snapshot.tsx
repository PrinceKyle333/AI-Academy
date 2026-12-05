"use client";

import { Bird, Rabbit, Squirrel } from "lucide-react";
import { memo } from "react";
import type { Critter, Snapshot as Shot } from "@/data/forest";

const ICONS: Record<Critter, React.ElementType> = { bird: Bird, rabbit: Rabbit, squirrel: Squirrel };

/** Foliage blobs so every photo looks like a forest floor. Seeded by camera id so the same camera matches. */
function foliage(cam: string) {
  const seed = cam.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  return Array.from({ length: 6 }, (_, i) => {
    const r = (seed * (i + 3) * 37) % 100;
    return { x: (r * 7) % 100, y: 55 + ((r * 3) % 45), s: 18 + (r % 22), dark: i % 2 === 0 };
  });
}

/** A camera-trap photo, drawn with CSS so it scales crisply at any size. */
export const Snapshot = memo(function Snapshot({ shot, className = "", compact = false }: { shot: Shot; className?: string; compact?: boolean }) {
  const Icon = shot.critter ? ICONS[shot.critter] : null;
  const night = !!shot.night;
  return (
    <div
      className={`relative aspect-[4/3] w-full overflow-hidden rounded-md ${className}`}
      style={{
        background: night
          ? "radial-gradient(ellipse at 50% 40%, #1f5a2a 0%, #0c2a14 60%, #051208 100%)"
          : "linear-gradient(180deg, #4d8f6a 0%, #2f6b4a 55%, #24533a 100%)",
      }}
    >
      {/* scenery */}
      <div className="absolute inset-0" style={{ filter: shot.blur ? "blur(7px)" : undefined }}>
        {foliage(shot.cam).map((f, i) => (
          <div
            key={i}
            className="absolute rounded-full"
            style={{
              left: `${f.x}%`, top: `${f.y}%`, width: `${f.s}%`, aspectRatio: "1.6", transform: "translate(-50%,-50%)",
              background: night ? (f.dark ? "#0a2410" : "#164a20") : f.dark ? "#1e4a32" : "#3c7a52",
            }}
          />
        ))}
        {Icon && (
          <Icon
            aria-hidden
            strokeWidth={2.2}
            className="absolute"
            style={{
              left: `${shot.x}%`, top: `${shot.y}%`, width: `${shot.size}%`, height: "auto",
              transform: `translate(-50%,-50%) rotate(${shot.rot ?? 0}deg)`,
              color: night ? "#c9ffc0" : "#fff4dc",
              filter: night ? "drop-shadow(0 0 6px rgba(150,255,140,0.6))" : "drop-shadow(0 2px 2px rgba(0,0,0,0.45))",
            }}
          />
        )}
      </div>

      {night && <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(0,0,0,0.18)_0_2px,transparent_2px_4px)]" />}

      {shot.glitch && (
        <div className="pointer-events-none absolute inset-0">
          {[12, 30, 46, 63, 80].map((top, i) => (
            <div
              key={top}
              className="absolute inset-x-0"
              style={{ top: `${top}%`, height: `${6 + (i % 3) * 5}%`, transform: `translateX(${(i % 2 ? 1 : -1) * (8 + i * 4)}%)`, background: ["#ff5e7a", "#5ef2ff", "#ffc857", "#a78bfa", "#0a0f2c"][i], opacity: 0.85, mixBlendMode: i === 4 ? "normal" : "screen" }}
            />
          ))}
          <div className="absolute inset-0 grid place-items-center font-display text-xs font-bold tracking-widest text-white/90">▓▒░ ERR ░▒▓</div>
        </div>
      )}

      {/* camera overlay */}
      {!compact && (
        <>
          <div className="pointer-events-none absolute inset-2 border border-white/25" />
          <div className="absolute top-2.5 left-3 flex items-center gap-1.5 font-mono text-[10px] text-white/85">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-alert" /> {shot.cam}
          </div>
          <div className="absolute right-3 bottom-2 font-mono text-[10px] text-white/80">{night ? "IR · " : ""}{shot.time}</div>
        </>
      )}
      {compact && <div className="absolute right-1.5 bottom-1 font-mono text-[9px] text-white/75">{shot.cam} {shot.time}</div>}
    </div>
  );
});
