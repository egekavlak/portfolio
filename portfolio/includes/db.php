<?php
/**
 * includes/db.php
 * Veritabanı bağlantısı (PDO) — SQLite (varsayılan) veya MySQL.
 *
 * SQLite: Kurulum gerekmez. İlk açılışta data/portfolio.sqlite dosyası
 *         tablolar, admin hesabı ve örnek projelerle otomatik oluşturulur.
 * MySQL : MAMP/XAMPP ile çalıştırmak için DB_DRIVER'ı 'mysql' yap ve
 *         aşağıdaki bağlantı bilgilerini doldur (sql/portfolio_db.sql'i içe aktar).
 */

define('DB_DRIVER', 'sqlite');   // 'sqlite' | 'mysql'

date_default_timezone_set('Europe/Istanbul');

// SQLite
// PORTFOLIO_DB ortam değişkeni verilirse o dosya kullanılır (testler gerçek veriye dokunmasın diye)
define('DB_SQLITE_PATH', getenv('PORTFOLIO_DB') ?: __DIR__ . '/../data/portfolio.sqlite');

// MySQL (yalnızca DB_DRIVER = 'mysql' iken kullanılır)
define('DB_HOST', '127.0.0.1');
define('DB_PORT', 8889);          // MAMP: 8889 · XAMPP: 3306
define('DB_USER', 'root');
define('DB_PASS', 'root');
define('DB_NAME', 'portfolio_db');
define('DB_CHARSET', 'utf8mb4');

/** Bağlantıyı kurar; hata olursa exception fırlatır. Tek bağlantı paylaşılır. */
function dbConnect(): PDO {
    static $pdo = null;
    if ($pdo !== null) return $pdo;

    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];

    if (DB_DRIVER === 'sqlite') {
        $dir = dirname(DB_SQLITE_PATH);
        if (!is_dir($dir) && !mkdir($dir, 0775, true)) {
            throw new RuntimeException('data/ klasörü oluşturulamadı.');
        }
        $isNew = !file_exists(DB_SQLITE_PATH);
        $db = new PDO('sqlite:' . DB_SQLITE_PATH, null, null, $options);
        $db->exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 3000;');
        sqliteInstall($db, $isNew);
    } else {
        $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=%s', DB_HOST, DB_PORT, DB_NAME, DB_CHARSET);
        $db = new PDO($dsn, DB_USER, DB_PASS, $options);
    }
    $pdo = $db;
    ensureSchema($db);   // yeni tablo/sütunlar (includes/schema.php)
    return $pdo;
}

/** API uçları için: bağlantı yoksa JSON hata verip çıkar. */
function getDB(): PDO {
    try {
        return dbConnect();
    } catch (Throwable $e) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
        die(json_encode(['success' => false, 'message' => 'Veritabanı bağlantı hatası.'], JSON_UNESCAPED_UNICODE));
    }
}

/** Sayfalar için: bağlantı yoksa null döner (sayfa yine de açılır). */
function tryDB(): ?PDO {
    try {
        return dbConnect();
    } catch (Throwable $e) {
        return null;
    }
}

function dbIsSqlite(): bool {
    return DB_DRIVER === 'sqlite';
}

/** Sorgularda NOW() yerine kullanılır (iki veritabanında da aynı biçim). */
function dbNow(): string {
    return date('Y-m-d H:i:s');
}

