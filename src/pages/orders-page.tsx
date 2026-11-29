import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Ban, Check, ChevronDown, ChevronLeft, ChevronRight, Clock3, Download, FileText, Package, RotateCcw, Search, Star, Truck, X } from 'lucide-react';
import { ProtectedPage } from '@/components/auth/protected-page';
import { Button } from '@/components/ui/button';
import { useCancelOrder, useOrders, useReorder } from '@/features/customer/customer.api';
import type { Order } from '@/features/customer/customer.types';
import { useShoppingOverlays } from '@/components/layout/shopping-overlays';
import { seedProducts } from '@/data/seed-data';
import { formatPrice } from '@/lib/utils';

type Filter = 'all' | 'active' | 'completed' | 'closed';
const activeStatuses = ['PENDING', 'AWAITING_PAYMENT', 'CONFIRMED', 'PROCESSING', 'READY_FOR_DELIVERY'];
const statusLabels: Record<string, string> = { PENDING: 'Order received', AWAITING_PAYMENT: 'Awaiting payment', CONFIRMED: 'Confirmed', PROCESSING: 'Preparing your order', READY_FOR_DELIVERY: 'Ready for delivery', COMPLETED: 'Completed', CANCELLED: 'Cancelled', EXPIRED: 'Expired' };
const belongsTo = (order: Order, filter: Filter) => filter === 'all' || (filter === 'active' ? activeStatuses.includes(order.status) : filter === 'completed' ? order.status === 'COMPLETED' : ['CANCELLED', 'EXPIRED'].includes(order.status));
const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' });
const progressSteps = ['Placed', 'Confirmed', 'Preparing', 'Delivery', 'Completed'];
const progressIndex: Record<string, number> = { PENDING: 0, AWAITING_PAYMENT: 0, CONFIRMED: 1, PROCESSING: 2, READY_FOR_DELIVERY: 3, COMPLETED: 4 };

function OrderExtras({ order, cancelled, onCancel }: { order: Order; cancelled: boolean; onCancel: () => void }) {
  const payment = order.payments?.[0];
  const current = progressIndex[order.status];
  const canCancel = !cancelled && ['PENDING', 'AWAITING_PAYMENT', 'CONFIRMED'].includes(order.status);
  const eta = order.status === 'COMPLETED' ? 'Delivered' : order.status === 'CANCELLED' || order.status === 'EXPIRED' ? 'No delivery scheduled' : order.status === 'READY_FOR_DELIVERY' ? 'Arriving soon' : 'Estimated in 2–4 days';
  return <div className="order-extras">
    {!cancelled && current !== undefined && <div className="order-mini-progress" aria-label="Order progress">{progressSteps.map((step, index) => <span key={step} className={index <= current ? 'is-reached' : ''}><i>{index < current ? <Check size={10} /> : index + 1}</i>{step}</span>)}</div>}
    <div className="order-extra-grid"><span><Clock3 size={14} /><b>Delivery</b><small>{eta}</small></span><span><Truck size={14} /><b>Shipment</b><small>{order.shipment?.trackingNumber ? `${order.shipment.providerName ?? 'Tracking'} · ${order.shipment.trackingNumber}` : order.shipment?.status?.replaceAll('_', ' ') ?? 'Preparing details'}</small></span><span><FileText size={14} /><b>Payment</b><small>{payment?.status?.replaceAll('_', ' ') ?? 'Not available'}</small></span></div>
    <div className="order-extra-actions"><button type="button" onClick={() => window.print()}><Download size={13} />Invoice / receipt</button>{order.status === 'COMPLETED' && <Link to="/orders/$id" params={{ id: order.id }}><Star size={13} />Review items</Link>}{order.status === 'COMPLETED' && <Link to="/returns"><RotateCcw size={13} />Return / refund</Link>}{canCancel && <button type="button" onClick={onCancel}><Ban size={13} />Cancel order</button>}</div>
  </div>;
}

