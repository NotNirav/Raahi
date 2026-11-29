'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Lock, Mic, ShieldCheck, Sparkles, Square, Trash2, Unlock } from 'lucide-react';
import { usePersona } from '@/context/PersonaContext';
import {
  decryptVaultEntry,
  deleteVaultEntry,
  encryptVaultEntry,
  listVaultEntries,
  seedDemoVaultEntries,
} from '@/lib/cryptoVault';
import {
  getCorridorCoords,
  type EncryptedVaultRecord,
  type VaultExpiryHours,
  type VaultPlaintextPayload,
} from '@/types/raahi';

const EXPIRIES: Array<{ hours: VaultExpiryHours; key: 'vault.expiry24h' | 'vault.expiry7d' | 'vault.expiry30d' }> = [
  { hours: 24, key: 'vault.expiry24h' },
  { hours: 168, key: 'vault.expiry7d' },
  { hours: 720, key: 'vault.expiry30d' },
];

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result).split(',')[1] ?? '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function countdown(iso: string): string {
  const ms = Date.parse(iso) - Date.now();
  if (ms <= 0) return 'expired';
  const h = Math.floor(ms / 3600000);
  return h >= 48 ? `${Math.floor(h / 24)}d ${h % 24}h left` : `${h}h ${Math.floor((ms % 3600000) / 60000)}m left`;
}

