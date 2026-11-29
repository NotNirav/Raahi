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
import type { LanguageCode, Profile } from '@/types/raahi';

const DEFAULT_PERSONA_ID = '11111111-1111-1111-1111-111111111111';
const PERSONA_STORAGE_KEY = 'raahi_active_persona_v1';
const SESSION_AUTH_STORAGE_KEY = 'raahi_session_auth_v1';
const LANG_STORAGE_KEY = 'raahi_lang_v1';

export interface PersonaContextValue {
  personas: Profile[];
  activePersona: Profile | null;
  isLoadingPersonas: boolean;
  isAuthenticated: boolean;
  isAuthReady: boolean;
  switchPersona: (profileId: string) => void;
  loginWithPersona: (profileId: string) => void;
  registerAndLogin: (input: CreateProfileInput) => Promise<{ profile: Profile; memberCode: string }>;
  logout: () => void;
  refreshPersonas: () => Promise<void>;
  vouchForPeer: (profileId: string) => Promise<Profile>;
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
  const [activePersonaId, setActivePersonaId] = useState<string>(DEFAULT_PERSONA_ID);
  const [isLoadingPersonas, setIsLoadingPersonas] = useState<boolean>(true);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const [lang, setLangState] = useState<LanguageCode>('en');
  const [isCamouflaged, setCamouflaged] = useState<boolean>(false);
  const [activeVaultRecording, setActiveVaultRecording] = useState<boolean>(false);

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
      if (typeof window !== 'undefined') {
        try {
          setIsAuthenticated(
            window.localStorage.getItem(SESSION_AUTH_STORAGE_KEY) === 'true'
          );
        } catch {
          setIsAuthenticated(false);
        }
        setIsAuthReady(true);
      }

      try {
        const profiles = await raahiDb.getProfiles();
        if (cancelled) return;
        setPersonas(profiles);

        if (typeof window !== 'undefined') {
          try {
            const savedPersona = window.localStorage.getItem(PERSONA_STORAGE_KEY);
            if (savedPersona && profiles.some((p) => p.id === savedPersona)) {
              setActivePersonaId(savedPersona);
            } else if (profiles.length > 0) {
              setActivePersonaId((prev) =>
                profiles.some((p) => p.id === prev) ? prev : profiles[0].id
              );
            }

            const savedLang = window.localStorage.getItem(LANG_STORAGE_KEY);
            if (savedLang === 'en' || savedLang === 'hi' || savedLang === 'mr') {
              setLangState(savedLang);
            }
          } catch {
            // Ignore localStorage access errors in restricted contexts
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

    const unsubscribe = subscribeTable('profiles', () => {
      void refreshPersonas();
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [refreshPersonas]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const switchPersona = useCallback((profileId: string) => {
    setActivePersonaId(profileId);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(PERSONA_STORAGE_KEY, profileId);
      } catch {
        // Ignore storage write errors
      }
    }
  }, []);

  const loginWithPersona = useCallback(
    (profileId: string) => {
      switchPersona(profileId);
      setIsAuthenticated(true);
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(SESSION_AUTH_STORAGE_KEY, 'true');
        } catch {
          // Ignore storage write errors
        }
      }
    },
    [switchPersona]
  );

  const registerAndLogin = useCallback(
    async (
      input: CreateProfileInput
    ): Promise<{ profile: Profile; memberCode: string }> => {
      const created = await raahiDb.createProfile(input);
      setPersonas((prev) =>
        prev.some((p) => p.id === created.id) ? prev : [...prev, created]
      );
      loginWithPersona(created.id);
      return {
        profile: created,
        memberCode: getMemberCode(created),
      };
    },
    [loginWithPersona]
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

  const vouchForPeer = useCallback(async (profileId: string): Promise<Profile> => {
    const updated = await raahiDb.vouchProfile(profileId);
    setPersonas((prev) => {
      const exists = prev.some((p) => p.id === updated.id);
      return exists
        ? prev.map((p) => (p.id === updated.id ? updated : p))
        : [...prev, updated];
    });
    return updated;
  }, []);

  const toggleCamouflage = useCallback(() => {
    setCamouflaged((prev) => !prev);
  }, []);

  const t = useCallback(
    (key: TranslationKey) => translate(lang, key),
    [lang]
  );

  const activePersona = useMemo(() => {
    return personas.find((p) => p.id === activePersonaId) ?? personas[0] ?? null;
  }, [personas, activePersonaId]);

  const value = useMemo<PersonaContextValue>(
    () => ({
      personas,
      activePersona,
      isLoadingPersonas,
      isAuthenticated,
      isAuthReady,
      switchPersona,
      loginWithPersona,
      registerAndLogin,
      logout,
      refreshPersonas,
      vouchForPeer,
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
      isLoadingPersonas,
      isAuthenticated,
      isAuthReady,
      switchPersona,
      loginWithPersona,
      registerAndLogin,
      logout,
      refreshPersonas,
      vouchForPeer,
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
