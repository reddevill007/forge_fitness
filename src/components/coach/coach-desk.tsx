"use client";

import {
  ArrowUpRight,
  CheckCheck,
  History,
  ImagePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Send,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CoachBlockView } from "@/src/components/coach/coach-blocks";
import { CoachHistoryList } from "@/src/components/coach/coach-history";
import { CoachMarkdown } from "@/src/components/coach/coach-markdown";
import { COACH_STARTERS, formatCoachStamp } from "@/src/lib/coach/history";
import {
  coachScanPrompt,
  fileToCoachImage,
  filesFromPicker,
  MAX_COACH_IMAGES,
  type CoachImageAttachment,
} from "@/src/lib/coach/image-attach";
import { useCoach } from "@/src/lib/coach/context";

const COMPOSER_QUICK_PROMPTS = [
  "Summarize in 3 bullets",
  "What should I do next?",
  "Adjust for my equipment",
  "Make it easier this week",
] as const;

function activeTitle(coach: NonNullable<ReturnType<typeof useCoach>>) {
  if (!coach.activeThreadId || coach.messages.length === 0) return null;
  return (
    coach.threads.find((thread) => thread.id === coach.activeThreadId)?.title ||
    coach.messages.find((message) => message.role === "user")?.text ||
    null
  );
}

