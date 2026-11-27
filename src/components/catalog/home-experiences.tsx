import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Bell, Check, ChevronDown, Dices, Heart, Layers3, Plus, Sparkles, WandSparkles, X } from 'lucide-react';
import type { Product } from '@/features/catalog/catalog.types';
import { productPrice } from '@/features/catalog/discovery';
import { complementaryProducts, experienceCollections, getCollectionReminders, nextSurprise, recommendProducts, toggleCollectionReminder } from '@/features/catalog/experiences';
import { useAddSetup } from '@/features/customer/customer.api';
import { useShoppingOverlays } from '@/components/layout/shopping-overlays';
import { Button } from '@/components/ui/button';

const experiences = [
  { id: 'quiz', title: 'Find my perfect pick', description: 'Three quick questions. Finds that fit you.', icon: WandSparkles },
  { id: 'setup', title: 'Build your setup', description: 'Pick your pieces. Make a kit of your own.', icon: Layers3 },
  { id: 'surprise', title: 'Surprise me', description: 'A little discovery, within your budget.', icon: Dices },
  { id: 'pair', title: 'Complete the look', description: 'Everyday extras to go with your favourite.', icon: Plus },
  { id: 'game', title: 'This or that?', description: 'Pick a favourite. Discover your style.', icon: Heart },
  { id: 'drops', title: 'Collection previews', description: 'Explore ideas for what could come next.', icon: Bell },
] as const;
type Experience = typeof experiences[number]['id'];
const price = (product: Product) => new Intl.NumberFormat('en', { style: 'currency', currency: product.currency, maximumFractionDigits: 2 }).format(productPrice(product));
const budgets = [{ value: 25, label: '$25' }, { value: 50, label: '$50' }, { value: 100, label: '$100' }, { value: Infinity, label: 'Any budget' }];

