"use client";

import { RotateCcw, Trash2 } from "lucide-react";
import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Segmented, Slider, Toggle } from "@/components/ui/Controls";
import { useSettingsStore, type Graphics, type TextSpeed } from "@/store/settingsStore";
import { useGameStore } from "@/store/gameStore";
import { toast } from "@/store/uiStore";

export function SettingsModal({ open, onClose, onProgressReset }: { open: boolean; onClose: () => void; onProgressReset?: () => void }) {
  const s = useSettingsStore();
  const hasSave = useGameStore((g) => g.hasSave);
  const resetProgress = useGameStore((g) => g.resetProgress);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <Modal open={open} onClose={onClose} title="Settings" eyebrow="System Configuration" width="max-w-xl">
      <div className="space-y-7">
        <section className="space-y-4">
          <h3 className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-muted">Audio</h3>
          <Slider label="Music" value={s.musicVolume} onChange={(v) => s.update({ musicVolume: v })} disabled={s.muted} />
          <Slider label="Sound effects" value={s.sfxVolume} onChange={(v) => s.update({ sfxVolume: v })} disabled={s.muted} />
          <Toggle label="Mute all audio" checked={s.muted} onChange={(v) => s.update({ muted: v })} />
        </section>

        <section className="space-y-4">
          <h3 className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-muted">Graphics &amp; Accessibility</h3>
          <Segmented<Graphics>
            label="Graphics quality"
            value={s.graphics}
            onChange={(v) => s.update({ graphics: v })}
            options={[{ value: "high", label: "High" }, { value: "low", label: "Low (faster)" }]}
          />
          <Segmented<TextSpeed>
            label="Dialogue text speed"
            value={s.textSpeed}
            onChange={(v) => s.update({ textSpeed: v })}
            options={[{ value: "slow", label: "Slow" }, { value: "normal", label: "Normal" }, { value: "fast", label: "Fast" }, { value: "instant", label: "Instant" }]}
          />
          <Toggle label="Reduce motion" description="Minimizes animations, camera smoothing and particles." checked={s.reducedMotion} onChange={(v) => s.update({ reducedMotion: v })} />
        </section>

        <section className="space-y-3">
          <h3 className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-muted">Save Data</h3>
          <p className="text-sm text-muted">Progress saves automatically in this browser.</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" icon={<RotateCcw size={15} />} onClick={() => { s.reset(); toast({ kind: "info", title: "Settings restored to defaults" }); }}>
              Default settings
            </Button>
            {hasSave &&
              (confirmReset ? (
                <>
                  <Button
                    size="sm"
                    variant="danger"
                    icon={<Trash2 size={15} />}
                    onClick={() => {
                      resetProgress();
                      setConfirmReset(false);
                      onClose();
                      toast({ kind: "info", title: "Progress erased", detail: "A fresh start awaits." });
                      onProgressReset?.();
                    }}
                  >
                    Yes, erase everything
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>Cancel</Button>
                </>
              ) : (
                <Button size="sm" variant="danger" icon={<Trash2 size={15} />} onClick={() => setConfirmReset(true)}>
                  Reset progress
                </Button>
              ))}
          </div>
        </section>
      </div>
    </Modal>
  );
}
