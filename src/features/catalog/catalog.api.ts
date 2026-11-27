import { useQuery } from '@tanstack/react-query';
import { listProducts, getProduct } from '@/data/mock-store';
import { productListSchema, productSchema } from './catalog.types';

export function useProducts(params: { search?: string; page?: number; pageSize?: number }) {
  return useQuery({
    queryKey: ['products', params],
    queryFn: async () => productListSchema.parse(listProducts(params.search ?? '', params.page ?? 1, params.pageSize ?? 20)),
  });
}

export function useProduct(slug: string) {
  return useQuery({
    queryKey: ['product', slug],
    queryFn: async () => productSchema.parse(getProduct(slug)),
    enabled: Boolean(slug),
  });
}
