import { z } from 'zod';
import type { Product } from './catalog.types';

const collectionSchema = z.enum(['desk', 'travel', 'everyday']);
export const collections = [
  { id: 'desk', title: 'A better desk day.', description: 'Tech and useful extras for your workspace.', categories: ['Laptops', 'Monitors', 'Accessories'] },
  { id: 'travel', title: 'Ready for the outside.', description: 'Bags, bottles, and companions for a day out.', categories: ['Outdoor', 'Bags', 'Drinkware'] },
  { id: 'everyday', title: 'Little everyday comforts.', description: 'Easy favourites for your home and wardrobe.', categories: ['Home & Living', 'Clothing', 'Footwear'] },
] satisfies Array<{ id: z.infer<typeof collectionSchema>; title: string; description: string; categories: string[] }>;
const shopSearchSchema = z.object({
  category: z.string().optional().catch(undefined),
  query: z.string().optional().catch(undefined),
  maxPrice: z.coerce.number().finite().positive().max(1_000_000).optional().catch(undefined),
  collection: collectionSchema.optional().catch(undefined),
});
export const parseShopSearch = (search: Record<string, unknown>) => shopSearchSchema.parse(search);
export const productPrice = (product: Product) => Number(product.variants[0]?.priceOverride ?? product.basePrice);
export function matchesDiscovery(product: Product, search: Pick<z.infer<typeof shopSearchSchema>, 'maxPrice' | 'collection'>) {
  const collection = collections.find((item) => item.id === search.collection);
  return (!collection || collection.categories.includes(product.category?.name ?? '')) && (search.maxPrice === undefined || (product.currency === 'USD' && productPrice(product) < search.maxPrice));
}
