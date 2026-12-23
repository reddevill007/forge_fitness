import {
  currentStreak,
  loggedSessions,
  mergeRecords,
  recordsFromTraining,
  sessionDate,
  sessionDurationSeconds,
  sessionSetCount,
  sessionVolume,
  setsByMuscle,
  weeklyStats,
  workingSet,
} from "@/src/lib/firebase/stats";
import type {
  ActiveSessionProgress,
  StoredProgram,
  StoredSession,
  StoredWorkout,
  UserProfile,
} from "@/src/lib/firebase/types";
import type { BodyMeasurement, BodyPhoto, PersonalRecord } from "@/src/types/fitness";

export type HunterRankCode = "E" | "D" | "C" | "B" | "A" | "S" | "SS";

export type HunterRankTier = {
  code: HunterRankCode;
  minLevel: number;
  title: string;
  classLabel: string;
  avatar: string;
  auraColor: string;
  tagline: string;
};

export const HUNTER_RANKS: HunterRankTier[] = [
  {
    code: "E",
    minLevel: 1,
    title: "The Initiate",
    classLabel: "Novice Challenger",
    avatar: "/anime/character-novice-avatar.jpg",
    auraColor: "#38bdf8",
    tagline: "Every sovereign begins unawakened at dawn.",
  },
  {
    code: "D",
    minLevel: 3,
    title: "Iron Vanguard",
    classLabel: "Awakened Striker",
    avatar: "/anime/character-novice-avatar.jpg",
    auraColor: "#60a5fa",
    tagline: "Calluses form where hesitation used to live.",
  },
  {
    code: "C",
    minLevel: 6,
    title: "Ember Hunter",
    classLabel: "Gate Breaker",
    avatar: "/anime/character-hunter-avatar.jpg",
    auraColor: "#ff7a1a",
    tagline: "Discipline burns hotter than motivation ever could.",
  },
  {
    code: "B",
    minLevel: 10,
    title: "Shadow Raider",
    classLabel: "Phantom Vanguard",
    avatar: "/anime/character-hunter-avatar.jpg",
    auraColor: "#fb923c",
    tagline: "You train in silence while the world sleeps.",
  },
  {
    code: "A",
    minLevel: 16,
    title: "Crimson Berserker",
    classLabel: "Warlord Ascendant",
    avatar: "/anime/ach-flame-streak.jpg",
    auraColor: "#f97316",
    tagline: "Heavy iron bends before relentless intent.",
  },
  {
    code: "S",
    minLevel: 24,
    title: "Sovereign Titan",
    classLabel: "National Level Hunter",
    avatar: "/anime/ach-iron-titan.jpg",
    auraColor: "#fbbf24",
    tagline: "Few ever witness the summit you now stand upon.",
  },
  {
    code: "SS",
    minLevel: 33,
    title: "Shadow Monarch",
    classLabel: "Eternal Sovereign",
    avatar: "/anime/ach-shadow-monarch.jpg",
    auraColor: "#fde047",
    tagline: "Command the shadow. You have rewritten who you are.",
  },
];

export function milestonesForArc(arcTargetDays: number): number[] {
  if (arcTargetDays === 21) return [3, 7, 10, 14, 18, 21];
  if (arcTargetDays === 30) return [3, 7, 14, 21, 25, 30];
  if (arcTargetDays === 66) return [7, 14, 21, 33, 48, 66];
  if (arcTargetDays === 75) return [7, 15, 30, 45, 60, 75];
  if (arcTargetDays === 90) return [7, 14, 30, 45, 66, 90];
  if (arcTargetDays === 180) return [14, 30, 60, 90, 135, 180];
  if (arcTargetDays === 365) return [14, 30, 66, 120, 240, 365];
  return [7, 14, 30, 66, 120, 365];
}

export type RpgStatKey = "STR" | "DIS" | "END" | "FOC" | "VIT";

export type RpgAttribute = {
  key: RpgStatKey;
  label: string;
  value: number;
  detail: string;
  color: string;
};

