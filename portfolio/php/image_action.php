<?php
/**
 * php/image_action.php — proje görselini sil ya da kapak yap (Admin)
 * Gövde: { id, action: "delete" | "cover" }
 */
require_once '../includes/auth.php';
requireAdminApi();
require_once '../includes/helpers.php';

$b  = jsonBody();
$id = (int)($b['id'] ?? 0);
$action = $b['action'] ?? '';
if ($id <= 0) apiOut(false, 'Geçersiz görsel.');

try {
    $db = getDB();
    $s = $db->prepare('SELECT id, project_id, path FROM project_images WHERE id = ?');
    $s->execute([$id]);
    $img = $s->fetch();
    if (!$img) apiOut(false, 'Görsel bulunamadı.');

    if ($action === 'delete') {
        $db->prepare('DELETE FROM project_images WHERE id = ?')->execute([$id]);
        // Yalnızca uploads/projects içindeki dosya silinir
        $file = realpath(dirname(__DIR__) . '/' . $img['path']);
        $base = realpath(dirname(__DIR__) . '/uploads/projects');
        if ($file && $base && str_starts_with($file, $base . DIRECTORY_SEPARATOR)) @unlink($file);
        apiOut(true, 'Görsel silindi.');
    }

    if ($action === 'cover') {
        $db->prepare('UPDATE project_images SET sort_order = sort_order + 1 WHERE project_id = ?')->execute([$img['project_id']]);
        $db->prepare('UPDATE project_images SET sort_order = 0 WHERE id = ?')->execute([$id]);
        apiOut(true, 'Kapak görseli değişti.');
    }
    apiOut(false, 'Geçersiz işlem.');
} catch (Throwable $e) {
    apiOut(false, 'Veritabanı hatası.');
}
