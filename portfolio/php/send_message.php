<?php
/**
 * php/send_message.php
 * İletişim formundan gelen mesajı kaydeder.
 * Spam koruması: gizli tuzak alanı, en az 3 sn doldurma süresi,
 * aynı IP'den 10 dakikada en fazla 3 mesaj. İsteğe bağlı e-posta / Telegram bildirimi.
 */
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    die(json_encode(['success' => false, 'message' => 'Yalnızca POST desteklenmektedir.']));
}

require_once '../includes/helpers.php';

function reply(bool $ok, string $msg, int $code = 200): void {
    http_response_code($code);
    echo json_encode(['success' => $ok, 'message' => $msg], JSON_UNESCAPED_UNICODE);
    exit;
}

$body = json_decode(file_get_contents('php://input'), true) ?: [];

$name    = trim((string)($body['name']    ?? ''));
$email   = trim((string)($body['email']   ?? ''));
$subject = trim((string)($body['subject'] ?? ''));
$message = trim((string)($body['message'] ?? ''));

// ─── Bot tuzakları: botlara "başarılı" denir ama mesaj kaydedilmez ───
$honeypot = trim((string)($body['website'] ?? ''));
$elapsed  = (int)($body['elapsed'] ?? 0);   // formun açık kaldığı süre (ms)
if ($honeypot !== '' || $elapsed < 3000) reply(true, 'Mesajın başarıyla alındı.');

// ─── Validasyon ───
$errors = [];
if (mb_strlen($name) < 2 || mb_strlen($name) > 150)       $errors[] = 'Ad 2-150 karakter olmalı.';
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 200) $errors[] = 'Geçerli bir e-posta girin.';
if (mb_strlen($subject) < 3 || mb_strlen($subject) > 300) $errors[] = 'Konu 3-300 karakter olmalı.';
if (mb_strlen($message) < 10 || mb_strlen($message) > 5000) $errors[] = 'Mesaj 10-5000 karakter olmalı.';
if ($errors) reply(false, implode(' ', $errors), 422);

try {
    $db = getDB();

    // ─── Hız sınırı ───
    $recent = $db->prepare('SELECT COUNT(*) FROM messages WHERE ip_address = ? AND created_at >= ?');
    $recent->execute([clientIp(), date('Y-m-d H:i:s', time() - 600)]);
    if ((int)$recent->fetchColumn() >= 3) reply(false, 'Kısa sürede çok fazla mesaj gönderildi. Lütfen birkaç dakika sonra tekrar dene.', 429);

    $db->prepare('INSERT INTO messages (name, email, subject, message, ip_address, created_at) VALUES (?, ?, ?, ?, ?, ?)')
       ->execute([$name, $email, $subject, $message, clientIp(), dbNow()]);

    // ─── Bildirim: e-posta ve/veya Telegram (Ayarlar > Bildirimler) ───
    notifyAdmin('Yeni mesaj: ' . $subject, "Portfolyo sitenden yeni mesaj var.\n\nGönderen: $name <$email>\nKonu: $subject\n\n$message", $email);

    reply(true, 'Mesajın başarıyla alındı.');
} catch (Throwable $e) {
    reply(false, 'Sunucu hatası, lütfen tekrar dene.', 500);
}
