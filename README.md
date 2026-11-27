# Online Shop Web

Customer-facing React storefront. It currently runs in frontend demo mode with seeded products and localStorage state; the backend adapter remains available for the next integration switch.

```bash
npm install
npm run dev
```

Demo data lives in `src/data/seed-data.ts`; cart, checkout, payment, reviews, returns, and notifications persist in browser `localStorage` through `src/data/mock-store.ts`. Clear site storage to reset the demo.

The reusable controls in `src/components/ui` follow the shadcn/ui structure and are used by all customer pages.