export function useCoachComposerState() {
  const coach = useCoach();
  const [draft, setDraft] = useState("");
  const [attachments, setAttachments] = useState<CoachImageAttachment[]>([]);
  const [attachError, setAttachError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  async function addFiles(files: File[]) {
    const next = files.filter(Boolean).slice(0, MAX_COACH_IMAGES - attachments.length);
    if (!next.length) return;
    setAttachError("");
    try {
      const images = await Promise.all(next.map(fileToCoachImage));
      setAttachments((current) => [...current, ...images].slice(0, MAX_COACH_IMAGES));
    } catch (error) {
      setAttachError(error instanceof Error ? error.message : "Could not attach that image.");
    }
  }

  function removeAttachment(index: number) {
    setAttachments((current) => current.filter((_, item) => item !== index));
  }

  async function send() {
    const prompt = draft.trim() || (attachments.length ? coachScanPrompt(attachments.length) : "");
    if (!prompt || coach?.busy) return;
    const images = attachments;
    setDraft("");
    setAttachments([]);
    setAttachError("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    await coach?.ask(prompt, images);
  }

  const placeholder =
    coach?.pageContext.currentPage === "body"
      ? "Attach body scan photos or type measurements…"
      : coach?.pageContext.currentExercise
        ? `Ask Atlas about ${coach.pageContext.currentExercise.name}…`
        : coach?.pageContext.currentWorkout
          ? `Ask Atlas about ${coach.pageContext.currentWorkout.name}…`
          : "Ask Atlas to build workouts, analyze PRs, or plan daily goals…";

  return {
    coach,
    draft,
    setDraft,
    send,
    placeholder,
    attachments,
    attachError,
    fileInput,
    textareaRef,
    addFiles,
    removeAttachment,
    canSend: Boolean(draft.trim() || attachments.length) && !coach?.busy,
  };
}

export function CoachThread({
  emptyNote,
  surface = "desk",
}: {
  emptyNote?: ReactNode;
  surface?: "desk" | "panel";
}) {
  const coach = useCoach();
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!scroller.current) return;
    scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [coach?.messages.length, coach?.thinking, coach?.busy]);

  if (!coach) return null;

  async function sendStarter(text: string) {
    const prompt = text.trim();
    if (!prompt || coach?.busy) return;
    await coach?.ask(prompt);
  }

  return (
    <div className={`coach-thread is-${surface}`} ref={scroller}>
      {coach.messages.length === 0 ? (
        <div className="coach-welcome-stage">
          <div className="coach-welcome-hero">
            <div className="coach-oracle-avatar">
              <img src="/anime/ach-architect-mastery.jpg" alt="Atlas System AI" />
              <span className="coach-oracle-ring" />
            </div>
            <span className="system-alert-pill">
              <Zap size={12} fill="currentColor" /> Hunter System AI · Online
            </span>
            <h2>Atlas Tactical Coach</h2>
            <p>
              Connected to your real workouts, logged sets, PRs, muscle volume, and body composition. Pick a tactical command or ask anything below.
            </p>
          </div>

          <div className={`coach-starter-grid ${surface === "panel" ? "is-panel" : ""}`}>
            {COACH_STARTERS.map((starter) => (
              <button
                key={starter.label}
                type="button"
                className="coach-starter-card"
                disabled={coach.busy}
                onClick={() => void sendStarter(starter.prompt)}
              >
                <div>
                  <strong>{starter.label}</strong>
                  {surface === "desk" && <small>{starter.detail}</small>}
                </div>
                <ArrowUpRight size={16} />
              </button>
            ))}
          </div>
          {emptyNote}
        </div>
      ) : (
        <div className="coach-messages-stack">
          {coach.messages.map((message) => (
            <article key={message.id} className={`coach-bubble ${message.role}`}>
              {message.role === "assistant" ? (
                <span className="coach-avatar-orb is-system">
                  <img src="/anime/ach-architect-mastery.jpg" alt="Atlas" />
                </span>
              ) : null}
              <div className="coach-bubble-body">
                {message.attachments && message.attachments.length > 0 ? (
                  <div className="coach-attach-thumbs">
                    {message.attachments.map((image, index) =>
                      image.preview ? (
                        <img key={`${message.id}-img-${index}`} src={image.preview} alt="Attached scan" />
                      ) : (
                        <span key={`${message.id}-img-${index}`} className="coach-attach-fallback">
                          Scan attached
                        </span>
                      ),
                    )}
                  </div>
                ) : null}
                {message.text ? (
                  message.role === "assistant" ? (
                    <div className="coach-text coach-text-surface">
                      <CoachMarkdown text={message.text} />
                    </div>
                  ) : (
                    <div className="coach-text coach-text-surface">{message.text}</div>
                  )
                ) : null}
                {message.blocks.map((block, index) => (
                  <CoachBlockView key={`${message.id}-${index}`} block={block} />
                ))}
                {message.createdAt ? (
                  <time className="coach-stamp">
                    {formatCoachStamp(message.createdAt)}
                    {message.role === "user" ? <CheckCheck size={13} /> : null}
                  </time>
                ) : null}
              </div>
              {message.role === "user" ? (
                <span className="coach-avatar-orb is-hunter">
                  <img src="/anime/character-hunter-avatar.jpg" alt="You" />
                </span>
              ) : null}
            </article>
          ))}

          {(coach.busy || coach.thinking) && (
            <div className="coach-thinking-row">
              <span className="coach-avatar-orb">
                <img src="/anime/ach-architect-mastery.jpg" alt="Atlas" />
              </span>
              <div className="coach-thinking-pill">
                <span className="mana-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span>{coach.thinking || "Synthesizing tactical response…"}</span>
              </div>
            </div>
          )}

          {coach.error && (
            <div className="coach-error" role="alert">
              <span>{coach.error}</span>
              <button type="button" className="outline-button" onClick={coach.clearError}>
                Dismiss
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function CoachComposer({ surface = "desk" }: { surface?: "desk" | "panel" }) {
  const {
    coach,
    draft,
    setDraft,
    send,
    placeholder,
    attachments,
    attachError,
    fileInput,
    textareaRef,
    addFiles,
    removeAttachment,
    canSend,
  } = useCoachComposerState();

  if (!coach) return null;

  const showQuickPills = coach.messages.length > 0 && !coach.busy;

  return (
    <form
      className={`coach-composer-wrap is-${surface}`}
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      {attachments.length > 0 && (
        <div className="coach-attach-chips" role="list" aria-label="Attached images">
          {attachments.map((image, index) => (
            <figure key={`${image.preview}-${index}`} className="coach-attach-chip" role="listitem">
              <img src={image.preview} alt={`Attachment ${index + 1}`} />
              <button
                type="button"
                className="coach-attach-chip-remove"
                aria-label="Remove image"
                onClick={() => removeAttachment(index)}
              >
                <X size={12} />
              </button>
            </figure>
          ))}
        </div>
      )}
      {attachError ? <p className="coach-error" role="alert">{attachError}</p> : null}

      <div
        className="coach-composer-box"
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
        }}
        onDrop={(event) => {
          event.preventDefault();
          void addFiles(filesFromPicker(event.dataTransfer.files));
        }}
      >
        <label className="coach-upload-btn" title="Attach body scan or photo">
          <span className="sr-only">Attach image</span>
          <ImagePlus size={18} />
          <input
            ref={fileInput}
            className="sr-only"
            type="file"
            accept="image/*"
            multiple
            onChange={(event) => {
              const files = filesFromPicker(event.target.files);
              event.target.value = "";
              void addFiles(files);
            }}
          />
        </label>

        <textarea
          ref={textareaRef}
          value={draft}
          rows={1}
          placeholder={placeholder}
          onChange={(event) => {
            setDraft(event.target.value);
            event.target.style.height = "auto";
            event.target.style.height = `${Math.min(140, event.target.scrollHeight)}px`;
          }}
          onPaste={(event) => {
            const files = Array.from(event.clipboardData.items)
              .filter((item) => item.type.startsWith("image/"))
              .map((item) => item.getAsFile())
              .filter((file): file is File => Boolean(file));
            if (!files.length) return;
            event.preventDefault();
            void addFiles(files);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void send();
            }
          }}
        />

        <button className="coach-send-btn" type="submit" disabled={!canSend} aria-label="Send message">
          <Send size={17} />
        </button>
      </div>

      {showQuickPills ? (
        <div className="coach-quick-pills" aria-label="Quick follow-ups">
          {COMPOSER_QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              className="coach-quick-pill"
              disabled={coach.busy}
              onClick={() => {
                setDraft(prompt);
                textareaRef.current?.focus();
              }}
            >
              {prompt}
            </button>
          ))}
        </div>
      ) : null}
    </form>
  );
}

export function CoachDesk() {
  const coach = useCoach();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);

  if (!coach) return null;
  const sessionTitle = activeTitle(coach);

  return (
    <div className={`ai-desk ${sidebarOpen ? "has-rail" : "rail-collapsed"}`}>
      <aside className={`ai-history-rail ${mobileHistoryOpen ? "is-mobile-open" : ""}`}>
        <button
          type="button"
          className="ai-history-scrim"
          aria-label="Close chat history"
          onClick={() => setMobileHistoryOpen(false)}
        />
        <div className="ai-history-panel">
          <CoachHistoryList onPick={() => setMobileHistoryOpen(false)} />
        </div>
      </aside>

      <section className="ai-desk-main">
        <header className="ai-page-header">
          <div className="ai-header-left">
            <button
              type="button"
              className="icon-button ai-rail-toggle-desktop"
              aria-label={sidebarOpen ? "Hide chat history sidebar" : "Show chat history sidebar"}
              title={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
              onClick={() => setSidebarOpen((v) => !v)}
            >
              {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
            </button>
            <button
              type="button"
              className="outline-button ai-rail-toggle-mobile"
              onClick={() => setMobileHistoryOpen(true)}
            >
              <History size={15} /> History ({coach.threads.length})
            </button>

            <div className="ai-header-identity">
              <div className="coach-title-row">
                <strong>Atlas AI Coach</strong>
                <span className="coach-online"><i /> System Active</span>
              </div>
              <p>{sessionTitle ?? "New tactical session · All chats auto-saved to History"}</p>
            </div>
          </div>

          <div className="ai-page-tools">
            <button
              type="button"
              className={`ai-mode-pill ${coach.autoApply ? "is-auto" : ""}`}
              onClick={() => coach.setAutoApply(!coach.autoApply)}
              title="Toggle whether Atlas asks confirmation before creating/updating workouts"
            >
              <Sparkles size={13} />
              {coach.autoApply ? "Auto-apply ON" : "Ask before changes"}
            </button>
            <button
              type="button"
              className="outline-button"
              onClick={() => coach.newChat()}
            >
              <Plus size={15} /> New Chat
            </button>
          </div>
        </header>

        <div className="ai-desk-body">
          <CoachThread surface="desk" />
          <CoachComposer surface="desk" />
        </div>
      </section>
    </div>
  );
}
