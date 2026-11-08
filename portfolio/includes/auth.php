<?php
/**
 * includes/auth.php
 * Admin oturumu: giriş kontrolü, zaman aşımı ve JSON API yardımcıları.
 */

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax']);
    session_start();
}

const ADMIN_TIMEOUT = 1800; // 30 dk hareketsizlikte oturum kapanır

/** Admin giriş yapmış mı? (zaman aşımını da kontrol eder ve süreyi yeniler) */
function adminLoggedIn(): bool {
    if (empty($_SESSION['admin_id'])) return false;
    if (isset($_SESSION['login_time']) && time() - $_SESSION['login_time'] > ADMIN_TIMEOUT) {
        session_unset();
        session_destroy();
        return false;
    }
    $_SESSION['login_time'] = time();
    return true;
}

/** Sayfalar için: giriş yoksa login'e yönlendir */
function requireAdminPage(): void {
    if (!adminLoggedIn()) {
        header('Location: login.php?timeout=1');
        exit;
    }
}

/** API uçları için: giriş + POST + JSON zorunlu (JSON şartı basit CSRF koruması sağlar) */
function requireAdminApi(): void {
    header('Content-Type: application/json; charset=utf-8');
    if (!adminLoggedIn()) {
        http_response_code(401);
        apiOut(false, 'Oturum süresi doldu, tekrar giriş yap.');
    }
    if ($_SERVER['REQUEST_METHOD'] !== 'POST' || stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') === false) {
        http_response_code(400);
        apiOut(false, 'Geçersiz istek.');
    }
}

function jsonBody(): array {
    $body = json_decode(file_get_contents('php://input'), true);
    return is_array($body) ? $body : [];
}

function apiOut(bool $ok, string $message = '', array $extra = []): void {
    echo json_encode(['success' => $ok, 'message' => $message] + $extra, JSON_UNESCAPED_UNICODE);
    exit;
}
