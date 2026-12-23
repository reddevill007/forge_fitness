"use client";

import { History, Maximize2, Minimize2, Plus, X } from "lucide-react";
import { useState } from "react";
import { CoachComposer, CoachThread } from "@/src/components/coach/coach-desk";
import { CoachHistoryList } from "@/src/components/coach/coach-history";
import { useCoach } from "@/src/lib/coach/context";

export function CoachPanel() {
  const coach = useCoach();
  const [logOpen, setLogOpen] = useState(false);

  if (!coach || !coach.open || coach.pageContext.currentPage === "ai") return null;

  return (
    <div className={`coach-layer ${coach.expanded ? "is-expanded" : ""}`}>
      <button className="coach-scrim" type="button" aria-label="Close Coach" onClick={coach.closePanel} />
      <aside className="coach-panel" role="dialog" aria-label="Atlas AI Coach">
        <header className="coach-header">
          <div className="coach-brand">
            <span className="coach-avatar-orb is-lg">
              <img src="/anime/ach-architect-mastery.jpg" alt="Atlas" />
            </span>
            <div>
              <div className="coach-title-row">
                <strong>Atlas AI</strong>
                <span className="coach-online"><i /> Active</span>
              </div>
              <p>Tactical training &amp; habit strategist</p>
            </div>
          </div>
          <div className="coach-header-actions">
            <button
              type="button"
              className={`icon-button coach-history-btn ${logOpen ? "is-active" : ""}`}
              aria-label="Chat history"
              aria-pressed={logOpen}
              title="Chat history"
              onClick={() => setLogOpen((value) => !value)}
            >
              <History size={17} />
              {coach.threads.length > 0 && <b>{coach.threads.length}</b>}
            </button>
            <button
              type="button"
              className="icon-button"
              aria-label="New chat"
              title="New chat"
              onClick={() => {
                coach.newChat();
                setLogOpen(false);
              }}
            >
              <Plus size={17} />
            </button>
            <button
              type="button"
              className="icon-button"
              aria-label={coach.expanded ? "Shrink Coach" : "Expand Coach"}
              onClick={coach.toggleExpanded}
            >
              {coach.expanded ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
            </button>
            <button type="button" className="icon-button" aria-label="Close Coach" onClick={coach.closePanel}>
              <X size={17} />
            </button>
          </div>
        </header>

        <div className="coach-panel-body">
          {logOpen ? (
            <div className="coach-session-flyout">
              <CoachHistoryList onPick={() => setLogOpen(false)} />
            </div>
          ) : null}
          <CoachThread surface="panel" />
          <CoachComposer surface="panel" />
        </div>
      </aside>
    </div>
  );
}

export function CoachFab() {
  const coach = useCoach();
  if (!coach || coach.open || coach.pageContext?.currentPage === "ai") return null;
  return (
    <button className="coach-fab" type="button" onClick={coach.openPanel} aria-label="Ask Atlas AI Coach">
      <span className="coach-avatar-orb is-lg">
        <img src="/anime/ach-architect-mastery.jpg" alt="" />
      </span>
      <span className="coach-fab-copy">
        <small>System AI</small>
        <strong>Ask Atlas</strong>
      </span>
    </button>
  );
}
