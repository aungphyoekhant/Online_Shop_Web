import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Check, ChevronDown, ChevronRight, Clock3, Package, Plus, RotateCcw, Search, X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ProtectedPage } from '@/components/auth/protected-page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCancelReturn, useCreateReturn, useCustomerReturns, useOrders } from '@/features/customer/customer.api';
import { returnInputSchema, type CustomerReturn, type Order } from '@/features/customer/customer.types';

type Filter = 'all' | 'active' | 'closed';
const closedStatuses = ['CANCELLED', 'REJECTED', 'REFUNDED', 'COMPLETED'];
const labels: Record<string, string> = { REQUESTED: 'Awaiting review', APPROVED: 'Approved', RECEIVED: 'Items received', REFUNDED: 'Refunded', COMPLETED: 'Completed', REJECTED: 'Declined', CANCELLED: 'Cancelled' };
const descriptions: Record<string, string> = { REQUESTED: 'Your request is waiting to be reviewed.', APPROVED: 'Your request has been approved. Follow the return instructions provided by the store.', RECEIVED: 'Your returned items have been received.', REFUNDED: 'This return has been marked as refunded.', COMPLETED: 'This return is complete.', REJECTED: 'This return request was declined.', CANCELLED: 'You cancelled this request. No further action is needed.' };
const reasons = ['Item arrived damaged', 'Wrong item received', 'Item not as described', 'Item is not working', 'Changed my mind', 'Other reason'];
const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' });
const formatDate = (value: string) => Number.isNaN(Date.parse(value)) ? 'Date unavailable' : dateFormat.format(new Date(value));
const money = (value: string | number, currency?: string) => currency ? new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: 2 }).format(Number(value)) : 'Amount unavailable';

function RequestForm({ orders, onClose, onSaved }: { orders: Order[]; onClose: () => void; onSaved: (id: string) => void }) {
  const form = useForm<z.infer<typeof returnInputSchema>>({ defaultValues: { orderId: orders.length === 1 ? orders[0].id : '', reason: '', customerNote: '' } });
  const create = useCreateReturn();
  const selectedOrder = orders.find((order) => order.id === form.watch('orderId'));
  const submit = form.handleSubmit((values) => {
    const parsed = returnInputSchema.safeParse(values);
    if (!parsed.success) {
      for (const field of ['orderId', 'reason', 'customerNote'] as const) {
        const message = parsed.error.flatten().fieldErrors[field]?.[0];
        if (message) form.setError(field, { message });
      }
      return;
    }
    create.mutate(parsed.data, { onSuccess: (request) => onSaved(request.id) });
  });
  return <section className="returns-panel returns-compose" aria-labelledby="request-return-heading">
    <div className="returns-section-heading"><div><span className="account-eyebrow">START A REQUEST</span><h2 id="request-return-heading">Let’s make it right.</h2><p>Choose a completed order and tell us what happened.</p></div><button className="returns-icon-button" onClick={onClose} disabled={create.isPending} aria-label="Close return form"><X size={18} /></button></div>
    <form onSubmit={submit} className="returns-form" noValidate>
      <label>Order<div className="returns-select"><select {...form.register('orderId')} aria-invalid={Boolean(form.formState.errors.orderId)} aria-describedby="return-order-error"><option value="">Choose a completed order</option>{orders.map((order) => <option key={order.id} value={order.id}>{order.orderNumber} · {money(order.grandTotal, order.currency)}</option>)}</select><ChevronDown size={16} aria-hidden="true" /></div><span id="return-order-error" className="account-field-error">{form.formState.errors.orderId?.message}</span></label>
      {selectedOrder && <div className="returns-order-preview"><div><Package size={16} /><strong>{selectedOrder.orderNumber}</strong><span>{selectedOrder.items.reduce((sum, item) => sum + item.quantity, 0)} items</span></div><ul>{selectedOrder.items.map((item, index) => <li key={item.id ?? index}><span>{item.productName}</span><span>× {item.quantity}</span></li>)}</ul><p>This request covers the entire order.</p></div>}
      <label>Reason<div className="returns-select"><select {...form.register('reason')} aria-invalid={Boolean(form.formState.errors.reason)} aria-describedby="return-reason-error"><option value="">Choose your reason</option>{reasons.map((reason) => <option key={reason}>{reason}</option>)}</select><ChevronDown size={16} aria-hidden="true" /></div><span id="return-reason-error" className="account-field-error">{form.formState.errors.reason?.message}</span></label>
      <label>Additional details <span className="returns-optional">(optional)</span><textarea rows={3} maxLength={1000} placeholder="Anything else we should know about your order?" {...form.register('customerNote')} aria-invalid={Boolean(form.formState.errors.customerNote)} aria-describedby="return-note-error" /><span id="return-note-error" className="account-field-error">{form.formState.errors.customerNote?.message}</span></label>
      <div className="returns-estimate"><span>Order value</span><strong>{selectedOrder ? money(selectedOrder.grandTotal, selectedOrder.currency) : 'Choose an order'}</strong></div><p className="returns-disclaimer">Submitting a request doesn’t issue a refund. Eligibility and the final refund amount are subject to review.</p>
      {create.isError && <p role="alert" className="account-field-error">{create.error instanceof Error ? create.error.message : 'Couldn’t submit your return. Please try again.'}</p>}
      <div className="returns-form-actions"><Button disabled={create.isPending || !orders.length}>{create.isPending ? 'Submitting…' : 'Submit return request'}<ArrowRight size={14} /></Button><Button variant="outline" type="button" onClick={onClose} disabled={create.isPending}>Cancel</Button></div>
    </form>
  </section>;
}

