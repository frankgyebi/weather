/**
 * WMO weather interpretation codes (the `weather_code` field in the Open-Meteo response),
 * mapped to a label, an inline SVG icon and the sky palette the page should use.
 * Reference: https://open-meteo.com/en/docs
 */
const SVG = {
  sun: '<circle cx="12" cy="12" r="4.4" fill="#fcd34d"/><g stroke="#fcd34d" stroke-width="1.8" stroke-linecap="round"><path d="M12 2.4v2.4M12 19.2v2.4M2.4 12h2.4M19.2 12h2.4M5.2 5.2l1.7 1.7M17.1 17.1l1.7 1.7M18.8 5.2l-1.7 1.7M6.9 17.1l-1.7 1.7"/></g>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" fill="#e2e8f0"/>',
  cloud: '<path d="M7 19h10.5a4 4 0 0 0 .2-8 6.2 6.2 0 0 0-11.8 1.6A3.7 3.7 0 0 0 7 19Z" fill="#e5edf5"/>',
  partSun: '<circle cx="8.6" cy="8.6" r="3.4" fill="#fcd34d"/><path d="M10 19h8.2a3.4 3.4 0 0 0 .2-6.8 5.3 5.3 0 0 0-10.1 1.4A3.1 3.1 0 0 0 10 19Z" fill="#e5edf5"/>',
  partMoon: '<path d="M14.4 9.6A5.6 5.6 0 0 1 9 4.3a5.6 5.6 0 1 0 6.6 6.4Z" fill="#dbe4ee"/><path d="M10 19h8.2a3.4 3.4 0 0 0 .2-6.8 5.3 5.3 0 0 0-10.1 1.4A3.1 3.1 0 0 0 10 19Z" fill="#e5edf5"/>',
  rain: '<path d="M7 16h10.5a4 4 0 0 0 .2-8 6.2 6.2 0 0 0-11.8 1.6A3.7 3.7 0 0 0 7 16Z" fill="#cbd5e1"/><g stroke="#60a5fa" stroke-width="1.9" stroke-linecap="round"><path d="M9 18.5 8 21M13 18.5 12 21M17 18.5 16 21"/></g>',
  drizzle: '<path d="M7 16h10.5a4 4 0 0 0 .2-8 6.2 6.2 0 0 0-11.8 1.6A3.7 3.7 0 0 0 7 16Z" fill="#dbe4ee"/><g stroke="#93c5fd" stroke-width="1.7" stroke-linecap="round"><path d="M9.5 18.6v1.6M13.5 18.6v1.6"/></g>',
  snow: '<path d="M7 16h10.5a4 4 0 0 0 .2-8 6.2 6.2 0 0 0-11.8 1.6A3.7 3.7 0 0 0 7 16Z" fill="#e2e8f0"/><g stroke="#bfdbfe" stroke-width="1.7" stroke-linecap="round"><path d="M9 19h.01M13 20h.01M17 19h.01"/></g>',
  storm: '<path d="M7 15h10.5a4 4 0 0 0 .2-8 6.2 6.2 0 0 0-11.8 1.6A3.7 3.7 0 0 0 7 15Z" fill="#a8b6c6"/><path d="m13 15-3.4 4.2h2.6L11 23l4.4-5h-2.8L14 15Z" fill="#fbbf24"/>',
  fog: '<path d="M7 13.5h10.5a4 4 0 0 0 .2-8 6.2 6.2 0 0 0-11.8 1.6A3.7 3.7 0 0 0 7 13.5Z" fill="#dde5ed"/><g stroke="#cbd5e1" stroke-width="1.8" stroke-linecap="round"><path d="M5 17h14M7 20h10"/></g>',
};

const CODES = {
  0: ['Clear sky', 'sun', 'moon', 'clear'],
  1: ['Mainly clear', 'sun', 'moon', 'clear'],
  2: ['Partly cloudy', 'partSun', 'partMoon', 'cloudy'],
  3: ['Overcast', 'cloud', 'cloud', 'cloudy'],
  45: ['Fog', 'fog', 'fog', 'fog'],
  48: ['Depositing rime fog', 'fog', 'fog', 'fog'],
  51: ['Light drizzle', 'drizzle', 'drizzle', 'rain'],
  53: ['Moderate drizzle', 'drizzle', 'drizzle', 'rain'],
  55: ['Dense drizzle', 'drizzle', 'drizzle', 'rain'],
  56: ['Freezing drizzle', 'drizzle', 'drizzle', 'rain'],
  57: ['Dense freezing drizzle', 'drizzle', 'drizzle', 'rain'],
  61: ['Slight rain', 'rain', 'rain', 'rain'],
  63: ['Moderate rain', 'rain', 'rain', 'rain'],
  65: ['Heavy rain', 'rain', 'rain', 'rain'],
  66: ['Freezing rain', 'rain', 'rain', 'rain'],
  67: ['Heavy freezing rain', 'rain', 'rain', 'rain'],
  71: ['Slight snow', 'snow', 'snow', 'snow'],
  73: ['Moderate snow', 'snow', 'snow', 'snow'],
  75: ['Heavy snow', 'snow', 'snow', 'snow'],
  77: ['Snow grains', 'snow', 'snow', 'snow'],
  80: ['Rain showers', 'rain', 'rain', 'rain'],
  81: ['Moderate rain showers', 'rain', 'rain', 'rain'],
  82: ['Violent rain showers', 'rain', 'rain', 'rain'],
  85: ['Snow showers', 'snow', 'snow', 'snow'],
  86: ['Heavy snow showers', 'snow', 'snow', 'snow'],
  95: ['Thunderstorm', 'storm', 'storm', 'storm'],
  96: ['Thunderstorm with hail', 'storm', 'storm', 'storm'],
  99: ['Thunderstorm with heavy hail', 'storm', 'storm', 'storm'],
};

export function describe(code, isDay = true) {
  const [label, dayIcon, nightIcon, sky] = CODES[code] || ['Unknown conditions', 'cloud', 'cloud', 'cloudy'];
  return { label, icon: isDay ? dayIcon : nightIcon, sky };
}

export function icon(code, isDay = true, size = 24) {
  const { icon: name, label } = describe(code, isDay);
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" role="img" aria-label="${label}">${SVG[name]}</svg>`;
}

/** Palette key for <body data-sky>. */
export function skyFor(code, isDay) {
  const { sky } = describe(code, isDay);
  if (sky === 'clear' || sky === 'cloudy') return `${sky}-${isDay ? 'day' : 'night'}`;
  return sky;
}
