import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import pool, { DEFAULT_OWNER_ID } from './config/db.js';
import { UPLOADS_DIR } from './config/upload.js';
import orderRoutes from './routes/orderRoutes.js';
import customerRoutes from './routes/customerRoutes.js';
import reportRoutes from './routes/reportRoutes.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || '*',
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/api/health', async (_req, res) => {
  try {
    const [owners] = await pool.query(
      'SELECT id, shop_name, owner_name FROM owners WHERE id = ?',
      [DEFAULT_OWNER_ID]
    );
    return res.json({
      status: 'ok',
      shop: owners[0] || null,
    });
  } catch (err) {
    return res.status(500).json({
      status: 'error',
      message: 'የዳታቤዝ ግንኙነት አልተሳካም።',
      detail: err.message,
    });
  }
});

app.use('/api/orders', orderRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/reports', reportRoutes);

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'የፎቶው መጠን ከ 8MB መብለጥ የለበትም።' });
    }
    return res.status(400).json({ message: 'ፎቶውን በመጫን ላይ ችግር ተፈጥሯል።' });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode < 500
      ? err.message
      : 'በሲስተሙ ውስጥ ያልተጠበቀ ችግር ተፈጥሯል። እባክዎ ዳግም ይሞክሩ።';

  if (statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  return res.status(statusCode).json({ message });
});

app.listen(PORT, () => {
  console.log(`Habesha Tailor API listening on http://localhost:${PORT}`);
});
