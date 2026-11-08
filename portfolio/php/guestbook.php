<?php
/**
 * php/guestbook.php — ziyaretçi defteri (herkese açık)
 * POST { name, message, website, elapsed } → not onay bekleyen olarak kaydedilir.
 * Notlar panelde onaylanınca ana sayfada ve defter.php'de görünür.
 */
header('Content-Type: application/json; charset=utf-8');
require_once '../includes/helpers.php';

function out(bool $ok, string $msg, int $code = 200): void {
    http_response_code($code);
    echo json_encode(['success' => $ok, 'message' => $msg], JSON_UNESCAPED_UNICODE);
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(false, 'Geçersiz istek.', 405);

$b    = json_decode(file_get_contents('php://input'), true) ?: [];
$name = trim(preg_replace('/\s+/', ' ', (string)($b['name'] ?? '')));
$msg  = trim(str_replace("\r", '', (string)($b['message'] ?? '')));

if (trim((string)($b['website'] ?? '')) !== '' || (int)($b['elapsed'] ?? 0) < 3000) out(true, 'Notun alındı.');
if (mb_strlen($name) < 2 || mb_strlen($name) > 80) out(false, 'Ad 2-80 karakter olmalı.', 422);
if (mb_strlen($msg) < 3 || mb_strlen($msg) > 500) out(false, 'Not 3-500 karakter olmalı.', 422);
if (preg_match_all('~https?://~i', $msg) > 1) out(false, 'Notta en fazla bir bağlantı olabilir.', 422);

try {
    $db = getDB();
    if (tooManyRecent($db, 'guestbook', 2, 3600)) out(false, 'Bir saat içinde en fazla 2 not bırakılabilir.', 429);
    $db->prepare('INSERT INTO guestbook (name, message, is_approved, ip_address, created_at) VALUES (?,?,0,?,?)')
       ->execute([$name, $msg, clientIp(), dbNow()]);
    notifyAdmin("Defter notu: $name", "Ziyaretçi defterine yeni not bırakıldı (onay bekliyor).\n\n$name:\n$msg");
    out(true, 'Notun alındı. Onaylandıktan sonra defterde görünecek.');
} catch (Throwable $e) {
    out(false, 'Sunucu hatası, lütfen tekrar dene.', 500);
}
