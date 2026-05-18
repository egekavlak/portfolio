<?php
/**
 * php/save_project.php — Proje kaydet (Admin)
 */
session_start();
header('Content-Type: application/json; charset=utf-8');

if (!isset($_SESSION['admin_id'])) {
    die(json_encode(['success'=>false,'message'=>'Yetkisiz erişim.']));
}

require_once '../includes/db.php';

$body = json_decode(file_get_contents('php://input'), true);

$title       = trim($body['title']       ?? '');
$description = trim($body['description'] ?? '');
$category    = trim($body['category']    ?? 'frontend');
$tags        = trim($body['tags']        ?? '');
$emoji       = trim($body['emoji']       ?? '🖥️');
$demo_url    = trim($body['demo_url']    ?? '');
$github_url  = trim($body['github_url']  ?? '');

if (strlen($title) < 2 || strlen($description) < 5) {
    die(json_encode(['success'=>false,'message'=>'Başlık ve açıklama zorunludur.']));
}

$allowed_cats = ['frontend','fullstack','php'];
if (!in_array($category, $allowed_cats)) $category = 'frontend';

try {
    $db   = getDB();
    $stmt = $db->prepare(
        'INSERT INTO projects (title, description, category, tags, emoji, demo_url, github_url, is_active, created_at)
         VALUES (?,?,?,?,?,?,?,1,NOW())'
    );
    $stmt->execute([$title, $description, $category, $tags, $emoji, $demo_url, $github_url]);
    echo json_encode(['success'=>true,'message'=>'Proje eklendi.','id'=>$db->lastInsertId()]);
} catch (Exception $e) {
    echo json_encode(['success'=>false,'message'=>'Veritabanı hatası.']);
}
