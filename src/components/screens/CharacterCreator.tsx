"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, Dices, Lock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Avatar, FloatingByte } from "@/components/characters/Avatar";
import { Button } from "@/components/ui/Button";
import { Eyebrow, Panel } from "@/components/ui/Panel";
import {
  ACCENT_COLORS, ACCESSORIES, DEFAULT_APPEARANCE, HAIR_COLORS, HAIR_STYLES, OUTFIT_COLORS, OUTFITS, SKIN_TONES,
  describeUnlock, isUnlocked, randomAppearance, type UnlockContext,
} from "@/data/cosmetics";
import { levelFromXp } from "@/data/progression";
import { audio } from "@/lib/audio";
import { useGameStore } from "@/store/gameStore";
import { toast } from "@/store/uiStore";
import type { Appearance, CosmeticOption, ByteMood } from "@/types/game";

type Tab = "identity" | "hair" | "outfit" | "extras";
const TABS: { id: Tab; label: string }[] = [
  { id: "identity", label: "Identity" },
  { id: "hair", label: "Hair" },
  { id: "outfit", label: "Outfit" },
  { id: "extras", label: "Extras" },
];

const QUIPS: { text: string; mood: ByteMood }[] = [
  { text: "My fashion classifier says: 97% stylish.", mood: "happy" },
  { text: "Ooh! Bold choice. I respect it.", mood: "excited" },
  { text: "Analyzing outfit... result: legendary.", mood: "happy" },
  { text: "Is that... a sandwich? No wait, it's great.", mood: "confused" },
  { text: "You look ready to train some AI!", mood: "excited" },
  { text: "Saving this look to my favorite memories.", mood: "happy" },
];

function Swatches({ colors, value, onChange, label }: { colors: string[]; value: string; onChange: (c: string) => void; label: string }) {
  return (
    <div>
      <div className="mb-2.5 text-sm text-muted">{label}</div>
      <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label={label}>
        {colors.map((c) => (
          <button
            key={c}
            role="radio"
            aria-checked={value === c}
            aria-label={c}
            onClick={() => onChange(c)}
            className={`relative h-9 w-9 rounded-full border-2 transition hover:scale-110 ${value === c ? "border-ink" : "border-transparent"}`}
            style={{ background: c, boxShadow: value === c ? `0 0 0 3px #0a0f2c, 0 0 14px ${c}` : undefined }}
          >
            {value === c && <Check size={16} className="absolute inset-0 m-auto text-night-950 mix-blend-luminosity" strokeWidth={3} />}
          </button>
        ))}
      </div>
    </div>
  );
}

