<?php
/**
 * includes/helpers.php — ortak yardımcılar
 * Ayarlar, ziyaret istatistiği, kaçış fonksiyonları.
 */
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/schema.php';

function e($s): string {
    return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
}

function clientIp(): string {
    return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
}

/* ── Ayarlar (settings tablosu) ── */
function setting(string $name, $default = '') {
    static $cache = null;
    if ($cache === null) {
        $cache = [];
        try {
            $db = dbConnect();
            ensureSchema($db);
            foreach ($db->query('SELECT name, value FROM settings') as $r) $cache[$r['name']] = $r['value'];
        } catch (Throwable $e) {}
    }
    return $cache[$name] ?? $default;
}
function saveSetting(PDO $db, string $name, string $value): void {
    $exists = $db->prepare('SELECT COUNT(*) FROM settings WHERE name = ?');
    $exists->execute([$name]);
    $sql = (int)$exists->fetchColumn() ? 'UPDATE settings SET value = ? WHERE name = ?' : 'INSERT INTO settings (value, name) VALUES (?, ?)';
    $db->prepare($sql)->execute([$value, $name]);
}

/* ── Ziyaret istatistiği (çerezsiz) ──
   Ziyaretçi; IP + tarayıcı + günlük tuzdan üretilen 16 karakterlik bir özetle sayılır.
   IP adresi saklanmaz, ertesi gün aynı kişi farklı özet alır. */
const EVENT_TYPES = ['pageview', 'project_view', 'post_view', 'tool_use', 'cv_download', 'cvmaker_pdf', 'cv_share', 'file_convert'];

function isBot(): bool {
    return (bool)preg_match('/bot|crawl|spider|slurp|preview|headless|lighthouse|curl|wget/i', $_SERVER['HTTP_USER_AGENT'] ?? '');
}

function visitorHash(): string {
    return substr(hash('sha256', clientIp() . '|' . ($_SERVER['HTTP_USER_AGENT'] ?? '') . '|' . date('Y-m-d') . '|' . __DIR__), 0, 16);
}

function trackEvent(string $type, string $ref = ''): void {
    if (!in_array($type, EVENT_TYPES, true) || isBot()) return;
    try {
        $db = dbConnect();
        $db->prepare('INSERT INTO events (type, ref, visitor, day, created_at) VALUES (?,?,?,?,?)')
           ->execute([$type, mb_substr($ref, 0, 190), visitorHash(), date('Y-m-d'), dbNow()]);
    } catch (Throwable $e) {
        // istatistik hatası sayfayı bozmasın
    }
}

/** Projenin kapak görseli ve tüm görselleri */
function projectImages(PDO $db, int $projectId): array {
    $s = $db->prepare('SELECT id, path FROM project_images WHERE project_id = ? ORDER BY sort_order ASC, id ASC');
    $s->execute([$projectId]);
    return $s->fetchAll();
}

/** Site adresi (sitemap, paylaşım kartları için) */
function siteUrl(string $path = ''): string {
    $configured = rtrim((string)setting('site_url', ''), '/');
    if ($configured === '') {
        $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['SERVER_PORT'] ?? '') == 443;
        $base  = ($https ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? 'localhost');
        $dir   = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/');
        $dir   = preg_replace('#/(php|admin)$#', '', $dir);
        $configured = $base . $dir;
    }
    return $configured . '/' . ltrim($path, '/');
}

/* ── Yönetici bildirimi: e-posta ve/veya Telegram (Ayarlar > Bildirimler) ──
   Mesaj, görüşme talebi ve ziyaretçi defteri notu geldiğinde çağrılır.
   Bildirim hatası asıl işlemi asla bozmaz. */
function notifyAdmin(string $subject, string $text, string $replyTo = ''): void {
    $text .= "\n\n— Panel: " . siteUrl('admin/dashboard.php');

    if (setting('notify_enabled') === '1' && ($to = setting('notify_email')) !== '') {
        $safe = fn($s) => str_replace(["\r", "\n"], ' ', $s);   // başlık enjeksiyonunu önle
        $headers = "Content-Type: text/plain; charset=UTF-8";
        if ($replyTo !== '' && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) $headers .= "\r\nReply-To: " . $safe($replyTo);
        @mail($to, '=?UTF-8?B?' . base64_encode($safe($subject)) . '?=', $text, $headers);
    }

    $token = setting('telegram_token', '');
    $chat  = setting('telegram_chat', '');
    if (setting('telegram_enabled') === '1' && $token !== '' && $chat !== '') {
        telegramSend($token, $chat, "🔔 $subject\n\n$text");
    }
}

/** Telegram Bot API ile mesaj gönderir; başarılıysa true. (Ayarlar > "Test mesajı gönder" de kullanır) */
function telegramSend(string $token, string $chat, string $text): bool {
    if (!preg_match('/^\d+:[A-Za-z0-9_-]{20,}$/', $token)) return false;
    $url  = "https://api.telegram.org/bot$token/sendMessage";
    $body = http_build_query(['chat_id' => $chat, 'text' => mb_substr($text, 0, 4000), 'disable_web_page_preview' => 'true']);
    $ctx  = stream_context_create(['http' => [
        'method' => 'POST', 'timeout' => 5, 'ignore_errors' => true,
        'header' => "Content-Type: application/x-www-form-urlencoded\r\n", 'content' => $body,
    ]]);
    $res = @file_get_contents($url, false, $ctx);
    $j = $res ? json_decode($res, true) : null;
    return !empty($j['ok']);
}

