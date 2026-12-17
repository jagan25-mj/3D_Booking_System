import { fetchJson } from './fetchJson';
import type { LatLng } from './geo';

/** Current weather and a 3-day outlook from Open-Meteo (no key needed). */
export interface Weather {
  tempC: number;
  code: number;
  windKmh: number;
  days: Array<{ date: string; max: number; min: number; code: number; rainPct: number }>;
}

export async function weather(p: LatLng): Promise<Weather> {
  const r = await fetchJson<{
    current: { temperature_2m: number; weather_code: number; wind_speed_10m: number };
    daily: { time: string[]; temperature_2m_max: number[]; temperature_2m_min: number[]; weather_code: number[]; precipitation_probability_max: number[] };
  }>(
    `https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lng}&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max&forecast_days=3&timezone=auto`,
    { ttlMs: 30 * 60_000 },
  );
  return {
    tempC: r.current.temperature_2m,
    code: r.current.weather_code,
    windKmh: r.current.wind_speed_10m,
    days: r.daily.time.map((date, i) => ({
      date,
      max: r.daily.temperature_2m_max[i],
      min: r.daily.temperature_2m_min[i],
      code: r.daily.weather_code[i],
      rainPct: r.daily.precipitation_probability_max[i] ?? 0,
    })),
  };
}

export function weatherIcon(code: number): { icon: string; text: string } {
  if (code === 0) return { icon: '☀️', text: 'Clear' };
  if (code <= 2) return { icon: '🌤️', text: 'Partly cloudy' };
  if (code === 3) return { icon: '☁️', text: 'Overcast' };
  if (code <= 48) return { icon: '🌫️', text: 'Fog' };
  if (code <= 57) return { icon: '🌦️', text: 'Drizzle' };
  if (code <= 67) return { icon: '🌧️', text: 'Rain' };
  if (code <= 77) return { icon: '🌨️', text: 'Snow' };
  if (code <= 82) return { icon: '🌧️', text: 'Showers' };
  if (code <= 86) return { icon: '🌨️', text: 'Snow showers' };
  return { icon: '⛈️', text: 'Thunderstorm' };
}
