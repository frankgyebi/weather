/** Favourites, search history and preferences — persisted in localStorage. */
const KEYS = { favourites: 'skyline.favourites', history: 'skyline.history', unit: 'skyline.unit', last: 'skyline.last' };
const MAX_HISTORY = 8;

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode / quota */ }
}

const sameKey = (a, b) => a.id === b.id || (a.name === b.name && a.country === b.country);

export const store = {
  favourites: () => read(KEYS.favourites, []),
  isFavourite(place) { return this.favourites().some((f) => sameKey(f, place)); },
  toggleFavourite(place) {
    const list = this.favourites();
    const index = list.findIndex((f) => sameKey(f, place));
    if (index >= 0) list.splice(index, 1); else list.unshift(place);
    write(KEYS.favourites, list.slice(0, 12));
    return index < 0; // true when it was just added
  },
  removeFavourite(id) { write(KEYS.favourites, this.favourites().filter((f) => f.id !== id)); },

  history: () => read(KEYS.history, []),
  pushHistory(place) {
    const list = this.history().filter((h) => !sameKey(h, place));
    list.unshift({ ...place, at: Date.now() });
    write(KEYS.history, list.slice(0, MAX_HISTORY));
  },
  clearHistory: () => write(KEYS.history, []),

  unit: () => read(KEYS.unit, 'celsius'),
  setUnit: (u) => write(KEYS.unit, u),

  last: () => read(KEYS.last, null),
  setLast: (place) => write(KEYS.last, place),
};
