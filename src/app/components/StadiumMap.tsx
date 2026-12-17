import L from 'leaflet';
import { useEffect, useMemo } from 'react';
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet';
import type { Stadium } from '../data/stadiums';
import { sportById } from '../data/sports';
import type { LatLng, Poi } from '../lib/geo';
import { POI_LABEL } from '../lib/geo';

/**
 * OpenStreetMap's standard tiles (worldwide, no key), darkened with a CSS filter (.dark-tiles in
 * index.css) to match the theme. Set VITE_MAP_TILES to a tile URL template to use another provider.
 */
export function DarkTiles() {
  const custom = import.meta.env.VITE_MAP_TILES as string | undefined;
  return (
    <TileLayer
      url={custom || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'}
      className={custom ? undefined : 'dark-tiles'}
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      maxZoom={19}
    />
  );
}

const iconCache = new Map<string, L.DivIcon>();
function stadiumIcon(s: Stadium, active: boolean): L.DivIcon {
  const key = `${s.id}:${active}`;
  let icon = iconCache.get(key);
  if (!icon) {
    const sport = sportById(s.sports[0]);
    icon = L.divIcon({
      className: '',
      html: `<div class="stadium-pin${active ? ' is-active' : ''}" style="background:${sport?.color ?? '#3b82f6'}">${sport?.icon ?? '🏟️'}</div>`,
      iconSize: [34, 34],
      iconAnchor: [17, 17],
    });
    iconCache.set(key, icon);
  }
  return icon;
}

const meIcon = L.divIcon({ className: '', html: '<div class="me-pin"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });
const poiIcons = new Map<string, L.DivIcon>();
function poiIcon(kind: Poi['kind']): L.DivIcon {
  let i = poiIcons.get(kind);
  if (!i) {
    i = L.divIcon({ className: '', html: `<div style="font-size:16px;filter:drop-shadow(0 0 3px #000)">${POI_LABEL[kind].icon}</div>`, iconSize: [20, 20], iconAnchor: [10, 10] });
    poiIcons.set(kind, i);
  }
  return i;
}

function FlyTo({ target, zoom }: { target: LatLng | null; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], zoom, { duration: 1.2 });
  }, [map, target, zoom]);
  return null;
}

function FitTo({ points }: { points: Array<[number, number]> }) {
  const map = useMap();
  const key = points.map((p) => p.join(',')).join(';');
  useEffect(() => {
    if (points.length >= 2) map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);
  return null;
}

export interface StadiumMapProps {
  stadiums: Stadium[];
  activeId?: string | null;
  onSelect?: (s: Stadium) => void;
  me?: LatLng | null;
  extra?: Array<LatLng & { label: string }>;
  flyTo?: LatLng | null;
  flyZoom?: number;
  routeLine?: Array<[number, number]>;
  pois?: Poi[];
  fit?: Array<[number, number]>;
  className?: string;
  center?: [number, number];
  zoom?: number;
}

export function StadiumMap({ stadiums, activeId, onSelect, me, extra = [], flyTo = null, flyZoom = 13, routeLine, pois = [], fit, className = '', center = [25, 10], zoom = 2 }: StadiumMapProps) {
  const extraIcon = useMemo(() => L.divIcon({ className: '', html: '<div class="stadium-pin" style="background:#64748b">📍</div>', iconSize: [34, 34], iconAnchor: [17, 17] }), []);
  return (
    <MapContainer center={center} zoom={zoom} minZoom={2} worldCopyJump className={className} scrollWheelZoom>
      <DarkTiles />
      {routeLine && routeLine.length > 1 && (
        <>
          <Polyline positions={routeLine} pathOptions={{ color: '#8b5cf6', weight: 9, opacity: 0.35 }} />
          <Polyline positions={routeLine} pathOptions={{ color: '#22d3ee', weight: 4 }} />
        </>
      )}
      {pois.map((p) => (
        <Marker key={p.id} position={[p.lat, p.lng]} icon={poiIcon(p.kind)}>
          <Tooltip>{p.name}</Tooltip>
        </Marker>
      ))}
      {stadiums.map((s) => (
        <Marker
          key={s.id}
          position={[s.lat, s.lng]}
          icon={stadiumIcon(s, s.id === activeId)}
          zIndexOffset={s.id === activeId ? 1000 : 0}
          eventHandlers={{ click: () => onSelect?.(s) }}
          keyboard
          title={s.name}
        >
          <Tooltip direction="top" offset={[0, -16]}>
            <strong>{s.name}</strong>
            <br />
            {s.city}, {s.country}
          </Tooltip>
        </Marker>
      ))}
      {extra.map((p, i) => (
        <Marker key={`x${i}`} position={[p.lat, p.lng]} icon={extraIcon}>
          <Tooltip>{p.label}</Tooltip>
        </Marker>
      ))}
      {me && (
        <Marker position={[me.lat, me.lng]} icon={meIcon}>
          <Tooltip>You are here</Tooltip>
        </Marker>
      )}
      <FlyTo target={flyTo} zoom={flyZoom} />
      {fit && <FitTo points={fit} />}
    </MapContainer>
  );
}
