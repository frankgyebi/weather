/**
 * Open-Meteo client — real data, no API key, CORS enabled.
 *   Geocoding: https://geocoding-api.open-meteo.com/v1/search
 *   Forecast:  https://api.open-meteo.com/v1/forecast
 * Responses are cached in memory for 10 minutes so switching between saved
 * locations does not re-hit the network.
 */
const GEO = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST = 'https://api.open-meteo.com/v1/forecast';
const REVERSE = 'https://api.bigdatacloud.net/data/reverse-geocode-client'; // key-free reverse lookup

const cache = new Map();
const TTL = 10 * 60 * 1000;

export class WeatherError extends Error {}

async function getJson(url, { timeout = 12000, cacheable = true } = {}) {
  const key = url.toString();
  const hit = cache.get(key);
  if (cacheable && hit && Date.now() - hit.at < TTL) return hit.data;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  let res;
  try {
    res = await fetch(url, { signal: controller.signal });
  } catch (err) {
    throw new WeatherError(err.name === 'AbortError'
      ? 'The weather service took too long to respond. Try again.'
      : 'Cannot reach the weather service. Check your internet connection.');
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) throw new WeatherError(`Weather service error (HTTP ${res.status}). Try again shortly.`);
  const data = await res.json();
  if (cacheable) cache.set(key, { at: Date.now(), data });
  return data;
}

/** City search -> up to `count` matches with coordinates. */
export async function searchCities(name, count = 6) {
  const trimmed = name.trim();
  if (trimmed.length < 2) return [];
  const url = new URL(GEO);
  url.search = new URLSearchParams({ name: trimmed, count, language: 'en', format: 'json' });
  const data = await getJson(url);
  return (data.results || []).map((r) => ({
    id: `${r.latitude.toFixed(3)},${r.longitude.toFixed(3)}`,
    name: r.name,
    country: r.country || '',
    countryCode: r.country_code || '',
    admin: r.admin1 || '',
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone,
    population: r.population,
  }));
}

/** Current conditions + 24 hourly points + 6 daily points for one place. */
export async function fetchWeather({ latitude, longitude }, unit = 'celsius') {
  const url = new URL(FORECAST);
  url.search = new URLSearchParams({
    latitude, longitude,
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure',
    hourly: 'temperature_2m,weather_code,precipitation_probability',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,wind_speed_10m_max,uv_index_max',
    temperature_unit: unit,
    wind_speed_unit: unit === 'fahrenheit' ? 'mph' : 'kmh',
    timezone: 'auto',
    forecast_days: 6,
  });
  return getJson(url);
}

/** Browser geolocation -> nearest place name (best effort; coordinates still work without it). */
export async function reverseGeocode(latitude, longitude) {
  try {
    const url = new URL(REVERSE);
    url.search = new URLSearchParams({ latitude, longitude, localityLanguage: 'en' });
    const data = await getJson(url, { timeout: 6000 });
    return {
      name: data.city || data.locality || data.principalSubdivision || 'My location',
      country: data.countryName || '',
      countryCode: data.countryCode || '',
      admin: data.principalSubdivision || '',
    };
  } catch {
    return { name: 'My location', country: '', countryCode: '', admin: '' };
  }
}
