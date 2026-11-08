<?php
/**
 * php/delete_message.php — Mesaj sil (Admin)
 */

require_once '../includes/auth.php';
requireAdminApi();
require_once '../includes/db.php';

$id = (int)(jsonBody()['id'] ?? 0);
if ($id <= 0) apiOut(false, 'Geçersiz mesaj.');

try {
    getDB()->prepare('DELETE FROM messages WHERE id = ?')->execute([$id]);
    apiOut(true, 'Mesaj silindi.');
} catch (Exception $e) {
    apiOut(false, 'Silme başarısız.');
}
