/** Stripe represents THB as a zero-decimal currency: one unit is one baht. */
export function stripeAmountTHB(baht: number): number {
  if (!Number.isFinite(baht) || baht < 0) throw new Error('Invalid THB amount.');
  return Math.round(baht);
}
