import { useEffect, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, Check, ChevronRight, CreditCard, LockKeyhole, MapPin, ShieldCheck, StickyNote, Truck, WalletCards } from 'lucide-react';
import { PiShoppingCartThin as ShoppingBag } from 'react-icons/pi';
import { RiVisaLine } from 'react-icons/ri';
import { SiMastercard } from 'react-icons/si';
import { GrPaypal } from 'react-icons/gr';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ProtectedPage } from '@/components/auth/protected-page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { quoteCheckoutPromotion } from '@/features/catalog/customer-perks.store';
import { useCelebrations } from '@/features/catalog/celebrations';
import { eligiblePurchaseGift, purchaseGiftMinimum } from '@/features/catalog/celebrations.store';
import { products, getOrders, getReturns } from '@/data/mock-store';
import { useAddresses, useCart, useCheckout, usePaymentMethods } from '@/features/customer/customer.api';
import { formatPrice } from '@/lib/utils';

const checkoutSchema = z.object({ shippingAddressId: z.string().uuid(), paymentMethodId: z.string().uuid(), customerNote: z.string().trim().max(500).optional() });
type CheckoutValues = z.infer<typeof checkoutSchema>;
const surface = 'rounded-2xl border border-neutral-200/80 bg-white p-4 sm:p-6';
const choice = 'flex cursor-pointer items-start gap-3 rounded-xl border border-neutral-200 p-4 transition-colors has-[:checked]:border-neutral-900 has-[:checked]:bg-neutral-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-neutral-400';

