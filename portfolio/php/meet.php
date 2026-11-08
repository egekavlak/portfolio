<?php
/**
 * php/meet.php — görüşme saati seçici (herkese açık)
 * GET  → boş saatler: { success, data: { len, where, slots: { "2026-11-10": ["10:00", …] } } }
 * POST → talep oluşturur. Gövde: { name, email, topic, slot: "YYYY-MM-DD HH:MM", website, elapsed }
 * Spam koruması: tuzak alanı, en az 3 sn, aynı IP'den saatte en fazla 3 talep.
 */
header('Content-Type: application/json; charset=utf-8');
require_once '../includes/meet.php';

function out(bool $ok, string $msg = '', $data = null, int $code = 200): void {
    http_response_code($code);
    echo json_encode(['success' => $ok, 'message' => $msg, 'data' => $data], JSON_UNESCAPED_UNICODE);
    exit;
}

$db  = getDB();
$cfg = meetConfig();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    header('Cache-Control: no-store');
    out(true, '', ['enabled' => $cfg['enabled'], 'len' => $cfg['len'], 'where' => $cfg['where'], 'slots' => meetSlots($db, $cfg)]);
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(false, 'Geçersiz istek.', null, 405);
if (!$cfg['enabled']) out(false, 'Şu an görüşme talebi alınmıyor.', null, 403);

$b     = json_decode(file_get_contents('php://input'), true) ?: [];
$name  = trim((string)($b['name'] ?? ''));
$email = trim((string)($b['email'] ?? ''));
$topic = trim(str_replace("\r", '', (string)($b['topic'] ?? '')));
$slot  = trim((string)($b['slot'] ?? ''));

if (trim((string)($b['website'] ?? '')) !== '' || (int)($b['elapsed'] ?? 0) < 3000) out(true, 'Talebin alındı.');

if (mb_strlen($name) < 2 || mb_strlen($name) > 150) out(false, 'Ad 2-150 karakter olmalı.', null, 422);
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 200) out(false, 'Geçerli bir e-posta gir.', null, 422);
if (mb_strlen($topic) < 5 || mb_strlen($topic) > 1000) out(false, 'Konuyu kısaca yaz (5-1000 karakter).', null, 422);
if (!preg_match('/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})$/', $slot, $m)) out(false, 'Bir saat seç.', null, 422);

try {
    if (tooManyRecent($db, 'bookings', 3, 3600)) out(false, 'Kısa sürede çok fazla talep gönderildi. Biraz sonra tekrar dene.', null, 429);

    $db->beginTransaction();
    $free = meetSlots($db, $cfg);   // saat hâlâ boş mu? (aynı anda iki kişi seçerse ikincisi uyarı alır)
    if (!in_array($m[2], $free[$m[1]] ?? [], true)) {
        $db->rollBack();
        out(false, 'Bu saat az önce doldu ya da artık uygun değil. Lütfen başka bir saat seç.', null, 409);
    }
    $db->prepare('INSERT INTO bookings (name, email, slot, topic, status, ip_address, created_at) VALUES (?,?,?,?,?,?,?)')
       ->execute([$name, $email, $slot, $topic, 'new', clientIp(), dbNow()]);
    $db->commit();

    notifyAdmin("Görüşme talebi: $slot", "Yeni görüşme talebi var.\n\nKim: $name <$email>\nNe zaman: $slot ({$cfg['len']} dk)\n\nKonu:\n$topic\n\nOnaylamak için panelde Görüşmeler sekmesine bak.", $email);
    out(true, 'Talebin alındı.');
} catch (Throwable $e) {
    if ($db->inTransaction()) $db->rollBack();
    out(false, 'Sunucu hatası, lütfen tekrar dene.', null, 500);
}
