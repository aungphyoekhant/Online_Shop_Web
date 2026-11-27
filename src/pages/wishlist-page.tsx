import { Link } from '@tanstack/react-router';
import { ArrowRight, ChevronRight, Heart } from 'lucide-react';
import { useWishlist } from '@/features/catalog/saved-products';
import { seedProducts } from '@/data/seed-data';
import { ProductCard } from '@/components/catalog/product-card';

export function WishlistPage() {
  const { data: ids, isLoading } = useWishlist();
  const products = (ids ?? []).flatMap((id) => { const product = seedProducts.find((item) => item.id === id); return product ? [product] : []; });
  return <div className="min-h-screen bg-[#f8f9fa] pt-16 sm:pt-[72px]">
    <section className="border-b border-neutral-200/70 bg-white"><div className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6 sm:py-10"><div className="mb-4 flex items-center gap-2 text-xs text-neutral-400"><Link to="/" className="hover:text-neutral-800">Home</Link><ChevronRight size={12} /><span>Wishlist</span></div><h1 className="text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">Your favourites<span className="text-[#a58350]">.</span></h1><p className="mt-3 text-sm text-neutral-500">Good finds, saved for another look.</p></div></section>
    <main className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6">
      <p role="status" className="mb-5 text-xs text-neutral-500">{isLoading ? 'Loading your favourites…' : `${products.length} saved ${products.length === 1 ? 'product' : 'products'}`}</p>
      {products.length ? <div className="grid grid-cols-1 gap-4 min-[380px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div> : !isLoading && <div className="rounded-3xl border border-dashed border-neutral-200 bg-white px-6 py-16 text-center"><Heart size={32} strokeWidth={1.4} className="mx-auto mb-5 text-neutral-300" /><h2 className="text-xl font-semibold">Keep the ones you love.</h2><p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-neutral-500">Tap the heart on any product to save it here. Your favourites stay in this browser.</p><Link to="/shop" search={{}} className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-neutral-950 px-6 text-sm text-white">Explore shop<ArrowRight size={16} /></Link></div>}
    </main>
  </div>;
}
