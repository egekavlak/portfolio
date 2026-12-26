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
        "trips (id $PK, place VARCHAR(150) NOT NULL, country VARCHAR(100) NOT NULL DEFAULT '', kind VARCHAR(12) NOT NULL DEFAULT 'visited', visited_on VARCHAR(20) NOT NULL DEFAULT '', note TEXT NULL, is_active INT NOT NULL DEFAULT 1, sort_order INT NOT NULL DEFAULT 0, created_at $DT NULL)",
        "gigs (id $PK, title VARCHAR(200) NOT NULL, role VARCHAR(12) NOT NULL DEFAULT 'attendee', place VARCHAR(150) NOT NULL DEFAULT '', held_on VARCHAR(20) NOT NULL DEFAULT '', note TEXT NULL, url VARCHAR(500) NOT NULL DEFAULT '', is_active INT NOT NULL DEFAULT 1, sort_order INT NOT NULL DEFAULT 0, created_at $DT NULL)",
        "guestbook (id $PK, name VARCHAR(80) NOT NULL, message TEXT NOT NULL, is_approved INT NOT NULL DEFAULT 0, ip_address VARCHAR(45) NOT NULL DEFAULT '', created_at $DT NULL)",
    ];
    foreach ($tables as $t) {
        $db->exec("CREATE TABLE IF NOT EXISTS $t$END");
    }
    try { $db->exec('CREATE INDEX idx_events_day ON events (day, type)'); } catch (Throwable $e) { /* zaten var */ }

    ensureProjectSchema($db);
    migrateContentV2($db);
    seedWorldOnce($db);
}

/** Gezi ve etkinlik başlangıç kayıtları: yalnızca bir kez eklenir, silinirse geri gelmez. */
function seedWorldOnce(PDO $db): void {
    if ($db->query("SELECT value FROM settings WHERE name = 'world_seeded'")->fetchColumn() !== false) return;
    require_once __DIR__ . '/world_data.php';
    $db->beginTransaction();
    try {
        $db->exec("INSERT INTO settings (name, value) VALUES ('world_seeded', '1')");
        seedWorld($db);
        $db->commit();
    } catch (Throwable $e) {
        $db->rollBack();
        throw $e;
    }
}

/**
 * İçerik göçü v2 (bir kez çalışır):
 *  1. Eski kategori kısıtını kaldırır (SQLite CHECK / MySQL ENUM) → yeni kategoriler kaydedilebilsin.
 *  2. v1'in örnek projelerini gizler (silmez; admin panelinden tekrar açılabilir).
 *  3. includes/projects_data.php'deki gerçek projeleri ekler.
 */
function migrateContentV2(PDO $db): void {
    require_once __DIR__ . '/projects_data.php';
    $done = $db->query("SELECT value FROM settings WHERE name = 'content_version'")->fetchColumn();
    if ($done !== false && (int)$done >= 2) return;

    if (dbIsSqlite()) {
        $ddl = (string)$db->query("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'projects'")->fetchColumn();
        if (stripos($ddl, 'CHECK (category') !== false) {
            // SQLite kısıt kaldırmayı desteklemez: aynı tabloyu kısıtsız kurup veriyi taşı
            $newDdl = preg_replace("/\s*CHECK \(category IN \([^)]*\)\)/i", '', $ddl);
            $newDdl = preg_replace('/^CREATE TABLE (IF NOT EXISTS )?"?projects"?/i', 'CREATE TABLE projects_new', $newDdl);
            $db->beginTransaction();
            try {
                $db->exec($newDdl);
                $db->exec('INSERT INTO projects_new SELECT * FROM projects');
                $db->exec('DROP TABLE projects');
                $db->exec('ALTER TABLE projects_new RENAME TO projects');
                $db->commit();
            } catch (Throwable $e) {
                $db->rollBack();
                throw $e;
            }
        }
    } else {
        $type = $db->query("SHOW COLUMNS FROM projects LIKE 'category'")->fetch()['Type'] ?? '';
        if (stripos($type, 'enum') === 0) {
            $db->exec("ALTER TABLE projects MODIFY category VARCHAR(30) NOT NULL DEFAULT 'web'");
        }
    }

    $db->beginTransaction();
    try {
        $marks = implode(',', array_fill(0, count(LEGACY_SAMPLE_PROJECTS), '?'));
        // Gizlenen örneklerin slug'ı boşa çıksın ki yeni projeler temiz adresi alsın
        $db->prepare("UPDATE projects SET is_active = 0, slug = CASE WHEN slug IS NULL OR slug = '' THEN slug ELSE " . (dbIsSqlite() ? "slug || '-eski'" : "CONCAT(slug, '-eski')") . " END
                      WHERE is_active = 1 AND title IN ($marks)")->execute(LEGACY_SAMPLE_PROJECTS);
        insertRealProjects($db);
        $db->exec("DELETE FROM settings WHERE name = 'content_version'");
        $db->exec("INSERT INTO settings (name, value) VALUES ('content_version', '2')");
        $db->commit();
    } catch (Throwable $e) {
        $db->rollBack();
        throw $e;
    }
    // Yeni eklenen projelere slug
    $rows = $db->query("SELECT id, title FROM projects WHERE slug IS NULL OR slug = ''")->fetchAll();
    foreach ($rows as $r) {
        $db->prepare('UPDATE projects SET slug = ? WHERE id = ?')->execute([uniqueSlug($db, 'projects', $r['title'], (int)$r['id']), $r['id']]);
    }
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
