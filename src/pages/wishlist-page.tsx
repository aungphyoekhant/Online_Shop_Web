import { useEffect, useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Check, ChevronRight, FolderHeart, Heart, Share2, ShoppingCart, SlidersHorizontal, Tag, Trash2 } from 'lucide-react';
import { useCartMutation } from '@/features/customer/customer.api';
import { useToggleWishlist, useWishlist } from '@/features/catalog/saved-products';
import { seedProducts } from '@/data/seed-data';
import { ProductCard } from '@/components/catalog/product-card';
import type { Product } from '@/features/catalog/catalog.types';
import { productPrice } from '@/features/catalog/discovery';

type Sort = 'recent' | 'price-low' | 'price-high' | 'sale';
const folderNames = ['All saved', 'For home', 'Gift ideas', 'For later'];

export function WishlistPage() {
  const { data: ids, isLoading } = useWishlist();
  const addToCart = useCartMutation();
  const toggleWishlist = useToggleWishlist();
  const [sort, setSort] = useState<Sort>('recent');
  const [folder, setFolder] = useState('All saved');
  const [folders, setFolders] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState(false);
  useEffect(() => { try { const saved = JSON.parse(localStorage.getItem('stuffsus.demo.wishlist.folders') ?? '{}'); if (saved && typeof saved === 'object') setFolders(saved); } catch { /* Keep default folders when storage is unavailable. */ } }, []);
  useEffect(() => { try { localStorage.setItem('stuffsus.demo.wishlist.folders', JSON.stringify(folders)); } catch { /* Folder labels remain usable for this session. */ } }, [folders]);
  const products = (ids ?? []).flatMap((id) => { const product = seedProducts.find((item) => item.id === id); return product ? [product] : []; });
  const visible = useMemo(() => products.filter((product) => folder === 'All saved' || folders[product.id] === folder).sort((a, b) => sort === 'price-low' ? productPrice(a) - productPrice(b) : sort === 'price-high' ? productPrice(b) - productPrice(a) : sort === 'sale' ? Number(b.compareAtPrice ?? 0) - productPrice(b) - (Number(a.compareAtPrice ?? 0) - productPrice(a)) : (ids ?? []).indexOf(a.id) - (ids ?? []).indexOf(b.id)), [products, folder, folders, sort, ids]);
  const saleCount = products.filter((product) => Number(product.compareAtPrice ?? 0) > productPrice(product)).length;
  const similar = products[0] ? seedProducts.filter((product) => product.category?.name === products[0].category?.name && !products.some((saved) => saved.id === product.id)).slice(0, 3) : [];
  const addAll = () => products.forEach((product) => { const variantId = product.variants[0]?.id; if (variantId) addToCart.mutate({ variantId, quantity: 1 }); });
  const moveToCart = (product: Product) => { const variantId = product.variants[0]?.id; if (!variantId) return; addToCart.mutate({ variantId, quantity: 1 }, { onSuccess: () => toggleWishlist.mutate(product.id) }); };
  const share = async () => { const text = `My Stuffsus wishlist: ${products.map((product) => product.name).join(', ')}`; try { if (navigator.share) await navigator.share({ title: 'My Stuffsus wishlist', text }); else await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { setCopied(false); } };

  return <div className="min-h-screen bg-[#f8f9fa] pt-16 sm:pt-[72px]">
    <section className="border-b border-neutral-200/70 bg-white"><div className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6 sm:py-10"><div className="mb-4 flex items-center gap-2 text-xs text-neutral-400"><Link to="/" className="hover:text-neutral-800">Home</Link><ChevronRight size={12} /><span>Wishlist</span></div><div className="flex flex-wrap items-end justify-between gap-5"><div><h1 className="text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">Your favourites<span className="text-[#a58350]">.</span></h1><p className="mt-3 text-sm text-neutral-500">Good finds, saved for another look.</p></div>{products.length > 0 && <div className="flex flex-wrap gap-2"><button type="button" className="wishlist-header-button" onClick={addAll} disabled={addToCart.isPending}><ShoppingCart size={15} />Add all to cart</button><button type="button" className="wishlist-header-button" onClick={() => void share()}><Share2 size={15} />{copied ? 'Copied' : 'Share wishlist'}</button></div>}</div></div></section>
    <main className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6">
      <div className="wishlist-toolbar"><p role="status">{isLoading ? 'Loading your favourites…' : `${products.length} saved ${products.length === 1 ? 'product' : 'products'}`}</p>{products.length > 0 && <div className="wishlist-toolbar-controls"><label><SlidersHorizontal size={14} /><select value={sort} onChange={(event) => setSort(event.target.value as Sort)} aria-label="Sort wishlist"><option value="recent">Recently added</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="sale">Biggest saving</option></select></label><div className="wishlist-folders">{folderNames.map((name) => <button key={name} type="button" aria-pressed={folder === name} onClick={() => setFolder(name)}>{name}</button>)}</div></div>}</div>
      {saleCount > 0 && <div className="wishlist-alert"><Tag size={17} /><span><strong>{saleCount} price drop{saleCount === 1 ? '' : 's'}.</strong> Something you saved costs less now.</span></div>}
      {visible.length ? <div className="wishlist-grid">{visible.map((product) => { const sale = Number(product.compareAtPrice ?? 0) > productPrice(product); const available = Boolean(product.variants[0]); return <div className="wishlist-item" key={product.id}><ProductCard product={product} /><div className="wishlist-item-meta"><span className={available ? 'is-stocked' : 'is-unavailable'}>{available ? 'In stock' : 'Unavailable'}</span>{sale && <span className="is-sale">Price dropped</span>}<select aria-label={`Move ${product.name} to a folder`} value={folders[product.id] ?? ''} onChange={(event) => setFolders({ ...folders, [product.id]: event.target.value })}><option value="">Add to folder</option>{folderNames.slice(1).map((name) => <option key={name} value={name}>{name}</option>)}</select></div><div className="wishlist-item-actions"><button type="button" onClick={() => moveToCart(product)} disabled={!available || addToCart.isPending}><ShoppingCart size={14} />Move to cart</button><button type="button" onClick={() => toggleWishlist.mutate(product.id)} aria-label={`Remove ${product.name} from wishlist`}><Trash2 size={14} />Remove</button></div></div>; })}</div> : !isLoading && <div className="rounded-3xl border border-dashed border-neutral-200 bg-white px-6 py-16 text-center"><Heart size={32} strokeWidth={1.4} className="mx-auto mb-5 text-neutral-300" /><h2 className="text-xl font-semibold">Keep the ones you love.</h2><p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-neutral-500">Tap a heart on any product to save it here.</p><Link to="/shop" search={{}} className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-neutral-950 px-6 text-sm text-white">Explore shop<ArrowRight size={16} /></Link></div>}
      {similar.length > 0 && <section className="wishlist-similar" aria-labelledby="wishlist-similar-heading"><div><span className="account-eyebrow"><FolderHeart size={13} />YOU MAY ALSO LIKE</span><h2 id="wishlist-similar-heading">Complete your saved collection.</h2><p>Similar finds based on your favourites.</p></div><div className="wishlist-similar-grid">{similar.map((product) => <Link key={product.id} to="/products/$slug" params={{ slug: product.slug }}><img src={product.images[0]?.url} alt="" /><span><strong>{product.name}</strong><b>{product.currency} {productPrice(product).toFixed(2)}</b></span><ArrowRight size={14} /></Link>)}</div></section>}
      {copied && <p className="wishlist-status" role="status"><Check size={14} /> Wishlist copied.</p>}
    </main>
  </div>;
}
