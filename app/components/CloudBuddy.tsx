'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * Nimbus: a little cloud study buddy. Pure SVG, no images, so it scales to any size
 * and costs nothing to load. `mood` changes the face; the cloud gently floats.
 */
export type BuddyMood = 'happy' | 'thinking' | 'cheer' | 'sleepy';

export function CloudBuddy({
  mood = 'happy',
  size = 96,
  float = true,
}: {
  mood?: BuddyMood;
  size?: number;
  float?: boolean;
}) {
  const eyes =
    mood === 'sleepy' ? (
      <>
        <path d="M44 58 q6 5 12 0" stroke="#334155" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M72 58 q6 5 12 0" stroke="#334155" strokeWidth="3" fill="none" strokeLinecap="round" />
      </>
    ) : mood === 'cheer' ? (
      <>
        <path d="M44 60 q6 -8 12 0" stroke="#334155" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M72 60 q6 -8 12 0" stroke="#334155" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      </>
    ) : (
      <>
        <ellipse cx="50" cy={mood === 'thinking' ? 55 : 58} rx="5" ry="6.5" fill="#334155" />
        <ellipse cx="78" cy={mood === 'thinking' ? 55 : 58} rx="5" ry="6.5" fill="#334155" />
        <circle cx="52" cy={mood === 'thinking' ? 52 : 55} r="1.8" fill="#fff" />
        <circle cx="80" cy={mood === 'thinking' ? 52 : 55} r="1.8" fill="#fff" />
      </>
    );

  const mouth =
    mood === 'thinking' ? (
      <circle cx="64" cy="73" r="3.5" fill="#334155" />
    ) : mood === 'sleepy' ? (
      <path d="M58 73 h12" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
    ) : (
      <path
        d={mood === 'cheer' ? 'M54 69 q10 13 20 0 z' : 'M56 70 q8 8 16 0'}
        stroke="#334155"
        strokeWidth="3"
        fill={mood === 'cheer' ? '#f87171' : 'none'}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );

  return (
    <div
      className={float ? 'nimbus-float' : undefined}
      style={{ width: size, height: size * 0.8, display: 'inline-block', flexShrink: 0 }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 128 102" width="100%" height="100%">
        <defs>
          <linearGradient id="nimbus-body" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#dbeafe" />
          </linearGradient>
        </defs>
        {/* shadow */}
        <ellipse cx="64" cy="98" rx="38" ry="4" fill="#94a3b8" opacity="0.25" />
        {/* body: overlapping puffs */}
        <g fill="url(#nimbus-body)" stroke="#93c5fd" strokeWidth="3">
          <path d="M30 88 a22 22 0 0 1 -2 -44 a26 26 0 0 1 46 -18 a24 24 0 0 1 40 22 a20 20 0 0 1 -6 40 z" />
        </g>
        {/* cheeks */}
        <ellipse cx="40" cy="69" rx="6" ry="3.5" fill="#fca5a5" opacity="0.7" />
        <ellipse cx="88" cy="69" rx="6" ry="3.5" fill="#fca5a5" opacity="0.7" />
        {eyes}
        {mouth}
        {mood === 'thinking' && (
          <g fill="#bfdbfe">
            <circle cx="112" cy="18" r="4" className="nimbus-dot" />
            <circle cx="120" cy="8" r="2.5" className="nimbus-dot nimbus-dot-2" />
          </g>
        )}
        {mood === 'sleepy' && (
          <text x="104" y="22" fontSize="14" fill="#60a5fa" fontWeight="700">
            z
          </text>
        )}
      </svg>
    </div>
  );
}

/** A speech bubble that points at Nimbus (to its left). */
export function BuddyBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative bg-white border border-sky-200 rounded-2xl px-4 py-3 shadow-sm text-left text-slate-700">
      <span className="absolute -left-2 top-6 w-4 h-4 bg-white border-l border-b border-sky-200 rotate-45" />
      {children}
    </div>
  );
}

const STREAK_KEY = 'nimbus-study-streak';

interface StreakState {
  lastDay: string; // YYYY-MM-DD, local time
  streak: number; // consecutive days with at least one question
  today: number; // questions asked today
}

function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function readStreak(): StreakState {
  try {
    const raw = JSON.parse(localStorage.getItem(STREAK_KEY) ?? 'null') as StreakState | null;
    if (raw && typeof raw.lastDay === 'string') {
      const today = dayKey();
      const yesterday = dayKey(new Date(Date.now() - 86_400_000));
      if (raw.lastDay === today) return raw;
      // A missed day breaks the streak; yesterday keeps it alive until you study today.
      return { lastDay: raw.lastDay, streak: raw.lastDay === yesterday ? raw.streak : 0, today: 0 };
    }
  } catch {
    // Storage unavailable: start fresh for this visit.
  }
  return { lastDay: '', streak: 0, today: 0 };
}

/**
 * Duolingo-style study streak, kept in this browser only: how many days in a row
 * you've asked at least one question, and how many questions you've asked today.
 */
export function useStudyStreak() {
  const [state, setState] = useState<StreakState>({ lastDay: '', streak: 0, today: 0 });

  useEffect(() => {
    // localStorage only exists in the browser, so it's read once after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(readStreak());
  }, []);

  const recordQuestion = useCallback(() => {
    const current = readStreak();
    const today = dayKey();
    const next: StreakState =
      current.lastDay === today
        ? { ...current, today: current.today + 1 }
        : { lastDay: today, streak: current.streak + 1, today: 1 };
    try {
      localStorage.setItem(STREAK_KEY, JSON.stringify(next));
    } catch {
      // Still counts for this visit.
    }
    setState(next);
  }, []);

  return { streak: state.streak, today: state.today, studiedToday: state.lastDay === dayKey(), recordQuestion };
}

/** A friendly line from Nimbus for the welcome screen. */
export function buddyGreeting(hour: number): string {
  if (hour < 5) return "Burning the midnight oil? I'm right here with you.";
  if (hour < 12) return 'Good morning! Fresh brain, perfect time to learn.';
  if (hour < 18) return 'Good afternoon! Ready for a quick study session?';
  return "Good evening! Let's get a little smarter before bed.";
}

/** Short cheers Nimbus says after an answer, rotated so they don't repeat. */
export const BUDDY_CHEERS = [
  'Nice question! 🌤️',
  "You're on a roll! ☀️",
  'Keep going — future you says thanks! 🌈',
  'Brain gains! 💪',
  'That one will be on the exam, I bet. 😉',
];
