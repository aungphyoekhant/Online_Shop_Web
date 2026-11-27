import { Link } from '@tanstack/react-router';
import { ArrowRight, CreditCard, RotateCcw, Truck } from 'lucide-react';
import { collections, matchesDiscovery } from '@/features/catalog/discovery';
import type { Product } from '@/features/catalog/catalog.types';
import { usePaymentMethods } from '@/features/customer/customer.api';

export function HomeDiscovery({ products }: { products: Product[] }) {
  return <div className="home-discovery">
    <section aria-labelledby="home-budget"><div className="discovery-heading"><div><span className="account-eyebrow">GOOD FINDS, YOUR BUDGET</span><h2 id="home-budget">A little something, within reach.</h2></div><span>Prices in USD</span></div><div className="discovery-budgets">{[25, 50, 100].map((budget) => { const count = products.filter((product) => matchesDiscovery(product, { maxPrice: budget })).length; return <Link key={budget} to="/shop" search={{ maxPrice: budget }}><div><span>FINDS UNDER</span><h3>${budget}</h3></div><div><span>{count} {count === 1 ? 'find' : 'finds'}</span><ArrowRight size={17} /></div></Link>; })}</div></section>
    <section aria-labelledby="home-lifestyle"><div className="discovery-heading"><div><span className="account-eyebrow">SHOP BY YOUR EVERYDAY</span><h2 id="home-lifestyle">Find your kind of collection.</h2></div></div><div className="discovery-collections">{collections.map((collection) => {
      const matches = products.filter((product) => matchesDiscovery(product, { collection: collection.id }));
      const images = collection.categories.flatMap((category) => { const product = matches.find((product) => product.category?.name === category); return product ? [product] : []; });
      return <Link key={collection.id} to="/shop" search={{ collection: collection.id }} className="discovery-collection"><div className="discovery-images">{images.map((product) => <img key={product.id} src={product.images[0]?.url} alt="" loading="lazy" />)}</div><div className="discovery-collection-copy"><span>{matches.length} FINDS</span><h3>{collection.title}</h3><p>{collection.description}</p><span className="discovery-explore">Explore collection<ArrowRight size={14} /></span></div></Link>;
    })}</div></section>
  </div>;
}

export function HomeServiceLinks() {
  const methods = usePaymentMethods();
  return <section className="home-service-links" aria-label="Shopping help">{[
    { icon: Truck, title: 'Follow every good find.', text: 'See your order status and shipment details in one place.', to: '/orders', action: 'Track your orders' },
    { icon: CreditCard, title: 'Pay your way.', text: methods.data?.map((method) => method.name).join(' · ') || 'See available payment options at checkout.', to: '/shop', action: 'Explore the shop' },
    { icon: RotateCcw, title: 'Something not quite right?', text: 'Request a return for a completed order and follow its progress.', to: '/returns', action: 'Visit your returns' },
  ].map(({ icon: Icon, title, text, to, action }) => <article key={title}><span className="discovery-service-icon"><Icon size={20} strokeWidth={1.5} /></span><div><h3>{title}</h3><p>{text}</p><Link to={to}>{action}<ArrowRight size={13} /></Link></div></article>)}</section>;
}
