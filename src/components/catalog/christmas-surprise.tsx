import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Sparkles, TreePine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Product } from '@/features/catalog/catalog.types';
import { productPrice } from '@/features/catalog/discovery';
import { nextSurprise } from '@/features/catalog/experiences';

type Reveal = { kind: 'closed' } | { kind: 'opening'; product: Product } | { kind: 'revealed'; product: Product };
export function ChristmasSurprise({ products }: { products: Product[] }) {
  const [reveal, setReveal] = useState<Reveal>({ kind: 'closed' });
  const [seen, setSeen] = useState<string[]>([]);
  useEffect(() => {
    if (reveal.kind !== 'opening') return;
    const timer = window.setTimeout(() => setReveal({ kind: 'revealed', product: reveal.product }), 850);
    return () => window.clearTimeout(timer);
  }, [reveal]);
  const eligible = products.some((product) => product.currency === 'USD' && product.variants.length > 0 && productPrice(product) <= 100);
  if (!eligible) return null;
  const open = () => {
    const product = nextSurprise(products, 100, seen);
    if (!product) return;
    setSeen([...seen, product.id].slice(-products.length));
    setReveal({ kind: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'revealed' : 'opening', product });
  };
  return <section className="christmas-surprise" data-state={reveal.kind} aria-labelledby="christmas-surprise-title">
    <TreePine aria-hidden="true" className="christmas-tree" size={72} strokeWidth={1} />
    <div className="christmas-copy"><span className="christmas-eyebrow"><Sparkles size={12} />A LITTLE FESTIVE DISCOVERY</span><h2 id="christmas-surprise-title">A little wonder,<br />wrapped for you.</h2><p>Unwrap a product idea under $100.<br />A little inspiration for your Christmas list.</p><span className="christmas-caption">Tap the box. Find something lovely.</span></div>
    <div className="christmas-stage">
      {reveal.kind !== 'revealed' ? <div className="christmas-box-scene"><span className="christmas-spark christmas-spark-one" aria-hidden="true">✧</span><span className="christmas-spark christmas-spark-two" aria-hidden="true">✦</span><span className="christmas-spark christmas-spark-three" aria-hidden="true">✧</span><button className="christmas-box" aria-label="Open Christmas surprise box" disabled={reveal.kind === 'opening'} onClick={open}><span className="christmas-box-shadow" /><span className="christmas-box-body"><span className="christmas-box-ribbon" /><span className="christmas-box-mark">S.</span></span><span className="christmas-box-lid"><span className="christmas-bow christmas-bow-left" /><span className="christmas-bow christmas-bow-right" /><span className="christmas-lid-ribbon" /></span></button><p role="status">{reveal.kind === 'opening' ? 'Unwrapping your next good find…' : 'A surprise is waiting inside.'}</p></div> : <div className="christmas-reveal" aria-live="polite"><span className="christmas-eyebrow"><Sparkles size={12} />UNWRAPPED FOR YOU</span><Link to="/products/$slug" params={{ slug: reveal.product.slug }} className="christmas-find">{reveal.product.images[0]?.url && <img src={reveal.product.images[0].url} alt="" />}<span><strong>{reveal.product.name}</strong><small>{reveal.product.category?.name}</small><b>{new Intl.NumberFormat('en', { style: 'currency', currency: reveal.product.currency }).format(productPrice(reveal.product))}</b></span><ArrowRight size={15} /></Link><div className="christmas-reveal-actions"><Link to="/products/$slug" params={{ slug: reveal.product.slug }}>Take a closer look<ArrowRight size={13} /></Link><Button variant="outline" onClick={() => setReveal({ kind: 'closed' })}>Another surprise</Button></div></div>}
    </div>
    <span className="christmas-corner-note" aria-hidden="true">Thoughtful finds. A little Christmas magic.</span>
  </section>;
}
