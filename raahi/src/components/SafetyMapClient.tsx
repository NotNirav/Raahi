'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { HazardReport, RoutePreference, SafeHaven } from '@/types/raahi';

export interface SafetyMapClientProps {
  havens: SafeHaven[];
  hazards: HazardReport[];
  center: { lat: number; lng: number };
  preference: RoutePreference | null;
  picked: { lat: number; lng: number } | null;
  onPick: (point: { lat: number; lng: number }) => void;
}

const HAZARD_COLORS: Record<string, string> = {
  lighting: '#D97706',
  harassment: '#DC2626',
  footpath: '#D97706',
  transit: '#B45309',
  crowd: '#2563EB',
};

function badge(color: string, svgHtml: string, size = 30): L.DivIcon {
  return L.divIcon({
    className: 'leaflet-div-icon',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};color:#fff;display:flex;align-items:center;justify-content:center;line-height:0;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)">${svgHtml}</div>`,
  });
}

const SAFE_HAVEN_SHIELD_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>';

const POSITIVE_CHECK_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

const HAZARD_ALERT_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 9v4"/><path d="M12 17h.01"/></svg>';

const PICKED_PIN_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"/><path d="M5 12h14"/></svg>';

function isValidLatLng(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function hoursLeft(iso: string): number {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 0;
  return Math.max(0, Math.round((ts - Date.now()) / 3600000));
}

export default function SafetyMapClient({
  havens,
  hazards,
  center,
  preference,
  picked,
  onPick,
}: SafetyMapClientProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const prevCenterRef = useRef<{ lat: number; lng: number } | null>(null);
  const onPickRef = useRef(onPick);

  useEffect(() => {
    onPickRef.current = onPick;
  }, [onPick]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const initialLatLng: [number, number] = isValidLatLng(center.lat, center.lng)
      ? [center.lat, center.lng]
      : [18.5293, 73.8565];
    const map = L.map(containerRef.current).setView(initialLatLng, 14);
    prevCenterRef.current = { lat: center.lat, lng: center.lng };
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
    map.on('click', (e: L.LeafletMouseEvent) => {
      onPickRef.current({ lat: e.latlng.lat, lng: e.latlng.lng });
    });
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);
    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const prev = prevCenterRef.current;
    if (prev && prev.lat === center.lat && prev.lng === center.lng) {
      return;
    }
    prevCenterRef.current = { lat: center.lat, lng: center.lng };
    if (!isValidLatLng(center.lat, center.lng)) return;
    mapRef.current?.flyTo([center.lat, center.lng], 14, { duration: 0.8 });
  }, [center.lat, center.lng]);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    layer.clearLayers();

    havens.forEach((h) => {
      if (!isValidLatLng(h.lat, h.lng)) return;
      L.marker([h.lat, h.lng], { icon: badge('#059669', SAFE_HAVEN_SHIELD_SVG, 32) })
        .bindPopup(
          `<strong>${escapeHtml(h.name)}</strong><br/>24/7 Safe Haven &bull; ${escapeHtml(h.haven_type)}<br/><a href="tel:${escapeHtml(h.phone)}" style="color:#9D174D;font-weight:700;text-decoration:underline">${escapeHtml(h.phone)}</a>`
        )
        .addTo(layer);
    });

    hazards.forEach((hz) => {
      if (!isValidLatLng(hz.lat, hz.lng)) return;
      const isPositive = hz.severity <= 2 || /^positive\b/i.test(hz.description);
      const dimmed =
        (preference === 'well_lit' && hz.category !== 'lighting') ||
        (preference === 'accessible_transit' && hz.category !== 'transit' && hz.category !== 'footpath') ||
        (preference === 'active_crowd' && hz.category !== 'crowd' && hz.category !== 'harassment');
      const safeSeverity = Math.min(5, Math.max(1, Math.round(Number(hz.severity) || 3)));
      const color = isPositive ? '#0284C7' : (HAZARD_COLORS[hz.category] ?? '#D97706');
      const iconSvg = isPositive ? POSITIVE_CHECK_SVG : HAZARD_ALERT_SVG;
      L.marker([hz.lat, hz.lng], {
        icon: badge(color, iconSvg, dimmed ? 24 : 30),
        opacity: dimmed ? 0.45 : 1,
      })
        .bindPopup(
          `<strong>${escapeHtml(hz.category)}</strong> (${isPositive ? 'positive condition' : `severity ${safeSeverity}/5`})<br/>${escapeHtml(hz.description)}<br/><em>Expires in ~${hoursLeft(hz.expires_at)}h</em>`
        )
        .addTo(layer);
    });

    if (picked && isValidLatLng(picked.lat, picked.lng)) {
      L.marker([picked.lat, picked.lng], { icon: badge('#9D174D', PICKED_PIN_SVG, 28) }).addTo(layer);
    }
  }, [havens, hazards, preference, picked]);

  return (
    <div
      ref={containerRef}
      data-testid="safety-map"
      className="h-[65vh] w-full overflow-hidden rounded-[22px] border border-white/80"
    />
  );
}
