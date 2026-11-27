const key = 'stuffsus.demo.searches';
export function getRecentSearches(): string[] {
  try { const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]'); return Array.isArray(value) ? [...new Set(value.filter((term): term is string => typeof term === 'string' && term.trim().length > 0))].slice(0, 5) : []; }
  catch { return []; }
}
export function rememberSearch(term: string) {
  const clean = term.trim().slice(0, 100);
  if (!clean) return getRecentSearches();
  const next = [clean, ...getRecentSearches().filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
  localStorage.setItem(key, JSON.stringify(next));
  return next;
}
export function clearSearches() { localStorage.removeItem(key); }
