"use client";

import { motion } from "framer-motion";
import { Star } from "lucide-react";

export function Stars({ count, max = 3, size = 18, animate = false }: { count: number; max?: number; size?: number; animate?: boolean }) {
  return (
    <div className="flex gap-1" aria-label={`${count} of ${max} stars`}>
      {Array.from({ length: max }).map((_, i) => {
        const filled = i < count;
        return (
          <motion.span
            key={i}
            initial={animate ? { scale: 0, rotate: -40 } : false}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: animate ? 0.3 + i * 0.25 : 0, type: "spring", stiffness: 400, damping: 14 }}
          >
            <Star size={size} className={filled ? "fill-sun text-sun drop-shadow-[0_0_8px_rgba(255,200,87,0.7)]" : "text-line"} />
          </motion.span>
        );
      })}
    </div>
  );
}
