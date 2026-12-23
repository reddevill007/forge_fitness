"use client";

import { MessageSquare, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { formatCoachStamp, groupCoachThreads } from "@/src/lib/coach/history";
import { useCoach } from "@/src/lib/coach/context";

export function CoachHistoryList({
  onPick,
}: {
  onPick?: () => void;
}) {
  const coach = useCoach();
  const [query, setQuery] = useState("");
  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const items = !coach
      ? []
      : needle
        ? coach.threads.filter((thread) => (
          thread.title.toLowerCase().includes(needle)
          || thread.preview.toLowerCase().includes(needle)
        ))
        : coach.threads;
    return groupCoachThreads(items);
  }, [coach, query]);

  if (!coach) return null;

  return (
    <div className="coach-log">
      <header className="coach-log-head">
        <div>
          <span className="eyebrow">Saved Transmissions</span>
          <strong>Chat History</strong>
        </div>
        <span className="coach-thread-count">{coach.threads.length}</span>
      </header>

      <button
        type="button"
        className="anime-cta-button coach-new-chat-btn"
        onClick={() => {
          coach.newChat();
          onPick?.();
        }}
      >
        <Plus size={16} />
        New Chat
      </button>

      <label className="coach-log-find">
        <Search size={14} />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search chat history…"
        />
      </label>

      <div className="coach-log-scroll">
        {coach.threads.length === 0 ? (
          <div className="coach-log-empty-box">
            <MessageSquare size={24} />
            <strong>No past chats yet</strong>
            <p>Ask Atlas anything—your threads save here automatically so you can return anytime.</p>
          </div>
        ) : groups.length === 0 ? (
          <p className="coach-log-empty">No conversations match “{query}”.</p>
        ) : (
          groups.map((group) => (
            <section key={group.label} className="coach-log-group">
              <h3>{group.label}</h3>
              <ol className="coach-log-list">
                {group.items.map((thread) => {
                  const active = thread.id === coach.activeThreadId;
                  return (
                    <li key={thread.id} className={active ? "is-active" : ""}>
                      <button
                        type="button"
                        className="coach-slip"
                        disabled={coach.busy && !active}
                        onClick={() => {
                          if (!active) void coach.openThread(thread.id);
                          onPick?.();
                        }}
                      >
                        <div className="coach-slip-head">
                          <strong>{thread.title}</strong>
                          <time>{formatCoachStamp(thread.updatedAt)}</time>
                        </div>
                        {thread.preview && thread.preview !== "Empty chat" && (
                          <span className="coach-slip-preview">{thread.preview}</span>
                        )}
                      </button>
                      <button
                        type="button"
                        className="coach-log-trash"
                        aria-label={`Delete ${thread.title}`}
                        title="Delete chat"
                        onClick={(event) => {
                          event.stopPropagation();
                          void coach.deleteThread(thread.id);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))
        )}
      </div>
    </div>
  );
}
