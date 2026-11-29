'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Lock, Mic, ShieldCheck, Square, Trash2, Unlock } from 'lucide-react';
import { usePersona } from '@/context/PersonaContext';
import {
  decryptVaultEntry,
  deleteVaultEntry,
  encryptVaultEntry,
  listVaultEntries,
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
  const [recording, setRecording] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Record<string, VaultPlaintextPayload>>({});

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const coordsRef = useRef<{ lat: number; lng: number } | null>(null);

  const refresh = useCallback(() => setEntries(listVaultEntries()), []);

  useEffect(() => {
    const kick = window.setTimeout(refresh, 0);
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
          note: audio ? 'Encrypted audio capture' : 'Synthetic snapshot (microphone unavailable)',
          audioBase64: audio?.base64,
          mimeType: audio?.mime,
          lat: coords.lat,
          lng: coords.lng,
          corridor,
          sourceMode: audio ? 'mic' : 'synthetic',
        },
        expiry
      );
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
      setStatus('Microphone denied â€” saved an encrypted GPS/time snapshot instead.');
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

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-[#9D174D]">
          <Lock className="h-6 w-6" aria-hidden="true" />
          {t('vault.title')}
        </h1>
        <p className="text-sm text-[#6B5B65]">{t('vault.subtitle')}</p>
      </header>

      <section className="space-y-3 rounded-2xl border border-[#F3E4DC] bg-white p-4">
        <label className="flex cursor-pointer items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5 accent-[#9D174D]"
          />
          {t('vault.consentLabel')}
        </label>

        <fieldset>
          <legend className="mb-1 text-xs font-semibold text-[#6B5B65]">{t('vault.expiryLabel')}</legend>
          <div className="flex gap-2">
            {EXPIRIES.map((opt) => (
              <button
                key={opt.hours}
                type="button"
                aria-pressed={expiry === opt.hours}
                onClick={() => setExpiry(opt.hours)}
                className={`rounded-full border px-3 py-1 text-xs font-bold ${
                  expiry === opt.hours
                    ? 'border-[#9D174D] bg-[#9D174D] text-white'
                    : 'border-[#F3E4DC] text-[#6B5B65]'
                }`}
              >
                {t(opt.key)}
              </button>
            ))}
          </div>
        </fieldset>

        {recording ? (
          <button
            type="button"
            onClick={stop}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white"
          >
            <Square className="h-4 w-4" aria-hidden="true" />
            {t('vault.stopRecording')}
          </button>
        ) : (
          <button
            type="button"
            disabled={!consent}
            onClick={() => void start()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#9D174D] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
            {t('vault.startRecording')}
          </button>
        )}
        {status && (
          <p role="status" className="text-xs font-semibold text-[#059669]">
            {status}
          </p>
        )}
      </section>

      <ul className="space-y-3">
        {entries.map((entry) => {
          const plain = revealed[entry.id];
          return (
            <li
              key={entry.id}
              data-testid="vault-entry"
              className="space-y-2 rounded-2xl border border-[#F3E4DC] bg-white p-4"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B5B65]">
                <ShieldCheck className="h-4 w-4 text-[#059669]" aria-hidden="true" />
                <span className="font-semibold">{new Date(entry.createdAt).toLocaleString()}</span>
                <span>â€¢ {entry.sourceMode}</span>
                <span className="rounded-full bg-amber-50 px-2 py-0.5 font-bold text-amber-800">
                  {countdown(entry.expiresAt)}
                </span>
              </div>
              <p className="text-[11px] font-semibold text-[#6B5B65]">{t('vault.ciphertextLabel')}</p>
              <code className="block break-all rounded-lg bg-[#1F1720] p-2 text-[11px] text-emerald-300">
                {entry.cipherBase64.slice(0, 96)}â€¦
              </code>
              {plain && (
                <div className="space-y-1 rounded-lg bg-emerald-50 p-2 text-xs text-emerald-900">
                  <p>{plain.note}</p>
                  <p>
                    {plain.corridor} â€¢ {plain.lat.toFixed(4)}, {plain.lng.toFixed(4)}
                  </p>
                  {plain.audioBase64 && plain.mimeType && (
                    <audio
                      controls
                      src={`data:${plain.mimeType};base64,${plain.audioBase64}`}
                      className="w-full"
                    />
                  )}
                </div>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void reveal(entry)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#9D174D] px-3 py-1.5 text-xs font-bold text-[#9D174D]"
                >
                  <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('vault.decryptButton')}
                </button>
                <button
                  type="button"
                  onClick={() => remove(entry.id)}
                  className="inline-flex items-center gap-1 rounded-xl border border-red-300 px-3 py-1.5 text-xs font-bold text-red-700"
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
