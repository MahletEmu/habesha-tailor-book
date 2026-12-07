import fs from 'fs';
import path from 'path';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import pool, { dbConfig } from '../config/db.js';
import { UPLOADS_DIR } from '../config/upload.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const TABLE_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS owners (
    id INT AUTO_INCREMENT PRIMARY KEY,
    shop_name VARCHAR(150) NOT NULL,
    owner_name VARCHAR(150) NOT NULL,
    phone VARCHAR(30) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS customers (
    id INT AUTO_INCREMENT PRIMARY KEY,
    owner_id INT NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    gender VARCHAR(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_owner_phone (owner_id, phone),
    CONSTRAINT fk_customers_owner
      FOREIGN KEY (owner_id) REFERENCES owners(id)
      ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    owner_id INT NOT NULL,
    customer_id INT NOT NULL,
    cloth_type VARCHAR(120) NOT NULL,
    measurements JSON NOT NULL,
    design_photo_url VARCHAR(500) NULL,
    notes TEXT NULL,
    due_date DATE NOT NULL,
    status VARCHAR(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'አልተጀመረም',
    total_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    advance_paid DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    material_cost DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_orders_owner_created (owner_id, created_at),
    INDEX idx_orders_owner_due (owner_id, due_date),
    INDEX idx_orders_owner_status (owner_id, status),
    CONSTRAINT fk_orders_owner
      FOREIGN KEY (owner_id) REFERENCES owners(id)
      ON DELETE CASCADE,
    CONSTRAINT fk_orders_customer
      FOREIGN KEY (customer_id) REFERENCES customers(id)
      ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS monthly_payrolls (
    id INT AUTO_INCREMENT PRIMARY KEY,
    owner_id INT NOT NULL,
    month_year CHAR(7) NOT NULL,
    staff_count INT NOT NULL DEFAULT 0,
    total_salary DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_owner_month (owner_id, month_year),
    CONSTRAINT fk_payrolls_owner
      FOREIGN KEY (owner_id) REFERENCES owners(id)
      ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

async function ensureLocalDatabaseIfNeeded() {
  if (process.env.DB_SSL === 'true') {
    return;
  }

  const isLocalHost =
    dbConfig.host === 'localhost' || dbConfig.host === '127.0.0.1';
  if (!isLocalHost) {
    return;
  }

  try {
    await pool.query('SELECT 1');
  } catch (err) {
    if (err.code !== 'ER_BAD_DB_ERROR') {
      throw err;
    }

    const adminConn = await mysql.createConnection({
      host: dbConfig.host,
      port: dbConfig.port,
      user: dbConfig.user,
      password: dbConfig.password,
      charset: 'utf8mb4',
    });

    try {
      const safeDbName = dbConfig.database.replace(/`/g, '');
      await adminConn.query(
        `CREATE DATABASE IF NOT EXISTS \`${safeDbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
    } finally {
      await adminConn.end();
    }
  }
}

export async function initDatabase() {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  await ensureLocalDatabaseIfNeeded();

  const connection = await pool.getConnection();
  try {
    for (const stmt of TABLE_STATEMENTS) {
      await connection.query(stmt);
    }

    const [statusCols] = await connection.query(
      "SHOW COLUMNS FROM orders LIKE 'status'"
    );
    if (statusCols[0] && !String(statusCols[0].Type).startsWith('varchar')) {
      await connection.query(
        "ALTER TABLE orders MODIFY status VARCHAR(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'አልተጀመረም'"
      );
    }

    const [genderCols] = await connection.query(
      "SHOW COLUMNS FROM customers LIKE 'gender'"
    );
    if (genderCols[0] && !String(genderCols[0].Type).startsWith('varchar')) {
      await connection.query(
        'ALTER TABLE customers MODIFY gender VARCHAR(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL'
      );
    }

    await connection.query(
      `INSERT IGNORE INTO owners (id, shop_name, owner_name, phone, password_hash)
       VALUES (?, ?, ?, ?, ?)`,
      [
        1,
        'አዲስ የሀበሻ ልብስ ስፌት ቤት',
        'የስፌት ቤት ባለቤት',
        '0911000000',
        '$2b$10$defaultOwnerSeededForSingleShopAccess000000000000000',
      ]
    );

    console.log(`Database '${dbConfig.database}' tables initialized successfully.`);
  } finally {
    connection.release();
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isDirectRun) {
  initDatabase()
    .then(() => pool.end())
    .catch((err) => {
      console.error('Database initialization failed:', err.message || err.code || err);
      process.exit(1);
    });
}
