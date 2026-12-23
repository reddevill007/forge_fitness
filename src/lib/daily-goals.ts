"use client";

import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { getFirebaseDb } from "@/src/lib/firebase/client";
import { useAuth } from "@/src/lib/firebase/auth-context";
import { useUserData } from "@/src/lib/firebase/user-data-context";

export type DailyGoalCategory =
  | "movement"
  | "hydration"
  | "sleep"
  | "nutrition"
  | "mindset"
  | "recovery"
  | "discipline";

export type DailyGoalIconKey =
  | "footprints"
  | "droplets"
  | "moon"
  | "utensils"
  | "sun"
  | "shield"
  | "brain"
  | "book"
  | "zap"
  | "sparkles"
  | "target";

export type DailyGoal = {
  id: string;
  presetKey?: string;
  title: string;
  category: DailyGoalCategory;
  target: number;
  unit: string;
  step: number;
  xpReward: number;
  icon: DailyGoalIconKey;
  hint: string;
  createdAt: string;
};

export type DailyGoalPreset = Omit<DailyGoal, "id" | "createdAt"> & {
  presetKey: string;
};

export type DailyGoalLogs = Record<string, Record<string, number>>;

export type ArcDurationOption = {
  days: number;
  label: string;
  subtitle: string;
};

export const ARC_DURATION_OPTIONS: ArcDurationOption[] = [
  { days: 21, label: "21 Days", subtitle: "Habit Ignition" },
  { days: 30, label: "30 Days", subtitle: "Monthly Forge" },
  { days: 66, label: "66 Days", subtitle: "Life Reset Classic" },
  { days: 75, label: "75 Days", subtitle: "Iron Discipline" },
  { days: 90, label: "90 Days", subtitle: "Season Awakening" },
  { days: 180, label: "180 Days", subtitle: "Half-Year Ascent" },
  { days: 365, label: "365 Days", subtitle: "Monarch Year" },
  { days: 0, label: "Endless", subtitle: "Ongoing Career" },
];

