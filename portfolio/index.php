<?php
/**
 * index.php — ana sayfa (TR / EN)
 * İki tasarım vardır: "gezegen" ve "cesur" (?tasarim=…). Üst kısımları
 * includes/home/{gezegen,cesur}.php, ortak bölümleri includes/home/bolumler.php çizer.
 * Dinamik bölümler (yazılar, sertifikalar, referanslar, araç sayacı) sunucuda çizilir;
 * içerik yoksa bölüm hiç gösterilmez. Projeler ve GitHub repoları JS ile yüklenir.
 */
require_once 'includes/helpers.php';
require_once 'includes/markdown.php';
require_once 'includes/i18n.php';
require_once 'includes/world_data.php';

$L  = lang();
$db = tryDB();
$posts = $certs = $refs = $notes = [];
$noteCount = 0;
$toolUses = 0;
$projectCount = 15;
if ($db) {
    try {
        $projectCount = (int)$db->query('SELECT COUNT(*) FROM projects WHERE is_active = 1')->fetchColumn() ?: $projectCount;
        $posts = $db->query('SELECT title, slug, excerpt, content, created_at FROM posts WHERE is_published = 1 ORDER BY created_at DESC LIMIT 3')->fetchAll();
        $certs = $db->query('SELECT title, issuer, issued_on, url FROM certificates ORDER BY sort_order ASC, issued_on DESC')->fetchAll();
        $refs  = $db->query('SELECT name, role, quote FROM testimonials WHERE is_active = 1 ORDER BY sort_order ASC, id DESC')->fetchAll();
        $notes = $db->query('SELECT name, message, created_at FROM guestbook WHERE is_approved = 1 ORDER BY created_at DESC LIMIT 6')->fetchAll();
        $noteCount = (int)$db->query('SELECT COUNT(*) FROM guestbook WHERE is_approved = 1')->fetchColumn();
        $q = $db->prepare("SELECT COUNT(*) FROM events WHERE type IN ('tool_use','cvmaker_pdf') AND day >= ?");
        $q->execute([date('Y-m-01')]);
        $toolUses = (int)$q->fetchColumn();
    } catch (Throwable $e) {}
}

$trips = worldTrips($db);
$gigs  = worldGigs($db);

$design  = homeDesign();
$meetOn  = setting('meet_enabled', '1') === '1';
$theme   = ($_COOKIE['theme'] ?? 'light') === 'dark' ? 'dark' : 'light';
// Profil fotoğrafı (panel › Ayarlar). Yoksa kartta logo görünür.
$photo    = setting('profile_photo', '');
if ($photo !== '' && !is_file(__DIR__ . '/' . $photo)) $photo = '';
$photo    = webpVariant($photo);   // varsa küçültülmüş WebP sürümü
$photoPos = ['top' => '50% 18%', 'center' => '50% 50%', 'bottom' => '50% 82%'][setting('profile_pos', 'center')] ?? '50% 50%';
$desc    = t('Ege Kavlak — Haliç Üniversitesi Yazılım Mühendisliği öğrencisi. React Native ile mobil uygulamalar, Python ile yapay zekâ ve güvenlik projeleri, web uygulamaları.');
$canon   = siteUrl($L === 'en' ? '?lang=en' : '');
$other   = $L === 'en' ? 'tr' : 'en';
$minutes = fn($text) => max(1, (int)round(count(preg_split('/\s+/', trim(strip_tags($text)))) / 200));
$fmtDate = fn($d) => $L === 'en' ? date('j M Y', strtotime($d)) : date('d.m.Y', strtotime($d));
$jsonLd = [
    '@context' => 'https://schema.org', '@type' => 'Person', 'name' => 'Erdoğan Ege Kavlak', 'alternateName' => 'Ege Kavlak',
    'jobTitle' => $L === 'en' ? 'Software Engineering Student' : 'Yazılım Mühendisliği Öğrencisi', 'url' => siteUrl(),
    'email' => 'mailto:egekav@hotmail.com', 'address' => ['@type' => 'PostalAddress', 'addressLocality' => 'İstanbul', 'addressCountry' => 'TR'],
    'alumniOf' => ['@type' => 'CollegeOrUniversity', 'name' => 'Haliç Üniversitesi'],
    'knowsAbout' => ['PHP', 'MySQL', 'JavaScript', 'HTML', 'CSS', 'Java', 'JavaFX', 'SQL'],
    'image' => $photo !== '' ? siteUrl($photo) : siteUrl('img/logo.svg'),
    'sameAs' => ['https://linkedin.com/in/ege-kavlak-105b27252', 'https://github.com/egekavlak', 'https://instagram.com/ege_kavlak'],
];
trackEvent('pageview', 'home');
?><!DOCTYPE html>
<html lang="<?= $L ?>" data-theme="<?= $theme ?>" data-design="<?= $design ?>">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title><?= $L === 'en' ? 'Ege Kavlak — Software Engineering Student' : 'Ege Kavlak — Yazılım Mühendisliği Öğrencisi' ?></title>
  <meta name="description" content="<?= e($desc) ?>" />
  <link rel="canonical" href="<?= e($canon) ?>" />
  <link rel="alternate" hreflang="tr" href="<?= e(siteUrl()) ?>" />
  <link rel="alternate" hreflang="en" href="<?= e(siteUrl('?lang=en')) ?>" />
  <meta property="og:type" content="profile" />
  <meta property="og:title" content="Ege Kavlak" />
  <meta property="og:description" content="<?= e($desc) ?>" />
  <meta property="og:url" content="<?= e($canon) ?>" />
  <meta property="og:image" content="<?= e(siteUrl('img/og.png')) ?>" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:locale" content="<?= $L === 'en' ? 'en_US' : 'tr_TR' ?>" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="theme-color" content="<?= $design === 'cesur' ? '#ff4a00' : '#6db0de' ?>" />
  <link rel="icon" href="img/favicon.svg" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="img/apple-touch-icon.png" />
  <script type="application/ld+json"><?= json_encode($jsonLd, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) ?></script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="preconnect" href="https://cdnjs.cloudflare.com" />
  <?php fontLinks(); ?>
  <link rel="stylesheet" href="<?= asset('css/home.css') ?>" />
  <link rel="stylesheet" href="<?= asset('css/world.css') ?>" />
  <?php if ($design === 'cesur'): ?><link rel="stylesheet" href="<?= asset('css/cesur.css') ?>" /><?php endif; ?>
  <script type="importmap"><?= importMap() ?></script>
  <link rel="modulepreload" href="<?= asset('js/vendor/three.min.js') ?>" />
  <script>window.LANG = <?= json_encode($L) ?>; window.I18N = <?= json_encode(jsDict(), JSON_UNESCAPED_UNICODE | JSON_HEX_TAG) ?>;</script>
