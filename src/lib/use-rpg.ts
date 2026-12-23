"use client";

import { useMemo } from "react";
import { useDailyGoals } from "@/src/lib/daily-goals";
import { useUserData } from "@/src/lib/firebase/user-data-context";
import { computeRpgProfile } from "@/src/lib/rpg";

export function useHunterRpg() {
  const {
    profile,
    sessions,
    activeSession,
    workouts,
    programs,
    records,
    measurements,
    bodyPhotos,
    loading,
  } = useUserData();
  const {
    arcTargetDays,
    totalGoalsXp,
    totalCompletedGoalInstances,
    goalStreakDays,
  } = useDailyGoals();

  const rpg = useMemo(
    () =>
      computeRpgProfile({
        sessions,
        activeSession,
        workouts,
        programs,
        records,
        measurements,
        bodyPhotos,
        profile,
        arcTargetDays,
        dailyGoalsXp: totalGoalsXp,
        completedGoalsCount: totalCompletedGoalInstances,
        goalStreakDays,
      }),
    [
      activeSession,
      arcTargetDays,
      bodyPhotos,
      goalStreakDays,
      measurements,
      profile,
      programs,
      records,
      sessions,
      totalCompletedGoalInstances,
      totalGoalsXp,
      workouts,
    ],
  );

  return { rpg, loading };
}
