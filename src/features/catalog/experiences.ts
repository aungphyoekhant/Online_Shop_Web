import { z } from 'zod';
import type { Product } from './catalog.types';
import { collections, productPrice } from './discovery';

export const experienceCollections = [...collections.map((collection) => collection.id === 'desk' ? { ...collection, categories: ['Laptops', 'Monitors', 'Audio'] } : collection), { id: 'audio', title: 'Your daily soundtrack.', description: 'Audio and everyday companions.', categories: ['Audio', 'Bags', 'Drinkware'] }];
export function recommendProducts(products: Product[], categories: string[], budget: number, priority: 'value' | 'discover' = 'value') {
  return products.filter((product) => product.currency === 'USD' && product.variants.length > 0 && categories.includes(product.category?.name ?? '') && productPrice(product) <= budget)
    .sort((a, b) => priority === 'value' ? productPrice(a) - productPrice(b) : Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured)) || productPrice(b) - productPrice(a));
}
export function complementaryProducts(products: Product[], base: Product) {
  const collection = experienceCollections.find((item) => item.categories.includes(base.category?.name ?? ''));
  const categories = collection?.categories.filter((category) => category !== base.category?.name) ?? ['Accessories', 'Drinkware'];
  return categories.flatMap((category) => products.filter((product) => product.id !== base.id && product.category?.name === category).sort((a, b) => productPrice(a) - productPrice(b)).slice(0, 1));
}
export function nextSurprise(products: Product[], budget: number, seen: string[], random = Math.random) {
  const eligible = products.filter((product) => product.currency === 'USD' && product.variants.length > 0 && productPrice(product) <= budget);
  const unseen = eligible.filter((product) => !seen.includes(product.id));
  const pool = unseen.length ? unseen : eligible.filter((product) => product.id !== seen.at(-1));
  const choices = pool.length ? pool : eligible;
  return choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))];
}
const reminderSchema = z.array(z.enum(['desk', 'travel', 'audio']));
const reminderKey = 'stuffsus.demo.collection-reminders';
export function getCollectionReminders() {
  try { const parsed = reminderSchema.safeParse(JSON.parse(localStorage.getItem(reminderKey) ?? '[]')); return parsed.success ? [...new Set(parsed.data)] : []; }
  catch { return []; }
}
export function toggleCollectionReminder(id: z.infer<typeof reminderSchema>[number]) {
  const current = getCollectionReminders();
  const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
  localStorage.setItem(reminderKey, JSON.stringify(next));
  return next;
}
