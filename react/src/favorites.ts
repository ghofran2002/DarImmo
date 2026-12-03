import { toggleFavorite as persistFavorite } from './api';

const ids = new Set<string>();
const listeners = new Set<() => void>();

export const isFav = (id: string) => ids.has(id);
export const favIds = () => Array.from(ids);

export function toggleFav(id: string) {
  const active = !ids.has(id);
  if (active) ids.add(id);
  else ids.delete(id);
  listeners.forEach((fn) => fn());
  void persistFavorite(id, active).catch(() => {
    if (active) ids.delete(id);
    else ids.add(id);
    listeners.forEach((fn) => fn());
  });
}

export function subscribeFavs(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}