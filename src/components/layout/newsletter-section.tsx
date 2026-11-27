import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const emailSchema = z.string().trim().email('Enter a valid email address.').toLowerCase();

export function NewsletterSection() {
  const { register, handleSubmit, setError, clearErrors, formState: { errors } } = useForm<{ email: string }>();
  const [saved, setSaved] = useState(false);
  const submit = handleSubmit(({ email }) => {
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) { setError('email', { message: 'Enter a valid email address.' }); return; }
    try {
      localStorage.setItem('stuffsus.demo.newsletter', parsed.data);
      setSaved(true);
    } catch { setError('email', { message: 'Couldn’t save your email. Please try again.' }); }
  });

  return <section aria-labelledby="newsletter-title" className="relative mt-12 overflow-hidden rounded-3xl bg-[#191919] px-6 py-7 text-white sm:mt-16 sm:px-9 sm:py-9">
    <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-32 size-80 rounded-full border-[48px] border-white/[.025]" />
    <div className="relative grid items-center gap-7 lg:grid-cols-[1fr_1fr] lg:gap-12">
      <div>
        <p className="mb-4 flex items-center gap-2 text-[10px] font-medium uppercase tracking-[.2em] text-neutral-400"><span aria-hidden="true" className="size-1.5 rounded-full bg-[#c5ac83]" />The inside list</p>
        <h2 id="newsletter-title" className="text-3xl font-semibold leading-[1.1] tracking-[-.04em] sm:text-4xl">New stuff.<br /><span className="text-neutral-400">You’ll want in.</span></h2>
        <p className="mt-4 max-w-xs text-sm leading-6 text-neutral-400">Fresh finds and favourites. Be the first to see what’s next at Stuffsus.</p>
      </div>
      <form onSubmit={submit} noValidate className="min-w-0">
        <label htmlFor="newsletter-email" className="mb-3 block text-xs font-medium text-neutral-300">Join the list</label>
        <Input id="newsletter-email" type="email" autoComplete="email" placeholder="Your email address" aria-invalid={Boolean(errors.email)} aria-describedby="newsletter-feedback" {...register('email', { onChange: () => { setSaved(false); clearErrors('email'); } })} className="h-12 min-w-0 rounded-full border-white/20 bg-white/5 px-5 text-sm text-white placeholder:text-neutral-500 focus:border-white/60 focus-visible:ring-2 focus-visible:ring-white/40" />
        <Button type="submit" className="mt-3 h-12 w-full justify-between rounded-full bg-white px-5 text-sm text-neutral-950 hover:bg-neutral-200">{saved ? <>Email saved<Check size={17} /></> : <>Keep me in the loop<ArrowRight size={17} /></>}</Button>
        <div id="newsletter-feedback" aria-live="polite" className="mt-3 min-h-5 px-1 text-[11px] leading-5">{errors.email ? <p className="text-red-300">{errors.email.message}</p> : saved ? <p className="text-neutral-300">Email saved for this preview. No emails will be sent.</p> : <p className="text-neutral-500">New arrivals. Good finds. All in one place.</p>}</div>
      </form>
    </div>
  </section>;
}
