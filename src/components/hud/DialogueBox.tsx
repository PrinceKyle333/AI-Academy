"use client";

import { motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { Avatar, ByteImage, OrionImage } from "@/components/characters/Avatar";
import { CHARACTERS } from "@/data/characters";
import { audio } from "@/lib/audio";
import { TEXT_SPEED_MS, useSettingsStore } from "@/store/settingsStore";
import type { Appearance, DialogueLine } from "@/types/game";

function Portrait({ line, player }: { line: DialogueLine; player: Appearance }) {
  switch (line.speaker) {
    case "player":
      return <Avatar appearance={player} portrait className="h-full w-full" />;
    case "byte":
      return <ByteImage mood={line.mood ?? "idle"} className="h-full w-full p-2" />;
    case "orion":
      return <OrionImage className="h-full w-full animate-flicker" />;
    case "system":
      return null;
    default:
      return <Avatar appearance={CHARACTERS[line.speaker].appearance!} portrait className="h-full w-full" />;
  }
}

interface Props {
  lines: DialogueLine[];
  player: Appearance;
  onLine?: (line: DialogueLine) => void;
  onComplete: () => void;
}

export function DialogueBox({ lines, player, onLine, onComplete }: Props) {
  const [idx, setIdx] = useState(0);
  const [shown, setShown] = useState(0);
  const speed = TEXT_SPEED_MS[useSettingsStore((s) => s.textSpeed)];
  const line = lines[idx];
  const len = line.text.length;
  const visible = speed === 0 ? len : Math.min(shown, len);
  const done = visible >= len;
  // The box stays mounted while it fades out: finish only once, however many keys are pressed.
  const finished = useRef(false);

  useEffect(() => {
    onLine?.(line);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  useEffect(() => {
    if (done) return;
    const t = setTimeout(() => {
      setShown((s) => s + 1);
      if (shown % 3 === 0 && line.speaker !== "system") audio.play("blip");
    }, speed);
    return () => clearTimeout(t);
  }, [shown, done, speed, line.speaker]);

  const advance = useCallback(() => {
    if (finished.current) return;
    if (!done) {
      setShown(len);
      return;
    }
    audio.play("click");
    if (idx < lines.length - 1) {
      setIdx((i) => i + 1);
      setShown(0);
    } else {
      finished.current = true;
      onComplete();
    }
  }, [done, len, idx, lines.length, onComplete]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === " " || e.key === "Enter" || e.key.toLowerCase() === "e") {
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [advance]);

  const speaker = line.speaker === "player" ? { name: player.name, color: "#5ef2ff", title: "Trainer" } : CHARACTERS[line.speaker];
  const hasPortrait = line.speaker !== "system";

  return (
    <motion.div
      className="fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-3 sm:pb-6"
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 40, opacity: 0 }}
      transition={{ type: "spring", stiffness: 380, damping: 34 }}
    >
      <button onClick={advance} className="group relative w-full max-w-3xl text-left" aria-label="Continue dialogue">
        {hasPortrait && (
          <motion.div
            key={`${line.speaker}-${line.mood}`}
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="chamfer absolute -top-24 left-4 z-10 h-28 w-28 p-[2px] sm:-top-28 sm:h-32 sm:w-32"
            style={{ background: speaker.color }}
          >
            <div className="chamfer h-full w-full overflow-hidden bg-night-800">
              <Portrait line={line} player={player} />
            </div>
          </motion.div>
        )}
        <div className="chamfer p-px" style={{ background: `${speaker.color}aa` }}>
          <div className="chamfer scanlines relative min-h-[150px] bg-night-900/97 px-5 pt-4 pb-5 sm:px-7">
            <div className={`flex items-baseline gap-3 ${hasPortrait ? "pl-32 sm:pl-36" : ""}`}>
              <span className="font-display text-lg font-bold tracking-wide" style={{ color: speaker.color }}>
                {speaker.name}
              </span>
              {speaker.title && <span className="text-xs uppercase tracking-[0.18em] text-muted">{speaker.title}</span>}
            </div>
            <p className={`mt-3 text-[17px] leading-relaxed text-ink sm:text-lg ${line.speaker === "orion" ? "font-display tracking-wider text-alert" : ""} ${line.speaker === "system" ? "italic text-muted" : ""}`}>
              {line.text.slice(0, visible)}
              <span className="opacity-0">{line.text.slice(visible)}</span>
            </p>
            <div className="absolute right-5 bottom-3 flex items-center gap-3 text-xs text-muted">
              <span className="tabular-nums">{idx + 1}/{lines.length}</span>
              {done && (
                <span className="flex items-center gap-1.5 font-display font-semibold uppercase tracking-widest text-holo">
                  {idx < lines.length - 1 ? "Next" : "Close"}
                  <motion.span animate={{ y: [0, 3, 0] }} transition={{ duration: 0.8, repeat: Infinity }}>▼</motion.span>
                </span>
              )}
            </div>
          </div>
        </div>
      </button>
    </motion.div>
  );
}
