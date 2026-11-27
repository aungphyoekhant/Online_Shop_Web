import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const memory = new Map();
globalThis.localStorage = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => memory.set(key, value),
  removeItem: (key) => memory.delete(key),
};
const source = readFileSync(new URL('../src/features/catalog/saved-products.store.ts', import.meta.url), 'utf8');
const javascript = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const store = await import(`data:text/javascript;base64,${Buffer.from(javascript).toString('base64')}`);

assert.deepEqual(store.getWishlist(), []);
store.toggleWishlist('laptop');
store.toggleWishlist('headphones');
assert.deepEqual(store.getWishlist(), ['headphones', 'laptop']);
store.toggleWishlist('laptop');
assert.deepEqual(store.getWishlist(), ['headphones']);
assert.deepEqual(JSON.parse(memory.get('stuffsus.demo.wishlist')), ['headphones']);
for (let index = 0; index < 12; index++) store.recordView(String(index));
assert.equal(store.getHistory().length, 8);
store.recordView('7');
assert.equal(store.getHistory()[0], '7');
assert.equal(store.getHistory().filter((id) => id === '7').length, 1);
store.clearHistory();
assert.deepEqual(store.getHistory(), []);
assert.deepEqual(store.getWishlist(), ['headphones']);
memory.set('stuffsus.demo.history', 'invalid JSON');
assert.deepEqual(store.getHistory(), []);
memory.set('stuffsus.demo.wishlist', '["headphones",12,"headphones",null]');
assert.deepEqual(store.getWishlist(), ['headphones']);
localStorage.setItem = () => { throw new Error('Storage is full'); };
assert.throws(() => store.toggleWishlist('speaker'), /Storage is full/);
console.log('Saved products checks passed: wishlist persistence, remove, history limit/order/deduplication, clear, malformed data, and write errors.');

localStorage.setItem = (key, value) => memory.set(key, value);
const searchSource = readFileSync(new URL('../src/features/catalog/search.store.ts', import.meta.url), 'utf8');
const searchJavascript = ts.transpileModule(searchSource, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const search = await import(`data:text/javascript;base64,${Buffer.from(searchJavascript).toString('base64')}`);
search.rememberSearch('  Audio  ');
search.rememberSearch('audio');
assert.deepEqual(search.getRecentSearches(), ['audio']);
search.rememberSearch('');
assert.deepEqual(search.getRecentSearches(), ['audio']);
for (const term of ['mug', 'laptop', 'speaker', 'bag', 'watch', 'cap']) search.rememberSearch(term);
assert.deepEqual(search.getRecentSearches(), ['cap', 'watch', 'bag', 'speaker', 'laptop']);
search.clearSearches();
assert.deepEqual(search.getRecentSearches(), []);
memory.set('stuffsus.demo.searches', '{}');
assert.deepEqual(search.getRecentSearches(), []);
console.log('Search history checks passed: trimming, case-insensitive deduplication, blank searches, limit, clear, and malformed storage.');
