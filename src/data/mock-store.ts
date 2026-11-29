import {
  seedAddresses,
  seedDeliveryZones,
  seedNotifications,
  seedPaymentMethods,
  seedProducts,
} from "./seed-data";
import type { Product } from "@/features/catalog/catalog.types";
import { buildReorder } from '@/features/customer/reorder';
import { quoteCheckoutPromotion } from '@/features/catalog/customer-perks.store';
import { eligiblePurchaseGift } from '@/features/catalog/celebrations.store';
import { addressInputSchema, profileInputSchema, returnInputSchema, userSchema } from '@/features/customer/customer.types';
import type { z } from 'zod';
import type {
  Address,
  Cart,
  CustomerReturn,
  DeliveryZone,
  Notification,
  Order,
  PaymentMethod,
} from "@/features/customer/customer.types";

const keys = {
  cart: "stuffsus.demo.cart",
  addresses: "stuffsus.demo.addresses",
  orders: "stuffsus.demo.orders",
  notifications: "stuffsus.demo.notifications",
  returns: "stuffsus.demo.returns",
  reviews: "stuffsus.demo.reviews",
} as const;
const read = <T>(key: string, fallback: T): T => {
  try {
    const value = localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) =>
  localStorage.setItem(key, JSON.stringify(value));
export const demoUser = {
  id: "demo-user",
  email: "customer@stuffsus.demo",
  displayName: "Demo Customer",
  status: "ACTIVE",
};
export const products = seedProducts;
export const getCurrentUser = () => {
  const stored = userSchema.safeParse(read<unknown>('stuffsus.demo.profile', demoUser));
  return stored.success ? stored.data : demoUser;
};
export const updateProfile = (input: z.input<typeof profileInputSchema>) => {
  const user = { ...getCurrentUser(), ...profileInputSchema.parse(input) };
  write('stuffsus.demo.profile', user);
  return user;
};
export const listProducts = (search = "", page = 1, pageSize = 15) => {
  const filtered = products.filter((product) =>
    product.name.toLowerCase().includes(search.toLowerCase()),
  );
  return {
    data: filtered.slice((page - 1) * pageSize, page * pageSize),
    page,
    pageSize,
    total: filtered.length,
  };
};
export const getProduct = (slug: string) =>
  products.find((product) => product.slug === slug);
export const getReviews = (productId: string) =>
  read<unknown[]>(`${keys.reviews}.${productId}`, []);
export const getCart = (): Cart =>
  read<Cart>(keys.cart, { id: "demo-cart", currency: "USD", items: [] });
export const setCart = (cart: Cart) => write(keys.cart, cart);
export const addCartBundle = (variantIds: string[]) => {
  if (!variantIds.length) throw new Error('Choose at least one item for your setup.');
  const cart = structuredClone(getCart());
  for (const variantId of variantIds) {
    const product = products.find((product) => product.variants.some((variant) => variant.id === variantId));
    const variant = product?.variants.find((variant) => variant.id === variantId);
    if (!product || !variant) throw new Error('One of these products is unavailable.');
    if (cart.items.length && cart.currency !== product.currency) throw new Error('Choose products in the same currency as your bag.');
    cart.currency = product.currency;
    const existing = cart.items.find((item) => item.variantId === variantId);
    if (existing) { if (existing.quantity >= 99) throw new Error('An item has reached the quantity limit.'); existing.quantity += 1; }
    else cart.items.push({ id: crypto.randomUUID(), variantId, quantity: 1, variant: { ...variant, productId: product.id } });
  }
  setCart(cart);
  return cart;
};
export const addCartItem = (variantId: string, quantity: number) => {
  const cart = getCart();
  const existing = cart.items.find((item) => item.variantId === variantId);
  if (existing) existing.quantity += quantity;
  else {
    const product = products.find((item) =>
      item.variants.some((variant) => variant.id === variantId),
    );
    const variant = product?.variants.find((item) => item.id === variantId);
    if (!product || !variant) throw new Error("Product variant not found");
    cart.items.push({
      id: crypto.randomUUID(),
      variantId,
      quantity,
      variant: { ...variant, productId: product.id },
    });
  }
  setCart(cart);
  return cart;
};
export const updateCartItem = (itemId: string, quantity: number) => {
  const cart = getCart();
  const item = cart.items.find((entry) => entry.id === itemId);
  if (item) item.quantity = quantity;
  setCart(cart);
  return cart;
};
export const removeCartItem = (itemId: string) => {
  const cart = getCart();
  setCart({ ...cart, items: cart.items.filter((item) => item.id !== itemId) });
  return getCart();
};
export const getAddresses = () =>
  read<Address[]>(keys.addresses, seedAddresses);
export const addAddress = (input: z.input<typeof addressInputSchema>) => {
  const previous = getAddresses();
  const address = { ...addressInputSchema.parse(input), id: crypto.randomUUID() };
  address.isDefault ||= previous.length === 0;
  write(keys.addresses, [...previous.map((item) => address.isDefault ? { ...item, isDefault: false } : item), address]);
  return address;
};
export const updateAddress = (id: string, input: z.input<typeof addressInputSchema>) => {
  const previous = getAddresses();
  const existing = previous.find((item) => item.id === id);
  if (!existing) throw new Error('Address not found.');
  const address = { ...existing, ...addressInputSchema.parse(input), id };
  address.isDefault ||= existing.isDefault;
  const addresses = previous.map((item) => item.id === id ? address : address.isDefault ? { ...item, isDefault: false } : item);
  write(keys.addresses, addresses);
  return address;
};
export const removeAddress = (id: string) => {
  const addresses = getAddresses().filter((item) => item.id !== id);
  if (addresses.length && !addresses.some((item) => item.isDefault)) addresses[0].isDefault = true;
  write(keys.addresses, addresses);
};
export const getOrders = () => read<Order[]>(keys.orders, []);
export const getOrder = (id: string) =>
  getOrders().find((order) => order.id === id);
export const cancelOrder = (id: string) => {
  const orders = getOrders();
  const order = orders.find((item) => item.id === id);
  if (!order) throw new Error('Order not found.');
  if (!['PENDING', 'AWAITING_PAYMENT', 'CONFIRMED'].includes(order.status)) throw new Error('This order can no longer be cancelled.');
  const updated = { ...order, status: 'CANCELLED' };
  write(keys.orders, orders.map((item) => item.id === id ? updated : item));
  return updated;
};
export const reorder = (id: string) => {
  const order = getOrder(id);
  if (!order) throw new Error('Order not found.');
  const cart = buildReorder(getCart(), order, products, () => crypto.randomUUID());
  setCart(cart);
  return cart;
};
export const createOrder = (input: {
  paymentMethodId: string;
  shippingAddressId: string;
  customerNote?: string;
  promotionCode?: string;
}) => {
  const cart = getCart();
  const address =
    getAddresses().find((item) => item.id === input.shippingAddressId) ??
    getAddresses()[0];
  const items = cart.items.map((item) => {
    const product = products.find(
      (entry) => entry.id === item.variant.productId,
    )!;
    const price = Number(item.variant.priceOverride ?? product.basePrice);
    return {
      id: crypto.randomUUID(),
      productName: product.name,
      quantity: item.quantity,
      unitPrice: price.toFixed(2),
      lineTotal: (price * item.quantity).toFixed(2),
      imageUrl: product.images[0]?.url,
      productId: product.id,
      variantId: item.variantId,
      sku: item.variant.sku,
    };
  });
  const subtotal = items.reduce((sum, item) => sum + Number(item.lineTotal), 0);
  const promotion = input.promotionCode?.trim() ? quoteCheckoutPromotion(input.promotionCode, items.map((item) => ({ amount: Number(item.lineTotal), category: products.find((product) => product.id === item.productId)?.category?.name })), cart.currency, getOrders(), getReturns()) : null;
  if (promotion && !promotion.ok) throw new Error(promotion.message);
  const discount = promotion?.ok ? promotion.discount : 0;
  const grandTotal = Math.round((subtotal - discount) * 100) / 100;
  const gift = eligiblePurchaseGift(products, grandTotal, cart.currency);
  const giftVariant = gift?.variants[0];
  if (gift && giftVariant) items.push({ id: crypto.randomUUID(), productName: `${gift.name} · Complimentary gift`, quantity: 1, unitPrice: '0.00', lineTotal: '0.00', imageUrl: gift.images[0]?.url, productId: gift.id, variantId: giftVariant.id, sku: giftVariant.sku });
  const order = {
    id: crypto.randomUUID(),
    orderNumber: `DEMO-${Date.now().toString().slice(-8)}`,
    customerId: demoUser.id,
    status: "AWAITING_PAYMENT",
    currency: cart.currency,
    subtotal: subtotal.toFixed(2),
    discountTotal: discount.toFixed(2),
    promotionCode: promotion?.ok ? promotion.code : null,
    shippingTotal: "0",
    taxTotal: "0",
    grandTotal: grandTotal.toFixed(2),
    customerNote: input.customerNote ?? null,
    createdAt: new Date().toISOString(),
    items,
    payments: [
      {
        id: crypto.randomUUID(),
        paymentMethodId: input.paymentMethodId,
        status: "PENDING",
        amountDue: grandTotal.toFixed(2),
        amountPaid: "0",
        currency: cart.currency,
        transactions: [],
      },
    ],
    shipment: null,
    shippingAddress: address,
  };
  write(keys.orders, [order, ...getOrders()]);
  setCart({ ...cart, items: [] });
  return order;
};
export const getNotifications = () =>
  read<Notification[]>(keys.notifications, seedNotifications);
export const markNotificationRead = (id: string) => {
  const next = getNotifications().map((item) =>
    item.id === id ? { ...item, readAt: new Date().toISOString() } : item,
  );
  write(keys.notifications, next);
  return next;
};
export const markAllNotificationsRead = () => {
  const next = getNotifications().map((item) => ({
    ...item,
    readAt: item.readAt ?? new Date().toISOString(),
  }));
  write(keys.notifications, next);
  return next;
};
export const getReturns = () => read<CustomerReturn[]>(keys.returns, []);
export const createReturn = (input: z.input<typeof returnInputSchema>) => {
  const values = returnInputSchema.parse(input);
  const order = getOrder(values.orderId);
  if (!order) throw new Error("Order not found");
  if (order.status !== 'COMPLETED') throw new Error('Only completed orders can be returned.');
  const returns = getReturns();
  if (returns.some((item) => item.orderId === order.id && !['CANCELLED', 'REJECTED'].includes(item.status))) throw new Error('This order already has a return request.');
  const request = {
    id: crypto.randomUUID(),
    ...values,
    status: "REQUESTED",
    refundAmount: order.grandTotal,
    currency: order.currency,
    createdAt: new Date().toISOString(),
    order: { orderNumber: order.orderNumber, grandTotal: order.grandTotal },
  };
  write(keys.returns, [request, ...returns]);
  return request;
};
export const cancelReturn = (id: string) => {
  const returns = getReturns();
  const request = returns.find((item) => item.id === id);
  if (!request) throw new Error('Return request not found.');
  if (request.status !== 'REQUESTED') throw new Error('Only requests awaiting review can be cancelled.');
  const updated = { ...request, status: 'CANCELLED' };
  write(keys.returns, returns.map((item) => item.id === id ? updated : item));
  return updated;
};
export const submitPayment = (input: {
  paymentId: string;
  amount: string;
  transactionRef?: string;
  payerAccountName?: string;
  payerPhone?: string;
  customerNote?: string;
}) => {
  const orders = getOrders();
  const order = orders.find((item) =>
    item.payments?.some((payment) => payment.id === input.paymentId),
  );
  const payment = order?.payments?.find((item) => item.id === input.paymentId);
  if (!order || !payment) throw new Error("Payment not found");
  if (order.status !== 'AWAITING_PAYMENT') throw new Error('This order is not awaiting payment.');
  if (payment.status === 'PAID' || payment.status === 'SUBMITTED') throw new Error('This payment is already paid or awaiting review.');
  const amount = Number(input.amount);
  const outstanding = Number(payment.amountDue) - Number(payment.amountPaid);
  if (!/^\d+(\.\d{1,2})?$/.test(input.amount) || !Number.isFinite(amount) || amount <= 0 || amount > outstanding) throw new Error('Enter a valid amount within the outstanding balance.');
  if (!input.transactionRef?.trim() || !input.payerAccountName?.trim()) throw new Error('Transaction reference and payer name are required.');
  const transaction = {
    id: crypto.randomUUID(),
    ...input,
    status: "SUBMITTED",
    createdAt: new Date().toISOString(),
  };
  payment.status = "SUBMITTED";
  payment.transactions = [...(payment.transactions ?? []), transaction];
  write(keys.orders, orders);
  return transaction;
};
export const uploadProof = (transactionId: string, file: File) => {
  if (!['image/jpeg', 'image/png', 'application/pdf'].includes(file.type) || file.size <= 0 || file.size > 5 * 1024 * 1024) throw new Error('Choose a JPG, PNG or PDF up to 5MB.');
  const orders = getOrders();
  const transaction = orders
    .flatMap((order) => order.payments ?? [])
    .flatMap((payment) => payment.transactions ?? [])
    .find((item) => item.id === transactionId);
  if (!transaction || transaction.status !== 'SUBMITTED') throw new Error('Payment transaction is unavailable.');
  const proof = {
    id: crypto.randomUUID(),
    transactionId,
    originalFileName: file.name,
    fileSizeBytes: file.size,
    mimeType: file.type,
  };
  if (transaction) {
    transaction.proofs = [...(transaction.proofs ?? []), proof];
    write(keys.orders, orders);
  }
  return proof;
};
export const createReview = (input: {
  orderItemId: string;
  rating: number;
  title?: string;
  body?: string;
}) => {
  const order = getOrders().find((item) =>
    item.items.some((entry) => entry.id === input.orderItemId),
  );
  const productId = order?.items.find(
    (item) => item.id === input.orderItemId,
  )?.productId;
  if (!order || order.status !== 'COMPLETED' || !productId) throw new Error('Reviews are available for completed purchases only.');
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5 || (input.body?.length ?? 0) > 2000) throw new Error('Choose 1–5 stars and keep your review under 2,000 characters.');
  if (getReviews(productId).some((item) => typeof item === 'object' && item !== null && 'orderItemId' in item && item.orderItemId === input.orderItemId)) throw new Error('You already reviewed this purchase.');
  const review = {
    id: crypto.randomUUID(),
    ...input,
    createdAt: new Date().toISOString(),
    user: { displayName: getCurrentUser().displayName ?? 'Customer' },
  };
  if (productId)
    write(`${keys.reviews}.${productId}`, [...getReviews(productId), review]);
  return review;
};
export const paymentMethods: PaymentMethod[] = seedPaymentMethods;
export const deliveryZones: DeliveryZone[] = seedDeliveryZones;
