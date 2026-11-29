import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { ArrowRight, Check, ChevronDown, ChevronRight, Heart, Maximize2, Minus, Package, Plus, ShieldCheck, Star, Truck, X } from 'lucide-react';
import { PiShoppingCartThin } from 'react-icons/pi';
import { useProduct } from '@/features/catalog/catalog.api';
import { useRecordProductView, useToggleWishlist, useWishlist } from '@/features/catalog/saved-products';
import { useCartMutation, useProductReviews } from '@/features/customer/customer.api';
import { useAuth } from '@/features/auth/auth-provider';
import type { Product } from '@/features/catalog/catalog.types';
import { useShoppingOverlays } from '@/components/layout/shopping-overlays';
import { ProductCard } from '@/components/catalog/product-card';
import { Button } from '@/components/ui/button';
import { seedProducts } from '@/data/seed-data';
import { formatPrice } from '@/lib/utils';

function Gallery({ product }: { product: Product }) {
  const [imageIndex, setImageIndex] = useState(() => Math.max(0, product.images.findIndex((item) => item.isPrimary)));
  const [zoom, setZoom] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const image = product.images[imageIndex];
  useEffect(() => {
    const element = dialog.current;
    if (!zoom || !element) return;
    element.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { element.close(); document.body.style.overflow = overflow; };
  }, [zoom]);
  return <div className="min-w-0">
    <button type="button" disabled={!image} onClick={() => setZoom(true)} aria-label={`Enlarge image of ${product.name}`} aria-haspopup="dialog" style={{ height: 'clamp(180px, 32vw, 340px)' }} className="group relative grid w-full place-items-center overflow-hidden rounded-2xl border border-neutral-200/60 bg-white focus-visible:outline-2">
      {image ? <img src={image.url} alt={image.altText ?? product.name} className="absolute inset-0 size-full object-contain p-4 transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none sm:p-6" /> : <Package size={48} className="text-neutral-200" />}
      {image && <span className="absolute bottom-4 right-4 grid size-10 place-items-center rounded-full border border-neutral-200 bg-white/90 text-neutral-500"><Maximize2 size={16} /></span>}
    </button>
    {product.images.length > 1 && <div className="mt-3 flex gap-2 overflow-x-auto py-1">{product.images.map((item, index) => <button key={item.url} type="button" aria-label={`View image ${index + 1}`} aria-pressed={imageIndex === index} onClick={() => setImageIndex(index)} className={`size-16 shrink-0 overflow-hidden rounded-xl border bg-white p-2 ${imageIndex === index ? 'border-neutral-900' : 'border-neutral-200'}`}><img src={item.url} alt="" className="size-full object-contain" /></button>)}</div>}
    <p className="mt-3 text-center text-[11px] text-neutral-400">{image ? 'Tap the image for a closer look' : 'Product image unavailable'}</p>
    <dialog ref={dialog} aria-label={`${product.name} enlarged image`} onClose={() => setZoom(false)} onClick={(event) => { if (event.target === event.currentTarget) setZoom(false); }} className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-[850px] overflow-hidden rounded-2xl border-0 bg-white p-4 backdrop:bg-black/40 backdrop:backdrop-blur-sm"><div className="relative"><button type="button" autoFocus onClick={() => setZoom(false)} aria-label="Close enlarged image" className="absolute right-0 top-0 grid size-11 place-items-center rounded-full border border-neutral-200 bg-white"><X size={18} /></button>{zoom && image && <img src={image.url} alt={image.altText ?? product.name} className="max-h-[80dvh] w-full object-contain p-5" />}</div></dialog>
  </div>;
}

