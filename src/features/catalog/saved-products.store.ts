const keys = { wishlist: 'stuffsus.demo.wishlist', history: 'stuffsus.demo.history' };

function readIds(key: string): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string'))] : [];
  } catch { return []; }
}

export const getWishlist = () => readIds(keys.wishlist);
export const getHistory = () => readIds(keys.history);
export function toggleWishlist(id: string) {
  const ids = getWishlist();
  const next = ids.includes(id) ? ids.filter((item) => item !== id) : [id, ...ids];
  localStorage.setItem(keys.wishlist, JSON.stringify(next));
  return next;
}
export function recordView(id: string) {
  const next = [id, ...getHistory().filter((item) => item !== id)].slice(0, 8);
  localStorage.setItem(keys.history, JSON.stringify(next));
  return next;
}
export function clearHistory() { localStorage.removeItem(keys.history); }
