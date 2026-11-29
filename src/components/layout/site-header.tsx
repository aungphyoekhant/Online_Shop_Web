import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from '@tanstack/react-router';
import { Gift, HelpCircle, Info, Layers3, Mail, Search, Sparkles, Tag, Truck, X } from 'lucide-react';
import { CiMenuFries, CiShoppingCart } from 'react-icons/ci';
import { MdOutlineExplore } from 'react-icons/md';
import { HiOutlineBell, HiOutlineClipboardDocumentList, HiOutlineHeart, HiOutlineHome, HiOutlineArrowPath, HiOutlineUser } from 'react-icons/hi2';
import { PiShoppingCartThin } from 'react-icons/pi';
import { useAuth } from '@/features/auth/auth-provider';
import { useCart, useNotifications } from '@/features/customer/customer.api';
import { SmartSearch } from '@/components/catalog/smart-search';
import { useShoppingOverlays } from '@/components/layout/shopping-overlays';

const navigation = [
  { to: '/', label: 'Home', icon: HiOutlineHome },
  { to: '/shop', label: 'Shop', icon: CiShoppingCart },
  { to: '/wishlist', label: 'Wishlist', icon: HiOutlineHeart },
  { to: '/orders', label: 'My orders', icon: HiOutlineClipboardDocumentList },
] as const;
const infoNavigation = [
  { to: '/help', label: 'Help Center', icon: HelpCircle },
  { to: '/track-order', label: 'Track Order', icon: Truck },
  { to: '/rewards', label: 'Rewards', icon: Sparkles },
  { to: '/gift-cards', label: 'Gift Cards', icon: Gift },
  { to: '/deals', label: 'Deals', icon: Tag },
  { to: '/collections', label: 'Collections', icon: Layers3 },
  { to: '/contact', label: 'Contact', icon: Mail },
  { to: '/about', label: 'About', icon: Info },
] as const;
const iconButton = 'grid size-9 sm:size-11 shrink-0 place-items-center rounded-full text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900';

