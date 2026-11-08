<?php
/**
 * php/save_project.php — Proje ekle / güncelle (Admin)
 * Gövdede id varsa günceller, yoksa yeni proje ekler.
 */

require_once '../includes/auth.php';
requireAdminApi();
require_once '../includes/db.php';
require_once '../includes/schema.php';

$b = jsonBody();

$id          = (int)($b['id'] ?? 0);
$title       = trim($b['title']       ?? '');
$description = trim($b['description'] ?? '');
$bullets     = implode("\n", splitBullets($b['bullets'] ?? ''));
$category    = trim($b['category']    ?? 'frontend');
$tags        = trim($b['tags']        ?? '');
$emoji       = trim($b['emoji']       ?? '') ?: '🖥️';
$demo_url    = trim($b['demo_url']    ?? '');
$github_url  = trim($b['github_url']  ?? '');
$is_active   = !empty($b['is_active']) ? 1 : 0;
$sort_order  = (int)($b['sort_order'] ?? 0);
$content     = trim(str_replace("\r", '', (string)($b['content'] ?? '')));
$slugIn      = trim((string)($b['slug'] ?? ''));

if (mb_strlen($title) < 2 || mb_strlen($description) < 5) {
    apiOut(false, 'Başlık (en az 2) ve açıklama (en az 5 karakter) zorunlu.');
}
if (!in_array($category, ['frontend', 'fullstack', 'php'], true)) $category = 'frontend';
foreach (['demo_url' => $demo_url, 'github_url' => $github_url] as $field => $url) {
    // http(s) bağlantısı ya da site içi göreli yol (ör. araclar.html, #hero) kabul edilir
    if ($url !== '' && !preg_match('~^(https?://|[a-z0-9_./#-]+$)~i', $url)) {
        apiOut(false, ($field === 'demo_url' ? 'Demo' : 'GitHub') . ' bağlantısı geçersiz.');
    }
}

try {
    $db = getDB();
    ensureSchema($db);
    // Slug boşsa başlıktan üretilir; her durumda benzersiz yapılır
    $slug = uniqueSlug($db, 'projects', $slugIn !== '' ? $slugIn : $title, $id);
    $vals = [$title, $description, $bullets, $category, $tags, $emoji, $demo_url, $github_url, $is_active, $sort_order, $content, $slug];

    if ($id > 0) {
        $stmt = $db->prepare(
            'UPDATE projects SET title=?, description=?, bullets=?, category=?, tags=?, emoji=?, demo_url=?, github_url=?, is_active=?, sort_order=?, content=?, slug=?, updated_at=?
             WHERE id=?'
        );
        $stmt->execute([...$vals, dbNow(), $id]);
        apiOut(true, 'Proje güncellendi.', ['id' => $id, 'slug' => $slug]);
    }

    $stmt = $db->prepare(
        'INSERT INTO projects (title, description, bullets, category, tags, emoji, demo_url, github_url, is_active, sort_order, content, slug, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)'
    );
    $stmt->execute([...$vals, dbNow()]);
    apiOut(true, 'Proje eklendi.', ['id' => (int)$db->lastInsertId(), 'slug' => $slug]);
} catch (Exception $e) {
    apiOut(false, 'Veritabanı hatası.');
}
