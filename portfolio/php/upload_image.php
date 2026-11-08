<?php
/**
 * php/upload_image.php — proje görseli yükle (Admin)
 * multipart/form-data: project_id, image
 * CSRF: başka sitelerin gönderemeyeceği X-Requested-With başlığı zorunlu.
 */
require_once '../includes/auth.php';
header('Content-Type: application/json; charset=utf-8');
if (!adminLoggedIn()) { http_response_code(401); apiOut(false, 'Oturum süresi doldu, tekrar giriş yap.'); }
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'fetch') { http_response_code(400); apiOut(false, 'Geçersiz istek.'); }

require_once '../includes/helpers.php';

const MAX_BYTES  = 5 * 1024 * 1024;
const MAX_IMAGES = 12;
const TYPES = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'];

$projectId = (int)($_POST['project_id'] ?? 0);
$f = $_FILES['image'] ?? null;
if ($projectId <= 0) apiOut(false, 'Önce projeyi kaydet, sonra görsel ekle.');
if (!$f || $f['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) {
    apiOut(false, ($f['error'] ?? 0) === UPLOAD_ERR_INI_SIZE ? 'Dosya sunucu sınırını aşıyor.' : 'Dosya yüklenemedi.');
}
if ($f['size'] > MAX_BYTES) apiOut(false, 'Görsel en fazla 5 MB olabilir.');

// Türü dosya adından değil içeriğinden belirle
$mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
if (!isset(TYPES[$mime]) || @getimagesize($f['tmp_name']) === false) apiOut(false, 'Yalnızca JPG, PNG, WebP veya GIF yüklenebilir.');

try {
    $db = getDB();
    $chk = $db->prepare('SELECT COUNT(*) FROM projects WHERE id = ?');
    $chk->execute([$projectId]);
    if (!(int)$chk->fetchColumn()) apiOut(false, 'Proje bulunamadı.');

    $count = $db->prepare('SELECT COUNT(*), COALESCE(MAX(sort_order), -1) FROM project_images WHERE project_id = ?');
    $count->execute([$projectId]);
    [$n, $maxOrder] = $count->fetch(PDO::FETCH_NUM);
    if ((int)$n >= MAX_IMAGES) apiOut(false, 'Bir projeye en fazla ' . MAX_IMAGES . ' görsel eklenebilir.');

    $dir = dirname(__DIR__) . '/uploads/projects';
    if (!is_dir($dir) && !mkdir($dir, 0775, true)) apiOut(false, 'uploads klasörü oluşturulamadı.');
    $name = $projectId . '-' . bin2hex(random_bytes(8)) . '.' . TYPES[$mime];
    if (!move_uploaded_file($f['tmp_name'], "$dir/$name")) apiOut(false, 'Dosya kaydedilemedi.');

    $path = "uploads/projects/$name";
    $db->prepare('INSERT INTO project_images (project_id, path, sort_order, created_at) VALUES (?,?,?,?)')
       ->execute([$projectId, $path, (int)$maxOrder + 1, dbNow()]);
    apiOut(true, 'Görsel eklendi.', ['image' => ['id' => (int)$db->lastInsertId(), 'path' => $path]]);
} catch (Throwable $e) {
    apiOut(false, 'Veritabanı hatası.');
}