export default function VaultPage() {
  const { activePersona, setActiveVaultRecording, t } = usePersona();
  const [entries, setEntries] = useState<EncryptedVaultRecord[]>([]);
  const [consent, setConsent] = useState(false);
  const [expiry, setExpiry] = useState<VaultExpiryHours>(168);
  const [note, setNote] = useState('');
  const [recording, setRecording] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Record<string, VaultPlaintextPayload>>({});

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const coordsRef = useRef<{ lat: number; lng: number } | null>(null);

  const refresh = useCallback(() => setEntries(listVaultEntries()), []);

  useEffect(() => {
    const kick = window.setTimeout(() => {
      void seedDemoVaultEntries()
        .then((seeded) => setEntries(seeded))
        .catch(() => refresh());
    }, 0);
    const timer = window.setInterval(refresh, 30000);
    return () => {
      window.clearTimeout(kick);
      window.clearInterval(timer);
    };
  }, [refresh]);

  useEffect(
    () => () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    },
    []
  );

  const corridor = activePersona?.home_corridor ?? 'Shivajinagar / COEP';

  const getCoords = (): Promise<{ lat: number; lng: number }> =>
    new Promise((resolve) => {
      const fallback = getCorridorCoords(corridor);
      if (!navigator.geolocation) return resolve(fallback);
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => resolve(fallback),
        { timeout: 4000 }
      );
    });

  const seal = async (audio?: { base64: string; mime: string }) => {
    const coords = coordsRef.current ?? getCorridorCoords(corridor);
    try {
      await encryptVaultEntry(
        {
          note:
            note.trim() ||
            (audio ? 'Encrypted audio capture' : 'Synthetic snapshot (microphone unavailable)'),
          audioBase64: audio?.base64,
          mimeType: audio?.mime,
          lat: coords.lat,
          lng: coords.lng,
          corridor,
          sourceMode: audio ? 'mic' : 'synthetic',
        },
        expiry
      );
      setNote('');
      setStatus('Evidence encrypted with AES-GCM 256 and stored on this device.');
      refresh();
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Encryption failed.');
    }
  };

  const start = async () => {
    if (!consent || recording) return;
    setStatus(null);
    coordsRef.current = await getCoords();

    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      await seal();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        await seal({ base64: await blobToBase64(blob), mime: blob.type });
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      setActiveVaultRecording(true);
    } catch {
      setStatus('Microphone denied — saved an encrypted GPS/time snapshot instead.');
      await seal();
    }
  };

  const stop = () => {
    recorderRef.current?.stop();
    recorderRef.current = null;
    setRecording(false);
    setActiveVaultRecording(false);
  };

  const reveal = async (entry: EncryptedVaultRecord) => {
    if (revealed[entry.id]) {
      setRevealed((prev) => {
        const next = { ...prev };
        delete next[entry.id];
        return next;
      });
      return;
    }
    try {
      const plain = await decryptVaultEntry(entry);
      setRevealed((prev) => ({ ...prev, [entry.id]: plain }));
    } catch {
      setStatus('Could not decrypt this entry.');
    }
  };

  const remove = (id: string) => {
    deleteVaultEntry(id);
    setRevealed((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    refresh();
  };

  const loadDemo = async () => {
    try {
      const seeded = await seedDemoVaultEntries({ force: true });
      setEntries(seeded);
      setStatus('Loaded 2 AES-GCM encrypted Pune demo vault records.');
    } catch {
      setStatus('Could not load demo vault records.');
    }
  };

  return (
    <div className="space-y-4">
      <header className="sense-glass sense-art-rose rounded-[28px] p-4 sm:p-6 space-y-1">
        <h1 className="flex items-center gap-2.5 text-xl sm:text-2xl font-extrabold tracking-tight text-[#1F1B24]">
          <span className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-white/85 text-[#9D174D] shadow-2xs">
            <Lock className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
          </span>
          {t('vault.title')}
        </h1>
        <p className="text-xs sm:text-sm text-[#5C5563]">{t('vault.subtitle')}</p>
      </header>

      <section className="sense-glass-strong space-y-3 rounded-[28px] p-4 sm:p-5">
        <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[#1F1B24]">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-1 accent-[#9D174D]"
          />
          {t('vault.consentLabel')}
        </label>

        <fieldset>
          <legend className="mb-1.5 text-xs font-semibold text-[#6C6474]">{t('vault.expiryLabel')}</legend>
          <div className="flex flex-wrap gap-2">
            {EXPIRIES.map((opt) => (
              <button
                key={opt.hours}
                type="button"
                aria-pressed={expiry === opt.hours}
                onClick={() => setExpiry(opt.hours)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  expiry === opt.hours
                    ? 'bg-[#9D174D] text-white shadow-xs'
                    : 'bg-white/75 border border-white text-[#5C5563] hover:bg-white'
                }`}
              >
                {t(opt.key)}
              </button>
            ))}
          </div>
        </fieldset>

        <label className="block space-y-1 text-xs font-semibold text-[#6C6474]">
          {t('vault.noteLabel')}
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t('vault.notePlaceholder')}
            className="w-full rounded-2xl border border-white bg-white/80 px-3.5 py-2 text-sm font-normal text-[#1F1B24] placeholder:text-[#8E8696] outline-none focus:border-[#E06A5A]"
          />
        </label>

        <div className="flex flex-wrap items-center gap-2">
          {recording ? (
            <button
              type="button"
              onClick={stop}
              className="inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm cursor-pointer"
            >
              <Square className="h-4 w-4" aria-hidden="true" />
              {t('vault.stopRecording')}
            </button>
          ) : (
            <button
              type="button"
              disabled={!consent}
              onClick={() => void start()}
              className="inline-flex items-center gap-2 rounded-full bg-[#9D174D] px-5 py-2.5 text-sm font-bold text-white shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              {t('vault.startRecording')}
            </button>
          )}

          <button
            type="button"
            onClick={() => void loadDemo()}
            className="inline-flex items-center gap-1.5 rounded-full border border-white bg-white/80 px-4 py-2 text-xs font-bold text-[#1F1B24] hover:bg-white shadow-2xs cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#9D174D]" aria-hidden="true" />
            {t('vault.loadDemoBtn')}
          </button>
        </div>

        {status && (
          <p role="status" className="text-xs font-semibold text-[#059669]">
            {status}
          </p>
        )}
      </section>

      <ul className="space-y-3.5">
        {entries.map((entry) => {
          const plain = revealed[entry.id];
          return (
            <li
              key={entry.id}
              data-testid="vault-entry"
              className="sense-glass space-y-2.5 rounded-[24px] p-5"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5563]">
                <ShieldCheck className="h-4 w-4 text-[#059669]" aria-hidden="true" />
                <span className="font-semibold text-[#1F1B24]">{new Date(entry.createdAt).toLocaleString()}</span>
                <span>• {entry.corridor} • {entry.sourceMode}</span>
                <span className="rounded-full bg-amber-50/90 px-2.5 py-0.5 font-bold text-amber-800">
                  {countdown(entry.expiresAt)}
                </span>
              </div>
              <p className="text-[11px] font-semibold text-[#6C6474]">{t('vault.ciphertextLabel')}</p>
              <code className="block break-all rounded-2xl bg-[#1F1B24] p-3 text-[11px] text-emerald-300">
                {entry.cipherBase64.slice(0, 96)}…
              </code>
              {plain && (
                <div className="space-y-1 rounded-2xl bg-emerald-50/90 p-3 text-xs text-emerald-950">
                  <p className="font-semibold">{plain.note}</p>
                  <p>
                    {plain.corridor} • {plain.lat.toFixed(4)}, {plain.lng.toFixed(4)}
                  </p>
                  {plain.audioBase64 && plain.mimeType && (
                    <audio
                      controls
                      src={`data:${plain.mimeType};base64,${plain.audioBase64}`}
                      className="w-full pt-1"
                    />
                  )}
                </div>
              )}
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => void reveal(entry)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-bold text-[#9D174D] shadow-2xs cursor-pointer"
                >
                  <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('vault.decryptButton')}
                </button>
                <button
                  type="button"
                  onClick={() => remove(entry.id)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-4 py-1.5 text-xs font-bold text-red-700 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('vault.deleteButton')}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
