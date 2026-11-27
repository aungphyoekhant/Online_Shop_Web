import type { Product } from '@/features/catalog/catalog.types';
import type { Cart, Order } from './customer.types';

export function buildReorder(cart: Cart, order: Order, products: Product[], newId: () => string): Cart {
  if (!order.items.length) throw new Error('This order has no items to reorder.');
  const additions = order.items.map((item) => {
    const product = products.find((product) => product.variants.some((variant) => variant.id === item.variantId));
    const variant = product?.variants.find((variant) => variant.id === item.variantId);
    if (!product || !variant) throw new Error(`${item.productName} is no longer available.`);
    if (!Number.isInteger(item.quantity) || item.quantity < 1) throw new Error('This order contains an invalid quantity.');
    return { product, variant, quantity: item.quantity };
  });
  const currency = additions[0].product.currency;
  if (additions.some((item) => item.product.currency !== currency) || (cart.items.length && cart.currency !== currency)) throw new Error('These products cannot be combined with the currency in your bag.');
  const next: Cart = { ...cart, currency, items: cart.items.map((item) => ({ ...item })) };
  for (const { product, variant, quantity } of additions) {
    const existing = next.items.find((item) => item.variantId === variant.id);
    if (existing) existing.quantity += quantity;
    else next.items.push({ id: newId(), variantId: variant.id, quantity, variant: { ...variant, productId: product.id } });
  }
  return next;
}
