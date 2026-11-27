import { useState } from 'react';
import { Link, useParams } from '@tanstack/react-router';
import { Check, ChevronRight, Copy, CreditCard, MapPin, Package, Printer, RotateCcw, Star, Truck, Upload } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ProtectedPage } from '@/components/auth/protected-page';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useCreateReview, useOrder, usePaymentMethods, useProductReviews, useReorder, useSubmitPaymentTransaction, useUploadPaymentProof } from '@/features/customer/customer.api';
import { orderDetailSchema, paymentInputSchema } from '@/features/customer/customer.types';
import { useShoppingOverlays } from '@/components/layout/shopping-overlays';
import { seedProducts } from '@/data/seed-data';

type OrderDetail = z.infer<typeof orderDetailSchema>;
const money = (value: string | number, currency: string) => new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: 2 }).format(Number(value));
const statusLabels: Record<string, string> = { PENDING: 'Order received', AWAITING_PAYMENT: 'Awaiting payment', CONFIRMED: 'Confirmed', PROCESSING: 'Preparing your order', READY_FOR_DELIVERY: 'Ready for delivery', COMPLETED: 'Completed', CANCELLED: 'Cancelled', EXPIRED: 'Expired' };
const steps = ['Placed', 'Confirmed', 'Preparing', 'Delivery', 'Completed'];
const progress: Record<string, number> = { PENDING: 0, AWAITING_PAYMENT: 0, CONFIRMED: 1, PROCESSING: 2, READY_FOR_DELIVERY: 3, COMPLETED: 4 };
const date = (value: string) => Number.isNaN(Date.parse(value)) ? 'Date unavailable' : new Intl.DateTimeFormat('en', { dateStyle: 'medium' }).format(new Date(value));

function ReviewForm({ orderItemId, productId }: { orderItemId: string; productId: string }) {
  const review = useCreateReview();
  const existing = useProductReviews(productId);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState('');
  if (existing.data?.some((item) => item.orderItemId === orderItemId) || review.isSuccess) return <p className="od-success"><Check size={13} />Thank you for your review.</p>;
  return <div className="od-review"><button onClick={() => setOpen(!open)} aria-expanded={open}><Star size={13} />{open ? 'Close review' : 'Write a review'}</button>{open && <form onSubmit={(event) => { event.preventDefault(); review.mutate({ orderItemId, rating, body: body.trim() }); }}><div role="group" aria-label="Choose your rating" className="od-rating">{[1, 2, 3, 4, 5].map((value) => <button key={value} type="button" aria-label={`${value} stars`} aria-pressed={rating === value} onClick={() => setRating(value)}><Star size={20} fill={value <= rating ? 'currentColor' : 'none'} /></button>)}<span>{rating}/5</span></div><label>Your experience<textarea rows={3} value={body} maxLength={2000} onChange={(event) => setBody(event.target.value)} placeholder="What did you think of this product?" /></label><Button disabled={review.isPending || existing.isLoading || existing.isError}>{review.isPending ? 'Sending…' : 'Submit review'}</Button>{existing.isError && <p role="alert">Couldn’t load your reviews. <button type="button" onClick={() => void existing.refetch()}>Try again</button></p>}{review.isError && <p role="alert" className="account-field-error">{review.error.message}</p>}</form>}</div>;
}

