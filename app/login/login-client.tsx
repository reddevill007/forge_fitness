"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Flame, Shield, Sparkles, Zap } from "lucide-react";
import { ForgeMark } from "@/src/components/doodles";
import { useAuth } from "@/src/lib/firebase/auth-context";

export default function LoginPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/";
  const { user, loading, configured, signInWithGoogle, signInWithEmail, signUpWithEmail } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && user) router.replace(next);
  }, [user, loading, router, next]);

  async function handleEmailSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "signin") {
        await signInWithEmail(email.trim(), password);
      } else {
        await signUpWithEmail(email.trim(), password, displayName.trim());
      }
      router.replace(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogle() {
    setError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      router.replace(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!configured) {
    return (
      <main className="login-screen">
        <section className="login-card">
          <h1>Firebase not configured</h1>
          <p>
            Add <code>NEXT_PUBLIC_FIREBASE_*</code> keys to <code>.env.local</code> and restart the dev server.
          </p>
        </section>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="login-screen">
        <div className="auth-spinner" aria-hidden="true" />
        <p>Synchronizing Hunter System…</p>
      </main>
    );
  }

  return (
    <main className="login-screen anime-login-screen">
      <div className="anime-login-backdrop">
        <img src="/anime/hero-quest-training.jpg" alt="" />
        <div className="anime-login-vignette" />
      </div>

      <div className="anime-login-shell reveal">
        <aside className="anime-login-showcase">
          <img src="/anime/ach-initiate.jpg" alt="Awakened Hunter" />
          <div className="anime-login-showcase-overlay" />
          <div className="anime-login-showcase-copy">
            <span className="system-alert-pill">
              <Zap size={13} fill="currentColor" /> Hunter Transformation System
            </span>
            <h2>Turn Your Real Life Into An Anime RPG.</h2>
            <p>
              Every workout, 10k step walk, liter of water, and night of deep sleep becomes a daily quest. Choose your own arc—21, 66, 90, 365 days, or endless career.
            </p>
            <div className="anime-login-perks">
              <span><Flame size={14} /> Custom Streak Arcs</span>
              <span><Sparkles size={14} /> Daily Goals & XP</span>
              <span><Shield size={14} /> S-Rank Relics</span>
            </div>
          </div>
        </aside>

        <section className="login-card">
          <Link className="brand login-brand" href="/">
            <ForgeMark />
            <div className="brand-lockup">
              <span>FORGE</span>
              <small>HUNTER SYSTEM</small>
            </div>
          </Link>
          <span className="eyebrow">Player Awakening</span>
          <h1>{mode === "signin" ? "Enter the Gate." : "Awaken Your Character."}</h1>
          <p>
            Sign in to sync your quests, XP level, personal records, and unlocked achievements across devices.
          </p>

          <button
            className="anime-cta-button login-google"
            type="button"
            onClick={handleGoogle}
            disabled={submitting}
          >
            Continue with Google
          </button>

          <div className="login-divider">
            <span>or email credentials</span>
          </div>

          <form className="login-form" onSubmit={handleEmailSubmit}>
            {mode === "signup" && (
              <label>
                Hunter Name
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Sung Jinwoo"
                  autoComplete="name"
                />
              </label>
            )}
            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hunter@forge.gg"
                required
                autoComplete="email"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
                autoComplete={mode === "signin" ? "current-password" : "new-password"}
              />
            </label>
            {error && (
              <p className="login-error" role="alert">
                {error}
              </p>
            )}
            <button className="primary-button" type="submit" disabled={submitting}>
              {submitting ? "Awakening…" : mode === "signin" ? "Sign in" : "Awaken Hunter"}
            </button>
          </form>

          <button
            className="text-button login-toggle"
            type="button"
            onClick={() => {
              setMode(mode === "signin" ? "signup" : "signin");
              setError(null);
            }}
          >
            {mode === "signin" ? "New challenger? Awaken your account" : "Already awakened? Sign in"}
          </button>
        </section>
      </div>
    </main>
  );
}
