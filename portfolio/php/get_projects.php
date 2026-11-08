<?php
/**
 * php/get_projects.php
 * Aktif projeleri sıralı olarak JSON döndürür (ana sayfa AJAX).
 */

header('Content-Type: application/json; charset=utf-8');

require_once '../includes/db.php';
require_once '../includes/schema.php';

try {
    $db = getDB();
    ensureSchema($db);

    $category = isset($_GET['category']) ? trim($_GET['category']) : 'all';
    if (!in_array($category, ['all', 'frontend', 'fullstack', 'php'], true)) {
        $category = 'all';
    }

    $sql = 'SELECT id, slug, title, description, bullets, tags, category, emoji, demo_url, github_url,
                   (SELECT path FROM project_images i WHERE i.project_id = projects.id ORDER BY sort_order, id LIMIT 1) AS cover
            FROM projects WHERE is_active = 1';
    $params = [];
    if ($category !== 'all') {
        $sql .= ' AND category = ?';
        $params[] = $category;
    }
    $sql .= ' ORDER BY sort_order ASC, created_at DESC';

    $stmt = $db->prepare($sql);
    $stmt->execute($params);
    $projects = array_map(function ($p) {
        $p['bullets'] = splitBullets($p['bullets']);
        return $p;
    }, $stmt->fetchAll());

    echo json_encode(['success' => true, 'projects' => $projects, 'count' => count($projects)], JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Projeler yüklenemedi.', 'projects' => []]);
}
