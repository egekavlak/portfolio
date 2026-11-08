<?php
/**
 * router.php — PHP'nin dahili sunucusu için yönlendirici
 * Kullanım: php -S localhost:8000 router.php   (veya baslat.command)
 *
 * Veritabanı dosyası, ayarlar ve yedekler tarayıcıdan açılamasın diye engellenir.
 * Diğer her istek normal şekilde sunulur.
 */
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/');

if (preg_match('#^/(data|includes|sql|_yedek[^/]*)(/|$)#i', $path)
    || preg_match('#\.(sqlite|sqlite-wal|sqlite-shm|md|command)$#i', $path)
    || preg_match('#/\.user\.ini$#i', $path)
    || preg_match('#^/uploads/.*\.(php\d?|phtml|phar)$#i', $path)) {
    http_response_code(403);
    header('Content-Type: text/plain; charset=utf-8');
    echo '403 — Bu dosyaya erişim yok.';
    return true;
}

// robots.txt, site haritasının tam adresini yazabilmek için PHP'den üretilir
if ($path === '/robots.txt') { require __DIR__ . '/robots.php'; return true; }

return false;   // dosyayı normal sun (PHP dosyaları çalıştırılır)
