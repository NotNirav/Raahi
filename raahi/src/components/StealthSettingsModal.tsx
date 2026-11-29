'use client';

import React, { useEffect, useState } from 'react';
import { EyeOff, KeyRound, ShieldAlert, X } from 'lucide-react';
import {
  DISGUISE_NAME,
  hashPin,
  loadStealth,
  saveStealth,
  type StealthSettings,
} from '@/lib/stealth';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function StealthSettingsModal({ open, onClose }: Props) {
  const [settings, setSettings] = useState<StealthSettings>(() => loadStealth());
  const [pin, setPin] = useState('');
  const [duress, setDuress] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      setSettings(loadStealth());
      setPin('');
      setDuress('');
      setMsg(null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open]);

  if (!open) return null;

  const update = (patch: Partial<StealthSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveStealth(next);
  };

  const savePins = async () => {
    setMsg(null);
    if (pin && !/^\d{4,8}$/.test(pin)) {
      setMsg('Unlock PIN must be 4 to 8 digits.');
      return;
    }
    if (duress && !/^\d{4,8}$/.test(duress)) {
      setMsg('Duress PIN must be 4 to 8 digits.');
      return;
    }
    if (pin && duress && pin === duress) {
      setMsg('Duress PIN must differ from the unlock PIN.');
      return;
    }
    const next: StealthSettings = {
      ...settings,
      pinHash: pin ? await hashPin(pin) : settings.pinHash,
      duressHash: duress ? await hashPin(duress) : settings.duressHash,
    };
    setSettings(next);
    saveStealth(next);
    setPin('');
    setDuress('');
    setMsg('PINs saved on this device.');
  };

  const clearPins = () => {
    update({ pinHash: null, duressHash: null });
    setMsg('PINs removed.');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Stealth settings"
      data-testid="stealth-settings"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#1F1B24]/45 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[28px] border border-white bg-[#F4F0F6] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#1F1B24]">
              <EyeOff className="h-5 w-5 text-[#9D174D]" aria-hidden="true" />
              Stealth Mode
            </h2>
            <p className="mt-1 text-xs text-[#5C5563]">
              Make Raahi look like an ordinary notes app, even if someone picks up your phone.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close stealth settings"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-2xs cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-white/80 p-4">
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={(e) => update({ enabled: e.target.checked })}
              className="mt-1 accent-[#9D174D]"
            />
            <span>
              <span className="block text-sm font-bold text-[#1F1B24]">Disguise the whole app</span>
              <span className="block text-xs text-[#5C5563]">
                Tab title, icon and installed app name become &quot;{DISGUISE_NAME}&quot;, and the app always opens
                as a notes workspace. Install it to your home screen <em>after</em> turning this on.
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-white/80 p-4">
            <input
              type="checkbox"
              checked={settings.autoHide}
              onChange={(e) => update({ autoHide: e.target.checked })}
              className="mt-1 accent-[#9D174D]"
            />
            <span>
              <span className="block text-sm font-bold text-[#1F1B24]">Auto-hide when I switch away</span>
              <span className="block text-xs text-[#5C5563]">
                The moment the tab or app goes to the background, the notes disguise covers Raahi.
              </span>
            </span>
          </label>

          <div className="rounded-2xl bg-white/80 p-4 space-y-3">
            <p className="flex items-center gap-2 text-sm font-bold text-[#1F1B24]">
              <KeyRound className="h-4 w-4 text-[#9D174D]" aria-hidden="true" />
              Calculator PIN unlock
            </p>
            <p className="text-xs text-[#5C5563]">
              With a PIN set, the disguise has no exit button and Esc x2 only hides. Type your PIN into the
              calculator and press <strong>=</strong> to reveal Raahi.
              {settings.pinHash ? ' (A PIN is currently set.)' : ' (No PIN set yet.)'}
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="text-[11px] font-semibold text-[#6C6474]">
                Unlock PIN
                <input
                  type="password"
                  inputMode="numeric"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="4-8 digits"
                  className="mt-1 w-full rounded-xl border border-white bg-white px-3 py-2 text-xs outline-none focus:border-[#9D174D]"
                />
              </label>
              <label className="text-[11px] font-semibold text-[#6C6474]">
                Duress PIN (silent SOS)
                <input
                  type="password"
                  inputMode="numeric"
                  value={duress}
                  onChange={(e) => setDuress(e.target.value.replace(/\D/g, ''))}
                  placeholder="4-8 digits"
                  className="mt-1 w-full rounded-xl border border-white bg-white px-3 py-2 text-xs outline-none focus:border-[#9D174D]"
                />
              </label>
            </div>
            <p className="flex items-start gap-1.5 text-[11px] text-[#7C2D12]">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              If someone forces you to unlock, type the duress PIN: the calculator just shows a normal answer
              while Raahi quietly sends an SOS with your location.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void savePins()}
                className="rounded-full bg-[#9D174D] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Save PINs
              </button>
              <button
                type="button"
                onClick={clearPins}
                className="rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-bold text-[#3D3744] cursor-pointer"
              >
                Remove PINs
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-white/60 p-4 text-[11px] leading-relaxed text-[#5C5563]">
            <p className="font-bold text-[#1F1B24]">Quick hide shortcuts</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              <li>Keyboard: press Esc twice.</li>
              <li>Phone: tap the top-left corner of the screen three times quickly.</li>
              <li>Header: the Study Notes button.</li>
            </ul>
          </div>

          {msg && (
            <p role="status" className="text-xs font-semibold text-[#0F766E]">
              {msg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
