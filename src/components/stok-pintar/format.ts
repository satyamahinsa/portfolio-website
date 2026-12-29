// Turns numbers and dates into the text shown on the page.

export const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const number = (value: number, decimals = 0) =>
  value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

export const rupiah = (value: number) => (value >= 1e6 ? `Rp ${number(value / 1e6, 1)}M` : `Rp ${number(value)}`);

export const percent = (part: number, total: number, decimals = 1) => `${number((part / total) * 100, decimals)}%`;

/** "14 Jan" for the date that is `days` after an ISO date such as 2025-12-31. */
export function dateAfter(isoDate: string, days: number) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return `${date.getUTCDate()} ${months[date.getUTCMonth()]}`;
}
