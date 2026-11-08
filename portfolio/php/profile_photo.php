<?php
/**
 * php/profile_photo.php — ana sayfadaki profil fotoğrafı (Admin)
 *   multipart: photo=<dosya>              → yükle (eskisi silinir)
 *   JSON: { action: "position", pos }     → kadraj: top | center | bottom
 *   JSON: { action: "delete" }            → fotoğrafı kaldır (yerine logo görünür)
 * CSRF: başka sitelerin gönderemeyeceği X-Requested-With başlığı zorunlu.
 */
require_once '../includes/auth.php';
header('Content-Type: application/json; charset=utf-8');
if (!adminLoggedIn()) { http_response_code(401); apiOut(false, 'Oturum süresi doldu, tekrar giriş yap.'); }
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'fetch') { http_response_code(400); apiOut(false, 'Geçersiz istek.'); }

require_once '../includes/helpers.php';

const PHOTO_MAX = 8 * 1024 * 1024;
const PHOTO_MIN_SIDE = 300;
const PHOTO_TYPES = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];

$dir = dirname(__DIR__) . '/uploads/profile';

/** Yalnızca uploads/profile içindeki eski dosyayı sil */
function removeOld(string $dir): void {
    $old = setting('profile_photo', '');
    if ($old === '') return;
    $base = realpath($dir);
    foreach (array_unique([$old, webpVariant($old)]) as $p) {   // varsa .webp kopyasını da sil
        $file = realpath(dirname(__DIR__) . '/' . $p);
        if ($file && $base && str_starts_with($file, $base . DIRECTORY_SEPARATOR)) @unlink($file);
    }
}

try {
    $db = getDB();

    // ── Yükleme ──
    if (isset($_FILES['photo'])) {
        $f = $_FILES['photo'];
        if ($f['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) {
            apiOut(false, $f['error'] === UPLOAD_ERR_INI_SIZE ? 'Dosya sunucu sınırını aşıyor.' : 'Fotoğraf yüklenemedi.');
        }
        if ($f['size'] > PHOTO_MAX) apiOut(false, 'Fotoğraf en fazla 8 MB olabilir.');
        $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
        $info = @getimagesize($f['tmp_name']);
        if (!isset(PHOTO_TYPES[$mime]) || !$info) apiOut(false, 'Yalnızca JPG, PNG veya WebP yüklenebilir.');
        if (min($info[0], $info[1]) < PHOTO_MIN_SIDE) apiOut(false, 'Fotoğraf çok küçük; en az ' . PHOTO_MIN_SIDE . ' × ' . PHOTO_MIN_SIDE . ' piksel olmalı.');

        if (!is_dir($dir) && !mkdir($dir, 0775, true)) apiOut(false, 'uploads klasörü oluşturulamadı.');
        $id = 'ege-' . bin2hex(random_bytes(6));
        // Önce küçültüp WebP'ye çevirmeyi dene (sayfa daha hızlı açılır); olmazsa orijinali sakla
        if (optimizeImage($f['tmp_name'], "$dir/$id.webp", 800)) {
            $name = "$id.webp";
            $info = getimagesize("$dir/$name") ?: $info;
        } else {
            $name = $id . '.' . PHOTO_TYPES[$mime];
            if (!move_uploaded_file($f['tmp_name'], "$dir/$name")) apiOut(false, 'Dosya kaydedilemedi.');
        }

        removeOld($dir);
        $path = "uploads/profile/$name";
        saveSetting($db, 'profile_photo', $path);
        apiOut(true, 'Fotoğraf yüklendi. Ana sayfada görünüyor.', ['path' => $path, 'width' => $info[0], 'height' => $info[1]]);
    }

    // ── JSON işlemleri ──
    $b = jsonBody();
    $action = $b['action'] ?? '';
    if ($action === 'position') {
        $pos = in_array($b['pos'] ?? '', ['top', 'center', 'bottom'], true) ? $b['pos'] : 'center';
        saveSetting($db, 'profile_pos', $pos);
        apiOut(true, 'Kadraj kaydedildi.', ['pos' => $pos]);
    }
    if ($action === 'delete') {
        removeOld($dir);
        saveSetting($db, 'profile_photo', '');
        apiOut(true, 'Fotoğraf kaldırıldı; ana sayfada logo görünecek.');
    }
    apiOut(false, 'Geçersiz işlem.');
} catch (Throwable $e) {
    apiOut(false, 'Veritabanı hatası.');
}
