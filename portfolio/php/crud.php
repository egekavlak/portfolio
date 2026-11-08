<?php
/**
 * php/crud.php — Yazı, sertifika ve referans kaydet / sil (Admin)
 * Gövde: { entity: "posts"|"certificates"|"testimonials", action: "save"|"delete", item: {...} }
 */
require_once '../includes/auth.php';
requireAdminApi();
require_once '../includes/helpers.php';
require_once '../includes/entities.php';

$b      = jsonBody();
$name   = (string)($b['entity'] ?? '');
$action = (string)($b['action'] ?? '');
$item   = is_array($b['item'] ?? null) ? $b['item'] : [];
if (!isset(ENTITIES[$name])) apiOut(false, 'Geçersiz içerik türü.');
$def = ENTITIES[$name];
$id  = (int)($item['id'] ?? 0);

try {
    $db = getDB();

    if ($action === 'delete') {
        if ($id <= 0) apiOut(false, 'Geçersiz kayıt.');
        $db->prepare("DELETE FROM $name WHERE id = ?")->execute([$id]);
        apiOut(true, "{$def['label']} silindi.");
    }
    if ($action !== 'save') apiOut(false, 'Geçersiz işlem.');

    $error = null;
    $data = entityClean($def, $item, $error);
    if ($error) apiOut(false, $error);

    if (!empty($def['slug'])) $data['slug'] = uniqueSlug($db, $name, $data['title'], $id);
    $now = dbNow();
    if (!empty($def['timestamps'])) $data['updated_at'] = $now;

    if ($id > 0) {
        $set = implode(', ', array_map(fn($k) => "$k = ?", array_keys($data)));
        $db->prepare("UPDATE $name SET $set WHERE id = ?")->execute([...array_values($data), $id]);
    } else {
        $data['created_at'] = $now;
        $cols = implode(', ', array_keys($data));
        $marks = implode(', ', array_fill(0, count($data), '?'));
        $db->prepare("INSERT INTO $name ($cols) VALUES ($marks)")->execute(array_values($data));
        $id = (int)$db->lastInsertId();
    }
    $row = $db->prepare("SELECT * FROM $name WHERE id = ?");
    $row->execute([$id]);
    apiOut(true, "{$def['label']} kaydedildi.", ['item' => $row->fetch()]);
} catch (Throwable $e) {
    apiOut(false, 'Veritabanı hatası.');
}