function MiniProduct({ product, close }: { product: Product; close: () => void }) {
  return <Link className="experience-product" to="/products/$slug" params={{ slug: product.slug }} onClick={close}><div>{product.images[0]?.url && <img src={product.images[0].url} alt="" loading="lazy" />}</div><span><strong>{product.name}</strong><small>{product.category?.name}</small><b>{price(product)}</b></span><ArrowRight size={14} /></Link>;
}
function BudgetChoices({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return <div className="experience-options" role="group" aria-label="Budget in USD">{budgets.map((budget) => <button key={budget.label} type="button" aria-pressed={value === budget.value} onClick={() => onChange(budget.value)}>{budget.label}</button>)}</div>;
}
function Results({ products, close }: { products: Product[]; close: () => void }) {
  return products.length ? <div className="experience-results">{products.slice(0, 4).map((product) => <MiniProduct key={product.id} product={product} close={close} />)}</div> : <p className="experience-empty">No matches at this budget. Try a higher budget or another collection.</p>;
}

function PerfectPick({ products, close }: { products: Product[]; close: () => void }) {
  const [step, setStep] = useState(0);
  const [collection, setCollection] = useState(experienceCollections[0]);
  const [budget, setBudget] = useState(50);
  const [priority, setPriority] = useState<'value' | 'discover'>('value');
  const matches = recommendProducts(products, collection.categories, budget, priority);
  return <><p className="experience-muted">{step < 3 ? `Question ${step + 1} of 3` : 'Your picks'} · Personalised from your answers</p>{step === 0 ? <><h3>What are you shopping for?</h3><div className="experience-options experience-options-stack">{experienceCollections.map((item) => <button key={item.id} aria-pressed={collection.id === item.id} onClick={() => setCollection(item)}>{item.title}</button>)}</div></> : step === 1 ? <><h3>What feels comfortable?</h3><p className="experience-muted">Maximum price per product, in USD.</p><BudgetChoices value={budget} onChange={setBudget} /></> : step === 2 ? <><h3>What matters most?</h3><div className="experience-options"><button aria-pressed={priority === 'value'} onClick={() => setPriority('value')}>Lower prices first</button><button aria-pressed={priority === 'discover'} onClick={() => setPriority('discover')}>Explore featured finds</button></div></> : <><h3>A few good finds for you.</h3><p className="experience-muted">{matches.length} matches for {collection.title.toLowerCase()}</p><Results products={matches} close={close} /></>}
    <div className="experience-actions">{step > 0 && <Button variant="outline" onClick={() => setStep(step - 1)}>Back</Button>}{step < 3 ? <Button onClick={() => setStep(step + 1)}>{step === 2 ? 'Show my picks' : 'Next'}<ArrowRight size={14} /></Button> : <Button variant="outline" onClick={() => setStep(0)}>Start again</Button>}</div></>;
}

function SetupBuilder({ products, close }: { products: Product[]; close: () => void }) {
  const [collection, setCollection] = useState(experienceCollections[0]);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const add = useAddSetup();
  const { openCart } = useShoppingOverlays();
  const choices = products.filter((product) => product.currency === 'USD' && product.variants.length);
  const picked = choices.filter((product) => Object.values(selected).includes(product.id));
  const total = picked.reduce((sum, product) => sum + productPrice(product), 0);
  return <><p className="experience-muted">Choose up to one item per category. Skip anything you don’t need.</p><div className="experience-options">{experienceCollections.map((item) => <button key={item.id} disabled={add.isPending} aria-pressed={collection.id === item.id} onClick={() => { setCollection(item); setSelected({}); }}>{item.id === 'desk' ? 'Desk setup' : item.id === 'travel' ? 'Travel kit' : item.id === 'audio' ? 'Audio kit' : 'Everyday kit'}</button>)}</div>
    <div className="experience-setup-fields">{collection.categories.map((category) => <label key={category}>{category}<span className="experience-select"><select value={selected[category] ?? ''} disabled={add.isPending} onChange={(event) => setSelected({ ...selected, [category]: event.target.value })}><option value="">Skip this category</option>{choices.filter((product) => product.category?.name === category).map((product) => <option key={product.id} value={product.id}>{product.name} · {price(product)}</option>)}</select><ChevronDown size={15} aria-hidden="true" /></span></label>)}</div>
    <div className="experience-total"><span>{picked.length} selected · USD</span><strong>{new Intl.NumberFormat('en', { style: 'currency', currency: 'USD' }).format(total)}</strong></div><p className="experience-muted">Items keep their individual prices. Any promotion is applied at checkout.</p><Button disabled={!picked.length || add.isPending} onClick={() => add.mutate(picked.flatMap((product) => product.variants[0] ? [product.variants[0].id] : []), { onSuccess: () => { close(); openCart(); } })}>{add.isPending ? 'Adding your setup…' : 'Add setup to bag'}</Button>{add.isError && <p role="alert" className="account-field-error">{add.error.message}</p>}
  </>;
}

function SurprisePick({ products, close }: { products: Product[]; close: () => void }) {
  const [budget, setBudget] = useState(50);
  const [seen, setSeen] = useState<string[]>([]);
  const [pick, setPick] = useState<Product>();
  const [started, setStarted] = useState(false);
  const reveal = () => { const next = nextSurprise(products, budget, seen); setPick(next); setStarted(true); if (next) setSeen([...seen, next.id]); };
  return <><p className="experience-muted">A random find from our collection. Choose your maximum price in USD.</p><BudgetChoices value={budget} onChange={(value) => { setBudget(value); setSeen([]); setPick(undefined); setStarted(false); }} />{pick ? <div className="experience-reveal" key={pick.id}><span className="experience-reveal-icon"><Sparkles size={23} /></span><h3>A little surprise for you.</h3><MiniProduct product={pick} close={close} /></div> : <div className="experience-empty"><Dices size={32} /><p>{started ? 'No finds at this budget. Try another budget.' : 'Your next good find is one tap away.'}</p></div>}<Button onClick={reveal}>{pick ? 'Surprise me again' : 'Reveal my find'}<Sparkles size={14} /></Button></>;
}

function CompleteLook({ products, close }: { products: Product[]; close: () => void }) {
  const [baseId, setBaseId] = useState(products[0]?.id ?? '');
  const base = products.find((product) => product.id === baseId);
  return <><p className="experience-muted">Choose a favourite and explore complementary categories. These are styling ideas, not a guarantee of technical compatibility.</p><label className="experience-field">Start with a product<span className="experience-select"><select value={baseId} onChange={(event) => setBaseId(event.target.value)}>{products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}</select><ChevronDown size={15} aria-hidden="true" /></span></label>{base && <><MiniProduct product={base} close={close} /><h3>A few things to go with it.</h3><Results products={complementaryProducts(products, base)} close={close} /></>}</>;
}

function PreferenceGame({ products, close }: { products: Product[]; close: () => void }) {
  const [votes, setVotes] = useState<string[]>([]);
  const candidates = [...new Set(products.map((product) => product.category?.name).filter((name): name is string => Boolean(name)))].flatMap((category) => [...products].filter((product) => product.category?.name === category && product.currency === 'USD').sort((a, b) => productPrice(a) - productPrice(b)).slice(0, 1));
  const rounds = Math.min(3, Math.floor(candidates.length / 2));
  const done = votes.length >= rounds;
  const pair = candidates.slice(votes.length * 2, votes.length * 2 + 2);
  return <><p className="experience-muted">{done ? 'Your style edit' : `Round ${votes.length + 1} of ${rounds}`} · No wrong answers.</p>{done ? <><h3>Your choices, your kind of finds.</h3><p className="experience-muted">Suggestions from the categories you picked.</p><Results products={recommendProducts(products, votes, Infinity, 'value')} close={close} /><Button variant="outline" onClick={() => setVotes([])}>Play again</Button></> : <><h3>Which one feels more you?</h3><div className="experience-versus">{pair.map((product) => <button key={product.id} onClick={() => setVotes([...votes, product.category?.name ?? ''])}>{product.images[0]?.url && <img src={product.images[0].url} alt="" />}<strong>{product.name}</strong><span>{price(product)}</span><small>Pick this one<Heart size={12} /></small></button>)}</div>{votes.length > 0 && <Button variant="outline" onClick={() => setVotes(votes.slice(0, -1))}>Previous choice</Button>}</>}</>;
}

const previews = [{ id: 'desk', title: 'The desk reset', category: 'Accessories' }, { id: 'travel', title: 'A weekend away', category: 'Outdoor' }, { id: 'audio', title: 'Soundtrack essentials', category: 'Audio' }] as const;
function CollectionPreviews({ products, close }: { products: Product[]; close: () => void }) {
  const [reminders, setReminders] = useState(getCollectionReminders);
  const [message, setMessage] = useState('');
  return <><p className="experience-muted">Concept previews using current products. Release dates aren’t announced. Reminders are saved on this browser only; no email or push notification is sent.</p><div className="experience-previews">{previews.map((preview) => {
    const product = [...products].filter((product) => product.category?.name === preview.category).sort((a, b) => productPrice(a) - productPrice(b))[0];
    const saved = reminders.includes(preview.id);
    return <article key={preview.id}><div className="experience-preview-top">{product?.images[0]?.url && <img src={product.images[0].url} alt="" />}<div><span>CONCEPT PREVIEW</span><h3>{preview.title}</h3><p>Launch date to be announced</p></div></div><div className="experience-preview-actions"><button aria-pressed={saved} onClick={() => { try { setReminders(toggleCollectionReminder(preview.id)); setMessage(saved ? 'Reminder removed.' : 'Reminder saved on this browser.'); } catch { setMessage('Couldn’t save this reminder. Browser storage may be unavailable.'); } }}>{saved ? <Check size={14} /> : <Bell size={14} />}{saved ? 'Reminder saved' : 'Save reminder'}</button>{product && <Link to="/products/$slug" params={{ slug: product.slug }} onClick={close}>Explore inspiration<ArrowRight size={13} /></Link>}</div></article>;
  })}</div><p role="status" className="experience-muted">{message}</p></>;
}

export function HomeExperiences({ products }: { products: Product[] }) {
  const [active, setActive] = useState<Experience | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => { dialog.current?.close(); setActive(null); };
  useEffect(() => {
    if (!active) return;
    const element = dialog.current;
    const overflow = document.body.style.overflow;
    element?.showModal(); document.body.style.overflow = 'hidden';
    return () => { element?.close(); document.body.style.overflow = overflow; };
  }, [active]);
  const selected = experiences.find((item) => item.id === active);
  return <section className="home-experiences" aria-labelledby="home-experiences-heading"><div className="discovery-heading"><div><span className="account-eyebrow">A LITTLE CURIOSITY GOES A LONG WAY</span><h2 id="home-experiences-heading">Make your next find a little more you.</h2></div><span>Explore. Play. Discover.</span></div><div className="experience-entry-grid">{experiences.map(({ id, title, description, icon: Icon }) => <button key={id} onClick={() => setActive(id)} aria-haspopup="dialog"><span className="experience-entry-icon"><Icon size={18} strokeWidth={1.5} /></span><span><strong>{title}</strong><small>{description}</small></span><ArrowRight size={14} /></button>)}</div>
    <dialog ref={dialog} className="experience-dialog" aria-labelledby="experience-dialog-title" onCancel={(event) => { event.preventDefault(); close(); }} onClose={() => setActive(null)} onClick={(event) => { if (event.target === event.currentTarget) close(); }}>{active && <div className="experience-dialog-inner"><header><div><span className="account-eyebrow">THE DISCOVERY ROOM</span><h2 id="experience-dialog-title">{selected?.title}</h2></div><button autoFocus aria-label="Close discovery" onClick={close}><X size={19} /></button></header><div className="experience-dialog-body">{active === 'quiz' ? <PerfectPick products={products} close={close} /> : active === 'setup' ? <SetupBuilder products={products} close={close} /> : active === 'surprise' ? <SurprisePick products={products} close={close} /> : active === 'pair' ? <CompleteLook products={products} close={close} /> : active === 'game' ? <PreferenceGame products={products} close={close} /> : <CollectionPreviews products={products} close={close} />}</div></div>}</dialog>
  </section>;
}