function ProductDetails({ product }: { product: Product }) {
  const navigate = useNavigate();
  const { authenticated, login } = useAuth();
  const { openCart } = useShoppingOverlays();
  const add = useCartMutation();
  const toggleWishlist = useToggleWishlist();
  const { data: wishlist } = useWishlist();
  const reviews = useProductReviews(product.id);
  const [variantId, setVariantId] = useState(product.variants[0]?.id ?? '');
  const [quantity, setQuantity] = useState(1);
  const [section, setSection] = useState<'details' | 'reviews'>('details');
  const variant = product.variants.find((item) => item.id === variantId);
  const price = variant?.priceOverride ?? product.basePrice;
  const saved = wishlist?.includes(product.id) ?? false;
  const average = reviews.data?.length ? reviews.data.reduce((sum, review) => sum + review.rating, 0) / reviews.data.length : null;
  const sameCategory = seedProducts.filter((item) => item.id !== product.id && item.category?.name === product.category?.name);
  const related = [...sameCategory, ...seedProducts.filter((item) => item.id !== product.id && item.category?.name !== product.category?.name)].slice(0, 4);
  const together = sameCategory.slice(0, 2);
  const highlights = [
    `Thoughtfully chosen for your ${product.category?.name?.toLowerCase() ?? 'everyday'} routine`,
    product.shortDescription ?? 'Simple, useful, and easy to make part of your everyday.',
    'A considered find from the Stuffsus collection',
  ];
  const purchase = (checkout: boolean) => {
    if (!authenticated) return login();
    if (!variant || add.isPending) return;
    add.mutate({ variantId: variant.id, quantity }, { onSuccess: () => { if (checkout) void navigate({ to: '/checkout' }); else openCart(); } });
  };

  return <>
    <div className="grid items-start gap-4 md:grid-cols-2 lg:gap-6">
      <Gallery product={product} />
      <section className="min-w-0 rounded-2xl border border-neutral-200/70 bg-white p-4 sm:p-5" aria-labelledby="product-title">
        <div className="flex items-center justify-between gap-3"><Link to="/shop" search={{ category: product.category?.name }} className="text-[10px] font-semibold uppercase tracking-[.16em] text-[#947449]">{product.category?.name ?? 'The collection'}</Link><button type="button" disabled={toggleWishlist.isPending} aria-label={`${saved ? 'Remove from' : 'Save to'} wishlist`} aria-pressed={saved} onClick={() => toggleWishlist.mutate(product.id)} className={`grid size-11 place-items-center rounded-full border border-neutral-200 transition active:scale-95 ${saved ? 'text-rose-600' : 'text-neutral-500 hover:bg-neutral-50'}`}><Heart size={18} fill={saved ? 'currentColor' : 'none'} /></button></div>
        <h1 id="product-title" className="mt-2 text-xl font-semibold leading-tight tracking-tight text-neutral-950 sm:text-2xl">{product.name}</h1>
        <button type="button" onClick={() => { setSection('reviews'); document.getElementById('product-information')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); }} className="mt-2 inline-flex min-h-9 items-center gap-2 text-xs text-neutral-500"><Star size={14} className="text-[#a58350]" fill={average ? 'currentColor' : 'none'} />{reviews.isLoading ? 'Loading reviews…' : average ? `${average.toFixed(1)} · ${reviews.data?.length} reviews` : 'Read customer reviews'}<ChevronRight size={12} /></button>
        <div className="mt-2 border-y border-neutral-100 py-3"><p className="text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">{formatPrice(price, product.currency)}</p>{Number(product.compareAtPrice ?? 0) > Number(price) && <p className="mt-1 text-xs text-neutral-500"><del>{formatPrice(product.compareAtPrice ?? 0, product.currency)}</del><span className="ml-2">Spotlight saving</span></p>}<p className="mt-1 text-[11px] text-neutral-400">Price per item · {product.currency}</p></div>
        <p className="mt-3 text-xs leading-5 text-neutral-500">{product.shortDescription ?? `An everyday find from our ${product.category?.name.toLowerCase() ?? 'Stuffsus'} collection.`}</p>
        <div className="product-availability"><span className={variant ? 'product-in-stock' : 'product-out-stock'}><span aria-hidden="true" />{variant ? 'In stock · Ready to ship' : 'Currently unavailable'}</span><span><Truck size={14} />Estimated delivery in 2–4 days</span></div>
        {product.variants.length > 1 && <fieldset className="mt-5"><legend className="mb-3 text-xs font-medium text-neutral-600">Choose an option</legend><div className="flex flex-wrap gap-2">{product.variants.map((item) => <button key={item.id} type="button" disabled={add.isPending} aria-pressed={variantId === item.id} onClick={() => setVariantId(item.id)} className={`min-h-10 rounded-full border px-4 text-xs ${variantId === item.id ? 'border-neutral-950 bg-neutral-950 text-white' : 'border-neutral-200 text-neutral-500'}`}>{item.name ?? item.sku}</button>)}</div></fieldset>}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><label className="text-xs font-medium text-neutral-600">Quantity</label><div role="group" aria-label="Product quantity" className="inline-flex items-center rounded-full border border-neutral-200"><button type="button" aria-label="Decrease quantity" disabled={quantity <= 1 || add.isPending} onClick={() => setQuantity(quantity - 1)} className="grid size-11 cursor-pointer place-items-center rounded-full transition-colors hover:bg-neutral-100 active:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-30"><Minus size={14} /></button><span aria-live="polite" className="min-w-8 text-center text-sm tabular-nums">{quantity}</span><button type="button" aria-label="Increase quantity" disabled={quantity >= 99 || add.isPending} onClick={() => setQuantity(quantity + 1)} className="grid size-11 cursor-pointer place-items-center rounded-full transition-colors hover:bg-neutral-100 active:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-30"><Plus size={14} /></button></div></div>
        {quantity > 1 && <p className="mt-3 text-right text-xs text-neutral-500">{quantity} items · {formatPrice(Number(price) * quantity, product.currency)}</p>}
        <div className="mt-3 grid grid-cols-2 gap-2"><Button disabled={!variant || add.isPending} onClick={() => purchase(false)} variant="outline" className="h-11 gap-2 px-3 text-xs active:scale-95"><PiShoppingCartThin size={18} />Add to Cart</Button><Button disabled={!variant || add.isPending} onClick={() => purchase(true)} className="h-11 gap-2 px-3 text-xs active:scale-95">Buy now<ArrowRight size={15} /></Button></div>
        <div role="status" className="mt-3 text-xs text-neutral-500">{add.isPending ? 'Adding to your bag…' : !variant ? 'This product has no available options.' : 'Choose delivery and payment at checkout.'}</div>
        {add.isError && <p role="alert" className="mt-3 text-xs text-red-700">Couldn’t add this product. Please try again.</p>}{toggleWishlist.isError && <p role="alert" className="mt-3 text-xs text-red-700">Couldn’t save your wishlist. Please try again.</p>}
        <details className="mt-3 border-t border-neutral-100 pt-2"><summary className="flex min-h-10 cursor-pointer list-none items-center justify-between text-xs font-medium text-neutral-600">Product information<ChevronDown size={14} /></summary><dl className="mt-3 space-y-3 text-xs"><div className="flex justify-between gap-4"><dt className="text-neutral-400">SKU</dt><dd className="break-all text-right">{variant?.sku ?? '—'}</dd></div><div className="flex justify-between gap-4"><dt className="text-neutral-400">Category</dt><dd>{product.category?.name ?? 'Other'}</dd></div><div className="flex justify-between gap-4"><dt className="text-neutral-400">Option</dt><dd>{variant?.name ?? 'Standard'}</dd></div></dl></details>
      </section>
    </div>

    <section className="product-highlights" aria-labelledby="product-highlights-heading"><div><span className="account-eyebrow"><ShieldCheck size={13} />WHY IT BELONGS</span><h2 id="product-highlights-heading">A few good things about it.</h2></div><ul>{highlights.map((highlight) => <li key={highlight}><Check size={15} />{highlight}</li>)}</ul></section>

    <section id="product-information" aria-label="Product details and reviews" className="mt-5 scroll-mt-24 overflow-hidden rounded-2xl border border-neutral-200/70 bg-white">
      <div role="group" aria-label="Product information sections" className="flex gap-2 border-b border-neutral-100 px-4 sm:px-6">{(['details', 'reviews'] as const).map((name) => <button key={name} type="button" aria-pressed={section === name} onClick={() => setSection(name)} className={`relative min-h-14 px-3 text-xs font-medium sm:text-sm ${section === name ? 'text-neutral-950 after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-neutral-950' : 'text-neutral-400'}`}>{name === 'details' ? 'About this product' : `Reviews (${reviews.data?.length ?? 0})`}</button>)}</div>
      <div className="p-4 sm:p-5">{section === 'details' ? <div className="max-w-2xl"><h2 className="text-lg font-semibold">A closer look at {product.name}</h2><p className="mt-3 text-sm leading-7 text-neutral-500">{product.shortDescription ?? `Explore this find from the Stuffsus ${product.category?.name ?? 'everyday'} collection. Review the available option, price, and quantity before adding it to your bag. Save it to your wishlist if you’d like to come back later.`}</p><Link to="/shop" search={{ category: product.category?.name }} className="mt-5 inline-flex min-h-10 items-center gap-2 text-xs font-medium text-neutral-700">Explore more {product.category?.name?.toLowerCase() ?? 'products'}<ArrowRight size={14} /></Link></div> : reviews.isLoading ? <p className="text-sm text-neutral-500">Loading reviews…</p> : reviews.isError ? <div role="alert"><p className="text-sm text-neutral-500">Couldn’t load reviews.</p><Button variant="outline" onClick={() => void reviews.refetch()} className="mt-3">Try again</Button></div> : reviews.data?.length ? <div className="divide-y divide-neutral-100">{reviews.data.map((review) => <article key={review.id} className="py-5 first:pt-0"><div className="flex flex-wrap justify-between gap-3"><p className="text-sm font-medium">{review.user?.displayName ?? 'Customer'}</p><span aria-label={`${review.rating} out of 5 stars`} className="flex items-center gap-1 text-[#a58350]">{Array.from({ length: 5 }, (_, index) => <Star key={index} size={12} fill={index < review.rating ? 'currentColor' : 'none'} />)}</span></div>{review.title && <h3 className="mt-3 text-sm font-medium">{review.title}</h3>}{review.body && <p className="mt-2 text-sm leading-6 text-neutral-500">{review.body}</p>}<time dateTime={review.createdAt} className="mt-3 block text-[11px] text-neutral-400">{new Date(review.createdAt).toLocaleDateString()}</time></article>)}</div> : <div className="py-5 text-center"><Star size={25} className="mx-auto mb-4 text-neutral-300" /><h2 className="text-base font-semibold">No reviews yet</h2><p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-neutral-500">Purchased this product? Share your experience from a completed order.</p><Link to="/orders" className="mt-4 inline-flex min-h-10 items-center text-xs font-medium underline underline-offset-4">Go to your orders</Link></div>}</div>
    </section>

    {together.length > 0 && <section className="product-together" aria-labelledby="product-together-heading"><div className="product-section-heading"><div><span className="account-eyebrow"><Heart size={13} />PAIR IT WITH</span><h2 id="product-together-heading">Frequently bought together.</h2><p>Complete the everyday setup with a few thoughtful extras.</p></div><Button variant="outline" onClick={() => { if (!authenticated) return login(); const ids = [product, ...together].flatMap((item) => item.variants[0]?.id ? [item.variants[0].id] : []); ids.forEach((id) => add.mutate({ variantId: id, quantity: 1 })); }} disabled={add.isPending} className="shrink-0 gap-2 text-xs"><PiShoppingCartThin size={17} />{add.isPending ? 'Adding…' : 'Add the set'}</Button></div><div className="product-together-grid"><div className="product-together-item is-current"><img src={product.images[0]?.url} alt="" /><span><small>This product</small><strong>{product.name}</strong><b>{formatPrice(price, product.currency)}</b></span></div>{together.map((item) => <Link key={item.id} to="/products/$slug" params={{ slug: item.slug }} className="product-together-item"><img src={item.images[0]?.url} alt="" /><span><small>Pairs nicely</small><strong>{item.name}</strong><b>{formatPrice(item.variants[0]?.priceOverride ?? item.basePrice, item.currency)}</b></span><ArrowRight size={14} /></Link>)}</div></section>}
    <section aria-labelledby="related-products" className="mt-7"><div className="mb-5 flex items-end justify-between gap-4"><div><span className="account-eyebrow">FROM THE SAME WORLD</span><h2 id="related-products" className="mt-2 text-xl font-semibold tracking-tight">Similar products.</h2></div><Link to="/shop" search={{ category: product.category?.name }} className="inline-flex shrink-0 items-center gap-1 text-xs text-neutral-500">See all<ArrowRight size={14} /></Link></div><div className="grid grid-cols-1 gap-4 min-[380px]:grid-cols-2 lg:grid-cols-4">{related.map((item) => <ProductCard key={item.id} product={item} />)}</div></section>
  </>;
}