export type AchievementCategory = "streak" | "strength" | "consistency" | "mastery";
export type AchievementRarity = "initiate" | "rare" | "epic" | "mythic";

export type AchievementStatus = {
  id: string;
  title: string;
  subtitle: string;
  lore: string;
  category: AchievementCategory;
  rarity: AchievementRarity;
  xpReward: number;
  artwork: string;
  progress: number;
  target: number;
  unit: string;
  unlocked: boolean;
  unlockedAt?: string;
};

export type RpgProfileSummary = {
  level: number;
  totalXp: number;
  currentLevelXp: number;
  nextLevelXp: number;
  xpProgressPct: number;
  xpToNextLevel: number;
  rank: HunterRankTier;
  nextRank: HunterRankTier | null;
  streak: number;
  bestStreak: number;
  trainedDaysCount: number;
  arcDay: number;
  arcTotalDays: number;
  arcCycle: number;
  arcPct: number;
  arcLabel: string;
  arcShortLabel: string;
  milestoneDays: number[];
  attributes: RpgAttribute[];
  ratings: {
    day1: number;
    current: number;
    potential: number;
    potentialLabel: string;
  };
  achievements: AchievementStatus[];
  unlockedCount: number;
  xpBreakdown: {
    questsXp: number;
    setsXp: number;
    volumeXp: number;
    recordsXp: number;
    goalsXp: number;
    achievementsXp: number;
  };
};

export function xpRequiredForLevelSpan(level: number) {
  const safe = Math.max(1, level);
  return Math.round(240 + (safe - 1) * 135 + Math.pow(safe - 1, 1.35) * 28);
}

export function levelFromTotalXp(totalXp: number) {
  let level = 1;
  let remaining = Math.max(0, Math.floor(totalXp));
  let span = xpRequiredForLevelSpan(level);
  while (remaining >= span && level < 999) {
    remaining -= span;
    level += 1;
    span = xpRequiredForLevelSpan(level);
  }
  return {
    level,
    currentLevelXp: remaining,
    nextLevelXp: span,
    xpProgressPct: Math.min(100, Math.round((remaining / Math.max(1, span)) * 100)),
    xpToNextLevel: Math.max(0, span - remaining),
  };
}

export function rankForLevel(level: number): { rank: HunterRankTier; nextRank: HunterRankTier | null } {
  let active = HUNTER_RANKS[0];
  let nextRank: HunterRankTier | null = null;
  for (let i = 0; i < HUNTER_RANKS.length; i += 1) {
    if (level >= HUNTER_RANKS[i].minLevel) {
      active = HUNTER_RANKS[i];
      nextRank = HUNTER_RANKS[i + 1] ?? null;
    }
  }
  return { rank: active, nextRank };
}