</head>
<body>

<div class="nav-shell"><div class="wide">
  <?php $navHome = true; $navActive = ''; require 'includes/nav.php'; ?>
</div></div>

<!-- 3D sahne: sayfanın arkasında sabit durur -->
<div id="scene" class="scene" aria-hidden="true"></div>

<?php require "includes/home/$design.php"; ?>
<?php require 'includes/home/bolumler.php'; ?>

<?php if (setting('design_switch', '1') === '1'): ?>
<nav class="switch" aria-label="<?= te('Tasarım') ?>">
  <?php foreach (HOME_DESIGNS as $k => $name): ?><a href="?tasarim=<?= $k ?>"<?= $design === $k ? ' aria-current="true"' : '' ?>><?= te($name) ?></a><?php endforeach; ?>
</nav>
<?php endif; ?>

<!-- ══════════════════ CV POPUP ══════════════════ -->
<dialog class="cv-modal" id="cv-modal" aria-labelledby="cv-modal-title">
  <div class="cv-modal-bar">
    <div class="cv-modal-title"><i class="fa-solid fa-file-lines"></i><b id="cv-modal-title"><?= te('Özgeçmiş') ?></b></div>
    <div class="cv-modal-actions">
      <button type="button" class="btn soft sm" id="cv-print"><i class="fa-solid fa-print"></i><span><?= te('Yazdır') ?></span></button>
      <button type="button" class="btn sm" id="cv-download"><i class="fa-solid fa-arrow-down"></i><span><?= te('PDF indir') ?></span></button>
      <button type="button" class="round-btn" id="cv-close" aria-label="<?= te('Kapat') ?>"><i class="fa-solid fa-xmark"></i></button>
    </div>
  </div>
  <div class="cv-modal-body">
    <div class="cv-modal-loading"><div class="spinner"></div></div>
    <iframe id="cv-frame" title="<?= te('CV önizleme') ?>"></iframe>
  </div>
</dialog>

<script src="<?= asset('js/nav.js') ?>" defer></script>
<script src="<?= asset('js/visuals.js') ?>" defer></script>
<script src="<?= asset('js/main.js') ?>" defer></script>
<script src="<?= asset('js/world.js') ?>" defer></script>
<script type="module" src="<?= asset($design === 'cesur' ? 'js/cesur.js' : 'js/planet.js') ?>"></script>
<script src="<?= asset('js/guestbook.js') ?>" defer></script>
</body>
</html>
