<?php
/**
 * sitemap.php — arama motorları için site haritası (projeler ve yazılar otomatik eklenir)
 * Yayına alınca panelde Ayarlar > Site adresi alanını doldur.
 */
require_once 'includes/helpers.php';
header('Content-Type: application/xml; charset=utf-8');

$urls = [
    ['', '1.0'], ['?lang=en', '0.8'], ['araclar.html', '0.8'], ['blog.php', '0.7'], ['cv.php', '0.6'], ['defter.php', '0.4'],
];
$db = tryDB();
if ($db) {
    foreach ($db->query('SELECT slug, COALESCE(updated_at, created_at) m FROM projects WHERE is_active = 1') as $r) $urls[] = ['proje.php?slug=' . rawurlencode($r['slug']), '0.7', $r['m']];
    foreach ($db->query('SELECT slug, COALESCE(updated_at, created_at) m FROM posts WHERE is_published = 1') as $r) $urls[] = ['yazi.php?slug=' . rawurlencode($r['slug']), '0.6', $r['m']];
}
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
foreach ($urls as $u) {
    echo '  <url><loc>' . e(siteUrl($u[0])) . '</loc>' . (isset($u[2]) && $u[2] ? '<lastmod>' . e(substr($u[2], 0, 10)) . '</lastmod>' : '') . '<priority>' . $u[1] . "</priority></url>\n";
}
echo '</urlset>';
