"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect } from "react";
import { Panel, Eyebrow } from "./Panel";
import { audio } from "@/lib/audio";

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  width?: string;
  tone?: "default" | "holo" | "sun";
  children: React.ReactNode;
  dismissable?: boolean;
}

export function Modal({ open, onClose, title, eyebrow, width = "max-w-2xl", tone = "default", children, dismissable = true }: Props) {
  useEffect(() => {
    if (!open) return;
    audio.play("open");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && dismissable) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, dismissable]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-40 flex items-center justify-center bg-night-950/70 p-3 backdrop-blur-[2px] sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && dismissable) onClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className={`w-full ${width}`}
            initial={{ y: 24, scale: 0.97, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 12, scale: 0.98, opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
          >
            <Panel tone={tone} innerClassName="max-h-[88dvh] overflow-y-auto">
              <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-3 sm:px-8 sm:pt-7">
                <div>
                  {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
                  <h2 className="mt-1 font-display text-2xl font-bold tracking-wide text-ink sm:text-3xl">{title}</h2>
                </div>
                {dismissable && (
                  <button
                    onClick={() => {
                      audio.play("click");
                      onClose();
                    }}
                    aria-label="Close"
                    className="chamfer-sm -mr-2 grid h-10 w-10 shrink-0 place-items-center text-muted transition hover:bg-white/5 hover:text-ink"
                  >
                    <X size={20} />
                  </button>
                )}
              </div>
              <div className="px-6 pb-6 sm:px-8 sm:pb-8">{children}</div>
            </Panel>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
