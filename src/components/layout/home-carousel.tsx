import { useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { seedProducts } from '@/data/seed-data';

const slides = [
  { label: 'Everyday, thoughtfully chosen', title: 'Good things.\nGreat everyday.', description: 'Discover the little things that make your space feel more like you.', product: seedProducts[10], background: 'bg-[#efede8]', accent: 'text-[#8b775a]' },
  { label: 'Turn up your everyday', title: 'Find your\nkind of sound.', description: 'Headphones, speakers, and a little more room for your favourite music.', product: seedProducts[1], background: 'bg-[#e8edf0]', accent: 'text-[#617685]' },
  { label: 'Made for wherever you go', title: 'Less ordinary.\nMore you.', description: 'Useful accessories and thoughtful details for life on the move.', product: seedProducts[11], background: 'bg-[#eeebe6]', accent: 'text-[#927050]' },
];

export function HomeCarousel() {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const goTo = (index: number) => {
    const element = track.current;
    if (!element) return;
    const next = (index + slides.length) % slides.length;
    element.scrollTo({ left: next * element.clientWidth, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };

  return <section aria-label="Featured collections" aria-roledescription="carousel" className="mx-auto max-w-[1200px] px-4 pt-20 sm:px-6 sm:pt-24">
    <h1 className="sr-only">Stuffsus — everyday essentials</h1>
    <div className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-white">
      <div ref={track} tabIndex={0} aria-label="Use arrow keys to browse featured collections" onKeyDown={(event) => { if (event.target !== event.currentTarget) return; if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); goTo(active + (event.key === 'ArrowRight' ? 1 : -1)); } }} onScroll={(event) => { const element = event.currentTarget; setActive(Math.round(element.scrollLeft / element.clientWidth)); }} className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain outline-offset-[-3px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {slides.map((slide, index) => <div key={slide.label} role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${slides.length}`} inert={index !== active} className="grid w-full shrink-0 snap-center snap-always grid-cols-[1.2fr_1fr] items-center bg-[#f6f6f5] sm:min-h-[280px] sm:grid-cols-[1.1fr_1fr]">
          <Link to="/products/$slug" params={{ slug: slide.product.slug }} aria-label={`View ${slide.product.name}`} className="order-2 m-3 ml-0 block h-[170px] min-w-0 overflow-hidden rounded-xl bg-[#ededeb] sm:m-5 sm:ml-0 sm:h-[240px]">
            <img src={slide.product.images[0]?.url} alt={slide.product.name} loading={index === 0 ? 'eager' : 'lazy'} className="size-full object-contain p-3 mix-blend-multiply sm:p-6" />
          </Link>
          <div className="order-1 min-w-0 px-4 py-6 sm:px-8 sm:py-7 lg:px-10">
            <p className="mb-2 text-[9px] font-medium uppercase tracking-[.1em] text-[#947449] sm:text-[10px]">Featured collection</p>
            <h2 className="whitespace-pre-line text-[23px] font-semibold leading-[1.15] tracking-[-.04em] text-neutral-950 sm:text-3xl lg:text-4xl">{slide.title}</h2>
            <p className="mt-3 hidden max-w-sm text-sm leading-6 text-neutral-500 sm:block">{slide.description}</p>
            <Link to="/shop" className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-neutral-950 px-4 py-2 text-[11px] font-medium text-white transition-colors hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 sm:mt-5 sm:px-5 sm:text-xs">Shop now<ArrowRight size={14} /></Link>
          </div>
        </div>)}
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-neutral-100 bg-white px-3 py-1 sm:px-5">
        <p aria-live="polite" aria-atomic="true" className="sr-only">Slide {active + 1} of {slides.length}</p>
        <div aria-label="Choose a slide" className="flex items-center gap-1">{slides.map((slide, index) => <button key={slide.label} type="button" aria-label={`Go to slide ${index + 1}: ${slide.label}`} aria-current={index === active ? 'true' : undefined} onClick={() => goTo(index)} className="grid size-9 place-items-center rounded-full focus-visible:outline-2"><span className={`h-1.5 rounded-full transition-[width,background-color] motion-reduce:transition-none ${index === active ? 'w-6 bg-neutral-900' : 'w-1.5 bg-neutral-300'}`} /></button>)}</div>
        <div className="flex items-center gap-1"><span aria-hidden="true" className="mr-2 text-[10px] tabular-nums text-neutral-400">0{active + 1} / 0{slides.length}</span><button type="button" aria-label="Previous slide" onClick={() => goTo(active - 1)} className="grid size-11 place-items-center rounded-full text-neutral-500 hover:bg-neutral-100 focus-visible:outline-2"><ArrowLeft size={16} /></button><button type="button" aria-label="Next slide" onClick={() => goTo(active + 1)} className="grid size-11 place-items-center rounded-full text-neutral-800 hover:bg-neutral-100 focus-visible:outline-2"><ArrowRight size={16} /></button></div>
      </div>
    </div>
  </section>;
}
