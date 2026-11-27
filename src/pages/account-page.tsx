import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Bell, Check, ChevronRight, Heart, LogOut, MapPin, Package, Pencil, Plus, RotateCcw, Trash2, UserRound, X } from 'lucide-react';
import { z } from 'zod';
import { ProtectedPage } from '@/components/auth/protected-page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAddresses, useCreateAddress, useCurrentUser, useNotifications, useOrders, useRemoveAddress, useUpdateAddress, useUpdateProfile } from '@/features/customer/customer.api';
import { addressInputSchema, profileInputSchema, type Address } from '@/features/customer/customer.types';
import { useAuth } from '@/features/auth/auth-provider';
import { useWishlist } from '@/features/catalog/saved-products';

type ProfileValues = z.infer<typeof profileInputSchema>;
type AddressValues = z.infer<typeof addressInputSchema>;
type Editor = { kind: 'closed' } | { kind: 'new' } | { kind: 'edit'; address: Address };

function ProfileForm({ initial, onClose, onSaved }: { initial: ProfileValues; onClose: () => void; onSaved: () => void }) {
  const form = useForm<ProfileValues>({ defaultValues: initial });
  const update = useUpdateProfile();
  const submit = form.handleSubmit((values) => {
    const parsed = profileInputSchema.safeParse(values);
    if (!parsed.success) {
      for (const field of ['displayName', 'email'] as const) {
        const message = parsed.error.flatten().fieldErrors[field]?.[0];
        if (message) form.setError(field, { message });
      }
      return;
    }
    update.mutate(parsed.data, { onSuccess: onSaved });
  });
  return <form onSubmit={submit} className="account-form" noValidate>
    <label>Display name<Input autoFocus autoComplete="name" {...form.register('displayName')} aria-invalid={Boolean(form.formState.errors.displayName)} aria-describedby="profile-name-error" /><span id="profile-name-error" className="account-field-error">{form.formState.errors.displayName?.message}</span></label>
    <label>Email address<Input type="email" autoComplete="email" {...form.register('email')} aria-invalid={Boolean(form.formState.errors.email)} aria-describedby="profile-email-error" /><span id="profile-email-error" className="account-field-error">{form.formState.errors.email?.message}</span></label>
    <p className="account-form-note">These details are saved on this browser for your shopping experience.</p>
    {update.isError && <p role="alert" className="account-field-error">Couldn’t save your profile. Please try again.</p>}
    <div className="account-form-actions"><Button disabled={update.isPending}>{update.isPending ? 'Saving…' : 'Save changes'}</Button><Button type="button" variant="outline" onClick={onClose} disabled={update.isPending}>Cancel</Button></div>
  </form>;
}

function AddressForm({ address, onClose, onSaved }: { address?: Address; onClose: () => void; onSaved: () => void }) {
  const form = useForm<AddressValues>({ defaultValues: { label: address?.label ?? 'Home', recipientName: address?.recipientName ?? '', phone: address?.phone ?? '', addressLine1: address?.addressLine1 ?? '', township: address?.township ?? '', city: address?.city ?? '', isDefault: address?.isDefault ?? false } });
  const create = useCreateAddress();
  const update = useUpdateAddress();
  const busy = create.isPending || update.isPending;
  const fields = [
    { name: 'label', label: 'Address label', placeholder: 'Home or work', autoComplete: 'off' },
    { name: 'recipientName', label: 'Recipient name', placeholder: 'Full name', autoComplete: 'shipping name' },
    { name: 'phone', label: 'Phone number', placeholder: '+95…', autoComplete: 'shipping tel' },
    { name: 'addressLine1', label: 'Street address', placeholder: 'House, street, and apartment', autoComplete: 'shipping address-line1' },
    { name: 'township', label: 'Township (optional)', placeholder: 'Township', autoComplete: 'shipping address-level3' },
    { name: 'city', label: 'City', placeholder: 'City', autoComplete: 'shipping address-level2' },
  ] as const;
  const submit = form.handleSubmit((values) => {
    const parsed = addressInputSchema.safeParse(values);
    if (!parsed.success) {
      for (const field of fields) {
        const message = parsed.error.flatten().fieldErrors[field.name]?.[0];
        if (message) form.setError(field.name, { message });
      }
      return;
    }
    if (address) update.mutate({ id: address.id, input: parsed.data }, { onSuccess: onSaved });
    else create.mutate(parsed.data, { onSuccess: onSaved });
  });
  return <form onSubmit={submit} className="account-form account-address-form" noValidate>
    <div className="account-form-heading"><h3>{address ? 'Edit address' : 'New delivery address'}</h3><button type="button" onClick={onClose} disabled={busy} aria-label="Close address form"><X size={18} /></button></div>
    {fields.map((field, index) => <label key={field.name} className={field.name === 'addressLine1' ? 'account-field-wide' : ''}>{field.label}<Input autoFocus={index === 0} type={field.name === 'phone' ? 'tel' : 'text'} autoComplete={field.autoComplete} placeholder={field.placeholder} {...form.register(field.name)} aria-invalid={Boolean(form.formState.errors[field.name])} aria-describedby={`address-${field.name}-error`} /><span id={`address-${field.name}-error`} className="account-field-error">{form.formState.errors[field.name]?.message}</span></label>)}
    <label className="account-default-check"><input type="checkbox" {...form.register('isDefault')} disabled={address?.isDefault} />Use as my default delivery address</label>
    {(create.isError || update.isError) && <p role="alert" className="account-field-error">Couldn’t save this address. Please try again.</p>}
    <div className="account-form-actions"><Button disabled={busy}>{busy ? 'Saving…' : 'Save address'}</Button><Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancel</Button></div>
  </form>;
}

