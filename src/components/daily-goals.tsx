"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  Droplets,
  Flame,
  Footprints,
  Minus,
  Moon,
  PencilLine,
  Plus,
  Shield,
  Sparkles,
  Sun,
  Target,
  Trash2,
  Utensils,
  X,
  Zap,
} from "lucide-react";
import {
  ARC_DURATION_OPTIONS,
  localDateKey,
  useDailyGoals,
  type DailyGoal,
  type DailyGoalCategory,
  type DailyGoalIconKey,
} from "@/src/lib/daily-goals";
import { useCoachPage } from "@/src/lib/coach/context";

const CATEGORY_COLORS: Record<DailyGoalCategory, string> = {
  movement: "#ff7a1a",
  hydration: "#38bdf8",
  sleep: "#a78bfa",
  nutrition: "#34d399",
  mindset: "#fbbf24",
  recovery: "#fb923c",
  discipline: "#f43f5e",
};

function GoalIcon({ icon, size = 18 }: { icon: DailyGoalIconKey; size?: number }) {
  switch (icon) {
    case "footprints":
      return <Footprints size={size} />;
    case "droplets":
      return <Droplets size={size} />;
    case "moon":
      return <Moon size={size} />;
    case "utensils":
      return <Utensils size={size} />;
    case "sun":
      return <Sun size={size} />;
    case "shield":
      return <Shield size={size} />;
    case "brain":
      return <Brain size={size} />;
    case "book":
      return <BookOpen size={size} />;
    case "zap":
      return <Zap size={size} />;
    case "sparkles":
      return <Sparkles size={size} />;
    default:
      return <Target size={size} />;
  }
}

function formatGoalNumber(val: number) {
  if (Number.isInteger(val)) return val.toLocaleString();
  return val.toFixed(2).replace(/\.?0+$/, "");
}

function CustomGoalModal({ onClose }: { onClose: () => void }) {
  const { addCustomGoal } = useDailyGoals();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DailyGoalCategory>("hydration");
  const [target, setTarget] = useState("1");
  const [unit, setUnit] = useState("times");
  const [step, setStep] = useState("");
  const [xpReward, setXpReward] = useState("30");
  const [hint, setHint] = useState("");

  return (
    <div className="anime-modal-backdrop" role="dialog" aria-modal="true" aria-label="Create Custom Daily Goal" onClick={onClose}>
      <form
        className="custom-goal-modal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          addCustomGoal({
            title,
            category,
            target: Number(target) || 1,
            unit,
            step: step ? Number(step) : undefined,
            xpReward: Number(xpReward) || 30,
            hint,
          });
          onClose();
        }}
      >
        <button type="button" className="anime-modal-close" onClick={onClose} aria-label="Close">
          <X size={17} />
        </button>

        <span className="eyebrow">Custom Daily Quest</span>
        <h2>Create a Daily Goal</h2>
        <p>Define any habit, target metric, and XP reward to track alongside your training.</p>

        <div className="custom-goal-fields">
          <label className="is-full">
            Goal Title
            <input
              autoFocus
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Walk after dinner, Stretch hips, 3L Electrolytes"
            />
          </label>

          <label>
            Category
            <select value={category} onChange={(e) => setCategory(e.target.value as DailyGoalCategory)}>
              <option value="movement">Movement & Steps</option>
              <option value="hydration">Hydration</option>
              <option value="sleep">Sleep & Rest</option>
              <option value="nutrition">Nutrition</option>
              <option value="mindset">Mindset & Focus</option>
              <option value="recovery">Mobility & Recovery</option>
              <option value="discipline">Discipline</option>
            </select>
          </label>

          <label>
            XP Reward
            <input
              type="number"
              min={10}
              max={100}
              value={xpReward}
              onChange={(e) => setXpReward(e.target.value)}
            />
          </label>

          <label>
            Daily Target
            <input
              type="number"
              step="any"
              min={0.1}
              required
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="3.0"
            />
          </label>

          <label>
            Unit
            <input
              required
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="L, steps, hrs, min, pages…"
            />
          </label>

          <label className="is-full">
            Quick Increment Step (optional)
            <input
              type="number"
              step="any"
              min={0.1}
              value={step}
              onChange={(e) => setStep(e.target.value)}
              placeholder="e.g., 0.5 for water, 1000 for steps"
            />
          </label>

          <label className="is-full">
            Why it matters (optional note)
            <input
              value={hint}
              onChange={(e) => setHint(e.target.value)}
              placeholder="Short reminder of why this habit builds your future self"
            />
          </label>
        </div>

        <div className="form-actions">
          <button type="button" className="outline-button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="anime-cta-button">
            <Plus size={16} /> Add Daily Goal
          </button>
        </div>
      </form>
    </div>
  );
}

