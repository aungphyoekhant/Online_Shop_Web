import type { InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) { return <input className={cn('h-10 w-full rounded-full border border-black/10 bg-white px-4 text-sm outline-none transition placeholder:text-black/35 focus:border-black/30', className)} {...props} />; }
