export const promotions = [
  { code: 'EVERYDAY10', title: 'Good finds. A little less.', description: 'Make room for your everyday favourites.', percent: 10, minimum: 100, maximum: 75, currency: 'USD', category: undefined },
  { code: 'AUDIO15', title: 'Turn up the good stuff.', description: 'A little treat for your next soundtrack.', percent: 15, minimum: 50, maximum: 50, currency: 'USD', category: 'Audio' },
];

type Quote = { ok: true; code: string; discount: number } | { ok: false; message: string };
export function quotePromotion(code: string, lines: { amount: number; category?: string }[], currency: string): Quote {
  const promotion = promotions.find((item) => item.code === code.trim().toUpperCase());
  if (!promotion) return { ok: false, message: 'That code isn’t available. Check the code and try again.' };
  if (currency !== promotion.currency) return { ok: false, message: `This offer applies to ${promotion.currency} orders only.` };
  if (!lines.length || lines.some((line) => !Number.isFinite(line.amount) || line.amount < 0)) return { ok: false, message: 'Add eligible products to your bag first.' };
  const eligibleCents = lines.filter((line) => !promotion.category || line.category === promotion.category).reduce((sum, line) => sum + Math.round(line.amount * 100), 0);
  if (eligibleCents < promotion.minimum * 100) return { ok: false, message: `Spend at least $${promotion.minimum} on ${promotion.category ? promotion.category.toLowerCase() + ' products' : 'products'} to use ${promotion.code}.` };
  return { ok: true, code: promotion.code, discount: Math.min(Math.round(eligibleCents * promotion.percent / 100), promotion.maximum * 100) / 100 };
}
