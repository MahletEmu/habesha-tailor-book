import { formatEthiopianDate } from './ethiopianDate.js';

export function formatCurrencyETB(amount) {
  const num = Number(amount || 0);
  return `${num.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} ብር`;
}

export function formatDateISO(dateStr) {
  return formatEthiopianDate(dateStr);
}

export function getDaysUntilDue(dateStr) {
  if (!dateStr) return null;
  const clean = String(dateStr).slice(0, 10);
  const [year, month, day] = clean.split('-').map(Number);
  if (!year || !month || !day) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(year, month - 1, day);
  target.setHours(0, 0, 0, 0);

  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatDueBadge(dateStr, status) {
  if (status === 'ተረክቧል') {
    return { text: 'ተረክቧል', urgent: false, overdue: false };
  }
  const diff = getDaysUntilDue(dateStr);
  if (diff === null) return { text: '—', urgent: false, overdue: false };
  if (diff < 0) {
    return {
      text: `ቀጠሮው ${Math.abs(diff)} ቀን አልፏል`,
      urgent: true,
      overdue: true,
    };
  }
  if (diff === 0) {
    return { text: 'ዛሬ የሚረከብ', urgent: true, overdue: false };
  }
  if (diff === 1) {
    return { text: 'ነገ የሚረከብ', urgent: true, overdue: false };
  }
  if (diff === 2) {
    return { text: 'በ2 ቀን ውስጥ', urgent: true, overdue: false };
  }
  return { text: `በ${diff} ቀን`, urgent: false, overdue: false };
}
