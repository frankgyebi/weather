/** Skyline — weather app controller (no backend, no build step). */
import { searchCities, fetchWeather, reverseGeocode, WeatherError } from './api.js';
import { store } from './store.js';
import { icon, describe, skyFor } from './weather-codes.js';

const $ = (sel) => document.querySelector(sel);
const DEFAULT_PLACE = { id: '5.556,-0.197', name: 'Accra', country: 'Ghana', countryCode: 'GH', admin: 'Greater Accra', latitude: 5.556, longitude: -0.1969 };

const state = { place: null, unit: store.unit(), data: null, loading: false };

const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const flag = (cc) => (cc && cc.length === 2
  ? String.fromCodePoint(...[...cc.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)) : '🌍');
const tempUnit = () => (state.unit === 'celsius' ? '°C' : '°F');
const speedUnit = () => (state.unit === 'celsius' ? 'km/h' : 'mph');
const round = (n) => (n === null || n === undefined ? '—' : Math.round(n));

function toast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  $('#toasts').append(el);
  setTimeout(() => el.remove(), 3200);
}

function showAlert(message, retry = true) {
  const el = $('#alert');
  el.innerHTML = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true" style="flex:none;margin-top:1px">
      <path d="M12 8v5M12 16.5v.5"/><circle cx="12" cy="12" r="9"/></svg>
    <span>${escapeHtml(message)}</span>
    ${retry ? '<button class="btn btn--sm" id="retry">Retry</button>' : ''}`;
  el.hidden = false;
  $('#retry')?.addEventListener('click', () => load(state.place));
}
const hideAlert = () => { $('#alert').hidden = true; };

/* ----------------------------------------------------------- rendering */

function skeletons() {
  $('#current-panel').innerHTML = `
    <div class="skeleton" style="height:22px;width:55%"></div>
    <div class="skeleton" style="height:70px;width:70%;margin:1rem 0"></div>
    <div class="facts">${'<div class="skeleton" style="height:58px"></div>'.repeat(4)}</div>`;
  $('#hourly').innerHTML = '<div class="skeleton" style="height:96px;width:100%"></div>';
  $('#forecast').innerHTML = '<div class="skeleton" style="height:180px"></div>';
}

function renderCurrent() {
  const { place, data } = state;
  const c = data.current;
  const today = data.daily;
  const { label } = describe(c.weather_code, c.is_day === 1);
  const isFav = store.isFavourite(place);
  const localTime = new Date(c.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  document.body.dataset.sky = skyFor(c.weather_code, c.is_day === 1);
  document.title = `${round(c.temperature_2m)}${tempUnit()} ${label} — ${place.name} · Skyline`;

  $('#current-panel').innerHTML = `
    <div class="place">
      <div style="flex:1;min-width:0">
        <h1 class="place__name">${flag(place.countryCode)} ${escapeHtml(place.name)}</h1>
        <p class="place__meta">${escapeHtml([place.admin, place.country].filter(Boolean).join(', '))}
          · local time ${localTime}</p>
      </div>
      <button class="btn btn--icon" id="fav-toggle" aria-pressed="${isFav}"
              title="${isFav ? 'Remove from favourites' : 'Save to favourites'}"
              aria-label="${isFav ? 'Remove from favourites' : 'Save to favourites'}">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8">
          <path d="m12 4.6 2.3 4.7 5.2.8-3.8 3.6.9 5.1-4.6-2.4-4.6 2.4.9-5.1L4.5 10l5.2-.8Z"/></svg>
      </button>
    </div>

    <div class="temp-row">
      <span class="icon-lg">${icon(c.weather_code, c.is_day === 1, 76)}</span>
      <div>
        <div class="temp num">${round(c.temperature_2m)}<sup>${tempUnit()}</sup></div>
        <div class="condition">${label}</div>
        <div class="feels">Feels like ${round(c.apparent_temperature)}${tempUnit()} ·
          H ${round(today.temperature_2m_max[0])}° / L ${round(today.temperature_2m_min[0])}°</div>
      </div>
    </div>

    <div class="facts">
      <div class="fact">
        <div class="fact__label">Humidity</div>
        <div class="fact__value num">${round(c.relative_humidity_2m)}%</div>
        <div class="fact__meta">${c.relative_humidity_2m > 70 ? 'Humid' : c.relative_humidity_2m < 35 ? 'Dry' : 'Comfortable'}</div>
      </div>
      <div class="fact">
        <div class="fact__label">Wind</div>
        <div class="fact__value num">${round(c.wind_speed_10m)} <span style="font-size:.7em">${speedUnit()}</span></div>
        <div class="fact__meta">${compass(c.wind_direction_10m)} · gusts to ${round(today.wind_speed_10m_max[0])}</div>
      </div>
      <div class="fact">
        <div class="fact__label">Rain chance</div>
        <div class="fact__value num">${round(today.precipitation_probability_max[0])}%</div>
        <div class="fact__meta">${c.precipitation > 0 ? `${c.precipitation} mm falling now` : 'Nothing falling now'}</div>
      </div>
      <div class="fact">
        <div class="fact__label">Pressure</div>
        <div class="fact__value num">${round(c.surface_pressure)} <span style="font-size:.7em">hPa</span></div>
        <div class="fact__meta">UV index ${round(today.uv_index_max[0])}</div>
      </div>
      <div class="fact">
        <div class="fact__label">Sunrise</div>
        <div class="fact__value num">${timeOf(today.sunrise[0])}</div>
      </div>
      <div class="fact">
        <div class="fact__label">Sunset</div>
        <div class="fact__value num">${timeOf(today.sunset[0])}</div>
      </div>
    </div>`;

  $('#fav-toggle').addEventListener('click', () => {
    const added = store.toggleFavourite(place);
    toast(added ? `${place.name} saved to favourites` : `${place.name} removed from favourites`);
    renderCurrent();
    renderSaved();
  });
}

const timeOf = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function compass(deg) {
  const points = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return points[Math.round(deg / 22.5) % 16];
}

function renderHourly() {
  const { hourly, current } = state.data;
  const now = new Date(current.time);
  // Start at the current hour and show the next 24 points.
  let start = hourly.time.findIndex((t) => new Date(t) >= new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours()));
  if (start < 0) start = 0;
  const slice = hourly.time.slice(start, start + 24);

  $('#hourly').innerHTML = slice.map((t, i) => {
    const index = start + i;
    const date = new Date(t);
    const isNow = i === 0;
    const isDay = date.getHours() >= 6 && date.getHours() < 19;
    const pop = hourly.precipitation_probability?.[index] ?? 0;
    return `<div class="hour ${isNow ? 'hour--now' : ''}">
      <div class="hour__time">${isNow ? 'Now' : date.toLocaleTimeString([], { hour: 'numeric' })}</div>
      <div style="margin:.25rem 0">${icon(hourly.weather_code[index], isDay, 26)}</div>
      <div class="hour__temp num">${round(hourly.temperature_2m[index])}°</div>
      <div class="hour__pop">${pop > 5 ? `${pop}%` : '&nbsp;'}</div>
    </div>`;
  }).join('');
}

function renderForecast() {
  const d = state.data.daily;
  // Skip index 0 (today) to show the next five days.
  const days = d.time.slice(1, 6);
  const mins = d.temperature_2m_min.slice(1, 6);
  const maxs = d.temperature_2m_max.slice(1, 6);
  const lo = Math.min(...mins);
  const hi = Math.max(...maxs);
  const span = Math.max(1, hi - lo);

  $('#forecast').innerHTML = days.map((t, i) => {
    const index = i + 1;
    const date = new Date(`${t}T12:00:00`);
    const left = ((mins[i] - lo) / span) * 100;
    const width = Math.max(6, ((maxs[i] - mins[i]) / span) * 100);
    const pop = d.precipitation_probability_max[index] ?? 0;
    return `<div class="day">
      <div>
        <div class="day__name">${date.toLocaleDateString(undefined, { weekday: 'short' })}</div>
        <div class="day__pop">${date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</div>
      </div>
      <div title="${describe(d.weather_code[index], true).label}">${icon(d.weather_code[index], true, 26)}</div>
      <div>
        <div class="range"><div class="range__fill" style="left:${left}%;width:${width}%"></div></div>
        <div class="day__pop">${pop > 5 ? `${pop}% rain` : describe(d.weather_code[index], true).label}</div>
      </div>
      <div class="day__temps num"><strong>${round(maxs[i])}°</strong><span class="min">${round(mins[i])}°</span></div>
    </div>`;
  }).join('');
}

function renderSaved() {
  const favourites = store.favourites();
  $('#favourites').innerHTML = favourites.length
    ? favourites.map((f) => `
      <span class="chip" data-place='${escapeHtml(JSON.stringify(f))}' role="button" tabindex="0">
        ${flag(f.countryCode)} ${escapeHtml(f.name)}
        <button class="chip__x" data-remove-fav="${escapeHtml(f.id)}" aria-label="Remove ${escapeHtml(f.name)} from favourites">&#10005;</button>
      </span>`).join('')
    : '<p class="empty" style="padding:.6rem 0;margin:0">Tap the star next to a city to pin it here.</p>';

  const history = store.history();
  $('#history').innerHTML = history.length
    ? history.map((h) => `
      <span class="chip" data-place='${escapeHtml(JSON.stringify(h))}' role="button" tabindex="0">
        ${flag(h.countryCode)} ${escapeHtml(h.name)}
      </span>`).join('')
    : '<p class="empty" style="padding:.6rem 0;margin:0">Cities you look up appear here.</p>';
}

/* -------------------------------------------------------------- loading */

async function load(place, { remember = true } = {}) {
  if (!place || state.loading) return;
  state.place = place;
  state.loading = true;
  hideAlert();
  skeletons();

  try {
    state.data = await fetchWeather(place, state.unit);
    renderCurrent();
    renderHourly();
    renderForecast();
    if (remember) {
      store.pushHistory(place);
      store.setLast(place);
    }
    renderSaved();
  } catch (err) {
    showAlert(err instanceof WeatherError ? err.message : 'Something went wrong loading the forecast.');
    $('#current-panel').innerHTML = `<div class="empty"><h3>No forecast loaded</h3>
      <p>${escapeHtml(place.name)} could not be updated just now.</p></div>`;
    $('#hourly').innerHTML = '';
    $('#forecast').innerHTML = '';
  } finally {
    state.loading = false;
  }
}

/* --------------------------------------------------------------- search */

const input = $('#city-input');
const suggestions = $('#suggestions');
let searchTimer;
let activeIndex = -1;

function closeSuggestions() {
  suggestions.hidden = true;
  suggestions.innerHTML = '';
  input.setAttribute('aria-expanded', 'false');
  activeIndex = -1;
}

function renderSuggestions(results) {
  if (!results.length) {
    suggestions.innerHTML = '<li><div style="padding:.7rem .85rem;color:var(--text-faint);font-size:.86rem">No city matched that name.</div></li>';
    suggestions.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    return;
  }
  suggestions.innerHTML = results.map((r, i) => `
    <li role="option" aria-selected="false">
      <button type="button" data-index="${i}">
        <span class="s-name">${flag(r.countryCode)} ${escapeHtml(r.name)}</span>
        <span class="s-meta">${escapeHtml([r.admin, r.country].filter(Boolean).join(', '))}</span>
      </button>
    </li>`).join('');
  suggestions.hidden = false;
  input.setAttribute('aria-expanded', 'true');
  suggestions.querySelectorAll('button').forEach((button) => {
    button.addEventListener('click', () => {
      const place = results[Number(button.dataset.index)];
      input.value = '';
      $('#search-clear').hidden = true;
      closeSuggestions();
      load(place);
    });
  });
}

input.addEventListener('input', () => {
  const value = input.value.trim();
  $('#search-clear').hidden = !value;
  clearTimeout(searchTimer);
  if (value.length < 2) return closeSuggestions();
  searchTimer = setTimeout(async () => {
    try {
      renderSuggestions(await searchCities(value));
    } catch (err) {
      closeSuggestions();
      showAlert(err.message, false);
    }
  }, 280);
});

input.addEventListener('keydown', (event) => {
  const options = [...suggestions.querySelectorAll('button')];
  if (event.key === 'Escape') return closeSuggestions();
  if (!options.length) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    activeIndex = event.key === 'ArrowDown'
      ? (activeIndex + 1) % options.length
      : (activeIndex - 1 + options.length) % options.length;
    options.forEach((o, i) => o.parentElement.setAttribute('aria-selected', String(i === activeIndex)));
    options[activeIndex].focus();
  }
  if (event.key === 'Enter' && activeIndex >= 0) {
    event.preventDefault();
    options[activeIndex].click();
  }
});

$('#search-clear').addEventListener('click', () => {
  input.value = '';
  $('#search-clear').hidden = true;
  closeSuggestions();
  input.focus();
});

document.addEventListener('click', (event) => {
  if (!event.target.closest('.searchbar')) closeSuggestions();

  const chip = event.target.closest('[data-place]');
  const removeFav = event.target.closest('[data-remove-fav]');
  if (removeFav) {
    event.stopPropagation();
    store.removeFavourite(removeFav.dataset.removeFav);
    renderSaved();
    if (state.place) renderCurrent();
    return;
  }
  if (chip) load(JSON.parse(chip.dataset.place));
});

document.addEventListener('keydown', (event) => {
  const chip = event.target.closest?.('[data-place]');
  if (chip && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault();
    load(JSON.parse(chip.dataset.place));
  }
  if (event.key === '/' && document.activeElement !== input) {
    event.preventDefault();
    input.focus();
  }
});

$('#clear-history').addEventListener('click', () => {
  store.clearHistory();
  renderSaved();
  toast('Search history cleared');
});

/* ---------------------------------------------------------- units + geo */

function setUnit(unit) {
  if (state.unit === unit) return;
  state.unit = unit;
  store.setUnit(unit);
  $('#unit-c').setAttribute('aria-pressed', String(unit === 'celsius'));
  $('#unit-f').setAttribute('aria-pressed', String(unit === 'fahrenheit'));
  if (state.place) load(state.place, { remember: false });
}
$('#unit-c').addEventListener('click', () => setUnit('celsius'));
$('#unit-f').addEventListener('click', () => setUnit('fahrenheit'));

$('#locate').addEventListener('click', () => {
  if (!navigator.geolocation) return showAlert('This browser does not support location access.', false);
  const button = $('#locate');
  const original = button.innerHTML;
  button.disabled = true;
  button.innerHTML = '<span class="spinner"></span> Locating…';

  navigator.geolocation.getCurrentPosition(async (position) => {
    const { latitude, longitude } = position.coords;
    const info = await reverseGeocode(latitude, longitude);
    button.disabled = false;
    button.innerHTML = original;
    load({ id: `${latitude.toFixed(3)},${longitude.toFixed(3)}`, latitude, longitude, ...info });
  }, (error) => {
    button.disabled = false;
    button.innerHTML = original;
    showAlert(error.code === error.PERMISSION_DENIED
      ? 'Location permission was denied. Search for a city instead.'
      : 'Could not determine your location. Search for a city instead.', false);
  }, { timeout: 10000, maximumAge: 300000 });
});

/* ----------------------------------------------------------------- boot */

(function boot() {
  $('#unit-c').setAttribute('aria-pressed', String(state.unit === 'celsius'));
  $('#unit-f').setAttribute('aria-pressed', String(state.unit === 'fahrenheit'));
  renderSaved();
  load(store.last() || store.favourites()[0] || DEFAULT_PLACE);
  // Refresh silently every 10 minutes while the tab is open.
  setInterval(() => { if (state.place && !document.hidden) load(state.place, { remember: false }); }, 600000);
})();