export function localDateKey(date: Date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function buildReadyGoalPresets(weightKg?: number): DailyGoalPreset[] {
  const idealWater = weightKg && weightKg > 30
    ? Math.max(2.2, Math.min(5.0, Math.round(weightKg * 0.035 * 10) / 10))
    : 3.0;
  const idealProtein = weightKg && weightKg > 30
    ? Math.max(90, Math.min(260, Math.round(weightKg * 1.8)))
    : 140;

  return [
    {
      presetKey: "steps-10k",
      title: "10,000 Daily Steps",
      category: "movement",
      target: 10000,
      unit: "steps",
      step: 1000,
      xpReward: 45,
      icon: "footprints",
      hint: "Ideal daily movement baseline for fat oxidation, recovery blood flow, and stamina.",
    },
    {
      presetKey: "water-ideal",
      title: "Ideal Water Intake",
      category: "hydration",
      target: idealWater,
      unit: "L",
      step: 0.5,
      xpReward: 35,
      icon: "droplets",
      hint: weightKg
        ? `Personalized at ~35 ml/kg for your ${weightKg} kg body weight (${idealWater} L/day).`
        : "Ideal 3.0 L daily hydration target for cellular recovery and strength output.",
    },
    {
      presetKey: "sleep-8h",
      title: "Deep Recovery Sleep",
      category: "sleep",
      target: 8,
      unit: "hrs",
      step: 1,
      xpReward: 40,
      icon: "moon",
      hint: "Ideal 8 hours of uninterrupted sleep for growth hormone release and CNS recovery.",
    },
    {
      presetKey: "protein-ideal",
      title: "Hit Daily Protein Goal",
      category: "nutrition",
      target: idealProtein,
      unit: "g",
      step: 25,
      xpReward: 40,
      icon: "utensils",
      hint: weightKg
        ? `Calculated at 1.8 g/kg for ${weightKg} kg (${idealProtein} g/day muscle synthesis target).`
        : "Ideal 140 g daily protein target to fuel muscle hypertrophy and satiety.",
    },
    {
      presetKey: "morning-sunlight",
      title: "Morning Sunlight & Mobility",
      category: "recovery",
      target: 15,
      unit: "min",
      step: 5,
      xpReward: 25,
      icon: "sun",
      hint: "15 minutes of outdoor light + joint mobility within 1 hour of waking to anchor circadian rhythm.",
    },
    {
      presetKey: "clean-fuel",
      title: "Zero Refined Sugar / Clean Meals",
      category: "nutrition",
      target: 1,
      unit: "day",
      step: 1,
      xpReward: 35,
      icon: "shield",
      hint: "Whole-food meals all day with zero liquid calories, junk snacks, or refined sugar crashes.",
    },
    {
      presetKey: "meditation-10m",
      title: "Mindful Breathwork & Focus",
      category: "mindset",
      target: 10,
      unit: "min",
      step: 5,
      xpReward: 30,
      icon: "brain",
      hint: "10 minutes of calm nasal breathing or meditation to lower cortisol and sharpen focus.",
    },
    {
      presetKey: "read-15-pages",
      title: "Read 15 Pages",
      category: "mindset",
      target: 15,
      unit: "pages",
      step: 5,
      xpReward: 30,
      icon: "book",
      hint: "15 pages of non-fiction, philosophy, or skill mastery—compounds to 18+ books a year.",
    },
    {
      presetKey: "cold-discipline",
      title: "Cold Shower / Mental Callus",
      category: "discipline",
      target: 1,
      unit: "session",
      step: 1,
      xpReward: 35,
      icon: "zap",
      hint: "Do one deliberate hard reset early in the day so hesitation never wins.",
    },
    {
      presetKey: "creatine-supps",
      title: "Creatine & Micronutrients",
      category: "nutrition",
      target: 5,
      unit: "g",
      step: 5,
      xpReward: 20,
      icon: "sparkles",
      hint: "5 g daily creatine monohydrate + essential electrolytes/vitamins for ATP power.",
    },
  ];
}

type StoredGoalsPayload = {
  goals: DailyGoal[];
  logs: DailyGoalLogs;
  arcTargetDays?: number;
  updatedAt: string;
};

type DailyGoalsContextValue = {
  goals: DailyGoal[];
  logs: DailyGoalLogs;
  todayKey: string;
  todayProgress: Record<string, number>;
  completedTodayCount: number;
  todayEarnedXp: number;
  totalGoalsXp: number;
  totalCompletedGoalInstances: number;
  goalStreakDays: number;
  arcTargetDays: number;
  presets: DailyGoalPreset[];
  setArcTargetDays: (days: number) => void;
  addPresetGoal: (preset: DailyGoalPreset) => void;
  addStarterPack: () => void;
  addCustomGoal: (input: {
    title: string;
    category: DailyGoalCategory;
    target: number;
    unit: string;
    step?: number;
    xpReward?: number;
    hint?: string;
  }) => void;
  updateGoalTarget: (goalId: string, target: number) => void;
  removeGoal: (goalId: string) => void;
  incrementGoal: (goalId: string, delta?: number, dateKey?: string) => void;
  toggleGoalComplete: (goalId: string, dateKey?: string) => void;
  setGoalValue: (goalId: string, value: number, dateKey?: string) => void;
};

const DailyGoalsContext = createContext<DailyGoalsContextValue | null>(null);

function storageKeyFor(uid: string) {
  return `forge.dailyGoals.v1.${uid}`;
}

function pruneOldLogs(logs: DailyGoalLogs, maxDays = 120): DailyGoalLogs {
  const keys = Object.keys(logs).sort();
  if (keys.length <= maxDays) return logs;
  const keep = new Set(keys.slice(-maxDays));
  const next: DailyGoalLogs = {};
  for (const k of keys) {
    if (keep.has(k)) next[k] = logs[k];
  }
  return next;
}

function roundProgress(val: number) {
  return Math.max(0, Math.round(val * 100) / 100);
}

export function DailyGoalsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { profile, measurements, updateUserProfile } = useUserData();
  const uid = user?.uid ?? null;

  const [goals, setGoals] = useState<DailyGoal[]>([]);
  const [logs, setLogs] = useState<DailyGoalLogs>({});
  const [arcTargetDays, setArcTargetState] = useState<number>(90);
  const [todayKey, setTodayKey] = useState(() => localDateKey());

  const latestWeight = useMemo(() => {
    const withWeight = measurements.find((m) => typeof m.weight === "number" && m.weight > 0);
    return withWeight?.weight;
  }, [measurements]);

  const presets = useMemo(() => buildReadyGoalPresets(latestWeight), [latestWeight]);

  useEffect(() => {
    const tick = () => {
      const next = localDateKey();
      setTodayKey((prev) => (prev === next ? prev : next));
    };
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (typeof profile?.arcTargetDays === "number") {
      queueMicrotask(() => setArcTargetState(profile.arcTargetDays as number));
    }
  }, [profile?.arcTargetDays]);

  // Hydrate from localStorage immediately + subscribe Firestore state doc
  useEffect(() => {
    if (!uid) {
      queueMicrotask(() => {
        setGoals([]);
        setLogs({});
      });
      return;
    }

    let localUpdatedAt = "";
    try {
      const raw = window.localStorage.getItem(storageKeyFor(uid));
      if (raw) {
        const parsed = JSON.parse(raw) as StoredGoalsPayload;
        localUpdatedAt = parsed.updatedAt ?? "";
        queueMicrotask(() => {
          if (Array.isArray(parsed.goals)) setGoals(parsed.goals);
          if (parsed.logs && typeof parsed.logs === "object") setLogs(parsed.logs);
          if (typeof parsed.arcTargetDays === "number") setArcTargetState(parsed.arcTargetDays);
        });
      }
    } catch {
      // Ignore corrupt local state
    }

    const firestore = getFirebaseDb();
    if (!firestore) return;

    const ref = doc(firestore, "users", uid, "state", "dailyGoals");
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) return;
        const remote = snap.data() as StoredGoalsPayload;
        if (remote.updatedAt && remote.updatedAt >= localUpdatedAt) {
          localUpdatedAt = remote.updatedAt;
          if (Array.isArray(remote.goals)) setGoals(remote.goals);
          if (remote.logs && typeof remote.logs === "object") setLogs(remote.logs);
          if (typeof remote.arcTargetDays === "number") setArcTargetState(remote.arcTargetDays);
          try {
            window.localStorage.setItem(storageKeyFor(uid), JSON.stringify(remote));
          } catch {
            // Ignore quota errors
          }
        }
      },
      () => {
        // Keep localStorage state if offline or rule-restricted
      },
    );

    return () => unsub();
  }, [uid]);

  const persist = useCallback(
    (nextGoals: DailyGoal[], nextLogs: DailyGoalLogs, nextArcDays: number) => {
      if (!uid) return;
      const payload: StoredGoalsPayload = {
        goals: nextGoals,
        logs: pruneOldLogs(nextLogs),
        arcTargetDays: nextArcDays,
        updatedAt: new Date().toISOString(),
      };
      try {
        window.localStorage.setItem(storageKeyFor(uid), JSON.stringify(payload));
      } catch {
        // Ignore storage errors
      }
      const firestore = getFirebaseDb();
      if (firestore) {
        void setDoc(doc(firestore, "users", uid, "state", "dailyGoals"), payload).catch(() => undefined);
      }
    },
    [uid],
  );

  const setArcTargetDays = useCallback(
    (days: number) => {
      const normalized = days <= 0 ? 0 : Math.max(7, Math.round(days));
      setArcTargetState(normalized);
      persist(goals, logs, normalized);
      void updateUserProfile({ arcTargetDays: normalized }).catch(() => undefined);
    },
    [goals, logs, persist, updateUserProfile],
  );

  const addPresetGoal = useCallback(
    (preset: DailyGoalPreset) => {
      setGoals((current) => {
        if (current.some((g) => g.presetKey === preset.presetKey)) return current;
        const next: DailyGoal[] = [
          ...current,
          {
            ...preset,
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
          },
        ];
        persist(next, logs, arcTargetDays);
        return next;
      });
    },
    [arcTargetDays, logs, persist],
  );

  const addStarterPack = useCallback(() => {
    setGoals((current) => {
      const existingKeys = new Set(current.map((g) => g.presetKey).filter(Boolean));
      const starterKeys = ["steps-10k", "water-ideal", "sleep-8h", "protein-ideal"];
      const additions = presets
        .filter((p) => starterKeys.includes(p.presetKey) && !existingKeys.has(p.presetKey))
        .map((p) => ({
          ...p,
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
        }));
      if (!additions.length) return current;
      const next = [...current, ...additions];
      persist(next, logs, arcTargetDays);
      return next;
    });
  }, [arcTargetDays, logs, persist, presets]);

  const addCustomGoal = useCallback(
    (input: {
      title: string;
      category: DailyGoalCategory;
      target: number;
      unit: string;
      step?: number;
      xpReward?: number;
      hint?: string;
    }) => {
      const cleanTitle = input.title.trim();
      if (!cleanTitle) return;
      const target = Math.max(0.1, Number(input.target) || 1);
      const defaultStep =
        input.step && input.step > 0
          ? input.step
          : target >= 1000
            ? 1000
            : target >= 50
              ? 10
              : target >= 5
                ? 1
                : 0.5;

      const iconByCat: Record<DailyGoalCategory, DailyGoalIconKey> = {
        movement: "footprints",
        hydration: "droplets",
        sleep: "moon",
        nutrition: "utensils",
        mindset: "brain",
        recovery: "sun",
        discipline: "zap",
      };

      const created: DailyGoal = {
        id: crypto.randomUUID(),
        title: cleanTitle,
        category: input.category,
        target,
        unit: input.unit.trim() || "times",
        step: defaultStep,
        xpReward: Math.max(10, Math.min(100, Number(input.xpReward) || 30)),
        icon: iconByCat[input.category] ?? "target",
        hint: input.hint?.trim() || "Custom daily quest forged by you.",
        createdAt: new Date().toISOString(),
      };

      setGoals((current) => {
        const next = [...current, created];
        persist(next, logs, arcTargetDays);
        return next;
      });
    },
    [arcTargetDays, logs, persist],
  );

  const updateGoalTarget = useCallback(
    (goalId: string, target: number) => {
      const safe = Math.max(0.1, Number(target) || 1);
      setGoals((current) => {
        const next = current.map((g) => (g.id === goalId ? { ...g, target: safe } : g));
        persist(next, logs, arcTargetDays);
        return next;
      });
    },
    [arcTargetDays, logs, persist],
  );

  const removeGoal = useCallback(
    (goalId: string) => {
      setGoals((current) => {
        const next = current.filter((g) => g.id !== goalId);
        persist(next, logs, arcTargetDays);
        return next;
      });
    },
    [arcTargetDays, logs, persist],
  );

  const setGoalValue = useCallback(
    (goalId: string, value: number, dateKey: string = todayKey) => {
      setLogs((current) => {
        const dayMap = { ...(current[dateKey] ?? {}) };
        dayMap[goalId] = roundProgress(value);
        const next = { ...current, [dateKey]: dayMap };
        persist(goals, next, arcTargetDays);
        return next;
      });
    },
    [arcTargetDays, goals, persist, todayKey],
  );

  const incrementGoal = useCallback(
    (goalId: string, delta?: number, dateKey: string = todayKey) => {
      const goal = goals.find((g) => g.id === goalId);
      if (!goal) return;
      const step = delta ?? goal.step;
      setLogs((current) => {
        const prev = current[dateKey]?.[goalId] ?? 0;
        const nextVal = roundProgress(Math.max(0, prev + step));
        const dayMap = { ...(current[dateKey] ?? {}), [goalId]: nextVal };
        const next = { ...current, [dateKey]: dayMap };
        persist(goals, next, arcTargetDays);
        return next;
      });
    },
    [arcTargetDays, goals, persist, todayKey],
  );

  const toggleGoalComplete = useCallback(
    (goalId: string, dateKey: string = todayKey) => {
      const goal = goals.find((g) => g.id === goalId);
      if (!goal) return;
      setLogs((current) => {
        const prev = current[dateKey]?.[goalId] ?? 0;
        const nextVal = prev >= goal.target ? 0 : goal.target;
        const dayMap = { ...(current[dateKey] ?? {}), [goalId]: nextVal };
        const next = { ...current, [dateKey]: dayMap };
        persist(goals, next, arcTargetDays);
        return next;
      });
    },
    [arcTargetDays, goals, persist, todayKey],
  );

  const stats = useMemo(() => {
    const todayProgress = logs[todayKey] ?? {};
    let completedTodayCount = 0;
    let todayEarnedXp = 0;
    for (const goal of goals) {
      if ((todayProgress[goal.id] ?? 0) >= goal.target) {
        completedTodayCount += 1;
        todayEarnedXp += goal.xpReward;
      }
    }

    let totalGoalsXp = 0;
    let totalCompletedGoalInstances = 0;
    const goalById = new Map(goals.map((g) => [g.id, g]));
    const activeDayKeys = new Set<string>();

    for (const [dayKey, entries] of Object.entries(logs)) {
      let dayHits = 0;
      for (const [goalId, val] of Object.entries(entries)) {
        const goal = goalById.get(goalId);
        if (goal && val >= goal.target) {
          totalCompletedGoalInstances += 1;
          totalGoalsXp += goal.xpReward;
          dayHits += 1;
        }
      }
      if (dayHits > 0) activeDayKeys.add(dayKey);
    }

    // Calculate consecutive daily goal streak
    let goalStreakDays = 0;
    const cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    if (!activeDayKeys.has(localDateKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (activeDayKeys.has(localDateKey(cursor))) {
      goalStreakDays += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    return {
      todayProgress,
      completedTodayCount,
      todayEarnedXp,
      totalGoalsXp,
      totalCompletedGoalInstances,
      goalStreakDays,
    };
  }, [goals, logs, todayKey]);

  const value = useMemo<DailyGoalsContextValue>(
    () => ({
      goals,
      logs,
      todayKey,
      ...stats,
      arcTargetDays,
      presets,
      setArcTargetDays,
      addPresetGoal,
      addStarterPack,
      addCustomGoal,
      updateGoalTarget,
      removeGoal,
      incrementGoal,
      toggleGoalComplete,
      setGoalValue,
    }),
    [
      addCustomGoal,
      addPresetGoal,
      addStarterPack,
      arcTargetDays,
      goals,
      incrementGoal,
      logs,
      presets,
      removeGoal,
      setArcTargetDays,
      setGoalValue,
      stats,
      todayKey,
      toggleGoalComplete,
      updateGoalTarget,
    ],
  );

  return createElement(DailyGoalsContext.Provider, { value }, children);
}

export function useDailyGoals() {
  const ctx = useContext(DailyGoalsContext);
  if (!ctx) throw new Error("useDailyGoals must be used within DailyGoalsProvider");
  return ctx;
}
