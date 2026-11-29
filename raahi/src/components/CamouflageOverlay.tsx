'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Calculator, Clock, Layers, LogOut, NotebookPen, Pause, Play, RotateCcw } from 'lucide-react';
import { usePersona } from '@/context/PersonaContext';
import { getCorridorCoords } from '@/types/raahi';
import { raahiDb } from '@/lib/supabase';
import {
  DISGUISE_FAVICON,
  DISGUISE_TITLE,
  STEALTH_EVENT,
  hashPin,
  loadStealth,
  type StealthSettings,
} from '@/lib/stealth';

const POMODORO_SECONDS = 25 * 60;
const NOTES_STORAGE_KEY = 'lecture_notes_workspace_v1';
const CARDS_STORAGE_KEY = 'lecture_flashcards_v1';

type TabId = 'notes' | 'cards' | 'calc' | 'timer';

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

interface Flashcard {
  q: string;
  a: string;
}

const DEFAULT_CARDS: Flashcard[] = [
  { q: 'What causes thrashing?', a: 'Working set exceeds the physical frames allocated, so the process keeps page-faulting.' },
  { q: 'BCNF condition?', a: 'For every non-trivial FD X -> Y, X must be a superkey.' },
  { q: 'Fast retransmit trigger?', a: 'Three duplicate ACKs, before the retransmission timer expires.' },
  { q: 'What does Strict 2PL prevent?', a: 'Cascading aborts, by holding exclusive locks until commit/abort.' },
];

function formatTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function loadNotes(): Record<string, string> {
  const defaults: Record<string, string> = {};
  STUDY_TOPICS.forEach((t) => {
    defaults[t.id] = t.content;
  });
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return defaults;
    return { ...defaults, ...(JSON.parse(raw) as Record<string, string>) };
  } catch {
    return defaults;
  }
}

