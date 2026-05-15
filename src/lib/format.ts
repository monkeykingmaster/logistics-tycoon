import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

const NBSP = ' ';

/**
 * "5 000 000 ₽" — Russian formatting with non-breaking space thousand separator
 * and trailing ruble sign.
 */
export function formatMoney(amount: number): string {
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded);
  const sign = rounded < 0 ? '−' : '';
  const grouped = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return `${sign}${grouped}${NBSP}₽`;
}

/**
 * Compact form: "5,0 млн ₽" / "1,2 тыс ₽". Used in HUD where space is tight.
 */
export function formatMoneyShort(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '−' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}${(abs / 1_000_000_000).toFixed(1).replace('.', ',')}${NBSP}млрд${NBSP}₽`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(1).replace('.', ',')}${NBSP}млн${NBSP}₽`;
  }
  if (abs >= 1_000) {
    return `${sign}${(abs / 1_000).toFixed(1).replace('.', ',')}${NBSP}тыс${NBSP}₽`;
  }
  return formatMoney(amount);
}

/** "1 января 2026, 09:00" */
export function formatGameDate(date: Date): string {
  return format(date, "d MMMM yyyy, HH:mm", { locale: ru });
}

/** "01.01.2026" */
export function formatGameDateShort(date: Date): string {
  return format(date, 'dd.MM.yyyy');
}

/** "Месяц 1 из 12" */
export function formatMonthOfYear(current: number, total: number): string {
  return `Месяц ${current} из ${total}`;
}

/** Percentage to two decimals, e.g. 0.156 → "15,6%" */
export function formatPercent(ratio: number): string {
  return `${(ratio * 100).toFixed(1).replace('.', ',')}%`;
}
