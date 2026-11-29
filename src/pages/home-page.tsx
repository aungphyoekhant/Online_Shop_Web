import { Link } from '@tanstack/react-router';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useRef } from 'react';
import { HomeCarousel } from '@/components/layout/home-carousel';
import { NewsletterSection } from '@/components/layout/newsletter-section';
import { useProducts } from '@/features/catalog/catalog.api';
import { ProductCard } from '@/components/catalog/product-card';
import { HomePromotions } from '@/components/catalog/home-promotions';
import { HomeDiscovery, HomeServiceLinks } from '@/components/catalog/home-discovery';
import { HomeExperiences } from '@/components/catalog/home-experiences';
import { ChristmasSurprise } from '@/components/catalog/christmas-surprise';
import { HomeCustomerPerks } from '@/components/catalog/home-customer-perks';
import { HomeCelebrations } from '@/components/catalog/home-celebrations';
import { HomeExcitement } from '@/components/catalog/home-excitement';
import { useClearHistory, useRecentlyViewed, useWishlist } from '@/features/catalog/saved-products';

export function HomePage() {
  const { data, isLoading, isError, refetch } = useProducts({ pageSize: 100 });
  const products = data?.data ?? [];
  const { data: history } = useRecentlyViewed();
  const { data: wishlist } = useWishlist();
  const clearHistory = useClearHistory();
  const recentProducts = (history ?? []).flatMap((id) => { const product = products.find((item) => item.id === id); return product ? [product] : []; });
  const categories = [...new Set(products.flatMap((product) => product.category ? [product.category.name] : []))];
  const arrivals = useRef<HTMLDivElement>(null);
  const scrollArrivals = (direction: number) => {
    const element = arrivals.current;
    if (element) element.scrollBy({ left: element.clientWidth * direction, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };

  return <div className="min-h-screen bg-[#fafafa]">
    <HomeCarousel />
    <main className="mx-auto max-w-[1200px] space-y-10 px-4 py-8 sm:space-y-14 sm:px-6 sm:py-10">
      {isError && <div role="alert" className="rounded-2xl border bg-white p-6 text-sm">Couldn’t load the collection. <button type="button" onClick={() => void refetch()} className="ml-2 font-semibold underline">Try again</button></div>}

      <section aria-labelledby="home-categories">
        <div className="mb-5 flex items-end justify-between gap-3"><div><p className="mb-2 text-[10px] font-semibold uppercase tracking-[.18em] text-[#947449]">Find your everyday</p><h2 id="home-categories" className="text-2xl font-semibold tracking-tight">Shop by category</h2></div><Link to="/shop" search={{}} className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-neutral-500 hover:text-neutral-950">View all<ArrowRight size={14} /></Link></div>
        <div className="flex snap-x gap-3 overflow-x-auto overscroll-x-contain pb-3 [scrollbar-width:thin] sm:grid sm:grid-cols-4 sm:overflow-visible lg:grid-cols-6">
          {isLoading ? Array.from({ length: 6 }, (_, index) => <div key={index} className="h-36 w-32 shrink-0 animate-pulse rounded-2xl bg-neutral-100 motion-reduce:animate-none sm:w-auto" />) : categories.map((name) => {
            const matches = products.filter((product) => product.category?.name === name);
            return <Link key={name} to="/shop" search={{ category: name }} className="group w-32 shrink-0 snap-start rounded-2xl border border-neutral-200/70 bg-white p-3 transition-colors hover:border-neutral-400 focus-visible:outline-2 sm:w-auto"><div className="mb-3 h-20 overflow-hidden rounded-xl bg-neutral-50"><img src={matches[0]?.images[0]?.url} alt="" loading="lazy" className="size-full object-contain p-2 transition-transform group-hover:scale-105 motion-reduce:transform-none" /></div><div className="flex items-center justify-between gap-1"><h3 className="text-xs font-semibold">{name}</h3><ArrowUpRight size={13} className="text-neutral-400" /></div><p className="mt-1 text-[10px] text-neutral-400">{matches.length} products</p></Link>;
          })}
        </div>
      </section>

      {!isLoading && !isError && products.length > 0 && <HomeDiscovery products={products} />}
      {!isLoading && !isError && products.length > 0 && <HomeExperiences products={products} />}
      {!isLoading && !isError && <ChristmasSurprise products={products} />}
      {!isLoading && !isError && products.length > 0 && <HomeCelebrations products={products} />}
      {!isLoading && !isError && products.length > 0 && <HomeCustomerPerks products={products} />}
      {!isLoading && !isError && products.length > 0 && <HomePromotions products={products} />}
      {!isLoading && !isError && products.length > 0 && <HomeExcitement products={products} />}

      <section aria-labelledby="home-picks">
        <div className="mb-5 flex items-end justify-between gap-3"><div><p className="mb-2 text-[10px] font-semibold uppercase tracking-[.18em] text-[#947449]">The collection</p><h2 id="home-picks" className="text-2xl font-semibold tracking-tight">Picked for your everyday</h2></div><Link to="/shop" search={{}} className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-neutral-500">Shop all<ArrowRight size={14} /></Link></div>
        <div className="grid grid-cols-1 gap-4 min-[380px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">{isLoading ? Array.from({ length: 4 }, (_, index) => <div key={index} className="aspect-[.7] animate-pulse rounded-2xl bg-neutral-100 motion-reduce:animate-none" />) : products.slice(0, 4).map((product) => <ProductCard key={product.id} product={product} />)}</div>
      </section>

      {!isLoading && !isError && <section aria-label="Explore our collections" className="grid gap-4 sm:grid-cols-2">{[{ category: 'Audio', eyebrow: 'Press play', title: 'Your day. Your soundtrack.', description: 'Find your next headphones, earbuds, or speaker.' }, { category: 'Outdoor', eyebrow: 'Take it outside', title: 'A little more adventure.', description: 'Useful companions for your next day out.' }].map((collection) => {
        const product = products.find((item) => item.category?.name === collection.category);
        return <Link key={collection.category} to="/shop" search={{ category: collection.category }} className="group grid grid-cols-[1.2fr_1fr] items-center gap-3 overflow-hidden rounded-2xl border border-neutral-200/70 bg-[#f1f2f0] p-5 sm:p-6"><div><p className="mb-3 text-[9px] font-semibold uppercase tracking-[.16em] text-[#947449]">{collection.eyebrow}</p><h2 className="text-xl font-semibold leading-tight tracking-tight">{collection.title}</h2><p className="mt-3 hidden text-xs leading-5 text-neutral-500 sm:block">{collection.description}</p><span className="mt-4 inline-flex items-center gap-2 text-xs font-semibold">Explore<ArrowRight size={14} /></span></div><img src={product?.images[0]?.url} alt={product?.name ?? collection.category} loading="lazy" className="aspect-square w-full object-contain p-2 mix-blend-multiply transition-transform group-hover:scale-105 motion-reduce:transform-none" /></Link>;
      })}</section>}

      <section aria-labelledby="home-arrivals">
        <div className="mb-5 flex items-end justify-between gap-3"><div><p className="mb-2 text-[10px] font-semibold uppercase tracking-[.18em] text-[#947449]">Fresh to the collection</p><h2 id="home-arrivals" className="text-2xl font-semibold tracking-tight">New arrivals</h2></div><div className="flex gap-1"><button type="button" aria-label="Previous arrivals" onClick={() => scrollArrivals(-1)} className="grid size-10 place-items-center rounded-full border border-neutral-200 bg-white hover:bg-neutral-50"><ChevronLeft size={17} /></button><button type="button" aria-label="Next arrivals" onClick={() => scrollArrivals(1)} className="grid size-10 place-items-center rounded-full border border-neutral-200 bg-white hover:bg-neutral-50"><ChevronRight size={17} /></button></div></div>
        <div ref={arrivals} tabIndex={0} aria-label="New arrivals, scroll to browse" className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-4 pt-1 [scrollbar-width:thin]">{products.slice(-8).reverse().map((product) => <div key={product.id} className="w-[240px] shrink-0 snap-start sm:w-[260px]"><ProductCard product={product} /></div>)}</div>
      </section>

      {recentProducts.length > 0 && <section aria-labelledby="home-recent"><div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="mb-2 text-[10px] font-semibold uppercase tracking-[.18em] text-[#947449]">Take another look</p><h2 id="home-recent" className="text-2xl font-semibold tracking-tight">Recently viewed</h2></div><button type="button" disabled={clearHistory.isPending} onClick={() => clearHistory.mutate()} className="min-h-10 text-xs font-medium text-neutral-500 underline underline-offset-4 hover:text-neutral-950">Clear history</button></div><div className="flex snap-x gap-4 overflow-x-auto pb-4 pt-1 [scrollbar-width:thin]">{recentProducts.map((product) => <div key={product.id} className="w-[240px] shrink-0 snap-start sm:w-[260px]"><ProductCard product={product} /></div>)}</div>{clearHistory.isError && <p role="alert" className="text-xs text-red-700">Couldn’t clear history. Please try again.</p>}</section>}

      <Link to="/wishlist" className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-neutral-200/70 bg-white p-5 sm:p-6"><div><h2 className="text-lg font-semibold tracking-tight">A little list of things you love.</h2><p className="mt-2 text-sm text-neutral-500">{wishlist?.length ? `${wishlist.length} finds saved. Pick up where you left off.` : 'Tap a heart to start saving your favourite finds.'}</p></div><span className="inline-flex items-center gap-2 rounded-full bg-neutral-100 px-4 py-3 text-xs font-medium">Your wishlist<ArrowRight size={15} /></span></Link>
      <HomeServiceLinks />
      <NewsletterSection />
    </main>
    <footer id="footer" className="border-t border-neutral-200/70 bg-white"><div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-7 px-4 py-8 sm:px-6 md:flex-row md:items-start"><div><Link to="/" className="text-xl font-bold tracking-tight">Stuffsus<span className="text-[#a58350]">.</span></Link><p className="mt-2 text-xs text-neutral-400">Thoughtful finds for your everyday.</p></div><nav aria-label="Footer navigation" className="grid grid-cols-2 gap-x-10 gap-y-3 text-xs text-neutral-500 sm:grid-cols-4"><Link to="/help">Help Center</Link><Link to="/track-order">Track Order</Link><Link to="/rewards">Rewards</Link><Link to="/gift-cards">Gift Cards</Link><Link to="/deals">Deals</Link><Link to="/collections">Collections</Link><Link to="/contact">Contact</Link><Link to="/about">About</Link><Link to="/shop" search={{}}>Shop</Link><Link to="/account">My account</Link><Link to="/orders">Orders</Link><Link to="/returns">Returns</Link></nav></div></footer>
  </div>;
}
