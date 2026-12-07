CREATE DATABASE IF NOT EXISTS habesha_tailor_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE habesha_tailor_db;

CREATE TABLE IF NOT EXISTS owners (
  id INT AUTO_INCREMENT PRIMARY KEY,
  shop_name VARCHAR(150) NOT NULL,
  owner_name VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customers (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS monthly_payrolls (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO owners (id, shop_name, owner_name, phone, password_hash)
VALUES (
  1,
  'አዲስ የሀበሻ ልብስ ስፌት ቤት',
  'የስፌት ቤት ባለቤት',
  '0911000000',
  '$2b$10$defaultOwnerSeededForSingleShopAccess000000000000000'
);
