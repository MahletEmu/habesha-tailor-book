import fs from 'fs';
import pool, { DEFAULT_OWNER_ID } from '../config/db.js';
import {
  ISO_DATE_REGEX,
  isValidCustomerName,
  isValidEthiopianPhone,
  parseStrictNonNegativeNumber,
} from '../utils/validation.js';

export const ALLOWED_STATUSES = [
  'አልተጀመረም',
  'እየተሰፋ ነው',
  'አልቋል',
  'ተረክቧል',
];

export const ALLOWED_GENDERS = ['ሴት', 'ወንድ'];
export const DEFAULT_INITIAL_STATUS = 'አልተጀመረም';

function safeParseMeasurements(raw) {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function formatOrderRow(row) {
  const totalPrice = Number(row.total_price || 0);
  const advancePaid = Number(row.advance_paid || 0);
  const materialCost = Number(row.material_cost || 0);

  return {
    id: row.id,
    owner_id: row.owner_id,
    customer_id: row.customer_id,
    full_name: row.full_name,
    phone: row.phone,
    gender: row.gender,
    cloth_type: row.cloth_type,
    measurements: safeParseMeasurements(row.measurements),
    design_photo_url: row.design_photo_url,
    notes: row.notes || '',
    due_date: row.due_date,
    status: row.status,
    total_price: totalPrice,
    advance_paid: advancePaid,
    remaining_balance: Number((totalPrice - advancePaid).toFixed(2)),
    material_cost: materialCost,
    created_at: row.created_at,
  };
}

function removeUploadedFileIfPresent(file) {
  if (file?.path && fs.existsSync(file.path)) {
    fs.unlink(file.path, () => {});
  }
}

function parseMeasurementsInput(measurements) {
  if (!measurements) return { valid: true, value: {} };
  try {
    const parsed =
      typeof measurements === 'string' ? JSON.parse(measurements) : measurements;
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return { valid: false, value: {} };
    }
    return { valid: true, value: parsed };
  } catch {
    return { valid: false, value: {} };
  }
}

function validateOrderFinancialsAndFields({
  cloth_type,
  due_date,
  total_price,
  advance_paid,
  material_cost,
  measurements,
}) {
  const trimmedClothType = (cloth_type || '').trim();
  if (!trimmedClothType) {
    return { error: 'እባክዎ የልብሱን አይነት ይምረጡ።' };
  }
  if (!due_date || !ISO_DATE_REGEX.test(String(due_date).trim())) {
    return { error: 'እባክዎ የሚረከብበትን ቀን በትክክል ይምረጡ።' };
  }

  const totalCheck = parseStrictNonNegativeNumber(total_price, { required: true });
  if (!totalCheck.valid) {
    return { error: 'ጠቅላላ የስፌት ዋጋ አዎንታዊ ቁጥር ብቻ መሆን አለበት።' };
  }

  const advanceCheck = parseStrictNonNegativeNumber(advance_paid, { required: false });
  if (!advanceCheck.valid) {
    return { error: 'የተከፈለ ቀብድ አዎንታዊ ቁጥር ብቻ መሆን አለበት።' };
  }

  if (advanceCheck.value > totalCheck.value) {
    return { error: 'ቀብድ ከጠቅላላ ዋጋ ሊበልጥ አይችልም።' };
  }

  const materialCheck = parseStrictNonNegativeNumber(material_cost, { required: false });
  if (!materialCheck.valid) {
    return { error: 'የጥሬ ዕቃ ወጪ አዎንታዊ ቁጥር ብቻ መሆን አለበት።' };
  }

  const measurementsCheck = parseMeasurementsInput(measurements);
  if (!measurementsCheck.valid) {
    return { error: 'የልኬት መረጃው ትክክለኛ አይደለም።' };
  }

  return {
    error: null,
    data: {
      cloth_type: trimmedClothType,
      due_date: String(due_date).trim(),
      total_price: totalCheck.value,
      advance_paid: advanceCheck.value,
      material_cost: materialCheck.value,
      measurements: measurementsCheck.value,
    },
  };
}

