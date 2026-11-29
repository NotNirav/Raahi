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

function badge(color: string, glyph: string, size = 30): L.DivIcon {
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};color:#fff;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:700;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)">${glyph}</div>`,
  });
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function hoursLeft(iso: string): number {
  return Math.max(0, Math.round((Date.parse(iso) - Date.now()) / 3600000));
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
  const onPickRef = useRef(onPick);

  useEffect(() => {
    onPickRef.current = onPick;
  }, [onPick]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current).setView([center.lat, center.lng], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
    map.on('click', (e: L.LeafletMouseEvent) => {
      onPickRef.current({ lat: e.latlng.lat, lng: e.latlng.lng });
    });
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    mapRef.current?.flyTo([center.lat, center.lng], 14, { duration: 0.8 });
  }, [center.lat, center.lng]);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    layer.clearLayers();

    havens.forEach((h) => {
      L.marker([h.lat, h.lng], { icon: badge('#059669', '&#9935;', 32) })
        .bindPopup(
          `<strong>${escapeHtml(h.name)}</strong><br/>24/7 Safe Haven &bull; ${escapeHtml(h.haven_type)}<br/>${escapeHtml(h.phone)}`
        )
        .addTo(layer);
    });

    hazards.forEach((hz) => {
      const dimmed =
        (preference === 'well_lit' && hz.category !== 'lighting') ||
        (preference === 'accessible_transit' && hz.category !== 'transit' && hz.category !== 'footpath') ||
        (preference === 'active_crowd' && hz.category !== 'crowd' && hz.category !== 'harassment');
      L.marker([hz.lat, hz.lng], {
        icon: badge(HAZARD_COLORS[hz.category] ?? '#D97706', '!', dimmed ? 22 : 30),
        opacity: dimmed ? 0.45 : 1,
      })
        .bindPopup(
          `<strong>${escapeHtml(hz.category)}</strong> (severity ${hz.severity}/5)<br/>${escapeHtml(hz.description)}<br/><em>Expires in ~${hoursLeft(hz.expires_at)}h</em>`
        )
        .addTo(layer);
    });

    if (picked) {
      L.marker([picked.lat, picked.lng], { icon: badge('#9D174D', '+', 28) }).addTo(layer);
    }
  }, [havens, hazards, preference, picked]);

  return (
    <div
      ref={containerRef}
      data-testid="safety-map"
      className="h-[65vh] w-full overflow-hidden rounded-2xl border border-[#F3E4DC]"
    />
  );
}
