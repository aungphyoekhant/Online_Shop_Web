import { useAuth } from '@/features/auth/auth-provider';
import { Button } from '@/components/ui/button';

export function ProtectedPage({ children }: { children: ReactNode }) { const { ready, authenticated, login } = useAuth(); if (!ready) return <main className="mx-auto max-w-[1100px] px-4 pt-36 text-sm text-black/50">Checking your session…</main>; if (!authenticated) return <main className="mx-auto max-w-[1100px] px-4 pt-36"><div className="max-w-md rounded-2xl bg-white p-8 shadow-sm"><h1 className="text-2xl font-bold">Sign in to continue</h1><p className="mt-3 text-sm text-black/55">Your cart, checkout and orders are protected by your customer account.</p><Button className="mt-6" onClick={login}>Sign in</Button></div></main>; return <>{children}</>; }
import type { ReactNode } from 'react';
