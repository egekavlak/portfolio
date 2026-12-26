<?php
/**
 * php/reorder_projects.php — proje sırasını kaydet (Admin)
 * Gövde: { ids: [3, 1, 2, …] } — listedeki sıra, sitedeki sıra olur.
 */
require_once '../includes/auth.php';
requireAdminApi();
require_once '../includes/db.php';

$ids = array_values(array_unique(array_filter(array_map('intval', (array)(jsonBody()['ids'] ?? [])), fn($i) => $i > 0)));
if (!$ids) apiOut(false, 'Sıra boş.');

$db = getDB();
try {
    $all = array_map('intval', $db->query('SELECT id FROM projects')->fetchAll(PDO::FETCH_COLUMN));
    if (array_diff($ids, $all) || array_diff($all, $ids)) apiOut(false, 'Proje listesi değişmiş. Sayfayı yenileyip tekrar dene.');
    $db->beginTransaction();
    $q = $db->prepare('UPDATE projects SET sort_order = ? WHERE id = ?');
    foreach ($ids as $i => $id) $q->execute([$i + 1, $id]);
    $db->commit();
    apiOut(true, 'Sıra kaydedildi.');
} catch (Throwable $e) {
    if ($db->inTransaction()) $db->rollBack();
    apiOut(false, 'Veritabanı hatası.');
}
