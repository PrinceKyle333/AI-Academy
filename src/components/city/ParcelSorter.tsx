"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, Check, FlaskConical, GitBranch, Package, Plus, Wine, X } from "lucide-react";
import { useMemo, useState } from "react";
import { FloatingByte } from "@/components/characters/Avatar";
import { Button } from "@/components/ui/Button";
import { Eyebrow, Panel } from "@/components/ui/Panel";
import { ChallengeBrief, ChallengeFrame, ChallengeResults } from "@/components/hud/ChallengeKit";
import { DOCKS, QUESTIONS, TEST_PARCELS, TRAIN_PARCELS, questionById, type Dock, type Parcel } from "@/data/city";
import { CHALLENGES, WHO_GOES_THERE, xpPreview } from "@/data/missions";
import { audio } from "@/lib/audio";
import { useGameStore } from "@/store/gameStore";

const DEF = CHALLENGES["cc-tree"];
type Stage = "brief" | "build" | "test" | "results";
type Branch = "yes" | "no";

interface Tree {
  root: string | null;
  yes: string | null;
  no: string | null;
}

const TAG_COLOR = { red: "#ff5e7a", blue: "#3d8bff", green: "#5dffb0" };

/** A leaf answers with the most common dock among the training parcels that reach it. */
function majority(ps: Parcel[]): Dock | null {
  if (!ps.length) return null;
  const c: Record<Dock, number> = { air: 0, freight: 0, care: 0 };
  ps.forEach((p) => c[p.dock]++);
  return (Object.keys(c) as Dock[]).sort((a, b) => c[b] - c[a])[0];
}

/** Which leaf a parcel lands in: "yes", "no", "yes-yes", "yes-no", ... */
function leafOf(t: Tree, p: Parcel): string {
  const root = questionById(t.root);
  if (!root) return "all";
  const b: Branch = root.test(p) ? "yes" : "no";
  const sub = questionById(t[b]);
  if (!sub) return b;
  return `${b}-${sub.test(p) ? "yes" : "no"}`;
}

function leafAnswers(t: Tree) {
  const groups = new Map<string, Parcel[]>();
  TRAIN_PARCELS.forEach((p) => {
    const k = leafOf(t, p);
    groups.set(k, [...(groups.get(k) ?? []), p]);
  });
  const answers = new Map<string, Dock>();
  groups.forEach((ps, k) => answers.set(k, majority(ps)!));
  return { groups, answers };
}

function predict(t: Tree, answers: Map<string, Dock>, p: Parcel): Dock {
  return answers.get(leafOf(t, p)) ?? majority(TRAIN_PARCELS)!;
}

function ParcelChip({ p, showDock = true, wrong }: { p: Parcel; showDock?: boolean; wrong?: boolean }) {
  return (
    <div
      className={`flex items-center gap-1.5 rounded-md bg-night-800 px-1.5 py-1 text-[11px] leading-none ring-1 ${wrong ? "ring-alert" : "ring-line/60"}`}
      title={`${p.weight} kg · ${p.large ? "large" : "small"} · ${p.fragile ? "fragile" : "sturdy"} · ${p.tag} label${p.tube ? " · tube" : ""}`}
    >
      <Package size={p.large ? 16 : 12} style={{ color: TAG_COLOR[p.tag] }} className={p.tube ? "rotate-45" : ""} />
      <span className="tabular-nums text-ink/90">{p.weight}kg</span>
      {p.fragile && <Wine size={11} className="text-alert" aria-label="fragile" />}
      {showDock && <span className="h-2 w-2 rounded-full" style={{ background: DOCKS[p.dock].color }} aria-label={DOCKS[p.dock].label} />}
    </div>
  );
}

function QuestionPicker({ value, onChange, exclude, label }: { value: string | null; onChange: (q: string | null) => void; exclude?: string | null; label: string }) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <select
        aria-label={label}
        value={value ?? ""}
        onChange={(e) => {
          audio.play("click");
          onChange(e.target.value || null);
        }}
        className="chamfer-sm w-full cursor-pointer bg-night-700 px-3 py-2 font-display text-sm font-semibold text-ink outline-none"
      >
        <option value="">{value ? "Remove question" : "Choose a question…"}</option>
        {QUESTIONS.filter((q) => q.id !== exclude).map((q) => (
          <option key={q.id} value={q.id}>{q.label}</option>
        ))}
      </select>
    </label>
  );
}

function Leaf({ parcels, answer }: { parcels: Parcel[]; answer: Dock | undefined }) {
  const right = parcels.filter((p) => p.dock === answer).length;
  const pure = parcels.length > 0 && right === parcels.length;
  return (
    <div className={`chamfer-sm flex-1 p-2.5 ${pure ? "bg-leaf/10" : "bg-night-800/80"}`}>
      <div className="flex items-center justify-between gap-2">
        {answer ? (
          <span className="font-display text-xs font-bold uppercase tracking-wider" style={{ color: DOCKS[answer].color }}>→ {DOCKS[answer].label}</span>
        ) : (
          <span className="text-xs text-muted">No parcels</span>
        )}
        {parcels.length > 0 && <span className={`text-[11px] tabular-nums ${pure ? "text-leaf" : "text-sun"}`}>{right}/{parcels.length} right</span>}
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {parcels.map((p) => <ParcelChip key={p.id} p={p} wrong={p.dock !== answer} />)}
      </div>
    </div>
  );
}

