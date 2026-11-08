<?php
/**
 * includes/schema.php
 * Eksik tablo ve sütunları otomatik ekler (SQLite ve MySQL).
 * sql/portfolio_db.sql'i yeniden içe aktarmaya gerek kalmaz.
 */

function ensureSchema(PDO $db): void {
    static $done = false;
    if ($done) return;
    $done = true;

    $sqlite = dbIsSqlite();
    $PK  = $sqlite ? 'INTEGER PRIMARY KEY AUTOINCREMENT' : 'INT AUTO_INCREMENT PRIMARY KEY';
    $DT  = $sqlite ? 'TEXT' : 'DATETIME';
    $END = $sqlite ? '' : ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4';

    $tables = [
        "project_images (id $PK, project_id INT NOT NULL, path VARCHAR(255) NOT NULL, sort_order INT NOT NULL DEFAULT 0, created_at $DT NULL)",
        "posts (id $PK, title VARCHAR(255) NOT NULL, slug VARCHAR(190) NOT NULL UNIQUE, excerpt TEXT NULL, content TEXT NOT NULL, is_published INT NOT NULL DEFAULT 0, created_at $DT NULL, updated_at $DT NULL)",
        "certificates (id $PK, title VARCHAR(255) NOT NULL, issuer VARCHAR(255) NOT NULL DEFAULT '', issued_on VARCHAR(20) NOT NULL DEFAULT '', url VARCHAR(500) NOT NULL DEFAULT '', sort_order INT NOT NULL DEFAULT 0, created_at $DT NULL)",
        "testimonials (id $PK, name VARCHAR(150) NOT NULL, role VARCHAR(200) NOT NULL DEFAULT '', quote TEXT NOT NULL, is_active INT NOT NULL DEFAULT 1, sort_order INT NOT NULL DEFAULT 0, created_at $DT NULL)",
        "events (id $PK, type VARCHAR(30) NOT NULL, ref VARCHAR(190) NOT NULL DEFAULT '', visitor CHAR(16) NOT NULL DEFAULT '', day CHAR(10) NOT NULL, created_at $DT NULL)",
        "shared_cvs (id $PK, token CHAR(12) NOT NULL UNIQUE, edit_key CHAR(32) NOT NULL, data TEXT NOT NULL, created_at $DT NULL, updated_at $DT NULL)",
        "settings (name VARCHAR(80) PRIMARY KEY, value TEXT NULL)",
        "bookings (id $PK, name VARCHAR(150) NOT NULL, email VARCHAR(200) NOT NULL, slot VARCHAR(16) NOT NULL, topic TEXT NULL, status VARCHAR(12) NOT NULL DEFAULT 'new', ip_address VARCHAR(45) NOT NULL DEFAULT '', created_at $DT NULL)",
        "guestbook (id $PK, name VARCHAR(80) NOT NULL, message TEXT NOT NULL, is_approved INT NOT NULL DEFAULT 0, ip_address VARCHAR(45) NOT NULL DEFAULT '', created_at $DT NULL)",
    ];
    foreach ($tables as $t) {
        $db->exec("CREATE TABLE IF NOT EXISTS $t$END");
    }
    try { $db->exec('CREATE INDEX idx_events_day ON events (day, type)'); } catch (Throwable $e) { /* zaten var */ }

    ensureProjectSchema($db);
}

/** projects tablosundaki yeni sütunlar: bullets, sort_order, slug, content */
function ensureProjectSchema(PDO $db): void {
    static $done = false;
    if ($done) return;
    $done = true;
    $sqlite = dbIsSqlite();
    $cols = $sqlite
        ? array_column($db->query('PRAGMA table_info(projects)')->fetchAll(), 'name')
        : $db->query('SHOW COLUMNS FROM projects')->fetchAll(PDO::FETCH_COLUMN);
    $add = [
        'bullets'    => 'TEXT NULL',
        'sort_order' => 'INT NOT NULL DEFAULT 0',
        'slug'       => 'VARCHAR(190) NULL',
        'content'    => 'TEXT NULL',
    ];
    foreach ($add as $col => $def) {
        if (!in_array($col, $cols, true)) $db->exec("ALTER TABLE projects ADD COLUMN $col $def");
    }
    // Slug'ı olmayan projelere başlıktan slug üret
    $rows = $db->query("SELECT id, title FROM projects WHERE slug IS NULL OR slug = ''")->fetchAll();
    foreach ($rows as $r) {
        $db->prepare('UPDATE projects SET slug = ? WHERE id = ?')->execute([uniqueSlug($db, 'projects', $r['title'], (int)$r['id']), $r['id']]);
    }
}

/** "satır1\nsatır2" → ['satır1', 'satır2'] */
function splitBullets(?string $raw): array {
    return array_values(array_filter(array_map('trim', explode("\n", str_replace("\r", '', (string)$raw))), 'strlen'));
}

/** "Hava Durumu Widget'ı" → "hava-durumu-widgeti" */
function slugify(string $s): string {
    $s = strtr($s, ['ç'=>'c','Ç'=>'c','ğ'=>'g','Ğ'=>'g','ı'=>'i','İ'=>'i','ö'=>'o','Ö'=>'o','ş'=>'s','Ş'=>'s','ü'=>'u','Ü'=>'u','&'=>' ve ']);
    $s = strtolower(preg_replace('/[^A-Za-z0-9]+/', '-', $s));
    return trim($s, '-') ?: 'icerik';
}

/** Tabloda benzersiz slug (gerekirse -2, -3 … ekler) */
function uniqueSlug(PDO $db, string $table, string $title, int $exceptId = 0): string {
    $base = slugify($title);
    $slug = $base;
    $stmt = $db->prepare("SELECT COUNT(*) FROM $table WHERE slug = ? AND id <> ?");
    for ($i = 2; ; $i++) {
        $stmt->execute([$slug, $exceptId]);
        if (!(int)$stmt->fetchColumn()) return $slug;
        $slug = "$base-$i";
    }
}
