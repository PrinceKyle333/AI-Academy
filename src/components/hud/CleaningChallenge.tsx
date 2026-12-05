"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Camera, Check, Copy, ImageOff, ScanSearch, Tag, TriangleAlert, X } from "lucide-react";
import { useMemo, useState } from "react";
import { FloatingByte } from "@/components/characters/Avatar";
import { Button } from "@/components/ui/Button";
import { Eyebrow, Panel } from "@/components/ui/Panel";
import { ChallengeBrief, ChallengeFrame, ChallengeResults } from "./ChallengeKit";
import { Snapshot } from "./Snapshot";
import { BALANCE_AFTER, BALANCE_BEFORE, BALANCE_QUESTION, DATASET, FLAW_COUNT, FLAW_INFO, type Critter, type DatasetEntry, type Flaw } from "@/data/forest";
import { CHALLENGES, SEEDS_OF_DATA, starsForMistakes, xpPreview } from "@/data/missions";
import { audio } from "@/lib/audio";
import { useGameStore } from "@/store/gameStore";

const DEF = CHALLENGES["df-clean"];
type Stage = "brief" | "inspect" | "review" | "balance" | "results";

const FLAW_ICON: Record<Flaw, React.ElementType> = { mislabeled: Tag, duplicate: Copy, corrupt: ImageOff };
const CRITTER_LABEL: Record<Critter, string> = { bird: "Bird", rabbit: "Rabbit", squirrel: "Squirrel" };

function EntryCard({ e, flagged, state, onToggle }: { e: DatasetEntry; flagged: boolean; state?: "hit" | "miss" | "false" | "ok"; onToggle?: () => void }) {
  const ring =
    state === "hit" ? "ring-2 ring-leaf" : state === "miss" ? "ring-2 ring-sun" : state === "false" ? "ring-2 ring-alert" : flagged ? "ring-2 ring-alert/80" : "ring-1 ring-line/60 hover:ring-holo/70";
  const Icon = e.flaw ? FLAW_ICON[e.flaw] : null;
  return (
    <button
      onClick={onToggle}
      disabled={!onToggle}
      aria-pressed={flagged}
      aria-label={`${e.file}, labeled ${CRITTER_LABEL[e.label]}${flagged ? ", flagged" : ""}`}
      className={`group relative overflow-hidden rounded-lg bg-night-900 p-1.5 text-left transition ${ring} ${onToggle ? "cursor-pointer" : "cursor-default"}`}
    >
      <Snapshot shot={{ ...e.shot, glitch: e.flaw === "corrupt" }} compact />
      <div className="mt-1.5 flex items-center justify-between gap-1 px-0.5">
        <span className="truncate font-mono text-[10px] text-muted">{e.file}.jpg</span>
        <span className="chamfer-sm bg-night-700 px-1.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-ink">{CRITTER_LABEL[e.label]}</span>
      </div>
      {flagged && !state && (
        <div className="absolute top-2.5 right-2.5 grid h-6 w-6 place-items-center rounded-full bg-alert text-night-950">
          <TriangleAlert size={14} />
        </div>
      )}
      {state && state !== "ok" && (
        <div className={`absolute inset-x-1.5 top-1.5 flex items-center gap-1 rounded px-1.5 py-1 text-[10px] font-bold ${state === "hit" ? "bg-leaf text-night-950" : state === "miss" ? "bg-sun text-night-950" : "bg-alert text-night-950"}`}>
          {state === "false" ? <><X size={12} /> Was fine</> : <>{Icon && <Icon size={12} />} {state === "miss" ? "Missed: " : ""}{FLAW_INFO[e.flaw!].title}</>}
        </div>
      )}
    </button>
  );
}

