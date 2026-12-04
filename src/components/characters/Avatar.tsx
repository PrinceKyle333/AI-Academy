"use client";

import { motion } from "framer-motion";
import { memo, useMemo } from "react";
import { avatarSvg } from "@/lib/svg/avatar";
import { byteSvg, orionSvg } from "@/lib/svg/byte";
import { svgDataUrl } from "@/lib/svg/color";
import type { Appearance, ByteMood } from "@/types/game";

export const Avatar = memo(function Avatar({ appearance, portrait, className = "", alt }: { appearance: Appearance; portrait?: boolean; className?: string; alt?: string }) {
  const src = useMemo(() => svgDataUrl(avatarSvg(appearance, { portrait, scale: 4 })), [appearance, portrait]);
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt ?? appearance.name ?? "Character"} draggable={false} className={`select-none ${className}`} />;
});

export const ByteImage = memo(function ByteImage({ mood = "idle", className = "" }: { mood?: ByteMood; className?: string }) {
  const src = useMemo(() => svgDataUrl(byteSvg(mood, 240)), [mood]);
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={`BYTE (${mood})`} draggable={false} className={`select-none ${className}`} />;
});

export const OrionImage = memo(function OrionImage({ className = "" }: { className?: string }) {
  const src = useMemo(() => svgDataUrl(orionSvg(160)), []);
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="ORION" draggable={false} className={`select-none ${className}`} />;
});

/** BYTE with its idle hover animation and glow. */
export function FloatingByte({ mood = "idle", className = "" }: { mood?: ByteMood; className?: string }) {
  const bounce = mood === "excited" || mood === "happy";
  return (
    <motion.div
      className={`relative ${className}`}
      animate={bounce ? { y: [0, -14, 0], rotate: [0, -4, 4, 0] } : { y: [0, -8, 0] }}
      transition={{ duration: bounce ? 0.9 : 3, repeat: Infinity, ease: "easeInOut" }}
    >
      <div className="absolute inset-x-[20%] bottom-[2%] h-[12%] rounded-full bg-holo/30 blur-xl" />
      <ByteImage mood={mood} className="relative h-full w-full drop-shadow-[0_0_18px_rgba(94,242,255,0.35)]" />
    </motion.div>
  );
}
