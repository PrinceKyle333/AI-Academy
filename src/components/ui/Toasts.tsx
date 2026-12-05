"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Award, Camera, ChevronsUp, Gem, Info, Shirt, Sparkles, Star } from "lucide-react";
import { useEffect } from "react";
import { useUiStore } from "@/store/uiStore";
import type { Toast, ToastKind } from "@/types/game";

const STYLE: Record<ToastKind, { icon: React.ElementType; color: string; label: string }> = {
  xp: { icon: Sparkles, color: "#5ef2ff", label: "Experience" },
  level: { icon: ChevronsUp, color: "#ffc857", label: "Level Up" },
  rank: { icon: Star, color: "#ffc857", label: "Promotion" },
  achievement: { icon: Award, color: "#a78bfa", label: "Achievement" },
  cosmetic: { icon: Shirt, color: "#ff6fb5", label: "Wardrobe" },
  shard: { icon: Gem, color: "#5dffb0", label: "Collectible" },
  info: { icon: Info, color: "#8f9bd0", label: "Notice" },
  sample: { icon: Camera, color: "#9be564", label: "Data Sample" },
};

function ToastItem({ t }: { t: Toast }) {
  const dismiss = useUiStore((s) => s.dismissToast);
  const s = STYLE[t.kind];
  const Icon = s.icon;
  useEffect(() => {
    const id = setTimeout(() => dismiss(t.id), t.kind === "xp" ? 2600 : 4200);
    return () => clearTimeout(id);
  }, [t, dismiss]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -16, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -12, scale: 0.95 }}
      transition={{ type: "spring", stiffness: 420, damping: 30 }}
      onClick={() => dismiss(t.id)}
      className="chamfer-sm pointer-events-auto cursor-pointer p-px"
      style={{ background: `${s.color}99` }}
    >
      <div className="chamfer-sm flex min-w-64 items-center gap-3 bg-night-900/95 px-4 py-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full" style={{ background: `${s.color}22`, color: s.color }}>
          <Icon size={18} />
        </div>
        <div className="min-w-0">
          <div className="font-display text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: s.color }}>
            {s.label}
          </div>
          <div className="font-display text-base font-bold leading-tight text-ink">{t.title}</div>
          {t.detail && <div className="text-xs text-muted">{t.detail}</div>}
        </div>
      </div>
    </motion.div>
  );
}

export function Toasts() {
  const toasts = useUiStore((s) => s.toasts);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex flex-col items-center gap-2 px-3" aria-live="polite">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <ToastItem key={t.id} t={t} />
        ))}
      </AnimatePresence>
    </div>
  );
}