function ProductContent({ slug }: { slug: string }) {
  const { data, isLoading, isError, refetch } = useProduct(slug);
  return <div className="min-h-screen bg-[#f8f9fa] pt-16 sm:pt-[72px]"><main style={{ maxWidth: 1080 }} className="mx-auto px-4 pb-12 pt-4 sm:px-6 sm:pt-5">
    <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-xs text-neutral-400"><Link to="/">Home</Link><ChevronRight size={12} /><Link to="/shop" search={{}}>Shop</Link>{data?.category && <><ChevronRight size={12} /><Link to="/shop" search={{ category: data.category.name }}>{data.category.name}</Link></>}{data && <><ChevronRight size={12} /><span className="text-neutral-600">{data.name}</span></>}</nav>
    {isLoading ? <div aria-label="Loading product" className="grid gap-4 md:grid-cols-2"><div className="h-[190px] sm:h-[280px] lg:h-[340px] animate-pulse rounded-2xl bg-neutral-200/60 motion-reduce:animate-none" /><div className="h-80 animate-pulse rounded-2xl bg-neutral-200/60 motion-reduce:animate-none" /></div> : isError || !data ? <div role="alert" className="rounded-2xl border bg-white p-10 text-center"><h1 className="text-xl font-semibold">Product unavailable</h1><p className="mt-3 text-sm text-neutral-500">We couldn’t load this product.</p><Button variant="outline" onClick={() => void refetch()} className="mt-5">Try again</Button><Link to="/shop" search={{}} className="ml-4 text-sm underline">Back to shop</Link></div> : <ProductDetails key={data.id} product={data} />}
  </main></div>;
}

export function ProductPage() { const { slug } = useParams({ from: '/products/$slug' }); useRecordProductView(slug); return <ProductContent slug={slug} />; }
