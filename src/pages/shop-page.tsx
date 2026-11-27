import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { useProducts } from '@/features/catalog/catalog.api';
import { ProductCard } from '@/components/catalog/product-card';
import { Button } from '@/components/ui/button';
import { collections, matchesDiscovery, productPrice } from '@/features/catalog/discovery';

const pageSize = 8;

export function ShopPage() {
  const [search, setSearch] = useState('');
  const { category: selectedCategory, query: searchQuery, maxPrice, collection } = useSearch({ from: '/shop' });
  const navigate = useNavigate({ from: '/shop' });
  const setCategory = (name: string) => { void navigate({ search: { category: name === 'All products' ? undefined : name, query: search || undefined, maxPrice, collection } }); };
  const [sort, setSort] = useState('featured');
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, refetch } = useProducts({ pageSize: 100 });
  const products = data?.data ?? [];
  const categories = ['All products', ...new Set(products.flatMap((product) => product.category ? [product.category.name] : []))];
  const category = selectedCategory && categories.includes(selectedCategory) ? selectedCategory : 'All products';
  useEffect(() => { setPage(1); }, [selectedCategory, maxPrice, collection]);
  useEffect(() => { setSearch(searchQuery ?? ''); setPage(1); }, [searchQuery]);
  const filtered = products.filter((product) =>
    matchesDiscovery(product, { maxPrice, collection }) && (category === 'All products' || product.category?.name === category) && search.trim().toLowerCase().split(/\s+/).filter(Boolean).every((term) => `${product.name} ${product.category?.name ?? ''}`.toLowerCase().includes(term))
  ).sort((a, b) => sort === 'price-low' ? productPrice(a) - productPrice(b) : sort === 'price-high' ? productPrice(b) - productPrice(a) : Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)));
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  const reset = () => { setSearch(''); void navigate({ search: {} }); setSort('featured'); setPage(1); };

  return <div className="min-h-screen bg-[#f8f9fa] pt-16 sm:pt-[72px]">
    <section className="border-b border-neutral-200/70 bg-white">
      <div className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6 sm:py-10">
        <div className="mb-4 flex items-center gap-2 text-xs text-neutral-400"><Link to="/" className="hover:text-neutral-800">Home</Link><ChevronRight size={12} /><span className="text-neutral-600">Shop</span></div>
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div><p className="mb-2 text-[10px] font-semibold uppercase tracking-[.2em] text-[#947449]">The everyday collection</p><h1 className="text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">Good finds. Better everyday.</h1><p className="mt-3 max-w-lg text-sm leading-6 text-neutral-500">Thoughtful essentials for your home, your desk, and everything in between.</p></div>
          <Link to="/cart" className="inline-flex shrink-0 items-center gap-2 self-start text-sm font-medium text-neutral-800 sm:self-auto">View your bag <ArrowRight size={16} /></Link>
        </div>
      </div>
    </section>

    <main className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-5 min-w-0 rounded-2xl border border-neutral-200/80 bg-white p-3 sm:p-4">
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row">
          <div className="relative min-w-0 flex-1"><Search size={17} aria-hidden="true" className="pointer-events-none absolute left-4 top-3.5 text-neutral-400" /><input type="search" aria-label="Search the collection" placeholder="Search products…" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} className="h-11 w-full min-w-0 rounded-full border border-neutral-200 bg-neutral-50 pl-11 pr-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-neutral-400" /></div>
          <label className="flex min-w-0 items-center justify-between gap-3 border-t border-neutral-100 pt-3 text-xs text-neutral-500 sm:justify-start sm:border-0 sm:pt-0"><span className="shrink-0 pl-1">Sort by</span><span className="relative w-[180px] min-w-0 max-w-[75%] sm:w-[200px]"><select value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }} className="h-11 w-full appearance-none rounded-full border border-neutral-200 bg-white pl-3 pr-9 text-xs font-medium text-neutral-800 focus-visible:outline-2 sm:pl-4 sm:pr-11 sm:text-sm"><option value="featured">Featured</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select><ChevronDown aria-hidden="true" size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-neutral-500 sm:right-4" /></span></label>
        </div>
        <nav aria-label="Product categories" className="-mx-1 mt-3 flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mt-4">{categories.map((name) => <button key={name} type="button" aria-pressed={name === category} onClick={() => { setCategory(name); setPage(1); }} className={`min-h-10 shrink-0 rounded-full px-4 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${name === category ? 'bg-neutral-950 text-white' : 'bg-neutral-100 text-neutral-500 hover:bg-neutral-200 hover:text-neutral-900'}`}>{name}</button>)}</nav>
      </div>
      {(maxPrice !== undefined || collection) && <div className="discovery-active-filters" aria-label="Active discovery filters">{maxPrice !== undefined && <button onClick={() => { void navigate({ search: { category: selectedCategory, query: search || undefined, collection } }); }}>Under ${maxPrice} USD<X size={13} /></button>}{collection && <button onClick={() => { void navigate({ search: { category: selectedCategory, query: search || undefined, maxPrice } }); }}>{collections.find((item) => item.id === collection)?.title}<X size={13} /></button>}</div>}
      <div className="mb-4 flex items-center justify-between text-xs text-neutral-500"><p role="status">{isLoading ? 'Loading collection…' : `${filtered.length} products${filtered.length ? ` · Showing ${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, filtered.length)}` : ''}`}</p>{(search || category !== 'All products' || maxPrice !== undefined || collection) && <button type="button" onClick={reset} className="flex items-center gap-1 hover:text-neutral-950"><X size={12} />Clear filters</button>}</div>
      {isError ? <div role="alert" className="rounded-2xl border bg-white p-8 text-center text-sm"><p>We couldn’t load the collection.</p><Button onClick={() => void refetch()} className="mt-4">Try again</Button></div> : isLoading ? <div aria-label="Loading products" className="grid grid-cols-2 gap-4 lg:grid-cols-4">{Array.from({ length: 8 }, (_, index) => <div key={index} className="aspect-[.65] animate-pulse rounded-2xl bg-neutral-200/60 motion-reduce:animate-none" />)}</div> : visible.length ? <div className="grid grid-cols-1 gap-4 min-[380px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-5">{visible.map((product) => <ProductCard key={product.id} product={product} />)}</div> : <div className="rounded-2xl border border-dashed border-neutral-200 bg-white px-6 py-16 text-center"><Search size={28} className="mx-auto mb-4 text-neutral-300" /><h2 className="font-semibold">No matching products</h2><p className="mt-2 text-sm text-neutral-500">Try a different search or browse all categories.</p><Button variant="outline" onClick={reset} className="mt-5">Reset filters</Button></div>}
      {!isLoading && !isError && pageCount > 1 && <nav aria-label="Product pages" className="mt-8 flex items-center justify-between border-t border-neutral-200 pt-5"><Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)} className="gap-1"><ChevronLeft size={14} />Previous</Button><span className="text-xs text-neutral-500">{page} / {pageCount}</span><Button variant="outline" disabled={page === pageCount} onClick={() => setPage(page + 1)} className="gap-1">Next<ChevronRight size={14} /></Button></nav>}
    </main>
  </div>;
}
