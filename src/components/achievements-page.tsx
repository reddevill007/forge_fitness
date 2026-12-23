"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  Check,
  Crown,
  Dumbbell,
  Flame,
  Lock,
  Shield,
  Target,
  Trophy,
  Zap,
} from "lucide-react";
import { useAuth } from "@/src/lib/firebase/auth-context";
import { useUserData } from "@/src/lib/firebase/user-data-context";
import { useCoachPage } from "@/src/lib/coach/context";
import { ContextualAiActions } from "@/src/components/coach/contextual-actions";
import { ArcDurationPicker } from "@/src/components/daily-goals";
import {
  HUNTER_RANKS,
  type AchievementCategory,
  type AchievementStatus,
} from "@/src/lib/rpg";
import { useHunterRpg } from "@/src/lib/use-rpg";
import { AchievementShowcaseModal, LevelUpModal } from "@/src/components/rpg-modals";

type FilterKey = "all" | "unlocked" | "locked" | AchievementCategory;

export function AchievementsPage() {
  const { user } = useAuth();
  const { profile } = useUserData();
  const { rpg } = useHunterRpg();

  const [filter, setFilter] = useState<FilterKey>("all");
  const [selectedAch, setSelectedAch] = useState<AchievementStatus | null>(null);
  const [previewLevelUp, setPreviewLevelUp] = useState(false);

  useCoachPage({ currentPage: "achievements" });

  const hunterName =
    profile?.displayName || user?.displayName || user?.email?.split("@")[0] || "Hunter";

  const filteredAchievements = useMemo(() => {
    return rpg.achievements.filter((ach) => {
      if (filter === "all") return true;
      if (filter === "unlocked") return ach.unlocked;
      if (filter === "locked") return !ach.unlocked;
      return ach.category === filter;
    });
  }, [filter, rpg.achievements]);

  const filterTabs: Array<{ id: FilterKey; label: string; count: number }> = [
    { id: "all", label: "All Relics", count: rpg.achievements.length },
    { id: "unlocked", label: "Unlocked", count: rpg.unlockedCount },
    { id: "locked", label: "Locked", count: rpg.achievements.length - rpg.unlockedCount },
    {
      id: "streak",
      label: "Streaks",
      count: rpg.achievements.filter((a) => a.category === "streak").length,
    },
    {
      id: "strength",
      label: "Strength",
      count: rpg.achievements.filter((a) => a.category === "strength").length,
    },
    {
      id: "consistency",
      label: "Discipline",
      count: rpg.achievements.filter((a) => a.category === "consistency").length,
    },
    {
      id: "mastery",
      label: "Mastery",
      count: rpg.achievements.filter((a) => a.category === "mastery").length,
    },
  ];

  const streakProgress = Math.max(rpg.bestStreak, rpg.trainedDaysCount);

  return (
    <div className="rpg-page">
      <header className="rpg-hero-banner reveal">
        <div className="rpg-hero-art">
          <img src="/anime/hero-quest-training.jpg" alt="" />
          <div className="rpg-hero-scrim" />
        </div>

        <div className="rpg-hero-grid">
          <div className="rpg-character-card" style={{ ["--aura" as string]: rpg.rank.auraColor }}>
            <div className="rpg-character-portrait">
              <img src={rpg.rank.avatar} alt={rpg.rank.title} />
              <div className="rpg-character-vignette" />
              <span className="rpg-rank-seal">
                <Crown size={13} /> {rpg.rank.code}-RANK
              </span>
              <span className="rpg-arc-chip">
                <Flame size={13} /> {rpg.arcShortLabel}
              </span>
            </div>
            <div className="rpg-character-meta">
              <span className="eyebrow">{rpg.rank.classLabel}</span>
              <h1>{hunterName}</h1>
              <p className="rpg-character-title">{rpg.rank.title}</p>
              <p className="rpg-character-quote">“{rpg.rank.tagline}”</p>
              <div className="rpg-character-actions">
                <button
                  type="button"
                  className="anime-cta-button"
                  onClick={() => setPreviewLevelUp(true)}
                >
                  <Zap size={16} fill="currentColor" /> Level Up Awakening
                </button>
                <Link className="outline-button" href="/goals">
                  <Target size={16} /> Daily Goals
                </Link>
              </div>
            </div>
          </div>

          <div className="rpg-status-window">
            <div className="rpg-level-header">
              <div className="rpg-level-badge-box">
                <span>LEVEL</span>
                <strong>{rpg.level}</strong>
              </div>
              <div className="rpg-xp-summary">
                <div className="rpg-xp-topline">
                  <div>
                    <span className="eyebrow">Hunter Experience</span>
                    <h2>{rpg.totalXp.toLocaleString()} XP</h2>
                  </div>
                  <span className="rpg-next-xp">
                    {rpg.xpToNextLevel.toLocaleString()} XP to Lv. {rpg.level + 1}
                  </span>
                </div>
                <div className="anime-xp-track is-large">
                  <i style={{ width: `${rpg.xpProgressPct}%` }} />
                </div>
                <div className="rpg-xp-sources">
                  <span>Workouts +{rpg.xpBreakdown.questsXp.toLocaleString()}</span>
                  <span>Sets +{rpg.xpBreakdown.setsXp.toLocaleString()}</span>
                  <span>Volume +{rpg.xpBreakdown.volumeXp.toLocaleString()}</span>
                  <span>Habits +{rpg.xpBreakdown.goalsXp.toLocaleString()}</span>
                  <span>PRs +{rpg.xpBreakdown.recordsXp.toLocaleString()}</span>
                  <span>Relics +{rpg.xpBreakdown.achievementsXp.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="rpg-ratings-strip" aria-label="Hunter Rating Progression">
              <div className="rpg-rating-cell">
                <span>Day 1 Rating</span>
                <strong>{rpg.ratings.day1}</strong>
                <small>Starting baseline</small>
              </div>
              <div className="rpg-rating-cell is-current">
                <span>Current Rating</span>
                <strong>{rpg.ratings.current}</strong>
                <small>{rpg.rank.code}-Rank Hunter</small>
              </div>
              <div className="rpg-rating-cell is-potential">
                <span>{rpg.ratings.potentialLabel}</span>
                <strong>{rpg.ratings.potential}</strong>
                <small>Projected S-Rank</small>
              </div>
            </div>

            <div className="rpg-attributes-list">
              {rpg.attributes.map((attr) => (
                <div key={attr.key} className="rpg-attr-row">
                  <div className="rpg-attr-head">
                    <span className="rpg-attr-code" style={{ color: attr.color }}>
                      {attr.key}
                    </span>
                    <strong>{attr.label}</strong>
                    <small>{attr.detail}</small>
                    <b style={{ color: attr.color }}>{attr.value}</b>
                  </div>
                  <div className="rpg-attr-bar">
                    <i
                      style={{
                        width: `${attr.value}%`,
                        background: `linear-gradient(90deg, color-mix(in srgb, ${attr.color} 55%, #090c14), ${attr.color})`,
                        boxShadow: `0 0 14px color-mix(in srgb, ${attr.color} 55%, transparent)`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </header>

      <section className="paper-panel rpg-arc-panel reveal delay-1">
        <div className="rpg-arc-header">
          <div>
            <span className="eyebrow">Custom Transformation Horizon · {rpg.arcLabel}</span>
            <h2>Streak & Awakening Milestones</h2>
            <p>
              Pick any transformation length—21, 30, 66, 75, 90, 180, 365 days, or an endless hunter career.
            </p>
          </div>
          <div className="rpg-streak-counter">
            <Flame size={24} />
            <div>
              <strong>{rpg.streak}</strong>
              <span>Active Streak · Best {rpg.bestStreak}d</span>
            </div>
          </div>
        </div>

        <ArcDurationPicker compact />

        <div className="rpg-milestone-rail" style={{ marginTop: 18 }}>
          {rpg.milestoneDays.map((days) => {
            const reached = streakProgress >= days;
            const pct = Math.min(100, Math.round((streakProgress / days) * 100));
            return (
              <article
                key={days}
                className={`rpg-milestone-node ${reached ? "is-reached" : ""}`}
              >
                <div className="rpg-milestone-orb">
                  {reached ? <Check size={18} /> : <Flame size={17} />}
                </div>
                <strong>Day {days}</strong>
                <span>{reached ? "Unlocked" : `${pct}% (${streakProgress}/${days}d)`}</span>
              </article>
            );
          })}
        </div>
      </section>

      <section className="paper-panel rpg-evolution-panel reveal delay-1">
        <div className="section-heading">
          <div>
            <span className="eyebrow">Character Mode · Ascension Path</span>
            <h2>Hunter Class Evolution</h2>
          </div>
          {rpg.nextRank ? (
            <span className="rpg-next-rank-pill">
              Next Class: <strong>{rpg.nextRank.code}-Rank {rpg.nextRank.title}</strong> at Lv. {rpg.nextRank.minLevel}
            </span>
          ) : (
            <span className="rpg-next-rank-pill is-max">Max Rank Sovereign Reached</span>
          )}
        </div>

        <div className="rpg-ranks-scroller">
          {HUNTER_RANKS.map((tier) => {
            const unlocked = rpg.level >= tier.minLevel;
            const current = rpg.rank.code === tier.code;
            return (
              <article
                key={tier.code}
                className={`rpg-rank-stage ${unlocked ? "is-unlocked" : "is-locked"} ${current ? "is-current" : ""}`}
                style={{ ["--aura" as string]: tier.auraColor }}
              >
                <div className="rpg-rank-stage-img">
                  <img src={tier.avatar} alt={tier.title} />
                  {!unlocked && (
                    <div className="rpg-rank-lock">
                      <Lock size={18} />
                    </div>
                  )}
                  <span className="rpg-rank-tag">{tier.code}-RANK</span>
                </div>
                <div className="rpg-rank-stage-body">
                  <small>Lv. {tier.minLevel}+</small>
                  <strong>{tier.title}</strong>
                  <span>{tier.classLabel}</span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="rpg-achievements-section reveal delay-2">
        <div className="rpg-achievements-head">
          <div>
            <span className="eyebrow">Proof You Changed · {rpg.unlockedCount} of {rpg.achievements.length} Unlocked</span>
            <h2>Hall of Achievements</h2>
          </div>
          <ContextualAiActions
            actions={[
              {
                label: "Which achievement is closest?",
                prompt: "Based on my logged sessions, streaks, and PRs, which workout milestone or PR should I target today?",
              },
              {
                label: "Plan my next level up",
                prompt: "Build me a high-focus workout session today so I can push my volume and consistency.",
              },
            ]}
          />
        </div>

        <div className="filter-pills rpg-filter-pills" role="tablist" aria-label="Achievement categories">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={filter === tab.id}
              className={filter === tab.id ? "active" : ""}
              onClick={() => setFilter(tab.id)}
            >
              {tab.label} <em>{tab.count}</em>
            </button>
          ))}
        </div>

        <div className="rpg-ach-grid">
          {filteredAchievements.map((ach) => {
            const pct = Math.min(100, Math.round((ach.progress / Math.max(1, ach.target)) * 100));
            return (
              <article
                key={ach.id}
                className={`rpg-ach-card rarity-${ach.rarity} ${ach.unlocked ? "is-unlocked" : "is-locked"}`}
                onClick={() => setSelectedAch(ach)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedAch(ach);
                  }
                }}
              >
                <div className="rpg-ach-art">
                  <img src={ach.artwork} alt={ach.title} />
                  <div className="rpg-ach-art-overlay" />
                  <div className="rpg-ach-badges">
                    <span className={`ach-rarity-pill rarity-${ach.rarity}`}>
                      <Shield size={11} /> {ach.rarity.toUpperCase()}
                    </span>
                    <span className="ach-xp-pill">+{ach.xpReward} XP</span>
                  </div>
                  <div className="rpg-ach-state-icon">
                    {ach.unlocked ? <Trophy size={18} /> : <Lock size={16} />}
                  </div>
                </div>

                <div className="rpg-ach-body">
                  <div className="rpg-ach-title-row">
                    <h3>{ach.title}</h3>
                    {ach.unlocked && <span className="rpg-ach-cleared">Cleared</span>}
                  </div>
                  <p>{ach.subtitle}</p>

                  <div className="rpg-ach-progress">
                    <div className="rpg-ach-progress-labels">
                      <span>
                        {ach.progress.toLocaleString()} / {ach.target.toLocaleString()} {ach.unit}
                      </span>
                      <b>{pct}%</b>
                    </div>
                    <div className="anime-xp-track">
                      <i style={{ width: `${pct}%` }} />
                    </div>
                  </div>

                  <span className="rpg-ach-inspect">
                    {ach.unlocked ? "View Awakening Lore" : "Inspect Quest Requirement"}{" "}
                    <ArrowRight size={14} />
                  </span>
                </div>
              </article>
            );
          })}
        </div>

        {filteredAchievements.length === 0 && (
          <div className="empty-state">
            <Award size={38} />
            <h3>No achievements in this filter yet</h3>
            <p>Switch filters or complete your next daily quest to unlock relics.</p>
            <Link className="primary-button" href="/">
              <Dumbbell size={16} /> Back to Quests
            </Link>
          </div>
        )}
      </section>

      {selectedAch && (
        <AchievementShowcaseModal
          achievement={selectedAch}
          onClose={() => setSelectedAch(null)}
        />
      )}

      {previewLevelUp && (
        <LevelUpModal
          previousLevel={Math.max(1, rpg.level - 1)}
          level={rpg.level}
          totalXp={rpg.totalXp}
          attributes={rpg.attributes}
          onClose={() => setPreviewLevelUp(false)}
        />
      )}
    </div>
  );
}
