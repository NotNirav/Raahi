'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowBigUp, ArrowUpRight, EyeOff, ShieldAlert } from 'lucide-react';
import TrustBadge from '@/components/TrustBadge';
import VoiceInputButton from '@/components/VoiceInputButton';
import { usePersona } from '@/context/PersonaContext';
import { raahiDb, subscribeTable } from '@/lib/supabase';
import type { TranslationKey } from '@/lib/i18n';
import {
  PUNE_CORRIDORS,
  type ModeratePostResponse,
  type Post,
  type PostCategory,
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
  const { activePersona, personas, t } = usePersona();
  const [posts, setPosts] = useState<Post[]>([]);
  const [tab, setTab] = useState<CategoryTab>('all');
  const [corridorFilter, setCorridorFilter] = useState<string>('all');

  const [content, setContent] = useState('');
  const [composeCategory, setComposeCategory] = useState<PostCategory>('daily_life');
  const [corridorOverride, setCorridorOverride] = useState<string | null>(null);
  const [anonymous, setAnonymous] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPosts = useCallback(async () => {
    try {
      const data = await raahiDb.getPosts({
        category: tab,
        corridor: corridorFilter === 'all' ? undefined : corridorFilter,
      });
      setPosts(data);
    } catch {
      // keep previous list on transient failures
    }
  }, [tab, corridorFilter]);

  useEffect(() => {
    const kick = window.setTimeout(() => void loadPosts(), 0);
    const off = subscribeTable('posts', () => {
      void loadPosts();
    });
    return () => {
      window.clearTimeout(kick);
      off();
    };
  }, [loadPosts]);

  const homeCorridor = PUNE_CORRIDORS.find((c) => c.name === activePersona?.home_corridor)?.name;
  const composeCorridor = corridorOverride ?? homeCorridor ?? PUNE_CORRIDORS[0].name;

  const authorOf = (post: Post): Profile | undefined =>
    personas.find((p) => p.id === post.author_id);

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

  const upvote = async (postId: string) => {
    try {
      await raahiDb.upvotePost(postId);
      await loadPosts();
    } catch {
      // ignore
    }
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
                    {activePersona ? `${activePersona.display_name} • ${activePersona.home_corridor}` : 'Pune Solidarity Network'}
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
            {activePersona && <TrustBadge profile={activePersona} showVouchButton />}
            <div className="flex items-center gap-2">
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

      {/* Feed Cards */}
      {posts.length === 0 ? (
        <div className="sense-glass rounded-[24px] p-6 text-center text-sm font-medium text-[#6C6474]">
          No posts match this filter yet. Try switching corridor or category.
        </div>
      ) : (
        <ul className="grid gap-3.5 sm:grid-cols-2">
          {posts.map((post) => {
            const author = authorOf(post);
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
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => void upvote(post.id)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/75 px-3.5 py-1.5 text-xs font-bold text-[#9D174D] hover:bg-white transition-colors cursor-pointer"
                  >
                    <ArrowBigUp className="h-4 w-4" aria-hidden="true" />
                    {t('hub.upvote')} · {post.upvotes}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