function AccountContent() {
  const { logout } = useAuth();
  const user = useCurrentUser();
  const addresses = useAddresses();
  const orders = useOrders();
  const wishlist = useWishlist();
  const notifications = useNotifications();
  const updateAddress = useUpdateAddress();
  const remove = useRemoveAddress();
  const [editingProfile, setEditingProfile] = useState(false);
  const [editor, setEditor] = useState<Editor>({ kind: 'closed' });
  const [removing, setRemoving] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const name = user.data?.displayName || 'Customer';
  const unread = notifications.data?.filter((item) => !item.readAt).length;
  const activeOrders = orders.data?.filter((order) => !['COMPLETED', 'CANCELLED', 'EXPIRED'].includes(order.status)).length;
  const addressBusy = updateAddress.isPending || remove.isPending;
  const shortcuts = [
    { to: '/orders', label: 'My orders', detail: orders.isError ? 'View order history' : `${activeOrders ?? 0} active · track & buy again`, icon: Package, count: orders.data?.length },
    { to: '/wishlist', label: 'Wishlist', detail: 'Your saved favourites', icon: Heart, count: wishlist.data?.length },
    { to: '/notifications', label: 'Notifications', detail: 'Order updates in one place', icon: Bell, count: unread },
    { to: '/returns', label: 'Returns', detail: 'Manage return requests', icon: RotateCcw, count: undefined },
  ] as const;
  return <>
    <div className="account-heading"><div><nav aria-label="Breadcrumb"><Link to="/">Home</Link><ChevronRight size={12} /><span>Account</span></nav><h1>Your account</h1><p>Your details, deliveries, and everyday favourites.</p></div><Link to="/shop" search={{}} className="account-shop-link">Continue shopping<ArrowRight size={15} /></Link></div>
    <div role="status" aria-live="polite" className={message ? 'account-status' : ''}>{message && <><Check size={16} /><span>{message}</span><button onClick={() => setMessage('')} aria-label="Dismiss message"><X size={15} /></button></>}</div>
    <div className="account-layout">
      <aside className="account-sidebar">
        <section className="account-panel account-profile">
          <div className="account-avatar" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</div><div className="account-profile-copy"><p className="account-eyebrow">GOOD TO SEE YOU</p><h2>{name}</h2><p className="account-email">{user.data?.email ?? 'Your personal shopping space'}</p></div>
          <span className="account-member"><UserRound size={13} />Customer account</span>
          {user.isError ? <p role="alert">Couldn’t load your profile. <button onClick={() => void user.refetch()}>Try again</button></p> : <Button variant="outline" disabled={user.isLoading} className="w-full gap-2" onClick={() => setEditingProfile(!editingProfile)}><Pencil size={13} />{editingProfile ? 'Close editor' : 'Edit profile'}</Button>}
          {editingProfile && <ProfileForm initial={{ displayName: name, email: user.data?.email ?? '' }} onClose={() => setEditingProfile(false)} onSaved={() => { setEditingProfile(false); setMessage('Profile updated.'); }} />}
        </section>
        <div className="account-session"><p>Shopping on a shared device?</p><button onClick={logout}><LogOut size={15} />Sign out</button></div>
      </aside>
      <div className="account-main">
        <nav aria-label="Account shortcuts" className="account-shortcuts">{shortcuts.map(({ to, label, detail, icon: Icon, count }) => <Link to={to} key={to} className="account-shortcut"><span className="account-shortcut-top"><Icon size={19} strokeWidth={1.6} /><span>{count ?? '—'}</span></span><strong>{label}</strong><span className="account-shortcut-description">{detail}</span><ArrowRight size={14} className="account-shortcut-arrow" /></Link>)}</nav>
        <section className="account-panel account-addresses" aria-labelledby="saved-addresses">
          <div className="account-section-heading"><div><span className="account-eyebrow">DELIVERY DETAILS</span><h2 id="saved-addresses">Address book <span>{addresses.data?.length ?? 0}</span></h2><p>Keep your next checkout a little quicker.</p></div><Button variant="outline" className="gap-1.5" onClick={() => { setEditor({ kind: 'new' }); setRemoving(null); setMessage(''); }} disabled={editor.kind !== 'closed'}><Plus size={15} />Add address</Button></div>
          {addresses.isLoading ? <p className="account-empty">Loading your addresses…</p> : addresses.isError ? <div role="alert" className="account-empty">Couldn’t load addresses. <button onClick={() => void addresses.refetch()}>Try again</button></div> : !addresses.data?.length ? <div className="account-empty"><MapPin size={24} /><h3>A place for your next delivery</h3><p>Add a home or work address to get started.</p></div> : <div className="account-address-list">{addresses.data.map((address) => <article key={address.id} className={`account-address ${address.isDefault ? 'account-address-default' : ''}`}>
            <div className="account-address-title"><span><MapPin size={16} /><h3>{address.label || 'Delivery address'}</h3></span>{address.isDefault && <span className="account-default-badge"><Check size={11} />Default</span>}</div>
            <p className="account-recipient">{address.recipientName}</p><p>{[address.addressLine1, address.township, address.city].filter(Boolean).join(', ')}</p><p>{address.phone}</p>
            <div className="account-address-actions"><button disabled={addressBusy} onClick={() => { setEditor({ kind: 'edit', address }); setRemoving(null); }}><Pencil size={13} />Edit</button>{!address.isDefault && <button disabled={addressBusy} onClick={() => updateAddress.mutate({ id: address.id, input: { ...address, label: address.label ?? '', township: address.township ?? '', isDefault: true } }, { onSuccess: () => setMessage('Default delivery address updated.') })}>Make default</button>}<button disabled={addressBusy} className="account-remove" onClick={() => setRemoving(removing === address.id ? null : address.id)}><Trash2 size={13} />Remove</button></div>
            {removing === address.id && <div className="account-remove-confirm"><p>Remove this saved address? Existing orders will keep their delivery details.</p><div><Button disabled={addressBusy} onClick={() => remove.mutate(address.id, { onSuccess: () => { setRemoving(null); if (editor.kind === 'edit' && editor.address.id === address.id) setEditor({ kind: 'closed' }); setMessage('Address removed.'); } })}>Remove address</Button><Button variant="outline" disabled={addressBusy} onClick={() => setRemoving(null)}>Keep it</Button></div></div>}
          </article>)}</div>}
          {(remove.isError || updateAddress.isError) && <p role="alert" className="account-field-error">Couldn’t update your address book. Please try again.</p>}
          {editor.kind !== 'closed' && <AddressForm key={editor.kind === 'edit' ? editor.address.id : 'new'} address={editor.kind === 'edit' ? editor.address : undefined} onClose={() => setEditor({ kind: 'closed' })} onSaved={() => { setEditor({ kind: 'closed' }); setMessage('Delivery address saved.'); }} />}
        </section>
        <div className="account-help"><RotateCcw size={20} /><div><h3>Need help with an order?</h3><p>Check delivery progress or request a return from your order history.</p></div><Link to="/orders">View orders<ArrowRight size={14} /></Link></div>
      </div>
    </div>
  </>;
}

export function AccountPage() {
  return <ProtectedPage><main className="account-page"><div className="account-container"><AccountContent /></div></main></ProtectedPage>;
}
