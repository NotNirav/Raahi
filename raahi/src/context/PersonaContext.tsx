'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { translate, type TranslationKey } from '@/lib/i18n';
import { getMemberCode } from '@/lib/memberId';
import { raahiDb, subscribeTable, type CreateProfileInput } from '@/lib/supabase';
import type { LanguageCode, PeerVouch, Post, PostSupport, Profile } from '@/types/raahi';

const DEFAULT_PERSONA_ID = '11111111-1111-1111-1111-111111111111';
const PERSONA_STORAGE_KEY = 'raahi_active_persona_v1';
const SESSION_AUTH_STORAGE_KEY = 'raahi_session_auth_v1';
const LANG_STORAGE_KEY = 'raahi_lang_v1';

export interface RegisterResult {
  profile: Profile;
  memberCode: string;
  entered: boolean;
}

export interface LoginResult {
  ok: boolean;
  reason?: 'not_found' | 'pending_moderator' | 'rejected';
  profile?: Profile;
}

export interface PersonaContextValue {
  personas: Profile[];
  activePersona: Profile | null;
  peerVouches: PeerVouch[];
  postSupports: PostSupport[];
  isLoadingPersonas: boolean;
  isAuthenticated: boolean;
  isAuthReady: boolean;
  loginWithPersona: (profileId: string) => LoginResult;
  registerAccount: (input: CreateProfileInput) => Promise<RegisterResult>;
  logout: () => void;
  refreshPersonas: () => Promise<void>;
  refreshLedgers: () => Promise<void>;
  hasVouchedFor: (candidateId: string) => boolean;
  hasSupportedPost: (postId: string) => boolean;
  vouchForPeer: (profileId: string) => Promise<Profile>;
  supportPost: (postId: string) => Promise<Post>;
  reviewPendingMember: (
    profileId: string,
    decision: 'approved' | 'rejected'
  ) => Promise<Profile>;
  promoteToModerator: (candidateId: string) => Promise<Profile>;
  lang: LanguageCode;
  setLang: (lang: LanguageCode) => void;
  t: (key: TranslationKey) => string;
  isCamouflaged: boolean;
  setCamouflaged: (value: boolean) => void;
  toggleCamouflage: () => void;
  activeVaultRecording: boolean;
  setActiveVaultRecording: (active: boolean) => void;
}

const PersonaContext = createContext<PersonaContextValue | null>(null);

