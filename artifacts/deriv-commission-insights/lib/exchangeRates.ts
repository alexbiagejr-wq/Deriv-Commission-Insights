function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function formatKes(value: number): string {
  return `KSh ${new Intl.NumberFormat('en-KE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)}`;
}

export async function fetchUsdKesRate(): Promise<number> {
  const response = await fetch('https://open.er-api.com/v6/latest/USD');
  if (!response.ok) {
    throw new Error(`Exchange rate request failed (${response.status}).`);
  }

  const payload: unknown = await response.json();
  if (
    !isRecord(payload) ||
    payload.result !== 'success' ||
    !isRecord(payload.rates)
  ) {
    throw new Error('Exchange rate service returned an invalid response.');
  }

  const rate = payload.rates.KES;
  if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
    throw new Error('Exchange rate response did not include a valid KES rate.');
  }

  return rate;
}
