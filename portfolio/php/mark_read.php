<?php
/**
 * php/mark_read.php — Mesajı okundu / okunmadı işaretle (Admin)
 * Gövde: { id, status: "read" | "new" }  (status yoksa "read")
 */

require_once '../includes/auth.php';
requireAdminApi();
require_once '../includes/db.php';

$b      = jsonBody();
$id     = (int)($b['id'] ?? 0);
$status = ($b['status'] ?? 'read') === 'new' ? 'new' : 'read';
if ($id <= 0) apiOut(false, 'Geçersiz mesaj.');

try {
    getDB()->prepare('UPDATE messages SET status = ? WHERE id = ?')->execute([$status, $id]);
    apiOut(true, '', ['status' => $status]);
} catch (Exception $e) {
    apiOut(false, 'Veritabanı hatası.');
}