function PaymentPanel({ order }: { order: OrderDetail }) {
  const submit = useSubmitPaymentTransaction();
  const upload = useUploadPaymentProof();
  const methods = usePaymentMethods();
  const [message, setMessage] = useState('');
  const [fileError, setFileError] = useState('');
  const payment = order.payments?.find((item) => item.status !== 'PAID') ?? order.payments?.[0];
  const balance = payment ? Math.max(0, Number(payment.amountDue) - Number(payment.amountPaid)) : 0;
  const form = useForm<z.infer<typeof paymentInputSchema>>({ defaultValues: { paymentId: payment?.id ?? '', amount: balance.toFixed(2), transactionRef: '', payerAccountName: '', payerPhone: '' } });
  if (!payment) return null;
  const method = methods.data?.find((item) => item.id === payment.paymentMethodId);
  const canSubmit = order.status === 'AWAITING_PAYMENT' && !['PAID', 'SUBMITTED'].includes(payment.status) && balance > 0;
  const fields = [{ name: 'amount', label: 'Amount', placeholder: '0.00' }, { name: 'transactionRef', label: 'Transaction reference', placeholder: 'Your transfer reference' }, { name: 'payerAccountName', label: 'Payer account name', placeholder: 'Account holder’s name' }, { name: 'payerPhone', label: 'Payer phone (optional)', placeholder: 'Phone number' }] as const;
  const onSubmit = form.handleSubmit((values) => {
    const parsed = paymentInputSchema.safeParse({ ...values, paymentId: payment.id });
    if (!parsed.success) {
      for (const field of fields) { const message = parsed.error.flatten().fieldErrors[field.name]?.[0]; if (message) form.setError(field.name, { message }); }
      return;
    }
    if (Number(parsed.data.amount) > balance) { form.setError('amount', { message: 'Amount exceeds the outstanding balance.' }); return; }
    submit.mutate(parsed.data, { onSuccess: () => setMessage('Payment details submitted for review.') });
  });
  return <section className="od-panel" aria-labelledby="payment-heading"><div className="od-section-title"><CreditCard size={18} /><h2 id="payment-heading">Payment details</h2><span className="od-badge">{payment.status === 'SUBMITTED' ? 'Awaiting review' : payment.status.replaceAll('_', ' ')}</span></div>
    <div className="od-payment-overview"><div><span>Outstanding balance</span><strong>{money(balance, order.currency)}</strong></div><div><span>Amount paid</span><strong>{money(payment.amountPaid, order.currency)}</strong></div></div>
    {method && <div className="od-method"><strong>{method.name}</strong>{method.accountName && <p>Account name: {method.accountName}</p>}{method.accountNumber && <p>Account number: {method.accountNumber}</p>}{method.instructions && <p>{method.instructions}</p>}</div>}
    {payment.status === 'SUBMITTED' && <p className="od-notice">Your payment details are awaiting review. You don’t need to submit them again.</p>}
    {canSubmit && <form onSubmit={onSubmit} className="od-payment-form" noValidate>{fields.map((field) => <label key={field.name}>{field.label}<Input inputMode={field.name === 'amount' ? 'decimal' : field.name === 'payerPhone' ? 'tel' : 'text'} placeholder={field.placeholder} {...form.register(field.name)} aria-invalid={Boolean(form.formState.errors[field.name])} aria-describedby={`payment-${field.name}-error`} /><span id={`payment-${field.name}-error`} className="account-field-error">{form.formState.errors[field.name]?.message}</span></label>)}<p className="od-form-wide od-muted">Already transferred your payment? Submit the transfer details for review.</p><Button className="od-form-wide" disabled={submit.isPending}>{submit.isPending ? 'Submitting…' : 'Submit payment details'}</Button>{submit.isError && <p role="alert" className="od-form-wide account-field-error">{submit.error.message}</p>}</form>}
    {payment.transactions?.map((transaction) => <div className="od-transaction" key={transaction.id}><div><span>Transaction · {transaction.id.slice(0, 8).toUpperCase()}</span><span>{transaction.status === 'SUBMITTED' ? 'Awaiting review' : transaction.status}</span></div>{transaction.proofs?.length ? <p className="od-success"><Check size={13} />{transaction.proofs.length} proof file(s) attached</p> : null}{transaction.status === 'SUBMITTED' && order.status === 'AWAITING_PAYMENT' && <label className="od-proof"><Upload size={16} /><span>Attach payment proof<small>JPG, PNG or PDF · up to 5 MB</small></span><input type="file" accept="image/jpeg,image/png,application/pdf" disabled={upload.isPending} onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; setFileError(''); if (!['image/jpeg', 'image/png', 'application/pdf'].includes(file.type) || !file.size || file.size > 5 * 1024 * 1024) { setFileError('Choose a JPG, PNG or PDF up to 5 MB.'); event.target.value = ''; return; } upload.mutate({ transactionId: transaction.id, file }, { onSuccess: () => setMessage('Proof file details saved for this payment.') }); event.target.value = ''; }} /></label>}</div>)}
    <p role="status" className="od-success">{upload.isPending ? 'Saving proof…' : message}</p>{(fileError || upload.isError) && <p role="alert" className="account-field-error">{fileError || upload.error?.message}</p>}
  </section>;
}

