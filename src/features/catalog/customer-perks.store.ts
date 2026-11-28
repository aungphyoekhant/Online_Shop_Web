import { z } from 'zod';
import type { Product } from './catalog.types';
import type { CustomerReturn, Order } from '@/features/customer/customer.types';
import { productPrice } from './discovery';
import { quotePromotion } from './promotions';
import { quoteCelebrationCoupon } from './celebrations.store';

const giftBoxInputSchema = z.object({ name: z.string().trim().min(2, 'Give your gift box a name.').max(60), message: z.string().trim().max(240), wrap: z.enum(['forest', 'cranberry', 'ivory']), productIds: z.array(z.string().max(100)).min(1, 'Choose at least one product.').max(6, 'Choose up to six products.') });
const giftBoxSchema = giftBoxInputSchema.extend({ id: z.string(), savedAt: z.string() });
const perksSchema = z.object({ alerts: z.array(z.object({ productId: z.string(), baseline: z.number().nonnegative(), currency: z.string() })).default([]), boxes: z.array(giftBoxSchema).default([]), rewards: z.array(z.object({ code: z.string(), points: z.literal(100), value: z.literal(5), createdAt: z.string() })).default([]) });
export type GiftBox = z.infer<typeof giftBoxSchema>;
export type GiftBoxInput = z.infer<typeof giftBoxInputSchema>;
const key = 'stuffsus.demo.customer-perks';
export function getCustomerPerks(): z.infer<typeof perksSchema> {
  try { const result = perksSchema.safeParse(JSON.parse(localStorage.getItem(key) ?? '{}')); return result.success ? result.data : perksSchema.parse({}); }
  catch { return perksSchema.parse({}); }
}
function save(value: z.infer<typeof perksSchema>) { localStorage.setItem(key, JSON.stringify(value)); return value; }
export function togglePriceAlert(product: Product) {
  const value = getCustomerPerks();
  const exists = value.alerts.some((alert) => alert.productId === product.id);
  const baseline = productPrice(product);
  if (!Number.isFinite(baseline) || baseline < 0) throw new Error('This price is unavailable.');
  value.alerts = exists ? value.alerts.filter((alert) => alert.productId !== product.id) : [...value.alerts, { productId: product.id, baseline, currency: product.currency }];
  return save(value);
}
export function priceAlertState(alert: z.infer<typeof perksSchema>['alerts'][number], product: Product) {
  const current = productPrice(product);
  return { dropped: alert.currency === product.currency && current < alert.baseline, previous: alert.baseline, current };
}
export function saveGiftBox(input: GiftBoxInput, existingId?: string) {
  const result = giftBoxInputSchema.safeParse(input);
  if (!result.success) throw new Error(result.error.issues[0]?.message ?? 'Check your gift box details.');
  const parsed = result.data;
  const value = getCustomerPerks();
  const box = { ...parsed, productIds: [...new Set(parsed.productIds)], id: existingId ?? crypto.randomUUID(), savedAt: new Date().toISOString() };
  value.boxes = [box, ...value.boxes.filter((item) => item.id !== box.id)];
  return save(value);
}
export function removeGiftBox(id: string) { const value = getCustomerPerks(); value.boxes = value.boxes.filter((box) => box.id !== id); return save(value); }
export function loyaltyBalance(orders: Order[], returns: CustomerReturn[]) {
  const earned = orders.filter((order) => order.status === 'COMPLETED' && order.currency === 'USD').reduce((sum, order) => {
    const refunded = returns.filter((request) => request.orderId === order.id && ['REFUNDED', 'COMPLETED'].includes(request.status)).reduce((total, request) => total + Number(request.refundAmount), 0);
    return sum + Math.floor(Math.max(0, Number(order.grandTotal) - refunded));
  }, 0);
  const spent = getCustomerPerks().rewards.reduce((sum, reward) => sum + reward.points, 0);
  return { earned, spent, available: Math.max(0, earned - spent) };
}
export function redeemLoyaltyReward(orders: Order[], returns: CustomerReturn[]) {
  if (loyaltyBalance(orders, returns).available < 100) throw new Error('You need 100 available points to unlock this reward.');
  const value = getCustomerPerks();
  value.rewards.unshift({ code: `REWARD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, points: 100, value: 5, createdAt: new Date().toISOString() });
  return save(value);
}
export function quoteCheckoutPromotion(code: string, lines: { amount: number; category?: string }[], currency: string, orders: Order[], returns: CustomerReturn[]) {
  const celebration = quoteCelebrationCoupon(code, lines, currency, orders);
  if (celebration) return celebration;
  const reward = getCustomerPerks().rewards.find((reward) => reward.code === code.trim().toUpperCase());
  if (!reward) return quotePromotion(code, lines, currency);
  if (orders.some((order) => order.promotionCode === reward.code)) return { ok: false as const, message: 'This reward code has already been used.' };
  const balance = loyaltyBalance(orders, returns);
  if (balance.earned < balance.spent) return { ok: false as const, message: 'Your reward balance changed after a return. This code is unavailable.' };
  if (currency !== 'USD' || !lines.length || lines.some((line) => !Number.isFinite(line.amount) || line.amount < 0) || lines.reduce((sum, line) => sum + line.amount, 0) < 10) return { ok: false as const, message: 'Use this $5 reward on a USD order of $10 or more.' };
  return { ok: true as const, code: reward.code, discount: reward.value };
}
export const giftShareSchema = z.object({ items: z.string().max(1300).optional().catch(undefined), from: z.string().trim().max(60).optional().catch(undefined), message: z.string().trim().max(300).optional().catch(undefined) });
export const parseGiftShareSearch = (search: Record<string, unknown>) => giftShareSchema.parse(search);
export function giftShareProducts(items: string | undefined, products: Product[]) { const ids = [...new Set((items ?? '').split(','))].slice(0, 12); return ids.flatMap((id) => { const product = products.find((item) => item.id === id); return product ? [product] : []; }); }
