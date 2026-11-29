'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BellRing, ChevronDown, ChevronUp, Copy, ShieldAlert, Users, X } from 'lucide-react';
import { usePersona } from '@/context/PersonaContext';
import { raahiDb, subscribeTable } from '@/lib/supabase';
import {
  getCorridorCoords,
  type SosAlert,
  type SosAlertType,
  type SosDispatchResponse,
  type SosResponder,
} from '@/types/raahi';

const COUNTDOWN_SECONDS = 5;
const ALERT_WINDOW_MS = 30 * 60 * 1000;

function currentPosition(corridor: string): Promise<{ lat: number; lng: number }> {
  const fallback = getCorridorCoords(corridor);
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return resolve(fallback);
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve(fallback),
      { timeout: 2500 }
    );
  });
}

export function FloatingSOS() {
  const { t, activePersona } = usePersona();
  const [notice, setNotice] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [myAlertId, setMyAlertId] = useState<string | null>(null);
  const [alerts, setAlerts] = useState<SosAlert[]>([]);
  const [responders, setResponders] = useState<SosResponder[]>([]);
  const [copied, setCopied] = useState(false);
  const [cardMinimized, setCardMinimized] = useState(false);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const firedRef = useRef(false);

  const personaId = activePersona?.id ?? null;

  const load = useCallback(async () => {
    try {
      const [a, r] = await Promise.all([
        raahiDb.getSosAlerts({ status: 'active' }),
        raahiDb.getSosResponders(),
      ]);
      setAlerts(a.filter((al) => Date.now() - Date.parse(al.created_at) < ALERT_WINDOW_MS));
      setResponders(r);
    } catch {
      // keep previous state
    }
  }, []);

  useEffect(() => {
    const kick = window.setTimeout(() => void load(), 0);
    const offA = subscribeTable('sos_alerts', () => void load());
    const offR = subscribeTable('sos_responders', () => void load());
    return () => {
      window.clearTimeout(kick);
      offA();
      offR();
    };
  }, [load]);

  const fireRedSos = useCallback(async () => {
    if (!activePersona) return;
    setNotice(null);
    const pos = await currentPosition(activePersona.home_corridor);
    try {
      const alert = await raahiDb.createSosAlert({
        user_id: activePersona.id,
        alert_type: 'red_sos',
        lat: pos.lat,
        lng: pos.lng,
        corridor: activePersona.home_corridor,
      });
      setMyAlertId(alert.id);
      await load();
      const res = await fetch('/api/sos/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alertId: alert.id,
          userId: activePersona.id,
          alertType: 'red_sos',
          corridor: activePersona.home_corridor,
          lat: pos.lat,
          lng: pos.lng,
          trustedPhone: activePersona.trusted_contact_phone,
        }),
      });
      const dispatch = (await res.json()) as SosDispatchResponse;
      await raahiDb.updateSosAlert(alert.id, {
        police_dispatch_id: dispatch.cadTicketId,
        police_eta_mins: dispatch.policeEtaMins,
        sms_fallback_text: dispatch.smsFallbackText,
      });
      await load();
    } catch {
      setNotice('SOS saved locally but dispatch could not complete — use the 2G SMS fallback or call 112.');
    }
  }, [activePersona, load]);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      if (!firedRef.current) {
        firedRef.current = true;
        const id = window.setTimeout(() => {
          setCountdown(null);
          void fireRedSos();
        }, 0);
        return () => window.clearTimeout(id);
      }
      return;
    }
    const id = window.setTimeout(() => setCountdown((c) => (c === null ? c : c - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [countdown, fireRedSos]);

  const startRed = () => {
    if (!activePersona || countdown !== null || myAlertId) return;
    setNotice(null);
    firedRef.current = false;
    setCountdown(COUNTDOWN_SECONDS);
  };

  const cancelCountdown = () => {
    firedRef.current = true;
    setCountdown(null);
    setNotice('SOS cancelled — no alert was sent.');
  };

  const sendYellow = async () => {
    if (!activePersona) return;
    const pos = await currentPosition(activePersona.home_corridor);
    try {
      const type: SosAlertType = 'yellow_ping';
      await raahiDb.createSosAlert({
        user_id: activePersona.id,
        alert_type: type,
        lat: pos.lat,
        lng: pos.lng,
        corridor: activePersona.home_corridor,
      });
      setNotice('Yellow Ping sent — nearby verified peers have been notified (no police dispatch).');
      await load();
    } catch {
      setNotice('Could not send Yellow Ping. Please try again.');
    }
  };

  const resolveMine = async () => {
    if (!myAlertId) return;
    try {
      await raahiDb.updateSosAlert(myAlertId, { status: 'resolved' });
    } catch {
      // ignore
    }
    setMyAlertId(null);
    await load();
  };

  const respond = async (alert: SosAlert) => {
    if (!activePersona) return;
    try {
      await raahiDb.addSosResponder({
        alert_id: alert.id,
        responder_id: activePersona.id,
        responder_name: activePersona.display_name,
        eta_mins: 3,
      });
      await load();
    } catch {
      setNotice('Could not register your response.');
    }
  };

  const copySms = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setNotice(text);
    }
  };

  const myAlert = alerts.find((a) => a.id === myAlertId) ?? null;
  const myResponders = responders.filter((r) => r.alert_id === myAlertId);
  const isTier2 = (activePersona?.trust_tier ?? 1) >= 2;

  const incoming =
    isTier2 && personaId
      ? alerts.filter(
          (a) =>
            a.user_id !== personaId &&
            a.status === 'active' &&
            !dismissed.includes(a.id)
        )
      : [];

  return (
    <>
      {incoming.length > 0 && (
        <div className="fixed inset-x-3 top-20 z-50 mx-auto flex max-w-lg flex-col gap-2">
          {incoming.slice(0, 2).map((a) => {
            const joined = responders.some(
              (r) => r.alert_id === a.id && r.responder_id === personaId
            );
            return (
              <div
                key={a.id}
                role="alert"
                data-testid="responder-banner"
                className={`sense-glass-strong rounded-[24px] border-2 p-4 shadow-xl ${
                  a.alert_type === 'red_sos'
                    ? 'border-red-500/80 bg-red-50/90'
                    : 'border-amber-400/80 bg-amber-50/90'
                }`}
              >
                <div className="flex items-start gap-2">
                  <div className="flex-1 space-y-1 text-xs text-[#1F1B24]">
                    <p className="text-sm font-extrabold">
                      {t('sos.responderBannerTitle')} —{' '}
                      {a.alert_type === 'red_sos' ? t('sos.redButton') : t('sos.yellowButton')}
                    </p>
                    <p>
                      {a.corridor} • {a.lat.toFixed(4)}, {a.lng.toFixed(4)}
                    </p>
                    {a.police_dispatch_id && (
                      <p className="font-semibold">
                        {t('sos.cadTicketLabel')}: {a.police_dispatch_id} • {t('sos.etaLabel')}:{' '}
                        {a.police_eta_mins}m
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label="Dismiss alert"
                    onClick={() => setDismissed((d) => [...d, a.id])}
                    className="rounded-full p-1 text-[#6C6474] hover:bg-white/60"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <button
                  type="button"
                  disabled={joined}
                  onClick={() => void respond(a)}
                  className="mt-2.5 w-full rounded-full bg-[#059669] px-4 py-2 text-xs font-bold text-white shadow-xs disabled:opacity-60 cursor-pointer"
                >
                  {joined ? `${t('sos.peersEnRouteLabel')} ✓` : t('sos.onMyWayButton')}
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div className="fixed bottom-16 right-3 left-3 sm:left-auto z-40 flex flex-col items-end gap-1.5 md:bottom-6 md:right-6 pointer-events-none">
        {countdown !== null && (
          <div
            role="alertdialog"
            data-testid="sos-countdown"
            className="pointer-events-auto sense-glass-strong w-64 space-y-2.5 rounded-[26px] border-2 border-red-500 p-4 text-center shadow-2xl"
          >
            <p className="text-4xl font-extrabold text-red-600">{Math.max(countdown, 0)}</p>
            <p className="text-xs font-semibold text-[#1F1B24]">
              {t('sos.redButton')} — dispatching in {Math.max(countdown, 0)}s
            </p>
            <button
              type="button"
              onClick={cancelCountdown}
              className="w-full rounded-full bg-[#1F1B24] px-4 py-2 text-xs font-bold text-white cursor-pointer"
            >
              {t('sos.cancelCountdown')}
            </button>
          </div>
        )}

        {myAlert && myAlert.alert_type === 'red_sos' && (
          <div
            data-testid="dispatch-card"
            className="pointer-events-auto sense-glass-strong w-full sm:w-80 space-y-1 rounded-[20px] border-2 border-red-500 p-2.5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-red-700">{t('sos.dispatchCardTitle')}</p>
              <button
                type="button"
                aria-label={cardMinimized ? 'Expand SOS card' : 'Minimize SOS card'}
                onClick={() => setCardMinimized((v) => !v)}
                className="rounded-full p-0.5 text-[#6C6474] hover:bg-white/70 cursor-pointer"
              >
                {cardMinimized ? (
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
            {!cardMinimized && (
              <>
                {myAlert.police_dispatch_id ? (
                  <div className="space-y-1 text-[11px] text-[#1F1B24]">
                    <p className="truncate">
                      <strong>{t('sos.cadTicketLabel')}:</strong> {myAlert.police_dispatch_id} •{' '}
                      <strong>{t('sos.etaLabel')}:</strong> {myAlert.police_eta_mins}m
                    </p>
                    {myAlert.sms_fallback_text && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <code className="w-full truncate rounded-lg bg-[#1F1B24] px-2 py-1 text-[10px] text-emerald-300">
                          {myAlert.sms_fallback_text}
                        </code>
                        <button
                          type="button"
                          onClick={() => void copySms(myAlert.sms_fallback_text as string)}
                          className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#9D174D] shadow-2xs cursor-pointer"
                        >
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          {copied ? 'Copied' : t('sos.copySmsButton')}
                        </button>
                        <a
                          href={`sms:${encodeURIComponent(activePersona?.trusted_contact_phone || '+91112')}?body=${encodeURIComponent(myAlert.sms_fallback_text)}`}
                          className="inline-flex items-center gap-1 rounded-full bg-[#1F1B24] px-2.5 py-0.5 text-[11px] font-bold text-white shadow-2xs"
                        >
                          Send 2G SMS
                        </a>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-[#6C6474]">Contacting police dispatch…</p>
                )}
              </>
            )}
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <p
                data-testid="peers-en-route"
                className="flex items-center gap-1 text-[11px] font-bold text-[#059669] truncate"
              >
                <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {myResponders.length} {t('sos.peersEnRouteLabel')}
                  {myResponders.length > 0 && ` — ${myResponders.map((r) => r.responder_name).join(', ')}`}
                </span>
              </p>
              <button
                type="button"
                onClick={() => void resolveMine()}
                className="shrink-0 rounded-full bg-[#059669] px-3 py-1 text-[11px] font-bold text-white cursor-pointer"
              >
                {t('sos.resolveButton')}
              </button>
            </div>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="pointer-events-auto sense-glass-strong flex max-w-xs items-start gap-2 rounded-2xl px-3.5 py-2.5 text-xs text-[#1F1B24] shadow-lg"
          >
            <span className="flex-1 leading-relaxed">{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Close SOS notice"
              className="cursor-pointer rounded-full p-0.5 text-[#6C6474] hover:bg-white/60"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {!(myAlert && myAlert.alert_type === 'red_sos') && (
          <div className="pointer-events-auto flex items-center gap-2 rounded-full sense-glass p-1.5 shadow-xl">
            <button
              type="button"
              onClick={() => void sendYellow()}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-full bg-[#D97706] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-amber-700 sm:text-sm"
            >
              <BellRing className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('sos.yellowButton')}</span>
            </button>
            <button
              type="button"
              onClick={startRed}
              className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-full bg-[#DC2626] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:bg-red-700 sm:text-sm"
            >
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('sos.redButton')}</span>
            </button>
          </div>
        )}
      </div>
    </>
  );
}

export default FloatingSOS;
