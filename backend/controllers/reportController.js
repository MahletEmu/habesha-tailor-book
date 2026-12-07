import pool, { DEFAULT_OWNER_ID } from '../config/db.js';
import {
  ISO_DATE_REGEX,
  parseStrictNonNegativeNumber,
} from '../utils/validation.js';

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-3])$/;

function getCurrentMonthYear() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export async function getMonthlyReport(req, res, next) {
  try {
    const monthYear = (req.query.month || getCurrentMonthYear()).trim();
    const startDate = (req.query.startDate || '').trim();
    const endDate = (req.query.endDate || '').trim();

    if (!MONTH_PATTERN.test(monthYear)) {
      return res.status(400).json({ message: 'እባክዎ ትክክለኛ ወር እና ዓመት ይምረጡ።' });
    }

    const hasDateRange = Boolean(startDate || endDate);
    if (hasDateRange) {
      if (!ISO_DATE_REGEX.test(startDate) || !ISO_DATE_REGEX.test(endDate)) {
        return res.status(400).json({ message: 'እባክዎ ትክክለኛ የወር ቀን ክልል ይምረጡ።' });
      }
      if (startDate > endDate) {
        return res.status(400).json({ message: 'የመጀመሪያው ቀን ከመጨረሻው ቀን መብለጥ የለበትም።' });
      }
    }

    const orderWhereClause = hasDateRange
      ? 'owner_id = ? AND DATE(created_at) BETWEEN ? AND ?'
      : "owner_id = ? AND DATE_FORMAT(created_at, '%Y-%m') = ?";
    const orderParams = hasDateRange
      ? [DEFAULT_OWNER_ID, startDate, endDate]
      : [DEFAULT_OWNER_ID, monthYear];

    const [orderMetrics] = await pool.query(
      `SELECT
         COUNT(*) AS order_count,
         COALESCE(SUM(total_price), 0) AS total_revenue,
         COALESCE(SUM(advance_paid), 0) AS total_collected,
         COALESCE(SUM(total_price - advance_paid), 0) AS total_uncollected,
         COALESCE(SUM(material_cost), 0) AS total_material_cost
       FROM orders
       WHERE ${orderWhereClause}`,
      orderParams
    );

    const [payrollRows] = await pool.query(
      `SELECT staff_count, total_salary, updated_at
       FROM monthly_payrolls
       WHERE owner_id = ? AND month_year = ?`,
      [DEFAULT_OWNER_ID, monthYear]
    );

    const metrics = orderMetrics[0] || {};
    const payroll = payrollRows[0] || {
      staff_count: 0,
      total_salary: 0,
      updated_at: null,
    };

    const totalRevenue = Number(metrics.total_revenue || 0);
    const totalCollected = Number(metrics.total_collected || 0);
    const totalUncollected = Number(metrics.total_uncollected || 0);
    const totalMaterialCost = Number(metrics.total_material_cost || 0);
    const totalSalary = Number(payroll.total_salary || 0);
    const totalExpenses = Number((totalMaterialCost + totalSalary).toFixed(2));
    const netProfit = Number((totalRevenue - totalExpenses).toFixed(2));
    const cashNet = Number((totalCollected - totalExpenses).toFixed(2));

    return res.json({
      month_year: monthYear,
      start_date: startDate || null,
      end_date: endDate || null,
      order_count: Number(metrics.order_count || 0),
      total_revenue: totalRevenue,
      total_collected: totalCollected,
      total_uncollected: totalUncollected,
      total_material_cost: totalMaterialCost,
      staff_count: Number(payroll.staff_count || 0),
      total_salary: totalSalary,
      payroll_updated_at: payroll.updated_at,
      net_profit: netProfit,
      cash_net: cashNet,
    });
  } catch (err) {
    return next(err);
  }
}

export async function upsertMonthlyPayroll(req, res, next) {
  const { month_year, staff_count, total_salary } = req.body;
  const monthYear = (month_year || '').trim();

  if (!MONTH_PATTERN.test(monthYear)) {
    return res.status(400).json({ message: 'እባክዎ ትክክለኛ ወር እና ዓመት ይምረጡ።' });
  }

  const staffCheck = parseStrictNonNegativeNumber(staff_count, {
    required: false,
    integer: true,
  });
  const salaryCheck = parseStrictNonNegativeNumber(total_salary, {
    required: false,
  });

  if (!staffCheck.valid) {
    return res.status(400).json({ message: 'የሰራተኞች ብዛት አዎንታዊ ሙሉ ቁጥር ብቻ መሆን አለበት።' });
  }
  if (!salaryCheck.valid) {
    return res.status(400).json({ message: 'የሰራተኞች ጠቅላላ ደሞዝ አዎንታዊ ቁጥር ብቻ መሆን አለበት።' });
  }

  const parsedStaff = staffCheck.value;
  const parsedSalary = salaryCheck.value;

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query(
      `INSERT INTO monthly_payrolls (owner_id, month_year, staff_count, total_salary)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         staff_count = VALUES(staff_count),
         total_salary = VALUES(total_salary)`,
      [DEFAULT_OWNER_ID, monthYear, parsedStaff, parsedSalary]
    );

    const [savedRows] = await conn.query(
      `SELECT month_year, staff_count, total_salary, updated_at
       FROM monthly_payrolls
       WHERE owner_id = ? AND month_year = ?`,
      [DEFAULT_OWNER_ID, monthYear]
    );

    await conn.commit();

    return res.json({
      message: 'የሰራተኞች ወርሃዊ ደሞዝ በተሳካ ሁኔታ ተቀምጧል።',
      payroll: savedRows[0],
    });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
}
