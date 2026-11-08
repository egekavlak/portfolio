<?php
/**
 * php/toggle_project.php — Projeyi sitede göster / gizle (Admin)
 */

require_once '../includes/auth.php';
requireAdminApi();
require_once '../includes/db.php';

$b  = jsonBody();
$id = (int)($b['id'] ?? 0);
$on = !empty($b['is_active']) ? 1 : 0;
if ($id <= 0) apiOut(false, 'Geçersiz proje.');

try {
    getDB()->prepare('UPDATE projects SET is_active = ? WHERE id = ?')->execute([$on, $id]);
    apiOut(true, $on ? 'Proje sitede gösteriliyor.' : 'Proje gizlendi.');
} catch (Exception $e) {
    apiOut(false, 'Veritabanı hatası.');
}