export function SiteHeader() {
  const { authenticated } = useAuth();
  const { openCart } = useShoppingOverlays();
  const { data: cart } = useCart(authenticated);
  const { data: notifications } = useNotifications(authenticated);
  const unreadCount = authenticated ? notifications?.filter((item) => !item.readAt).length ?? 0 : 0;
  const pathname = useLocation({ select: (location) => location.pathname });
  const [panel, setPanel] = useState<'menu' | 'search' | 'explore' | null>(null);
  const searchTrigger = useRef<HTMLButtonElement>(null);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  const count = authenticated ? cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0 : 0;

  useEffect(() => { setPanel(null); }, [pathname]);
  useEffect(() => {
    if (!panel) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setPanel(null);
      (panel === 'search' ? searchTrigger : menuTrigger).current?.focus();
    };
    const outside = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) setPanel(null);
    };
    document.addEventListener('keydown', dismiss);
    document.addEventListener('pointerdown', outside);
    return () => {
      document.removeEventListener('keydown', dismiss);
      document.removeEventListener('pointerdown', outside);
    };
  }, [panel]);

  return (
    <header ref={header} className="fixed inset-x-0 top-0 z-50 border-b border-neutral-200/80 bg-white/95 shadow-[0_4px_24px_-18px_rgba(0,0,0,.2)] supports-[backdrop-filter]:bg-white/20 supports-[backdrop-filter]:backdrop-blur-xl">
      <a href="#store-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-10 focus:rounded-lg focus:bg-white focus:p-3">Skip to content</a>
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:h-[72px] sm:px-6">
        <Link to="/" onClick={() => setPanel(null)} aria-label="Stuffsus home" className="flex shrink-0 items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4">
          <span aria-hidden="true" className="hidden size-8 place-items-center rounded-lg bg-neutral-950 text-lg font-bold text-white min-[380px]:grid">s</span>
          <span className="text-xl font-bold tracking-[-.06em] text-neutral-950 sm:text-2xl">Stuffsus<span className="text-[#a58350]">.</span></span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {navigation.map(({ to, label, icon: Icon }) => <Link key={to} to={to} activeOptions={{ exact: to === '/' }} activeProps={{ className: 'bg-neutral-100 text-neutral-950' }} inactiveProps={{ className: 'text-neutral-500 hover:bg-neutral-50 hover:text-neutral-950' }} className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium transition-colors"><Icon size={17} />{label}</Link>)}
          <button type="button" aria-expanded={panel === 'explore'} onClick={() => setPanel(panel === 'explore' ? null : 'explore')} className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium text-neutral-500 transition-colors hover:bg-neutral-50 hover:text-neutral-950"><MdOutlineExplore size={19} />Explore</button>
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <button ref={searchTrigger} type="button" aria-label="Search products" aria-expanded={panel === 'search'} aria-controls="navbar-search" onClick={() => setPanel(panel === 'search' ? null : 'search')} className={iconButton}><Search size={20} strokeWidth={1.6} /></button>
          <Link to="/account" aria-label="Your account" className={`${iconButton} hidden sm:grid`}><HiOutlineUser size={21} /></Link>
          <Link to="/notifications" aria-label={`Notifications, ${unreadCount} unread`} onClick={() => setPanel(null)} className={`${iconButton} relative`} activeProps={{ className: 'bg-neutral-100 text-neutral-950' }}><HiOutlineBell size={21} />{unreadCount > 0 && <span aria-hidden="true" className="absolute right-0 top-0 grid min-h-4 min-w-4 place-items-center rounded-full border-2 border-white bg-[#a58350] px-0.5 text-[9px] font-semibold leading-3 text-white sm:right-1 sm:top-1">{unreadCount > 9 ? '9+' : unreadCount}</span>}</Link>
          <span className="mx-1 hidden h-6 w-px bg-neutral-200 sm:block" aria-hidden="true" />
          <button type="button" aria-label={`Open shopping bag, ${count} items`} aria-haspopup="dialog" onClick={() => { setPanel(null); openCart(); }} className="flex h-11 items-center gap-2 rounded-full bg-neutral-950 px-3 text-white transition-colors hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 sm:px-4">
            <PiShoppingCartThin size={21} /><span className="hidden text-sm font-medium sm:inline">Bag</span><span className="grid min-w-5 place-items-center rounded-full bg-white/15 px-1 text-xs tabular-nums">{count > 99 ? '99+' : count}</span>
          </button>
          <button ref={menuTrigger} type="button" aria-label={panel === 'menu' ? 'Close menu' : 'Open menu'} aria-expanded={panel === 'menu'} aria-controls="navbar-menu" onClick={() => setPanel(panel === 'menu' ? null : 'menu')} className={`${iconButton} lg:hidden`}>{panel === 'menu' ? <X size={21} /> : <CiMenuFries size={22} />}</button>
        </div>
      </div>

      {panel === 'search' && <section id="navbar-search" aria-label="Product search" className="max-h-[calc(100dvh-72px)] overflow-y-auto border-t border-neutral-100 bg-white"><SmartSearch close={() => setPanel(null)} /></section>}

      {panel === 'explore' && <nav aria-label="Explore navigation" className="hidden border-t border-neutral-100 bg-white lg:block"><div className="mx-auto grid max-w-[1200px] grid-cols-4 gap-2 px-6 py-4">{infoNavigation.map(({ to, label, icon: Icon }) => <Link key={to} to={to} onClick={() => setPanel(null)} className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-neutral-600 transition-colors hover:bg-neutral-50 hover:text-neutral-950"><Icon size={18} className="text-[#a58350]" />{label}</Link>)}</div></nav>}

      {panel === 'menu' && <nav id="navbar-menu" aria-label="Mobile navigation" className="max-h-[calc(100dvh-64px)] overflow-y-auto border-t border-neutral-100 bg-white px-5 pb-6 pt-3 lg:hidden">
        {[...navigation, ...infoNavigation, { to: '/account', label: 'My account', icon: HiOutlineUser }, { to: '/notifications', label: 'Notifications', icon: HiOutlineBell }, { to: '/returns', label: 'Returns', icon: HiOutlineArrowPath }].map(({ to, label, icon: Icon }) => <Link key={to} to={to} onClick={() => setPanel(null)} className="flex items-center justify-between rounded-xl px-4 py-3.5 text-base text-neutral-600 hover:bg-neutral-50" activeOptions={{ exact: true }} activeProps={{ className: 'bg-neutral-100 font-semibold text-neutral-950' }}><span className="inline-flex items-center gap-3"><Icon size={20} />{label}</span><span aria-hidden="true">›</span></Link>)}
      </nav>}
    </header>
  );
}
