import type { Currency } from '../types/commerce';

export const USD_TO_EUR_RATE = 0.92;
export const USD_TO_GBP_RATE = 0.79;
export const USD_TO_VND_RATE = 25400;

export const SUPPORTED_CURRENCIES: readonly Currency[] = ['EUR', 'USD', 'VND', 'GBP'] as const;

export const CURRENCY_META: Readonly<
  Record<Currency, { code: Currency; symbol: string; rateFromUsd: number; label: string }>
> = {
  EUR: { code: 'EUR', symbol: '€', rateFromUsd: USD_TO_EUR_RATE, label: 'EUR €' },
  USD: { code: 'USD', symbol: '$', rateFromUsd: 1.0, label: 'USD $' },
  VND: { code: 'VND', symbol: '₫', rateFromUsd: USD_TO_VND_RATE, label: 'VND ₫' },
  GBP: { code: 'GBP', symbol: '£', rateFromUsd: USD_TO_GBP_RATE, label: 'GBP £' },
};

export function convertFromUsd(amountUsd: number, currency: Currency): number {
  if (currency === 'VND') {
    return Math.round(amountUsd * USD_TO_VND_RATE);
  }
  if (currency === 'EUR') {
    return Math.round(amountUsd * USD_TO_EUR_RATE * 100) / 100;
  }
  if (currency === 'GBP') {
    return Math.round(amountUsd * USD_TO_GBP_RATE * 100) / 100;
  }
  return Math.round(amountUsd * 100) / 100;
}

export function formatMoney(amountUsd: number, currency: Currency): string {
  const isNegative = amountUsd < 0;
  const absUsd = Math.abs(amountUsd);
  const converted = convertFromUsd(absUsd, currency);

  if (currency === 'VND') {
    const formatted = new Intl.NumberFormat('en-US', {
      maximumFractionDigits: 0,
    }).format(converted);
    return `${isNegative ? '-' : ''}${formatted} ₫`;
  }

  const hasCents = Math.round(converted * 100) % 100 !== 0;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(converted);

  const symbol = currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';
  return `${isNegative ? '-' : ''}${symbol}${formatted}`;
}
