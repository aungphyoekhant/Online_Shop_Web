import React from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { router } from './router';
import './styles.css';
import { AuthProvider } from './features/auth/auth-provider';

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } });
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><AuthProvider><QueryClientProvider client={queryClient}><RouterProvider router={router} /></QueryClientProvider></AuthProvider></React.StrictMode>);
