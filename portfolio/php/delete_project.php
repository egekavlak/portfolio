<?php
/**
 * php/delete_project.php — Proje sil (Admin)
 */
session_start();
header('Content-Type: application/json; charset=utf-8');

if (!isset($_SESSION['admin_id'])) {
    die(json_encode(['success'=>false,'message'=>'Yetkisiz erişim.']));
}

require_once '../includes/db.php';
$body = json_decode(file_get_contents('php://input'), true);
$id   = (int)($body['id'] ?? 0);

if ($id <= 0) die(json_encode(['success'=>false,'message'=>'Geçersiz ID.']));

try {
    $db   = getDB();
    $stmt = $db->prepare('DELETE FROM projects WHERE id = ?');
    $stmt->execute([$id]);
    echo json_encode(['success'=>true]);
} catch (Exception $e) {
    echo json_encode(['success'=>false,'message'=>'Silme başarısız.']);
}
