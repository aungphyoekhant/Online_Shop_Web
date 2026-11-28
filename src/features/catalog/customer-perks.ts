import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getOrders, getReturns } from '@/data/mock-store';
import { getCustomerPerks, redeemLoyaltyReward, removeGiftBox, saveGiftBox, togglePriceAlert, type GiftBoxInput } from './customer-perks.store';
import type { Product } from './catalog.types';
type PerksAction = { type: 'alert'; product: Product } | { type: 'save-box'; input: GiftBoxInput; id?: string } | { type: 'remove-box'; id: string } | { type: 'redeem' };
export function useCustomerPerks() { return useQuery({ queryKey: ['customer-perks'], queryFn: getCustomerPerks }); }
export function usePerksAction() {
  const client = useQueryClient();
  return useMutation({ mutationFn: async (action: PerksAction) => {
    switch (action.type) {
      case 'alert': return togglePriceAlert(action.product);
      case 'save-box': return saveGiftBox(action.input, action.id);
      case 'remove-box': return removeGiftBox(action.id);
      case 'redeem': return redeemLoyaltyReward(getOrders(), getReturns());
    }
  }, onSuccess: (value) => client.setQueryData(['customer-perks'], value) });
}
