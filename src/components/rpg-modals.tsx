"use client";

import { useEffect, useState } from "react";
import { Award, Flame, Shield, Sparkles, Trophy, X, Zap } from "lucide-react";
import { useAuth } from "@/src/lib/firebase/auth-context";
import {
  rankForLevel,
  type AchievementStatus,
  type RpgAttribute,
} from "@/src/lib/rpg";
import { useHunterRpg } from "@/src/lib/use-rpg";

const RARITY_LABELS: Record<AchievementStatus["rarity"], string> = {
  initiate: "Initiate Crest",
  rare: "Rare Sigil",
  epic: "Epic Relic",
  mythic: "Mythic S-Rank",
};

export function LevelUpModal({
  previousLevel,
  level,
  totalXp,
  attributes,
  onClose,
}: {
  previousLevel: number;
  level: number;
  totalXp: number;
  attributes: RpgAttribute[];
  onClose: () => void;
}) {
  const { rank } = rankForLevel(level);
  const prevRank = rankForLevel(previousLevel).rank;
  const rankChanged = prevRank.code !== rank.code;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="anime-modal-backdrop" role="dialog" aria-modal="true" aria-label="Level Up Notification" onClick={onClose}>
      <div className="levelup-modal" onClick={(e) => e.stopPropagation()}>
        <div className="levelup-art-bg">
          <img src="/anime/level-up-awakening.jpg" alt="" />
          <div className="levelup-art-scrim" />
        </div>

        <button type="button" className="anime-modal-close" aria-label="Close level up modal" onClick={onClose}>
          <X size={18} />
        </button>

        <div className="levelup-modal-body">
          <span className="system-alert-pill">
            <Zap size={13} fill="currentColor" /> System Awakening · Rank Update
          </span>

          <div className="levelup-crest-row">
            <div className="levelup-avatar-ring" style={{ ["--aura" as string]: rank.auraColor }}>
              <img src={rank.avatar} alt={rank.title} />
              <span className="levelup-rank-chip">{rank.code}-RANK</span>
            </div>
          </div>

          <p className="levelup-kicker">LEVEL UP ACHIEVED</p>
          <div className="levelup-numbers">
            <span className="levelup-old">LV. {previousLevel}</span>
            <span className="levelup-arrow">→</span>
            <strong className="levelup-new">LV. {level}</strong>
          </div>

          <h2 className="levelup-title">{rank.title}</h2>
          <p className="levelup-subtitle">
            {rankChanged
              ? `Class Promotion Unlocked: ${prevRank.code}-Rank → ${rank.code}-Rank (${rank.classLabel})`
              : `${rank.classLabel} · ${totalXp.toLocaleString()} Total XP`}
          </p>

          <div className="levelup-stats-grid">
            {attributes.map((attr) => (
              <div key={attr.key} className="levelup-stat-pill">
                <span>{attr.key}</span>
                <strong style={{ color: attr.color }}>{attr.value}</strong>
                <em>+1</em>
              </div>
            ))}
          </div>

          <button type="button" className="anime-cta-button levelup-confirm" onClick={onClose}>
            <Sparkles size={17} /> Claim Awakening
          </button>
        </div>
      </div>
    </div>
  );
}

export function AchievementShowcaseModal({
  achievement,
  onClose,
}: {
  achievement: AchievementStatus;
  onClose: () => void;
}) {
  const pct = Math.min(100, Math.round((achievement.progress / Math.max(1, achievement.target)) * 100));

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const formattedDate = achievement.unlockedAt
    ? new Intl.DateTimeFormat("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(new Date(achievement.unlockedAt))
    : null;

  return (
    <div
      className="anime-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={achievement.title}
      onClick={onClose}
    >
      <div
        className={`ach-showcase-modal rarity-${achievement.rarity} ${achievement.unlocked ? "is-unlocked" : "is-locked"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className="anime-modal-close" aria-label="Close achievement" onClick={onClose}>
          <X size={18} />
        </button>

        <div className="ach-showcase-visual">
          <img src={achievement.artwork} alt={achievement.title} />
          <div className="ach-showcase-glow" />
          <div className="ach-showcase-top-tags">
            <span className={`ach-rarity-pill rarity-${achievement.rarity}`}>
              <Shield size={12} /> {RARITY_LABELS[achievement.rarity]}
            </span>
            <span className="ach-xp-pill">+{achievement.xpReward} XP</span>
          </div>
        </div>

        <div className="ach-showcase-content">
          <div className="ach-wreath-badge">
            {achievement.unlocked ? <Trophy size={16} /> : <Award size={16} />}
            <span>{achievement.unlocked ? "Achievement Unlocked" : "Locked Milestone"}</span>
          </div>

          <h2>{achievement.title}</h2>
          <p className="ach-showcase-lore">“{achievement.lore}”</p>

          <div className="ach-showcase-progress-box">
            <div className="ach-showcase-progress-meta">
              <span>{achievement.subtitle}</span>
              <strong>
                {achievement.progress.toLocaleString()} / {achievement.target.toLocaleString()} {achievement.unit}
              </strong>
            </div>
            <div className="anime-xp-track">
              <i style={{ width: `${pct}%` }} />
            </div>
          </div>

          {formattedDate && (
            <small className="ach-unlock-date">
              <Flame size={13} /> Unlocked on {formattedDate}
            </small>
          )}

          <button type="button" className="anime-cta-button ach-got-it" onClick={onClose}>
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}

export function RpgProgressWatcher() {
  const { user } = useAuth();
  const { rpg, loading } = useHunterRpg();

  const [levelUpState, setLevelUpState] = useState<{ prev: number; next: number } | null>(null);
  const [newlyUnlocked, setNewlyUnlocked] = useState<AchievementStatus | null>(null);

  useEffect(() => {
    if (!user?.uid || loading) return;
    const storageKey = `forge:rpg-state:v1:${user.uid}`;
    const unlockedIds = rpg.achievements.filter((a) => a.unlocked).map((a) => a.id);

    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify({ level: rpg.level, unlockedIds }),
        );
        return;
      }
      const parsed = JSON.parse(raw) as { level?: number; unlockedIds?: string[] };
      const prevLevel = typeof parsed.level === "number" ? parsed.level : rpg.level;
      const prevUnlocked = new Set(Array.isArray(parsed.unlockedIds) ? parsed.unlockedIds : []);

      if (rpg.level > prevLevel) {
        queueMicrotask(() => setLevelUpState({ prev: prevLevel, next: rpg.level }));
      } else {
        const fresh = rpg.achievements.find((a) => a.unlocked && !prevUnlocked.has(a.id));
        if (fresh) queueMicrotask(() => setNewlyUnlocked(fresh));
      }

      if (rpg.level !== prevLevel || unlockedIds.some((id) => !prevUnlocked.has(id))) {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify({
            level: Math.max(prevLevel, rpg.level),
            unlockedIds: [...new Set([...prevUnlocked, ...unlockedIds])],
          }),
        );
      }
    } catch {
      // Ignore storage errors in private browsing
    }
  }, [loading, rpg.achievements, rpg.level, user?.uid]);

  if (levelUpState) {
    return (
      <LevelUpModal
        previousLevel={levelUpState.prev}
        level={levelUpState.next}
        totalXp={rpg.totalXp}
        attributes={rpg.attributes}
        onClose={() => setLevelUpState(null)}
      />
    );
  }

  if (newlyUnlocked) {
    return (
      <AchievementShowcaseModal
        achievement={newlyUnlocked}
        onClose={() => setNewlyUnlocked(null)}
      />
    );
  }

  return null;
}
