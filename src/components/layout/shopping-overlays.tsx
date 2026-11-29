import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from '@tanstack/react-router';
import { ArrowRight, Minus, Plus, Trash2, X } from 'lucide-react';
import { PiShoppingCartThin } from 'react-icons/pi';
import type { Product } from '@/features/catalog/catalog.types';
import { useCart, useCartItemMutation, useCartMutation } from '@/features/customer/customer.api';
import { useAuth } from '@/features/auth/auth-provider';
import { seedProducts } from '@/data/seed-data';
import { formatPrice } from '@/lib/utils';
import { Button } from '@/components/ui/button';

type Panel = { type: 'product'; product: Product } | { type: 'cart' } | null;
const ShoppingBag = PiShoppingCartThin;
const ShoppingContext = createContext<{ quickView: (product: Product) => void; openCart: () => void } | null>(null);
export function useShoppingOverlays() { const context = useContext(ShoppingContext); if (!context) throw new Error('Shopping overlays provider is missing'); return context; }

function QuickView({ product, openCart, close }: { product: Product; openCart: () => void; close: () => void }) {
  const [variantId, setVariantId] = useState(product.variants[0]?.id ?? '');
  const [quantity, setQuantity] = useState(1);
  const add = useCartMutation();
  const { authenticated, login } = useAuth();
  const variant = product.variants.find((item) => item.id === variantId);
  return <div className="grid grid-cols-[88px_minmax(0,1fr)] items-start gap-4 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:grid-cols-2 sm:gap-x-7 sm:gap-y-0 sm:p-7">
    <div className="grid aspect-square place-items-center overflow-hidden rounded-xl bg-neutral-50 sm:row-span-2 sm:self-center sm:rounded-2xl">{product.images[0]?.url && <img src={product.images[0].url} alt={product.name} className="size-full object-contain p-2 sm:p-6" />}</div>
    <div className="min-w-0 pr-9 sm:self-end sm:pr-4"><p className="text-[9px] font-semibold uppercase tracking-widest text-[#947449] sm:text-[10px]">{product.category?.name}</p><h2 id="shopping-dialog-title" className="mt-2 text-base font-semibold leading-snug tracking-tight sm:text-2xl">{product.name}</h2><p className="mt-2 text-base font-semibold sm:mt-4 sm:text-xl">{formatPrice(variant?.priceOverride ?? product.basePrice, product.currency)}</p><p className="mt-3 hidden text-sm leading-6 text-neutral-500 sm:block">{product.shortDescription ?? 'An everyday find from the Stuffsus collection.'}</p></div>
    <div className="col-span-2 min-w-0 sm:col-span-1 sm:col-start-2">
      {product.variants.length > 1 && <label className="mt-4 block text-xs">Option<select value={variantId} onChange={(event) => setVariantId(event.target.value)} className="mt-2 h-11 w-full rounded-full border px-4">{product.variants.map((item) => <option key={item.id} value={item.id}>{item.name ?? item.sku}</option>)}</select></label>}
      <div className="flex items-center gap-3 sm:mt-5"><div className="inline-flex shrink-0 items-center rounded-full border border-neutral-200"><button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity(quantity - 1)} className="grid size-11 cursor-pointer place-items-center rounded-full transition-colors hover:bg-neutral-100 active:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-30"><Minus size={14} /></button><span className="min-w-6 text-center text-sm tabular-nums">{quantity}</span><button type="button" aria-label="Increase quantity" disabled={quantity >= 99} onClick={() => setQuantity(quantity + 1)} className="grid size-11 cursor-pointer place-items-center rounded-full transition-colors hover:bg-neutral-100 active:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-30"><Plus size={14} /></button></div>
      <Button disabled={!variant || add.isPending} onClick={() => { if (!authenticated) return login(); if (variant) add.mutate({ variantId: variant.id, quantity }, { onSuccess: openCart }); }} className="h-11 min-w-0 flex-1 gap-2 px-3 active:scale-95">{add.isPending ? 'Adding…' : <><PiShoppingCartThin size={18} />Add to Cart</>}</Button></div>
      {add.isError && <p role="alert" className="mt-2 text-xs text-red-700">Couldn’t add this item. Please try again.</p>}
      <Link to="/products/$slug" params={{ slug: product.slug }} onClick={close} className="mt-2 inline-flex min-h-10 w-full items-center justify-center gap-2 text-xs font-medium text-neutral-500 sm:mt-4 sm:justify-start">Full product details<ArrowRight size={14} /></Link>
    </div>
  </div>;
}

