import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, ArrowUpRight, Bell, Check, CheckCheck, Package, RotateCcw, Sparkles } from 'lucide-react';
import { ProtectedPage } from '@/components/auth/protected-page';
import { Button } from '@/components/ui/button';
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from '@/features/customer/customer.api';

const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const isOrderUpdate = (type: string) => /ORDER|SHIP|PAYMENT/.test(type);
type Filter = 'all' | 'unread' | 'orders';

function NotificationContent() {
  const { data = [], isLoading, isError, refetch } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const [filter, setFilter] = useState<Filter>('all');
  const unread = data.filter((item) => !item.readAt).length;
  const orders = data.filter((item) => isOrderUpdate(item.type)).length;
  const visible = data.filter((item) => filter === 'unread' ? !item.readAt : filter === 'orders' ? isOrderUpdate(item.type) : true);
  const busy = markRead.isPending || markAll.isPending;

  return <>
    <header className="mb-6 flex flex-wrap items-start justify-between gap-5 sm:mb-8">
      <div><p className="mb-2 text-[10px] font-semibold uppercase tracking-[.18em] text-[#947449]">Stay in the know</p><h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">Notifications<span aria-hidden="true" className="grid size-9 place-items-center rounded-full border border-neutral-200 bg-white"><Bell size={17} strokeWidth={1.6} /></span></h1><p className="mt-3 text-sm leading-6 text-neutral-500">Your orders, updates, and a little good news.</p></div>
      <Button type="button" variant="outline" disabled={isLoading || isError || !unread || busy} onClick={() => markAll.mutate()} className="h-10 gap-2 bg-white text-xs sm:mt-7"><CheckCheck size={15} />{markAll.isPending ? 'Marking…' : 'Mark all read'}</Button>
    </header>

    <section aria-label="Notification inbox" className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-[0_8px_30px_-24px_rgba(0,0,0,.15)]">
      <div className="border-b border-neutral-100 px-3 pt-3 sm:px-5">
        <div role="group" aria-label="Filter notifications" className="flex gap-1 overflow-x-auto">{([{ id: 'all', label: 'All updates', count: data.length }, { id: 'unread', label: 'Unread', count: unread }, { id: 'orders', label: 'Orders', count: orders }] as const).map((tab) => <button key={tab.id} type="button" aria-pressed={filter === tab.id} onClick={() => setFilter(tab.id)} className={`relative flex min-h-12 shrink-0 items-center gap-2 px-3 pb-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-3px] sm:px-4 sm:text-sm ${filter === tab.id ? 'text-neutral-950 after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-neutral-950' : 'text-neutral-400 hover:text-neutral-700'}`}>{tab.label}<span className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${filter === tab.id ? 'bg-neutral-950 text-white' : 'bg-neutral-100 text-neutral-500'}`}>{tab.count}</span></button>)}</div>
      </div>
      <p role="status" className="border-b border-neutral-100 bg-neutral-50/70 px-5 py-3 text-[11px] text-neutral-400">{isLoading ? 'Loading updates…' : isError ? 'Inbox unavailable' : unread ? `${unread} unread ${unread === 1 ? 'update' : 'updates'} waiting for you` : 'You’re all caught up'}</p>
      {(markRead.isError || markAll.isError) && <p role="alert" className="m-4 rounded-xl bg-red-50 p-3 text-xs text-red-700">Couldn’t update your inbox. Please try again.</p>}

      {isLoading ? <div aria-label="Loading notifications" className="space-y-4 p-5">{[0, 1, 2].map((index) => <div key={index} className="h-24 animate-pulse rounded-xl bg-neutral-100 motion-reduce:animate-none" />)}</div> : isError ? <div role="alert" className="p-10 text-center"><p className="text-sm text-neutral-500">We couldn’t load your notifications.</p><Button onClick={() => void refetch()} className="mt-4">Try again</Button></div> : !visible.length ? <div className="px-6 py-14 text-center"><div className="mx-auto mb-5 grid size-16 place-items-center rounded-2xl bg-neutral-50"><CheckCheck size={26} strokeWidth={1.4} className="text-neutral-400" /></div><h2 className="text-lg font-semibold">{filter === 'unread' ? 'Nothing left to catch up on.' : filter === 'orders' ? 'Your order updates will land here.' : 'Your inbox is taking a breather.'}</h2><p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-neutral-500">{filter === 'unread' ? 'You’ve read every update. Explore something new while you’re here.' : 'We’ll keep your updates together in one place.'}</p><Link to="/shop" search={{}} className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-neutral-950 px-5 text-xs font-medium text-white">Explore the shop<ArrowUpRight size={15} /></Link></div> : <ul className="divide-y divide-neutral-100">{visible.map((item) => {
        const order = isOrderUpdate(item.type);
        const returning = item.type.includes('RETURN');
        const Icon = order ? Package : returning ? RotateCcw : item.type === 'WELCOME' ? Sparkles : Bell;
        const date = new Date(item.createdAt);
        return <li key={item.id}><article className={`relative flex gap-3 px-4 py-5 transition-colors duration-200 sm:gap-4 sm:px-6 sm:py-6 ${item.readAt ? 'bg-white' : 'bg-[#faf9f6]'}`}>
          {!item.readAt && <span aria-hidden="true" className="absolute bottom-5 left-0 top-5 w-0.5 rounded-r-full bg-[#b49a73]" />}
          <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-full sm:size-11 ${item.readAt ? 'bg-neutral-100 text-neutral-400' : 'bg-[#eee8dc] text-[#8e7753]'}`}><Icon size={18} strokeWidth={1.6} /></span>
          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-[9px] font-medium uppercase tracking-wider text-neutral-400">{order ? 'Order update' : returning ? 'Returns' : 'From Stuffsus'}</span>{!item.readAt && <span className="rounded-full bg-[#eee8dc] px-2 py-0.5 text-[9px] font-medium text-[#8e7753]">New</span>}</div><h2 className="mt-1.5 text-sm font-semibold leading-6 text-neutral-900">{item.title}</h2><p className="mt-1 text-sm leading-6 text-neutral-500 [overflow-wrap:anywhere]">{item.message}</p><div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1"><time dateTime={item.createdAt} className="text-[11px] text-neutral-400">{Number.isNaN(date.getTime()) ? 'Recent update' : dateFormat.format(date)}</time>{item.readAt ? <span className="inline-flex min-h-9 items-center gap-1 text-[11px] text-neutral-400"><Check size={12} />Read</span> : <button type="button" disabled={busy} onClick={() => markRead.mutate(item.id)} className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-2 text-[11px] font-medium text-neutral-600 transition hover:bg-neutral-100 disabled:opacity-40 focus-visible:outline-2"><Check size={13} />Mark as read</button>}</div>{(order || returning) && <Link to={returning ? '/returns' : '/orders'} className="mt-1 inline-flex min-h-9 items-center gap-1 text-xs font-medium text-neutral-700 underline underline-offset-4">{returning ? 'Your returns' : 'Your orders'}<ArrowUpRight size={13} /></Link>}</div>
        </article></li>;
      })}</ul>}
    </section>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-4 text-xs text-neutral-400"><p>Your latest updates, all in one place.</p><Link to="/orders" className="inline-flex min-h-10 items-center gap-1 text-neutral-600 hover:text-neutral-950">Track your orders<ArrowUpRight size={14} /></Link></div>
  </>;
}

export function NotificationsPage() {
  return <ProtectedPage><div className="min-h-screen bg-[#f8f9fa] pt-16 sm:pt-[72px]"><main className="mx-auto max-w-[900px] px-4 pb-16 pt-5 sm:px-6 sm:pt-8"><Link to="/account" className="mb-5 inline-flex min-h-10 items-center gap-2 text-xs text-neutral-500 hover:text-neutral-950"><ArrowLeft size={14} />Your account</Link><NotificationContent /></main></div></ProtectedPage>;
}
