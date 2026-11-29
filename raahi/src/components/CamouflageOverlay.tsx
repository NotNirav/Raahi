'use client';

import React, { useEffect, useRef, useState } from 'react';
import { BookOpen, Clock, LogOut, Pause, Play, RotateCcw } from 'lucide-react';
import { usePersona } from '@/context/PersonaContext';

const POMODORO_SECONDS = 25 * 60;

const STUDY_TOPICS = [
  {
    id: 'os',
    label: 'CS-304 Operating Systems',
    content: `Unit 3: Virtual Memory & Page Replacement
- Demand paging reduces initial load latency; page fault trap invokes OS swap-in.
- Thrashing occurs when working set > allocated physical frames.
- Clock (Second-Chance) approximates LRU with a single reference bit per PTE.
- Key formula: EAT = (1 - p) * ma + p * page_fault_service_time.`,
  },
  {
    id: 'dbms',
    label: 'CS-308 DBMS Normalization',
    content: `Concurrency & BCNF Review
- 3NF removes transitive dependencies on candidate keys.
- BCNF requires every non-trivial FD X -> Y to have X as a superkey.
- Two-Phase Locking (2PL) guarantees conflict serializability; Strict 2PL prevents cascading aborts.
- WAL (Write-Ahead Logging): flush log record before dirty buffer page.`,
  },
  {
    id: 'cn',
    label: 'CS-312 Computer Networks',
    content: `TCP Congestion Control Notes
- Slow start: cwnd doubles every RTT until ssthresh is reached.
- Congestion avoidance: additive increase (+1 MSS per RTT).
- Fast retransmit triggers on 3 duplicate ACKs before RTO expires.`,
  },
] as const;

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function CamouflageOverlay() {
  const { isCamouflaged, setCamouflaged, toggleCamouflage, t } = usePersona();
  const [secondsLeft, setSecondsLeft] = useState<number>(POMODORO_SECONDS);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [activeTopicId, setActiveTopicId] = useState<string>('os');
  const [notesByTopic, setNotesByTopic] = useState<Record<string, string>>(() => ({
    os: STUDY_TOPICS[0].content,
    dbms: STUDY_TOPICS[1].content,
    cn: STUDY_TOPICS[2].content,
  }));

  const lastEscTimestampRef = useRef<number>(0);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.key !== 'Escape') return;

      const now = Date.now();
      if (now - lastEscTimestampRef.current <= 600) {
        lastEscTimestampRef.current = 0;
        toggleCamouflage();
      } else {
        lastEscTimestampRef.current = now;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [toggleCamouflage]);

  useEffect(() => {
    if (!isRunning) return;
    const intervalId = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      window.clearInterval(intervalId);
    };
  }, [isRunning]);

  if (!isCamouflaged) {
    return null;
  }

  const currentNote = notesByTopic[activeTopicId] ?? '';

  return (
    <div
      className="fixed inset-0 z-[9999] bg-slate-50 text-slate-900 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t('camo.title')}
    >
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-4 py-5 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                {t('camo.title')}
              </h1>
              <p className="text-xs text-slate-500">
                Semester VI • Quick Revision Workspace
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setCamouflaged(false)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('camo.exitButton')}</span>
          </button>
        </header>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Clock className="h-4 w-4 text-indigo-600" aria-hidden="true" />
              <span>Pomodoro Study Timer</span>
            </div>

            <div className="my-6 rounded-xl bg-slate-100 py-6 text-center">
              <div
                className="font-mono text-5xl font-bold tracking-tight text-slate-900 tabular-nums"
                aria-live="off"
              >
                {formatTimer(secondsLeft)}
              </div>
              <p className="mt-1 text-xs font-medium text-slate-500">
                {isRunning ? 'Focus session active' : 'Ready for 25-minute block'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isRunning ? (
                <button
                  type="button"
                  onClick={() => {
                    if (secondsLeft === 0) setSecondsLeft(POMODORO_SECONDS);
                    setIsRunning(true);
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('camo.startTimer')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsRunning(false)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
                >
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('camo.pauseTimer')}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setSecondsLeft(POMODORO_SECONDS);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('camo.resetTimer')}</span>
              </button>
            </div>
          </section>

          <section className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex flex-wrap gap-1.5">
                {STUDY_TOPICS.map((topic) => (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setActiveTopicId(topic.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      activeTopicId === topic.id
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {topic.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              aria-label="Engineering lecture notes"
              value={currentNote}
              onChange={(e) => {
                const value = e.target.value;
                setNotesByTopic((prev) => ({ ...prev, [activeTopicId]: value }));
              }}
              className="mt-4 min-h-[280px] flex-1 w-full rounded-xl border border-slate-200 bg-slate-50/60 p-4 font-mono text-sm leading-relaxed text-slate-800 focus:border-slate-400 focus:outline-none"
            />
          </section>
        </div>

        <footer className="mt-auto pt-6 text-center text-xs text-slate-400">
          {t('camo.exitHint')}
        </footer>
      </div>
    </div>
  );
}

export default CamouflageOverlay;
