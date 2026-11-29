import { Link } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, ChevronRight, Minus, Plus, Trash2 } from 'lucide-react';
import { PiShoppingCartThin as ShoppingBag } from 'react-icons/pi';
import { ProtectedPage } from '@/components/auth/protected-page';
import { Button } from '@/components/ui/button';
import { useCart, useCartItemMutation } from '@/features/customer/customer.api';
import { products } from '@/data/mock-store';
import { formatPrice } from '@/lib/utils';

const linkButton = 'inline-flex h-11 items-center justify-center gap-2 rounded-full bg-neutral-950 px-6 text-sm font-medium text-white transition-colors hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2';
const quantityButton = 'grid size-10 cursor-pointer place-items-center rounded-full text-neutral-600 transition-colors hover:bg-neutral-100 active:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-offset-2';

function CartContent() {
  const { data, isLoading, isError, refetch } = useCart();
  const mutation = useCartItemMutation();
  if (isLoading) return <div aria-label="Loading your bag" className="grid gap-5 lg:grid-cols-[1fr_340px]"><div className="h-64 animate-pulse rounded-2xl bg-neutral-200/60 motion-reduce:animate-none" /><div className="h-72 animate-pulse rounded-2xl bg-neutral-200/60 motion-reduce:animate-none" /></div>;
  if (isError) return <div role="alert" className="rounded-2xl border bg-white p-8 text-center"><p>We couldn’t load your cart.</p><Button className="mt-4" onClick={() => void refetch()}>Try again</Button></div>;
  if (!data?.items.length) return <div className="rounded-3xl border border-neutral-200/80 bg-white px-6 py-16 text-center sm:py-24"><div className="mx-auto mb-6 grid size-20 place-items-center rounded-full bg-neutral-50"><ShoppingBag size={30} strokeWidth={1.3} className="text-neutral-400" /></div><h2 className="text-2xl font-semibold tracking-tight">Your next good find is waiting.</h2><p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-neutral-500">Your bag is empty. Explore everyday essentials and add something you love.</p><Link to="/shop" className={`${linkButton} mt-7`}>Explore the shop<ArrowRight size={16} /></Link></div>;

  const count = data.items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = data.items.reduce((sum, item) => {
    const product = products.find((entry) => entry.id === item.variant.productId);
    return sum + item.quantity * Number(item.variant.priceOverride ?? product?.basePrice ?? 0);
  }, 0);

  return <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
    <section aria-label="Items in your cart" className="min-w-0">
      <div className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-white">
        <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4"><h2 className="text-sm font-semibold">Your items</h2><span className="rounded-full bg-neutral-100 px-3 py-1 text-xs text-neutral-500">{count} {count === 1 ? 'item' : 'items'}</span></div>
        <ul className="divide-y divide-neutral-100">{data.items.map((item) => {
          const product = products.find((entry) => entry.id === item.variant.productId);
          const name = product?.name ?? item.variant.sku;
          const price = Number(item.variant.priceOverride ?? product?.basePrice ?? 0);
          return <li key={item.id} className="flex gap-4 p-4 sm:gap-5 sm:p-5">
            <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-neutral-50 sm:size-28">{product?.images[0]?.url ? <img src={product.images[0].url} alt={name} className="size-full object-contain p-2" /> : <ShoppingBag className="m-auto mt-6 text-neutral-300" />}</div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3"><div className="min-w-0">{product ? <Link to="/products/$slug" params={{ slug: product.slug }} className="text-sm font-semibold leading-5 hover:underline sm:text-base">{name}</Link> : <p className="text-sm font-semibold">{name}</p>}<p className="mt-1 text-xs text-neutral-400">{item.variant.name ?? 'Standard'}</p></div><button type="button" disabled={mutation.isPending} aria-label={`Remove ${name}`} onClick={() => mutation.mutate({ itemId: item.id, remove: true })} className="-mr-1 -mt-1 grid size-9 shrink-0 place-items-center rounded-full text-neutral-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-40 focus-visible:outline-2"><Trash2 size={16} /></button></div>
              <p className="mt-2 text-xs text-neutral-500">{formatPrice(price, data.currency)} each</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><div className="inline-flex items-center rounded-full border border-neutral-200 p-0.5"><button type="button" aria-label={`Decrease quantity of ${name}`} disabled={item.quantity <= 1 || mutation.isPending} onClick={() => mutation.mutate({ itemId: item.id, quantity: item.quantity - 1 })} className={quantityButton}><Minus size={14} /></button><span className="min-w-6 text-center text-sm tabular-nums" aria-live="polite">{item.quantity}</span><button type="button" aria-label={`Increase quantity of ${name}`} disabled={mutation.isPending} onClick={() => mutation.mutate({ itemId: item.id, quantity: item.quantity + 1 })} className={quantityButton}><Plus size={14} /></button></div><p className="text-sm font-semibold tabular-nums sm:text-base">{formatPrice(price * item.quantity, data.currency)}</p></div>
            </div>
          </li>;
        })}</ul>
      </div>
      {mutation.isError && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-4 text-sm text-red-700">Couldn’t update your bag. Please try again.</p>}
      <Link to="/shop" className="mt-5 inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-950"><ArrowLeft size={15} />Continue shopping</Link>
    </section>

    <aside aria-label="Order summary" className="rounded-2xl border border-neutral-200/80 bg-white p-5 lg:sticky lg:top-24 sm:p-6">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[.18em] text-[#947449]">One step closer</p><h2 className="text-xl font-semibold tracking-tight">Order summary</h2>
      <dl className="mt-6 space-y-4 text-sm"><div className="flex justify-between gap-4"><dt className="text-neutral-500">Subtotal ({count} items)</dt><dd className="font-medium tabular-nums">{formatPrice(subtotal, data.currency)}</dd></div><div className="flex justify-between gap-4"><dt className="text-neutral-500">Delivery</dt><dd className="text-right text-xs leading-5 text-neutral-500">Calculated at checkout</dd></div><div className="flex items-center justify-between gap-4 border-t border-neutral-100 pt-5"><dt className="font-semibold">Subtotal</dt><dd className="text-xl font-semibold tabular-nums">{formatPrice(subtotal, data.currency)}</dd></div></dl>
      <Link to="/checkout" className={`${linkButton} mt-6 w-full`}>Continue to checkout<ArrowRight size={16} /></Link><p className="mt-4 text-center text-xs leading-5 text-neutral-400">Choose your delivery address and payment method at checkout.</p>
    </aside>
  </div>;
}

export function CartPage() {
  return <ProtectedPage><div className="min-h-screen bg-[#f8f9fa] pt-16 sm:pt-[72px]">
    <section className="border-b border-neutral-200/70 bg-white"><div className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6 sm:py-10"><div className="mb-4 flex items-center gap-2 text-xs text-neutral-400"><Link to="/" className="hover:text-neutral-800">Home</Link><ChevronRight size={12} /><Link to="/shop" className="hover:text-neutral-800">Shop</Link><ChevronRight size={12} /><span className="text-neutral-600">Your cart</span></div><h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Your cart<span className="text-[#a58350]">.</span></h1><p className="mt-3 text-sm leading-6 text-neutral-500">A few good finds, ready for your everyday.</p></div></section>
    <main className="mx-auto max-w-[1200px] px-4 py-6 pb-16 sm:px-6 sm:py-8"><CartContent /></main>
  </div></ProtectedPage>;
}
