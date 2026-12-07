<?php
/**
 * index.php — ana sayfa (TR / EN)
 * Dinamik bölümler (yazılar, sertifikalar, referanslar, araç sayacı) sunucuda çizilir;
 * içerik yoksa bölüm hiç gösterilmez. Projeler ve GitHub repoları JS ile yüklenir.
 */
require_once 'includes/helpers.php';
require_once 'includes/markdown.php';
require_once 'includes/i18n.php';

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
<html lang="<?= $L ?>" data-theme="<?= $theme ?>">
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
  <meta name="theme-color" content="#f3f3f1" />
  <link rel="icon" href="img/favicon.svg" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="img/apple-touch-icon.png" />
  <script type="application/ld+json"><?= json_encode($jsonLd, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) ?></script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="preconnect" href="https://cdnjs.cloudflare.com" />
  <!-- Yazı tipi ve ikon CSS'i sayfanın ilk çizimini bekletmesin (yüklenince devreye girer) -->
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap" media="print" onload="this.media='all'" />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" media="print" onload="this.media='all'" />
  <noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap" /><link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" /></noscript>
  <link rel="stylesheet" href="css/home.css" />
  <script>window.LANG = <?= json_encode($L) ?>; window.I18N = <?= json_encode(jsDict(), JSON_UNESCAPED_UNICODE | JSON_HEX_TAG) ?>;</script>
</head>
<body>

<div class="wrap">

  <!-- ══════════════════ NAV ══════════════════ -->
  <?php $navHome = true; $navActive = ''; require 'includes/nav.php'; ?>

  <!-- ══════════════════ HERO BENTO ══════════════════ -->
  <section id="hero" class="bento" aria-label="Ege Kavlak">
    <div class="card intro">
      <span class="chip" style="align-self:flex-start"><span class="dot"></span><?= te('Yeni projelere açığım') ?></span>
      <h1><?= te('Merhaba, ben Ege.') ?><br><span class="serif"><?= te('Fikirleri') ?></span> <?= te('ürüne dönüştürüyorum.') ?></h1>
      <div class="intro-foot">
        <p><?= te('Haliç Üniversitesi Yazılım Mühendisliği son sınıf öğrencisiyim. React Native ile mobil uygulamalar, Python ile yapay zekâ ve güvenlik projeleri, PHP ve JavaScript ile web geliştiriyorum.') ?></p>
        <a href="#projects" class="btn"><?= te('Projelerimi gör') ?></a>
      </div>
    </div>

    <div class="card me<?= $photo !== '' ? ' has-photo' : '' ?>">
      <?php if ($photo !== ''): ?>
        <!-- Kimlik kartı: sitenin kart diliyle vesikalık fotoğraf -->
        <figure class="id-card">
          <span class="id-photo-wrap"><img src="<?= e($photo) ?>" alt="Ege Kavlak" style="object-position:<?= $photoPos ?>" fetchpriority="high"></span>
          <figcaption>
            <span><b>Ege Kavlak</b><small><?= te('Yazılım Müh.') ?> · İstanbul</small></span>
            <img class="id-logo" src="img/logo.svg" alt="" width="26" height="26">
          </figcaption>
        </figure>
      <?php else: ?>
        <img class="me-logo" src="img/logo.svg" alt="Ege Kavlak logosu" width="120" height="120">
      <?php endif; ?>
    </div>

    <aside class="card wx" id="weather-widget" data-sky="day-clear" aria-label="Weather">
      <div class="wx-top">
        <div>
          <button type="button" class="w-city" id="w-city" title="<?= te('Konumumu kullan') ?>"><i class="fa-solid fa-location-arrow"></i> <span id="w-city-name">İstanbul</span></button>
          <div class="w-clock"><span id="w-time">--:--</span><span class="w-sec" id="w-sec">--</span></div>
          <div class="w-date" id="w-date">&nbsp;</div>
        </div>
        <div class="w-now">
          <div class="w-icon" id="w-icon">⛅</div>
          <div class="w-temp" id="w-temp">--°</div>
          <div class="w-desc"><span id="w-desc"><?= te('Yükleniyor…') ?></span> <span id="w-hl"></span></div>
        </div>
      </div>
      <div class="w-forecast" id="w-forecast"></div>
    </aside>

    <div class="card stats" id="hero-stats">
      <span class="lab"><?= te('Kısaca') ?></span>
      <div><b data-count="<?= $projectCount ?>"><?= $projectCount ?></b><span><?= te('Proje') ?></span></div>
      <div><b data-count="1">1</b><span><?= te('Canlı ürün') ?></span></div>
      <div><b data-count="3">3</b><span><?= te('Dil') ?></span></div>
    </div>

    <div class="card edu">
      <span class="lab"><?= te('Eğitim') ?></span>
      <div class="edu-row"><span class="edu-logo"><i class="fa-solid fa-graduation-cap"></i></span><div><b>Haliç Üniversitesi</b><span class="mu" style="font-size:14px"><?= te('Yazılım Müh. · 2022–') ?></span></div></div>
    </div>

    <div class="card cv-card">
      <span class="lab"><?= te('Özgeçmiş') ?></span>
      <div class="paper" aria-hidden="true"><i></i><i></i><i style="width:80%"></i><i></i><i style="width:70%"></i><i></i><i style="width:50%"></i><i></i><i style="width:85%"></i></div>
      <div style="font-size:20px;font-weight:600;line-height:1.2;position:relative">CV<br><span style="color:#9a9aa2;font-weight:400;font-size:14px"><?= te('PDF · 1 sayfa') ?></span></div>
      <div class="cv-card-actions">
        <a href="cv.php?download=1" class="btn lime sm" data-cv-open="download"><?= te('İndir') ?> <i class="fa-solid fa-arrow-down"></i></a>
        <a href="cv.php" class="btn ghost sm" data-cv-open><?= te('Görüntüle') ?></a>
      </div>
    </div>

    <div class="card soc">
      <span class="lab"><?= te('Sosyal') ?></span>
      <div class="apps">
        <a class="app ic-linkedin" href="https://linkedin.com/in/ege-kavlak-105b27252" target="_blank" rel="noopener" aria-label="LinkedIn"><i class="fa-brands fa-linkedin-in"></i></a>
        <a class="app ic-github" href="https://github.com/egekavlak" target="_blank" rel="noopener" aria-label="GitHub"><i class="fa-brands fa-github"></i></a>
        <a class="app ic-instagram" href="https://instagram.com/ege_kavlak" target="_blank" rel="noopener" aria-label="Instagram"><i class="fa-brands fa-instagram"></i></a>
        <a class="app ic-mail" href="mailto:egekav@hotmail.com" aria-label="Email"><i class="fa-solid fa-envelope"></i></a>
      </div>
    </div>

    <div class="card tools-card">
      <span class="lab"><?= te('Online araçlar') ?></span>
      <a href="araclar.html" class="corner" aria-label="<?= te('Tüm araçlar') ?>"><i class="fa-solid fa-arrow-right"></i></a>
      <div class="tg">
        <a href="araclar.html#qr"><i class="fa-solid fa-qrcode"></i><?= te('QR kod') ?></a>
        <a href="araclar.html#doviz"><i class="fa-solid fa-coins"></i><?= te('Döviz') ?></a>
        <a href="araclar.html#sifre"><i class="fa-solid fa-key"></i><?= te('Şifre oluşturucu') ?></a>
        <a href="araclar.html#pdf"><i class="fa-solid fa-file-pdf"></i>PDF</a>
        <a href="#cv-maker"><i class="fa-solid fa-id-card"></i>CV Maker</a>
      </div>
    </div>
  </section>
