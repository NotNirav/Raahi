'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  MapPin,
  MessageCircle,
  MessageSquareReply,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import TrustBadge from '@/components/TrustBadge';
import { usePersona } from '@/context/PersonaContext';
import { getMemberCode, resolveMemberByQuery } from '@/lib/memberId';
import { raahiDb } from '@/lib/supabase';
import type { HazardReport, Post, PostReply, Profile } from '@/types/raahi';

export interface PeopleSearchModalProps {
  open: boolean;
  onClose: () => void;
  initialQuery?: string;
}

export function PeopleSearchModal({
  open,
  onClose,
  initialQuery = '',
}: PeopleSearchModalProps) {
  const { personas, t } = usePersona();
  const [query, setQuery] = useState(initialQuery);
  const [posts, setPosts] = useState<Post[]>([]);
  const [replies, setReplies] = useState<PostReply[]>([]);
  const [hazards, setHazards] = useState<HazardReport[]>([]);
  const [loading, setLoading] = useState(false);

  const loadActivity = useCallback(async () => {
    setLoading(true);
    try {
      const [p, r, h] = await Promise.all([
        raahiDb.getPosts(),
        raahiDb.getPostReplies(),
        raahiDb.getHazardReports({ includeExpired: true }),
      ]);
      setPosts(p);
      setReplies(r);
      setHazards(h);
    } catch {
      // keep previous
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      if (initialQuery) setQuery(initialQuery);
      void loadActivity();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, initialQuery, loadActivity]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const approvedCommuters = useMemo(
    () =>
      personas.filter(
        (p) =>
          p.role !== 'admin' &&
          p.verification_status !== 'pending_moderator' &&
          p.verification_status !== 'rejected'
      ),
    [personas]
  );

  const matchedMember: Profile | null = useMemo(() => {
    const q = query.trim();
    if (!q) return null;
    return resolveMemberByQuery(q, approvedCommuters);
  }, [query, approvedCommuters]);

  const publicPosts = useMemo(() => {
    if (!matchedMember) return [];
    return posts.filter((p) => p.author_id === matchedMember.id && !p.is_anonymous);
  }, [matchedMember, posts]);

  const publicReplies = useMemo(() => {
    if (!matchedMember) return [];
    return replies.filter((r) => r.author_id === matchedMember.id && !r.is_anonymous);
  }, [matchedMember, replies]);

  const publicReports = useMemo(() => {
    if (!matchedMember) return [];
    return hazards.filter((h) => h.reporter_id === matchedMember.id);
  }, [matchedMember, hazards]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('people.title')}
      data-testid="people-search-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1B24]/45 backdrop-blur-sm p-4"
    >
      <div className="sense-glass-strong relative w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-[28px] p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#1F1B24]">{t('people.title')}</h2>
            <p className="text-xs text-[#6C6474]">{t('people.subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close member search"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#1F1B24] shadow-2xs hover:bg-[#1F1B24] hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6C6474]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('people.placeholder')}
              data-testid="people-search-input"
              className="w-full rounded-full border border-white bg-white/90 pl-10 pr-4 py-2.5 text-sm text-[#1F1B24] placeholder:text-[#8E8696] outline-none focus:border-[#9D174D]"
            />
          </div>
        </div>

        {/* Quick Clickable Directory Chips */}
        <div className="flex flex-wrap gap-1.5">
          {approvedCommuters.map((m) => {
            const code = getMemberCode(m);
            const active = matchedMember?.id === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setQuery(code)}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#9D174D] text-white'
                    : 'bg-white/75 border border-white text-[#5C5563] hover:bg-white'
                }`}
              >
                {code} · {m.display_name.split(' ')[0]}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 rounded-2xl bg-emerald-50/80 border border-emerald-200/80 px-3.5 py-2 text-[11px] font-semibold text-emerald-950">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
          {t('people.privacyNote')}
        </div>

        {query.trim() && !matchedMember && (
          <p className="rounded-2xl bg-white/70 p-4 text-center text-xs font-semibold text-[#6C6474]">
            {t('people.notFound')}
          </p>
        )}

        {matchedMember && (
          <div data-testid="people-search-result" className="space-y-4">
            <div className="rounded-2xl bg-white/85 border border-white p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="sense-orb h-9 w-9 rounded-full shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-extrabold text-[#1F1B24]">
                      {matchedMember.display_name}{' '}
                      <span className="ml-1 rounded-full bg-[#9D174D]/10 px-2 py-0.5 font-mono text-[11px] text-[#9D174D]">
                        {getMemberCode(matchedMember)}
                      </span>
                    </p>
                    <p className="text-xs text-[#6C6474]">
                      {matchedMember.home_corridor}
                      {matchedMember.institution_name ? ` · ${matchedMember.institution_name}` : ''}
                    </p>
                  </div>
                </div>
                <TrustBadge profile={matchedMember} showVouchButton compact />
              </div>
            </div>

            {loading ? (
              <p className="text-center text-xs text-[#6C6474]">…</p>
            ) : publicPosts.length === 0 && publicReplies.length === 0 && publicReports.length === 0 ? (
              <p className="rounded-2xl bg-white/70 p-4 text-center text-xs text-[#6C6474]">
                {t('people.noActivity')}
              </p>
            ) : (
              <div className="space-y-3">
                {publicPosts.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-[#1F1B24]">
                      <MessageCircle className="h-3.5 w-3.5 text-[#9D174D]" aria-hidden="true" />
                      {t('people.publicPosts')} ({publicPosts.length})
                    </p>
                    <ul className="space-y-1.5">
                      {publicPosts.map((p) => (
                        <li
                          key={p.id}
                          className="rounded-xl bg-white/80 border border-white p-3 text-xs text-[#2C2533]"
                        >
                          <span className="font-semibold text-[#9D174D]">{p.corridor}</span> · {p.content}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {publicReplies.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-[#1F1B24]">
                      <MessageSquareReply className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                      {t('people.publicReplies')} ({publicReplies.length})
                    </p>
                    <ul className="space-y-1.5">
                      {publicReplies.map((r) => (
                        <li
                          key={r.id}
                          className="rounded-xl bg-white/80 border border-white p-3 text-xs text-[#2C2533]"
                        >
                          {r.content}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {publicReports.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="flex items-center gap-1.5 text-xs font-bold text-[#1F1B24]">
                      <MapPin className="h-3.5 w-3.5 text-[#D97706]" aria-hidden="true" />
                      {t('people.publicReports')} ({publicReports.length})
                    </p>
                    <ul className="space-y-1.5">
                      {publicReports.map((h) => (
                        <li
                          key={h.id}
                          className="rounded-xl bg-white/80 border border-white p-3 text-xs text-[#2C2533]"
                        >
                          <span className="font-semibold text-[#D97706]">
                            [{h.category}] {h.corridor}
                          </span>{' '}
                          · {h.description}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default PeopleSearchModal;
