"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { REGIONS } from "@/data/regions";
import type { RegionId } from "@/types/game";

/** Title card shown when you arrive in a region. */
export function RegionBanner({ region, onDone }: { region: RegionId | null; onDone: () => void }) {
  useEffect(() => {
    if (!region) return;
    const t = setTimeout(onDone, 2800);
    return () => clearTimeout(t);
  }, [region, onDone]);

  const r = region ? REGIONS[region] : null;
  return (
    <AnimatePresence>
      {r && (
        <motion.div
          key={r.id}
          className="pointer-events-none fixed inset-x-0 top-[18%] z-30 flex flex-col items-center text-center"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8, transition: { duration: 0.6 } }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        >
          <motion.div className="h-px w-64 sm:w-96" style={{ background: `linear-gradient(90deg, transparent, ${r.color}, transparent)` }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.8 }} />
          <h2 className="mt-3 font-display text-3xl font-bold uppercase tracking-[0.25em] drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] sm:text-5xl" style={{ color: r.color }}>
            {r.name}
          </h2>
          <p className="mt-2 text-sm italic text-ink/85 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)] sm:text-base">{r.tagline}</p>
          <motion.div className="mt-3 h-px w-64 sm:w-96" style={{ background: `linear-gradient(90deg, transparent, ${r.color}, transparent)` }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.8 }} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