function DailyGoalCard({
  goal,
  current,
  compact = false,
}: {
  goal: DailyGoal;
  current: number;
  compact?: boolean;
}) {
  const { incrementGoal, toggleGoalComplete, updateGoalTarget, removeGoal } = useDailyGoals();
  const [editingTarget, setEditingTarget] = useState(false);
  const [draftTarget, setDraftTarget] = useState(String(goal.target));

  const done = current >= goal.target;
  const pct = Math.min(100, Math.round((current / Math.max(0.01, goal.target)) * 100));
  const accent = CATEGORY_COLORS[goal.category] ?? "#ff7a1a";
  const isSingleStep = goal.target === 1 && goal.step >= 1;

  return (
    <article
      className={`daily-goal-card ${done ? "is-done" : ""} ${compact ? "is-compact" : ""}`}
      style={{ ["--goal-accent" as string]: accent }}
    >
      <div className="daily-goal-top">
        <span className="daily-goal-icon">
          <GoalIcon icon={goal.icon} size={compact ? 17 : 19} />
        </span>

        <div className="daily-goal-info">
          <div className="daily-goal-title-row">
            <strong>{goal.title}</strong>
            <span className="daily-goal-xp">+{goal.xpReward} XP</span>
          </div>
          {!compact && <p>{goal.hint}</p>}
        </div>

        {!compact && (
          <div className="daily-goal-manage">
            <button
              type="button"
              className="goal-mini-icon-btn"
              title="Edit target"
              aria-label={`Edit target for ${goal.title}`}
              onClick={() => {
                setDraftTarget(String(goal.target));
                setEditingTarget((v) => !v);
              }}
            >
              <PencilLine size={14} />
            </button>
            <button
              type="button"
              className="goal-mini-icon-btn is-danger"
              title="Remove goal"
              aria-label={`Remove ${goal.title}`}
              onClick={() => removeGoal(goal.id)}
            >
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>

      {editingTarget && (
        <form
          className="daily-goal-edit-row"
          onSubmit={(e) => {
            e.preventDefault();
            updateGoalTarget(goal.id, Number(draftTarget) || goal.target);
            setEditingTarget(false);
          }}
        >
          <span>New target ({goal.unit}):</span>
          <input
            type="number"
            step="any"
            min={0.1}
            value={draftTarget}
            onChange={(e) => setDraftTarget(e.target.value)}
          />
          <button type="submit" className="primary-button">Save</button>
        </form>
      )}

      <div className="daily-goal-meter">
        <div className="daily-goal-meter-head">
          <span>
            <b>{formatGoalNumber(current)}</b> / {formatGoalNumber(goal.target)} {goal.unit}
          </span>
          <em>{pct}%</em>
        </div>
        <div className="daily-goal-bar">
          <i style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="daily-goal-controls">
        {!isSingleStep && (
          <>
            <button
              type="button"
              className="goal-step-btn"
              disabled={current <= 0}
              onClick={() => incrementGoal(goal.id, -goal.step)}
              aria-label={`Decrease ${goal.title}`}
            >
              <Minus size={14} />
            </button>
            <button
              type="button"
              className="goal-step-btn is-plus"
              onClick={() => incrementGoal(goal.id, goal.step)}
            >
              <Plus size={14} /> {formatGoalNumber(goal.step)} {goal.unit}
            </button>
          </>
        )}
        <button
          type="button"
          className={`goal-done-btn ${done ? "is-done" : ""}`}
          onClick={() => toggleGoalComplete(goal.id)}
        >
          <Check size={15} /> {done ? "Completed" : "Mark Done"}
        </button>
      </div>
    </article>
  );
}

export function ArcDurationPicker({ compact = false }: { compact?: boolean }) {
  const { arcTargetDays, setArcTargetDays } = useDailyGoals();

  return (
    <div className={`arc-picker ${compact ? "is-compact" : ""}`}>
      <div className="arc-picker-head">
        <div>
          <span className="eyebrow">Transformation Horizon</span>
          <h3>Choose Your Arc Duration</h3>
        </div>
        <small>Switch anytime—never locked to 66 days</small>
      </div>
      <div className="arc-picker-pills" role="radiogroup" aria-label="Arc duration">
        {ARC_DURATION_OPTIONS.map((opt) => {
          const active = arcTargetDays === opt.days;
          return (
            <button
              key={opt.days}
              type="button"
              role="radio"
              aria-checked={active}
              className={`arc-pill ${active ? "is-active" : ""}`}
              onClick={() => setArcTargetDays(opt.days)}
            >
              <strong>{opt.label}</strong>
              <span>{opt.subtitle}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function DashboardDailyGoalsSection() {
  const {
    goals,
    todayProgress,
    completedTodayCount,
    todayEarnedXp,
    presets,
    addPresetGoal,
    addStarterPack,
  } = useDailyGoals();
  const [creating, setCreating] = useState(false);

  return (
    <section className="paper-panel dash-goals-panel reveal delay-1">
      <div className="dash-goals-header">
        <div>
          <span className="eyebrow">
            Daily Habits & Recovery · {completedTodayCount}/{goals.length} Cleared
            {todayEarnedXp > 0 ? ` · +${todayEarnedXp} XP Today` : ""}
          </span>
          <h2>Daily Quests</h2>
        </div>
        <div className="dash-goals-actions">
          {goals.length === 0 && (
            <button type="button" className="anime-cta-button" onClick={addStarterPack}>
              <Sparkles size={15} /> Add Ideal Top 4
            </button>
          )}
          <button type="button" className="outline-button" onClick={() => setCreating(true)}>
            <Plus size={15} /> Custom Goal
          </button>
          <Link className="outline-button" href="/goals">
            All 10 Presets <ArrowRight size={15} />
          </Link>
        </div>
      </div>

      {goals.length === 0 ? (
        <div className="dash-goals-onboarding">
          <p>
            Track daily steps, ideal water intake, deep sleep, protein, and focus alongside your workouts. Pick from ready-made goals below or create your own:
          </p>
          <div className="dash-preset-strip">
            {presets.slice(0, 6).map((preset) => (
              <button
                key={preset.presetKey}
                type="button"
                className="dash-preset-chip"
                onClick={() => addPresetGoal(preset)}
              >
                <GoalIcon icon={preset.icon} size={15} />
                <span>
                  <strong>{preset.title}</strong>
                  <small>
                    {formatGoalNumber(preset.target)} {preset.unit} · +{preset.xpReward} XP
                  </small>
                </span>
                <Plus size={15} />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="daily-goals-grid is-compact">
          {goals.map((goal) => (
            <DailyGoalCard
              key={goal.id}
              goal={goal}
              current={todayProgress[goal.id] ?? 0}
              compact
            />
          ))}
        </div>
      )}

      {creating && <CustomGoalModal onClose={() => setCreating(false)} />}
    </section>
  );
}

export function DailyGoalsPage() {
  const {
    goals,
    logs,
    todayProgress,
    completedTodayCount,
    todayEarnedXp,
    goalStreakDays,
    presets,
    addPresetGoal,
    addStarterPack,
  } = useDailyGoals();

  const [tab, setTab] = useState<"all" | "todo" | "done">("all");
  const [creating, setCreating] = useState(false);

  useCoachPage({ currentPage: "goals" });

  const visibleGoals = useMemo(() => {
    return goals.filter((goal) => {
      const done = (todayProgress[goal.id] ?? 0) >= goal.target;
      if (tab === "todo") return !done;
      if (tab === "done") return done;
      return true;
    });
  }, [goals, tab, todayProgress]);

  const last7Days = useMemo(() => {
    const days: Array<{ key: string; label: string; doneCount: number }> = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = localDateKey(d);
      const dayEntries = logs[key] ?? {};
      let doneCount = 0;
      for (const g of goals) {
        if ((dayEntries[g.id] ?? 0) >= g.target) doneCount += 1;
      }
      days.push({
        key,
        label: i === 0 ? "Today" : d.toLocaleDateString("en-US", { weekday: "short" }),
        doneCount,
      });
    }
    return days;
  }, [goals, logs]);

  const completionPct = goals.length > 0 ? Math.round((completedTodayCount / goals.length) * 100) : 0;

  return (
    <div className="daily-goals-page">
      <header className="goals-hero-banner reveal">
        <div className="goals-hero-bg">
          <img src="/anime/hero-rest-sanctuary.jpg" alt="" />
          <div className="goals-hero-scrim" />
        </div>

        <div className="goals-hero-content">
          <div className="goals-hero-copy">
            <span className="system-alert-pill">
              <Zap size={13} fill="currentColor" /> Daily Quests & Lifestyle Habits
            </span>
            <h1>Forge Every Hour.</h1>
            <p>
              Real transformation happens across all 24 hours—steps, hydration, sleep, protein, and focus. Complete daily goals to earn XP and build unbreakable momentum.
            </p>
            <div className="goals-hero-actions">
              <button type="button" className="anime-cta-button" onClick={() => setCreating(true)}>
                <Plus size={16} /> Create Custom Goal
              </button>
              {goals.length < 4 && (
                <button type="button" className="outline-button hero-secondary-btn" onClick={addStarterPack}>
                  <Sparkles size={16} /> Add Core 4 Starter Pack
                </button>
              )}
            </div>
          </div>

          <div className="goals-hero-stats">
            <div className="goals-ring-card">
              <div className="goals-ring-numbers">
                <span>Today&apos;s Quests</span>
                <strong>
                  {completedTodayCount} <i>/ {goals.length}</i>
                </strong>
                <small>{completionPct}% complete</small>
              </div>
              <div className="goals-ring-meta">
                <span>
                  <Zap size={14} /> +{todayEarnedXp} XP Today
                </span>
                <span>
                  <Flame size={14} /> {goalStreakDays}d Habit Streak
                </span>
              </div>
            </div>

            <div className="goals-week-mini">
              <span className="eyebrow">Last 7 Days Cleared</span>
              <div className="goals-week-cells">
                {last7Days.map((day) => {
                  const active = day.doneCount > 0;
                  return (
                    <div key={day.key} className={`goals-week-cell ${active ? "is-active" : ""}`}>
                      <b>{day.doneCount}</b>
                      <small>{day.label}</small>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </header>

      <section className="paper-panel reveal delay-1">
        <ArcDurationPicker />
      </section>

      <section className="goals-active-section reveal delay-1">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Your Active Checklist</span>
            <h2>Today&apos;s Goals ({goals.length})</h2>
          </div>

          {goals.length > 0 && (
            <div className="filter-pills">
              <button type="button" className={tab === "all" ? "active" : ""} onClick={() => setTab("all")}>
                All ({goals.length})
              </button>
              <button
                type="button"
                className={tab === "todo" ? "active" : ""}
                onClick={() => setTab("todo")}
              >
                To-do ({goals.length - completedTodayCount})
              </button>
              <button
                type="button"
                className={tab === "done" ? "active" : ""}
                onClick={() => setTab("done")}
              >
                Done ({completedTodayCount})
              </button>
            </div>
          )}
        </div>

        {goals.length === 0 ? (
          <div className="empty-state">
            <Target size={38} />
            <h3>No daily goals active yet</h3>
            <p>Pick any of the 10 ready-to-add science-backed goals below, or create a custom goal.</p>
            <div className="hero-cta-row" style={{ justifyContent: "center" }}>
              <button type="button" className="anime-cta-button" onClick={addStarterPack}>
                <Sparkles size={16} /> Add Core 4 Starter Pack
              </button>
              <button type="button" className="outline-button" onClick={() => setCreating(true)}>
                <Plus size={16} /> Custom Goal
              </button>
            </div>
          </div>
        ) : visibleGoals.length === 0 ? (
          <div className="empty-state">
            <Check size={36} />
            <h3>{tab === "todo" ? "All daily quests cleared!" : "No completed goals yet today"}</h3>
            <p>
              {tab === "todo"
                ? "Every active goal for today is complete. Rest up or add another challenge below."
                : "Log progress on any goal to claim its XP bounty."}
            </p>
          </div>
        ) : (
          <div className="daily-goals-grid">
            {visibleGoals.map((goal) => (
              <DailyGoalCard
                key={goal.id}
                goal={goal}
                current={todayProgress[goal.id] ?? 0}
              />
            ))}
          </div>
        )}
      </section>

      <section className="paper-panel goals-presets-section reveal delay-2">
        <div className="section-heading">
          <div>
            <span className="eyebrow">10 Ready-To-Add Ideal Goals</span>
            <h2>Curated Habit Blueprints</h2>
          </div>
          <button type="button" className="outline-button" onClick={() => setCreating(true)}>
            <Plus size={15} /> Custom Goal
          </button>
        </div>

        <div className="goals-presets-grid">
          {presets.map((preset) => {
            const added = goals.some((g) => g.presetKey === preset.presetKey);
            const accent = CATEGORY_COLORS[preset.category] ?? "#ff7a1a";
            return (
              <article
                key={preset.presetKey}
                className={`goal-preset-card ${added ? "is-added" : ""}`}
                style={{ ["--goal-accent" as string]: accent }}
              >
                <div className="goal-preset-head">
                  <span className="daily-goal-icon">
                    <GoalIcon icon={preset.icon} size={18} />
                  </span>
                  <div className="goal-preset-badges">
                    <span className="goal-preset-target">
                      {formatGoalNumber(preset.target)} {preset.unit}
                    </span>
                    <span className="daily-goal-xp">+{preset.xpReward} XP</span>
                  </div>
                </div>

                <h3>{preset.title}</h3>
                <p>{preset.hint}</p>

                <button
                  type="button"
                  className={added ? "outline-button is-added-btn" : "primary-button"}
                  disabled={added}
                  onClick={() => addPresetGoal(preset)}
                >
                  {added ? (
                    <>
                      <Check size={15} /> Added to Daily Quests
                    </>
                  ) : (
                    <>
                      <Plus size={15} /> Add Goal
                    </>
                  )}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {creating && <CustomGoalModal onClose={() => setCreating(false)} />}
    </div>
  );
}
