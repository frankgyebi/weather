# 03 — Weather App ("Skyline")

Search any city, see current conditions and a 5-day forecast, keep favourites and a
search history. **No backend and no API key** — the browser talks to Open-Meteo directly.

## Why there is no backend

The requirement was to avoid unnecessary complexity in simple projects. This app has no
users, no persistence beyond the browser and no secret to hide: Open-Meteo is free,
key-free and CORS-enabled, so a Node proxy would only add a moving part. Favourites,
history and the unit preference live in `localStorage`.

A tiny zero-dependency static server (`tools/static-server.js`) is included because
browsers refuse to load ES modules from `file://`.

## Features

| Feature | Detail |
|---|---|
| Search by city | Debounced (280 ms) geocoding with an accessible combobox — arrow keys + Enter, Esc to close |
| Current conditions | Temperature, "feels like", condition label and icon, local time of the reading |
| Temperature, humidity, wind | Plus wind direction as a compass point, max gust, rain chance, pressure, UV index, sunrise/sunset |
| 5-day forecast | Min/max with a proportional temperature range bar, condition icon and rain probability |
| Hourly strip | Next 24 hours, horizontally scrollable, "Now" highlighted |
| Favourite locations | Star any city (up to 12), click a chip to load it, ✕ to remove |
| Search history | Last 8 lookups, de-duplicated, clearable |
| Units | °C/km/h ⟷ °F/mph, remembered between visits |
| My location | `navigator.geolocation` + key-free reverse geocoding, with explicit permission-denied handling |
| Adaptive design | The page gradient changes with the conditions and day/night (`body[data-sky]`) |

## Run it

```bash
cd 03-weather-app
npm start                 # http://localhost:4003
```

Any static server works just as well:

```bash
npx serve frontend        # or: python3 -m http.server 4003 --directory frontend
```

There is nothing to install and no `.env` — the app has no secrets.

## APIs used

| Purpose | Endpoint | Key |
|---|---|---|
| City search | `https://geocoding-api.open-meteo.com/v1/search` | none |
| Forecast | `https://api.open-meteo.com/v1/forecast` | none |
| Reverse geocode (optional, for "My location") | `https://api.bigdatacloud.net/data/reverse-geocode-client` | none |

### Using OpenWeatherMap instead

If you must use OpenWeatherMap, sign up at <https://openweathermap.org/api> for a free key and
swap the two functions in `frontend/js/api.js` (`searchCities`, `fetchWeather`) for calls to
`/geo/1.0/direct` and `/data/2.5/forecast`. **Do not commit the key** — a browser-only app
cannot keep it secret, so for production put a small proxy in front of it and keep the key
server-side. No credentials are invented or bundled in this repository.

## Testing

```bash
npm run test:api     # 21 assertions against the live API (needs internet)
```

It checks both endpoints respond, that **every field the UI reads actually exists**
(`temperature_2m`, `relative_humidity_2m`, `wind_speed_10m`, `uv_index_max`, `sunrise`, …),
that six daily entries come back (today + the 5-day forecast), and that invalid coordinates
are rejected with `400`.

Manual checks in the browser:

1. Type `lon` — suggestions appear; use ↓/↑ and Enter to pick London.
2. Star it, reload the page — it is still in Favourites and loads last-viewed on boot.
3. Toggle °C/°F — values and wind units both change; the preference survives a reload.
4. Go offline and press Retry — a readable error banner appears instead of a blank screen.
5. Resize to 375 px — the hero stacks, the hourly strip scrolls, nothing overflows.
6. Press `/` anywhere to jump to the search box.

## Structure

```
03-weather-app/
├── frontend/
│   ├── index.html
│   ├── css/styles.css
│   └── js/
│       ├── app.js             controller + rendering
│       ├── api.js             Open-Meteo client, 10-min cache, timeouts, typed errors
│       ├── store.js           localStorage: favourites / history / unit / last place
│       └── weather-codes.js   WMO code → label, inline SVG icon, sky palette
├── tools/static-server.js
├── tests/api-check.sh
└── README.md
```

### Notes

- **Resilience**: every request has a 12 s `AbortController` timeout, a typed `WeatherError`, and a retryable error banner. Responses are cached for 10 minutes.
- **Accessibility**: the search is a proper `combobox` with `aria-expanded`/`aria-controls`, results are keyboard-navigable, icons carry `role="img"` with labels, and chips are focusable with Enter/Space.
- **No third-party code**: icons are inline SVG, there is no chart/UI library, nothing is fetched from a CDN.
