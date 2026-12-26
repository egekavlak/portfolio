<?php
/**
 * php/preview_md.php — Markdown önizleme (Admin). Sitedeki çeviricinin aynısını kullanır.
 * Gövde: { text }
 */
require_once '../includes/auth.php';
requireAdminApi();
require_once '../includes/markdown.php';

// Sayfadaki göreli görsel yolları panelden de açılsın diye ../ eklenir
$html = md(mb_substr((string)(jsonBody()['text'] ?? ''), 0, 200000));
apiOut(true, '', ['html' => preg_replace('~(<img src=")(?!https?://|/)~i', '$1../', $html)]);