export function ParcelSorter({ onExit, onFinish }: { onExit: () => void; onFinish: (stars: number, score: number) => void }) {
  const [stage, setStage] = useState<Stage>("brief");
  const [tree, setTree] = useState<Tree>({ root: null, yes: null, no: null });
  const [revealed, setRevealed] = useState(0);
  const record = useGameStore((s) => s.missions[DEF.id]);

  const { groups, answers } = useMemo(() => leafAnswers(tree), [tree]);
  const trainAcc = TRAIN_PARCELS.filter((p) => predict(tree, answers, p) === p.dock).length / TRAIN_PARCELS.length;
  const testResults = useMemo(() => TEST_PARCELS.map((p) => ({ p, guess: predict(tree, answers, p) })), [tree, answers]);
  const testAcc = testResults.filter((r) => r.guess === r.p.dock).length / TEST_PARCELS.length;
  const score = Math.round(testAcc * 100);
  const stars = testAcc >= 0.99 ? 3 : testAcc >= 0.75 ? 2 : 1;
  const xp = xpPreview(DEF.id, stars, record);

  const setNode = (k: keyof Tree, q: string | null) => {
    setTree((t) => (k === "root" ? { root: q, yes: q ? t.yes : null, no: q ? t.no : null } : { ...t, [k]: q }));
  };

  const runTest = () => {
    setStage("test");
    setRevealed(0);
    TEST_PARCELS.forEach((_, i) =>
      setTimeout(() => {
        setRevealed(i + 1);
        audio.play(testResults[i].guess === testResults[i].p.dock ? "correct" : "wrong");
      }, 350 + i * 260),
    );
  };

  const root = questionById(tree.root);
  const hint = !root
    ? "Pick a first question. Which clue splits the parcels into the cleanest groups?"
    : trainAcc >= 0.99
      ? "Every training parcel lands in the right dock! Let's see if the tree works on parcels it has never seen."
      : trainAcc >= 0.8
        ? "Getting close! Find the groups with mistakes (red outlines) and ask one more question there."
        : "Lots of mixed groups. Try a different first question, or split a messy group further.";

  return (
    <ChallengeFrame
      theme="city"
      eyebrow="Classification City · Sorting Office"
      title="Parcel Sorter"
      onExit={onExit}
      stats={stage === "build" ? [{ label: "Training accuracy", value: `${Math.round(trainAcc * 100)}%`, className: trainAcc >= 0.99 ? "text-leaf" : "text-sun" }] : undefined}
    >
      {stage === "brief" && (
        <ChallengeBrief concept="Decision trees" startLabel="Open the sorting office" onStart={() => setStage("build")}>
          <p>
            The City Sorter sends every parcel to one of three docks: <b style={{ color: DOCKS.air.color }}>Air Mail</b>, <b style={{ color: DOCKS.freight.color }}>Freight</b> or the <b style={{ color: DOCKS.care.color }}>Care Desk</b>. Its rules were wiped when ORION fell.
          </p>
          <p>
            A <b className="text-[#ff8fcf]">decision tree</b> sorts by asking yes/no questions about <b className="text-holo">features</b> (weight, size, fragile...). Pick the questions; each end of the tree sends parcels to the dock most of its training parcels belong to.
          </p>
          <p className="text-base text-muted">You get 16 labeled training parcels. Then the tree is tested on 12 new parcels it has never seen.</p>
        </ChallengeBrief>
      )}

      {stage === "build" && (
        <div className="grid w-full max-w-6xl gap-5 lg:grid-cols-[1fr_300px]">
          <Panel innerClassName="p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <GitBranch size={16} className="text-[#ff8fcf]" />
              <Eyebrow>Your decision tree</Eyebrow>
            </div>

            <div className="mx-auto mt-4 max-w-md">
              <QuestionPicker label="First question" value={tree.root} onChange={(q) => setNode("root", q)} />
            </div>

            {!root ? (
              <div className="mt-4">
                <Leaf parcels={TRAIN_PARCELS} answer={answers.get("all")} />
              </div>
            ) : (
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                {(["yes", "no"] as Branch[]).map((b) => {
                  const sub = questionById(tree[b]);
                  return (
                    <div key={b} className="flex flex-col gap-2">
                      <div className="flex items-center justify-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-muted">
                        <ArrowDown size={14} /> {b === "yes" ? "Yes" : "No"}
                      </div>
                      {sub ? (
                        <>
                          <QuestionPicker label={`Question for the ${b} branch`} value={tree[b]} onChange={(q) => setNode(b, q)} exclude={tree.root} />
                          <div className="grid grid-cols-2 gap-2">
                            {(["yes", "no"] as Branch[]).map((b2) => (
                              <div key={b2} className="flex flex-col gap-1">
                                <div className="text-center text-[10px] font-bold uppercase tracking-wider text-muted">{b2}</div>
                                <Leaf parcels={groups.get(`${b}-${b2}`) ?? []} answer={answers.get(`${b}-${b2}`)} />
                              </div>
                            ))}
                          </div>
                        </>
                      ) : (
                        <>
                          <Leaf parcels={groups.get(b) ?? []} answer={answers.get(b)} />
                          {(groups.get(b)?.length ?? 0) > 0 && (
                            <button
                              onClick={() => {
                                audio.play("click");
                                setNode(b, QUESTIONS.find((q) => q.id !== tree.root)!.id);
                              }}
                              className="chamfer-sm flex items-center justify-center gap-1.5 bg-night-800 py-2 text-xs font-semibold text-muted transition hover:text-ink"
                            >
                              <Plus size={14} /> Ask another question here
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>

          <div className="flex flex-col gap-4">
            <Panel innerClassName="p-4">
              <Eyebrow>Docks</Eyebrow>
              <ul className="mt-2 space-y-1.5 text-sm">
                {(Object.keys(DOCKS) as Dock[]).map((d) => (
                  <li key={d} className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: DOCKS[d].color }} /> {DOCKS[d].label}
                    <span className="ml-auto text-xs tabular-nums text-muted">{TRAIN_PARCELS.filter((p) => p.dock === d).length} parcels</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs leading-relaxed text-muted">
                Each chip is a parcel: its weight, <Wine size={11} className="inline text-alert" /> if fragile, a bigger box if large, and a dot showing its correct dock (its label). Hover for details.
              </p>
            </Panel>
            <div className="flex items-start gap-3">
              <FloatingByte mood={trainAcc >= 0.99 ? "excited" : "idle"} className="h-14 w-14 shrink-0" />
              <AnimatePresence mode="wait">
                <motion.p key={hint} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-sm leading-relaxed">{hint}</motion.p>
              </AnimatePresence>
            </div>
            <Button variant="primary" icon={<FlaskConical size={16} />} disabled={!root} onClick={runTest}>
              Test on 12 new parcels
            </Button>
          </div>
        </div>
      )}

      {stage === "test" && (
        <div className="w-full max-w-4xl">
          <Panel innerClassName="p-5">
            <Eyebrow>Test parcels: never seen during training</Eyebrow>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 md:grid-cols-3">
              {testResults.map(({ p, guess }, i) => {
                const shown = i < revealed;
                const ok = guess === p.dock;
                return (
                  <motion.div key={p.id} initial={{ opacity: 0.3 }} animate={{ opacity: shown ? 1 : 0.3 }} className={`chamfer-sm flex items-center justify-between gap-2 p-2.5 ${shown ? (ok ? "bg-leaf/10" : "bg-alert/10") : "bg-night-800"}`}>
                    <ParcelChip p={p} showDock={false} />
                    {shown && (
                      <span className="flex items-center gap-1 text-xs">
                        <span style={{ color: DOCKS[guess].color }}>{DOCKS[guess].label}</span>
                        {ok ? <Check size={14} className="text-leaf" /> : <X size={14} className="text-alert" />}
                      </span>
                    )}
                  </motion.div>
                );
              })}
            </div>
            {revealed >= TEST_PARCELS.length && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line/50 pt-4">
                <p className="text-sm">
                  Test accuracy: <b className={`font-display text-xl ${testAcc >= 0.99 ? "text-leaf" : "text-sun"}`}>{score}%</b>
                  <span className="ml-2 text-muted">(training: {Math.round(trainAcc * 100)}%)</span>
                </p>
                <div className="flex gap-2">
                  <Button onClick={() => setStage("build")}>Adjust tree</Button>
                  <Button variant="reward" onClick={() => { setStage("results"); audio.play("reward"); }}>Finish</Button>
                </div>
              </motion.div>
            )}
          </Panel>
        </div>
      )}

      {stage === "results" && (
        <ChallengeResults
          stars={stars}
          xp={xp}
          summary={`${score}% on new parcels`}
          points={[
            WHO_GOES_THERE.learning.points[1],
            WHO_GOES_THERE.learning.points[2],
            "The best first question is the one that splits the data into the cleanest groups.",
            "Some clues only look useful. Size went along with weight, but not always, and a label's color meant nothing.",
          ]}
          extra={stars < 3 ? <p className="mt-4 text-center text-sm text-muted">Tip: 100% on the new parcels earns 3 stars. What really decides the Care Desk?</p> : undefined}
          onRetry={() => setStage("build")}
          onFinish={() => onFinish(stars, score)}
        />
      )}
    </ChallengeFrame>
  );
}
