import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { seedProducts } from '@/data/seed-data';
import { clearHistory, getHistory, getWishlist, recordView, toggleWishlist } from './saved-products.store';

export function useWishlist() { return useQuery({ queryKey: ['wishlist'], queryFn: getWishlist }); }
export function useToggleWishlist() {
  const client = useQueryClient();
  return useMutation({ mutationFn: async (id: string) => toggleWishlist(id), onSuccess: (ids) => client.setQueryData(['wishlist'], ids) });
}
export function useRecentlyViewed() { return useQuery({ queryKey: ['recently-viewed'], queryFn: getHistory }); }
export function useClearHistory() {
  const client = useQueryClient();
  return useMutation({ mutationFn: async () => clearHistory(), onSuccess: () => client.setQueryData(['recently-viewed'], []) });
}
export function useRecordProductView(slug: string) {
  const client = useQueryClient();
  useEffect(() => {
    const product = seedProducts.find((item) => item.slug === slug);
    if (!product) return;
    try { client.setQueryData(['recently-viewed'], recordView(product.id)); }
    catch { /* Browsing still works when browser storage is unavailable. */ }
  }, [slug, client]);
}
