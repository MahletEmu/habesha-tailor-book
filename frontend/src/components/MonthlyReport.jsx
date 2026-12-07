import React, { useCallback, useEffect, useState } from 'react';
import { fetchMonthlyReport, saveMonthlyPayroll } from '../utils/api.js';
import {
  ETHIOPIAN_MONTHS,
  formatEthiopianMonthYear,
  getEthiopianMonthRange,
  getEthiopianYearRange,
  getTodayEthiopian,
} from '../utils/ethiopianDate.js';
import { formatCurrencyETB } from '../utils/formatters.js';
import {
  validateNonNegativeDecimal,
  validateNonNegativeInteger,
} from '../utils/validation.js';
import { ChartIcon, CheckCircleIcon, UsersIcon, WalletIcon } from './Icons.jsx';

export default function MonthlyReport() {
  const todayEt = getTodayEthiopian();
  const [etMonth, setEtMonth] = useState(String(todayEt.month));
  const [etYear, setEtYear] = useState(String(todayEt.year));

  const [report, setReport] = useState(null);
  const [staffCount, setStaffCount] = useState('');
  const [totalSalary, setTotalSalary] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const etYears = getEthiopianYearRange(2018, 2025);
  const selectedLabel = formatEthiopianMonthYear(etYear, etMonth);

  const loadReport = useCallback(async (targetYear, targetMonth) => {
    try {
      setLoading(true);
      setErrorMsg('');
      const { monthKey, startDate, endDate } = getEthiopianMonthRange(
        targetYear,
        targetMonth
      );
      const data = await fetchMonthlyReport(monthKey, startDate, endDate);
      setReport(data);

      const hasSavedPayroll = Boolean(data.payroll_updated_at);
      const countVal = Number(data.staff_count || 0);
      const salaryVal = Number(data.total_salary || 0);

      setStaffCount(hasSavedPayroll && countVal > 0 ? String(countVal) : '');
      setTotalSalary(hasSavedPayroll && salaryVal > 0 ? String(salaryVal) : '');
      setFieldErrors({});
    } catch (err) {
      setErrorMsg(err.message || 'ወርሃዊ ሪፖርቱን ማምጣት አልተቻለም።');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReport(etYear, etMonth);
  }, [etYear, etMonth, loadReport]);

  const handleStaffCountChange = (e) => {
    const raw = e.target.value;
    if (raw !== '' && !/^\d+$/.test(raw)) {
      setFieldErrors((prev) => ({
        ...prev,
        staffCount: 'የሰራተኞች ብዛት አዎንታዊ ሙሉ ቁጥር ብቻ መሆን አለበት።',
      }));
      return;
    }
    setStaffCount(raw);
    setFieldErrors((prev) => ({
      ...prev,
      staffCount: validateNonNegativeInteger(raw, { label: 'የሰራተኞች ብዛት' }),
    }));
  };

  const handleSalaryChange = (e) => {
    const raw = e.target.value;
    if (raw !== '' && !/^\d*\.?\d{0,2}$/.test(raw)) {
      setFieldErrors((prev) => ({
        ...prev,
        totalSalary: 'የሰራተኞች ጠቅላላ ደሞዝ አዎንታዊ ቁጥር ብቻ መሆን አለበት።',
      }));
      return;
    }
    setTotalSalary(raw);
    setFieldErrors((prev) => ({
      ...prev,
      totalSalary: validateNonNegativeDecimal(raw, {
        required: false,
        label: 'የሰራተኞች ጠቅላላ ደሞዝ',
      }),
    }));
  };

  const handleSavePayroll = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const staffErr = validateNonNegativeInteger(staffCount, {
      label: 'የሰራተኞች ብዛት',
    });
    const salaryErr = validateNonNegativeDecimal(totalSalary, {
      required: false,
      label: 'የሰራተኞች ጠቅላላ ደሞዝ',
    });

    setFieldErrors({ staffCount: staffErr, totalSalary: salaryErr });
    if (staffErr || salaryErr) {
      setErrorMsg('እባክዎ በቀይ የተመለከቱትን መስኮች በትክክል ይሙሉ።');
      return;
    }

    const parsedStaff = staffCount.trim() === '' ? 0 : Number(staffCount);
    const parsedSalary = totalSalary.trim() === '' ? 0 : Number(totalSalary);
    const { monthKey } = getEthiopianMonthRange(etYear, etMonth);

    try {
      setSaving(true);
      const res = await saveMonthlyPayroll({
        month_year: monthKey,
        staff_count: parsedStaff,
        total_salary: parsedSalary,
      });
      setSuccessMsg(res?.message || 'የሰራተኞች ወርሃዊ ደሞዝ ተቀምጧል።');
      await loadReport(etYear, etMonth);
    } catch (err) {
      setErrorMsg(err.message || 'የሰራተኞች ደሞዝ ማስቀመጥ አልተቻለም።');
    } finally {
      setSaving(false);
    }
  };

  const totalRevenue = Number(report?.total_revenue || 0);
  const totalCollected = Number(report?.total_collected || 0);
  const totalUncollected = Number(report?.total_uncollected || 0);
  const totalMaterialCost = Number(report?.total_material_cost || 0);
  const totalPayroll = Number(report?.total_salary || 0);
  const netProfit = Number(report?.net_profit || 0);

  const renderSignedCurrency = (val) => {
    if (val < 0) return `- ${formatCurrencyETB(Math.abs(val))}`;
    if (val > 0) return formatCurrencyETB(val);
    return formatCurrencyETB(0);
  };

  const netStatusConfig =
    netProfit > 0
      ? {
          container: 'bg-emerald-50 border-emerald-200',
          iconBg: 'bg-emerald-700 text-white',
          labelColor: 'text-emerald-700',
          valueColor: 'text-emerald-700',
          label: 'የተጣራ ትርፍ',
        }
      : netProfit < 0
      ? {
          container: 'bg-red-50 border-red-200',
          iconBg: 'bg-red-700 text-white',
          labelColor: 'text-red-700',
          valueColor: 'text-red-700',
          label: 'የተጣራ ኪሳራ',
        }
      : {
          container: 'bg-stone-100 border-stone-200',
          iconBg: 'bg-stone-600 text-white',
          labelColor: 'text-stone-700',
          valueColor: 'text-stone-700',
          label: 'እኩል (ትርፍም ኪሳራም የለም — 0 ብር)',
        };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="bg-white border border-[#EAE2D6] rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#1C1917]">
            ወርሃዊ ሂሳብ እና የተጣራ ትርፍ
          </h2>
          <p className="text-xs sm:text-sm text-[#78716C] mt-1">
            በኢትዮጵያ አቆጣጠር የወሩን ገቢ፣ የጥሬ ዕቃ ወጪ እና የሰራተኞች ደሞዝ በማስላት ትርፍ ወይም ኪሳራ ይመልከቱ
          </p>
        </div>

        <div className="w-full sm:w-auto shrink-0">
          <p className="text-xs font-bold text-[#44403C] mb-1.5">
            ወር እና ዓ.ም ይምረጡ (የኢትዮጵያ አቆጣጠር)
          </p>
          <div className="grid grid-cols-2 sm:flex items-center gap-2">
            <select
              value={etMonth}
              aria-label="የኢትዮጵያ ወር"
              onChange={(e) => {
                setSuccessMsg('');
                setEtMonth(e.target.value);
              }}
              className="w-full sm:w-auto min-w-0 bg-[#FAF6F0] border border-[#EAE2D6] focus:border-[#D95B16] rounded-full px-3.5 sm:px-4 py-2.5 text-sm font-semibold text-[#1C1917] outline-none"
            >
              {ETHIOPIAN_MONTHS.map((m) => (
                <option key={m.value} value={String(m.value)}>
                  {m.name}
                </option>
              ))}
            </select>

            <select
              value={etYear}
              aria-label="የኢትዮጵያ ዓመተ ምህረት"
              onChange={(e) => {
                setSuccessMsg('');
                setEtYear(e.target.value);
              }}
              className="w-full sm:w-auto min-w-0 bg-[#FAF6F0] border border-[#EAE2D6] focus:border-[#D95B16] rounded-full px-3.5 sm:px-4 py-2.5 text-sm font-semibold text-[#1C1917] outline-none"
            >
              {etYears.map((y) => (
                <option key={y} value={String(y)}>
                  {y} ዓ.ም
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-2xl px-4 py-3 text-sm font-medium">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] rounded-2xl px-4 py-3 text-sm font-semibold flex items-center gap-2">
          <CheckCircleIcon className="w-5 h-5 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSavePayroll}
          noValidate
          className="lg:col-span-5 bg-white border border-[#EAE2D6] rounded-3xl p-5 sm:p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full bg-[#D95B16]/15 text-[#D95B16] flex items-center justify-center">
              <UsersIcon className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-[#1C1917]">
                የሰራተኞች ወርሃዊ ደሞዝ
              </h3>
              <p className="text-xs text-[#78716C]">
                ለ{selectedLabel} የሰራተኞች ክፍያ
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#44403C] mb-1.5">
              የሰራተኞች ብዛት
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={staffCount}
              onChange={handleStaffCountChange}
              placeholder="0"
              className={`w-full bg-[#FAF6F0] border rounded-xl px-4 py-3 text-sm text-[#1C1917] outline-none ${
                fieldErrors.staffCount
                  ? 'border-red-500 focus:border-red-500'
                  : 'border-[#EAE2D6] focus:border-[#D95B16]'
              }`}
            />
            {fieldErrors.staffCount && (
              <p className="text-xs font-medium text-red-600 mt-1">
                {fieldErrors.staffCount}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#44403C] mb-1.5">
              የሰራተኞች ጠቅላላ ወርሃዊ ደሞዝ (ብር)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={totalSalary}
              onChange={handleSalaryChange}
              placeholder="0"
              className={`w-full bg-[#FAF6F0] border rounded-xl px-4 py-3 text-sm text-[#1C1917] outline-none ${
                fieldErrors.totalSalary
                  ? 'border-red-500 focus:border-red-500'
                  : 'border-[#EAE2D6] focus:border-[#D95B16]'
              }`}
            />
            {fieldErrors.totalSalary && (
              <p className="text-xs font-medium text-red-600 mt-1">
                {fieldErrors.totalSalary}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={saving || loading}
            className="w-full bg-[#1C1917] hover:bg-[#292524] disabled:opacity-60 text-white font-bold text-sm py-3.5 rounded-full shadow-sm transition-all"
          >
            {saving ? 'በማስቀመጥ ላይ...' : 'ወርሃዊ ደሞዝ አስቀምጥ'}
          </button>
        </form>

        <section className="lg:col-span-7 bg-white border border-[#EAE2D6] rounded-3xl p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-full bg-[#15803D]/15 text-[#15803D] flex items-center justify-center">
                <ChartIcon className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-base font-bold text-[#1C1917]">
                  የወሩ የተጣራ ትርፍ / ኪሳራ ስሌት
                </h3>
                <p className="text-xs text-[#78716C]">
                  {selectedLabel} —{' '}
                  {loading ? '...' : `${report?.order_count || 0} ትዕዛዞች`}
                </p>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="py-10 text-center text-sm text-[#78716C]">
              የወሩ ሂሳብ በመሰላት ላይ ነው...
            </div>
          ) : (
            <div className="space-y-3">
              <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#78716C]">
                    ጠቅላላ የትዕዛዝ ዋጋ
                  </p>
                  <p className="text-[11px] text-[#78716C]">
                    በ{selectedLabel} የተመዘገቡ ትዕዛዞች ጠቅላላ ዋጋ
                  </p>
                </div>
                <p className="text-base sm:text-lg font-extrabold text-[#1C1917]">
                  {formatCurrencyETB(totalRevenue)}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-3.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#15803D]">
                      እስካሁን የተሰበሰበ ገንዘብ / ቀብድ
                    </p>
                    <p className="text-[11px] text-[#78716C]">
                      በእጅ የገባ ክፍያ
                    </p>
                  </div>
                  <p className="text-sm sm:text-base font-extrabold text-[#15803D] whitespace-nowrap">
                    {formatCurrencyETB(totalCollected)}
                  </p>
                </div>

                <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-3.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#B45309]">
                      ያልተሰበሰበ ቀሪ ክፍያ
                    </p>
                    <p className="text-[11px] text-[#78716C]">
                      ከደንበኞች የሚጠበቅ ቀሪ
                    </p>
                  </div>
                  <p className="text-sm sm:text-base font-extrabold text-[#B45309] whitespace-nowrap">
                    {formatCurrencyETB(totalUncollected)}
                  </p>
                </div>
              </div>

              <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#78716C]">
                    ጠቅላላ የጥሬ ዕቃ ወጪ
                  </p>
                  <p className="text-[11px] text-[#78716C]">
                    የክር፣ ጥለት እና ገበር ወጪዎች ድምር
                  </p>
                </div>
                <p className="text-base sm:text-lg font-extrabold text-[#D95B16]">
                  - {formatCurrencyETB(totalMaterialCost)}
                </p>
              </div>

              <div className="bg-[#FAF6F0] border border-[#EAE2D6] rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#78716C]">
                    የሰራተኞች ወርሃዊ ደሞዝ ({report?.staff_count || 0} ሰራተኞች)
                  </p>
                  <p className="text-[11px] text-[#78716C]">
                    ለ{selectedLabel} የተመዘገበ ጠቅላላ ደሞዝ
                  </p>
                </div>
                <p className="text-base sm:text-lg font-extrabold text-[#D95B16]">
                  - {formatCurrencyETB(totalPayroll)}
                </p>
              </div>

              <div
                className={`rounded-2xl p-4 sm:p-5 border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${netStatusConfig.container}`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${netStatusConfig.iconBg}`}
                  >
                    <WalletIcon className="w-5 h-5" />
                  </span>
                  <div>
                    <p className={`text-sm font-extrabold ${netStatusConfig.labelColor}`}>
                      {netStatusConfig.label}
                    </p>
                    <p className="text-[11px] text-[#57534E]">
                      ጠቅላላ የትዕዛዝ ዋጋ − (የጥሬ ዕቃ ወጪ + የሰራተኞች ደሞዝ)
                    </p>
                  </div>
                </div>
                <p
                  className={`text-xl sm:text-2xl font-extrabold whitespace-nowrap self-end sm:self-auto ${netStatusConfig.valueColor}`}
                >
                  {renderSignedCurrency(netProfit)}
                </p>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
