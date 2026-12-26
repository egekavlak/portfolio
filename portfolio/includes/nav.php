<?php
/**
 * includes/nav.php — tüm sayfalarda ortak üst menü
 * Kullanım: $navHome = true (ana sayfa) | false; $navActive = 'blog' | 'projects' | '';
 *           require 'includes/nav.php';
 * Davranışlar (mobil menü, araçlar menüsü, hızlı arama, ilerleme çizgisi): js/nav.js
 */
require_once __DIR__ . '/i18n.php';

$navHome   = $navHome ?? false;
$navActive = $navActive ?? '';
$h         = $navHome ? '' : 'index.php';          // ana sayfa bölümlerine bağlantı öneki
$otherLang = lang() === 'en' ? 'tr' : 'en';
// Dil bağlantısı bulunduğu sayfada kalır (proje/yazı slug'ı korunur)
$langHref  = '?' . http_build_query(array_merge(array_diff_key($_GET, ['lang' => 1]), ['lang' => $otherLang]));
$isActive  = fn($k) => $navActive === $k ? ' class="active" aria-current="page"' : '';

$navTools = [
    ['qr', 'fa-qrcode', 'QR kod', 'Link, Wi-Fi, WhatsApp'],
    ['doviz', 'fa-coins', 'Döviz', 'Canlı kurla çevir'],
    ['belge', 'fa-file-export', 'Word / PPT → PDF', 'Ofis belgelerini çevir'],
    ['pdf-word', 'fa-file-word', 'PDF → Word', 'Düzenlenebilir belge'],
    ['ses', 'fa-file-audio', 'Ses → MP3', 'Videodan ses çıkar'],
    ['pdf', 'fa-layer-group', 'PDF birleştir', 'Dosyaları tek PDF yap'],
];
?>
<header class="nav" id="navbar">
  <span class="nav-progress" aria-hidden="true"><i id="nav-progress"></i></span>
  <a href="<?= $h ?>#hero" class="brand">
    <img class="brand-logo" src="img/logo.svg" alt="" width="34" height="34">
    <span class="brand-name">Ege<b>Kavlak</b></span><span class="sr-only"> — <?= te('Ana sayfa') ?></span>
  </a>

  <nav class="nav-links" id="nav-links" aria-label="<?= te('Ana menü') ?>">
    <a href="<?= $h ?>#about"><?= te('Hakkımda') ?></a>
    <a href="<?= $h ?>#gezi"><?= te('Gezi') ?></a>
    <a href="<?= $h ?>#etkinlik"><?= te('Etkinlikler') ?></a>
    <a href="<?= $h ?>#projects"<?= $isActive('projects') ?>><?= te('Projeler') ?></a>
    <div class="nav-dd">
      <button type="button" class="nav-dd-btn" id="tools-btn" aria-expanded="false" aria-controls="tools-menu"><?= te('Araçlar') ?> <i class="fa-solid fa-chevron-down" aria-hidden="true"></i></button>
      <div class="dd-panel" id="tools-menu" hidden>
        <div class="dd-grid">
          <?php foreach ($navTools as [$id, $icon, $name, $desc]): ?>
            <a href="araclar.html#<?= $id ?>" class="dd-item"><span class="dd-ic"><i class="fa-solid <?= $icon ?>"></i></span><span><b><?= te($name) ?></b><small><?= te($desc) ?></small></span></a>
          <?php endforeach; ?>
        </div>
        <div class="dd-foot">
          <a href="<?= $h ?>#tools"><?= te('Ana sayfada dene') ?></a>
          <a href="<?= $h ?>#cv-maker">CV Maker</a>
          <a href="araclar.html" class="dd-all"><?= te('57 aracın tamamı') ?> <i class="fa-solid fa-arrow-right"></i></a>
        </div>
      </div>
    </div>
    <a href="blog.php"<?= $isActive('blog') ?>>Blog</a>
    <a href="<?= $h ?>#contact"><?= te('İletişim') ?></a>
    <div class="nav-mobile-extra">
      <a href="<?= e($langHref) ?>" hreflang="<?= $otherLang ?>"><i class="fa-solid fa-globe"></i> <?= $otherLang === 'en' ? 'English' : 'Türkçe' ?></a>
      <a href="cv.php"><i class="fa-solid fa-file-lines"></i> CV</a>
    </div>
  </nav>

  <div class="nav-right">
    <button type="button" class="nav-search" id="cmdk-open" aria-label="<?= te('Hızlı ara') ?>" aria-haspopup="dialog">
      <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i><span><?= te('Ara') ?></span><kbd class="kbd-mod">⌘K</kbd>
    </button>
    <a class="round-btn lang-btn" href="<?= e($langHref) ?>" hreflang="<?= $otherLang ?>" aria-label="<?= $otherLang === 'en' ? 'Switch to English' : 'Türkçeye geç' ?>"><?= strtoupper($otherLang) ?></a>
    <button id="theme-toggle" class="round-btn" type="button" aria-label="<?= te('Tema değiştir') ?>"><i class="fa-solid fa-moon"></i></button>
    <a href="<?= $h ?>#contact" class="btn nav-cta"><?= te('İletişime geç') ?> <i class="fa-solid fa-arrow-right"></i></a>
    <button class="round-btn hamburger" id="hamburger" type="button" aria-label="<?= te('Menü') ?>" aria-expanded="false" aria-controls="nav-links"><span></span><span></span></button>
  </div>
</header>

<!-- Hızlı arama (⌘K / Ctrl+K / "/") -->
<dialog class="cmdk" id="cmdk" aria-label="<?= te('Hızlı ara') ?>">
  <div class="cmdk-in">
    <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
    <input id="cmdk-input" type="text" autocomplete="off" spellcheck="false" placeholder="<?= te('Bölüm, proje, araç ya da işlem ara…') ?>"
           role="combobox" aria-expanded="true" aria-controls="cmdk-list" aria-autocomplete="list">
    <kbd>esc</kbd>
  </div>
  <ul class="cmdk-list" id="cmdk-list" role="listbox" aria-label="<?= te('Sonuçlar') ?>"></ul>
  <div class="cmdk-foot"><span><kbd>↑</kbd><kbd>↓</kbd> <?= te('gezin') ?></span><span><kbd>↵</kbd> <?= te('aç') ?></span><span><kbd>esc</kbd> <?= te('kapat') ?></span></div>
</dialog>
<script>window.NAV = <?= json_encode(['home' => $navHome, 'langHref' => $langHref, 'lang' => lang()], JSON_UNESCAPED_UNICODE | JSON_HEX_TAG) ?>;</script>
