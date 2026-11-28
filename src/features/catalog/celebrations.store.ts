import { z } from 'zod';
import type { Product } from './catalog.types';
import type { Order } from '@/features/customer/customer.types';
import { productPrice } from './discovery';

export const festivalEvents = [
  { id: 'thadingyut', title: 'Thadingyut', subtitle: 'A season of light & gratitude.', description: 'Lanterns, warm wishes, and thoughtful finds.', art: 'lanterns', collection: 'everyday' },
  { id: 'tazaungdaing', title: 'Tazaungdaing', subtitle: 'Let a little wonder rise.', description: 'Floating lights and little festival treats.', art: 'balloons', collection: 'travel' },
  { id: 'christmas', title: 'Christmas', subtitle: 'Thoughtfully wrapped, joyfully given.', description: 'Find something lovely for your Christmas list.', art: 'christmas', collection: 'everyday' },
  { id: 'new-year', title: 'New Year', subtitle: 'A fresh start. A few good finds.', description: 'Small upgrades for a new chapter.', art: 'stars', collection: 'desk' },
  { id: 'thingyan', title: 'Thingyan', subtitle: 'Fresh days, happy little moments.', description: 'Everyday companions for your time outside.', art: 'water', collection: 'travel' },
] satisfies Array<{ id: string; title: string; subtitle: string; description: string; art: string; collection: 'everyday' | 'travel' | 'desk' }>;
const birthdaySchema = z.object({ month: z.number().int().min(1).max(12), day: z.number().int().min(1).max(31) }).refine(({ month, day }) => new Date(2000, month - 1, day).getMonth() === month - 1, 'Choose a valid birthday.');
const stateSchema = z.object({ birthday: birthdaySchema.optional(), coupons: z.array(z.object({ campaign: z.string(), year: z.number(), code: z.string(), value: z.number().positive(), minimum: z.number().positive(), expiresAt: z.string() })).default([]), selectedGiftId: z.string().optional() });
const key = 'stuffsus.demo.celebrations';
export function getCelebrations(): z.infer<typeof stateSchema> {
  try { const parsed = stateSchema.safeParse(JSON.parse(localStorage.getItem(key) ?? '{}')); return parsed.success ? parsed.data : stateSchema.parse({}); } catch { return stateSchema.parse({}); }
}
const save = (state: z.infer<typeof stateSchema>) => { localStorage.setItem(key, JSON.stringify(state)); return state; };
export function celebrationDate(now = new Date()) { const parts = new Intl.DateTimeFormat('en', { timeZone: 'Asia/Yangon', year: 'numeric', month: 'numeric' }).formatToParts(now); return { year: Number(parts.find((part) => part.type === 'year')?.value), month: Number(parts.find((part) => part.type === 'month')?.value) }; }
export function saveBirthday(input: { month: number; day: number }) { const parsed = birthdaySchema.safeParse(input); if (!parsed.success) throw new Error('Choose a valid birthday.'); return save({ ...getCelebrations(), birthday: parsed.data }); }
export function claimCelebration(campaign: string, orders: Order[], now = new Date()) {
  const state = getCelebrations(); const today = celebrationDate(now);
  const event = festivalEvents.find((event) => campaign === `event:${event.id}`);
  if (campaign !== 'birthday' && campaign !== 'member' && !event) throw new Error('This celebration is unavailable.');
  if (state.coupons.some((coupon) => coupon.campaign === campaign && coupon.year === today.year)) throw new Error('You already claimed this celebration for this year.');
  if (campaign === 'birthday' && state.birthday?.month !== today.month) throw new Error('Your birthday surprise unlocks during your birthday month.');
  if (campaign === 'member' && orders.filter((order) => order.status === 'COMPLETED').length < 2) throw new Error('Complete two orders to unlock your member thank-you.');
  const birthday = campaign === 'birthday';
  state.coupons.unshift({ campaign, year: today.year, code: `${birthday ? 'BIRTHDAY' : campaign === 'member' ? 'THANKYOU' : 'FESTIVAL'}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, value: birthday ? 10 : 5, minimum: birthday ? 50 : 25, expiresAt: new Date(now.getTime() + (birthday ? 30 : event ? 7 : 14) * 86400000).toISOString() });
  return save(state);
}
export function quoteCelebrationCoupon(code: string, lines: { amount: number }[], currency: string, orders: Order[], now = new Date()) {
  const coupon = getCelebrations().coupons.find((coupon) => coupon.code === code.trim().toUpperCase());
  if (!coupon) return null;
  if (Date.parse(coupon.expiresAt) <= now.getTime()) return { ok: false as const, message: 'This celebration code has expired.' };
  if (orders.some((order) => order.promotionCode === coupon.code)) return { ok: false as const, message: 'This celebration code has already been used.' };
  if (currency !== 'USD' || !lines.length || lines.some((line) => !Number.isFinite(line.amount) || line.amount < 0) || lines.reduce((sum, line) => sum + Math.round(line.amount * 100), 0) < coupon.minimum * 100) return { ok: false as const, message: `Use this code on a USD order of $${coupon.minimum} or more.` };
  return { ok: true as const, code: coupon.code, discount: coupon.value };
}
export const purchaseGiftMinimum = 100;
export const purchaseGiftOptions = (products: Product[]) => products.filter((product) => product.currency === 'USD' && product.variants[0] && ['Drinkware', 'Accessories'].includes(product.category?.name ?? '') && productPrice(product) <= 25);
export function selectPurchaseGift(productId: string | undefined, products: Product[], subtotal: number) {
  if (productId && (subtotal < purchaseGiftMinimum || !purchaseGiftOptions(products).some((product) => product.id === productId))) throw new Error('Add $100 of eligible products before choosing a gift.');
  return save({ ...getCelebrations(), selectedGiftId: productId });
}
export function eligiblePurchaseGift(products: Product[], total: number, currency: string) { const id = getCelebrations().selectedGiftId; return currency === 'USD' && total >= purchaseGiftMinimum ? purchaseGiftOptions(products).find((product) => product.id === id) : undefined; }
export function clearPurchaseGift() { const state = getCelebrations(); delete state.selectedGiftId; return save(state); }
