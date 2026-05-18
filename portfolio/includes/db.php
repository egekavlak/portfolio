<?php
/**
 * includes/db.php
 * Veritabanı bağlantısı (PDO)
 * Author: Ad Soyad
 */

define('DB_HOST', '127.0.0.1');
define('DB_USER', 'root');        // Kendi kullanıcı adınla değiştir
define('DB_PASS', 'root');            // Kendi şifrenle değiştir
define('DB_PORT', 8889);
define('DB_NAME', 'portfolio_db');
define('DB_CHARSET', 'utf8mb4');

function getDB(): PDO {
    static $pdo = null;
    if ($pdo !== null) return $pdo;

    $dsn = sprintf(
        'mysql:host=%s;port=8889;dbname=%s;charset=%s',
        DB_HOST, DB_NAME, DB_CHARSET
    );

    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];

    try {
        $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
    } catch (PDOException $e) {
        // Prodüksiyonda detayı gizle
        http_response_code(500);
        die(json_encode(['success' => false, 'message' => 'Veritabanı bağlantı hatası.']));
    }

    return $pdo;
}

// JSON çıktı için yardımcı
function jsonResponse(bool $success, $data = null, string $message = ''): void {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode([
        'success' => $success,
        'message' => $message,
        'data'    => $data,
    ], JSON_UNESCAPED_UNICODE);
    exit;
}
