// Starred services, kept in this browser's localStorage.
import { useEffect, useState } from 'react';

const KEY = 'workflow-hub.favorites.v1';
const EVENT = 'workflow-hub:favorites';

export function loadFavorites() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function toggleFavorite(id) {
  const list = loadFavorites();
  const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(EVENT));
}

export function useFavorites() {
  const [list, setList] = useState(loadFavorites);
  useEffect(() => {
    const fn = () => setList(loadFavorites());
    window.addEventListener(EVENT, fn);
    return () => window.removeEventListener(EVENT, fn);
  }, []);
  return list;
}
