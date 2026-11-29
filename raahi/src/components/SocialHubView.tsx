'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowBigUp,
  ArrowUpRight,
  Award,
  Check,
  EyeOff,
  Fingerprint,
  MessageSquare,
  Search,
  Send,
  ShieldAlert,
  UserCheck,
  X,
} from 'lucide-react';
import PeopleSearchModal from '@/components/PeopleSearchModal';
import TrustBadge from '@/components/TrustBadge';
import VoiceInputButton from '@/components/VoiceInputButton';
import { usePersona } from '@/context/PersonaContext';
import { getMemberCode } from '@/lib/memberId';
import { raahiDb, subscribeTable } from '@/lib/supabase';
import type { TranslationKey } from '@/lib/i18n';
import {
  PUNE_CORRIDORS,
  type ModeratePostResponse,
  type Post,
  type PostCategory,
  type PostReply,
  type Profile,
} from '@/types/raahi';

type CategoryTab = PostCategory | 'all';

const TABS: Array<{ id: CategoryTab; key: TranslationKey }> = [
  { id: 'all', key: 'hub.tabAll' },
  { id: 'daily_life', key: 'hub.tabDailyLife' },
  { id: 'wellness', key: 'hub.tabWellness' },
  { id: 'hostel_career', key: 'hub.tabHostelCareer' },
  { id: 'route_talk', key: 'hub.tabRouteTalk' },
];

const COMPOSE_CATEGORIES = TABS.filter((tab) => tab.id !== 'all') as Array<{
  id: PostCategory;
  key: TranslationKey;
}>;