function dayEpoch(dateIso: string) {
  const d = new Date(dateIso);
  if (Number.isNaN(d.getTime())) return null;
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function longestStreak(sessions: StoredSession[]) {
  const epochs = [
    ...new Set(
      sessions
        .map((s) => dayEpoch(sessionDate(s)))
        .filter((v): v is number => v !== null),
    ),
  ].sort((a, b) => a - b);

  if (epochs.length === 0) return 0;
  let best = 1;
  let run = 1;
  const ONE_DAY = 86_400_000;
  for (let i = 1; i < epochs.length; i += 1) {
    const diffDays = Math.round((epochs[i] - epochs[i - 1]) / ONE_DAY);
    if (diffDays === 1) {
      run += 1;
      if (run > best) best = run;
    } else if (diffDays > 1) {
      run = 1;
    }
  }
  return best;
}

export function calculateSessionXp(input: {
  setCount: number;
  volume: number;
  durationSeconds: number;
}) {
  const questClearXp = input.setCount > 0 ? 160 : 0;
  const setsXp = input.setCount * 20;
  const volumeXp = Math.round(input.volume / 90);
  const focusBonusXp = Math.min(80, Math.round(input.durationSeconds / 60) * 2);
  const total = questClearXp + setsXp + volumeXp + focusBonusXp;
  return {
    questClearXp,
    setsXp,
    volumeXp,
    focusBonusXp,
    total,
  };
}

function clampStat(value: number) {
  return Math.max(12, Math.min(99, Math.round(value)));
}

export function computeRpgProfile(input: {
  sessions: StoredSession[];
  activeSession?: ActiveSessionProgress | null;
  workouts: StoredWorkout[];
  programs: StoredProgram[];
  records: PersonalRecord[];
  measurements?: BodyMeasurement[];
  bodyPhotos?: BodyPhoto[];
  profile?: UserProfile | null;
  arcTargetDays?: number;
  dailyGoalsXp?: number;
  completedGoalsCount?: number;
  goalStreakDays?: number;
}): RpgProfileSummary {
  const training = loggedSessions(input.sessions, input.activeSession ?? null);
  const chronological = [...training].sort((a, b) => sessionDate(a).localeCompare(sessionDate(b)));
  const allRecords = mergeRecords(input.records, recordsFromTraining(training, input.workouts));
  const workoutStreak = currentStreak(training);
  const streak = Math.max(workoutStreak, input.goalStreakDays ?? 0);
  const bestStreak = Math.max(streak, longestStreak(training));

  const uniqueDayMap = new Map<number, string>();
  for (const session of chronological) {
    const epoch = dayEpoch(sessionDate(session));
    if (epoch !== null && !uniqueDayMap.has(epoch)) {
      uniqueDayMap.set(epoch, sessionDate(session));
    }
  }
  const uniqueDaysSorted = [...uniqueDayMap.entries()].sort((a, b) => a[0] - b[0]);
  const trainedDaysCount = uniqueDaysSorted.length;

  let totalSets = 0;
  let totalVolume = 0;
  let totalBodyweightReps = 0;
  let totalSeconds = 0;
  let completedSessions = 0;

  for (const session of training) {
    const setsInSession = sessionSetCount(session);
    if (setsInSession > 0 || session.completedAt) completedSessions += 1;
    totalSets += setsInSession;
    totalVolume += sessionVolume(session);
    totalSeconds += sessionDurationSeconds(session);
    for (const ex of session.exerciseSessions) {
      for (const set of ex.sets) {
        if (!workingSet(set)) continue;
        if (set.weight <= 0 && set.reps > 0) {
          totalBodyweightReps += set.reps;
        }
      }
    }
  }

  const configuredArc =
    typeof input.arcTargetDays === "number"
      ? input.arcTargetDays
      : typeof input.profile?.arcTargetDays === "number"
        ? input.profile.arcTargetDays
        : 90;

  const arcTotalDays = configuredArc <= 0 ? 0 : configuredArc;
  let arcDay = 1;
  let arcCycle = 1;
  const originIso = uniqueDaysSorted[0]?.[1] ?? input.profile?.createdAt;
  if (originIso) {
    const startEpoch = dayEpoch(originIso);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (startEpoch !== null) {
      const elapsedDays = Math.max(0, Math.floor((today.getTime() - startEpoch) / 86_400_000));
      if (arcTotalDays > 0) {
        arcCycle = Math.floor(elapsedDays / arcTotalDays) + 1;
        arcDay = (elapsedDays % arcTotalDays) + 1;
      } else {
        arcCycle = 1;
        arcDay = elapsedDays + 1;
      }
    }
  }
  const arcPct = arcTotalDays > 0
    ? Math.min(100, Math.round((arcDay / arcTotalDays) * 100))
    : Math.min(100, Math.round(((arcDay % 100) / 100) * 100));

  const arcLabel = arcTotalDays > 0
    ? `Day ${arcDay} / ${arcTotalDays}`
    : `Day ${arcDay} · Endless Career`;
  const arcShortLabel = arcTotalDays > 0 ? `Day ${arcDay}/${arcTotalDays}` : `Day ${arcDay}`;
  const milestoneDays = milestonesForArc(arcTotalDays);

  const week = weeklyStats(training);
  const musclesTrained = setsByMuscle(training, input.workouts).length;
  const bodyLogs = (input.measurements?.length ?? 0) + (input.bodyPhotos?.length ?? 0);
  const activeProgramCount = input.programs.filter((p) => p.active).length;
  const completedGoalsCount = input.completedGoalsCount ?? 0;
  const goalsXp = input.dailyGoalsXp ?? 0;

  const strStat = clampStat(14 + allRecords.length * 5.5 + Math.log10(Math.max(1, totalVolume + 1)) * 11);
  const disStat = clampStat(14 + bestStreak * 2.4 + completedSessions * 1.8 + week.sessions * 4 + completedGoalsCount * 0.8);
  const endStat = clampStat(14 + totalSets * 0.42 + (totalSeconds / 3600) * 6 + totalBodyweightReps * 0.08);
  const focStat = clampStat(
    16 +
      (input.workouts.length > 0 ? 12 : 0) +
      (activeProgramCount > 0 ? 16 : 0) +
      Math.min(45, completedSessions * 2.4 + completedGoalsCount * 0.6),
  );
  const vitStat = clampStat(15 + musclesTrained * 8.5 + Math.min(28, bodyLogs * 5) + Math.min(24, trainedDaysCount * 1.1 + completedGoalsCount * 0.7));

  const attributes: RpgAttribute[] = [
    {
      key: "STR",
      label: "Strength",
      value: strStat,
      detail: `${allRecords.length} PRs · ${Math.round(totalVolume).toLocaleString()} kg moved`,
      color: "#ff7a1a",
    },
    {
      key: "DIS",
      label: "Discipline",
      value: disStat,
      detail: `${bestStreak}d peak streak · ${completedSessions} workouts · ${completedGoalsCount} habits`,
      color: "#fbbf24",
    },
    {
      key: "END",
      label: "Endurance",
      value: endStat,
      detail: `${totalSets} working sets · ${Math.round(totalSeconds / 60)} min under fire`,
      color: "#38bdf8",
    },
    {
      key: "FOC",
      label: "Focus",
      value: focStat,
      detail: activeProgramCount > 0 ? "Active weekly battle plan" : `${input.workouts.length} custom quests forged`,
      color: "#a78bfa",
    },
    {
      key: "VIT",
      label: "Vitality",
      value: vitStat,
      detail: `${musclesTrained} muscle groups · ${completedGoalsCount} daily wellness goals`,
      color: "#34d399",
    },
  ];

  const firstSessionDate = chronological[0] ? sessionDate(chronological[0]) : undefined;
  const latestSessionDate = training[0] ? sessionDate(training[0]) : undefined;
  const firstRecordDate = allRecords.at(-1)?.achievedAt;
  const fifthRecordDate = allRecords.length >= 5 ? allRecords[allRecords.length - 5]?.achievedAt : undefined;
  const pinnacleTarget = arcTotalDays > 0 ? arcTotalDays : 90;

  const achievements: AchievementStatus[] = [
    {
      id: "the-initiate",
      title: "The Initiate",
      subtitle: "Complete your first workout or daily habit quest",
      lore: "You stepped into the arena as dawn broke over the skyline. Most only dream of resetting their life—you drew your blade on Day 1.",
      category: "consistency",
      rarity: "initiate",
      xpReward: 150,
      artwork: "/anime/ach-initiate.jpg",
      progress: Math.min(1, completedSessions + completedGoalsCount),
      target: 1,
      unit: "quest",
      unlocked: completedSessions + completedGoalsCount >= 1,
      unlockedAt: completedSessions + completedGoalsCount >= 1 ? (firstSessionDate ?? new Date().toISOString()) : undefined,
    },
    {
      id: "daily-ritualist",
      title: "Daily Ritualist",
      subtitle: "Complete 10 daily lifestyle & recovery goals",
      lore: "Steps walked, water logged, deep sleep guarded. True power is forged in the quiet hours outside the gym.",
      category: "consistency",
      rarity: "initiate",
      xpReward: 220,
      artwork: "/anime/ach-architect-mastery.jpg",
      progress: Math.min(10, completedGoalsCount),
      target: 10,
      unit: "goals",
      unlocked: completedGoalsCount >= 10,
    },
    {
      id: "relentless-spark",
      title: "Spark of Will",
      subtitle: "Reach a 3-day active streak",
      lore: "Three consecutive days of discipline ignite the first ember in your core. Hesitation begins to burn away.",
      category: "streak",
      rarity: "initiate",
      xpReward: 200,
      artwork: "/anime/ach-flame-streak.jpg",
      progress: Math.min(3, bestStreak),
      target: 3,
      unit: "days",
      unlocked: bestStreak >= 3,
      unlockedAt: bestStreak >= 3 ? latestSessionDate : undefined,
    },
    {
      id: "streak-7",
      title: "7-Day Awakening",
      subtitle: "Sustain a full 7-day consistency streak",
      lore: "One full week without surrender. Your aura stabilizes—what once felt forced now answers your command.",
      category: "streak",
      rarity: "rare",
      xpReward: 350,
      artwork: "/anime/ach-flame-streak.jpg",
      progress: Math.min(7, bestStreak),
      target: 7,
      unit: "days",
      unlocked: bestStreak >= 7,
      unlockedAt: bestStreak >= 7 ? latestSessionDate : undefined,
    },
    {
      id: "limit-breaker",
      title: "Limit Breaker",
      subtitle: "Claim your first Personal Record",
      lore: "A barrier shattered in real time. The System recorded your surge in raw output—your ceiling just became your floor.",
      category: "strength",
      rarity: "initiate",
      xpReward: 200,
      artwork: "/anime/ach-iron-titan.jpg",
      progress: Math.min(1, allRecords.length),
      target: 1,
      unit: "PR",
      unlocked: allRecords.length >= 1,
      unlockedAt: allRecords.length >= 1 ? firstRecordDate : undefined,
    },
    {
      id: "architect-of-fate",
      title: "Architect of Fate",
      subtitle: "Activate a weekly training program or build 3 workouts",
      lore: "True hunters never enter a gate blind. You mapped your battle rhythm across the week with tactical precision.",
      category: "mastery",
      rarity: "rare",
      xpReward: 280,
      artwork: "/anime/ach-architect-mastery.jpg",
      progress: activeProgramCount > 0 ? 3 : Math.min(3, input.workouts.length),
      target: 3,
      unit: "blueprints",
      unlocked: activeProgramCount > 0 || input.workouts.length >= 3,
      unlockedAt:
        activeProgramCount > 0
          ? input.programs.find((p) => p.active)?.updatedAt
          : input.workouts.length >= 3
            ? input.workouts[0]?.createdAt
            : undefined,
    },
    {
      id: "iron-titan-10k",
      title: "Iron Titan",
      subtitle: "Move 10,000 kg of cumulative volume",
      lore: "Ten metric tons of gravity defied. The stone floor cracks beneath your stance as golden lightning courses through the bar.",
      category: "strength",
      rarity: "rare",
      xpReward: 400,
      artwork: "/anime/ach-iron-titan.jpg",
      progress: Math.min(10_000, Math.round(totalVolume)),
      target: 10_000,
      unit: "kg",
      unlocked: totalVolume >= 10_000,
      unlockedAt: totalVolume >= 10_000 ? latestSessionDate : undefined,
    },
    {
      id: "centurion-sets",
      title: "Centurion of Steel",
      subtitle: "Log 100 completed working sets",
      lore: "One hundred working sets forged in sweat and silence. Ordinary challengers turn back long before the hundredth rep.",
      category: "consistency",
      rarity: "rare",
      xpReward: 420,
      artwork: "/anime/ach-initiate.jpg",
      progress: Math.min(100, totalSets),
      target: 100,
      unit: "sets",
      unlocked: totalSets >= 100,
      unlockedAt: totalSets >= 100 ? latestSessionDate : undefined,
    },
    {
      id: "arsenal-sovereign",
      title: "Arsenal Sovereign",
      subtitle: "Hold 5 Personal Records across movements",
      lore: "Every weapon in your arsenal has been sharpened to lethal mastery. Five distinct lifts bow to your name.",
      category: "strength",
      rarity: "epic",
      xpReward: 550,
      artwork: "/anime/ach-architect-mastery.jpg",
      progress: Math.min(5, allRecords.length),
      target: 5,
      unit: "PRs",
      unlocked: allRecords.length >= 5,
      unlockedAt: fifthRecordDate,
    },
    {
      id: "streak-30",
      title: "30-Day Phoenix Aura",
      subtitle: "Reach 30 active training or streak days",
      lore: "One full month of relentless fire. Like a phoenix rising through midnight ash, discipline is now etched into your bones.",
      category: "streak",
      rarity: "epic",
      xpReward: 750,
      artwork: "/anime/ach-flame-streak.jpg",
      progress: Math.min(30, Math.max(bestStreak, trainedDaysCount)),
      target: 30,
      unit: "days",
      unlocked: Math.max(bestStreak, trainedDaysCount) >= 30,
      unlockedAt: Math.max(bestStreak, trainedDaysCount) >= 30 ? latestSessionDate : undefined,
    },
    {
      id: "colossus-50k",
      title: "S-Rank Colossus",
      subtitle: "Move 50,000 kg of all-time training volume",
      lore: "Fifty thousand kilograms lifted into legend. Even high-rank gates tremble when your presence enters the chamber.",
      category: "strength",
      rarity: "mythic",
      xpReward: 1000,
      artwork: "/anime/ach-iron-titan.jpg",
      progress: Math.min(50_000, Math.round(totalVolume)),
      target: 50_000,
      unit: "kg",
      unlocked: totalVolume >= 50_000,
      unlockedAt: totalVolume >= 50_000 ? latestSessionDate : undefined,
    },
    {
      id: "shadow-monarch-arc",
      title: "Ascendant Shadow Monarch",
      subtitle: `Conquer your ${pinnacleTarget}-day transformation arc`,
      lore: "Your chosen transformation arc stands conquered. The old self is gone—reborn in obsidian armor and celestial fire. You are the Monarch of your fate.",
      category: "streak",
      rarity: "mythic",
      xpReward: 1600,
      artwork: "/anime/ach-shadow-monarch.jpg",
      progress: Math.min(pinnacleTarget, Math.max(bestStreak, trainedDaysCount)),
      target: pinnacleTarget,
      unit: "days",
      unlocked: Math.max(bestStreak, trainedDaysCount) >= pinnacleTarget,
      unlockedAt: Math.max(bestStreak, trainedDaysCount) >= pinnacleTarget ? latestSessionDate : undefined,
    },
  ];

  const questsXp = completedSessions * 160;
  const setsXp = totalSets * 20 + Math.round(totalBodyweightReps * 1.2);
  const volumeXp = Math.round(totalVolume / 90);
  const recordsXp = allRecords.length * 125;
  const achievementsXp = achievements
    .filter((item) => item.unlocked)
    .reduce((sum, item) => sum + item.xpReward, 0);

  const totalXp = questsXp + setsXp + volumeXp + recordsXp + goalsXp + achievementsXp;
  const levelInfo = levelFromTotalXp(totalXp);
  const { rank, nextRank } = rankForLevel(levelInfo.level);

  const currentRating = Math.round(
    attributes.reduce((sum, item) => sum + item.value, 0) / attributes.length,
  );
  const day1Rating = 14;
  const potential = Math.min(99, Math.max(currentRating + 26, 94));
  const potentialLabel = arcTotalDays > 0 ? `Day ${arcTotalDays} Potential` : "Peak S-Rank Potential";

  return {
    ...levelInfo,
    totalXp,
    rank,
    nextRank,
    streak,
    bestStreak,
    trainedDaysCount,
    arcDay,
    arcTotalDays,
    arcCycle,
    arcPct,
    arcLabel,
    arcShortLabel,
    milestoneDays,
    attributes,
    ratings: {
      day1: day1Rating,
      current: currentRating,
      potential,
      potentialLabel,
    },
    achievements,
    unlockedCount: achievements.filter((a) => a.unlocked).length,
    xpBreakdown: {
      questsXp,
      setsXp,
      volumeXp,
      recordsXp,
      goalsXp,
      achievementsXp,
    },
  };
}
