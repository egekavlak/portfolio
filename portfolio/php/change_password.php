<?php
/**
 * php/change_password.php — Admin şifresini değiştir
 */

require_once '../includes/auth.php';
requireAdminApi();
require_once '../includes/db.php';

$b       = jsonBody();
$current = (string)($b['current'] ?? '');
$new     = (string)($b['new']     ?? '');
$repeat  = (string)($b['repeat']  ?? '');

if (mb_strlen($new) < 8)  apiOut(false, 'Yeni şifre en az 8 karakter olmalı.');
if ($new !== $repeat)     apiOut(false, 'Yeni şifreler eşleşmiyor.');
if ($new === $current)    apiOut(false, 'Yeni şifre eskisiyle aynı olamaz.');

try {
    $db   = getDB();
    $stmt = $db->prepare('SELECT password_hash FROM admins WHERE id = ?');
    $stmt->execute([$_SESSION['admin_id']]);
    $hash = $stmt->fetchColumn();

    if (!$hash || !password_verify($current, $hash)) apiOut(false, 'Mevcut şifre hatalı.');

    $db->prepare('UPDATE admins SET password_hash = ? WHERE id = ?')
       ->execute([password_hash($new, PASSWORD_BCRYPT), $_SESSION['admin_id']]);
    session_regenerate_id(true);
    apiOut(true, 'Şifren değiştirildi.');
} catch (Exception $e) {
    apiOut(false, 'Veritabanı hatası.');
}