</div>

<!-- ══════════════════ KAYAN ŞERİTLER ══════════════════ -->
<div class="bands" aria-hidden="true">
  <div class="band band-back"><div class="track" data-dir="1">
    <?php for ($i = 0; $i < 2; $i++): ?><span><?= te('Mobil Uygulama') ?></span><b>✦</b><span class="s">Backend</span><b>✦</b><span><?= te('Yapay Zekâ') ?></span><b>✦</b><span class="s"><?= te('Siber Güvenlik') ?></span><b>✦</b><span><?= te('Oyun') ?></span><b>✦</b><span class="s"><?= te('Online Araçlar') ?></span><b>✦</b><?php endfor; ?>
  </div></div>
  <div class="band band-front"><div class="track" data-dir="-1">
    <?php for ($i = 0; $i < 2; $i++): ?><span>React Native</span><b>✦</b><span class="s">TypeScript</span><b>✦</b><span>Firebase</span><b>✦</b><span class="s">Python</span><b>✦</b><span>PyTorch</span><b>✦</b><span class="s">Unity</span><b>✦</b><span>PHP</span><b>✦</b><?php endfor; ?>
  </div></div>
</div>

<main class="wrap">

  <!-- ══════════════════ HAKKIMDA ══════════════════ -->
  <section id="about">
    <div class="sh"><h2><?= te('Biraz') ?> <span class="serif"><?= te('hakkımda') ?></span></h2></div>
    <p class="scroll-text" id="scroll-text"><?= t('Merhaba! Ben <strong>Ege Kavlak</strong>, Haliç Üniversitesi\'nde Yazılım Mühendisliği son sınıf öğrencisiyim. En büyük projem <strong>eventAS</strong>: etkinlik personeli için vardiya, yoklama ve mesajlaşma sunan; mobil uygulaması, web paneli ve sitesiyle yayında olan bir platform. Bunun yanında <strong>React Native</strong> ile mobil uygulamalar, <strong>Python</strong> ile NLP modelleri ve bir trade botu geliştiriyorum; bitirme projemde şifreli haberleşmeye <em>ortadaki adam</em> saldırısını inceliyorum. Boş zamanlarımda Unity ile bir dedektif oyunu yapıyorum. Hedefim; fikri alıp kullanıcının eline giden <strong>ürüne</strong> kadar götürebilen bir yazılım mühendisi olmak.') ?></p>
    <div class="about-grid">
      <div class="card">
        <span class="lab"><?= te('Yol haritası') ?></span>
        <div class="tl">
          <div><span><b>Haliç Üniversitesi</b><small><?= te('Yazılım Mühendisliği · 2022–') ?></small></span></div>
          <div><span><b>eventAS</b><small><?= te('Mobil uygulama geliştirme · 2026–') ?></small></span></div>
          <div><span><b><?= te('Work and Travel · ABD') ?></b><small><?= te('Ekip çalışması, operasyon · 2025') ?></small></span></div>
          <div><span><b>Club of Developer</b><small><?= te('Sponsorluk ekibi') ?></small></span></div>
        </div>
      </div>
      <div class="card lang">
        <span class="lab"><?= te('Diller') ?></span>
        <div><div class="t"><span><?= te('Türkçe') ?></span><span class="mu"><?= te('Ana dil') ?></span></div><div class="bar"><i style="width:100%"></i></div></div>
        <div><div class="t"><span><?= te('İngilizce') ?></span><span class="mu"><?= te('Orta–iyi') ?></span></div><div class="bar"><i style="width:72%"></i></div></div>
        <div><div class="t"><span><?= te('Almanca') ?></span><span class="mu"><?= te('Temel') ?></span></div><div class="bar"><i style="width:30%"></i></div></div>
      </div>
      <div class="card interest">
        <span class="lab"><?= te('İlgi alanları') ?></span>
        <p><?= te('Mobil ürünler, doğal dil işleme ve') ?> <span class="serif"><?= te('siber güvenlik') ?></span>.</p>
        <small><?= te('Oyun tasarımı · Algoritmik trade · Sistem tasarımı') ?></small>
      </div>
    </div>
  </section>

  <!-- ══════════════════ PROJELER (yığın) ══════════════════ -->
  <section id="projects">
    <div class="sh"><h2><?= te('Seçilmiş') ?> <span class="serif"><?= te('işler') ?></span></h2><p><?= te('Kaydırdıkça kartlar üst üste biner. Detaylar için bir projeye tıkla.') ?></p></div>
    <div class="filter-btns" role="group" aria-label="<?= te('Kategori') ?>">
      <span class="lab"><?= te('Kategori') ?></span>
      <button class="filter-btn active" type="button" data-filter="all"><?= te('Tümü') ?></button>
      <button class="filter-btn" type="button" data-filter="mobile"><?= te('Mobil') ?></button>
      <button class="filter-btn" type="button" data-filter="web">Web</button>
      <button class="filter-btn" type="button" data-filter="ai"><?= te('Yapay Zekâ & Veri') ?></button>
      <button class="filter-btn" type="button" data-filter="game"><?= te('Oyun') ?></button>
      <button class="filter-btn" type="button" data-filter="security"><?= te('Güvenlik') ?></button>
    </div>
    <div class="project-stack" id="projects-container">
      <div class="loading-spinner"><div class="spinner"></div><p><?= te('Projeler yükleniyor…') ?></p></div>
    </div>
  </section>

  <!-- ══════════════════ GITHUB ══════════════════ -->
  <section id="github" hidden>
    <div class="sh"><h2><?= te('GitHub\'da') ?> <span class="serif"><?= te('neler var') ?></span></h2><p><?= te('Herkese açık repolarım; GitHub\'dan otomatik güncellenir.') ?></p></div>
    <div class="gh-grid" id="gh-grid"><p class="mu"><?= te('Repolar yükleniyor…') ?></p></div>
    <div class="gh-foot"><div class="gh-langs" id="gh-langs"></div><a class="btn soft sm" href="https://github.com/egekavlak" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i> <?= te('Profili aç') ?></a></div>
  </section>

  <!-- ══════════════════ ARAÇ ÇANTASI ══════════════════ -->
  <section id="skills">
    <div class="sh"><h2><?= te('Araç') ?> <span class="serif"><?= te('çantası') ?></span></h2><p><?= te('Her teknolojiyi nerede ve nasıl kullandığım. Bir projeye tıkla, o projede kullandıklarım öne çıksın.') ?></p></div>
    <div class="pf" role="group" aria-label="<?= te('Projeye göre') ?>" id="kit-filter">
      <span class="lab"><?= te('Projeye göre') ?></span>
      <button type="button" data-p="all" aria-pressed="true"><?= te('Hepsi') ?></button>
      <button type="button" data-p="eventas" aria-pressed="false">eventAS</button>
      <button type="button" data-p="berberim" aria-pressed="false">Berberim</button>
      <button type="button" data-p="mitm" aria-pressed="false"><?= te('Bitirme projesi') ?></button>
      <button type="button" data-p="spoiler" aria-pressed="false"><?= te('Spoiler tespiti') ?></button>
      <button type="button" data-p="trade" aria-pressed="false"><?= te('Trade botu') ?></button>
      <button type="button" data-p="kapici" aria-pressed="false">Kapıcı</button>
      <button type="button" data-p="portfolyo" aria-pressed="false"><?= te('Portfolyo') ?></button>
    </div>
    <div class="kit" id="kit"></div>
    <p class="legend"><?= te('Çubuklar kullanım sıklığını gösterir: kaç projede ve ne kadar düzenli kullandığım.') ?></p>
  </section>

  <!-- ══════════════════ ONLINE ARAÇLAR ══════════════════ -->
  <section id="tools">
    <div class="sh"><h2><?= te('Online') ?> <span class="serif"><?= te('araçlar') ?></span></h2><p><?= te('57 ücretsiz araç. Kayıt yok, kurulum yok; dosyaların tarayıcından çıkmaz. İkisini burada deneyebilirsin.') ?></p></div>
    <div class="tools-grid">
      <div class="card fx-card">
        <div class="head-row"><span class="lab"><span class="dot"></span><?= te('Canlı döviz') ?></span><a class="btn soft sm" href="araclar.html#doviz"><?= te('Tam sürüm') ?> <i class="fa-solid fa-arrow-right"></i></a></div>
        <div class="fx-row">
          <div class="inp"><label for="fx-amt"><?= te('Tutar') ?></label><input id="fx-amt" type="number" inputmode="decimal" min="0" step="any" value="100"></div>
          <div class="inp"><label for="fx-from"><?= te('Kaynak') ?></label><select id="fx-from"></select></div>
          <button type="button" class="round-btn fx-swap" id="fx-swap" aria-label="<?= te('Para birimlerini değiştir') ?>"><i class="fa-solid fa-right-left"></i></button>
          <div class="inp"><label for="fx-to"><?= te('Hedef') ?></label><select id="fx-to"></select></div>
        </div>
        <div class="fx-out"><b id="fx-result">—</b><span class="mu" id="fx-rate"><?= te('Kur yükleniyor…') ?></span></div>
        <div class="fx-quick" id="fx-quick"></div>
      </div>
      <div class="card qr-card">
        <div class="head-row"><span class="lab"><?= te('Hızlı QR kod') ?></span><a class="btn soft sm" href="araclar.html#qr"><?= te('Wi-Fi, WhatsApp…') ?> <i class="fa-solid fa-arrow-right"></i></a></div>
        <div class="qr-live">
          <div class="qr-box" id="qr-box"><div class="spinner"></div></div>
          <div class="qr-side">
            <div class="inp"><label for="qr-text"><?= te('Bağlantı veya metin') ?></label><textarea id="qr-text" rows="3">https://github.com/egekavlak</textarea></div>
            <button type="button" class="btn" id="qr-dl"><i class="fa-solid fa-download"></i><?= te('PNG indir') ?></button>
          </div>
        </div>
      </div>
      <?php
      $groups = [
          ['Çeviriciler', 17, 'fa-arrow-right-arrow-left', 'rgba(59,91,255,.12)', 'var(--blue)', ['doviz' => 'Döviz', 'uzunluk' => 'Uzunluk', 'agirlik' => 'Ağırlık', 'sicaklik' => 'Sıcaklık', 'alan' => 'Alan', 'hacim' => 'Hacim', 'hiz' => 'Hız', 'veri' => 'Veri boyutu', 'taban' => 'Sayı tabanı', 'renk' => 'Renk kodu']],
          ['Dosya & PDF', 13, 'fa-file-pdf', 'rgba(229,72,77,.12)', '#e5484d', ['belge' => 'Word / PPT → PDF', 'pdf-word' => 'PDF → Word', 'pdf-pptx' => 'PDF → PowerPoint', 'pdf-gorsel' => 'PDF → JPG', 'ses' => 'Ses → MP3', 'tablo' => 'Excel ↔ CSV', 'heic' => 'HEIC → JPG', 'pdf' => 'PDF birleştir', 'sikistir' => 'Görsel sıkıştır']],
          ['Zaman', 2, 'fa-stopwatch', 'rgba(34,197,94,.14)', '#16a34a', ['pomodoro' => 'Pomodoro', 'kronometre' => 'Kronometre']],
          ['Metin & kod', 7, 'fa-font', 'rgba(169,139,255,.18)', '#7c5cff', ['sifre' => 'Şifre oluşturucu', 'slug' => 'Slug dönüştürücü', 'json' => 'JSON biçimlendirici', 'sayac' => 'Kelime sayacı', 'metin' => 'Metin dönüştürücü', 'kodla' => 'Base64 / URL', 'qr' => 'QR kod']],
          ['Kariyer & öğrenci', 11, 'fa-graduation-cap', 'rgba(215,247,91,.35)', '#4a5a12', ['ilan' => 'İlan–CV eşleştirici', 'onyazi' => 'Ön yazı', 'linkedin' => 'LinkedIn özeti', 'mulakat' => 'Mülakat kartları', 'maas' => 'Net–brüt maaş', 'basvuru' => 'Başvuru takibi', 'gano' => 'Not ortalaması', 'ders' => 'Ders programı', 'kart' => 'Bilgi kartları', 'sinav' => 'Sınav planı']],
          ['Geliştirici', 7, 'fa-code', 'rgba(255,159,10,.16)', '#c2410c', ['sql' => 'SQL oyun alanı', 'regex' => 'Regex test', 'readme' => 'README oluşturucu', 'kontrast' => 'Renk kontrastı', 'kodgorsel' => 'Kod görseli', 'zaman' => 'Zaman damgası & cron', 'proje-oner' => 'Bana proje öner']],
      ];
      foreach ($groups as $gi => [$name, $count, $icon, $bg, $fg, $links]): ?>
        <div class="card tool-group<?= $gi >= 4 ? ' wide' : '' ?>">
          <span class="tg-ic" style="background:<?= $bg ?>;color:<?= $fg ?>"><i class="fa-solid <?= $icon ?>"></i></span>
          <div><b><?= te($name) ?></b><small><?= $count ?> <?= te('araç') ?></small></div>
          <div class="tg-links"><?php foreach ($links as $id => $label): ?><a href="araclar.html#<?= $id ?>"><?= te($label) ?></a><?php endforeach; ?><?php if ($count > count($links)): ?><a href="araclar.html#<?= array_key_first($links) ?>" class="more">+<?= $count - count($links) ?></a><?php endif; ?></div>
        </div>
      <?php endforeach; ?>
      <a class="card tools-cta" href="araclar.html">
        <span><span class="lab"><?= te('Hepsi tek sayfada') ?><?= $toolUses > 0 ? ' · ' . number_format($toolUses, 0, ',', '.') . ' ' . te('bu ay kullanım') : '' ?></span><b><?= te('57 aracın tamamını aç') ?></b></span>
        <span class="corner-lg"><i class="fa-solid fa-arrow-right"></i></span>
      </a>
    </div>
  </section>

  <!-- ══════════════════ CV MAKER ══════════════════ -->
  <section id="cv-maker">
    <div class="sh"><h2>CV <span class="serif">maker</span></h2><p><?= te('Herkes için ücretsiz. Bilgilerini yaz, şablonunu ve rengini seç, PDF olarak indir ya da bağlantıyla paylaş.') ?></p></div>
    <div class="cvm">
      <form class="card ed" id="cvf" autocomplete="off">
        <div class="opt"><span class="lab"><?= te('Şablon') ?></span>
          <div class="seg" role="group" aria-label="<?= te('Şablon') ?>">
            <button type="button" data-t="modern" aria-pressed="true"><?= te('Modern') ?></button>
            <button type="button" data-t="klasik" aria-pressed="false"><?= te('Klasik') ?></button>
            <button type="button" data-t="minimal" aria-pressed="false"><?= te('Minimal') ?></button>
          </div>
        </div>
        <div class="opt"><span class="lab"><?= te('Vurgu rengi') ?></span>
          <div class="swatches" role="group" aria-label="<?= te('Vurgu rengi') ?>">
            <?php foreach (['#3b5bff' => 'Mavi', '#0e0e10' => 'Siyah', '#0f8a5f' => 'Yeşil', '#c2410c' => 'Turuncu', '#7c3aed' => 'Mor'] as $hex => $n): ?>
              <button type="button" data-c="<?= $hex ?>" aria-pressed="<?= $hex === '#3b5bff' ? 'true' : 'false' ?>" style="background:<?= $hex ?>" aria-label="<?= $n ?>"></button>
            <?php endforeach; ?>
          </div>
        </div>
        <div class="two">
          <div class="inp"><label for="cv-ad"><?= te('Ad Soyad') ?></label><input id="cv-ad" name="ad" placeholder="<?= te('Adın Soyadın') ?>"></div>
          <div class="inp"><label for="cv-rol"><?= te('Unvan') ?></label><input id="cv-rol" name="rol" placeholder="<?= te('Örn. Yazılım Geliştirici') ?>"></div>
        </div>
        <div class="two">
          <div class="inp"><label for="cv-mail"><?= te('E-posta') ?></label><input id="cv-mail" name="mail" type="email" placeholder="ornek@mail.com"></div>
          <div class="inp"><label for="cv-tel"><?= te('Telefon') ?></label><input id="cv-tel" name="tel" placeholder="+90 5xx xxx xx xx"></div>
        </div>
        <div class="inp"><label for="cv-yer"><?= te('Konum') ?></label><input id="cv-yer" name="yer" placeholder="<?= te('Şehir, Ülke') ?>"></div>
        <div class="inp"><label for="cv-oz"><?= te('Özet') ?></label><textarea id="cv-oz" name="oz" rows="3" placeholder="<?= te('Kendini 2-3 cümleyle anlat') ?>"></textarea></div>
        <div class="three">
          <div class="inp"><label for="cv-web"><?= te('Web sitesi') ?></label><input id="cv-web" name="web" placeholder="ornek.com"></div>
          <div class="inp"><label for="cv-li">LinkedIn</label><input id="cv-li" name="li" placeholder="linkedin.com/in/…"></div>
          <div class="inp"><label for="cv-gh">GitHub</label><input id="cv-gh" name="gh" placeholder="github.com/…"></div>
        </div>
        <div class="cv-photo">
          <span class="cv-photo-prev" id="cv-photo-prev" aria-hidden="true"><i class="fa-regular fa-user"></i></span>
          <div><b><?= te('Fotoğraf') ?></b><small class="mu"><?= te('İsteğe bağlı. Kare kırpılır, yalnızca bu tarayıcıda saklanır.') ?></small></div>
          <label class="btn soft sm"><input type="file" id="cv-photo" accept="image/*" hidden><i class="fa-solid fa-camera"></i><span><?= te('Seç') ?></span></label>
          <button type="button" class="btn soft sm" id="cv-photo-del" hidden><?= te('Kaldır') ?></button>
        </div>
        <div class="inp"><label for="cv-den"><?= te('Deneyim · her satır: Pozisyon | Şirket | Tarih') ?></label><textarea id="cv-den" name="den" rows="4"></textarea></div>
        <div class="inp"><label for="cv-egt"><?= te('Eğitim · her satır: Okul | Bölüm | Tarih') ?></label><textarea id="cv-egt" name="egt" rows="2"></textarea></div>
        <p class="cv-tip"><i class="fa-solid fa-lightbulb"></i> <?= te('İpucu: bir satırın altına "-" ile başlayan satırlar yazarsan madde işareti olarak eklenir.') ?></p>
        <div class="two">
          <div class="inp"><label for="cv-bec"><?= te('Beceriler · virgülle') ?></label><input id="cv-bec" name="bec" placeholder="Excel, Figma"></div>
          <div class="inp"><label for="cv-dil"><?= te('Diller · virgülle') ?></label><input id="cv-dil" name="dil" placeholder="<?= te('Türkçe') ?>, <?= te('İngilizce') ?>"></div>
        </div>
        <div id="cv-sections" class="cv-sections"></div>
        <div class="cv-add">
          <span class="lab"><?= te('Bölüm ekle') ?></span>
          <div class="cv-add-list" id="cv-add-list"></div>
        </div>
        <div class="opt"><span class="mu" style="font-size:13px"><?= te('Bilgiler yalnızca bu tarayıcıda saklanır.') ?></span>
          <span style="display:flex;gap:6px"><button type="button" class="btn soft sm" id="cv-sample"><?= te('Örnekle doldur') ?></button><button type="button" class="btn soft sm" id="cv-clear"><?= te('Temizle') ?></button></span>
        </div>
      </form>
      <div class="card stage">
        <div class="stage-bar"><span class="chip"><span class="dot"></span><?= te('Canlı önizleme · A4') ?></span>
          <span style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn soft" id="cv-share"><i class="fa-solid fa-link"></i><?= te('Bağlantıyla paylaş') ?></button><button type="button" class="btn" id="cv-dl"><?= te('PDF olarak indir') ?> <i class="fa-solid fa-arrow-down"></i></button></span></div>
        <div class="paper-a4 t-modern" id="cvp"></div>
        <span class="cv-pages" id="cv-pages" hidden></span>
        <span class="note" id="cv-note"><?= te('PDF tarayıcında oluşturulur. Paylaşım bağlantısı istersen sunucuya kaydedilir.') ?></span>
      </div>
    </div>
  </section>

  <?php if ($posts): ?>
  <!-- ══════════════════ BLOG ══════════════════ -->
  <section id="blog">
    <div class="sh"><h2><?= te('Son') ?> <span class="serif"><?= te('yazılar') ?></span></h2><p><?= te('Öğrendiklerim ve projelerden notlar.') ?> <a href="blog.php" style="text-decoration:underline"><?= te('Tüm yazılar') ?> →</a></p></div>
    <div class="post-row">
      <?php foreach ($posts as $p): ?>
        <a class="card post-mini" href="yazi.php?slug=<?= e(rawurlencode($p['slug'])) ?>">
          <time datetime="<?= e(substr($p['created_at'], 0, 10)) ?>"><?= e($fmtDate($p['created_at'])) ?> · <?= $minutes($p['content']) ?> <?= te('dk okuma') ?></time>
          <h3><?= e($p['title']) ?></h3>
          <p><?= e($p['excerpt'] ?: mdExcerpt($p['content'], 130)) ?></p>
          <span class="more"><?= te('Oku →') ?></span>
        </a>
      <?php endforeach; ?>
    </div>
  </section>
  <?php endif; ?>

  <?php if ($certs || $refs): ?>
  <!-- ══════════════════ SERTİFİKALAR & REFERANSLAR ══════════════════ -->
  <section id="proof">
    <div class="sh"><h2><?= $certs ? te('Sertifikalar') . ' <span class="serif">' . te('& başarılar') . '</span>' : '<span class="serif">' . te('Referanslar') . '</span>' ?></h2><?php if ($refs): ?><p><?= te('Birlikte çalıştığım kişilerden.') ?></p><?php endif; ?></div>
    <div class="proof-grid<?= $certs && $refs ? '' : ' single' ?>">
      <?php if ($certs): ?>
        <div class="card cert-list">
          <?php foreach ($certs as $c): ?>
            <div class="cert">
              <span class="cert-ic"><i class="fa-solid fa-award"></i></span>
              <div><b><?= e($c['title']) ?></b><small><?= e(implode(' · ', array_filter([$c['issuer'], $c['issued_on']]))) ?></small></div>
              <?php if ($c['url']): ?><a class="btn soft sm" href="<?= e($c['url']) ?>" target="_blank" rel="noopener"><?= te('Doğrula') ?> <i class="fa-solid fa-arrow-up-right-from-square"></i></a><?php endif; ?>
            </div>
          <?php endforeach; ?>
        </div>
      <?php endif; ?>
      <?php if ($refs): ?>
        <div class="refs">
          <?php foreach ($refs as $r): ?>
            <figure class="card ref">
              <blockquote>“<?= e($r['quote']) ?>”</blockquote>
              <figcaption><span class="ref-av"><?= e(mb_strtoupper(mb_substr($r['name'], 0, 1))) ?></span><span><b><?= e($r['name']) ?></b><small><?= e($r['role']) ?></small></span></figcaption>
            </figure>
          <?php endforeach; ?>
        </div>
      <?php endif; ?>
    </div>
  </section>
  <?php endif; ?>

  <!-- ══════════════════ ZİYARETÇİ DEFTERİ ══════════════════ -->
  <section id="guestbook">
    <div class="sh"><h2><?= te('Ziyaretçi') ?> <span class="serif"><?= te('defteri') ?></span></h2><p><?= te('Geçerken bir not bırak: bir fikir, bir öneri ya da sadece bir merhaba.') ?><?php if ($noteCount > count($notes)): ?> <a href="defter.php" style="text-decoration:underline"><?= te('Tüm notlar') ?> (<?= $noteCount ?>) →</a><?php endif; ?></p></div>
    <div class="gb-grid">
      <form class="card gb-form" id="gb-form" novalidate>
        <div class="hp" aria-hidden="true"><label for="gb-website"><?= te('Bu alanı boş bırak') ?></label><input type="text" id="gb-website" name="website" tabindex="-1" autocomplete="off"></div>
        <div class="inp"><label for="gb-name"><?= te('Adın') ?></label><input id="gb-name" name="name" maxlength="80" placeholder="<?= te('Adın ya da takma adın') ?>" autocomplete="given-name"></div>
        <div class="inp"><label for="gb-msg"><?= te('Notun') ?> <span class="gb-left mono" id="gb-left">500</span></label><textarea id="gb-msg" name="message" rows="3" maxlength="500" placeholder="<?= te('Siteyi beğendin mi? Aklına gelen bir şey var mı?') ?>"></textarea></div>
        <div class="gb-status" id="gb-status" role="status"></div>
        <div class="form-foot"><span class="mu" style="font-size:12.5px"><?= te('Notlar onaylandıktan sonra görünür.') ?></span><button type="submit" class="btn" id="gb-send"><?= te('Not bırak') ?> <i class="fa-solid fa-feather-pointed"></i></button></div>
      </form>
      <?php if ($notes): ?>
        <?php foreach ($notes as $i => $n): ?>
          <figure class="card gb-note" style="--tilt:<?= [-1.2, .8, -.5, 1.1, -.9, .6][$i % 6] ?>deg">
            <blockquote><?= nl2br(e($n['message'])) ?></blockquote>
            <figcaption><b><?= e($n['name']) ?></b><time datetime="<?= e(substr($n['created_at'], 0, 10)) ?>"><?= e($fmtDate($n['created_at'])) ?></time></figcaption>
          </figure>
        <?php endforeach; ?>
      <?php else: ?>
        <div class="card gb-note gb-empty"><blockquote><?= te('Defter henüz boş. İlk notu sen bırak!') ?></blockquote><figcaption><b>Ege</b></figcaption></div>
      <?php endif; ?>
    </div>
  </section>

  <!-- ══════════════════ İLETİŞİM ══════════════════ -->
  <section id="contact">
    <div class="sh" style="margin-bottom:0"></div>
    <div class="contact-grid">
      <div class="card contact-big">
        <h2><?= te('Birlikte bir şey') ?><br><span class="serif"><?= te('yapalım.') ?></span></h2>
        <div class="contact-rows">
          <button type="button" class="crow" id="copy-mail"><span><small id="copy-lbl"><?= te('E-posta · kopyalamak için tıkla') ?></small>egekav@hotmail.com</span><i class="fa-regular fa-copy"></i></button>
          <a class="crow" href="https://linkedin.com/in/ege-kavlak-105b27252" target="_blank" rel="noopener"><span><small>LinkedIn</small>Ege Kavlak</span><i class="fa-solid fa-arrow-up-right-from-square"></i></a>
          <a class="crow" href="https://github.com/egekavlak" target="_blank" rel="noopener"><span><small>GitHub</small>egekavlak</span><i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        </div>
      </div>
      <div class="card contact-form">
      <?php if ($meetOn): ?>
      <div class="seg cf-seg" role="group" aria-label="<?= te('İletişim yöntemi') ?>">
        <button type="button" id="tab-msg" aria-controls="contact-form" aria-pressed="true"><i class="fa-regular fa-envelope"></i> <?= te('Mesaj gönder') ?></button>
        <button type="button" id="tab-meet" aria-controls="meet-form" aria-pressed="false"><i class="fa-regular fa-calendar"></i> <?= te('Görüşme ayarla') ?></button>
      </div>
      <?php endif; ?>
      <form id="contact-form" class="cf-pane" novalidate>
        <!-- Bot tuzağı: insanlar görmez, botlar doldurur -->
        <div class="hp" aria-hidden="true"><label for="fwebsite"><?= te('Bu alanı boş bırak') ?></label><input type="text" id="fwebsite" name="website" tabindex="-1" autocomplete="off"></div>
        <div class="two">
          <div><div class="inp"><label for="fname"><?= te('Ad Soyad *') ?></label><input type="text" id="fname" name="name" placeholder="<?= te('Adın Soyadın') ?>" autocomplete="name"></div><span class="form-error" id="err-name"></span></div>
          <div><div class="inp"><label for="femail"><?= te('E-posta *') ?></label><input type="email" id="femail" name="email" placeholder="ornek@mail.com" autocomplete="email"></div><span class="form-error" id="err-email"></span></div>
        </div>
        <div><div class="inp"><label for="fsubject"><?= te('Konu *') ?></label><input type="text" id="fsubject" name="subject" placeholder="<?= te('Mesajın konusu') ?>"></div><span class="form-error" id="err-subject"></span></div>
        <div><div class="inp"><label for="fmessage"><?= te('Mesaj *') ?></label><textarea id="fmessage" name="message" rows="5" placeholder="<?= te('Mesajını buraya yaz…') ?>"></textarea></div><span class="form-error" id="err-message"></span></div>
        <div id="form-status" role="status"></div>
        <div class="form-foot">
          <span class="mu" style="font-size:13px"><?= te('Genelde 24 saat içinde dönüyorum.') ?></span>
          <button type="submit" class="btn" id="send-btn"><span class="btn-text"><?= te('Gönder') ?> <i class="fa-solid fa-paper-plane"></i></span><span class="btn-loader" style="display:none"><?= te('Gönderiliyor…') ?></span></button>
        </div>
      </form>
      <?php if ($meetOn): ?>
      <form id="meet-form" class="cf-pane" aria-label="<?= te('Görüşme ayarla') ?>" hidden novalidate>
        <div class="hp" aria-hidden="true"><label for="mt-website"><?= te('Bu alanı boş bırak') ?></label><input type="text" id="mt-website" name="website" tabindex="-1" autocomplete="off"></div>
        <p class="mu meet-intro" id="meet-intro"><?= te('Staj, proje ya da tanışma için kısa bir görüntülü görüşme. Uygun bir gün ve saat seç.') ?></p>
        <div class="meet-days" id="meet-days" role="listbox" aria-label="<?= te('Gün') ?>"><div class="spinner"></div></div>
        <div class="meet-slots" id="meet-slots" role="listbox" aria-label="<?= te('Saat') ?>"></div>
        <div class="two">
          <div class="inp"><label for="mt-name"><?= te('Ad Soyad *') ?></label><input id="mt-name" name="name" autocomplete="name" placeholder="<?= te('Adın Soyadın') ?>"></div>
          <div class="inp"><label for="mt-email"><?= te('E-posta *') ?></label><input id="mt-email" name="email" type="email" autocomplete="email" placeholder="ornek@mail.com"></div>
        </div>
        <div class="inp"><label for="mt-topic"><?= te('Ne konuşmak istersin? *') ?></label><textarea id="mt-topic" name="topic" rows="2" maxlength="1000" placeholder="<?= te('Örn. yaz stajı, ortak proje, web sitesi ihtiyacı…') ?>"></textarea></div>
        <div id="meet-status" class="gb-status" role="status"></div>
        <div class="form-foot">
          <span class="mu" style="font-size:13px" id="meet-pick"><?= te('Henüz saat seçilmedi.') ?></span>
          <button type="submit" class="btn" id="meet-send" disabled><?= te('Talep gönder') ?> <i class="fa-solid fa-calendar-check"></i></button>
        </div>
      </form>
      <?php endif; ?>
      </div>
    </div>
  </section>

  <footer class="footer">
    <span>© <span id="year"><?= date('Y') ?></span> Ege Kavlak</span>
    <div class="footer-social">
      <a href="https://linkedin.com/in/ege-kavlak-105b27252" target="_blank" rel="noopener" aria-label="LinkedIn"><i class="fa-brands fa-linkedin-in"></i></a>
      <a href="https://github.com/egekavlak" target="_blank" rel="noopener" aria-label="GitHub"><i class="fa-brands fa-github"></i></a>
      <a href="https://instagram.com/ege_kavlak" target="_blank" rel="noopener" aria-label="Instagram"><i class="fa-brands fa-instagram"></i></a>
      <a href="mailto:egekav@hotmail.com" aria-label="Email"><i class="fa-solid fa-envelope"></i></a>
    </div>
    <span class="mono" style="font-size:12px"><a href="blog.php">Blog</a> · <a href="araclar.html"><?= te('Araçlar') ?></a> · <a href="defter.php"><?= te('Defter') ?></a> · <a href="?lang=<?= $other ?>"><?= $other === 'en' ? 'English' : 'Türkçe' ?></a></span>
  </footer>
</main>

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

<script src="js/nav.js" defer></script>
<script src="js/main.js" defer></script>
<script src="js/guestbook.js" defer></script>
</body>
</html>