function timeAgo(iso: string): string {
  const mins = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export default function SocialHubView() {
  const {
    activePersona,
    personas,
    hasSupportedPost,
    supportPost,
    reviewPendingMember,
    promoteToModerator,
    t,
  } = usePersona();
  const [posts, setPosts] = useState<Post[]>([]);
  const [replies, setReplies] = useState<PostReply[]>([]);
  const [tab, setTab] = useState<CategoryTab>('all');
  const [corridorFilter, setCorridorFilter] = useState<string>('all');

  const [content, setContent] = useState('');
  const [composeCategory, setComposeCategory] = useState<PostCategory>('daily_life');
  const [corridorOverride, setCorridorOverride] = useState<string | null>(null);
  const [anonymous, setAnonymous] = useState(false);
  const [busy, setBusy] = useState(false);
  const [supportingPostId, setSupportingPostId] = useState<string | null>(null);
  const [modActionId, setModActionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Reply thread state
  const [openReplies, setOpenReplies] = useState<Record<string, boolean>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyAnonymous, setReplyAnonymous] = useState<Record<string, boolean>>({});
  const [replyBusyId, setReplyBusyId] = useState<string | null>(null);
  const [replyError, setReplyError] = useState<Record<string, string | null>>({});

  // People Search modal state
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInitialQuery, setSearchInitialQuery] = useState('');

  const loadPosts = useCallback(async () => {
    try {
      const [data, allReplies] = await Promise.all([
        raahiDb.getPosts({
          category: tab,
          corridor: corridorFilter === 'all' ? undefined : corridorFilter,
        }),
        raahiDb.getPostReplies(),
      ]);
      setPosts(data);
      setReplies(allReplies);
    } catch {
      // keep previous list on transient failures
    }
  }, [tab, corridorFilter]);

  useEffect(() => {
    const kick = window.setTimeout(() => void loadPosts(), 0);
    const offPosts = subscribeTable('posts', () => void loadPosts());
    const offReplies = subscribeTable('post_replies', () => void loadPosts());
    return () => {
      window.clearTimeout(kick);
      offPosts();
      offReplies();
    };
  }, [loadPosts]);

  const homeCorridor = PUNE_CORRIDORS.find((c) => c.name === activePersona?.home_corridor)?.name;
  const composeCorridor = corridorOverride ?? homeCorridor ?? PUNE_CORRIDORS[0].name;

  const isTier3Moderator = Boolean(
    activePersona && activePersona.role !== 'admin' && activePersona.trust_tier >= 3
  );

  const pendingApplicants = useMemo(
    () => personas.filter((p) => p.verification_status === 'pending_moderator'),
    [personas]
  );

  const tier3Candidates = useMemo(
    () =>
      personas
        .filter(
          (p) =>
            p.role !== 'admin' &&
            p.trust_tier === 2 &&
            p.aadhaar_verified === true &&
            p.verification_status === 'approved'
        )
        .sort((a, b) => b.vouch_count - a.vouch_count),
    [personas]
  );

  const authorOf = (authorId: string | null): Profile | undefined =>
    personas.find((p) => p.id === authorId);

  const repliesByPost = useMemo(() => {
    const map: Record<string, PostReply[]> = {};
    for (const r of replies) {
      if (!map[r.post_id]) map[r.post_id] = [];
      map[r.post_id].push(r);
    }
    return map;
  }, [replies]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const text = content.trim();
    if (!text || !activePersona || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/moderate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: text }),
      });
      const verdict = (await res.json()) as ModeratePostResponse;
      if (!verdict.allowed) {
        setError(`${t('hub.moderationBlocked')}${verdict.reason ? `: ${verdict.reason}` : ''}`);
        return;
      }
      await raahiDb.createPost({
        author_id: activePersona.id,
        is_anonymous: anonymous,
        category: composeCategory,
        corridor: composeCorridor,
        content: verdict.sanitized?.trim() || text,
      });
      setContent('');
      await loadPosts();
    } catch {
      setError('Could not publish right now. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const submitReply = async (event: React.FormEvent, postId: string) => {
    event.preventDefault();
    const draft = (replyDrafts[postId] ?? '').trim();
    if (!draft || !activePersona || replyBusyId === postId) return;
    setReplyBusyId(postId);
    setReplyError((prev) => ({ ...prev, [postId]: null }));
    try {
      const res = await fetch('/api/ai/moderate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: draft }),
      });
      const verdict = (await res.json()) as ModeratePostResponse;
      if (!verdict.allowed) {
        setReplyError((prev) => ({
          ...prev,
          [postId]: `${t('hub.moderationBlocked')}${verdict.reason ? `: ${verdict.reason}` : ''}`,
        }));
        return;
      }
      await raahiDb.createPostReply({
        post_id: postId,
        author_id: activePersona.id,
        is_anonymous: Boolean(replyAnonymous[postId]),
        content: verdict.sanitized?.trim() || draft,
      });
      setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
      setOpenReplies((prev) => ({ ...prev, [postId]: true }));
      await loadPosts();
    } catch {
      setReplyError((prev) => ({ ...prev, [postId]: 'Could not send reply.' }));
    } finally {
      setReplyBusyId(null);
    }
  };

  const handleSupport = async (postId: string) => {
    if (hasSupportedPost(postId) || supportingPostId === postId) return;
    setSupportingPostId(postId);
    setError(null);
    try {
      await supportPost(postId);
      await loadPosts();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Already supported.');
    } finally {
      setSupportingPostId(null);
    }
  };

  const handleReviewPending = async (profileId: string, decision: 'approved' | 'rejected') => {
    setModActionId(profileId);
    setError(null);
    try {
      await reviewPendingMember(profileId, decision);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update applicant.');
    } finally {
      setModActionId(null);
    }
  };

  const handlePromote = async (candidateId: string) => {
    setModActionId(candidateId);
    setError(null);
    try {
      await promoteToModerator(candidateId);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not promote member.');
    } finally {
      setModActionId(null);
    }
  };

  const openMemberProfile = (code: string) => {
    setSearchInitialQuery(code);
    setSearchOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Top Sense-Inspired Bento Row */}
      <div className="grid gap-4 lg:grid-cols-12">
        <section className="sense-glass sense-dots rounded-[28px] p-6 lg:col-span-7 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <span className="sense-orb h-11 w-11 rounded-full shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-[#6C6474]">
                    {activePersona
                      ? `${activePersona.display_name} (${getMemberCode(activePersona)}) • ${activePersona.home_corridor}`
                      : 'Pune Solidarity Network'}
                  </p>
                  <h1 className="text-xl font-extrabold tracking-tight text-[#1F1B24] sm:text-2xl">
                    {t('hub.title')}
                  </h1>
                </div>
              </div>
              <p className="max-w-xl text-sm leading-relaxed text-[#5C5563]">
                {t('hub.subtitle')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {activePersona && <TrustBadge profile={activePersona} showVouchButton={false} />}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openMemberProfile('')}
                className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-bold text-[#9D174D] shadow-2xs hover:bg-white transition-colors cursor-pointer"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('header.searchPeople')}</span>
              </button>
              <Link
                href="/pods"
                className="inline-flex items-center gap-1 rounded-full bg-white/85 px-3.5 py-1.5 text-xs font-bold text-[#1F1B24] shadow-2xs hover:bg-white transition-colors"
              >
                <span>{t('nav.pods')}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#E06A5A]" aria-hidden="true" />
              </Link>
              <Link
                href="/map"
                className="inline-flex items-center gap-1 rounded-full bg-white/85 px-3.5 py-1.5 text-xs font-bold text-[#1F1B24] shadow-2xs hover:bg-white transition-colors"
              >
                <span>{t('nav.map')}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#E06A5A]" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* Frosted Composer Card */}
        <form
          onSubmit={submit}
          className="sense-glass-strong rounded-[28px] p-5 lg:col-span-5 flex flex-col justify-between gap-3"
        >
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={t('hub.composerPlaceholder')}
            rows={3}
            className="w-full resize-none rounded-2xl border border-white/90 bg-white/75 p-3.5 text-sm text-[#1F1B24] placeholder:text-[#8E8696] outline-none focus:border-[#E06A5A]/60 focus:bg-white transition-colors"
          />
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={composeCategory}
              onChange={(e) => setComposeCategory(e.target.value as PostCategory)}
              className="rounded-full border border-white/90 bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#1F1B24] outline-none"
              aria-label="Category"
            >
              {COMPOSE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {t(c.key)}
                </option>
              ))}
            </select>
            <select
              value={composeCorridor}
              onChange={(e) => setCorridorOverride(e.target.value)}
              className="rounded-full border border-white/90 bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#1F1B24] outline-none"
              aria-label="Corridor"
            >
              {PUNE_CORRIDORS.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
            <label className="flex cursor-pointer items-center gap-1.5 rounded-full bg-white/65 px-3 py-1.5 text-xs font-medium text-[#5C5563]">
              <input
                type="checkbox"
                checked={anonymous}
                onChange={(e) => setAnonymous(e.target.checked)}
                className="accent-[#9D174D]"
              />
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              {t('hub.anonymousToggle')}
            </label>
            <VoiceInputButton
              onTranscript={(text) => setContent((prev) => `${prev}${prev ? ' ' : ''}${text}`)}
              size="sm"
            />
            <button
              type="submit"
              disabled={busy || !content.trim() || !activePersona}
              className="ml-auto rounded-full bg-[#9D174D] px-5 py-2 text-xs font-bold text-white shadow-sm transition-all hover:bg-[#831843] disabled:opacity-50 cursor-pointer"
            >
              {t('hub.postButton')}
            </button>
          </div>
          {error && (
            <p
              role="alert"
              className="flex items-center gap-2 rounded-2xl bg-red-50/90 px-3.5 py-2 text-xs font-semibold text-red-700"
            >
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}
        </form>
      </div>

      {/* Tier-3 Local Moderator Governance Panel */}
      {isTier3Moderator && (
        <section
          data-testid="tier3-moderator-panel"
          className="sense-glass-strong rounded-[28px] p-5 border border-[#9D174D]/20 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-50 text-[#9D174D]">
                <Award className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-[#1F1B24]">
                  Tier-3 Local Moderator Console
                </h2>
                <p className="text-[11px] text-[#6C6474]">
                  Approve Moderator-path signups &amp; promote top Aadhaar-verified Tier-2 women to Tier 3.
                </p>
              </div>
            </div>
            <span className="rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-[11px] font-bold text-[#D97706]">
              {pendingApplicants.length} pending verification
            </span>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl bg-white/70 border border-white p-4 space-y-2.5">
              <p className="text-xs font-bold text-[#1F1B24] flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5 text-[#9D174D]" aria-hidden="true" />
                Pending Moderator Approvals
              </p>
              {pendingApplicants.length === 0 ? (
                <p className="text-xs text-[#6C6474]">No pending requests right now.</p>
              ) : (
                <ul className="space-y-2">
                  {pendingApplicants.map((applicant) => (
                    <li
                      key={applicant.id}
                      data-testid="pending-applicant-row"
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 border border-[#1F1B24]/5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#1F1B24] truncate">
                          {applicant.display_name} ({getMemberCode(applicant)})
                        </p>
                        <p className="text-[11px] font-semibold text-[#6C6474]">
                          {applicant.home_corridor}
                          {applicant.institution_name ? ` · ${applicant.institution_name}` : ''}
                        </p>
                        {applicant.moderator_note && (
                          <ul className="mt-1 space-y-0.5 text-[11px] text-[#3D3744]">
                            {applicant.moderator_note.split(' | ').map((line) => (
                              <li key={line} className="break-words">
                                {line}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={modActionId === applicant.id}
                          onClick={() => void handleReviewPending(applicant.id, 'approved')}
                          className="inline-flex items-center gap-1 rounded-full bg-[#059669] px-3 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Approve Tier 1
                        </button>
                        <button
                          type="button"
                          disabled={modActionId === applicant.id}
                          onClick={() => void handleReviewPending(applicant.id, 'rejected')}
                          className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-bold text-[#DC2626] hover:bg-red-100 cursor-pointer disabled:opacity-50"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                          Decline
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl bg-white/70 border border-white p-4 space-y-2.5">
              <p className="text-xs font-bold text-[#1F1B24] flex items-center gap-1.5">
                <Fingerprint className="h-3.5 w-3.5 text-[#059669]" aria-hidden="true" />
                Eligible for Tier-3 Local Moderator Promotion
              </p>
              {tier3Candidates.length === 0 ? (
                <p className="text-xs text-[#6C6474]">
                  No Aadhaar-verified Tier-2 candidates waiting for promotion.
                </p>
              ) : (
                <ul className="space-y-2">
                  {tier3Candidates.map((candidate) => (
                    <li
                      key={candidate.id}
                      data-testid="promote-candidate-row"
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 border border-[#1F1B24]/5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#1F1B24] truncate">
                          {candidate.display_name} ({getMemberCode(candidate)})
                        </p>
                        <p className="text-[11px] text-[#6C6474] truncate">
                          {candidate.home_corridor} · {candidate.vouch_count} {t('trust.vouchesCount')} · Aadhaar ✓
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={modActionId === candidate.id}
                        onClick={() => void handlePromote(candidate.id)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#9D174D] px-3 py-1 text-[11px] font-bold text-white hover:bg-[#831843] cursor-pointer disabled:opacity-50"
                      >
                        <Award className="h-3 w-3" aria-hidden="true" />
                        Promote to Tier 3
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Floating Pill Tabs + Corridor Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            aria-pressed={tab === item.id}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
              tab === item.id
                ? 'bg-white text-[#1F1B24] shadow-sm'
                : 'bg-white/45 border border-white/75 text-[#5C5563] hover:bg-white/70'
            }`}
          >
            {t(item.key)}
          </button>
        ))}
        <select
          value={corridorFilter}
          onChange={(e) => setCorridorFilter(e.target.value)}
          data-testid="hub-corridor-filter"
          className="ml-auto rounded-full border border-white/85 bg-white/75 px-3.5 py-1.5 text-xs font-semibold text-[#1F1B24] outline-none shadow-2xs"
          aria-label="Corridor filter"
        >
          <option value="all">{t('hub.corridorAll')}</option>
          {PUNE_CORRIDORS.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Feed Cards + Q&A Replies */}
      {posts.length === 0 ? (
        <div className="sense-glass rounded-[24px] p-6 text-center text-sm font-medium text-[#6C6474]">
          {t('hub.emptyFeed')}
        </div>
      ) : (
        <ul className="grid gap-3.5 sm:grid-cols-2">
          {posts.map((post) => {
            const author = authorOf(post.author_id);
            const supported = hasSupportedPost(post.id);
            const postReplies = repliesByPost[post.id] ?? [];
            const repliesExpanded = Boolean(openReplies[post.id]);
            const authorCode = !post.is_anonymous && author ? getMemberCode(author) : null;

            return (
              <li
                key={post.id}
                className="sense-glass rounded-[24px] p-5 flex flex-col justify-between gap-3 transition-transform hover:-translate-y-0.5"
                data-testid="post-card"
              >
                <div>
                  <div className="mb-2.5 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-[#1F1B24]">
                      {post.is_anonymous
                        ? t('hub.anonymousAuthor')
                        : (author?.display_name ?? t('hub.anonymousAuthor'))}
                    </span>
                    {authorCode && (
                      <button
                        type="button"
                        onClick={() => openMemberProfile(authorCode)}
                        className="rounded-full bg-[#9D174D]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#9D174D] hover:bg-[#9D174D]/20 cursor-pointer"
                        title="View public activity"
                      >
                        {authorCode}
                      </button>
                    )}
                    {!post.is_anonymous && author && <TrustBadge profile={author} compact />}
                    <span className="rounded-full bg-white/80 px-2.5 py-0.5 font-semibold text-[#9D174D]">
                      {post.corridor}
                    </span>
                    <span className="ml-auto text-[11px] text-[#6C6474]">{timeAgo(post.created_at)}</span>
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#2C2533]">
                    {post.content}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={supported || supportingPostId === post.id}
                    onClick={() => void handleSupport(post.id)}
                    aria-pressed={supported}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                      supported
                        ? 'border-rose-200 bg-[#9D174D] text-white cursor-default'
                        : 'border-white/90 bg-white/75 text-[#9D174D] hover:bg-white cursor-pointer'
                    }`}
                  >
                    <ArrowBigUp className="h-4 w-4" aria-hidden="true" />
                    {supported ? `${t('hub.supported')} · ${post.upvotes}` : `${t('hub.upvote')} · ${post.upvotes}`}
                  </button>

                  <button
                    type="button"
                    data-testid="toggle-replies-btn"
                    onClick={() =>
                      setOpenReplies((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/75 px-3.5 py-1.5 text-xs font-bold text-[#1F1B24] hover:bg-white transition-colors cursor-pointer"
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-[#9D174D]" aria-hidden="true" />
                    {t('hub.repliesLabel')} ({postReplies.length})
                  </button>
                </div>

                {repliesExpanded && (
                  <div
                    data-testid="post-replies-thread"
                    className="mt-1 space-y-2.5 rounded-2xl bg-white/70 border border-white p-3.5"
                  >
                    {postReplies.length === 0 ? (
                      <p className="text-[11px] text-[#6C6474]">{t('hub.noReplies')}</p>
                    ) : (
                      <ul className="space-y-2">
                        {postReplies.map((reply) => {
                          const rAuthor = authorOf(reply.author_id);
                          const rCode = !reply.is_anonymous && rAuthor ? getMemberCode(rAuthor) : null;
                          return (
                            <li
                              key={reply.id}
                              data-testid="post-reply-item"
                              className="rounded-xl bg-white/90 p-2.5 text-xs border border-[#1F1B24]/5 space-y-1"
                            >
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                <span className="font-bold text-[#1F1B24]">
                                  {reply.is_anonymous
                                    ? t('hub.anonymousAuthor')
                                    : (rAuthor?.display_name ?? t('hub.anonymousAuthor'))}
                                </span>
                                {rCode && (
                                  <button
                                    type="button"
                                    onClick={() => openMemberProfile(rCode)}
                                    className="rounded-full bg-[#9D174D]/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#9D174D] cursor-pointer"
                                  >
                                    {rCode}
                                  </button>
                                )}
                                <span className="ml-auto text-[#6C6474]">{timeAgo(reply.created_at)}</span>
                              </div>
                              <p className="text-[#2C2533] leading-relaxed">{reply.content}</p>
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    <form onSubmit={(e) => void submitReply(e, post.id)} className="space-y-2 pt-1">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={replyDrafts[post.id] ?? ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                          }
                          placeholder={t('hub.replyPlaceholder')}
                          className="flex-1 rounded-full border border-white bg-white px-3.5 py-1.5 text-xs text-[#1F1B24] placeholder:text-[#8E8696] outline-none focus:border-[#9D174D]"
                        />
                        <button
                          type="submit"
                          disabled={replyBusyId === post.id || !(replyDrafts[post.id] ?? '').trim()}
                          className="inline-flex items-center gap-1 rounded-full bg-[#9D174D] px-3.5 py-1.5 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
                        >
                          <Send className="h-3 w-3" aria-hidden="true" />
                          {t('hub.replySubmit')}
                        </button>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[#5C5563]">
                        <input
                          type="checkbox"
                          checked={Boolean(replyAnonymous[post.id])}
                          onChange={(e) =>
                            setReplyAnonymous((prev) => ({ ...prev, [post.id]: e.target.checked }))
                          }
                          className="accent-[#9D174D]"
                        />
                        {t('hub.anonymousToggle')}
                      </label>
                      {replyError[post.id] && (
                        <p role="alert" className="text-[11px] font-semibold text-red-700">
                          {replyError[post.id]}
                        </p>
                      )}
                    </form>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <PeopleSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        initialQuery={searchInitialQuery}
      />
    </div>
  );
}
