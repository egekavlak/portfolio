<?php
/**
 * php/cv_share.php — CV Maker paylaşım bağlantıları (herkese açık)
 *   GET  ?t=TOKEN                      → kayıtlı CV verisi
 *   POST { data }                      → yeni bağlantı: { token, key }
 *   POST { token, key, data }          → aynı bağlantıyı güncelle (yalnızca anahtarı olan)
 * Bağlantıyı bilen herkes CV'yi açabilir ama yalnızca oluşturan (key) değiştirebilir.
 */
header('Content-Type: application/json; charset=utf-8');
require_once '../includes/helpers.php';

function out(bool $ok, array $extra = [], int $code = 200): void {
    http_response_code($code);
    echo json_encode(['success' => $ok] + $extra, JSON_UNESCAPED_UNICODE);
    exit;
}
$out = 'out';
$db = tryDB();
if (!$db) $out(false, ['message' => 'Sunucu şu an kullanılamıyor.'], 503);

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $t = preg_replace('/[^a-zA-Z0-9]/', '', (string)($_GET['t'] ?? ''));
    $s = $db->prepare('SELECT data FROM shared_cvs WHERE token = ?');
    $s->execute([$t]);
    $data = $s->fetchColumn();
    $data ? $out(true, ['data' => json_decode($data, true)]) : $out(false, ['message' => 'Bu bağlantıda kayıtlı CV yok.'], 404);
}

$b = json_decode(file_get_contents('php://input'), true) ?: [];
$data = $b['data'] ?? null;
if (!is_array($data)) $out(false, ['message' => 'Geçersiz veri.'], 400);

// Yalnızca bilinen alanlar, makul uzunlukta
$allowed = ['ad', 'rol', 'mail', 'tel', 'yer', 'web', 'li', 'gh', 'oz', 'den', 'egt', 'bec', 'dil', 'tpl', 'color'];
$clean = [];
foreach ($allowed as $k) $clean[$k] = mb_substr(trim((string)($data[$k] ?? '')), 0, 3000);
if (!preg_match('/^#[0-9a-f]{6}$/i', $clean['color'])) $clean['color'] = '#3b5bff';
if (!in_array($clean['tpl'], ['modern', 'klasik', 'minimal'], true)) $clean['tpl'] = 'modern';

// Fotoğraf: yalnızca küçük bir JPEG/WebP data URL (CV oluşturucu 360 px'e küçültür)
$photo = (string)($data['photo'] ?? '');
$clean['photo'] = (strlen($photo) <= 150000 && preg_match('~^data:image/(jpeg|webp);base64,[A-Za-z0-9+/=]+$~', $photo)) ? $photo : '';

// Ek bölümler: en fazla 12, bilinen türler
$types = ['proj', 'cert', 'course', 'vol', 'award', 'pub', 'ref', 'club', 'int', 'tools', 'custom'];
$clean['sections'] = [];
foreach (array_slice(is_array($data['sections'] ?? null) ? $data['sections'] : [], 0, 12) as $sec) {
    if (!is_array($sec) || !in_array($sec['type'] ?? '', $types, true)) continue;
    $clean['sections'][] = [
        'type'  => $sec['type'],
        'title' => mb_substr(trim((string)($sec['title'] ?? '')), 0, 60),
        'body'  => mb_substr(trim((string)($sec['body'] ?? '')), 0, 3000),
    ];
}
$json = json_encode($clean, JSON_UNESCAPED_UNICODE);

// Kötüye kullanım sınırı: aynı IP'den saatte en fazla 20 yeni bağlantı
$token = preg_replace('/[^a-zA-Z0-9]/', '', (string)($b['token'] ?? ''));
$key   = preg_replace('/[^a-f0-9]/', '', (string)($b['key'] ?? ''));

if ($token !== '' && $key !== '') {
    $s = $db->prepare('UPDATE shared_cvs SET data = ?, updated_at = ? WHERE token = ? AND edit_key = ?');
    $s->execute([$json, dbNow(), $token, $key]);
    if ($s->rowCount() > 0) $out(true, ['token' => $token, 'key' => $key]);
    // anahtar uyuşmadı → yeni bağlantı oluştur
}

$recent = $db->prepare("SELECT COUNT(*) FROM events WHERE type = 'cv_share' AND visitor = ? AND created_at >= ?");
$recent->execute([visitorHash(), date('Y-m-d H:i:s', time() - 3600)]);
if ((int)$recent->fetchColumn() >= 20) $out(false, ['message' => 'Çok fazla deneme. Biraz sonra tekrar dene.'], 429);

$alphabet = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
do {
    $token = '';
    for ($i = 0; $i < 12; $i++) $token .= $alphabet[random_int(0, strlen($alphabet) - 1)];
    $exists = $db->prepare('SELECT COUNT(*) FROM shared_cvs WHERE token = ?');
    $exists->execute([$token]);
} while ((int)$exists->fetchColumn());
$key = bin2hex(random_bytes(16));

$db->prepare('INSERT INTO shared_cvs (token, edit_key, data, created_at, updated_at) VALUES (?,?,?,?,?)')
   ->execute([$token, $key, $json, dbNow(), dbNow()]);
trackEvent('cv_share');
$out(true, ['token' => $token, 'key' => $key]);