/** One measure, three categories: a single-series bar chart with direct value labels. */
function BalanceChart({ counts, highlight }: { counts: Record<Critter, number>; highlight?: Critter }) {
  const max = 50;
  const keys: Critter[] = ["bird", "rabbit", "squirrel"];
  return (
    <figure className="w-full" aria-label="Photos per class in the forest dataset">
      <div className="relative flex h-52 items-end justify-around gap-6 border-b border-line px-4">
        {[25, 50].map((t) => (
          <div key={t} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-line/40" style={{ bottom: `${(t / max) * 100}%` }}>
            <span className="absolute -top-2 -left-1 -translate-x-full text-[10px] tabular-nums text-muted">{t}</span>
          </div>
        ))}
        {keys.map((k) => (
          <div key={k} className="relative flex h-full w-16 flex-col items-center justify-end sm:w-20" title={`${CRITTER_LABEL[k]}: ${counts[k]} photos`}>
            <motion.span layout className="mb-1 font-display text-sm font-bold tabular-nums text-ink">{counts[k]}</motion.span>
            <motion.div
              className={`w-full rounded-t ${highlight === k ? "bg-sun" : "bg-holo/80"}`}
              initial={false}
              animate={{ height: `${(counts[k] / max) * 100}%` }}
              transition={{ type: "spring", stiffness: 90, damping: 16 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-around gap-6 px-4">
        {keys.map((k) => (
          <figcaption key={k} className="w-16 text-center text-xs font-semibold uppercase tracking-wider text-muted sm:w-20">{CRITTER_LABEL[k]}</figcaption>
        ))}
      </div>
    </figure>
  );
}

export function CleaningChallenge({ onExit, onFinish }: { onExit: () => void; onFinish: (stars: number, score: number) => void }) {
  const [stage, setStage] = useState<Stage>("brief");
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [qWrong, setQWrong] = useState<Set<string>>(new Set());
  const [qRight, setQRight] = useState(false);
  const [rebalanced, setRebalanced] = useState(false);
  const record = useGameStore((s) => s.missions[DEF.id]);

  const review = useMemo(() => {
    const hits = DATASET.filter((d) => d.flaw && flagged.has(d.id)).length;
    const misses = FLAW_COUNT - hits;
    const falseFlags = DATASET.filter((d) => !d.flaw && flagged.has(d.id)).length;
    return { hits, misses, falseFlags };
  }, [flagged]);

  const mistakes = review.misses + review.falseFlags + (qWrong.size > 0 ? 1 : 0);
  const stars = starsForMistakes(mistakes);
  const score = Math.max(0, DEF.maxScore - mistakes);
  const xp = xpPreview(DEF.id, stars, record);

  const toggle = (id: string) => {
    audio.play("blip");
    setFlagged((f) => {
      const n = new Set(f);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const submit = () => {
    setStage("review");
    audio.play(review.misses === 0 && review.falseFlags === 0 ? "correct" : "wrong");
  };

  const answer = (id: string, correct: boolean) => {
    if (qRight) return;
    if (correct) {
      setQRight(true);
      audio.play("correct");
    } else {
      setQWrong((w) => new Set(w).add(id));
      audio.play("wrong");
    }
  };

  const restart = () => {
    setFlagged(new Set());
    setQWrong(new Set());
    setQRight(false);
    setRebalanced(false);
    setStage("inspect");
  };

  const entryState = (d: DatasetEntry): "hit" | "miss" | "false" | "ok" => {
    const f = flagged.has(d.id);
    if (d.flaw) return f ? "hit" : "miss";
    return f ? "false" : "ok";
  };

  const step = { brief: 0, inspect: 0, review: 1, balance: 2, results: 3 }[stage];

  return (
    <ChallengeFrame
      eyebrow="Data Forest · Great Data Tree"
      title={DEF.title}
      onExit={onExit}
      stats={stage === "inspect" ? [{ label: "Flagged", value: <><TriangleAlert size={16} /> {flagged.size}</>, className: "text-alert" }] : undefined}
      progress={stage === "brief" || stage === "results" ? undefined : step / 3}
    >
      {stage === "brief" && (
        <ChallengeBrief concept="Clean & balanced data" startLabel="Start inspecting" onStart={() => setStage("inspect")}>
          <p>
            Your labeled photos joined the forest&apos;s dataset. But real datasets get <b className="text-alert">dirty</b>, and a model learns from every mistake in its data.
          </p>
          <p>
            Find the <b className="text-sun">{FLAW_COUNT} bad entries</b> hiding in this batch:
          </p>
          <ul className="space-y-1.5 text-base">
            {(Object.keys(FLAW_INFO) as Flaw[]).map((f) => {
              const Icon = FLAW_ICON[f];
              return (
                <li key={f} className="flex items-start gap-2">
                  <Icon size={18} className="mt-1 shrink-0 text-sun" />
                  <span><b className="text-ink">{FLAW_INFO[f].title}:</b> <span className="text-muted">{FLAW_INFO[f].lesson}</span></span>
                </li>
              );
            })}
          </ul>
        </ChallengeBrief>
      )}

      {(stage === "inspect" || stage === "review") && (
        <div className="flex w-full max-w-5xl flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm text-muted">
              <ScanSearch size={16} className="text-holo" />
              {stage === "inspect"
                ? <>Tap every photo that shouldn&apos;t be used for training. Check each <b className="text-ink">label</b> against its picture, and compare <b className="text-ink">file names</b>.</>
                : <>Found <b className="text-leaf">{review.hits}/{FLAW_COUNT}</b> problems{review.falseFlags > 0 && <> · <b className="text-alert">{review.falseFlags}</b> good photo{review.falseFlags > 1 ? "s" : ""} flagged by mistake</>}.</>}
            </p>
            {stage === "inspect" ? (
              <Button variant="primary" onClick={submit} disabled={flagged.size === 0}>
                Remove flagged ({flagged.size}) <ArrowRight size={16} />
              </Button>
            ) : (
              <Button variant="primary" onClick={() => setStage("balance")}>
                Continue <ArrowRight size={16} />
              </Button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {DATASET.map((d) => (
              <EntryCard key={d.id} e={d} flagged={flagged.has(d.id)} state={stage === "review" ? entryState(d) : undefined} onToggle={stage === "inspect" ? () => toggle(d.id) : undefined} />
            ))}
          </div>
          {stage === "review" && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid gap-2 sm:grid-cols-2">
              {DATASET.filter((d) => d.flaw).map((d) => (
                <div key={d.id} className="chamfer-sm flex items-start gap-2 bg-night-800/80 p-3 text-sm">
                  {flagged.has(d.id) ? <Check size={16} className="mt-0.5 shrink-0 text-leaf" /> : <TriangleAlert size={16} className="mt-0.5 shrink-0 text-sun" />}
                  <span><b className="font-mono text-xs text-muted">{d.file}</b> · {d.explain}</span>
                </div>
              ))}
            </motion.div>
          )}
        </div>
      )}

      {stage === "balance" && (
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="grid w-full max-w-4xl gap-5 md:grid-cols-[1.1fr_1fr]">
          <Panel innerClassName="p-5 sm:p-6">
            <Eyebrow>Photos per class · whole forest dataset</Eyebrow>
            <div className="mt-6 pl-6">
              <BalanceChart counts={rebalanced ? BALANCE_AFTER : BALANCE_BEFORE} highlight={qRight ? "rabbit" : undefined} />
            </div>
          </Panel>
          <div className="flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <FloatingByte mood={qRight ? "happy" : qWrong.size ? "sad" : "confused"} className="h-16 w-16 shrink-0" />
              <p className="text-[17px] leading-relaxed">{BALANCE_QUESTION.prompt}</p>
            </div>
            {BALANCE_QUESTION.options.map((o) => {
              const wrong = qWrong.has(o.id);
              const right = qRight && o.correct;
              return (
                <button
                  key={o.id}
                  disabled={qRight || wrong}
                  onClick={() => answer(o.id, o.correct)}
                  className={`chamfer-sm flex items-center gap-3 p-3.5 text-left transition ${right ? "bg-leaf/20 text-leaf ring-2 ring-leaf" : wrong ? "bg-alert/15 text-alert/80 line-through" : "bg-night-800 hover:bg-night-700"}`}
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-night-950/60 font-display text-sm font-bold uppercase">{o.id}</span>
                  {o.text}
                </button>
              );
            })}
            <AnimatePresence>
              {qRight && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="chamfer-sm bg-night-800/90 p-4">
                  <p className="text-sm leading-relaxed text-ink/90">{BALANCE_QUESTION.explain}</p>
                  {!rebalanced ? (
                    <Button
                      variant="primary"
                      size="sm"
                      className="mt-3"
                      icon={<Camera size={16} />}
                      onClick={() => {
                        setRebalanced(true);
                        audio.play("shard");
                      }}
                    >
                      Collect more rabbit photos
                    </Button>
                  ) : (
                    <Button
                      variant="reward"
                      size="sm"
                      className="mt-3"
                      onClick={() => {
                        setStage("results");
                        audio.play("reward");
                      }}
                    >
                      Balanced! Upload to the tree <ArrowRight size={16} />
                    </Button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}

      {stage === "results" && (
        <ChallengeResults
          stars={stars}
          xp={xp}
          summary={`${review.hits}/${FLAW_COUNT} problems found${review.falseFlags ? `, ${review.falseFlags} false alarm${review.falseFlags > 1 ? "s" : ""}` : ""}${qWrong.size ? ", balance question on retry" : ""}`}
          points={SEEDS_OF_DATA.learning.points.slice(3)}
          onRetry={restart}
          onFinish={() => onFinish(stars, score)}
        />
      )}
    </ChallengeFrame>
  );
}
