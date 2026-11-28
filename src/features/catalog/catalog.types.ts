import { z } from 'zod';

const imageSchema = z.object({ url: z.string(), altText: z.string().nullable().optional(), isPrimary: z.boolean().optional() });
const variantSchema = z.object({ id: z.string(), sku: z.string(), name: z.string().nullable().optional(), priceOverride: z.union([z.string(), z.number()]).nullable().optional() });

export const productSchema = z.object({
  id: z.string(), name: z.string(), slug: z.string(), basePrice: z.union([z.string(), z.number()]), currency: z.string().default('MMK'),
  shortDescription: z.string().nullable().optional(), compareAtPrice: z.union([z.string(), z.number()]).optional(), isFeatured: z.boolean().optional(), images: z.array(imageSchema).default([]), variants: z.array(variantSchema).default([]),
  category: z.object({ name: z.string() }).nullable().optional(),
});
export const productListSchema = z.object({ data: z.array(productSchema), page: z.number(), pageSize: z.number(), total: z.number() });
export type Product = z.infer<typeof productSchema>;
export type ProductList = z.infer<typeof productListSchema>;