function CheckoutContent() {
  const navigate = useNavigate();
  const cart = useCart(); const addresses = useAddresses(); const methods = usePaymentMethods();
  const checkout = useCheckout();
  const celebrations = useCelebrations();
  const [error, setError] = useState('');
  const [coupon, setCoupon] = useState('');
  const [appliedCode, setAppliedCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [paymentBrand, setPaymentBrand] = useState<'visa' | 'mastercard' | 'paypal'>('visa');
  const [deliverySpeed, setDeliverySpeed] = useState<'standard' | 'express'>('standard');
  const [reviewed, setReviewed] = useState(false);
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const { register, handleSubmit, getValues, setValue } = useForm<CheckoutValues>({ defaultValues: { customerNote: '' } });
  useEffect(() => {
    if (!getValues('shippingAddressId') && addresses.data?.length) setValue('shippingAddressId', (addresses.data.find((address) => address.isDefault) ?? addresses.data[0]).id);
    if (!getValues('paymentMethodId') && methods.data?.length) setValue('paymentMethodId', methods.data[0].id);
  }, [addresses.data, methods.data, getValues, setValue]);

  const submit = handleSubmit((values) => {
    const parsed = checkoutSchema.safeParse(values);
    if (!parsed.success) { setError('Please select a delivery address and payment method. Keep your note under 500 characters.'); return; }
    setError('');
    if (appliedCode && !promotion?.ok) { setError(promotion && !promotion.ok ? promotion.message : 'Apply a valid promotion code.'); return; }
    checkout.mutate({ ...parsed.data, promotionCode: promotion?.ok ? promotion.code : undefined }, { onSuccess: (order) => { void navigate({ to: '/order-success/$id', params: { id: order.id } }); }, onError: (error) => setError(error instanceof Error ? error.message : 'Your order couldn’t be placed. Please try again.') });
  });

  if (cart.isLoading || addresses.isLoading || methods.isLoading) return <div aria-label="Loading checkout" className="grid gap-5 lg:grid-cols-[1fr_360px]"><div className="h-96 animate-pulse rounded-2xl bg-neutral-200/60 motion-reduce:animate-none" /><div className="h-72 animate-pulse rounded-2xl bg-neutral-200/60 motion-reduce:animate-none" /></div>;
  if (cart.isError || addresses.isError || methods.isError) return <div role="alert" className={`${surface} text-center`}><p>We couldn’t load checkout.</p><Button onClick={() => { void cart.refetch(); void addresses.refetch(); void methods.refetch(); }} className="mt-4">Try again</Button></div>;
  if (!cart.data?.items.length) return <div className={`${surface} py-16 text-center`}><ShoppingBag size={32} className="mx-auto mb-5 text-neutral-300" /><h2 className="text-xl font-semibold">Your bag is empty</h2><p className="mt-2 text-sm text-neutral-500">Add a few good finds before checking out.</p><Link to="/shop" className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-neutral-950 px-6 text-sm text-white">Explore shop<ArrowRight size={16} /></Link></div>;

  const items = cart.data.items.map((item) => { const product = products.find((entry) => entry.id === item.variant.productId); return { ...item, product, total: item.quantity * Number(item.variant.priceOverride ?? product?.basePrice ?? 0) }; });
  const total = items.reduce((sum, item) => sum + item.total, 0);
  const currency = cart.data.currency;
  const promotionLines = items.map((item) => ({ amount: item.total, category: item.product?.category?.name }));
  const promotion = appliedCode ? quoteCheckoutPromotion(appliedCode, promotionLines, currency, getOrders(), getReturns()) : null;
  const discount = promotion?.ok ? promotion.discount : 0;
  const finalTotal = Math.round((total - discount) * 100) / 100;
  const gift = eligiblePurchaseGift(products, finalTotal, currency);
  const displayPrice = (value: number) => new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value);
  const applyCoupon = () => {
    const quote = quoteCheckoutPromotion(coupon, promotionLines, currency, getOrders(), getReturns());
    if (!quote.ok) { setCouponError(quote.message); return; }
    setAppliedCode(quote.code); setCoupon(quote.code); setCouponError('');
  };

  return <form onSubmit={submit} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
    <fieldset disabled={checkout.isPending} className="min-w-0 space-y-5">
      <section className={surface}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-3 text-base font-semibold"><span className="grid size-9 place-items-center rounded-xl bg-neutral-100"><MapPin size={17} /></span>Delivery address</h2><Link to="/account" className="text-xs font-medium text-neutral-500 underline underline-offset-4 hover:text-neutral-950">Manage addresses</Link></div>
        <fieldset className="grid gap-3 sm:grid-cols-2"><legend className="sr-only">Choose delivery address</legend>{addresses.data?.map((address) => <label key={address.id} className={choice}><input type="radio" value={address.id} {...register('shippingAddressId')} className="mt-1 size-4 shrink-0 accent-neutral-950" /><span className="min-w-0 text-sm"><span className="flex flex-wrap items-center gap-2 font-semibold">{address.label ?? 'Address'}{address.isDefault && <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-normal text-neutral-500 ring-1 ring-neutral-200">Default</span>}</span><span className="mt-2 block font-medium">{address.recipientName}</span><span className="mt-1 block text-xs leading-5 text-neutral-500 [overflow-wrap:anywhere]">{address.addressLine1}<br />{[address.township, address.city].filter(Boolean).join(', ')}<br />{address.phone}</span></span></label>)}</fieldset>
        {!addresses.data?.length && <p className="rounded-xl bg-neutral-50 p-4 text-sm text-neutral-500">Add a delivery address in <Link to="/account" className="font-medium underline">your account</Link> to continue.</p>}
      </section>

      <section className={surface}>
        <h2 className="mb-5 flex items-center gap-3 text-base font-semibold"><span className="grid size-9 place-items-center rounded-xl bg-neutral-100"><CreditCard size={17} /></span>Payment method</h2>
        <div className="checkout-payment-brands" role="group" aria-label="Card payment type">{([{ id: 'visa', label: 'VISA', icon: <RiVisaLine /> }, { id: 'mastercard', label: 'Mastercard', icon: <SiMastercard /> }, { id: 'paypal', label: 'PayPal', icon: <GrPaypal /> }] as const).map((brand) => <button key={brand.id} type="button" aria-pressed={paymentBrand === brand.id} onClick={() => setPaymentBrand(brand.id)}><strong className={`payment-brand-${brand.id}`}>{brand.icon}</strong><span>{brand.label}</span></button>)}</div>
        {paymentBrand !== 'paypal' && <div className="checkout-card-form"><div className={`checkout-card-visual checkout-card-${paymentBrand}`}><div className="checkout-card-top"><span className="checkout-card-chip" /><span className="checkout-card-contactless">)))</span></div><strong>{cardNumber.replace(/\d(?=(?:\D*\d){4})/g, '•').replace(/(.{4})/g, '$1 ').trim() || '•••• •••• •••• 4242'}</strong><div className="checkout-card-bottom"><span>{cardName || 'CARDHOLDER NAME'}</span><span>{cardExpiry || 'MM / YY'}</span><b>{paymentBrand === 'visa' ? <RiVisaLine /> : <SiMastercard />}</b></div></div><label>Card number<input inputMode="numeric" value={cardNumber} onChange={(event) => setCardNumber(event.target.value.replace(/\D/g, '').slice(0, 16))} placeholder={paymentBrand === 'visa' ? '4242 4242 4242 4242' : '5555 5555 5555 4444'} autoComplete="cc-number" /></label><label>Cardholder name<input value={cardName} onChange={(event) => setCardName(event.target.value.toUpperCase().slice(0, 28))} placeholder="Name on card" autoComplete="cc-name" /></label><div><label>Expiry date<input value={cardExpiry} onChange={(event) => setCardExpiry(event.target.value.slice(0, 5))} placeholder="MM / YY" autoComplete="cc-exp" /></label><label>CVV<input inputMode="numeric" placeholder="123" autoComplete="cc-csc" /></label></div><label className="checkout-save-card"><input type="checkbox" />Save this card for next time</label></div>}
        {paymentBrand === 'paypal' && <div className="checkout-paypal-note"><WalletCards size={18} /><span>Continue securely with PayPal after reviewing your order.</span></div>}
        <fieldset className="space-y-3"><legend className="sr-only">Choose payment method</legend>{methods.data?.map((method) => <label key={method.id} className={choice}><input type="radio" value={method.id} {...register('paymentMethodId')} className="mt-1 size-4 shrink-0 accent-neutral-950" /><span className="min-w-0"><span className="block text-sm font-semibold">{method.name}</span><span className="mt-1 block text-xs leading-5 text-neutral-500">{method.instructions}</span>{method.accountNumber && <span className="mt-2 block text-xs font-medium text-neutral-600">{method.accountName} · {method.accountNumber}</span>}</span></label>)}</fieldset>
        {!methods.data?.length && <p className="text-sm text-neutral-500">No payment methods are available.</p>}
      </section>

      <section className={surface}><h2 className="mb-5 flex items-center gap-3 text-base font-semibold"><span className="grid size-9 place-items-center rounded-xl bg-neutral-100"><Truck size={17} /></span>Delivery method</h2><div className="checkout-delivery-options"><label className={choice}><input type="radio" checked={deliverySpeed === 'standard'} onChange={() => setDeliverySpeed('standard')} /><span><strong>Standard delivery</strong><small>Arrives in 2–4 business days · Included</small></span></label><label className={choice}><input type="radio" checked={deliverySpeed === 'express'} onChange={() => setDeliverySpeed('express')} /><span><strong>Express delivery</strong><small>Arrives tomorrow · Demo upgrade</small></span></label></div><p className="checkout-delivery-note">Estimated arrival updates after your order is confirmed.</p></section>

      <section className={surface}><label htmlFor="checkout-note" className="flex items-center gap-3 text-sm font-semibold"><StickyNote size={17} />Order note <span className="text-xs font-normal text-neutral-400">Optional</span></label><textarea id="checkout-note" {...register('customerNote')} maxLength={500} rows={3} placeholder="Anything we should know about your delivery?" className="mt-4 w-full resize-y rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-sm outline-none placeholder:text-neutral-400 focus-visible:ring-2 focus-visible:ring-neutral-400" /></section>
      <Link to="/cart" className="inline-flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-950"><ArrowLeft size={15} />Back to your bag</Link>
    </fieldset>

    <aside className={`${surface} lg:sticky lg:top-24`} aria-label="Order summary">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[.18em] text-[#947449]">The final details</p><h2 className="text-xl font-semibold tracking-tight">Order summary</h2>
      <ul className="mt-5 max-h-72 space-y-4 overflow-y-auto pr-1">{items.map((item) => <li key={item.id} className="flex items-center gap-3"><div className="size-14 shrink-0 overflow-hidden rounded-xl bg-neutral-50">{item.product?.images[0]?.url && <img src={item.product.images[0].url} alt="" className="size-full object-contain p-1" />}</div><div className="min-w-0 flex-1"><p className="truncate text-xs font-medium">{item.product?.name ?? item.variant.sku}</p><p className="mt-1 text-xs text-neutral-400">Qty {item.quantity}</p></div><span className="text-xs font-semibold tabular-nums">{formatPrice(item.total, currency)}</span></li>)}</ul>
      <div className="checkout-coupon"><label htmlFor="checkout-coupon">Have a promotion code?</label><div><Input id="checkout-coupon" value={coupon} maxLength={40} placeholder="Enter code" autoCapitalize="characters" autoComplete="off" disabled={checkout.isPending} aria-invalid={Boolean(couponError)} aria-describedby="checkout-coupon-feedback" onChange={(event) => { setCoupon(event.target.value); setCouponError(''); }} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); applyCoupon(); } }} /><Button variant="outline" type="button" onClick={applyCoupon} disabled={checkout.isPending || !coupon.trim()}>Apply</Button></div><p id="checkout-coupon-feedback" role="status">{couponError || (promotion && !promotion.ok ? promotion.message : '')}</p>{promotion?.ok && <div className="checkout-coupon-applied"><span><Check size={13} />{promotion.code} applied</span><button type="button" disabled={checkout.isPending} onClick={() => { setAppliedCode(''); setCoupon(''); setCouponError(''); }}>Remove</button></div>}</div>
      <dl className="mt-5 space-y-3 border-t border-neutral-100 pt-5 text-sm"><div className="flex justify-between"><dt className="text-neutral-500">Subtotal</dt><dd>{displayPrice(total)}</dd></div>{discount > 0 && <div className="flex justify-between"><dt className="text-neutral-500">Promotion discount</dt><dd className="text-emerald-700">−{displayPrice(discount)}</dd></div>}<div className="flex justify-between"><dt className="text-neutral-500">Delivery</dt><dd>Included</dd></div><div className="flex items-center justify-between border-t border-neutral-100 pt-4"><dt className="font-semibold">Total</dt><dd className="text-xl font-semibold tabular-nums">{displayPrice(finalTotal)}</dd></div></dl>
      {gift ? <div className="checkout-gift"><strong>Your complimentary gift</strong><p>{gift.name} · $0.00</p><Link to="/" hash="celebration-gifts">Change gift</Link></div> : currency === 'USD' && finalTotal >= purchaseGiftMinimum ? <div className="checkout-gift"><strong>You’ve unlocked a gift.</strong><Link to="/" hash="celebration-gifts">Choose your complimentary gift</Link></div> : celebrations.data?.selectedGiftId ? <p className="experience-muted">Your gift requires a ${purchaseGiftMinimum} total after discounts. It won’t be included in this order.</p> : null}
      <div className="checkout-trust"><ShieldCheck size={17} /><span><strong>Secure checkout</strong><small>Your payment details stay protected in this demo.</small></span><LockKeyhole size={14} /></div>
      <label className="checkout-review-check"><input type="checkbox" checked={reviewed} onChange={(event) => setReviewed(event.target.checked)} /><span>I’ve reviewed my address, delivery method, and payment details.</span></label>
      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-xs leading-5 text-red-700">{error}</p>}
      <Button type="submit" disabled={checkout.isPending || !reviewed || !addresses.data?.length || !methods.data?.length} className="mt-6 h-12 w-full gap-2 text-sm">{checkout.isPending ? 'Placing order…' : 'Place order'}<ArrowRight size={16} /></Button>
      <p className="mt-4 text-center text-xs leading-5 text-neutral-400">Review your address and payment method before placing your order.</p>
    </aside>
  </form>;
}

