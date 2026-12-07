import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const useSsl = process.env.DB_SSL === 'true';

export const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME || 'habesha_tailor_db',
  ssl: useSsl ? { rejectUnauthorized: false } : undefined,
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true,
  dateStrings: ['DATE'],
};

const pool = mysql.createPool(dbConfig);

export const DEFAULT_OWNER_ID = Number(process.env.DEFAULT_OWNER_ID || 1);

export default pool;