export async function createOrder(req, res, next) {
  const {
    full_name,
    phone,
    gender,
    cloth_type,
    measurements,
    notes,
    due_date,
    total_price,
    advance_paid,
    material_cost,
  } = req.body;

  const trimmedName = (full_name || '').trim();
  const trimmedPhone = (phone || '').trim();

  if (!isValidCustomerName(trimmedName)) {
    removeUploadedFileIfPresent(req.file);
    return res.status(400).json({
      message: 'ስም ቁጥር ወይም ምልክት መያዝ አይችልም፤ እባክዎ ፊደል ብቻ ያስገቡ።',
    });
  }
  if (!isValidEthiopianPhone(trimmedPhone)) {
    removeUploadedFileIfPresent(req.file);
    return res.status(400).json({
      message: 'እባክዎ ትክክለኛ የስልክ ቁጥር (10 አሃዝ ቁጥር ብቻ) ያስገቡ።',
    });
  }
  if (!ALLOWED_GENDERS.includes(gender)) {
    removeUploadedFileIfPresent(req.file);
    return res.status(400).json({
      message: 'እባክዎ ትክክለኛ ጾታ (ሴት ወይም ወንድ) ይምረጡ።',
    });
  }

  const validation = validateOrderFinancialsAndFields({
    cloth_type,
    due_date,
    total_price,
    advance_paid,
    material_cost,
    measurements,
  });

  if (validation.error) {
    removeUploadedFileIfPresent(req.file);
    return res.status(400).json({ message: validation.error });
  }

  const validated = validation.data;
  const designPhotoUrl = req.file ? `/uploads/${req.file.filename}` : null;
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [existingCustomers] = await conn.query(
      'SELECT id FROM customers WHERE owner_id = ? AND phone = ? FOR UPDATE',
      [DEFAULT_OWNER_ID, trimmedPhone]
    );

    let customerId;
    if (existingCustomers.length > 0) {
      customerId = existingCustomers[0].id;
      await conn.query(
        'UPDATE customers SET full_name = ?, gender = ? WHERE id = ?',
        [trimmedName, gender, customerId]
      );
    } else {
      const [customerResult] = await conn.query(
        'INSERT INTO customers (owner_id, full_name, phone, gender) VALUES (?, ?, ?, ?)',
        [DEFAULT_OWNER_ID, trimmedName, trimmedPhone, gender]
      );
      customerId = customerResult.insertId;
    }

    const [orderResult] = await conn.query(
      `INSERT INTO orders (
        owner_id, customer_id, cloth_type, measurements, design_photo_url,
        notes, due_date, status, total_price, advance_paid, material_cost
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        DEFAULT_OWNER_ID,
        customerId,
        validated.cloth_type,
        JSON.stringify(validated.measurements),
        designPhotoUrl,
        (notes || '').trim() || null,
        validated.due_date,
        DEFAULT_INITIAL_STATUS,
        validated.total_price,
        validated.advance_paid,
        validated.material_cost,
      ]
    );

    const [rows] = await conn.query(
      `SELECT o.*, c.full_name, c.phone, c.gender
       FROM orders o
       INNER JOIN customers c ON c.id = o.customer_id
       WHERE o.id = ? AND o.owner_id = ?`,
      [orderResult.insertId, DEFAULT_OWNER_ID]
    );

    await conn.commit();

    return res.status(201).json({
      message: 'ትዕዛዙ በተሳካ ሁኔታ ተመዝግቧል።',
      order: formatOrderRow(rows[0]),
    });
  } catch (err) {
    await conn.rollback();
    removeUploadedFileIfPresent(req.file);
    return next(err);
  } finally {
    conn.release();
  }
}

export async function getOrders(req, res, next) {
  try {
    const { status, search, cloth_type, urgent } = req.query;

    const conditions = ['o.owner_id = ?'];
    const params = [DEFAULT_OWNER_ID];

    if (status && status !== 'ሁሉም') {
      conditions.push('o.status = ?');
      params.push(status);
    }

    if (cloth_type && cloth_type !== 'ሁሉም') {
      conditions.push('o.cloth_type = ?');
      params.push(cloth_type);
    }

    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      conditions.push('(c.full_name LIKE ? OR c.phone LIKE ?)');
      params.push(term, term);
    }

    if (urgent === 'true') {
      conditions.push("o.status IN ('አልተጀመረም', 'እየተሰፋ ነው')");
      conditions.push('o.due_date <= DATE_ADD(CURDATE(), INTERVAL 2 DAY)');
    }

    const whereClause = conditions.join(' AND ');

    const [rows] = await pool.query(
      `SELECT o.*, c.full_name, c.phone, c.gender
       FROM orders o
       INNER JOIN customers c ON c.id = o.customer_id
       WHERE ${whereClause}
       ORDER BY
         CASE WHEN o.status IN ('አልተጀመረም', 'እየተሰፋ ነው') THEN 0 ELSE 1 END,
         o.due_date ASC,
         o.created_at DESC`,
      params
    );

    const [summaryRows] = await pool.query(
      `SELECT
         COUNT(*) AS total_orders,
         SUM(CASE WHEN status = 'እየተሰፋ ነው' THEN 1 ELSE 0 END) AS in_progress_count,
         SUM(CASE WHEN status IN ('አልተጀመረም', 'እየተሰፋ ነው') THEN 1 ELSE 0 END) AS active_count,
         SUM(CASE WHEN status IN ('አልተጀመረም', 'እየተሰፋ ነው') AND due_date <= DATE_ADD(CURDATE(), INTERVAL 2 DAY) THEN 1 ELSE 0 END) AS due_soon_count,
         SUM(CASE WHEN status = 'አልቋል' THEN 1 ELSE 0 END) AS ready_count
       FROM orders
       WHERE owner_id = ?`,
      [DEFAULT_OWNER_ID]
    );

    return res.json({
      orders: rows.map(formatOrderRow),
      summary: {
        total_orders: Number(summaryRows[0]?.total_orders || 0),
        in_progress_count: Number(summaryRows[0]?.in_progress_count || 0),
        active_count: Number(summaryRows[0]?.active_count || 0),
        due_soon_count: Number(summaryRows[0]?.due_soon_count || 0),
        ready_count: Number(summaryRows[0]?.ready_count || 0),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateOrder(req, res, next) {
  const orderId = Number(req.params.id);
  console.log('[PUT /api/orders/:id]', {
    orderId,
    body: req.body,
    hasFile: Boolean(req.file),
  });

  if (!Number.isInteger(orderId) || orderId <= 0) {
    removeUploadedFileIfPresent(req.file);
    return res.status(400).json({ message: 'ትክክለኛ የትዕዛዝ መለያ አልተገኘም።' });
  }

  const {
    full_name,
    phone,
    gender,
    cloth_type,
    measurements,
    notes,
    due_date,
    status,
    total_price,
    advance_paid,
    material_cost,
  } = req.body;

  const trimmedStatus = String(status || '').trim();
  if (!ALLOWED_STATUSES.includes(trimmedStatus)) {
    removeUploadedFileIfPresent(req.file);
    return res.status(400).json({ message: 'የተመረጠው የትዕዛዝ ሁኔታ ትክክለኛ አይደለም።' });
  }

  const hasCustomerFields =
    full_name !== undefined || phone !== undefined || gender !== undefined;

  if (hasCustomerFields) {
    if (!isValidCustomerName(full_name)) {
      removeUploadedFileIfPresent(req.file);
      return res.status(400).json({
        message: 'ስም ቁጥር ወይም ምልክት መያዝ አይችልም፤ እባክዎ ፊደል ብቻ ያስገቡ።',
      });
    }
    if (!isValidEthiopianPhone(phone)) {
      removeUploadedFileIfPresent(req.file);
      return res.status(400).json({
        message: 'እባክዎ ትክክለኛ የስልክ ቁጥር (10 አሃዝ ቁጥር ብቻ) ያስገቡ።',
      });
    }
    if (!ALLOWED_GENDERS.includes(gender)) {
      removeUploadedFileIfPresent(req.file);
      return res.status(400).json({
        message: 'እባክዎ ትክክለኛ ጾታ (ሴት ወይም ወንድ) ይምረጡ።',
      });
    }
  }

  const validation = validateOrderFinancialsAndFields({
    cloth_type,
    due_date,
    total_price,
    advance_paid,
    material_cost,
    measurements,
  });

  if (validation.error) {
    removeUploadedFileIfPresent(req.file);
    return res.status(400).json({ message: validation.error });
  }

  const validated = validation.data;
  if (trimmedStatus === 'ተረክቧል' && validated.advance_paid < validated.total_price) {
    removeUploadedFileIfPresent(req.file);
    return res.status(400).json({
      message: "ትዕዛዙ 'ተረክቧል' ከመባሉ በፊት ሙሉ ክፍያው መጠናቀቅ አለበት።",
    });
  }

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [existingRows] = await conn.query(
      'SELECT id, customer_id, design_photo_url FROM orders WHERE id = ? AND owner_id = ? FOR UPDATE',
      [orderId, DEFAULT_OWNER_ID]
    );

    if (existingRows.length === 0) {
      await conn.rollback();
      removeUploadedFileIfPresent(req.file);
      return res.status(404).json({ message: 'ትዕዛዙ አልተገኘም።' });
    }

    const existingOrder = existingRows[0];

    if (hasCustomerFields) {
      const trimmedName = String(full_name).trim();
      const trimmedPhone = String(phone).trim();

      const [duplicatePhoneRows] = await conn.query(
        'SELECT id FROM customers WHERE owner_id = ? AND phone = ? AND id <> ? FOR UPDATE',
        [DEFAULT_OWNER_ID, trimmedPhone, existingOrder.customer_id]
      );

      if (duplicatePhoneRows.length > 0) {
        await conn.rollback();
        removeUploadedFileIfPresent(req.file);
        return res.status(400).json({
          message: 'ይህ ስልክ ቁጥር በሌላ ደንበኛ ስም ተመዝግቧል።',
        });
      }

      await conn.query(
        'UPDATE customers SET full_name = ?, phone = ?, gender = ? WHERE id = ?',
        [trimmedName, trimmedPhone, gender, existingOrder.customer_id]
      );
    }

    const designPhotoUrl = req.file
      ? `/uploads/${req.file.filename}`
      : existingOrder.design_photo_url;

    await conn.query(
      `UPDATE orders
       SET cloth_type = ?,
           measurements = ?,
           design_photo_url = ?,
           notes = ?,
           due_date = ?,
           status = ?,
           total_price = ?,
           advance_paid = ?,
           material_cost = ?
       WHERE id = ? AND owner_id = ?`,
      [
        validated.cloth_type,
        JSON.stringify(validated.measurements),
        designPhotoUrl,
        (notes || '').trim() || null,
        validated.due_date,
        trimmedStatus,
        validated.total_price,
        validated.advance_paid,
        validated.material_cost,
        orderId,
        DEFAULT_OWNER_ID,
      ]
    );

    const [rows] = await conn.query(
      `SELECT o.*, c.full_name, c.phone, c.gender
       FROM orders o
       INNER JOIN customers c ON c.id = o.customer_id
       WHERE o.id = ? AND o.owner_id = ?`,
      [orderId, DEFAULT_OWNER_ID]
    );

    await conn.commit();

    return res.json({
      message: 'ለውጦቹ በተሳካ ሁኔታ ተቀምጠዋል!',
      order: formatOrderRow(rows[0]),
    });
  } catch (err) {
    await conn.rollback();
    removeUploadedFileIfPresent(req.file);
    return next(err);
  } finally {
    conn.release();
  }
}

export async function updateOrderStatus(req, res, next) {
  const orderId = Number(req.params.id);
  const { status } = req.body;

  if (!Number.isInteger(orderId) || orderId <= 0) {
    return res.status(400).json({ message: 'ትክክለኛ የትዕዛዝ መለያ አልተገኘም።' });
  }
  if (!ALLOWED_STATUSES.includes(status)) {
    return res.status(400).json({ message: 'የተመረጠው የትዕዛዝ ሁኔታ ትክክለኛ አይደለም።' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    if (status === 'ተረክቧል') {
      const [existingPaymentRows] = await conn.query(
        'SELECT total_price, advance_paid FROM orders WHERE id = ? AND owner_id = ? FOR UPDATE',
        [orderId, DEFAULT_OWNER_ID]
      );
      if (existingPaymentRows.length === 0) {
        await conn.rollback();
        return res.status(404).json({ message: 'ትዕዛዙ አልተገኘም።' });
      }
      const total = Number(existingPaymentRows[0].total_price || 0);
      const paid = Number(existingPaymentRows[0].advance_paid || 0);
      if (paid < total) {
        await conn.rollback();
        return res.status(400).json({
          message: "ትዕዛዙ 'ተረክቧል' ከመባሉ በፊት ሙሉ ክፍያው መጠናቀቅ አለበት።",
        });
      }
    }

    const [result] = await conn.query(
      'UPDATE orders SET status = ? WHERE id = ? AND owner_id = ?',
      [status, orderId, DEFAULT_OWNER_ID]
    );

    if (result.affectedRows === 0) {
      await conn.rollback();
      return res.status(404).json({ message: 'ትዕዛዙ አልተገኘም።' });
    }

    const [rows] = await conn.query(
      `SELECT o.*, c.full_name, c.phone, c.gender
       FROM orders o
       INNER JOIN customers c ON c.id = o.customer_id
       WHERE o.id = ? AND o.owner_id = ?`,
      [orderId, DEFAULT_OWNER_ID]
    );

    await conn.commit();

    return res.json({
      message: 'የትዕዛዙ ሁኔታ ተዘምኗል።',
      order: formatOrderRow(rows[0]),
    });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
}