export function CheckoutPage() {
  return <ProtectedPage><div className="min-h-screen bg-[#f8f9fa] pt-16 sm:pt-[72px]">
    <section className="border-b border-neutral-200/70 bg-white"><div className="mx-auto max-w-[1200px] px-4 py-7 sm:px-6 sm:py-10"><div className="mb-4 flex items-center gap-2 text-xs text-neutral-400"><Link to="/shop" className="hover:text-neutral-800">Shop</Link><ChevronRight size={12} /><Link to="/cart" className="hover:text-neutral-800">Your cart</Link><ChevronRight size={12} /><span className="text-neutral-600">Checkout</span></div><div className="flex flex-wrap items-end justify-between gap-5"><div><h1 className="text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">Checkout<span className="text-[#a58350]">.</span></h1><p className="mt-3 text-sm leading-6 text-neutral-500">Just a few details, and your good finds are on their way.</p></div><ol aria-label="Checkout progress" className="flex items-center gap-3 text-xs"><li className="flex items-center gap-1.5 text-neutral-400"><Check size={14} />Bag</li><ChevronRight aria-hidden="true" size={12} className="text-neutral-300" /><li aria-current="step" className="rounded-full bg-neutral-100 px-3 py-2 font-medium">Checkout</li><ChevronRight aria-hidden="true" size={12} className="text-neutral-300" /><li className="text-neutral-400">Confirmation</li></ol></div></div></section>
    <main className="mx-auto max-w-[1200px] px-4 py-6 pb-16 sm:px-6 sm:py-8"><CheckoutContent /></main>
  </div></ProtectedPage>;
}