/** Herkese açık formlar için basit hız sınırı (events tablosunu kullanmaz, kendi tablosuna bakar). */
function tooManyRecent(PDO $db, string $table, int $max, int $seconds): bool {
    $q = $db->prepare("SELECT COUNT(*) FROM $table WHERE ip_address = ? AND created_at >= ?");
    $q->execute([clientIp(), date('Y-m-d H:i:s', time() - $seconds)]);
    return (int)$q->fetchColumn() >= $max;
}

/* ── Görsel optimizasyonu (GD) ──
   Uzun kenarı $max pikseli geçmeyecek şekilde küçültür ve WebP olarak kaydeder.
   GD/WebP yoksa false döner; çağıran taraf orijinal dosyayla devam eder. */
function optimizeImage(string $src, string $dst, int $max = 800, int $quality = 82): bool {
    if (!function_exists('imagewebp') || !($info = @getimagesize($src))) return false;
    $img = match ($info[2]) {
        IMAGETYPE_JPEG => @imagecreatefromjpeg($src),
        IMAGETYPE_PNG  => @imagecreatefrompng($src),
        IMAGETYPE_WEBP => @imagecreatefromwebp($src),
        default        => false,
    };
    if (!$img) return false;
    // Telefon fotoğraflarındaki EXIF yönünü düzelt
    if ($info[2] === IMAGETYPE_JPEG && function_exists('exif_read_data')) {
        $o = (int)(@exif_read_data($src)['Orientation'] ?? 1);
        $rot = [3 => 180, 6 => -90, 8 => 90][$o] ?? 0;
        if ($rot && ($r = imagerotate($img, $rot, 0))) { $img = $r; }
    }
    [$w, $h] = [imagesx($img), imagesy($img)];
    $scale = min(1, $max / max($w, $h));
    if ($scale < 1) {
        $out = imagecreatetruecolor((int)round($w * $scale), (int)round($h * $scale));
        imagealphablending($out, false); imagesavealpha($out, true);
        imagecopyresampled($out, $img, 0, 0, 0, 0, imagesx($out), imagesy($out), $w, $h);
        $img = $out;
    }
    $ok = imagewebp($img, $dst, $quality);
    return $ok && filesize($dst) > 0;
}

/** Bir görselin yanında aynı adlı .webp sürümü varsa onu döndürür (eski yüklemeler için). */
function webpVariant(string $path): string {
    if ($path === '' || str_ends_with(strtolower($path), '.webp')) return $path;
    $webp = preg_replace('/\.(jpe?g|png)$/i', '.webp', $path);
    return is_file(dirname(__DIR__) . '/' . $webp) ? $webp : $path;
}

/* ── Ana sayfa tasarımı ── */
const HOME_DESIGNS = ['gezegen' => 'Gezegen', 'cesur' => 'Cesur'];
const HOME_DEFAULT = 'cesur'; // panelden seçim yapılmadıysa açılan tasarım

/** ?tasarim=… (hatırlanır) → çerez → paneldeki varsayılan */
function homeDesign(): string {
    $default = setting('home_design', HOME_DEFAULT);
    if (!isset(HOME_DESIGNS[$default])) $default = HOME_DEFAULT;
    if (setting('design_switch', '1') !== '1') return $default;
    $q = $_GET['tasarim'] ?? '';
    if (is_string($q) && isset(HOME_DESIGNS[$q])) {
        setcookie('tasarim', $q, ['expires' => time() + 365 * 86400, 'path' => '/', 'samesite' => 'Lax']);
        return $q;
    }
    $c = $_COOKIE['tasarim'] ?? '';
    return is_string($c) && isset(HOME_DESIGNS[$c]) ? $c : $default;
}

/** Dosya değişince adresi de değişir; tarayıcı eski CSS/JS'i önbellekten vermez */
function asset(string $path): string {
    $t = @filemtime(__DIR__ . '/../' . $path);
    return $path . ($t ? '?v=' . $t : '');
}

/** 3D modüllerinin birbirini yüklerken de sürümlü adresi kullanması için */
function importMap(): string {
    $map = [];
    foreach (['js/vendor/three.min.js', 'js/3d/kit.js', 'js/3d/letters.js', 'js/3d/land.js', 'js/3d/models.js', 'js/3d/engine.js'] as $f) $map['./' . $f] = './' . asset($f);
    return json_encode(['imports' => $map], JSON_UNESCAPED_SLASHES | JSON_HEX_TAG);
}

/** Yazı tipi ve ikon CSS'i: ilk çizimi bekletmeden yüklenir */
function fontLinks(): void {
    $urls = [
        'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;600&family=Special+Gothic:wdth,wght@100,400..700&family=Special+Gothic+Condensed+One&display=swap',
        'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css',
    ];
    foreach ($urls as $u) echo '<link rel="stylesheet" href="' . e($u) . '" media="print" onload="this.media=\'all\'" /><noscript><link rel="stylesheet" href="' . e($u) . '" /></noscript>' . "\n  ";
}
