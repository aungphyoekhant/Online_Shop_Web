import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, BellRing, Copy, Gift, Heart, PartyPopper, Sparkles, Star, Trash2, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DiscoveryDialog } from '@/components/ui/discovery-dialog';
import { useCurrentUser, useCustomerReturns, useOrders } from '@/features/customer/customer.api';
import { useRecentlyViewed, useWishlist } from '@/features/catalog/saved-products';
import { useCustomerPerks, usePerksAction } from '@/features/catalog/customer-perks';
import { giftShareSchema, loyaltyBalance, priceAlertState, type GiftBox } from '@/features/catalog/customer-perks.store';
import { recommendProducts } from '@/features/catalog/experiences';
import { productPrice } from '@/features/catalog/discovery';
import type { Product } from '@/features/catalog/catalog.types';
import { GiftBoxBuilder } from './gift-box-builder';
import { OrderCelebration } from './order-celebration';

const entries = [
  { id: 'alerts', title: 'Price-drop alerts', text: 'Keep an eye on the finds you love.', icon: BellRing },
  { id: 'finder', title: 'Find a thoughtful gift', text: 'For their day. Within your budget.', icon: Gift },
  { id: 'box', title: 'Build a gift box', text: 'Choose gifts, wrap, and your own words.', icon: Sparkles },
  { id: 'share', title: 'Share a little wish', text: 'An envelope full of your favourites.', icon: Heart },
  { id: 'personal', title: 'Your shopping corner', text: 'Saved designs and familiar favourites.', icon: UserRound },
  { id: 'celebrate', title: 'A little thank-you', text: 'Preview your order celebration.', icon: PartyPopper },
  { id: 'rewards', title: 'Little loyalty rewards', text: 'Good finds. Points. A little treat.', icon: Star },
] as const;
type Panel = typeof entries[number]['id'];
function SmallProduct({ product, close }: { product: Product; close: () => void }) {
  return <Link to="/products/$slug" params={{ slug: product.slug }} className="experience-product" onClick={close}><div><img src={product.images[0]?.url} alt="" loading="lazy" /></div><span><strong>{product.name}</strong><small>{product.category?.name}</small><b>{new Intl.NumberFormat('en', { style: 'currency', currency: product.currency }).format(productPrice(product))}</b></span><ArrowRight size={14} /></Link>;
}
function PriceAlerts({ products, close }: { products: Product[]; close: () => void }) {
  const wishlist = useWishlist();
  const perks = useCustomerPerks();
  const action = usePerksAction();
  const ids = [...new Set([...(wishlist.data ?? []), ...(perks.data?.alerts.map((alert) => alert.productId) ?? [])])];
  const watched = ids.flatMap((id) => { const product = products.find((product) => product.id === id); return product ? [product] : []; });
  return <><p className="experience-muted">Watch wishlist prices on this browser. A lower price appears here when the catalogue price changes; no email or push notification is sent.</p>{watched.length ? watched.map((product) => {
    const alert = perks.data?.alerts.find((alert) => alert.productId === product.id);
    const state = alert ? priceAlertState(alert, product) : null;
    return <article className="perks-watch" key={product.id}><SmallProduct product={product} close={close} /><div>{state && <span>{state.dropped ? <>Price dropped from {new Intl.NumberFormat('en', { style: 'currency', currency: product.currency }).format(state.previous)}</> : 'Watching · no price drop yet'}</span>}<Button variant="outline" disabled={action.isPending} onClick={() => action.mutate({ type: 'alert', product })}>{alert ? 'Stop watching' : 'Watch price'}</Button></div></article>;
  }) : <div className="perks-empty"><Heart size={25} /><h3>Start with a few favourites.</h3><p>Save products to your wishlist, then turn on a price watch here.</p><Link to="/shop" search={{}} onClick={close}>Explore the shop<ArrowRight size={14} /></Link></div>}{action.isError && <p role="alert" className="account-field-error">{action.error.message}</p>}</>;
}
function GiftFinder({ products, close }: { products: Product[]; close: () => void }) {
  const [recipient, setRecipient] = useState<'friend' | 'family' | 'colleague'>('friend');
  const [occasion, setOccasion] = useState<'birthday' | 'thanks' | 'holiday'>('birthday');
  const [budget, setBudget] = useState(50);
  const [show, setShow] = useState(false);
  const categories = { friend: ['Audio', 'Bags', 'Accessories'], family: ['Home & Living', 'Drinkware', 'Wearables'], colleague: ['Drinkware', 'Monitors', 'Audio'] };
  const results = recommendProducts(products, categories[recipient], budget, occasion === 'thanks' ? 'value' : 'discover').slice(0, 4);
  return <><p className="experience-muted">Tell us who you’re treating. We’ll suggest a few products from suitable categories.</p><h3>Who is it for?</h3><div className="experience-options">{(['friend', 'family', 'colleague'] as const).map((value) => <button key={value} aria-pressed={recipient === value} onClick={() => { setRecipient(value); setShow(false); }}>{value}</button>)}</div><h3>What’s the occasion?</h3><div className="experience-options">{(['birthday', 'thanks', 'holiday'] as const).map((value) => <button key={value} aria-pressed={occasion === value} onClick={() => { setOccasion(value); setShow(false); }}>{value === 'thanks' ? 'Just to say thanks' : value}</button>)}</div><h3>Your budget, in USD</h3><div className="experience-options">{[25, 50, 100, 250].map((value) => <button key={value} aria-pressed={budget === value} onClick={() => { setBudget(value); setShow(false); }}>${value}</button>)}</div><Button onClick={() => setShow(true)}>Find their gift<ArrowRight size={14} /></Button>{show && <div className="experience-results" role="region" aria-label="Gift suggestions"><p className="experience-muted">For your {recipient} · {occasion} · Up to ${budget}</p>{results.length ? results.map((product) => <SmallProduct key={product.id} product={product} close={close} />) : <p className="perks-empty">No matches yet. Try a higher budget or another recipient.</p>}</div>}</>;
}
function ShareWishlist({ products }: { products: Product[] }) {
  const wishlist = useWishlist();
  const [from, setFrom] = useState('');
  const [message, setMessage] = useState('A few of my favourite things.');
  const [status, setStatus] = useState('');
  const selected = products.filter((product) => wishlist.data?.includes(product.id)).slice(0, 12);
  const shareUrl = () => {
    const value = giftShareSchema.parse({ items: selected.map((product) => product.id).join(','), from, message });
    const url = new URL('/gift-list', window.location.origin);
    for (const [key, text] of Object.entries(value)) if (text) url.searchParams.set(key, text);
    return url.href;
  };
  return <><p className="experience-muted">Share up to 12 wishlist products as an animated envelope. The public link includes the selected product IDs, your name, and your message.</p><label className="experience-field">From (optional)<Input value={from} maxLength={60} onChange={(event) => setFrom(event.target.value)} placeholder="Your first name" /></label><label className="experience-field">Your message<textarea rows={3} className="perks-textarea" value={message} maxLength={300} onChange={(event) => setMessage(event.target.value)} /></label><div className="perks-wish-preview"><Heart size={22} /><strong>{selected.length} wishes, wrapped in a little note.</strong><p>{message}</p></div>{!selected.length ? <p className="experience-muted">Save a few products to your wishlist first.</p> : <div className="experience-actions"><Button variant="outline" onClick={() => { window.open(shareUrl(), '_blank', 'noopener,noreferrer'); }}>Preview envelope</Button><Button onClick={async () => { try { await navigator.clipboard.writeText(shareUrl()); setStatus('Gift-list link copied. Share it with someone you choose.'); } catch { setStatus('Couldn’t copy the link. Use the link below.'); } }}><Copy size={13} />Copy share link</Button></div>}<p role="status" className="experience-muted">{status}</p>{selected.length > 0 && <a className="perks-share-link" href={shareUrl()} target="_blank" rel="noreferrer">Open your shareable gift list<ArrowRight size={13} /></a>}</>;
}
function PersonalCorner({ products, close, edit }: { products: Product[]; close: () => void; edit: (box: GiftBox) => void }) {
  const user = useCurrentUser();
  const wishlist = useWishlist();
  const history = useRecentlyViewed();
  const perks = useCustomerPerks();
  const action = usePerksAction();
  const favouriteIds = [...new Set([...(wishlist.data ?? []), ...(history.data ?? [])])];
  const categories = products.filter((product) => favouriteIds.includes(product.id)).map((product) => product.category?.name);
  const recommended = [...products].filter((product) => !favouriteIds.includes(product.id) && categories.includes(product.category?.name)).sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured))).slice(0, 3);
  return <><h3>Welcome back{user.data?.displayName ? `, ${user.data.displayName.split(' ')[0]}` : ''}.</h3><div className="perks-personal-stats"><span>{wishlist.data?.length ?? 0} wishes</span><span>{history.data?.length ?? 0} recently viewed</span><span>{perks.data?.boxes.length ?? 0} gift boxes</span></div><h3>Your saved gift boxes</h3>{perks.data?.boxes.length ? perks.data.boxes.map((box) => <article key={box.id} className="perks-saved-box"><div><strong>{box.name}</strong><p>{box.productIds.length} gifts · {box.wrap} wrap</p></div><button onClick={() => edit(box)}>Resume<ArrowRight size={13} /></button><button aria-label={`Delete saved design ${box.name}`} disabled={action.isPending} onClick={() => action.mutate({ type: 'remove-box', id: box.id })}><Trash2 size={14} /></button></article>) : <p className="experience-muted">Your saved gift box designs will appear here.</p>}<h3>A few more things you might like</h3><p className="experience-muted">Inspired by your wishlist and recently viewed categories.</p>{recommended.length ? recommended.map((product) => <SmallProduct key={product.id} product={product} close={close} />) : <p className="experience-muted">Browse or save a few favourites to shape your recommendations.</p>}<Link to="/wishlist" onClick={close} className="perks-inline-link">Open your wishlist<ArrowRight size={13} /></Link>{action.isError && <p role="alert" className="account-field-error">{action.error.message}</p>}</>;
}
function LoyaltyRewards() {
  const orders = useOrders();
  const returns = useCustomerReturns();
  const perks = useCustomerPerks();
  const redeem = usePerksAction();
  const [status, setStatus] = useState('');
  const balance = loyaltyBalance(orders.data ?? [], returns.data ?? []);
  const pending = orders.isLoading || returns.isLoading || perks.isLoading;
  const failed = orders.isError || returns.isError || perks.isError;
  return <><div className="perks-loyalty-balance"><Star size={22} /><strong>{balance.available}</strong><span>available points</span><progress value={Math.min(balance.available, 100)} max={100} /><small>{Math.max(0, 100 - balance.available)} points to your next $5 reward</small></div><p className="experience-muted">Demo rewards: earn 1 point per whole USD spent on completed orders, after refunds. Redeem 100 points for a $5 code on a USD order of $10+. One code per order; each reward code can be used once.</p><Button disabled={pending || failed || balance.available < 100 || redeem.isPending} onClick={() => redeem.mutate({ type: 'redeem' }, { onSuccess: () => setStatus('Your $5 reward is ready. Copy the code below and apply it at checkout.') })}>{redeem.isPending ? 'Unlocking…' : 'Unlock a $5 reward'}</Button>{failed && <p role="alert" className="account-field-error">Couldn’t load rewards. <button onClick={() => { void orders.refetch(); void returns.refetch(); void perks.refetch(); }}>Try again</button></p>}{redeem.isError && <p role="alert" className="account-field-error">{redeem.error.message}</p>}<h3>Your rewards</h3>{perks.data?.rewards.length ? perks.data.rewards.map((reward) => {
    const used = orders.data?.some((order) => order.promotionCode === reward.code);
    return <div className="perks-reward-code" key={reward.code}><div><strong>{reward.code}</strong><span>{used ? 'Used' : '$5 off · $10 minimum'}</span></div><button disabled={used} onClick={async () => { try { await navigator.clipboard.writeText(reward.code); setStatus('Reward code copied.'); } catch { setStatus(`Enter ${reward.code} at checkout.`); } }}><Copy size={13} />Copy</button></div>;
  }) : <p className="experience-muted">Completed purchases will bring you closer to your first reward.</p>}<p role="status" className="experience-muted">{status}</p></>;
}

