<?php
/**
 * php/convert.php — ofis belgesi dönüştürücü (LibreOffice, herkese açık)
 *   GET  ?check=1                     → { available, max_mb }
 *   POST multipart: file=<dosya>, to=<pdf|docx|odt|pptx|odp|xlsx|ods>
 *        → dönüştürülmüş dosya (indirme) ya da JSON hata
 *
 * Güvenlik: uzantı + dosya imzası kontrolü, boyut sınırı, ziyaretçi başına saatlik sınır,
 * web kökü dışında geçici klasör, iş bitince (hata olsa da) dosyalar silinir,
 * aynı anda tek dönüşüm (LibreOffice profili kilitli), 90 sn zaman aşımı.
 * LibreOffice yoksa (çoğu paylaşımlı hosting) available=false döner; arayüz bunu söyler.
 */
require_once '../includes/helpers.php';

const CONVERT_MAX_MB   = 25;
const CONVERT_PER_HOUR = 20;
const CONVERT_TIMEOUT  = 90;

// Girdi uzantısı → izin verilen çıktılar
const CONVERT_MAP = [
    'docx' => ['pdf', 'odt'],  'doc' => ['pdf', 'docx', 'odt'], 'odt' => ['pdf', 'docx'], 'rtf' => ['pdf', 'docx', 'odt'], 'txt' => ['pdf', 'docx', 'odt'],
    'pptx' => ['pdf', 'odp'],  'ppt' => ['pdf', 'pptx', 'odp'], 'odp' => ['pdf', 'pptx'],
    'xlsx' => ['pdf', 'ods'],  'xls' => ['pdf', 'xlsx', 'ods'], 'ods' => ['pdf', 'xlsx'], 'csv' => ['pdf', 'xlsx', 'ods'],
];
const CONVERT_MIME = [
    'pdf' => 'application/pdf',
    'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'odt' => 'application/vnd.oasis.opendocument.text',
    'pptx' => 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'odp' => 'application/vnd.oasis.opendocument.presentation',
    'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'ods' => 'application/vnd.oasis.opendocument.spreadsheet',
];

function fail(string $msg, int $code = 400): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['success' => false, 'message' => $msg], JSON_UNESCAPED_UNICODE);
    exit;
}

/** LibreOffice'in yolu (yoksa null). SOFFICE ortam değişkeniyle de verilebilir. */
function sofficePath(): ?string {
    if (!function_exists('proc_open')) return null;
    $candidates = array_filter([
        getenv('SOFFICE') ?: null,
        '/opt/homebrew/bin/soffice', '/usr/local/bin/soffice', '/usr/bin/soffice', '/usr/bin/libreoffice',
        '/Applications/LibreOffice.app/Contents/MacOS/soffice', '/opt/libreoffice/program/soffice', '/snap/bin/libreoffice',
    ]);
    foreach ($candidates as $p) if (@is_file($p) && @is_executable($p)) return $p;
    return null;
}

/** Dosya imzası uzantıyla uyumlu mu? (zip tabanlı / eski OLE / RTF / düz metin) */
function signatureOk(string $path, string $ext): bool {
    $head = (string)@file_get_contents($path, false, null, 0, 8);
    if (in_array($ext, ['docx', 'pptx', 'xlsx', 'odt', 'odp', 'ods'], true)) return str_starts_with($head, "PK\x03\x04");
    if (in_array($ext, ['doc', 'ppt', 'xls'], true)) return str_starts_with($head, "\xD0\xCF\x11\xE0\xA1\xB1\x1A\xE1");
    if ($ext === 'rtf') return str_starts_with($head, '{\rtf');
    // txt / csv: ikili (binary) içerik olmamalı
    return !preg_match('/[\x00-\x08\x0E-\x1F]/', (string)@file_get_contents($path, false, null, 0, 4096));
}

function rrmdir(string $dir): void {
    if (!is_dir($dir)) return;
    foreach (array_diff(scandir($dir), ['.', '..']) as $f) {
        $p = "$dir/$f";
        is_dir($p) && !is_link($p) ? rrmdir($p) : @unlink($p);
    }
    @rmdir($dir);
}

$soffice = sofficePath();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    $limit = min(CONVERT_MAX_MB, (int)ini_get('upload_max_filesize'), (int)ini_get('post_max_size'));
    echo json_encode(['success' => true, 'available' => $soffice !== null, 'max_mb' => max(1, $limit), 'map' => CONVERT_MAP]);
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Geçersiz istek.', 405);
if (!$soffice) fail('Bu sunucuda belge dönüştürücü (LibreOffice) kurulu değil.', 503);

