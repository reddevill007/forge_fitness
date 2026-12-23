export function CoachMark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" role="img" aria-label="Atlas System AI">
      <defs>
        <linearGradient id="atlas-rune-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="52%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#ffb347" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="19" fill="none" stroke="url(#atlas-rune-grad)" strokeWidth="2" opacity="0.55" />
      <polygon
        points="24,6 28.5,19.5 42,24 28.5,28.5 24,42 19.5,28.5 6,24 19.5,19.5"
        fill="url(#atlas-rune-grad)"
      />
      <circle cx="24" cy="24" r="3.4" fill="#07090f" />
      <circle cx="24" cy="24" r="1.6" fill="#ffffff" />
    </svg>
  );
}

export function CoachThinkingDoodle({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 84 24" aria-hidden="true">
      <circle cx="18" cy="12" r="4" fill="#38bdf8" className="coach-spark" />
      <circle cx="42" cy="12" r="4" fill="#ff962e" className="coach-spark delay" />
      <circle cx="66" cy="12" r="4" fill="#fbbf24" className="coach-spark delay-2" />
    </svg>
  );
}
