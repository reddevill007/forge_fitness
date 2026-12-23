import type { CoachContent, CoachMessage, StoredCoachThread } from "@/src/lib/coach/types";

export const COACH_STARTERS = [
  {
    label: "Build a hypertrophy workout",
    detail: "Custom session from 1,300+ movements",
    prompt: "Create me a focused 45-minute Push or Pull workout tailored to my history.",
  },
  {
    label: "Analyze my strength & PRs",
    detail: "Review volume trends and best lifts",
    prompt: "Am I getting stronger? Analyze my recent sessions, volume, and PRs.",
  },
  {
    label: "Find neglected muscles",
    detail: "Check weekly set balance across body parts",
    prompt: "Which muscle groups am I neglecting based on my logged workouts?",
  },
  {
    label: "Architect a weekly program",
    detail: "Map workouts & recovery across 7 days",
    prompt: "Build me a balanced weekly training program using my workouts.",
  },
  {
    label: "Optimize daily goals & macros",
    detail: "Steps, water liters, sleep & protein targets",
    prompt: "Help me set ideal daily steps, water intake in liters, sleep, and protein targets for my goal.",
  },
  {
    label: "Read a body scan report",
    detail: "Attach an InBody / BIA photo to import",
    prompt: "I want to log a body composition scan. Tell me what to attach or type.",
  },
];

export function threadTitleFromPrompt(prompt: string) {
  const clean = prompt.replace(/\s+/g, " ").trim();
  if (!clean) return "New chat";
  return clean.length > 52 ? `${clean.slice(0, 50).trimEnd()}…` : clean;
}

export function threadPreview(messages: CoachMessage[]) {
  const last = [...messages].reverse().find((message) => message.text.trim());
  if (!last) return "Empty chat";
  const text = last.text.replace(/\s+/g, " ").trim();
  return text.length > 92 ? `${text.slice(0, 90).trimEnd()}…` : text;
}

export function formatCoachStamp(iso?: string) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

export function groupCoachThreads<T extends { updatedAt: string }>(threads: T[]) {
  const buckets: Array<{ label: string; items: T[] }> = [
    { label: "Today", items: [] },
    { label: "Yesterday", items: [] },
    { label: "This week", items: [] },
    { label: "Earlier", items: [] },
  ];
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86_400_000;
  const startOfWeek = startOfToday - 6 * 86_400_000;

  const sorted = [...threads].sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));

  for (const thread of sorted) {
    const stamp = new Date(thread.updatedAt).getTime();
    if (Number.isNaN(stamp) || stamp >= startOfToday) buckets[0].items.push(thread);
    else if (stamp >= startOfYesterday) buckets[1].items.push(thread);
    else if (stamp >= startOfWeek) buckets[2].items.push(thread);
    else buckets[3].items.push(thread);
  }

  return buckets.filter((bucket) => bucket.items.length > 0);
}

export function lastThreadStorageKey(uid: string) {
  return `forge.coach.lastThread.${uid}`;
}

export function localThreadsStorageKey(uid: string) {
  return `forge.coach.threads.v2.${uid}`;
}

export function sanitizeStoredMessages(messages: CoachMessage[]): CoachMessage[] {
  return messages.map((message) => ({
    ...message,
    attachments: message.attachments?.map((att) => ({
      mimeType: att.mimeType,
      preview: att.preview && att.preview.length < 2048 ? att.preview : "",
    })),
    blocks: (message.blocks ?? []).filter((block) => block.type !== "confirmation_card"),
  }));
}

export function loadLocalCoachThreads(uid: string): StoredCoachThread[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(localThreadsStorageKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredCoachThread[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((t) => t && typeof t.id === "string")
      .sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""));
  } catch {
    return [];
  }
}

export function saveLocalCoachThreads(uid: string, threads: StoredCoachThread[]) {
  if (typeof window === "undefined") return;
  try {
    const trimmed = [...threads]
      .sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""))
      .slice(0, 35)
      .map((t) => ({
        ...t,
        messages: sanitizeStoredMessages(t.messages ?? []),
        contents: capCoachContents(t.contents ?? []),
      }));
    window.localStorage.setItem(localThreadsStorageKey(uid), JSON.stringify(trimmed));
  } catch {
    // Ignore storage quota errors
  }
}

export function capCoachContents(contents: CoachContent[]) {
  return stripCoachInlineData(contents.slice(-40));
}

export function stripCoachInlineData(contents: CoachContent[]): CoachContent[] {
  return contents.map((content) => ({
    ...content,
    parts: content.parts.map((part) => {
      if ("inlineData" in part) return { text: "[Attached a body composition scan photo.]" };
      return part;
    }),
  }));
}
