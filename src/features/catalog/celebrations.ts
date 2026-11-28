import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getCart, getOrders, products } from '@/data/mock-store';
import { productPrice } from './discovery';
import { claimCelebration, getCelebrations, saveBirthday, selectPurchaseGift } from './celebrations.store';
type Action = { type: 'birthday'; month: number; day: number } | { type: 'claim'; campaign: string } | { type: 'gift'; productId?: string };
export function useCelebrations() { return useQuery({ queryKey: ['celebrations'], queryFn: getCelebrations }); }
export function useCelebrationAction() {
  const client = useQueryClient();
  return useMutation({ mutationFn: async (action: Action) => {
    if (action.type === 'birthday') return saveBirthday({ month: action.month, day: action.day });
    if (action.type === 'claim') return claimCelebration(action.campaign, getOrders());
    const cart = getCart();
    const subtotal = cart.currency === 'USD' ? cart.items.reduce((sum, item) => { const product = products.find((product) => product.id === item.variant.productId); return sum + item.quantity * Number(item.variant.priceOverride ?? (product ? productPrice(product) : 0)); }, 0) : 0;
    return selectPurchaseGift(action.productId, products, subtotal);
  }, onSuccess: (state) => client.setQueryData(['celebrations'], state) });
}
