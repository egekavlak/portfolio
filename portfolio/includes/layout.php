<?php
/**
 * includes/layout.php — PHP alt sayfaları için ortak iskelet
 * (proje.php, blog.php, yazi.php). Ana sayfayla aynı tasarım: css/home.css + css/pages.css
 */
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/i18n.php';

function pageStart(array $m): void {
    $title = $m['title'] ?? 'Ege Kavlak';
    $desc  = $m['description'] ?? 'Ege Kavlak — Yazılım Mühendisliği öğrencisi. PHP, MySQL ve JavaScript ile web uygulamaları.';
    $url   = siteUrl($m['path'] ?? '');
    $image = siteUrl($m['image'] ?? 'img/og.png');
    $theme = ($_COOKIE['theme'] ?? 'light') === 'dark' ? 'dark' : 'light';
    $type  = $m['type'] ?? 'website';
    ?><!DOCTYPE html>
<html lang="tr" data-theme="<?= $theme ?>">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title><?= e($title) ?></title>
  <meta name="description" content="<?= e($desc) ?>" />
  <link rel="canonical" href="<?= e($url) ?>" />
  <meta property="og:type" content="<?= e($type) ?>" />
  <meta property="og:title" content="<?= e($title) ?>" />
  <meta property="og:description" content="<?= e($desc) ?>" />
  <meta property="og:url" content="<?= e($url) ?>" />
  <meta property="og:image" content="<?= e($image) ?>" />
  <meta property="og:locale" content="tr_TR" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="icon" href="img/favicon.svg" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="img/apple-touch-icon.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <!-- Yazı tipi ve ikon CSS'i sayfanın ilk çizimini bekletmesin (yüklenince devreye girer) -->
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap" media="print" onload="this.media='all'" />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" media="print" onload="this.media='all'" />
  <noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap" /><link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" /></noscript>
  <link rel="stylesheet" href="css/home.css" />
  <link rel="stylesheet" href="css/pages.css" />
  <script>window.LANG = <?= json_encode(lang()) ?>; window.I18N = <?= json_encode(jsDict(), JSON_UNESCAPED_UNICODE | JSON_HEX_TAG) ?>;</script>
</head>
<body>
<div class="wrap">
  <?php $navHome = false; $navActive = $m['active'] ?? ''; require __DIR__ . '/nav.php'; ?>
  <main>
<?php
}

function pageEnd(): void {
    ?>
  </main>
  <footer class="footer">
    <span>© <?= date('Y') ?> Ege Kavlak</span>
    <div class="footer-social">
      <a href="https://linkedin.com/in/ege-kavlak-105b27252" target="_blank" rel="noopener" aria-label="LinkedIn"><i class="fa-brands fa-linkedin-in"></i></a>
      <a href="https://github.com/egekavlak" target="_blank" rel="noopener" aria-label="GitHub"><i class="fa-brands fa-github"></i></a>
      <a href="https://instagram.com/ege_kavlak" target="_blank" rel="noopener" aria-label="Instagram"><i class="fa-brands fa-instagram"></i></a>
      <a href="mailto:egekav@hotmail.com" aria-label="E-posta"><i class="fa-solid fa-envelope"></i></a>
    </div>
    <span class="mono" style="font-size:12px"><a href="index.php">← Ana sayfa</a></span>
  </footer>
</div>
<script src="js/nav.js" defer></script>
<script src="js/page.js" defer></script>
</body>
</html>
<?php
}

/** Proje görseli yoksa kullanılan renkli zemin (başlığa göre sabit) */
function projectTint(string $title): string {
    $p = ['#e6ecff', '#ffe9dc', '#e3f7e9', '#f1e9ff', '#fff4cf', '#dff1ff'];
    return $p[crc32($title) % count($p)];
}