function CartDrawer({ close }: { close: () => void }) {
  const { authenticated, login } = useAuth();
  const { data, isLoading, isError, refetch } = useCart(authenticated);
  const mutation = useCartItemMutation();
  const items = authenticated ? data?.items ?? [] : [];
  const subtotal = items.reduce((sum, item) => sum + item.quantity * Number(item.variant.priceOverride ?? seedProducts.find((product) => product.id === item.variant.productId)?.basePrice ?? 0), 0);
  return <div className="flex min-h-0 flex-1 flex-col">
    <div className="shrink-0 border-b border-neutral-100 px-4 pb-3 pt-2 pr-16 sm:px-5 sm:pb-5 sm:pt-6"><h2 id="shopping-dialog-title" className="text-lg font-semibold sm:text-xl">Your bag<span className="text-[#a58350]">.</span></h2><p role="status" className="mt-1 text-xs text-neutral-500">{items.reduce((sum, item) => sum + item.quantity, 0)} items</p></div>
    <div className="min-h-0 flex-1 overflow-y-auto p-5">
      {!authenticated ? <div className="py-10 text-center"><p className="mb-5 text-sm text-neutral-500">Sign in to see your bag.</p><Button onClick={login}>Sign in</Button></div> : isLoading ? <p className="text-sm text-neutral-500">Loading your bag…</p> : isError ? <div role="alert"><p className="text-sm">Couldn’t load your bag.</p><Button onClick={() => void refetch()} className="mt-4">Try again</Button></div> : !items.length ? <div className="py-14 text-center"><ShoppingBag size={32} className="mx-auto mb-5 text-neutral-300" /><h3 className="font-semibold">Your next find is waiting.</h3><p className="mt-3 text-sm text-neutral-500">Add something you love to your bag.</p><Link to="/shop" search={{}} onClick={close} className="mt-6 inline-flex min-h-11 items-center rounded-full bg-neutral-950 px-5 text-sm text-white">Explore shop</Link></div> : <ul className="divide-y divide-neutral-100">{items.map((item) => {
        const product = seedProducts.find((product) => product.id === item.variant.productId);
        return <li key={item.id} className="flex gap-3 py-4 first:pt-0"><div className="size-20 shrink-0 rounded-xl bg-neutral-50">{product?.images[0]?.url && <img src={product.images[0].url} alt="" className="size-full object-contain p-2" />}</div><div className="min-w-0 flex-1"><div className="flex justify-between gap-2"><p className="text-sm font-medium">{product?.name ?? item.variant.sku}</p><button type="button" aria-label={`Remove ${product?.name ?? 'item'}`} disabled={mutation.isPending} onClick={() => mutation.mutate({ itemId: item.id, remove: true })} className="grid size-8 shrink-0 place-items-center rounded-full text-neutral-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button></div><p className="mt-1 text-xs text-neutral-500">{formatPrice(Number(item.variant.priceOverride ?? product?.basePrice ?? 0) * item.quantity, data?.currency)}</p><div className="mt-3 inline-flex items-center rounded-full border border-neutral-200"><button type="button" aria-label={`Decrease ${product?.name ?? 'item'} quantity`} disabled={item.quantity <= 1 || mutation.isPending} onClick={() => mutation.mutate({ itemId: item.id, quantity: item.quantity - 1 })} className="grid size-10 cursor-pointer place-items-center rounded-full transition-colors hover:bg-neutral-100 active:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-30"><Minus size={13} /></button><span className="min-w-6 text-center text-xs">{item.quantity}</span><button type="button" aria-label={`Increase ${product?.name ?? 'item'} quantity`} disabled={mutation.isPending} onClick={() => mutation.mutate({ itemId: item.id, quantity: item.quantity + 1 })} className="grid size-10 cursor-pointer place-items-center rounded-full transition-colors hover:bg-neutral-100 active:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-30"><Plus size={13} /></button></div></div></li>;
      })}</ul>}
      {mutation.isError && <p role="alert" className="mt-3 text-xs text-red-700">Couldn’t update your bag. Please try again.</p>}
    </div>
    {items.length > 0 && <div className="shrink-0 border-t border-neutral-100 bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-5"><div className="flex justify-between text-sm font-semibold sm:text-base"><span>Subtotal</span><span>{formatPrice(subtotal, data?.currency)}</span></div><p className="mt-1 text-[11px] text-neutral-400">Delivery details at checkout.</p><div className="mt-3 flex items-center gap-3 sm:flex-col"><Link to="/cart" onClick={close} className="flex min-h-11 flex-1 items-center justify-center rounded-full border border-neutral-200 px-4 text-xs text-neutral-600 sm:order-2 sm:w-full sm:flex-none">View cart</Link><Link to="/checkout" onClick={close} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-neutral-950 px-4 text-xs font-medium text-white sm:w-full sm:flex-none">Checkout<ArrowRight size={15} /></Link></div></div>}
  </div>;
}

export function ShoppingOverlaysProvider({ children }: { children: ReactNode }) {
  const [panel, setPanel] = useState<Panel>(null);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const pathname = useLocation({ select: (location) => location.pathname });
  useEffect(() => { setPanel(null); }, [pathname]);
  useEffect(() => {
    const element = dialog.current;
    if (!panel || !element) return;
    element.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { if (closeTimer.current) clearTimeout(closeTimer.current); closeTimer.current = null; element.close(); document.body.style.overflow = overflow; };
  }, [Boolean(panel)]);
  useEffect(() => { if (panel) closeButton.current?.focus(); }, [panel?.type]);
  const close = () => {
    if (closeTimer.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setPanel(null); return; }
    setClosing(true);
    closeTimer.current = setTimeout(() => { closeTimer.current = null; setPanel(null); }, 180);
  };
  const open = (next: Exclude<Panel, null>) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
    setClosing(false);
    setPanel(next);
  };
  return <ShoppingContext.Provider value={{ quickView: (product) => open({ type: 'product', product }), openCart: () => open({ type: 'cart' }) }}>
    {children}
    <dialog ref={dialog} data-panel={panel?.type} data-closing={closing} aria-labelledby="shopping-dialog-title" onCancel={(event) => { event.preventDefault(); close(); }} onClose={() => { setPanel(null); setClosing(false); }} onClick={(event) => { if (event.target === event.currentTarget) close(); }} className={`shopping-sheet fixed inset-x-0 bottom-2 top-auto mx-auto my-0 w-[calc(100%-1rem)] overflow-hidden rounded-3xl border border-neutral-200/70 bg-white p-0 text-neutral-950 shadow-2xl backdrop:bg-black/30 backdrop:backdrop-blur-sm ${panel?.type === 'cart' ? 'h-[min(72dvh,540px)] max-h-[85dvh] max-w-[420px] sm:inset-y-0 sm:left-auto sm:right-0 sm:m-0 sm:h-dvh sm:max-h-none sm:w-full sm:rounded-none sm:border-0' : 'max-h-[85dvh] max-w-[760px] overflow-y-auto sm:inset-0 sm:m-auto sm:max-h-[90dvh] sm:w-[calc(100%-2rem)]'}`}>
      {panel && <div className={panel.type === 'cart' ? 'relative flex h-full flex-col' : 'relative'}><div aria-hidden="true" className="mx-auto mb-2 mt-2 h-1 w-9 shrink-0 rounded-full bg-neutral-200 sm:hidden" /><button ref={closeButton} type="button" autoFocus aria-label="Close dialog" onClick={close} className="absolute right-2 top-3 z-10 grid size-10 place-items-center rounded-full border border-neutral-200 bg-white text-neutral-500 hover:bg-neutral-50 focus-visible:outline-2 sm:right-3"><X size={18} /></button>{panel.type === 'product' ? <QuickView key={panel.product.id} product={panel.product} openCart={() => setPanel({ type: 'cart' })} close={close} /> : <CartDrawer close={close} />}</div>}
    </dialog>
  </ShoppingContext.Provider>;
}