function OrderView({ order }: { order: OrderDetail }) {
  const reorder = useReorder();
  const { openCart } = useShoppingOverlays();
  const [message, setMessage] = useState('');
  const closed = ['CANCELLED', 'EXPIRED'].includes(order.status);
  const current = progress[order.status];
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const copy = async (value: string, label: string) => { try { await navigator.clipboard.writeText(value); setMessage(`${label} copied.`); } catch { setMessage(`Couldn’t copy. ${label}: ${value}`); } };
  return <>
    <header className="account-heading"><div><nav aria-label="Breadcrumb"><Link to="/">Home</Link><ChevronRight size={12} /><Link to="/orders">Orders</Link><ChevronRight size={12} /><span>{order.orderNumber}</span></nav><h1>Order details</h1><p>{order.orderNumber} · Placed {date(order.createdAt)} · {itemCount} {itemCount === 1 ? 'item' : 'items'}</p></div><div className="od-header-actions"><Button variant="outline" onClick={() => window.print()}><Printer size={14} />Print order</Button><Button disabled={reorder.isPending || !order.items.length} onClick={() => reorder.mutate(order.id, { onSuccess: openCart })}><RotateCcw size={14} />{reorder.isPending ? 'Adding…' : 'Buy again'}</Button></div></header>
    {message && <div role="status" className="account-status"><Check size={14} /><span>{message}</span></div>}{reorder.isError && <p role="alert" className="account-field-error">{reorder.error.message}</p>}
    <section className="od-panel od-tracking" aria-label="Order progress"><div className="od-section-title"><Package size={18} /><h2>{statusLabels[order.status] ?? order.status.replaceAll('_', ' ')}</h2><button className="od-copy" onClick={() => void copy(order.orderNumber, 'Order number')} aria-label="Copy order number"><Copy size={14} /></button></div>{closed ? <p className="od-muted">This order is {order.status.toLowerCase()}. You can add available items to your bag with Buy again.</p> : current !== undefined ? <ol className="od-progress">{steps.map((step, index) => <li key={step} className={index <= current ? 'is-reached' : ''} aria-current={index === current ? 'step' : undefined}><span>{index < current ? <Check size={13} /> : index + 1}</span><p>{step}</p></li>)}</ol> : <p className="od-muted">Check your order status above for the latest update.</p>}{order.status === 'AWAITING_PAYMENT' && <p className="od-notice">Check the payment details below for your next steps.</p>}</section>
    <div className="od-layout"><div className="od-main"><section className="od-panel" aria-labelledby="order-items-heading"><div className="od-section-title"><h2 id="order-items-heading">Your items</h2><span className="od-muted">{itemCount} total</span></div><div className="od-items">{order.items.map((item, index) => { const product = seedProducts.find((product) => product.id === item.productId); return <article key={item.id ?? index} className="od-item"><div className="od-item-row"><div className="od-item-image">{item.imageUrl || product?.images[0]?.url ? <img src={item.imageUrl || product?.images[0]?.url} alt="" loading="lazy" /> : <Package size={24} />}</div><div className="od-item-copy">{product ? <Link to="/products/$slug" params={{ slug: product.slug }}>{item.productName}</Link> : <h3>{item.productName}</h3>}<p>{money(item.unitPrice, order.currency)} each · Qty {item.quantity}</p></div><strong>{money(item.lineTotal, order.currency)}</strong></div>{order.status === 'COMPLETED' && item.id && item.productId && <ReviewForm orderItemId={item.id} productId={item.productId} />}</article>; })}{!order.items.length && <p className="od-muted">Item details are unavailable for this order.</p>}</div></section>
    <div className="od-delivery-grid"><section className="od-panel"><div className="od-section-title"><MapPin size={17} /><h2>Delivery address</h2></div>{order.shippingAddress ? <address className="od-address"><strong>{order.shippingAddress.recipientName}</strong><p>{order.shippingAddress.addressLine1}</p>{order.shippingAddress.addressLine2 && <p>{order.shippingAddress.addressLine2}</p>}<p>{[order.shippingAddress.township, order.shippingAddress.city].filter(Boolean).join(', ')}</p>{order.shippingAddress.phone && <p>{order.shippingAddress.phone}</p>}</address> : <p className="od-muted">No delivery address recorded.</p>}</section><section className="od-panel"><div className="od-section-title"><Truck size={17} /><h2>Shipment</h2></div>{order.shipment ? <div className="od-shipment"><strong>{order.shipment.providerName || 'Delivery provider'}</strong><p>{order.shipment.status.replaceAll('_', ' ')}</p>{order.shipment.trackingNumber && <button onClick={() => void copy(order.shipment?.trackingNumber ?? '', 'Tracking number')}>{order.shipment.trackingNumber}<Copy size={13} /></button>}</div> : <p className="od-muted">{closed ? 'No active shipment.' : 'Shipment details will appear once available.'}</p>}</section></div>
    <PaymentPanel order={order} />{order.customerNote && <section className="od-panel"><div className="od-section-title"><h2>Your order note</h2></div><p className="od-note">{order.customerNote}</p></section>}
    </div><aside className="od-aside"><section className="od-panel od-summary"><span className="account-eyebrow">ORDER SUMMARY</span><h2>A little recap.</h2><dl>{([{ label: 'Subtotal', value: order.subtotal }, { label: 'Discount', value: order.discountTotal, discount: true }, { label: 'Shipping', value: order.shippingTotal }, { label: 'Tax', value: order.taxTotal }]).map((row) => row.value !== undefined ? <div key={row.label}><dt>{row.label}</dt><dd>{row.discount && Number(row.value) > 0 ? '−' : ''}{money(row.value, order.currency)}</dd></div> : null)}<div className="od-summary-total"><dt>Total</dt><dd>{money(order.grandTotal, order.currency)}</dd></div></dl><p className="od-muted">All amounts in {order.currency}.</p></section><section className="od-help"><RotateCcw size={20} /><h2>Need a little help?</h2><p>{order.status === 'COMPLETED' ? 'Manage a return request for this completed order.' : 'Return requests are available after your order is completed.'}</p><Link to="/returns">Your returns<ChevronRight size={14} /></Link><Link to="/orders">Back to all orders<ChevronRight size={14} /></Link></section></aside></div>
  </>;
}

function OrderContent({ id }: { id: string }) {
  const order = useOrder(id);
  if (order.isLoading) return <div className="od-panel od-empty" role="status">Loading your order…</div>;
  if (order.isError) return <div className="od-panel od-empty" role="alert"><h1>Couldn’t load this order.</h1><Button onClick={() => void order.refetch()}>Try again</Button><Link to="/orders">Back to orders</Link></div>;
  if (!order.data) return <div className="od-panel od-empty"><Package size={30} /><h1>Order not found</h1><p>This order isn’t available in your saved orders.</p><Link to="/orders">Back to your orders</Link></div>;
  return <OrderView key={order.data.id} order={order.data} />;
}
export function OrderDetailPage() { const { id } = useParams({ from: '/orders/$id' }); return <ProtectedPage><main className="od-page"><div className="od-container"><OrderContent id={id} /></div></main></ProtectedPage>; }