function ReturnCard({ request, order, onCancelled }: { request: CustomerReturn; order?: Order; onCancelled: () => void }) {
  const cancel = useCancelReturn();
  const [confirm, setConfirm] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const closed = closedStatuses.includes(request.status);
  return <article className="returns-card">
    <div className="returns-card-heading"><div><span className="returns-reference">RETURN · {request.id.slice(0, 8).toUpperCase()}</span><h3>{request.order?.orderNumber ?? order?.orderNumber ?? 'Order details unavailable'}</h3><time dateTime={request.createdAt}>{formatDate(request.createdAt)}</time></div><span className={`returns-badge ${closed ? 'returns-badge-closed' : ''}`}>{closed ? <Check size={11} /> : <Clock3 size={11} />}{labels[request.status] ?? request.status.replaceAll('_', ' ')}</span></div>
    <p className="returns-card-reason">{request.reason}</p><p className="returns-card-status">{descriptions[request.status] ?? 'Check your order for the latest return information.'}</p>
    <div className="returns-card-footer"><div><span>{['REFUNDED', 'COMPLETED'].includes(request.status) ? 'Refund amount' : 'Requested value'}</span><strong>{money(request.refundAmount, request.currency ?? order?.currency)}</strong></div><button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? 'Hide details' : 'View details'}<ChevronDown size={14} style={{ transform: expanded ? 'rotate(180deg)' : undefined }} /></button></div>
    {expanded && <div className="returns-request-details"><dl><div><dt>Request ID</dt><dd>{request.id}</dd></div><div><dt>Return scope</dt><dd>Entire order</dd></div>{request.customerNote && <div><dt>Your note</dt><dd>{request.customerNote}</dd></div>}</dl><div className="returns-detail-actions"><Link to="/orders/$id" params={{ id: request.orderId }}>View order<ArrowRight size={13} /></Link>{request.status === 'REQUESTED' && <button disabled={cancel.isPending} onClick={() => setConfirm(!confirm)}>Cancel request</button>}</div>
      {confirm && <div className="returns-cancel-confirm"><p>Cancel this return request? Your original order will stay unchanged.</p><div><Button disabled={cancel.isPending} onClick={() => cancel.mutate(request.id, { onSuccess: () => { setConfirm(false); onCancelled(); } })}>{cancel.isPending ? 'Cancelling…' : 'Yes, cancel request'}</Button><Button variant="outline" disabled={cancel.isPending} onClick={() => setConfirm(false)}>Keep request</Button></div></div>}
      {cancel.isError && <p role="alert" className="account-field-error">{cancel.error instanceof Error ? cancel.error.message : 'Couldn’t cancel your request.'}</p>}
    </div>}
  </article>;
}

