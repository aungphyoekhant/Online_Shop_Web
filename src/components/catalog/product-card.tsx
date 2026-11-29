import { Link } from "@tanstack/react-router";
import { Heart, LoaderCircle, Star } from "lucide-react";
import { PiShoppingCartThin } from 'react-icons/pi';
import { useToggleWishlist, useWishlist } from '@/features/catalog/saved-products';
import type { Product } from "@/features/catalog/catalog.types";
import { formatPrice } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-provider";
import { useCartMutation } from "@/features/customer/customer.api";
import { useShoppingOverlays } from '@/components/layout/shopping-overlays';

export function ProductCard({ product, badge }: { product: Product; badge?: string }) {
  const { authenticated, login } = useAuth();
  const addToCart = useCartMutation();
  const { quickView } = useShoppingOverlays();
  const { data: wishlist } = useWishlist();
  const toggleWishlist = useToggleWishlist();
  const saved = wishlist?.includes(product.id) ?? false;
  const image =
    product.images.find((item) => item.isPrimary)?.url ??
    product.images[0]?.url;
  const price = product.variants[0]?.priceOverride ?? product.basePrice;
  const originalPrice = Number(product.compareAtPrice ?? 0);
  const discountPercent = originalPrice > Number(price) ? Math.round((1 - Number(price) / originalPrice) * 100) : 0;
  const variantId = product.variants[0]?.id;

  const add = () => {
    if (!authenticated) return login();
    if (variantId) addToCart.mutate({ variantId, quantity: 1 });
  };

  return (
    <article className="group relative min-w-0 rounded-2xl border border-black/[.06] bg-white p-2.5 shadow-[0_8px_24px_rgba(0,0,0,.04)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_14px_32px_rgba(0,0,0,.08)] motion-reduce:transform-none">
      <button type="button" aria-label={`${saved ? 'Remove' : 'Save'} ${product.name} ${saved ? 'from' : 'to'} wishlist`} aria-pressed={saved} disabled={toggleWishlist.isPending} onClick={() => toggleWishlist.mutate(product.id)} className={`absolute left-4 top-4 z-10 grid size-10 place-items-center rounded-full border border-neutral-200/70 bg-white/95 transition active:scale-95 focus-visible:outline-2 ${saved ? 'text-rose-600' : 'text-neutral-500 hover:text-rose-600'}`}><Heart size={17} fill={saved ? 'currentColor' : 'none'} strokeWidth={1.7} /></button>
      <Link
        to="/products/$slug"
        params={{ slug: product.slug }}
        className="relative block aspect-[.88] overflow-hidden rounded-xl bg-[#f1f1f1]"
      >
        <span className={`absolute right-2 z-10 rounded-full bg-[#e75c61] px-3 py-1 text-[9px] font-semibold uppercase tracking-[.12em] text-white ${badge ? 'bottom-2' : 'top-2'}`}>
          {badge ?? (discountPercent ? `${discountPercent}% off` : product.isFeatured ? 'New' : product.category?.name ?? 'Find')}
        </span>
        {image ? (
          <img
            src={image}
            alt={product.name}
            className="size-full object-contain p-7 transition duration-500 group-hover:scale-105 motion-reduce:transform-none"
          />
        ) : (
          <div className="grid size-full place-items-center text-5xl font-black text-black/10">
            A
          </div>
        )}
      </Link>
      <div className="px-1.5 pb-1.5 pt-3">
        <div className="flex items-start justify-between gap-2">
          <Link
            to="/products/$slug"
            params={{ slug: product.slug }}
            className="truncate text-[13px] font-semibold"
          >
            {product.name}
          </Link>
          <span className="shrink-0 text-[12px] font-bold">
            {formatPrice(price, product.currency)}
            {discountPercent > 0 && <del className="block text-right text-[10px] font-normal text-neutral-400">{formatPrice(originalPrice, product.currency)}</del>}
          </span>
        </div>
        <div
          className="mt-2 flex gap-0.5 text-[#c65359]"
          aria-label="5 out of 5 stars"
        >
          {Array.from({ length: 5 }).map((_, index) => (
            <Star key={index} size={11} fill="currentColor" strokeWidth={0} />
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <Button
            type="button"
            disabled={!variantId || addToCart.isPending}
            aria-label={`Add ${product.name} to cart`}
            onClick={add}
            className="h-10 flex-1 gap-1.5 rounded-full px-2 text-[11px] transition-[transform,background-color,box-shadow] duration-150 active:scale-95 active:bg-neutral-600 active:shadow-inner focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {addToCart.isPending ? (
              <LoaderCircle
                aria-hidden="true"
                size={14}
                className="hidden animate-spin motion-reduce:animate-none sm:block"
              />
            ) : (
              <PiShoppingCartThin
                aria-hidden="true"
                size={17}
                className="hidden sm:block"
              />
            )}
            Add to Cart
          </Button>
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => quickView(product)}
            className="inline-flex h-10 flex-1 items-center justify-center rounded-full border border-black/10 text-[11px] font-semibold hover:bg-black/[.03]"
          >
            Quick view
          </button>
        </div>
        {addToCart.isError && (
          <p role="alert" className="mt-2 text-[11px] text-red-700">
            Couldn’t add item. Please try again.
          </p>
        )}
        {toggleWishlist.isError && <p role="alert" className="mt-2 text-[11px] text-red-700">Couldn’t save your wishlist. Please try again.</p>}
      </div>
    </article>
  );
}