function StyleTiles<T extends string>({
  label, options, value, preview, onChange, ctx,
}: {
  label: string;
  options: CosmeticOption<T>[];
  value: T;
  preview: (id: T) => Appearance;
  onChange: (id: T) => void;
  ctx: UnlockContext;
}) {
  return (
    <div>
      <div className="mb-2.5 text-sm text-muted">{label}</div>
      <div className="grid grid-cols-3 gap-2">
        {options.map((o) => {
          const unlocked = isUnlocked(o.unlock, ctx);
          const active = value === o.id;
          return (
            <button
              key={o.id}
              disabled={!unlocked}
              onClick={() => onChange(o.id)}
              title={unlocked ? o.label : `Locked — ${describeUnlock(o.unlock!)}`}
              className={`chamfer-sm group relative flex flex-col items-center p-px transition ${active ? "bg-holo" : "bg-line/60 hover:bg-holo/50"} ${!unlocked ? "cursor-not-allowed" : ""}`}
            >
              <div className={`chamfer-sm flex w-full flex-col items-center px-1 pt-2 pb-1.5 ${active ? "bg-night-700" : "bg-night-800"}`}>
                <div className={`h-16 w-16 overflow-hidden ${!unlocked ? "opacity-25 grayscale" : ""}`}>
                  <Avatar appearance={preview(o.id)} portrait className="h-full w-full" alt={o.label} />
                </div>
                <div className={`mt-1 truncate text-[11px] font-medium ${active ? "text-holo" : "text-muted group-hover:text-ink"}`}>{o.label}</div>
              </div>
              {!unlocked && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 px-1 text-center">
                  <Lock size={16} className="text-sun" />
                  <span className="text-[9px] leading-tight text-sun/90">{describeUnlock(o.unlock!)}</span>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function CharacterCreator({ mode }: { mode: "new" | "edit" }) {
  const router = useRouter();
  const store = useGameStore();
  const ctx: UnlockContext = mode === "new" ? { level: 1, achievements: [] } : { level: levelFromXp(store.xp), achievements: store.achievements };
  const [a, setA] = useState<Appearance>(() => (mode === "edit" && store.hasSave ? store.appearance : { ...DEFAULT_APPEARANCE }));
  const [tab, setTab] = useState<Tab>("identity");
  const [quip, setQuip] = useState<{ text: string; mood: ByteMood }>({
    text: mode === "new" ? "Hi! I'm BYTE. Let's get you registered, trainer!" : "Welcome back to the wardrobe!",
    mood: "happy",
  });
  const [nameError, setNameError] = useState(false);
  const changes = useRef(0);

  const update = (patch: Partial<Appearance>) => {
    setA((prev) => ({ ...prev, ...patch }));
    audio.play("blip");
    changes.current++;
    if (changes.current % 3 === 0) setQuip(QUIPS[Math.floor(Math.random() * QUIPS.length)]);
  };

  const trimmed = a.name.trim();
  const valid = trimmed.length >= 1 && trimmed.length <= 16;

  const confirm = () => {
    if (!valid) {
      setNameError(true);
      setTab("identity");
      audio.play("error");
      setQuip({ text: "Wait! Every trainer needs a name. Even I have one!", mood: "confused" });
      return;
    }
    const final = { ...a, name: trimmed };
    audio.play("confirm");
    if (mode === "new") {
      store.newGame(final);
      router.push("/academy");
    } else {
      store.saveAppearance(final);
      toast({ kind: "cosmetic", title: "Look saved", detail: "Looking sharp, trainer." });
      router.push("/academy");
    }
  };

  const tabContent = useMemo(() => {
    switch (tab) {
      case "identity":
        return (
          <div className="space-y-6">
            <div>
              <label htmlFor="trainer-name" className="mb-2.5 block text-sm text-muted">Trainer name</label>
              <input
                id="trainer-name"
                value={a.name}
                maxLength={16}
                autoComplete="off"
                placeholder="Enter your name"
                onChange={(e) => {
                  setA((p) => ({ ...p, name: e.target.value }));
                  setNameError(false);
                }}
                onKeyDown={(e) => e.key === "Enter" && confirm()}
                className={`chamfer-sm h-12 w-full bg-night-800 px-4 font-display text-lg text-ink outline-none placeholder:text-muted/50 focus:bg-night-700 ${nameError ? "ring-2 ring-alert" : ""}`}
              />
              {nameError && <p className="mt-1.5 text-xs text-alert">Please enter a name (1–16 characters).</p>}
            </div>
            <Swatches label="Skin tone" colors={SKIN_TONES} value={a.skinTone} onChange={(c) => update({ skinTone: c })} />
          </div>
        );
      case "hair":
        return (
          <div className="space-y-6">
            <StyleTiles label="Hairstyle" options={HAIR_STYLES} value={a.hairStyle} ctx={ctx} preview={(id) => ({ ...a, hairStyle: id })} onChange={(id) => update({ hairStyle: id })} />
            <Swatches label="Hair color" colors={HAIR_COLORS} value={a.hairColor} onChange={(c) => update({ hairColor: c })} />
          </div>
        );
      case "outfit":
        return (
          <div className="space-y-6">
            <OutfitTiles a={a} ctx={ctx} onChange={(id) => update({ outfit: id })} />
            <Swatches label="Outfit color" colors={OUTFIT_COLORS} value={a.outfitColor} onChange={(c) => update({ outfitColor: c })} />
          </div>
        );
      case "extras":
        return (
          <div className="space-y-6">
            <StyleTiles label="Accessory" options={ACCESSORIES} value={a.accessory} ctx={ctx} preview={(id) => ({ ...a, accessory: id })} onChange={(id) => update({ accessory: id })} />
            <Swatches label="Accent color" colors={ACCENT_COLORS} value={a.accentColor} onChange={(c) => update({ accentColor: c })} />
          </div>
        );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, a, nameError, ctx.level, ctx.achievements]);

  return (
    <main className="relative flex h-dvh w-full flex-col overflow-hidden bg-[radial-gradient(ellipse_at_30%_60%,#24206a_0%,#0f1540_45%,#05071a_100%)]">
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 opacity-30"
        style={{
          backgroundImage: "linear-gradient(#a78bfa33 1px, transparent 1px), linear-gradient(90deg, #a78bfa33 1px, transparent 1px)",
          backgroundSize: "56px 28px",
          maskImage: "linear-gradient(to top, black, transparent)",
        }}
      />

      <header className="relative z-10 flex items-center justify-between gap-4 px-4 py-4 sm:px-8">
        <Button variant="ghost" size="sm" icon={<ArrowLeft size={16} />} onClick={() => router.push(mode === "new" ? "/" : "/academy")}>
          Back
        </Button>
        <div className="text-center">
          <Eyebrow>{mode === "new" ? "Step 1 of 1" : "Dormitory"}</Eyebrow>
          <h1 className="font-display text-xl font-bold tracking-wide sm:text-2xl">{mode === "new" ? "Trainer Registration" : "Wardrobe"}</h1>
        </div>
        <div className="w-[84px]" />
      </header>

      <div className="relative z-10 mx-auto grid min-h-0 w-full max-w-6xl flex-1 grid-cols-1 gap-4 overflow-y-auto px-4 pb-4 sm:px-8 md:grid-cols-[1fr_minmax(340px,440px)] md:gap-8 md:overflow-hidden">
        {/* Preview */}
        <div className="relative flex min-h-[300px] items-end justify-center md:min-h-0">
          <div className="absolute bottom-4 h-16 w-72 rounded-[50%] border border-holo/40 bg-holo/10 shadow-[0_0_60px_rgba(94,242,255,0.25)]" />
          <div className="absolute bottom-0 h-28 w-96 animate-spin-slow rounded-[50%] border border-dashed border-nebula/30" />
          <motion.div key={`${a.hairStyle}-${a.outfit}-${a.accessory}`} initial={{ scale: 0.96 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 18 }} className="relative z-10 mb-8 h-[min(52vh,440px)]">
            <Avatar appearance={a} className="h-full w-auto drop-shadow-[0_24px_30px_rgba(0,0,0,0.55)]" />
          </motion.div>
          <div className="absolute top-2 right-0 z-20 flex flex-col items-end gap-2 sm:right-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={quip.text}
                initial={{ opacity: 0, y: 6, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4 }}
                className="chamfer-sm max-w-[220px] bg-night-800/95 px-3.5 py-2.5 text-sm text-ink shadow-lg"
              >
                {quip.text}
              </motion.div>
            </AnimatePresence>
            <FloatingByte mood={quip.mood} className="h-24 w-24" />
          </div>
          {trimmed && (
            <div className="absolute bottom-24 left-0 z-20 font-display text-2xl font-bold tracking-wide sm:left-6 md:bottom-28">
              {trimmed}
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-sun">Trainer · NEXUS Academy</div>
            </div>
          )}
        </div>

        {/* Options */}
        <Panel className="flex min-h-0 flex-col" innerClassName="flex flex-col min-h-0">
          <div className="flex gap-1 border-b border-line/60 px-3 pt-3" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => {
                  audio.play("click");
                  setTab(t.id);
                }}
                className={`relative flex-1 px-2 pt-2 pb-3 font-display text-xs font-semibold uppercase tracking-[0.15em] transition sm:text-sm ${tab === t.id ? "text-holo" : "text-muted hover:text-ink"}`}
              >
                {t.label}
                {tab === t.id && <motion.div layoutId="tab-underline" className="absolute inset-x-2 -bottom-px h-0.5 bg-holo" />}
              </button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-5">{tabContent}</div>
          <div className="flex gap-2 border-t border-line/60 p-4">
            <Button
              icon={<Dices size={18} />}
              onClick={() => {
                setA((p) => randomAppearance(p.name, ctx));
                setQuip({ text: "Randomizing... I love surprises!", mood: "excited" });
              }}
            >
              Random
            </Button>
            <Button variant="primary" className="flex-1" icon={<Check size={18} />} onClick={confirm} silent>
              {mode === "new" ? "Enter the Academy" : "Save Look"}
            </Button>
          </div>
        </Panel>
      </div>
    </main>
  );
}

function OutfitTiles({ a, ctx, onChange }: { a: Appearance; ctx: UnlockContext; onChange: (id: Appearance["outfit"]) => void }) {
  return <StyleTiles label="Outfit" options={OUTFITS} value={a.outfit} ctx={ctx} preview={(id) => ({ ...a, outfit: id })} onChange={onChange} />;
}
