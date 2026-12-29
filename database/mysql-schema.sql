-- bfit club MySQL / MariaDB Schema (UTF-8 MB4)
-- Import this file into your MySQL database or let the app auto-create tables on first connection.

CREATE TABLE IF NOT EXISTS bfit_stations (
  id VARCHAR(64) PRIMARY KEY,
  code VARCHAR(32) NOT NULL,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(16) NOT NULL,
  specs TEXT NOT NULL,
  capacity INT NOT NULL DEFAULT 1,
  hourly_price INT NOT NULL DEFAULT 120000,
  status VARCHAR(24) NOT NULL DEFAULT 'active',
  image VARCHAR(255) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  zone_label VARCHAR(80) NOT NULL DEFAULT 'سالن اصلی'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bfit_users (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(32) NOT NULL DEFAULT '',
  email VARCHAR(160) NOT NULL DEFAULT '',
  role VARCHAR(24) NOT NULL DEFAULT 'customer',
  active TINYINT(1) NOT NULL DEFAULT 1,
  password_hash VARCHAR(255) NULL,
  salt VARCHAR(128) NULL,
  created_at VARCHAR(48) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bfit_bookings (
  id VARCHAR(64) PRIMARY KEY,
  tracking_code VARCHAR(32) NOT NULL,
  station_id VARCHAR(64) NOT NULL,
  station_code VARCHAR(32) NOT NULL,
  station_name VARCHAR(120) NOT NULL,
  category VARCHAR(16) NOT NULL,
  customer_name VARCHAR(120) NOT NULL,
  customer_phone VARCHAR(32) NOT NULL,
  customer_email VARCHAR(160) NULL,
  user_id VARCHAR(64) NULL,
  booking_date VARCHAR(16) NOT NULL,
  jalali_date VARCHAR(64) NOT NULL,
  start_hour INT NOT NULL,
  duration_hours INT NOT NULL,
  total_price INT NOT NULL,
  notes TEXT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'pending',
  payment_status VARCHAR(24) NOT NULL DEFAULT 'in_person',
  payment_authority VARCHAR(128) NULL,
  created_at VARCHAR(48) NOT NULL,
  INDEX idx_bookings_date (booking_date),
  INDEX idx_bookings_station (station_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bfit_articles (
  id VARCHAR(64) PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  summary TEXT NOT NULL,
  content LONGTEXT NOT NULL,
  category VARCHAR(48) NOT NULL,
  image VARCHAR(255) NOT NULL,
  author VARCHAR(100) NOT NULL,
  published_at VARCHAR(16) NOT NULL,
  jalali_date VARCHAR(64) NOT NULL,
  read_time_minutes INT NOT NULL DEFAULT 3
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bfit_feedback (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  contact VARCHAR(160) NOT NULL DEFAULT '',
  type VARCHAR(32) NOT NULL,
  rating INT NOT NULL DEFAULT 5,
  message TEXT NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'new',
  admin_note TEXT NULL,
  created_at VARCHAR(48) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bfit_notification_logs (
  id VARCHAR(64) PRIMARY KEY,
  booking_id VARCHAR(64) NULL,
  tracking_code VARCHAR(32) NULL,
  channel VARCHAR(16) NOT NULL,
  recipient VARCHAR(160) NOT NULL,
  subject VARCHAR(200) NOT NULL,
  body TEXT NOT NULL,
  status VARCHAR(24) NOT NULL,
  provider VARCHAR(24) NOT NULL,
  detail TEXT NOT NULL,
  created_at VARCHAR(48) NOT NULL,
  INDEX idx_logs_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bfit_app_settings (
  setting_key VARCHAR(64) PRIMARY KEY,
  setting_value LONGTEXT NOT NULL,
  updated_at VARCHAR(48) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bfit_admin_auth (
  id VARCHAR(32) PRIMARY KEY,
  username VARCHAR(80) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  salt VARCHAR(128) NOT NULL,
  updated_at VARCHAR(48) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
