/** Stripe Checkout expects THB amounts in satang (the currency's two-decimal minor unit). */
export function stripeAmountTHB(baht: number): number {
  if (!Number.isFinite(baht) || baht < 0) throw new Error('Invalid THB amount.');
  return Math.round(baht * 100);
}