function loadCards(): Flashcard[] {
  if (typeof window === 'undefined') return DEFAULT_CARDS;
  try {
    const raw = window.localStorage.getItem(CARDS_STORAGE_KEY);
    if (!raw) return DEFAULT_CARDS;
    const parsed = JSON.parse(raw) as Flashcard[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_CARDS;
  } catch {
    return DEFAULT_CARDS;
  }
}

/** Safe arithmetic evaluator (digits, + - * / ( ) . % only). */
function evaluateExpression(expr: string): string {
  const cleaned = expr.replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/');
  if (!cleaned) return '';
  if (!/^[0-9+\-*/().%]+$/.test(cleaned)) return 'Error';
  try {
    const result = Function(`"use strict"; return (${cleaned.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)')});`)();
    if (typeof result !== 'number' || !Number.isFinite(result)) return 'Error';
    return String(Math.round(result * 1e8) / 1e8);
  } catch {
    return 'Error';
  }
}

export function CamouflageOverlay() {
  const { isCamouflaged, setCamouflaged, toggleCamouflage, t, activePersona } = usePersona();
  const [stealth, setStealth] = useState<StealthSettings>(loadStealth);
  const stealthRef = useRef<StealthSettings>(stealth);
  const isCamouflagedRef = useRef(isCamouflaged);
  const [tab, setTab] = useState<TabId>('notes');
  const [secondsLeft, setSecondsLeft] = useState<number>(POMODORO_SECONDS);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [activeTopicId, setActiveTopicId] = useState<string>('os');
  const [notesByTopic, setNotesByTopic] = useState<Record<string, string>>(loadNotes);
  const [cards, setCards] = useState<Flashcard[]>(loadCards);
  const [cardIndex, setCardIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [newQ, setNewQ] = useState('');
  const [newA, setNewA] = useState('');
  const [calcExpr, setCalcExpr] = useState('');
  const [calcResult, setCalcResult] = useState('');

  const lastEscTimestampRef = useRef<number>(0);
  const tapTimesRef = useRef<number[]>([]);
  const activePersonaRef = useRef(activePersona);

  useEffect(() => {
    stealthRef.current = stealth;
  }, [stealth]);

  useEffect(() => {
    isCamouflagedRef.current = isCamouflaged;
  }, [isCamouflaged]);

  useEffect(() => {
    activePersonaRef.current = activePersona;
  }, [activePersona]);

  // Keep settings in sync when the settings modal saves them.
  useEffect(() => {
    const sync = () => setStealth(loadStealth());
    window.addEventListener(STEALTH_EVENT, sync);
    return () => window.removeEventListener(STEALTH_EVENT, sync);
  }, []);

  // Stealth launch: open straight into the disguise.
  useEffect(() => {
    if (!loadStealth().enabled) return;
    const timer = window.setTimeout(() => setCamouflaged(true), 0);
    return () => window.clearTimeout(timer);
  }, [setCamouflaged]);

  // Esc x2 always hides; it only reveals again when no unlock PIN is set.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.key !== 'Escape') return;

      const now = Date.now();
      if (now - lastEscTimestampRef.current <= 600) {
        lastEscTimestampRef.current = 0;
        if (isCamouflagedRef.current && stealthRef.current.pinHash) return;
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

  // Phone-friendly panic gesture: three quick taps in the top-left corner.
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (isCamouflagedRef.current) return;
      if (event.clientX > 120 || event.clientY > 90) {
        tapTimesRef.current = [];
        return;
      }
      const now = Date.now();
      tapTimesRef.current = [...tapTimesRef.current.filter((x) => now - x < 900), now];
      if (tapTimesRef.current.length >= 3) {
        tapTimesRef.current = [];
        setCamouflaged(true);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, [setCamouflaged]);

  // Auto-hide when the tab/app is backgrounded.
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && stealthRef.current.autoHide) {
        setCamouflaged(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [setCamouflaged]);

  // Neutral tab title + favicon while disguised (or whenever stealth is enabled).
  useEffect(() => {
    if (!isCamouflaged && !stealth.enabled) return;
    const previousTitle = document.title;
    const iconLinks = Array.from(document.querySelectorAll<HTMLLinkElement>("link[rel~='icon']"));
    const previousHrefs = iconLinks.map((l) => l.href);
    document.title = DISGUISE_TITLE;
    iconLinks.forEach((l) => {
      l.href = DISGUISE_FAVICON;
    });
    return () => {
      document.title = previousTitle;
      iconLinks.forEach((l, i) => {
        l.href = previousHrefs[i];
      });
    };
  }, [isCamouflaged, stealth.enabled]);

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

  const persistNotes = useCallback((next: Record<string, string>) => {
    try {
      window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // storage unavailable
    }
  }, []);

  const persistCards = useCallback((next: Flashcard[]) => {
    try {
      window.localStorage.setItem(CARDS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // storage unavailable
    }
  }, []);

  const wordCount = useMemo(() => {
    const text = notesByTopic[activeTopicId] ?? '';
    return text.trim() ? text.trim().split(/\s+/).length : 0;
  }, [notesByTopic, activeTopicId]);

  if (!isCamouflaged) {
    return null;
  }

  const currentNote = notesByTopic[activeTopicId] ?? '';
  const card = cards[cardIndex % cards.length];

  const sendSilentSos = async () => {
    const persona = activePersonaRef.current;
    if (!persona) return;
    try {
      const fallback = getCorridorCoords(persona.home_corridor);
      const pos = await new Promise<{ lat: number; lng: number }>((resolve) => {
        if (!navigator.geolocation) return resolve(fallback);
        navigator.geolocation.getCurrentPosition(
          (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
          () => resolve(fallback),
          { timeout: 4000, maximumAge: 60000 }
        );
      });
      const alert = await raahiDb.createSosAlert({
        user_id: persona.id,
        alert_type: 'red_sos',
        lat: pos.lat,
        lng: pos.lng,
        corridor: persona.home_corridor,
      });
      const res = await fetch('/api/sos/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alertId: alert.id,
          userId: persona.id,
          alertType: 'red_sos',
          corridor: persona.home_corridor,
          lat: pos.lat,
          lng: pos.lng,
          trustedPhone: persona.trusted_contact_phone,
        }),
      });
      const dispatch = (await res.json()) as {
        cadTicketId?: string;
        policeEtaMins?: number;
        smsFallbackText?: string;
      };
      await raahiDb.updateSosAlert(alert.id, {
        police_dispatch_id: dispatch.cadTicketId,
        police_eta_mins: dispatch.policeEtaMins,
        sms_fallback_text: dispatch.smsFallbackText,
      });
    } catch {
      // Silent by design: nothing is shown on screen.
    }
  };

  const handleEquals = async () => {
    const typed = calcExpr.trim();
    if (/^\d{4,8}$/.test(typed)) {
      const hashed = await hashPin(typed);
      const current = stealthRef.current;
      if (current.pinHash && hashed === current.pinHash) {
        setCalcExpr('');
        setCalcResult('');
        setCamouflaged(false);
        return;
      }
      if (current.duressHash && hashed === current.duressHash) {
        void sendSilentSos();
        // Behave like a normal calculator.
        setCalcResult(typed);
        return;
      }
    }
    setCalcResult(evaluateExpression(calcExpr));
  };

  const hasPin = Boolean(stealth.pinHash);

  const tabs: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: 'notes', label: 'Notes', icon: <NotebookPen className="h-4 w-4" aria-hidden="true" /> },
    { id: 'cards', label: 'Flashcards', icon: <Layers className="h-4 w-4" aria-hidden="true" /> },
    { id: 'calc', label: 'Calculator', icon: <Calculator className="h-4 w-4" aria-hidden="true" /> },
    { id: 'timer', label: 'Pomodoro', icon: <Clock className="h-4 w-4" aria-hidden="true" /> },
  ];

  const calcKeys = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '-', '0', '.', '%', '+', '(', ')'];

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
              <h1 className="text-lg font-bold tracking-tight text-slate-900">{t('camo.title')}</h1>
              <p className="text-xs text-slate-500">Semester VI • Quick Revision Workspace</p>
            </div>
          </div>

          {!hasPin && (
            <button
              type="button"
              onClick={() => setCamouflaged(false)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('camo.exitButton')}</span>
            </button>
          )}
        </header>

        <nav className="mt-4 flex flex-wrap gap-1.5" aria-label="Workspace tools">
          {tabs.map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => setTab(tb.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                tab === tb.id ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {tb.icon}
              {tb.label}
            </button>
          ))}
        </nav>

        <div className="mt-4 flex-1">
          {tab === 'notes' && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col">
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
                <span className="text-[11px] font-medium text-slate-400">
                  {wordCount} words • auto-saved
                </span>
              </div>

              <textarea
                aria-label="Engineering lecture notes"
                value={currentNote}
                onChange={(e) => {
                  const value = e.target.value;
                  setNotesByTopic((prev) => {
                    const next = { ...prev, [activeTopicId]: value };
                    persistNotes(next);
                    return next;
                  });
                }}
                className="mt-4 min-h-[320px] w-full rounded-xl border border-slate-200 bg-slate-50/60 p-4 font-mono text-sm leading-relaxed text-slate-800 focus:border-slate-400 focus:outline-none"
              />
            </section>
          )}

          {tab === 'cards' && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>
                  Card {(cardIndex % cards.length) + 1} of {cards.length}
                </span>
                <span>Tap the card to flip</span>
              </div>
              <button
                type="button"
                onClick={() => setShowAnswer((v) => !v)}
                className="mt-3 flex min-h-[200px] w-full items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center text-lg font-semibold text-slate-800 cursor-pointer hover:bg-slate-100"
              >
                {showAnswer ? card.a : card.q}
              </button>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAnswer(false);
                    setCardIndex((i) => (i + 1) % cards.length);
                  }}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                >
                  Next card
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAnswer(false);
                    setCardIndex(Math.floor(Math.random() * cards.length));
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Shuffle
                </button>
              </div>
              <form
                className="mt-5 grid gap-2 border-t border-slate-100 pt-4 sm:grid-cols-[1fr_1fr_auto]"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newQ.trim() || !newA.trim()) return;
                  const next = [...cards, { q: newQ.trim(), a: newA.trim() }];
                  setCards(next);
                  persistCards(next);
                  setNewQ('');
                  setNewA('');
                }}
              >
                <input
                  value={newQ}
                  onChange={(e) => setNewQ(e.target.value)}
                  placeholder="New question"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-slate-400"
                />
                <input
                  value={newA}
                  onChange={(e) => setNewA(e.target.value)}
                  placeholder="Answer"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-slate-400"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
                >
                  Add card
                </button>
              </form>
            </section>
          )}

          {tab === 'calc' && (
            <section className="mx-auto max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="rounded-xl bg-slate-100 p-4 text-right">
                <div className="min-h-[1.25rem] break-all font-mono text-xs text-slate-500">{calcExpr || ' '}</div>
                <div className="font-mono text-3xl font-bold text-slate-900">{calcResult || '0'}</div>
              </div>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {calcKeys.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCalcExpr((prev) => prev + key)}
                    className="rounded-xl bg-slate-100 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-200 cursor-pointer"
                  >
                    {key}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setCalcExpr('');
                    setCalcResult('');
                  }}
                  className="rounded-xl bg-amber-100 py-3 text-sm font-semibold text-amber-800 hover:bg-amber-200 cursor-pointer"
                >
                  C
                </button>
                <button
                  type="button"
                  onClick={() => setCalcExpr((prev) => prev.slice(0, -1))}
                  className="rounded-xl bg-slate-100 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-200 cursor-pointer"
                >
                  ⌫
                </button>
                <button
                  type="button"
                  onClick={() => void handleEquals()}
                  className="col-span-2 rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
                >
                  =
                </button>
              </div>
            </section>
          )}

          {tab === 'timer' && (
            <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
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
          )}
        </div>

        <footer className="mt-auto pt-6 text-center text-xs text-slate-400">
          Notes, flashcards and timers are stored locally on this device.
        </footer>
      </div>
    </div>
  );
}

export default CamouflageOverlay;
