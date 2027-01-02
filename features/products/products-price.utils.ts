export type PriceRoundingStep = 0 | 100 | 500 | 1000;

export function calculateAdjustedPrice(
  currentPrice: number,
  percentDelta: number,
  roundingStep: PriceRoundingStep = 0,
): number {
  const safeCurrent = Math.max(
    0,
    Number.isFinite(currentPrice) ? currentPrice : 0,
  );
  const safeDelta = Number.isFinite(percentDelta) ? percentDelta : 0;
  const raw = Math.max(0, safeCurrent * (1 + safeDelta / 100));

  if (roundingStep === 0) {
    return Math.round(raw * 100) / 100;
  }

  return Math.max(0, Math.round(raw / roundingStep) * roundingStep);
}
