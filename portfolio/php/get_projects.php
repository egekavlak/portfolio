<?php
/**
 * php/get_projects.php
 * Projeleri veritabanından çekip JSON döndürür (AJAX endpoint)
 * Author: Ad Soyad
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

require_once '../includes/db.php';

try {
    $db = getDB();

    $category = isset($_GET['category']) ? trim($_GET['category']) : 'all';
    $allowed  = ['all', 'frontend', 'fullstack', 'php'];

    if (!in_array($category, $allowed)) {
        $category = 'all';
    }

    if ($category === 'all') {
        $stmt = $db->prepare(
            'SELECT id, title, description, tags, category, emoji, demo_url, github_url
             FROM projects
             WHERE is_active = 1
             ORDER BY created_at DESC'
        );
        $stmt->execute();
    } else {
        $stmt = $db->prepare(
            'SELECT id, title, description, tags, category, emoji, demo_url, github_url
             FROM projects
             WHERE is_active = 1 AND category = ?
             ORDER BY created_at DESC'
        );
        $stmt->execute([$category]);
    }

    $projects = $stmt->fetchAll();

    echo json_encode([
        'success'  => true,
        'projects' => $projects,
        'count'    => count($projects),
    ], JSON_UNESCAPED_UNICODE);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success'  => false,
        'message'  => 'Projeler yüklenemedi.',
        'projects' => [],
    ]);
}
