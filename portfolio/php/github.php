<?php
/**
 * php/github.php — GitHub'daki herkese açık repolar (1 saat önbellekli)
 * GitHub API'si kimliksiz isteklerde saatte 60 istek sınırı koyar; önbellek
 * sayesinde ziyaretçi sayısından bağımsız olarak saatte en fazla 1 istek atılır.
 */
header('Content-Type: application/json; charset=utf-8');
require_once '../includes/db.php';

const GH_USER  = 'egekavlak';
const GH_TTL   = 3600;
$cacheFile = dirname(DB_SQLITE_PATH) . '/github_cache.json';

if (is_file($cacheFile) && time() - filemtime($cacheFile) < GH_TTL) {
    readfile($cacheFile);
    exit;
}

$ctx = stream_context_create(['http' => [
    'header'  => "User-Agent: portfolio-site\r\nAccept: application/vnd.github+json\r\n",
    'timeout' => 6,
    'ignore_errors' => true,
]]);
$raw = @file_get_contents('https://api.github.com/users/' . GH_USER . '/repos?sort=updated&per_page=30', false, $ctx);
$repos = $raw ? json_decode($raw, true) : null;

if (!is_array($repos) || isset($repos['message'])) {
    // API'ye ulaşılamadı: eski önbellek varsa onu ver
    if (is_file($cacheFile)) { readfile($cacheFile); exit; }
    echo json_encode(['success' => false, 'repos' => []]);
    exit;
}

$out = [];
$langs = [];
foreach ($repos as $r) {
    if (!empty($r['fork'])) continue;
    if (!empty($r['language'])) $langs[$r['language']] = ($langs[$r['language']] ?? 0) + 1;
    $out[] = [
        'name'        => $r['name'],
        'description' => $r['description'] ?? '',
        'url'         => $r['html_url'],
        'language'    => $r['language'] ?? '',
        'stars'       => (int)($r['stargazers_count'] ?? 0),
        'updated'     => substr((string)($r['pushed_at'] ?? $r['updated_at'] ?? ''), 0, 10),
    ];
}
arsort($langs);
$json = json_encode(['success' => true, 'user' => GH_USER, 'repos' => array_slice($out, 0, 6), 'languages' => $langs, 'total' => count($out)], JSON_UNESCAPED_UNICODE);
@file_put_contents($cacheFile, $json);
echo $json;