export function HomeCustomerPerks({ products }: { products: Product[] }) {
  const [panel, setPanel] = useState<Panel | null>(null);
  const [editingBox, setEditingBox] = useState<GiftBox>();
  const user = useCurrentUser();
  const close = () => { setPanel(null); setEditingBox(undefined); };
  return <section className="home-customer-perks" aria-labelledby="home-customer-perks"><div className="discovery-heading"><div><span className="account-eyebrow">MORE REASONS TO COME BACK</span><h2 id="home-customer-perks">Thoughtful touches. Just for you.</h2></div><span>Gifts. Wishes. Little rewards.</span></div><div className="experience-entry-grid perks-entry-grid">{entries.map(({ id, title, text, icon: Icon }) => <button key={id} onClick={() => { setEditingBox(undefined); setPanel(id); }} aria-haspopup="dialog"><span className="experience-entry-icon"><Icon size={18} strokeWidth={1.5} /></span><span><strong>{title}</strong><small>{text}</small></span><ArrowRight size={14} /></button>)}</div><DiscoveryDialog open={panel !== null} title={entries.find((entry) => entry.id === panel)?.title ?? ''} close={close}>{panel === 'alerts' ? <PriceAlerts products={products} close={close} /> : panel === 'finder' ? <GiftFinder products={products} close={close} /> : panel === 'box' ? <GiftBoxBuilder key={editingBox?.id ?? 'new'} products={products} initial={editingBox} close={close} /> : panel === 'share' ? <ShareWishlist products={products} /> : panel === 'personal' ? <PersonalCorner products={products} close={close} edit={(box) => { setEditingBox(box); setPanel('box'); }} /> : panel === 'celebrate' ? <><OrderCelebration preview name={user.data?.displayName} /><p className="experience-muted">No order is placed by this preview.</p></> : panel === 'rewards' ? <LoyaltyRewards /> : null}</DiscoveryDialog></section>;
}