// Dosya post_max_size'ı aşınca PHP $_FILES'ı boş bırakır
if (empty($_FILES['file'])) fail('Dosya alınamadı. Boyutu sunucu sınırını aşıyor olabilir.', 413);
$f = $_FILES['file'];
if ($f['error'] === UPLOAD_ERR_INI_SIZE || $f['error'] === UPLOAD_ERR_FORM_SIZE) fail('Dosya çok büyük.', 413);
if ($f['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) fail('Dosya yüklenemedi.');
if ($f['size'] > CONVERT_MAX_MB * 1024 * 1024) fail('Dosya en fazla ' . CONVERT_MAX_MB . ' MB olabilir.', 413);

$ext = strtolower(pathinfo((string)$f['name'], PATHINFO_EXTENSION));
$to  = strtolower((string)($_POST['to'] ?? 'pdf'));
if (!isset(CONVERT_MAP[$ext])) fail('Bu dosya türü desteklenmiyor.');
if (!in_array($to, CONVERT_MAP[$ext], true)) fail(strtoupper($ext) . ' dosyası ' . strtoupper($to) . ' biçimine çevrilemiyor.');
if (!signatureOk($f['tmp_name'], $ext)) fail('Dosyanın içeriği uzantısıyla uyuşmuyor ya da dosya bozuk.');

// Ziyaretçi başına saatlik sınır (çerezsiz anonim özet; IP saklanmaz)
try {
    $db = getDB();
    $q = $db->prepare("SELECT COUNT(*) FROM events WHERE type = 'file_convert' AND visitor = ? AND created_at >= ?");
    $q->execute([visitorHash(), date('Y-m-d H:i:s', time() - 3600)]);
    if ((int)$q->fetchColumn() >= CONVERT_PER_HOUR) fail('Bir saat içinde en fazla ' . CONVERT_PER_HOUR . ' belge dönüştürülebilir.', 429);
} catch (Throwable $e) { /* istatistik tablosu yoksa sınırsız devam */ }

// Web kökü dışında, isteğe özel geçici klasör; iş bitince her durumda silinir
$work = sys_get_temp_dir() . '/pf_convert_' . bin2hex(random_bytes(8));
if (!mkdir($work, 0700, true)) fail('Geçici klasör oluşturulamadı.', 500);
register_shutdown_function('rrmdir', $work);
$in = "$work/girdi.$ext";
if (!move_uploaded_file($f['tmp_name'], $in)) fail('Dosya kaydedilemedi.', 500);

// Tek LibreOffice profili + kilit: aynı anda tek dönüşüm (eşzamanlı çalışınca profil bozulur)
$profile = sys_get_temp_dir() . '/pf_lo_profile';
$lock = fopen(sys_get_temp_dir() . '/pf_lo.lock', 'c');
if (!$lock || !flock($lock, LOCK_EX)) fail('Dönüştürücü meşgul, biraz sonra tekrar dene.', 503);

$filter = $to === 'pdf' ? 'pdf' : $to;
$cmd = [$soffice, '--headless', '--norestore', '--nologo', '--nolockcheck', '--nodefault',
        '-env:UserInstallation=file://' . $profile];
// CSV: Türkçe Excel ";" ile kaydeder ve çoğu zaman Windows-1254 kodlamasıdır.
// Kodlamayı UTF-8'e çevir, ayırıcıyı ilk satırdan algıla ve LibreOffice'e söyle.
if ($ext === 'csv') {
    $raw = (string)file_get_contents($in);
    if (!mb_check_encoding($raw, 'UTF-8')) $raw = mb_convert_encoding($raw, 'UTF-8', 'Windows-1254');
    file_put_contents($in, preg_replace('/^\xEF\xBB\xBF/', '', $raw));
    $first = strtok($raw, "\n");
    $sep = substr_count($first, ';') > substr_count($first, ',') ? 59 : (substr_count($first, "\t") > substr_count($first, ',') ? 9 : 44);
    $cmd[] = "--infilter=CSV:$sep,34,76,1";
}
array_push($cmd, '--convert-to', $filter, '--outdir', $work, $in);
$proc = proc_open($cmd, [0 => ['pipe', 'r'], 1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes, $work,
                  ['HOME' => $work, 'PATH' => '/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin:/usr/local/bin']);
if (!is_resource($proc)) { flock($lock, LOCK_UN); fail('Dönüştürücü başlatılamadı.', 500); }
fclose($pipes[0]);
stream_set_blocking($pipes[1], false); stream_set_blocking($pipes[2], false);
$start = time();
while (($st = proc_get_status($proc))['running']) {
    if (time() - $start > CONVERT_TIMEOUT) { proc_terminate($proc, 9); break; }
    usleep(150000);
    stream_get_contents($pipes[1]); stream_get_contents($pipes[2]);   // tamponlar dolmasın
}
fclose($pipes[1]); fclose($pipes[2]); proc_close($proc);
flock($lock, LOCK_UN); fclose($lock);

$out = "$work/girdi.$to";
if (!is_file($out) || filesize($out) === 0) fail(time() - $start > CONVERT_TIMEOUT ? 'Dönüştürme çok uzun sürdü.' : 'Belge dönüştürülemedi. Dosya şifreli ya da bozuk olabilir.', 422);

trackEvent('file_convert', "$ext-$to");
$name = preg_replace('/[^\p{L}\p{N}._ -]+/u', '_', pathinfo((string)$f['name'], PATHINFO_FILENAME)) ?: 'belge';
header('Content-Type: ' . CONVERT_MIME[$to]);
header('Content-Length: ' . filesize($out));
header("Content-Disposition: attachment; filename=\"belge.$to\"; filename*=UTF-8''" . rawurlencode("$name.$to"));
header('Cache-Control: no-store');
readfile($out);