/** SQLite şemasını kurar; dosya yeni oluşturulduysa başlangıç verisini ekler. */
function sqliteInstall(PDO $db, bool $seed): void {
    $db->exec("
        CREATE TABLE IF NOT EXISTS projects (
          id          INTEGER PRIMARY KEY AUTOINCREMENT,
          title       TEXT    NOT NULL,
          description TEXT    NOT NULL,
          bullets     TEXT    NULL,
          category    TEXT    NOT NULL DEFAULT 'frontend' CHECK (category IN ('frontend','fullstack','php')),
          tags        TEXT    NOT NULL DEFAULT '',
          emoji       TEXT    NOT NULL DEFAULT '🖥️',
          demo_url    TEXT    NOT NULL DEFAULT '',
          github_url  TEXT    NOT NULL DEFAULT '',
          is_active   INTEGER NOT NULL DEFAULT 1,
          sort_order  INTEGER NOT NULL DEFAULT 0,
          created_at  TEXT    NOT NULL DEFAULT (datetime('now','localtime')),
          updated_at  TEXT    NULL
        );
        CREATE TABLE IF NOT EXISTS messages (
          id         INTEGER PRIMARY KEY AUTOINCREMENT,
          name       TEXT NOT NULL,
          email      TEXT NOT NULL,
          subject    TEXT NOT NULL,
          message    TEXT NOT NULL,
          status     TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','read')),
          ip_address TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
        );
        CREATE TABLE IF NOT EXISTS admins (
          id            INTEGER PRIMARY KEY AUTOINCREMENT,
          username      TEXT NOT NULL UNIQUE,
          password_hash TEXT NOT NULL,
          created_at    TEXT NOT NULL DEFAULT (datetime('now','localtime'))
        );
        CREATE TABLE IF NOT EXISTS cv_profile (
          id         INTEGER PRIMARY KEY,
          data       TEXT NOT NULL,
          updated_at TEXT NULL
        );
    ");

    if (!$seed) return;

    // Varsayılan admin: admin / password  → panelden Ayarlar > Şifre değiştir
    $db->prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)')
       ->execute(['admin', password_hash('password', PASSWORD_BCRYPT)]);

    $projects = [
        ['Portfolyo Web Sitesi', 'Şu an baktığın site. İçerik veritabanından AJAX ile geliyor, admin panelinden yönetiliyor.',
         "Projeler ve mesajlar veritabanında, Fetch API ile yükleniyor\nAdmin paneli: proje ekle/düzenle, mesajları oku, CV'yi düzenle\nPDO prepared statements, password_hash, session koruması",
         'fullstack', 'PHP, MySQL, JS, CSS', '💼', '', 'https://github.com/egekavlak'],
        ['Bookify', 'MySQL tabanlı çevrimiçi rezervasyon sistemi. Mimariyi planlayıp dokümantasyonunu hazırladım.',
         "Tablo şeması ve ilişkileri tasarladım\nCREATE, INSERT, UPDATE ve SELECT sorgularını yazdım\nSistem mimarisi ve proje dokümantasyonu",
         'php', 'MySQL, SQL', '📅', '', ''],
        ['Online Araçlar', 'Gündelik işler için tarayıcıda çalışan küçük araçlar. Kurulum yok, hesap yok.',
         "QR kod üretici ve döviz çevirici\nBirim çevirici ve Pomodoro zamanlayıcı\nPDF birleştirme ve görsel dönüştürme",
         'frontend', 'JavaScript, Fetch API', '🧰', 'araclar.html', ''],
        ['Java GUI & JavaFX', 'Java Swing ve JavaFX ile temel arayüz uygulamaları.',
         "Scene Builder ve FXML ile ekran tasarımı\nEvent handling ve kullanıcı etkileşimleri\nForm yapıları ve hesaplama ekranları",
         'frontend', 'Java, JavaFX, Swing', '☕', '', ''],
        ['Yönetim Paneli', 'Session ve PDO ile güvenli giriş, CRUD işlemleri ve yetki kontrolü.',
         "password_hash (BCRYPT) ile şifre saklama\nsession_regenerate_id ile oturum güvenliği\nhtmlspecialchars ile XSS koruması",
         'php', 'PHP, PDO, SQL', '🔐', '', ''],
        ['Hava Durumu Widget\'ı', 'Konuma göre anlık hava ve tahmin gösteren, iOS\'tan ilham alan widget.',
         "Tarayıcı konumu ile şehir tespiti\nOpen-Meteo API'sinden Fetch ile veri\nGökyüzüne göre değişen arka plan",
         'frontend', 'JavaScript, Fetch API', '🌤️', '#hero', ''],
    ];
    $stmt = $db->prepare('INSERT INTO projects (title, description, bullets, category, tags, emoji, demo_url, github_url, is_active, sort_order, created_at)
                          VALUES (?,?,?,?,?,?,?,?,1,?,?)');
    foreach ($projects as $i => $p) {
        $stmt->execute([...$p, $i + 1, dbNow()]);
    }
}

require_once __DIR__ . '/schema.php';

// JSON çıktı için yardımcı
function jsonResponse(bool $success, $data = null, string $message = ''): void {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'success' => $success,
        'message' => $message,
        'data'    => $data,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}
