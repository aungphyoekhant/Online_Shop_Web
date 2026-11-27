import type { ButtonHTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva('inline-flex h-9 items-center justify-center rounded-full px-5 text-xs font-semibold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50', { variants: { variant: { default: 'bg-ink text-white hover:bg-ink/85', outline: 'border border-black/10 bg-white text-ink hover:bg-black/[.03]' } }, defaultVariants: { variant: 'default' } });

export function Button({ className, variant, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>) {
  return <button className={cn(buttonVariants({ variant }), className)} {...props} />;
}
