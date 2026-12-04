"use client";

import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { useEffect, useMemo } from "react";

/** Deterministic pseudo-random so star fields are stable between renders. */
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

function Skyline({ seed, color, windowColor, height, density }: { seed: number; color: string; windowColor: string; height: number; density: number }) {
  const { buildings, windows } = useMemo(() => {
    const r = rng(seed);
    const b: { x: number; w: number; h: number }[] = [];
    const w: { x: number; y: number }[] = [];
    let x = -20;
    while (x < 1600) {
      const bw = 40 + r() * 90;
      const bh = height * (0.35 + r() * 0.65);
      b.push({ x, w: bw, h: bh });
      for (let wy = 300 - bh + 14; wy < 290; wy += 16)
        for (let wx = x + 8; wx < x + bw - 10; wx += 14) if (r() < density) w.push({ x: wx, y: wy });
      x += bw + 4 + r() * 18;
    }
    return { buildings: b, windows: w };
  }, [seed, height, density]);
  return (
    <svg viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-0 h-full w-full">
      {buildings.map((b, i) => (
        <rect key={i} x={b.x} y={300 - b.h} width={b.w} height={b.h} fill={color} />
      ))}
      {windows.map((w, i) => (
        <rect key={i} x={w.x} y={w.y} width="6" height="4" fill={windowColor} opacity={0.35 + ((i * 37) % 60) / 100} />
      ))}
    </svg>
  );
}

function AcademyTower() {
  return (
    <svg viewBox="0 0 600 420" className="absolute bottom-[14%] left-1/2 h-[58%] -translate-x-1/2" preserveAspectRatio="xMidYMax meet">
      <defs>
        <linearGradient id="tw" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#26307a" />
          <stop offset="1" stopColor="#121a45" />
        </linearGradient>
        <radialGradient id="beacon">
          <stop offset="0" stopColor="#5ef2ff" stopOpacity=".9" />
          <stop offset="1" stopColor="#5ef2ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* wings */}
      <path d="M60 420 L60 300 L130 270 L230 270 L230 420 Z" fill="url(#tw)" />
      <path d="M540 420 L540 300 L470 270 L370 270 L370 420 Z" fill="url(#tw)" />
      {/* central tower */}
      <path d="M230 420 L240 120 L270 70 L330 70 L360 120 L370 420 Z" fill="url(#tw)" />
      <rect x="292" y="20" width="16" height="56" fill="#26307a" />
      <circle cx="300" cy="18" r="40" fill="url(#beacon)" className="animate-flicker" />
      <circle cx="300" cy="18" r="6" fill="#5ef2ff" />
      {/* glowing windows */}
      {Array.from({ length: 9 }).map((_, i) => (
        <rect key={i} x="282" y={140 + i * 28} width="36" height="8" rx="2" fill="#5ef2ff" opacity={0.25 + (i % 3) * 0.25} />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x="90" y={310 + i * 26} width="110" height="7" rx="2" fill="#a78bfa" opacity={0.3 + (i % 2) * 0.35} />
          <rect x="400" y={310 + i * 26} width="110" height="7" rx="2" fill="#a78bfa" opacity={0.6 - (i % 2) * 0.3} />
        </g>
      ))}
      <path d="M240 120 L360 120" stroke="#5ef2ff" strokeWidth="2" opacity=".6" />
    </svg>
  );
}

function OrionRing() {
  return (
    <div className="absolute top-[8%] left-1/2 aspect-square w-[min(60vw,560px)] -translate-x-1/2 opacity-70">
      <svg viewBox="0 0 200 200" className="h-full w-full animate-spin-slow">
        <circle cx="100" cy="100" r="92" fill="none" stroke="#5ef2ff" strokeWidth=".6" strokeDasharray="40 8 12 20 70 10" opacity=".55" />
        <circle cx="100" cy="100" r="80" fill="none" stroke="#a78bfa" strokeWidth="1.2" strokeDasharray="2 6" opacity=".5" />
      </svg>
      <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full animate-flicker" style={{ animationDuration: "7s" }}>
        <circle cx="100" cy="100" r="66" fill="none" stroke="#ff5e7a" strokeWidth=".8" strokeDasharray="30 14 6 24" opacity=".45" />
      </svg>
    </div>
  );
}

export function MenuBackground() {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 40, damping: 20 });
  const sy = useSpring(my, { stiffness: 40, damping: 20 });
  const far = useTransform(sx, (v) => v * -10);
  const mid = useTransform(sx, (v) => v * -22);
  const farY = useTransform(sy, (v) => v * -6);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      mx.set(e.clientX / window.innerWidth - 0.5);
      my.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [mx, my]);

  const stars = useMemo(() => {
    const r = rng(7);
    return Array.from({ length: 90 }, () => ({ x: r() * 100, y: r() * 62, s: r() * 2 + 0.6, d: r() * 4 }));
  }, []);
  const motes = useMemo(() => {
    const r = rng(42);
    return Array.from({ length: 26 }, () => ({ x: r() * 100, d: r() * 14, dur: 10 + r() * 10, c: r() < 0.6 ? "#5ef2ff" : "#a78bfa" }));
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_95%,#3b2273_0%,#1a1550_35%,#0a0f2c_65%,#05071a_100%)]" />
      <motion.div className="absolute inset-0" style={{ x: far, y: farY }}>
        {stars.map((s, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-white animate-twinkle"
            style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animationDelay: `${s.d}s` }}
          />
        ))}
        <OrionRing />
      </motion.div>
      <motion.div className="absolute inset-x-[-5%] bottom-0 h-[52%]" style={{ x: far }}>
        <Skyline seed={3} color="#141c4d" windowColor="#3d8bff" height={220} density={0.12} />
      </motion.div>
      <motion.div className="absolute inset-x-[-5%] bottom-0 h-full" style={{ x: mid }}>
        <AcademyTower />
      </motion.div>
      <motion.div className="absolute inset-x-[-8%] bottom-0 h-[30%]" style={{ x: mid }}>
        <Skyline seed={11} color="#0c1236" windowColor="#ffc857" height={170} density={0.08} />
      </motion.div>
      <div className="absolute inset-x-0 bottom-0 h-[16%] bg-gradient-to-t from-night-950 via-night-950/90 to-transparent" />
      {/* ground grid */}
      <div
        className="absolute inset-x-0 bottom-0 h-[14%] opacity-40"
        style={{
          backgroundImage: "linear-gradient(#5ef2ff22 1px, transparent 1px), linear-gradient(90deg, #5ef2ff22 1px, transparent 1px)",
          backgroundSize: "48px 24px",
          maskImage: "linear-gradient(to top, black, transparent)",
        }}
      />
      {motes.map((m, i) => (
        <span
          key={i}
          className="absolute bottom-0 h-1.5 w-1.5 rounded-full animate-drift"
          style={{ left: `${m.x}%`, background: m.c, boxShadow: `0 0 8px ${m.c}`, animationDelay: `${m.d}s`, animationDuration: `${m.dur}s` }}
        />
      ))}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_50%,#05071acc_100%)]" />
    </div>
  );
}
