'use client';

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useRef } from 'react';
import { getMemberCode } from '@/lib/memberId';
import type { PodLocation, Profile, SafeHaven } from '@/types/raahi';

interface Props {
  center: { lat: number; lng: number };
  locations: PodLocation[];
  profiles: Profile[];
  havens: SafeHaven[];
  activeUserId?: string;
  meetingPoint?: string | null;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidLatLng(lat: unknown, lng: unknown): lat is number {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

const HAVEN_SHIELD_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>';

const MEETING_FLAG_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/></svg>';

function makeMemberPin(initials: string, isSelf: boolean, isLive: boolean): L.DivIcon {
  const bg = isSelf ? '#9D174D' : isLive ? '#0D9488' : '#6C6474';
  const ring = isLive
    ? `<span style="position:absolute;inset:-5px;border-radius:9999px;border:2px solid ${bg};opacity:0.45;animation:ping 1.8s cubic-bezier(0,0,0.2,1) infinite;"></span>`
    : '';
  return L.divIcon({
    className: 'leaflet-div-icon',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    html: `<div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">${ring}<div style="position:relative;width:34px;height:34px;border-radius:9999px;background:${bg};color:#fff;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;letter-spacing:0.02em;border:2.5px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,.3);line-height:1;">${escapeHtml(initials)}</div></div>`,
  });
}

function makeSimpleIcon(color: string, svgHtml: string, size = 26): L.DivIcon {
  return L.divIcon({
    className: 'leaflet-div-icon',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};color:#fff;display:flex;align-items:center;justify-content:center;line-height:0;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3)">${svgHtml}</div>`,
  });
}

export function PodLiveMapClient({
  center,
  locations,
  profiles,
  havens,
  activeUserId,
  meetingPoint,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, { zoomControl: true }).setView(
      [center.lat, center.lng],
      14
    );
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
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
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();

    const profileMap = new Map(profiles.map((p) => [p.id, p]));
    const boundsPoints: L.LatLngExpression[] = [];

    if (isValidLatLng(center.lat, center.lng)) {
      boundsPoints.push([center.lat, center.lng]);
      L.marker([center.lat, center.lng], {
        icon: makeSimpleIcon('#4F46E5', MEETING_FLAG_SVG, 28),
      })
        .bindPopup(
          `<strong>Pod Meeting Point</strong><br/>${escapeHtml(meetingPoint ?? 'Corridor centre')}`
        )
        .addTo(layer);
    }

    havens.slice(0, 8).forEach((hv) => {
      if (!isValidLatLng(hv.lat, hv.lng)) return;
      L.marker([hv.lat, hv.lng], {
        icon: makeSimpleIcon('#059669', HAVEN_SHIELD_SVG, 24),
        opacity: 0.85,
      })
        .bindPopup(`<strong>${escapeHtml(hv.name)}</strong><br/>${escapeHtml(hv.haven_type)}`)
        .addTo(layer);
    });

    locations.forEach((loc) => {
      if (!isValidLatLng(loc.lat, loc.lng)) return;
      boundsPoints.push([loc.lat, loc.lng]);
      const prof = profileMap.get(loc.user_id);
      const code = prof ? getMemberCode(prof) : `RAAHI-${loc.user_id.slice(0, 4).toUpperCase()}`;
      const name = prof?.display_name ?? 'Pod Member';
      const initials = name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? '')
        .join('') || 'RM';
      const isSelf = loc.user_id === activeUserId;
      const updatedTime = new Date(loc.updated_at).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });

      L.marker([loc.lat, loc.lng], {
        icon: makeMemberPin(initials, isSelf, loc.is_live),
        zIndexOffset: isSelf ? 500 : 250,
      })
        .bindPopup(
          `<strong>${escapeHtml(name)}</strong> (${escapeHtml(code)})${isSelf ? ' • <em>You</em>' : ''}<br/>` +
            `${escapeHtml(loc.status_note || 'Sharing live location')}<br/>` +
            `<em>${loc.is_live ? 'LIVE' : 'Pinned'} • Updated ${escapeHtml(updatedTime)}</em>`
        )
        .addTo(layer);
    });

    if (boundsPoints.length >= 2) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: 15 });
    } else if (boundsPoints.length === 1) {
      map.setView(boundsPoints[0], 14);
    }
    window.setTimeout(() => map.invalidateSize(), 60);
  }, [center.lat, center.lng, locations, profiles, havens, activeUserId, meetingPoint]);

  return (
    <div
      ref={containerRef}
      data-testid="pod-live-map"
      className="h-[340px] w-full overflow-hidden rounded-[20px] border border-white/80"
    />
  );
}
