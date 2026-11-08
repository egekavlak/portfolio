<?php
/**
 * php/delete_project.php — Proje sil (Admin) — görselleriyle birlikte
 */
require_once '../includes/auth.php';
requireAdminApi();
require_once '../includes/helpers.php';

$id = (int)(jsonBody()['id'] ?? 0);
if ($id <= 0) apiOut(false, 'Geçersiz proje.');

try {
    $db = getDB();
    $base = realpath(dirname(__DIR__) . '/uploads/projects');
    foreach (projectImages($db, $id) as $img) {
        $file = realpath(dirname(__DIR__) . '/' . $img['path']);
        if ($file && $base && str_starts_with($file, $base . DIRECTORY_SEPARATOR)) @unlink($file);
    }
    $db->prepare('DELETE FROM project_images WHERE project_id = ?')->execute([$id]);
    $db->prepare('DELETE FROM projects WHERE id = ?')->execute([$id]);
    apiOut(true, 'Proje silindi.');
} catch (Exception $e) {
    apiOut(false, 'Silme başarısız.');
}
