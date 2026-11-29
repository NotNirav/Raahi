'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowBigUp, EyeOff, ShieldAlert } from 'lucide-react';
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
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 'just now';
  const mins = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export default function HomePage() {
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

  const mountedRef = useRef(true);
  const loadSeqRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadPosts = useCallback(async () => {
    const seq = ++loadSeqRef.current;
    try {
      const data = await raahiDb.getPosts({
        category: tab,
        corridor: corridorFilter === 'all' ? undefined : corridorFilter,
      });
      if (!mountedRef.current || seq !== loadSeqRef.current) return;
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
      const verdict = (await res.json().catch(() => null)) as
        | (ModeratePostResponse & { error?: string })
        | null;
      if (!res.ok) {
        if (mountedRef.current) {
          setError(
            verdict?.error ||
              verdict?.reason ||
              'Could not verify post right now. Please try again.'
          );
        }
        return;
      }
      if (!verdict || !verdict.allowed) {
        if (mountedRef.current) {
          setError(`${t('hub.moderationBlocked')}${verdict?.reason ? `: ${verdict.reason}` : ''}`);
        }
        return;
      }
      await raahiDb.createPost({
        author_id: activePersona.id,
        is_anonymous: anonymous,
        category: composeCategory,
        corridor: composeCorridor,
        content: verdict.sanitized?.trim() || text,
      });
      if (mountedRef.current) {
        setContent('');
      }
      await loadPosts();
    } catch {
      if (mountedRef.current) {
        setError('Could not publish right now. Please try again.');
      }
    } finally {
      if (mountedRef.current) {
        setBusy(false);
      }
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
      <section className="rounded-3xl border border-[#F3E4DC] bg-[#FFF5EF] p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#9D174D] sm:text-3xl">
              {t('hub.title')}
            </h1>
            <p className="max-w-2xl text-sm text-[#6B5B65]">{t('hub.subtitle')}</p>
          </div>
          {activePersona && (
            <div className="rounded-2xl border border-[#F3E4DC] bg-[#FFFBF7] p-3">
              <p className="mb-1.5 text-xs font-semibold text-[#6B5B65]">
                {activePersona.display_name} • {activePersona.home_corridor}
              </p>
              <TrustBadge profile={activePersona} showVouchButton />
            </div>
          )}
        </div>
      </section>

      <form
        onSubmit={submit}
        className="space-y-3 rounded-2xl border border-[#F3E4DC] bg-white p-4 shadow-xs"
      >
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={t('hub.composerPlaceholder')}
          rows={3}
          className="w-full resize-none rounded-xl border border-[#F3E4DC] bg-[#FFFBF7] p-3 text-sm outline-none focus:border-[#9D174D]"
        />
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={composeCategory}
            onChange={(e) => setComposeCategory(e.target.value as PostCategory)}
            className="rounded-lg border border-[#F3E4DC] bg-white px-2 py-1.5 text-xs"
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
            className="rounded-lg border border-[#F3E4DC] bg-white px-2 py-1.5 text-xs"
            aria-label="Corridor"
          >
            {PUNE_CORRIDORS.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#6B5B65]">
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
            disabled={busy}
            size="sm"
          />
          <button
            type="submit"
            disabled={busy || !content.trim() || !activePersona}
            className="ml-auto rounded-xl bg-[#9D174D] px-4 py-2 text-sm font-bold text-white transition-opacity disabled:opacity-50"
          >
            {t('hub.postButton')}
          </button>
        </div>
        {error && (
          <p
            role="alert"
            className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
          >
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}
      </form>

      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            aria-pressed={tab === item.id}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
              tab === item.id
                ? 'border-[#9D174D] bg-[#9D174D] text-white'
                : 'border-[#F3E4DC] bg-white text-[#6B5B65] hover:border-[#9D174D]/50'
            }`}
          >
            {t(item.key)}
          </button>
        ))}
        <select
          value={corridorFilter}
          onChange={(e) => setCorridorFilter(e.target.value)}
          className="ml-auto rounded-lg border border-[#F3E4DC] bg-white px-2 py-1.5 text-xs"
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

      <ul className="space-y-3">
        {posts.map((post) => {
          const author = authorOf(post);
          return (
            <li
              key={post.id}
              className="rounded-2xl border border-[#F3E4DC] bg-white p-4 shadow-xs"
              data-testid="post-card"
            >
              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold text-[#1F1720]">
                  {post.is_anonymous
                    ? t('hub.anonymousAuthor')
                    : (author?.display_name ?? t('hub.anonymousAuthor'))}
                </span>
                {!post.is_anonymous && author && <TrustBadge profile={author} compact />}
                <span className="rounded-full bg-[#FFF5EF] px-2 py-0.5 font-semibold text-[#9D174D]">
                  {post.corridor}
                </span>
                <span className="text-[#6B5B65]">{timeAgo(post.created_at)}</span>
              </div>
              <p className="whitespace-pre-wrap text-sm text-[#1F1720]">{post.content}</p>
              <button
                type="button"
                onClick={() => void upvote(post.id)}
                className="mt-3 inline-flex items-center gap-1 rounded-full border border-[#F3E4DC] px-3 py-1 text-xs font-bold text-[#9D174D] hover:bg-[#FFF5EF]"
              >
                <ArrowBigUp className="h-4 w-4" aria-hidden="true" />
                {t('hub.upvote')} · {post.upvotes}
              </button>
            </li>
          );
        })}
      </ul>

      <p className="text-center text-xs text-[#6B5B65]">
        <Link href="/pods" className="font-semibold text-[#9D174D] underline">
          {t('nav.pods')}
        </Link>
        {' · '}
        <Link href="/map" className="font-semibold text-[#9D174D] underline">
          {t('nav.map')}
        </Link>
      </p>
    </div>
  );
}
