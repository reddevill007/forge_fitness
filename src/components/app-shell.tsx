"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  Bell,
  Command,
  Flame,
  LogOut,
  Menu,
  Moon,
  MoreHorizontal,
  Search,
  Sun,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { AutoSubmitNotice } from "@/src/components/auto-submit-notice";
import { ForgeMark } from "@/src/components/doodles";
import { CoachHost } from "@/src/components/coach/coach-host";
import { CoachMark } from "@/src/components/coach/coach-mark";
import { GlobalSearch } from "@/src/components/global-search";
import { IconButton } from "@/src/components/ui";
import { OfflineBanner } from "@/src/components/offline-banner";
import { RpgProgressWatcher } from "@/src/components/rpg-modals";
import { useDailyGoals } from "@/src/lib/daily-goals";
import { useOnlineStatus } from "@/src/lib/offline";
import { useAuth } from "@/src/lib/firebase/auth-context";
import { useUserData } from "@/src/lib/firebase/user-data-context";
import { useCoach } from "@/src/lib/coach/context";
import { navItems, routeFromPathname } from "@/src/lib/nav";
import { useHunterRpg } from "@/src/lib/use-rpg";
import { useTheme } from "@/src/lib/theme";

function AppShellInner({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const page = routeFromPathname(pathname);
  const { dark, setDark } = useTheme();
  const online = useOnlineStatus();
  const { user, logout } = useAuth();
  const { profile } = useUserData();
  const { goals, completedTodayCount } = useDailyGoals();
  const { rpg } = useHunterRpg();
  const coach = useCoach();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);

  const displayName =
    profile?.displayName || user?.displayName || user?.email?.split("@")[0] || "Hunter";

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setGlobalSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="app-frame">
      <aside className={`sidebar ${sidebarOpen ? "is-open" : ""}`}>
        <button
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
        <div className="sidebar-panel">
          <Link className="brand" href="/">
            <ForgeMark />
            <div className="brand-lockup">
              <span>FORGE</span>
              <small>HUNTER RPG</small>
            </div>
          </Link>

          <nav aria-label="Primary navigation">
            {navItems.map(({ id, href, label, icon: Icon }) => (
              <Link
                key={id}
                className={page === id ? "active" : ""}
                href={href}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={18} strokeWidth={2.1} />
                <span>{label}</span>
                {id === "goals" && goals.length > 0 && (
                  <em className="nav-level-pill is-cyan">
                    {completedTodayCount}/{goals.length}
                  </em>
                )}
                {id === "achievements" && (
                  <em className="nav-level-pill">LV.{rpg.level}</em>
                )}
                {page === id && <span className="nav-dash" />}
              </Link>
            ))}
          </nav>

          <Link
            className="sidebar-hunter-card"
            href="/achievements"
            onClick={() => setSidebarOpen(false)}
          >
            <div className="sidebar-hunter-top">
              <span className="sidebar-hunter-avatar">
                <img src={rpg.rank.avatar} alt={displayName} />
              </span>
              <div className="sidebar-hunter-info">
                <div className="sidebar-hunter-badges">
                  <span className="hunter-rank-mini">{rpg.rank.code}-RANK</span>
                  <span className="hunter-lv-mini">LV.{rpg.level}</span>
                </div>
                <strong>{displayName}</strong>
                <small>{rpg.rank.title}</small>
              </div>
              <MoreHorizontal size={16} />
            </div>
            <div className="sidebar-hunter-xp">
              <div className="sidebar-hunter-xp-meta">
                <span>{rpg.totalXp.toLocaleString()} XP</span>
                <span>{rpg.xpProgressPct}%</span>
              </div>
              <div className="anime-xp-track is-mini">
                <i style={{ width: `${rpg.xpProgressPct}%` }} />
              </div>
            </div>
          </Link>

          <button
            className="sidebar-logout"
            type="button"
            onClick={async () => {
              await logout();
              router.push("/login");
            }}
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <main className="main-shell">
        <OfflineBanner />
        <header className="topbar">
          <IconButton label="Open menu" onClick={() => setSidebarOpen(true)}>
            <Menu size={21} />
          </IconButton>

          <Link className="topbar-arc-pill" href="/goals">
            <span className="topbar-arc-day">
              <Zap size={13} fill="currentColor" /> {rpg.arcShortLabel}
            </span>
            <span className="topbar-arc-sep" />
            <span className="topbar-arc-lv">LV.{rpg.level}</span>
            {rpg.streak > 0 && (
              <span className="topbar-arc-streak">
                <Flame size={13} fill="currentColor" /> {rpg.streak}
              </span>
            )}
          </Link>

          <button
            className="global-search"
            type="button"
            onClick={() => setGlobalSearchOpen(true)}
          >
            <Search size={17} />
            <span>Search quests, exercises, muscles…</span>
            <kbd>
              <Command size={12} /> K
            </kbd>
          </button>

          <div className="topbar-actions">
            {!online && <span className="offline-pill">Offline</span>}
            <Link
              className="topbar-relic-btn"
              href="/achievements"
              aria-label="Achievements and Level"
              title="Level & Achievements"
            >
              <Award size={18} />
              <span>{rpg.unlockedCount}</span>
            </Link>
            <IconButton
              label={dark ? "Use Dawn Light theme" : "Use Shadow Anime Dark theme"}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </IconButton>
            {page !== "ai" && (
              <button
                className="topbar-coach"
                type="button"
                aria-label="Open Coach"
                onClick={() => coach?.openPanel()}
              >
                <CoachMark />
              </button>
            )}
            <IconButton label="Notifications" onClick={() => router.push("/achievements")}>
              <Bell size={18} />
              <i />
            </IconButton>
          </div>
        </header>
        <div className="page-shell">{children}</div>
      </main>

      <AutoSubmitNotice />
      <RpgProgressWatcher />

      {globalSearchOpen && (
        <GlobalSearch
          onClose={() => setGlobalSearchOpen(false)}
          onNavigate={(href) => {
            router.push(href);
            setGlobalSearchOpen(false);
          }}
        />
      )}
      <CoachHost />
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return <AppShellInner>{children}</AppShellInner>;
}