function OrderCard({ order }: { order: Order }) {
  const reorder = useReorder();
  const cancel = useCancelOrder();
  const { openCart } = useShoppingOverlays();
  const count = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const submitted = order.payments?.some((payment) => payment.status === 'SUBMITTED');
  const [cancelled, setCancelled] = useState(order.status === 'CANCELLED');
  const [extrasOpen, setExtrasOpen] = useState(false);
  return <article className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-[0_4px_20px_-16px_rgba(0,0,0,.15)]">
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 px-4 py-3 sm:px-5"><div><Link to="/orders/$id" params={{ id: order.id }} className="text-sm font-semibold hover:underline">{order.orderNumber}</Link><p className="mt-1 text-[11px] text-neutral-400">{dateFormat.format(new Date(order.createdAt))} · {count} {count === 1 ? 'item' : 'items'}</p></div><span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-medium ${order.status === 'COMPLETED' ? 'bg-emerald-50 text-emerald-700' : ['CANCELLED', 'EXPIRED'].includes(order.status) ? 'bg-neutral-100 text-neutral-500' : 'bg-[#f5f0e7] text-[#8e7753]'}`}><span aria-hidden="true" className="size-1 rounded-full bg-current" />{statusLabels[order.status] ?? order.status.replaceAll('_', ' ')}</span></div>
    <ul className="space-y-3 p-4 sm:p-5">{order.items.slice(0, 3).map((item, index) => { const product = seedProducts.find((product) => product.id === item.productId); return <li key={item.id ?? index} className="flex items-center gap-3"><div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-neutral-50 sm:size-16">{product?.images[0]?.url ? <img src={product.images[0].url} alt="" loading="lazy" className="size-full object-contain p-1" /> : <Package size={21} className="text-neutral-300" />}</div><div className="min-w-0 flex-1"><p className="truncate text-xs font-medium sm:text-sm">{item.productName}</p><p className="mt-1 text-xs text-neutral-400">Qty {item.quantity}</p></div><span className="text-xs font-medium tabular-nums">{formatPrice(item.lineTotal, order.currency)}</span></li>; })}</ul>
    {order.items.length > 3 && <Link to="/orders/$id" params={{ id: order.id }} className="mx-5 mb-4 inline-block text-xs text-neutral-500 underline">+{order.items.length - 3} more products</Link>}
    {order.status === 'AWAITING_PAYMENT' && <p className="mx-4 mb-4 rounded-xl bg-neutral-50 p-3 text-xs leading-5 text-neutral-500 sm:mx-5">{submitted ? 'Your payment has been submitted for review.' : 'Payment details and proof submission are available in your order details.'}</p>}
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-neutral-100 p-4 sm:px-5"><div><p className="text-[10px] text-neutral-400">Order total</p><p className="mt-1 text-base font-semibold tabular-nums">{formatPrice(order.grandTotal, order.currency)}</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={reorder.isPending || !order.items.length} onClick={() => reorder.mutate(order.id, { onSuccess: openCart })} className="h-10 gap-1.5 px-4 text-xs"><RotateCcw size={13} />{reorder.isPending ? 'Adding…' : 'Buy again'}</Button><Link to="/orders/$id" params={{ id: order.id }} className="inline-flex h-10 items-center gap-2 rounded-full bg-neutral-950 px-4 text-xs font-medium text-white">View order<ArrowRight size={13} /></Link></div></div>
    <button type="button" className="order-extras-toggle" aria-expanded={extrasOpen} onClick={() => setExtrasOpen(!extrasOpen)}><span>{extrasOpen ? 'Hide order details' : 'Show order details'}</span><ChevronDown size={15} /></button>
    {extrasOpen && <OrderExtras order={order} cancelled={cancelled || cancel.isSuccess} onCancel={() => cancel.mutate(order.id, { onSuccess: () => setCancelled(true) })} />}
    {cancel.isError && <p role="alert" className="order-cancelled text-red-700"><X size={13} />{cancel.error instanceof Error ? cancel.error.message : 'Couldn’t cancel this order.'}</p>}
    {cancelled && <p className="order-cancelled"><Check size={13} />Order cancelled successfully.</p>}
    {reorder.isError && <p role="alert" className="px-5 py-3 text-xs text-red-700">{reorder.error instanceof Error ? reorder.error.message : 'Couldn’t add these items. Please try again.'}</p>}
  </article>;
}

function OrdersContent() {
  const { data = [], isLoading, isError, refetch } = useOrders();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const filtered = data.filter((order) => belongsTo(order, filter) && `${order.orderNumber} ${order.items.map((item) => item.productName).join(' ')}`.toLowerCase().includes(query.trim().toLowerCase())).sort((a, b) => sort === 'oldest' ? new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const pages = Math.max(1, Math.ceil(filtered.length / 5));
  const reset = () => { setQuery(''); setFilter('all'); setSort('newest'); setPage(1); };
  return <>
    <section aria-label="Find your orders" className="mb-5 space-y-4 rounded-2xl border border-neutral-200/80 bg-white p-3 sm:p-4">
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1"><Search size={17} aria-hidden="true" className="pointer-events-none absolute left-4 top-3.5 text-neutral-400" /><input type="search" aria-label="Search orders by order number or product" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search by order number or product" className="h-11 w-full rounded-full border border-neutral-200 bg-white pl-11 pr-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-neutral-300" /></div>
        <div className="flex items-center justify-between gap-3"><span className="text-xs text-neutral-400 sm:sr-only">Sort by date</span><div role="group" aria-label="Sort orders by date" className="inline-flex shrink-0 gap-1 rounded-full border border-neutral-200 bg-white p-1">{([{ id: 'newest', label: 'Newest' }, { id: 'oldest', label: 'Oldest' }] as const).map((option) => <button key={option.id} type="button" aria-pressed={sort === option.id} onClick={() => { setSort(option.id); setPage(1); }} className={`min-h-9 rounded-full px-4 text-xs font-medium transition-colors focus-visible:outline-2 ${sort === option.id ? 'bg-neutral-950 text-white' : 'text-neutral-500 hover:bg-neutral-50'}`}>{option.label}</button>)}</div></div>
      </div>
      <nav aria-label="Order status filters" className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{([{ id: 'all', label: 'All orders' }, { id: 'active', label: 'In progress' }, { id: 'completed', label: 'Completed' }, { id: 'closed', label: 'Closed' }] as const).map((tab) => <button key={tab.id} type="button" aria-pressed={filter === tab.id} onClick={() => { setFilter(tab.id); setPage(1); }} className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-xs font-medium transition-colors focus-visible:outline-2 ${filter === tab.id ? 'border-[#d9cbb4] bg-[#f4efe6] text-[#7e6948]' : 'border-neutral-200 bg-white text-neutral-500 hover:border-neutral-400'}`}>{tab.label}<span className="text-[10px] tabular-nums opacity-60">{isLoading || isError ? '—' : data.filter((order) => belongsTo(order, tab.id)).length}</span></button>)}</nav>
    </section>
    <div className="mb-4 flex items-center justify-between gap-3 text-xs text-neutral-400"><p role="status">{isLoading ? 'Loading your orders…' : isError ? 'Orders unavailable' : `${filtered.length} ${filtered.length === 1 ? 'order' : 'orders'}`}</p>{(query || filter !== 'all') && <button type="button" onClick={reset} className="flex min-h-9 items-center gap-1 hover:text-neutral-900"><X size={12} />Clear filters</button>}</div>
    {isLoading ? <div className="space-y-4" aria-label="Loading orders">{[0, 1].map((index) => <div key={index} className="h-60 animate-pulse rounded-2xl bg-neutral-200/60 motion-reduce:animate-none" />)}</div> : isError ? <div role="alert" className="rounded-2xl border bg-white p-8 text-center"><p>Couldn’t load your orders.</p><Button onClick={() => void refetch()} className="mt-4">Try again</Button></div> : filtered.length ? <div className="space-y-5">{filtered.slice((page - 1) * 5, page * 5).map((order) => <OrderCard key={order.id} order={order} />)}</div> : <div className="rounded-3xl border border-dashed border-neutral-200 bg-white px-5 py-14 text-center"><Package size={32} strokeWidth={1.4} className="mx-auto mb-5 text-neutral-300" /><h2 className="text-xl font-semibold">{data.length ? 'No matching orders.' : 'Your first good find is waiting.'}</h2><p className="mt-3 text-sm text-neutral-500">{data.length ? 'Try a different search or status filter.' : 'Once you place an order, follow its progress here.'}</p>{data.length ? <Button variant="outline" onClick={reset} className="mt-6">Reset filters</Button> : <Link to="/shop" search={{}} className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-neutral-950 px-6 text-sm text-white">Explore shop<ArrowRight size={14} /></Link>}</div>}
    {pages > 1 && <nav aria-label="Order pages" className="mt-6 flex items-center justify-between"><Button variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)} className="gap-1"><ChevronLeft size={14} />Previous</Button><span className="text-xs text-neutral-400">{page} / {pages}</span><Button variant="outline" disabled={page === pages} onClick={() => setPage(page + 1)} className="gap-1">Next<ChevronRight size={14} /></Button></nav>}
  </>;
}

export function OrdersPage() {
  return <ProtectedPage><div className="min-h-screen bg-[#f8f9fa] pt-16 sm:pt-[72px]">
    <section className="border-b border-neutral-200/70 bg-white">
      <div className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6 sm:py-10">
        <div className="mb-4 flex items-center gap-2 text-xs text-neutral-400"><Link to="/" className="hover:text-neutral-800">Home</Link><ChevronRight size={12} /><Link to="/account" className="hover:text-neutral-800">Account</Link><ChevronRight size={12} /><span className="text-neutral-600">Your orders</span></div>
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div><p className="mb-2 text-[10px] font-semibold uppercase tracking-[.18em] text-[#947449]">Your purchases</p><h1 className="text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">Your orders<span className="text-[#a58350]">.</span></h1><p className="mt-3 text-sm leading-6 text-neutral-500">Track, revisit, and find your favourites again.</p></div>
          <Link to="/shop" search={{}} className="inline-flex shrink-0 items-center gap-2 self-start text-sm font-medium text-neutral-800 sm:self-auto">Continue shopping<ArrowRight size={16} /></Link>
        </div>
      </div>
    </section>
    <main className="mx-auto max-w-[1200px] px-4 py-6 pb-16 sm:px-6 sm:py-8"><OrdersContent /></main>
  </div></ProtectedPage>;
}
