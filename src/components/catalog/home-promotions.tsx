import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Check, Copy, Headphones, Tag } from 'lucide-react';
import { promotions } from '@/features/catalog/promotions';
import type { Product } from '@/features/catalog/catalog.types';
import { ProductCard } from './product-card';

export function HomePromotions({ products }: { products: Product[] }) {
  const [copied, setCopied] = useState('');
  const [message, setMessage] = useState('');
  const audio = products.filter((product) => product.category?.name === 'Audio').slice(0, 4);
  const copy = async (code: string) => {
    try { await navigator.clipboard.writeText(code); setCopied(code); setMessage(`${code} copied. Apply it at checkout.`); }
    catch { setCopied(''); setMessage(`Copy isn’t available. Enter ${code} at checkout.`); }
  };
  return <section className="home-promotions" aria-labelledby="home-offers-heading">
    <div className="promo-heading"><div><span className="account-eyebrow">A LITTLE EXTRA, FOR YOU</span><h2 id="home-offers-heading">Good things. Better prices.</h2><p>Thoughtful finds, with a little saving on top.</p></div><span className="promo-heading-tag"><Tag size={13} />Offers to enjoy</span></div>
    <div className="promo-offers">{promotions.map((offer, index) => {
      const product = products.find((product) => product.category?.name === (offer.category ?? 'Home')) ?? products[index];
      return <article key={offer.code} className={`promo-offer ${index === 0 ? 'promo-offer-dark' : ''}`}>
        <div className="promo-offer-copy"><span className="promo-offer-icon" aria-hidden="true"><Tag size={18} /></span><span className="promo-kicker">{offer.category ? `${offer.category} edit` : 'Across the collection'}</span><h3>{offer.title}</h3><p>{offer.description}</p><div className="promo-percent">{offer.percent}<span>%<small>OFF</small></span></div><p className="promo-terms">{offer.category ? `${offer.category} purchases` : 'Orders'} of ${offer.minimum}+ · Save up to ${offer.maximum} USD</p><Link to="/shop" search={{ category: offer.category }}>Shop {offer.category?.toLowerCase() ?? 'the collection'}<ArrowRight size={14} /></Link></div>
        {product?.images[0]?.url && <img src={product.images[0].url} alt={product.name} loading="lazy" className="promo-product" />}
        <div className="promo-coupon"><div><span>USE AT CHECKOUT</span><strong>{offer.code}</strong></div><button type="button" onClick={() => void copy(offer.code)} aria-label={`Copy code ${offer.code}`}>{copied === offer.code ? <Check size={14} /> : <Copy size={14} />}{copied === offer.code ? 'Copied' : 'Copy code'}</button></div>
      </article>;
    })}</div>
    <div className="promo-footnote"><p>One code per order. Discounts apply to eligible products in USD. Enter your code at checkout.</p><p role="status" aria-live="polite">{message}</p></div>
    {audio.length > 0 && <div className="promo-deals"><div className="promo-heading"><div><span className="account-eyebrow inline-flex items-center gap-1.5"><Headphones size={13} />THE AUDIO OFFER</span><h3>Your next listen, for less.</h3><p>15% off eligible audio purchases with AUDIO15 · $50 minimum, $50 maximum saving.</p></div><Link to="/shop" search={{ category: 'Audio' }}>Explore audio<ArrowRight size={14} /></Link></div><div className="promo-product-grid">{audio.map((product) => <ProductCard key={product.id} product={product} badge="15% with code" />)}</div></div>}
  </section>;
}
