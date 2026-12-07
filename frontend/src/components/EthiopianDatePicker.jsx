import React, { useEffect, useState } from 'react';
import {
  ETHIOPIAN_MONTHS,
  ethiopianToGregorianIso,
  formatEthiopianDate,
  getDaysInEthiopianMonth,
  getEthiopianYearRange,
  getTodayEthiopian,
  gregorianIsoToEthiopian,
} from '../utils/ethiopianDate.js';

export default function EthiopianDatePicker({
  value,
  onChange,
  hasError = false,
}) {
  const todayEt = getTodayEthiopian();
  const initialEt = value ? gregorianIsoToEthiopian(value) : null;

  const [etMonth, setEtMonth] = useState(initialEt ? String(initialEt.month) : '');
  const [etDay, setEtDay] = useState(initialEt ? String(initialEt.day) : '');
  const [etYear, setEtYear] = useState(
    initialEt ? String(initialEt.year) : String(todayEt.year)
  );

  useEffect(() => {
    if (!value) {
      setEtMonth('');
      setEtDay('');
      setEtYear(String(getTodayEthiopian().year));
      return;
    }
    const parsed = gregorianIsoToEthiopian(value);
    if (parsed) {
      setEtMonth(String(parsed.month));
      setEtDay(String(parsed.day));
      setEtYear(String(parsed.year));
    }
  }, [value]);

  const numericYear = Number(etYear || todayEt.year);
  const numericMonth = Number(etMonth || 1);
  const maxDays = getDaysInEthiopianMonth(numericYear, numericMonth);

  const baseYears = getEthiopianYearRange(2018, 2025);
  const years = baseYears.includes(numericYear)
    ? baseYears
    : [...baseYears, numericYear].sort((a, b) => a - b);

  const emitIfComplete = (nextMonth, nextDay, nextYear) => {
    if (!nextMonth || !nextDay || !nextYear) {
      onChange('');
      return;
    }
    const allowedMax = getDaysInEthiopianMonth(
      Number(nextYear),
      Number(nextMonth)
    );
    const clampedDay = Math.min(Number(nextDay), allowedMax);
    const iso = ethiopianToGregorianIso(
      Number(nextYear),
      Number(nextMonth),
      clampedDay
    );
    onChange(iso);
  };

  const handleMonthChange = (e) => {
    const nextMonth = e.target.value;
    setEtMonth(nextMonth);
    if (!nextMonth) {
      setEtDay('');
      onChange('');
      return;
    }
    const allowedMax = getDaysInEthiopianMonth(numericYear, Number(nextMonth));
    const nextDay = etDay
      ? String(Math.min(Number(etDay), allowedMax))
      : '';
    if (nextDay !== etDay) setEtDay(nextDay);
    emitIfComplete(nextMonth, nextDay, etYear);
  };

  const handleDayChange = (e) => {
    const nextDay = e.target.value;
    setEtDay(nextDay);
    emitIfComplete(etMonth, nextDay, etYear);
  };

  const handleYearChange = (e) => {
    const nextYear = e.target.value;
    setEtYear(nextYear);
    if (!etMonth || !etDay) return;
    const allowedMax = getDaysInEthiopianMonth(
      Number(nextYear),
      Number(etMonth)
    );
    const nextDay = String(Math.min(Number(etDay), allowedMax));
    if (nextDay !== etDay) setEtDay(nextDay);
    emitIfComplete(etMonth, nextDay, nextYear);
  };

  const borderClass = hasError
    ? 'border-red-500 focus:border-red-500'
    : 'border-[#EAE2D6] focus:border-[#D95B16]';

  return (
    <div className="space-y-2 w-full">
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
        <div className="min-w-0">
          <span className="block text-[11px] font-semibold text-[#78716C] mb-1">
            ወር
          </span>
          <select
            value={etMonth}
            onChange={handleMonthChange}
            aria-label="የኢትዮጵያ ወር"
            className={`w-full bg-[#FAF6F0] border rounded-xl px-2 sm:px-2.5 py-2.5 text-xs sm:text-sm text-[#1C1917] outline-none ${borderClass}`}
          >
            <option value="">ወር...</option>
            {ETHIOPIAN_MONTHS.map((m) => (
              <option key={m.value} value={String(m.value)}>
                {m.name}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <span className="block text-[11px] font-semibold text-[#78716C] mb-1">
            ቀን
          </span>
          <select
            value={etDay}
            onChange={handleDayChange}
            aria-label="የኢትዮጵያ ቀን"
            className={`w-full bg-[#FAF6F0] border rounded-xl px-2 sm:px-2.5 py-2.5 text-xs sm:text-sm text-[#1C1917] outline-none ${borderClass}`}
          >
            <option value="">ቀን...</option>
            {Array.from({ length: maxDays }, (_, idx) => idx + 1).map((day) => (
              <option key={day} value={String(day)}>
                {day}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-0">
          <span className="block text-[11px] font-semibold text-[#78716C] mb-1">
            ዓ.ም
          </span>
          <select
            value={etYear}
            onChange={handleYearChange}
            aria-label="የኢትዮጵያ ዓመተ ምህረት"
            className={`w-full bg-[#FAF6F0] border rounded-xl px-2 sm:px-2.5 py-2.5 text-xs sm:text-sm text-[#1C1917] outline-none ${borderClass}`}
          >
            {years.map((y) => (
              <option key={y} value={String(y)}>
                {y} ዓ.ም
              </option>
            ))}
          </select>
        </div>
      </div>

      {value && (
        <p className="text-[11px] font-semibold text-[#15803D]">
          የተመረጠው ቀጠሮ: {formatEthiopianDate(value)}
        </p>
      )}
    </div>
  );
}
