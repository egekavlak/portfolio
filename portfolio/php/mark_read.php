<?php
/**
 * php/mark_read.php — Mesajı okundu işaretle
 */
session_start();
header('Content-Type: application/json; charset=utf-8');

if (!isset($_SESSION['admin_id'])) {
    die(json_encode(['success'=>false]));
}

require_once '../includes/db.php';
$body = json_decode(file_get_contents('php://input'), true);
$id   = (int)($body['id'] ?? 0);

try {
    $db = getDB();
    $db->prepare("UPDATE messages SET status='read' WHERE id=?")->execute([$id]);
    echo json_encode(['success'=>true]);
} catch (Exception $e) {
    echo json_encode(['success'=>false]);
}