export function PersonaProvider({ children }: { children: React.ReactNode }) {
  const [personas, setPersonas] = useState<Profile[]>([]);
  const [peerVouches, setPeerVouches] = useState<PeerVouch[]>([]);
  const [postSupports, setPostSupports] = useState<PostSupport[]>([]);
  const [activePersonaId, setActivePersonaId] = useState<string>(DEFAULT_PERSONA_ID);
  const [isLoadingPersonas, setIsLoadingPersonas] = useState<boolean>(true);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const [lang, setLangState] = useState<LanguageCode>('en');
  const [isCamouflaged, setCamouflaged] = useState<boolean>(false);
  const [activeVaultRecording, setActiveVaultRecording] = useState<boolean>(false);

  const refreshLedgers = useCallback(async () => {
    try {
      const [vouches, supports] = await Promise.all([
        raahiDb.getPeerVouches(),
        raahiDb.getPostSupports(),
      ]);
      setPeerVouches(vouches);
      setPostSupports(supports);
    } catch {
      // Keep existing ledgers on transient failure
    }
  }, []);

  const refreshPersonas = useCallback(async () => {
    try {
      const profiles = await raahiDb.getProfiles();
      setPersonas(profiles);
      setActivePersonaId((prev) => {
        if (profiles.some((p) => p.id === prev)) return prev;
        return profiles[0]?.id ?? DEFAULT_PERSONA_ID;
      });
    } catch {
      // Keep existing state on transient read failure
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      try {
        const [profiles, vouches, supports] = await Promise.all([
          raahiDb.getProfiles(),
          raahiDb.getPeerVouches(),
          raahiDb.getPostSupports(),
        ]);
        if (cancelled) return;
        setPersonas(profiles);
        setPeerVouches(vouches);
        setPostSupports(supports);

        if (typeof window !== 'undefined') {
          try {
            const savedPersona = window.localStorage.getItem(PERSONA_STORAGE_KEY);
            const matched = savedPersona ? profiles.find((p) => p.id === savedPersona) : undefined;
            if (matched) {
              setActivePersonaId(matched.id);
              const sessionFlag = window.localStorage.getItem(SESSION_AUTH_STORAGE_KEY) === 'true';
              const isApproved =
                matched.verification_status !== 'pending_moderator' &&
                matched.verification_status !== 'rejected';
              setIsAuthenticated(sessionFlag && isApproved);
            } else {
              if (profiles.length > 0) {
                setActivePersonaId((prev) =>
                  profiles.some((p) => p.id === prev) ? prev : profiles[0].id
                );
              }
              setIsAuthenticated(false);
            }

            const savedLang = window.localStorage.getItem(LANG_STORAGE_KEY);
            if (savedLang === 'en' || savedLang === 'hi' || savedLang === 'mr') {
              setLangState(savedLang);
            }
          } catch {
            setIsAuthenticated(false);
          }
        }
      } catch {
        // Keep initial empty state on transient failure
      } finally {
        if (!cancelled) {
          setIsLoadingPersonas(false);
          setIsAuthReady(true);
        }
      }
    };

    void bootstrap();

    const offProfiles = subscribeTable('profiles', () => void refreshPersonas());
    const offVouches = subscribeTable('peer_vouches', () => void refreshLedgers());
    const offSupports = subscribeTable('post_supports', () => void refreshLedgers());

    return () => {
      cancelled = true;
      offProfiles();
      offVouches();
      offSupports();
    };
  }, [refreshPersonas, refreshLedgers]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const loginWithPersona = useCallback(
    (profileId: string): LoginResult => {
      const target = personas.find((p) => p.id === profileId);
      if (!target) {
        return { ok: false, reason: 'not_found' };
      }
      if (target.verification_status === 'pending_moderator') {
        return { ok: false, reason: 'pending_moderator', profile: target };
      }
      if (target.verification_status === 'rejected') {
        return { ok: false, reason: 'rejected', profile: target };
      }

      setActivePersonaId(profileId);
      setIsAuthenticated(true);
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(PERSONA_STORAGE_KEY, profileId);
          window.localStorage.setItem(SESSION_AUTH_STORAGE_KEY, 'true');
        } catch {
          // Ignore storage write errors
        }
      }
      return { ok: true, profile: target };
    },
    [personas]
  );

  const registerAccount = useCallback(
    async (input: CreateProfileInput): Promise<RegisterResult> => {
      const created = await raahiDb.createProfile(input);
      setPersonas((prev) =>
        prev.some((p) => p.id === created.id) ? prev : [...prev, created]
      );
      const entered = created.verification_status === 'approved';
      if (entered) {
        setActivePersonaId(created.id);
        setIsAuthenticated(true);
        if (typeof window !== 'undefined') {
          try {
            window.localStorage.setItem(PERSONA_STORAGE_KEY, created.id);
            window.localStorage.setItem(SESSION_AUTH_STORAGE_KEY, 'true');
          } catch {
            // Ignore storage write errors
          }
        }
      }
      return {
        profile: created,
        memberCode: getMemberCode(created),
        entered,
      };
    },
    []
  );

  const logout = useCallback(() => {
    setIsAuthenticated(false);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(SESSION_AUTH_STORAGE_KEY);
      } catch {
        // Ignore storage write errors
      }
    }
  }, []);

  const setLang = useCallback((nextLang: LanguageCode) => {
    setLangState(nextLang);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
      } catch {
        // Ignore storage write errors
      }
    }
  }, []);

  const activePersona = useMemo(() => {
    return personas.find((p) => p.id === activePersonaId) ?? personas[0] ?? null;
  }, [personas, activePersonaId]);

  const hasVouchedFor = useCallback(
    (candidateId: string): boolean => {
      if (!activePersona) return false;
      return peerVouches.some(
        (v) => v.voucher_id === activePersona.id && v.candidate_id === candidateId
      );
    },
    [activePersona, peerVouches]
  );

  const hasSupportedPost = useCallback(
    (postId: string): boolean => {
      if (!activePersona) return false;
      return postSupports.some(
        (s) => s.post_id === postId && s.user_id === activePersona.id
      );
    },
    [activePersona, postSupports]
  );

  const vouchForPeer = useCallback(
    async (profileId: string): Promise<Profile> => {
      if (!activePersona) {
        throw new Error('Sign in required to vouch.');
      }
      const updated = await raahiDb.vouchProfile(profileId, activePersona.id);
      setPersonas((prev) => {
        const exists = prev.some((p) => p.id === updated.id);
        return exists
          ? prev.map((p) => (p.id === updated.id ? updated : p))
          : [...prev, updated];
      });
      await refreshLedgers();
      return updated;
    },
    [activePersona, refreshLedgers]
  );

  const supportPost = useCallback(
    async (postId: string): Promise<Post> => {
      if (!activePersona) {
        throw new Error('Sign in required to support posts.');
      }
      const updated = await raahiDb.upvotePost(postId, activePersona.id);
      await refreshLedgers();
      return updated;
    },
    [activePersona, refreshLedgers]
  );

  const reviewPendingMember = useCallback(
    async (profileId: string, decision: 'approved' | 'rejected'): Promise<Profile> => {
      if (!activePersona) throw new Error('Sign in required.');
      const updated = await raahiDb.reviewPendingMember(
        profileId,
        activePersona.id,
        decision
      );
      setPersonas((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p))
      );
      return updated;
    },
    [activePersona]
  );

  const promoteToModerator = useCallback(
    async (candidateId: string): Promise<Profile> => {
      if (!activePersona) throw new Error('Sign in required.');
      const updated = await raahiDb.promoteToModerator(
        candidateId,
        activePersona.id
      );
      setPersonas((prev) =>
        prev.map((p) => (p.id === updated.id ? updated : p))
      );
      return updated;
    },
    [activePersona]
  );

  const toggleCamouflage = useCallback(() => {
    setCamouflaged((prev) => !prev);
  }, []);

  const t = useCallback(
    (key: TranslationKey) => translate(lang, key),
    [lang]
  );

  const value = useMemo<PersonaContextValue>(
    () => ({
      personas,
      activePersona,
      peerVouches,
      postSupports,
      isLoadingPersonas,
      isAuthenticated,
      isAuthReady,
      loginWithPersona,
      registerAccount,
      logout,
      refreshPersonas,
      refreshLedgers,
      hasVouchedFor,
      hasSupportedPost,
      vouchForPeer,
      supportPost,
      reviewPendingMember,
      promoteToModerator,
      lang,
      setLang,
      t,
      isCamouflaged,
      setCamouflaged,
      toggleCamouflage,
      activeVaultRecording,
      setActiveVaultRecording,
    }),
    [
      personas,
      activePersona,
      peerVouches,
      postSupports,
      isLoadingPersonas,
      isAuthenticated,
      isAuthReady,
      loginWithPersona,
      registerAccount,
      logout,
      refreshPersonas,
      refreshLedgers,
      hasVouchedFor,
      hasSupportedPost,
      vouchForPeer,
      supportPost,
      reviewPendingMember,
      promoteToModerator,
      lang,
      setLang,
      t,
      isCamouflaged,
      toggleCamouflage,
      activeVaultRecording,
    ]
  );

  return (
    <PersonaContext.Provider value={value}>{children}</PersonaContext.Provider>
  );
}

export function usePersona(): PersonaContextValue {
  const ctx = useContext(PersonaContext);
  if (!ctx) {
    throw new Error('usePersona must be used within a PersonaProvider.');
  }
  return ctx;
}