function ReturnsContent() {
  const returns = useCustomerReturns();
  const orders = useOrders();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [composing, setComposing] = useState(false);
  const [message, setMessage] = useState('');
  const requests = returns.data ?? [];
  const eligible = orders.data?.filter((order) => order.status === 'COMPLETED' && !requests.some((request) => request.orderId === order.id && !['CANCELLED', 'REJECTED'].includes(request.status))) ?? [];
  const active = requests.filter((request) => !closedStatuses.includes(request.status)).length;
  const filtered = requests.filter((request) => {
    const order = orders.data?.find((order) => order.id === request.orderId);
    return (filter === 'all' || (filter === 'closed' ? closedStatuses.includes(request.status) : !closedStatuses.includes(request.status))) && `${request.id} ${request.order?.orderNumber ?? order?.orderNumber ?? ''} ${request.reason}`.toLowerCase().includes(query.trim().toLowerCase());
  }).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const loading = returns.isLoading || orders.isLoading;
  const failed = returns.isError || orders.isError;
  return <main className="returns-page"><div className="returns-container">
    <header className="account-heading"><div><nav aria-label="Breadcrumb"><Link to="/">Home</Link><ChevronRight size={12} /><Link to="/account">Account</Link><ChevronRight size={12} /><span>Returns</span></nav><h1>Returns</h1><p>A little help when something isn’t quite right.</p></div><Button disabled={loading || failed || !eligible.length || composing} onClick={() => { setComposing(true); setMessage(''); }} className="gap-2"><Plus size={15} />Request a return</Button></header>
    <div role="status" aria-live="polite" className={message ? 'account-status' : ''}>{message && <><Check size={16} /><span>{message}</span><button onClick={() => setMessage('')} aria-label="Dismiss message"><X size={15} /></button></>}</div>
    <div className="returns-layout"><div className="returns-main">
      {composing && <RequestForm orders={eligible} onClose={() => setComposing(false)} onSaved={(id) => { setComposing(false); setQuery(''); setFilter('all'); setMessage(`Return ${id.slice(0, 8).toUpperCase()} submitted. You can follow its progress below.`); }} />}
      <section className="returns-panel" aria-labelledby="return-requests-heading"><div className="returns-section-heading"><div><span className="account-eyebrow">YOUR RETURN ACTIVITY</span><h2 id="return-requests-heading">Return requests</h2><p>{active} awaiting review or in progress</p></div><span className="returns-total">{requests.length} total</span></div>
        <div className="returns-toolbar"><div role="group" aria-label="Filter return requests" className="returns-tabs">{([{ id: 'all', label: 'All', count: requests.length }, { id: 'active', label: 'In progress', count: active }, { id: 'closed', label: 'Closed', count: requests.length - active }] as const).map((tab) => <button key={tab.id} aria-pressed={filter === tab.id} onClick={() => setFilter(tab.id)}>{tab.label}<span>{tab.count}</span></button>)}</div><div className="returns-search"><Search size={15} aria-hidden="true" /><Input aria-label="Search return requests" placeholder="Search order or reason" value={query} onChange={(event) => setQuery(event.target.value)} />{query && <button aria-label="Clear return search" onClick={() => setQuery('')}><X size={14} /></button>}</div></div>
        {loading ? <p className="returns-empty" role="status">Loading your returns…</p> : failed ? <div role="alert" className="returns-empty"><h3>We couldn’t load your returns.</h3><Button variant="outline" onClick={() => { void returns.refetch(); void orders.refetch(); }}>Try again</Button></div> : !filtered.length ? <div className="returns-empty"><span className="returns-empty-icon"><RotateCcw size={25} strokeWidth={1.4} /></span><h3>{requests.length ? 'No matching requests' : 'Your returns, all in one place.'}</h3><p>{requests.length ? 'Try another search or filter to find your request.' : eligible.length ? 'Need to send something back? Start with a completed order.' : 'Return requests are available for completed orders. Check your orders for delivery updates.'}</p>{requests.length ? <Button variant="outline" onClick={() => { setQuery(''); setFilter('all'); }}>Clear filters</Button> : eligible.length ? <Button variant="outline" onClick={() => setComposing(true)} disabled={composing}>Start a return</Button> : <Link to="/orders">View your orders<ArrowRight size={14} /></Link>}</div> : <div className="returns-list">{filtered.map((request) => <ReturnCard key={request.id} request={request} order={orders.data?.find((order) => order.id === request.orderId)} onCancelled={() => setMessage('Return request cancelled.')} />)}</div>}
      </section>
    </div><aside className="returns-aside"><section className="returns-panel returns-guide"><span className="returns-guide-icon"><RotateCcw size={20} /></span><span className="account-eyebrow">A SIMPLE PROCESS</span><h2>We’ll guide you through it.</h2><ol><li><span>01</span><div><h3>Choose your order</h3><p>Select a completed order and tell us why you’re returning it.</p></div></li><li><span>02</span><div><h3>Wait for review</h3><p>Follow your request status here before sending anything back.</p></div></li><li><span>03</span><div><h3>Follow the next steps</h3><p>Return instructions and refund details depend on the review outcome.</p></div></li></ol><p className="returns-disclaimer">This page currently uses your saved demo orders and requests on this browser.</p></section><section className="returns-help"><Package size={18} /><h3>Still waiting for a delivery?</h3><p>Check the latest order and shipment details in your orders.</p><Link to="/orders">Go to my orders<ArrowRight size={14} /></Link></section></aside></div>
  </div></main>;
}

export function ReturnsPage() { return <ProtectedPage><ReturnsContent /></ProtectedPage>; }
