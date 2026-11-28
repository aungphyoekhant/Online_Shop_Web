import { useState } from 'react';
import { Link, useSearch } from '@tanstack/react-router';
import { ArrowRight, Heart, MailOpen } from 'lucide-react';
import { seedProducts } from '@/data/seed-data';
import { giftShareProducts } from '@/features/catalog/customer-perks.store';
import { ProductCard } from '@/components/catalog/product-card';
import { Button } from '@/components/ui/button';
export function GiftListPage() {
  const { items, from, message } = useSearch({ from: '/gift-list' });
  const [open, setOpen] = useState(false);
  const products = giftShareProducts(items, seedProducts);
  return <main className="gift-list-page"><div className="perks-public-heading"><span className="account-eyebrow">A LITTLE LIST, SHARED WITH LOVE</span><h1>{from ? `A gift list from ${from}` : 'A little something to wish for.'}</h1><p>Someone saved a few good finds for you to explore.</p></div>{!products.length ? <div className="perks-empty"><h2>This gift list is empty or unavailable.</h2><Link to="/shop" search={{}}>Explore the shop<ArrowRight size={14} /></Link></div> : !open ? <button className="gift-envelope" onClick={() => setOpen(true)} aria-label="Open shared gift list"><span className="gift-envelope-flap" /><Heart size={25} /><strong>There’s a little list inside.</strong><span>Tap to open<ArrowRight size={14} /></span></button> : <section className="gift-list-reveal" aria-label="Shared gift list"><div className="gift-letter"><MailOpen size={22} /><p>{message || 'A few favourites, picked with care.'}</p><span>{products.length} wishes · Browse at your own pace</span></div><div className="promo-product-grid">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div></section>}<Link className="gift-list-home" to="/">Discover Stuffsus<ArrowRight size={14} /></Link></main>;
}
