<?php
/**
 * php/backup.php — veritabanı yedeğini indir (Admin)
 * SQLite: veritabanı dosyasının tutarlı bir kopyası (.sqlite)
 * MySQL : tüm tabloların JSON dökümü
 */
require_once '../includes/auth.php';
if (!adminLoggedIn()) { header('Location: ../admin/login.php?timeout=1'); exit; }
require_once '../includes/helpers.php';

$stamp = date('Y-m-d_H-i');
$db = tryDB();
if (!$db) { http_response_code(503); exit('Veritabanına bağlanılamadı.'); }

if (dbIsSqlite()) {
    // VACUUM INTO, açık bağlantı varken bile tutarlı bir kopya üretir
    $tmp = tempnam(sys_get_temp_dir(), 'pf') . '.sqlite';
    $db->exec('VACUUM INTO ' . $db->quote($tmp));
    header('Content-Type: application/vnd.sqlite3');
    header("Content-Disposition: attachment; filename=\"portfolio-yedek-$stamp.sqlite\"");
    header('Content-Length: ' . filesize($tmp));
    readfile($tmp);
    @unlink($tmp);
    exit;
}

$dump = [];
foreach (['projects', 'project_images', 'messages', 'posts', 'certificates', 'testimonials', 'cv_profile', 'settings'] as $t) {
    try { $dump[$t] = $db->query("SELECT * FROM $t")->fetchAll(); } catch (Throwable $e) { $dump[$t] = []; }
}
header('Content-Type: application/json; charset=utf-8');
header("Content-Disposition: attachment; filename=\"portfolio-yedek-$stamp.json\"");
echo json_encode(['created_at' => dbNow(), 'tables' => $dump], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
