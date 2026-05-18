<?php
/**
 * php/send_message.php
 * İletişim formundan gelen mesajı veritabanına kaydeder
 * Author: Ad Soyad
 */

header('Content-Type: application/json; charset=utf-8');

// Sadece POST kabul et
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    die(json_encode(['success' => false, 'message' => 'Yalnızca POST desteklenmektedir.']));
}

require_once '../includes/db.php';

// JSON body oku
$raw  = file_get_contents('php://input');
$body = json_decode($raw, true);

// ─── Validasyon ─────────────────────────────
$errors = [];

$name    = isset($body['name'])    ? trim($body['name'])    : '';
$email   = isset($body['email'])   ? trim($body['email'])   : '';
$subject = isset($body['subject']) ? trim($body['subject']) : '';
$message = isset($body['message']) ? trim($body['message']) : '';

if (strlen($name) < 2)              $errors[] = 'Ad en az 2 karakter olmalı.';
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $errors[] = 'Geçerli bir e-posta girin.';
if (strlen($subject) < 3)           $errors[] = 'Konu en az 3 karakter olmalı.';
if (strlen($message) < 10)          $errors[] = 'Mesaj en az 10 karakter olmalı.';

if (!empty($errors)) {
    http_response_code(422);
    die(json_encode(['success' => false, 'message' => implode(' | ', $errors)]));
}

// ─── Kaydet ─────────────────────────────────
try {
    $db   = getDB();
    $stmt = $db->prepare(
        'INSERT INTO messages (name, email, subject, message, ip_address, created_at)
         VALUES (?, ?, ?, ?, ?, NOW())'
    );
    $stmt->execute([
        $name,
        $email,
        $subject,
        $message,
        $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0',
    ]);

    echo json_encode(['success' => true, 'message' => 'Mesajın başarıyla alındı.']);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Sunucu hatası, lütfen tekrar dene.']);
}
