/**
 * A price in words for the agreement's fee clause: "₹10,000 (Rupees ten thousand only)". Before 28 Nov 2026 the
 * "words" were the figure again ("₹10,000 (₹10,000 only)"). Rupees use lakh and crore, as Indian documents do; other
 * currencies use thousand and million.
 */
import { getCurrency } from "./schema-values";
import { currencyProseName } from "./money";

const ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen",
  "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function below100(n: number): string {
  if (n < 20) return ONES[n];
  return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : "");
}
function below1000(n: number): string {
  const h = Math.floor(n / 100), r = n % 100;
  return [h ? `${ONES[h]} hundred` : "", r ? below100(r) : ""].filter(Boolean).join(" ");
}

function indian(n: number): string {
  if (n === 0) return "zero";
  const parts: string[] = [];
  const crore = Math.floor(n / 10_000_000); n %= 10_000_000;
  const lakh = Math.floor(n / 100_000); n %= 100_000;
  const thousand = Math.floor(n / 1000); n %= 1000;
  if (crore) parts.push(`${indian(crore)} crore`);
  if (lakh) parts.push(`${below100(lakh)} lakh`);
  if (thousand) parts.push(`${below100(thousand)} thousand`);
  if (n) parts.push(below1000(n));
  return parts.join(" ");
}

function international(n: number): string {
  if (n === 0) return "zero";
  const scales = [[1_000_000_000, "billion"], [1_000_000, "million"], [1000, "thousand"]] as const;
  const parts: string[] = [];
  for (const [size, name] of scales) {
    if (n >= size) { parts.push(`${international(Math.floor(n / size))} ${name}`); n %= size; }
  }
  if (n) parts.push(below1000(n));
  return parts.join(" ");
}

/** "Rupees ten thousand", "Rupees ten thousand and fifty paise", "US Dollars one thousand two hundred and 50/100". */
export function amountInWords(minor: number, currency: string): string {
  const meta = getCurrency(currency);
  const scale = 10 ** meta.exponent;
  const whole = Math.floor(Math.abs(minor) / scale);
  const frac = Math.abs(minor) % scale;
  if (meta.code === "INR") {
    return `Rupees ${indian(whole)}${frac ? ` and ${below100(frac)} paise` : ""}`;
  }
  return `${currencyProseName(meta.code)} ${international(whole)}${frac ? ` and ${frac}/${scale}` : ""}`;
}
