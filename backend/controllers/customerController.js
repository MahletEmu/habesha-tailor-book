import pool, { DEFAULT_OWNER_ID } from '../config/db.js';

export async function getCustomers(req, res, next) {
  try {
    const { phone, search } = req.query;

    if (phone && phone.trim()) {
      const normalized = phone.trim();
      const [exactRows] = await pool.query(
        `SELECT c.id, c.full_name, c.phone, c.gender, c.created_at,
                COUNT(o.id) AS order_count
         FROM customers c
         LEFT JOIN orders o ON o.customer_id = c.id
         WHERE c.owner_id = ? AND c.phone = ?
         GROUP BY c.id`,
        [DEFAULT_OWNER_ID, normalized]
      );

      return res.json({
        customer: exactRows[0] || null,
        customers: exactRows,
      });
    }

    const conditions = ['c.owner_id = ?'];
    const params = [DEFAULT_OWNER_ID];

    if (search && search.trim()) {
      const term = `%${search.trim()}%`;
      conditions.push('(c.full_name LIKE ? OR c.phone LIKE ?)');
      params.push(term, term);
    }

    const [rows] = await pool.query(
      `SELECT c.id, c.full_name, c.phone, c.gender, c.created_at,
              COUNT(o.id) AS order_count,
              MAX(o.created_at) AS last_order_at
       FROM customers c
       LEFT JOIN orders o ON o.customer_id = c.id
       WHERE ${conditions.join(' AND ')}
       GROUP BY c.id
       ORDER BY c.created_at DESC`,
      params
    );

    return res.json({
      customer: null,
      customers: rows,
    });
  } catch (err) {
    return next(err);
  }
}
