export const ETHIOPIAN_MONTHS = [
  { value: 1, name: 'መስከረም' },
  { value: 2, name: 'ጥቅምት' },
  { value: 3, name: 'ኅዳር' },
  { value: 4, name: 'ታኅሣሥ' },
  { value: 5, name: 'ጥር' },
  { value: 6, name: 'የካቲት' },
  { value: 7, name: 'መጋቢት' },
  { value: 8, name: 'ሚያዝያ' },
  { value: 9, name: 'ግንቦት' },
  { value: 10, name: 'ሰኔ' },
  { value: 11, name: 'ሐምሌ' },
  { value: 12, name: 'ነሐሴ' },
  { value: 13, name: 'ጳጉሜ' },
];

const ETHIOPIAN_EPOCH = 1723856;

export function isEthiopianLeapYear(etYear) {
  return etYear % 4 === 3;
}

export function getDaysInEthiopianMonth(etYear, etMonth) {
  if (etMonth === 13) {
    return isEthiopianLeapYear(etYear) ? 6 : 5;
  }
  return 30;
}

export function gregorianToJdn(year, month, day) {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

export function jdnToGregorian(jdn) {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);

  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);

  return { year, month, day };
}

export function ethiopianToJdn(etYear, etMonth, etDay) {
  return (
    ETHIOPIAN_EPOCH +
    365 +
    365 * (etYear - 1) +
    Math.floor(etYear / 4) +
    30 * etMonth +
    etDay -
    31
  );
}

export function jdnToEthiopian(jdn) {
  const r = (jdn - ETHIOPIAN_EPOCH) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  const year =
    4 * Math.floor((jdn - ETHIOPIAN_EPOCH) / 1461) +
    Math.floor(r / 365) -
    Math.floor(r / 1460);
  const month = Math.floor(n / 30) + 1;
  const day = (n % 30) + 1;
  return { year, month, day };
}

export function gregorianIsoToEthiopian(isoDateStr) {
  if (!isoDateStr) return null;
  const clean = String(isoDateStr).slice(0, 10);
  const parts = clean.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const [gYear, gMonth, gDay] = parts;
  const jdn = gregorianToJdn(gYear, gMonth, gDay);
  return jdnToEthiopian(jdn);
}

export function ethiopianToGregorianIso(etYear, etMonth, etDay) {
  const maxDay = getDaysInEthiopianMonth(etYear, etMonth);
  const clampedDay = Math.min(Math.max(1, Number(etDay)), maxDay);
  const jdn = ethiopianToJdn(Number(etYear), Number(etMonth), clampedDay);
  const { year, month, day } = jdnToGregorian(jdn);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function getTodayEthiopian() {
  const now = new Date();
  const jdn = gregorianToJdn(
    now.getFullYear(),
    now.getMonth() + 1,
    now.getDate()
  );
  return jdnToEthiopian(jdn);
}

export function getTodayGregorianIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatEthiopianDate(isoDateStr) {
  const et = gregorianIsoToEthiopian(isoDateStr);
  if (!et) return '—';
  const monthObj = ETHIOPIAN_MONTHS.find((m) => m.value === et.month);
  const monthName = monthObj ? monthObj.name : String(et.month);
  return `${monthName} ${et.day}, ${et.year} ዓ.ም`;
}

export function getEthiopianYearRange(start = 2018, end = 2025) {
  const years = [];
  for (let y = start; y <= end; y += 1) {
    years.push(y);
  }
  return years;
}

export function getEthiopianMonthName(etMonth) {
  const monthObj = ETHIOPIAN_MONTHS.find((m) => m.value === Number(etMonth));
  return monthObj ? monthObj.name : String(etMonth);
}

export function formatEthiopianMonthYear(etYear, etMonth) {
  return `${getEthiopianMonthName(etMonth)} ${etYear} ዓ.ም`;
}

export function getEthiopianMonthRange(etYear, etMonth) {
  const yearNum = Number(etYear);
  const monthNum = Number(etMonth);
  const maxDay = getDaysInEthiopianMonth(yearNum, monthNum);
  const startDate = ethiopianToGregorianIso(yearNum, monthNum, 1);
  const endDate = ethiopianToGregorianIso(yearNum, monthNum, maxDay);
  const monthKey = `${yearNum}-${String(monthNum).padStart(2, '0')}`;
  return { monthKey, startDate, endDate };
}
