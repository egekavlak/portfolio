-- ════════════════════════════════════════════════
-- portfolio_db.sql
-- Veritabanı şeması ve örnek veriler
-- Author: Ad Soyad
-- Kullanım: phpMyAdmin > Import > Bu dosyayı seç
-- ════════════════════════════════════════════════

CREATE DATABASE IF NOT EXISTS portfolio_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE portfolio_db;

-- ──────────────────────────────────────
-- 1. Projeler tablosu
-- ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS projects (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(200)  NOT NULL,
  description TEXT          NOT NULL,
  bullets     TEXT          NULL,          -- kartta görünen maddeler (her satır bir madde)
  category    VARCHAR(30)   NOT NULL DEFAULT 'web',   -- mobile, web, ai, game, security (includes/projects_data.php)
  tags        VARCHAR(300)  DEFAULT '',
  emoji       VARCHAR(10)   DEFAULT '🖥️',
  demo_url    VARCHAR(500)  DEFAULT '',
  github_url  VARCHAR(500)  DEFAULT '',
  is_active   TINYINT(1)    DEFAULT 1,
  sort_order  INT           NOT NULL DEFAULT 0,   -- küçük sayı önce gösterilir
  created_at  DATETIME      DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME      DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ──────────────────────────────────────
-- 2. Mesajlar tablosu
-- ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS messages (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(150) NOT NULL,
  email      VARCHAR(200) NOT NULL,
  subject    VARCHAR(300) NOT NULL,
  message    TEXT         NOT NULL,
  status     ENUM('new','read') DEFAULT 'new',
  ip_address VARCHAR(45)  DEFAULT '',
  created_at DATETIME     DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ──────────────────────────────────────
-- 3. Admin tablosu
-- ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS admins (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(80)  NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at    DATETIME     DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ──────────────────────────────────────
-- 3b. CV bilgileri (admin panelinden düzenlenir, tek satır JSON)
--     Tablo yoksa ilk kayıtta otomatik oluşturulur.
-- ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS cv_profile (
  id         INT PRIMARY KEY,
  data       MEDIUMTEXT NOT NULL,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ──────────────────────────────────────
-- 4. Örnek Admin Kullanıcısı
-- Kullanıcı adı : admin
-- Şifre         : Admin123!
-- (password_hash = password_hash('Admin123!', PASSWORD_BCRYPT))
-- ──────────────────────────────────────
INSERT INTO admins (username, password_hash) VALUES
('admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi');
-- NOT: Yukarıdaki hash 'password' için üretilmiştir.
-- Kendi şifreni üretmek için create_admin.php dosyasını çalıştır.

-- ──────────────────────────────────────
-- 5. Örnek Projeler
-- ──────────────────────────────────────
-- Projeler ilk bağlantıda includes/projects_data.php'den otomatik eklenir (schema.php › migrateContentV2).

-- ──────────────────────────────────────
-- 6. Örnek Mesajlar
-- ──────────────────────────────────────
INSERT INTO messages (name, email, subject, message, status) VALUES
('Test Kullanıcı', 'test@example.com', 'İş Teklifi',     'Merhaba, projenizi inceledim ve iş birliği yapmak istiyorum.', 'new'),
('Ahmet Yılmaz',  'ahmet@mail.com',   'Proje Sorusu',   'Portfolyo projeniz hakkında birkaç sorum var.', 'read');
