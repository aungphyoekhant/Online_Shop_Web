import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowRight, Clock3, Search } from 'lucide-react';
import { seedProducts } from '@/data/seed-data';
import { formatPrice } from '@/lib/utils';
import { clearSearches, getRecentSearches, rememberSearch } from '@/features/catalog/search.store';

export function SmartSearch({ close }: { close: () => void }) {
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState(getRecentSearches);
  const [storageError, setStorageError] = useState('');
  const navigate = useNavigate();
  const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const results = seedProducts.filter((product) => tokens.every((token) => `${product.name} ${product.category?.name ?? ''}`.toLowerCase().includes(token)));
  const categories = [...new Set(seedProducts.flatMap((product) => product.category ? [product.category.name] : []))].filter((name) => !query.trim() || name.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 5);
  const remember = (term: string) => { try { setRecent(rememberSearch(term)); } catch { setStorageError('Recent searches couldn’t be saved in this browser.'); } };
  const search = (term: string) => { if (!term.trim()) return; remember(term); void navigate({ to: '/shop', search: { query: term.trim() } }); close(); };

  return <div className="mx-auto max-w-[760px] px-4 py-5 sm:px-8">
    <form onSubmit={(event) => { event.preventDefault(); search(query); }} className="flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 p-1 pl-4 focus-within:ring-2 focus-within:ring-neutral-300"><Search aria-hidden="true" size={18} className="shrink-0 text-neutral-400" /><input autoFocus type="search" aria-label="Search products and categories" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products or categories…" className="h-11 min-w-0 flex-1 rounded-full bg-transparent px-1 text-base outline-none" /><button type="submit" aria-label="See all search results" className="grid size-11 shrink-0 place-items-center rounded-full bg-neutral-950 text-white"><ArrowRight size={18} /></button></form>
    {!query.trim() && recent.length > 0 && <section className="mt-5"><div className="mb-2 flex items-center justify-between"><h2 className="text-xs font-medium text-neutral-500">Recent searches</h2><button type="button" onClick={() => { try { clearSearches(); setRecent([]); } catch { setStorageError('Couldn’t clear recent searches.'); } }} className="min-h-9 text-xs text-neutral-400 underline">Clear</button></div><div className="flex flex-wrap gap-2">{recent.map((term) => <button key={term} type="button" onClick={() => search(term)} className="flex min-h-10 items-center gap-2 rounded-full bg-neutral-50 px-3 text-xs text-neutral-600"><Clock3 size={13} />{term}</button>)}</div></section>}
    {categories.length > 0 && <nav aria-label="Suggested categories" className="mt-4 flex flex-wrap gap-2">{categories.map((name) => <Link key={name} to="/shop" search={{ category: name }} onClick={() => { remember(name); close(); }} className="rounded-full border border-neutral-200 px-3 py-2 text-xs text-neutral-500 hover:bg-neutral-50">{name}</Link>)}</nav>}
    <p role="status" className="mb-2 mt-5 text-[10px] font-medium uppercase tracking-widest text-neutral-400">{query.trim() ? `${results.length} matching products` : 'Explore the collection'}</p>
    <ul>{results.slice(0, 5).map((product) => <li key={product.id}><Link to="/products/$slug" params={{ slug: product.slug }} onClick={() => { if (query.trim()) remember(query); close(); }} className="flex items-center gap-3 rounded-xl p-2.5 hover:bg-neutral-50 focus-visible:outline-2"><img src={product.images[0]?.url} alt="" className="size-12 shrink-0 rounded-lg bg-neutral-50 object-contain p-1" /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{product.name}</span><span className="mt-1 block text-[11px] text-neutral-400">{product.category?.name}</span></span><span className="text-xs font-medium">{formatPrice(product.basePrice, product.currency)}</span></Link></li>)}</ul>
    {!results.length && <p className="py-6 text-sm text-neutral-500">No matches. Try a product name or category.</p>}
    {query.trim() && results.length > 0 && <button type="button" onClick={() => search(query)} className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-neutral-100 text-xs font-medium">View all {results.length} results<ArrowRight size={14} /></button>}
    {storageError && <p role="status" className="mt-3 text-xs text-neutral-500">{storageError}</p>}
  </div>;
}
