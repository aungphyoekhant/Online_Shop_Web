import { useState } from 'react';
import { Gift, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useShoppingOverlays } from '@/components/layout/shopping-overlays';
import { useAddSetup } from '@/features/customer/customer.api';
import { usePerksAction } from '@/features/catalog/customer-perks';
import type { GiftBox, GiftBoxInput } from '@/features/catalog/customer-perks.store';
import type { Product } from '@/features/catalog/catalog.types';
import { productPrice } from '@/features/catalog/discovery';

export function GiftBoxPreview({ products, wrap, message, name }: { products: Product[]; wrap: GiftBoxInput['wrap']; message: string; name: string }) {
  return <div className="gift-box-preview" data-wrap={wrap}><span className="gift-preview-ribbon" aria-hidden="true" /><div><Gift size={20} /><span>YOUR GIFT BOX</span><h3>{name || 'A little something for you.'}</h3><div className="gift-preview-products">{products.slice(0, 6).map((product) => <img key={product.id} src={product.images[0]?.url} alt={product.name} />)}</div><p>{message || 'Your personal message will appear here.'}</p><small>{wrap} wrap preview</small></div></div>;
}
export function GiftBoxBuilder({ products, initial, close }: { products: Product[]; initial?: GiftBox; close: () => void }) {
  const [name, setName] = useState(initial?.name ?? 'For someone special');
  const [message, setMessage] = useState(initial?.message ?? 'A little something to brighten your day.');
  const [wrap, setWrap] = useState<GiftBoxInput['wrap']>(initial?.wrap ?? 'forest');
  const [ids, setIds] = useState(initial?.productIds ?? []);
  const [id, setId] = useState(initial?.id);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const save = usePerksAction();
  const add = useAddSetup();
  const { openCart } = useShoppingOverlays();
  const eligible = products.filter((product) => product.currency === 'USD' && product.variants[0]);
  const picked = eligible.filter((product) => ids.includes(product.id));
  const total = picked.reduce((sum, product) => sum + productPrice(product), 0);
  return <><p className="experience-muted">Choose up to six products, a wrap colour, and a personal message. Save your design and come back to it later.</p>
    <label className="experience-field">Gift box name<Input maxLength={60} value={name} onChange={(event) => setName(event.target.value)} /></label>
    <div className="perks-search"><Search size={14} /><Input aria-label="Search gifts for your box" placeholder="Find a product for your box" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
    <div className="gift-box-choices" role="group" aria-label="Choose up to six gifts">{eligible.filter((product) => product.name.toLowerCase().includes(search.toLowerCase())).map((product) => <label key={product.id}><input type="checkbox" checked={ids.includes(product.id)} disabled={!ids.includes(product.id) && picked.length >= 6} onChange={() => { setIds(ids.includes(product.id) ? ids.filter((id) => id !== product.id) : [...ids, product.id]); setStatus(''); }} /><img src={product.images[0]?.url} alt="" loading="lazy" /><span>{product.name}<small>${productPrice(product).toFixed(2)}</small></span></label>)}</div>
    <div className="experience-options" role="group" aria-label="Wrapping colour">{(['forest', 'cranberry', 'ivory'] as const).map((colour) => <button key={colour} aria-pressed={wrap === colour} onClick={() => setWrap(colour)}>{colour}</button>)}</div>
    <label className="experience-field">Gift message <textarea className="perks-textarea" rows={3} maxLength={240} value={message} onChange={(event) => setMessage(event.target.value)} /></label>
    <GiftBoxPreview products={picked} wrap={wrap} message={message} name={name} />
    <div className="experience-total"><span>{picked.length}/6 gifts · USD</span><strong>${total.toFixed(2)}</strong></div><p className="experience-muted">Wrap and message are saved as a design preview. Adding products to your bag doesn’t purchase wrapping or gift delivery.</p>
    <div className="experience-actions"><Button variant="outline" disabled={!picked.length || name.trim().length < 2 || save.isPending} onClick={() => save.mutate({ type: 'save-box', id, input: { name, message, wrap, productIds: picked.map((product) => product.id) } }, { onSuccess: (data) => { setId(data.boxes[0]?.id); setStatus('Your gift box design is saved. Find it in your personal corner.'); } })}>{save.isPending ? 'Saving…' : 'Save gift box'}</Button><Button disabled={!picked.length || add.isPending} onClick={() => add.mutate(picked.flatMap((product) => product.variants[0] ? [product.variants[0].id] : []), { onSuccess: () => { close(); openCart(); } })}>{add.isPending ? 'Adding…' : 'Add products to bag'}</Button></div>
    <p role="status" className="experience-muted">{status}</p>{(save.isError || add.isError) && <p role="alert" className="account-field-error">{save.error?.message ?? add.error?.message}</p>}
  </>;
}
