import { useMemo, useState } from 'react';
import { ArrowRight, Gift, Headphones, Quote, Sparkles, Star, Ticket, WandSparkles } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import type { Product } from '@/features/catalog/catalog.types';
import { productPrice } from '@/features/catalog/discovery';
import { ProductCard } from './product-card';

const reviews = [
  { quote: 'The little details make shopping here feel lovely.', name: 'May', item: 'Home & Living' },
  { quote: 'Found exactly what I needed for my desk.', name: 'Thiri', item: 'Desk setup' },
  { quote: 'Fast, simple, and the product was even nicer in person.', name: 'Aung', item: 'Everyday finds' },
];

export function HomeExcitement({ products }: { products: Product[] }) {
  const [spinning, setSpinning] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product>();
  const [wheelRotation, setWheelRotation] = useState(0);
  const [budget, setBudget] = useState(50);
  const [mystery, setMystery] = useState<Product>();
  const newProducts = products.slice(-4).reverse();
  const recommended = products.filter((product) => product.isFeatured).slice(0, 4);
  const fallbackRecommendations = recommended.length ? recommended : products.slice(0, 4);
  const mysteryPool = useMemo(() => products.filter((product) => productPrice(product) <= budget), [products, budget]);
  const wheelProducts = products.slice(0, 6);

  const spin = () => {
    if (spinning) return;
    setSpinning(true);
    const selectedIndex = Math.floor(Math.random() * wheelProducts.length);
    const picked = wheelProducts[selectedIndex];
    setSelectedProduct(undefined);
    setWheelRotation((current) => { const currentOffset = ((current % 360) + 360) % 360; return current + 720 - selectedIndex * 60 - currentOffset; });
    window.setTimeout(() => { setSelectedProduct(picked); setSpinning(false); }, 1600);
  };

  const revealMystery = () => setMystery(mysteryPool[Math.floor(Math.random() * mysteryPool.length)]);

  return <div className="home-excitement">
    <section className="excitement-spin" aria-labelledby="spin-to-win">
      <div><span className="account-eyebrow"><Gift size={13} />A LITTLE EXTRA</span><h2 id="spin-to-win">Spin for a small surprise.</h2><p>One spin for today. See what your next good find unlocks.</p></div>
      <div className="spin-play-area"><div className="spin-wheel"><div className="spin-wheel-items" style={{ transform: `rotate(${wheelRotation}deg)` }}>{wheelProducts.map((product) => <span key={product.id}><img src={product.images[0]?.url} alt="" /></span>)}</div><strong>{selectedProduct ? selectedProduct.name : 'PICK'}</strong><i /></div><button type="button" className="excitement-primary" onClick={spin} disabled={spinning || !wheelProducts.length}>{spinning ? 'Finding your surprise…' : selectedProduct ? 'Spin again tomorrow' : 'Spin to pick'}<Sparkles size={15} /></button>{selectedProduct && <Link to="/products/$slug" params={{ slug: selectedProduct.slug }} className="spin-result"><img src={selectedProduct.images[0]?.url} alt="" /><span><small>Your pick</small><strong>{selectedProduct.name}</strong><b>{new Intl.NumberFormat('en', { style: 'currency', currency: selectedProduct.currency }).format(productPrice(selectedProduct))}</b></span><ArrowRight size={14} /></Link>}</div>
    </section>

    <section aria-labelledby="recommended-for-you"><div className="excitement-heading"><div><span className="account-eyebrow"><WandSparkles size={13} />JUST FOR YOU</span><h2 id="recommended-for-you">You might like these.</h2></div><Link to="/shop" search={{}} className="excitement-link">See all<ArrowRight size={15} /></Link></div><div className="excitement-product-grid">{fallbackRecommendations.map((product) => <ProductCard key={product.id} product={product} />)}</div></section>

    <section className="excitement-proof" aria-labelledby="customer-love"><div><span className="account-eyebrow"><Quote size={13} />A LITTLE LOVE</span><h2 id="customer-love">Good finds, happily found.</h2><p>Real words from people making their everyday a little more them.</p></div><div className="proof-rating"><strong>4.9</strong><span>{Array.from({ length: 5 }, (_, index) => <Star key={index} size={14} fill="currentColor" />)}</span><small>from 128 happy finds</small></div><div className="proof-quote"><p>“{reviews[0].quote}”</p><span>— {reviews[0].name} · {reviews[0].item}</span></div></section>

    <section className="excitement-mystery" aria-labelledby="mystery-find"><div><span className="account-eyebrow"><Ticket size={13} />A LITTLE CURIOSITY</span><h2 id="mystery-find">Find my mystery pick.</h2><p>Choose your comfort budget and we’ll reveal one good find.</p><div className="mystery-budgets">{[25, 50, 100].map((value) => <button key={value} type="button" aria-pressed={budget === value} onClick={() => { setBudget(value); setMystery(undefined); }}>Under ${value}</button>)}</div><button type="button" className="excitement-primary" onClick={revealMystery} disabled={!mysteryPool.length}>Reveal my find< WandSparkles size={15} /></button></div>{mystery ? <Link to="/products/$slug" params={{ slug: mystery.slug }} className="mystery-result"><img src={mystery.images[0]?.url} alt="" /><span><small>Your mystery pick</small><strong>{mystery.name}</strong><b>{new Intl.NumberFormat('en', { style: 'currency', currency: mystery.currency }).format(productPrice(mystery))}</b></span><ArrowRight size={16} /></Link> : <div className="mystery-placeholder"><Sparkles size={25} /><span>Your surprise is one click away.</span></div>}</section>

    <section aria-labelledby="new-drop"><div className="excitement-heading"><div><span className="account-eyebrow"><Headphones size={13} />JUST LANDED</span><h2 id="new-drop">New things to notice.</h2></div><Link to="/shop" search={{}} className="excitement-link">Explore all<ArrowRight size={15} /></Link></div><div className="excitement-product-grid">{newProducts.map((product) => <ProductCard key={product.id} product={product} badge="Just landed" />)}</div></section>
  </div>;
}
