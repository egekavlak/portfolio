<?php
/**
 * admin/dashboard.php — Yönetim paneli
 * Sekmeler: Genel bakış · Projeler · Mesajlar · CV · Ayarlar
 * Veriler sayfaya JSON olarak gömülür; listeler admin.js ile çizilir ve
 * işlemler (ekle/düzenle/sil/okundu) sayfa yenilenmeden yapılır.
 */
require_once '../includes/auth.php';
requireAdminPage();
require_once '../includes/cv_data.php';   // db.php'yi de yükler
require_once '../includes/helpers.php';
require_once '../includes/entities.php';
require_once '../includes/meet.php';

$db = cvDb();   // bağlantı hatasında die() etmez, null döner
$dbError = $db === null;

$projects = $messages = [];
$daily = [];
$content = array_fill_keys(array_keys(ENTITIES), []);
$stats = ['days' => [], 'totals' => [], 'projects' => [], 'posts' => [], 'tools' => []];
if (!$dbError) {
    try {
        $projects = $db->query('SELECT id, slug, title, description, bullets, content, category, tags, emoji, demo_url, github_url, is_active, sort_order, created_at
                                FROM projects ORDER BY sort_order ASC, created_at DESC')->fetchAll();
        $imgs = [];
        foreach ($db->query('SELECT id, project_id, path FROM project_images ORDER BY sort_order, id') as $r) $imgs[$r['project_id']][] = ['id' => (int)$r['id'], 'path' => $r['path']];
        foreach ($projects as &$p) $p['images'] = $imgs[$p['id']] ?? [];
        unset($p);

        $messages = $db->query('SELECT id, name, email, subject, message, status, created_at
                                FROM messages ORDER BY created_at DESC LIMIT 500')->fetchAll();
        $since = $db->prepare('SELECT DATE(created_at) d, COUNT(*) c FROM messages WHERE created_at >= ? GROUP BY DATE(created_at)');
        $since->execute([date('Y-m-d', strtotime('-13 day'))]);
        foreach ($since as $r) {
            $daily[$r['d']] = (int)$r['c'];
        }

        foreach (ENTITIES as $name => $def) {
            $content[$name] = $db->query("SELECT * FROM $name ORDER BY {$def['order']}")->fetchAll();
        }

        // ── İstatistik: son 30 gün ──
        $from = date('Y-m-d', strtotime('-29 day'));
        $q = $db->prepare("SELECT day, COUNT(DISTINCT visitor) v, COUNT(*) c FROM events WHERE type = 'pageview' AND day >= ? GROUP BY day");
        $q->execute([$from]);
        $byDay = [];
        foreach ($q as $r) $byDay[$r['day']] = ['v' => (int)$r['v'], 'c' => (int)$r['c']];
        for ($i = 29; $i >= 0; $i--) {
            $d = date('Y-m-d', strtotime("-$i day"));
            $stats['days'][] = ['d' => $d, 'v' => $byDay[$d]['v'] ?? 0, 'c' => $byDay[$d]['c'] ?? 0];
        }
        $q = $db->prepare('SELECT type, COUNT(*) c FROM events WHERE day >= ? GROUP BY type');
        $q->execute([$from]);
        foreach ($q as $r) $stats['totals'][$r['type']] = (int)$r['c'];
        $q = $db->prepare('SELECT COUNT(DISTINCT visitor || day) FROM events WHERE day >= ?');
        if (!dbIsSqlite()) $q = $db->prepare('SELECT COUNT(DISTINCT CONCAT(visitor, day)) FROM events WHERE day >= ?');
        $q->execute([$from]);
        $stats['totals']['visitors'] = (int)$q->fetchColumn();
        foreach (['project_view' => 'projects', 'post_view' => 'posts', 'tool_use' => 'tools'] as $type => $key) {
            $q = $db->prepare('SELECT ref, COUNT(*) c FROM events WHERE type = ? AND day >= ? GROUP BY ref ORDER BY c DESC LIMIT 6');
            $q->execute([$type, $from]);
            $stats[$key] = $q->fetchAll();
        }
    } catch (Exception $e) {
        $dbError = true;
    }
}
$settings = [
    'notify_email'   => setting('notify_email', ''),
    'notify_enabled' => setting('notify_enabled', '0') === '1',
    'site_url'       => setting('site_url', ''),
    'profile_photo'  => setting('profile_photo', ''),
    'profile_pos'    => setting('profile_pos', 'center'),
    'telegram_enabled' => setting('telegram_enabled', '0') === '1',
    'telegram_token'   => setting('telegram_token', ''),
    'telegram_chat'    => setting('telegram_chat', ''),
    'home_design'      => setting('home_design', HOME_DEFAULT),
    'design_switch'    => setting('design_switch', '1') === '1',
];
$meet = meetConfig();
$mailReady = function_exists('mail') && (ini_get('sendmail_path') || ini_get('SMTP'));

// Son 14 gün (boş günler 0)
$chart = [];
for ($i = 13; $i >= 0; $i--) {
    $d = date('Y-m-d', strtotime("-$i day"));
    $chart[] = ['d' => $d, 'c' => $daily[$d] ?? 0];
}

$cvInfo = cvLoad();
$cv     = $cvInfo['data'];
$h      = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
$user   = $_SESSION['admin_user'] ?? 'admin';
$theme  = ($_COOKIE['theme'] ?? 'light') === 'dark' ? 'dark' : 'light';
$unread = count(array_filter($messages, fn($m) => $m['status'] === 'new'));
$pendingMeet  = count(array_filter($content['bookings'], fn($b) => $b['status'] === 'new' && $b['slot'] >= date('Y-m-d H:i')));
$pendingGuest = count(array_filter($content['guestbook'], fn($g) => !(int)$g['is_approved']));

$boot = [
    'projects' => $projects,
    'messages' => $messages,
    'chart'    => $chart,
    'content'  => $content,
    'entities' => ENTITIES,
    'stats'    => $stats,
];
$jsonFlags = JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE;
?><!DOCTYPE html>
<html lang="tr" data-theme="<?= $theme ?>">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex" />
  <title>Yönetim paneli · Ege Kavlak</title>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap" />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" />
  <link rel="icon" href="../img/favicon.svg" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="../img/apple-touch-icon.png" />
  <link rel="stylesheet" href="admin.css" />
</head>
<body>
<div class="shell">

  <!-- ══════════ SIDEBAR ══════════ -->
  <aside class="side" id="side">
    <div class="side-in">
      <a class="login-brand" href="../index.php" target="_blank" rel="noopener"><img class="brand-logo" src="../img/logo.svg" alt="" width="34" height="34">Ege Kavlak</a>
      <nav aria-label="Panel">
        <button class="nav-item" data-tab="overview"><i class="fa-solid fa-house"></i>Genel bakış</button>
        <button class="nav-item" data-tab="stats"><i class="fa-solid fa-chart-simple"></i>İstatistikler</button>
        <button class="nav-item" data-tab="messages"><i class="fa-solid fa-inbox"></i>Mesajlar<span class="count" id="unread-count" <?= $unread ? '' : 'hidden' ?>><?= $unread ?></span></button>
        <button class="nav-item" data-tab="bookings"><i class="fa-solid fa-calendar-check"></i>Görüşmeler<span class="count" data-count="bookings" <?= $pendingMeet ? '' : 'hidden' ?>><?= $pendingMeet ?></span></button>
        <button class="nav-item" data-tab="guestbook"><i class="fa-solid fa-book-open"></i>Ziyaretçi defteri<span class="count" data-count="guestbook" <?= $pendingGuest ? '' : 'hidden' ?>><?= $pendingGuest ?></span></button>
        <span class="nav-sep">İçerik</span>
        <button class="nav-item" data-tab="projects"><i class="fa-solid fa-layer-group"></i>Projeler</button>
        <button class="nav-item" data-tab="posts"><i class="fa-solid fa-pen-nib"></i>Blog</button>
        <button class="nav-item" data-tab="trips"><i class="fa-solid fa-plane"></i>Geziler</button>
        <button class="nav-item" data-tab="gigs"><i class="fa-solid fa-ticket"></i>Etkinlikler</button>
        <button class="nav-item" data-tab="certificates"><i class="fa-solid fa-award"></i>Sertifikalar</button>
        <button class="nav-item" data-tab="testimonials"><i class="fa-solid fa-quote-left"></i>Referanslar</button>
        <button class="nav-item" data-tab="cv"><i class="fa-solid fa-file-lines"></i>CV</button>
        <span class="nav-sep">Sistem</span>
        <button class="nav-item" data-tab="settings"><i class="fa-solid fa-gear"></i>Ayarlar</button>
      </nav>
      <div class="side-foot">
        <a class="nav-item" href="../index.php" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i>Siteyi aç</a>
        <button class="nav-item" id="theme-toggle" type="button"><i class="fa-solid fa-moon"></i><span>Koyu tema</span></button>
        <div class="who"><span class="av"><?= $h(mb_strtoupper(mb_substr($user, 0, 1))) ?></span><span><b><?= $h($user) ?></b><small>Yönetici</small></span>
          <a class="icon-btn" href="logout.php" title="Çıkış yap" aria-label="Çıkış yap" style="margin-left:auto"><i class="fa-solid fa-arrow-right-from-bracket"></i></a></div>
      </div>
    </div>
  </aside>

  <!-- ══════════ İÇERİK ══════════ -->
  <main class="main">
    <div class="topbar">
      <div style="display:flex;align-items:center;gap:12px">
        <button class="icon-btn menu-btn" id="menu-btn" type="button" aria-label="Menü"><i class="fa-solid fa-bars"></i></button>
        <h1 id="page-title">Genel <span class="serif">bakış</span></h1>
      </div>
      <div class="topbar-actions">
        <button class="btn" type="button" data-new-project><i class="fa-solid fa-plus"></i>Yeni proje</button>
      </div>
    </div>

    <?php if ($dbError): ?>
      <div class="alert error" style="margin-bottom:14px">Veritabanına bağlanılamadı. <code>includes/db.php</code> içindeki bağlantı bilgilerini ve MySQL'in çalıştığını kontrol et.</div>
    <?php endif; ?>

    <!-- ── GENEL BAKIŞ ── -->
    <section class="tab" data-panel="overview">
      <div class="kpis">
        <div class="card kpi dark"><span class="lab">Projeler</span><b id="k-projects">0</b><small id="k-projects-sub"></small></div>
        <div class="card kpi"><span class="lab">Mesajlar</span><b id="k-messages">0</b><small>toplam</small></div>
        <div class="card kpi lime"><span class="lab">Okunmamış</span><b id="k-unread">0</b><small>yanıt bekliyor</small></div>
        <div class="card kpi"><span class="lab">Son 14 gün</span><b id="k-14">0</b><small>yeni mesaj</small></div>
      </div>
      <div class="ov">
        <div class="card">
          <div class="head-row"><span class="lab">Günlük mesajlar · son 14 gün</span></div>
          <div class="chart" id="chart" role="img" aria-label="Son 14 günün günlük mesaj sayıları"></div>
        </div>
        <div class="card">
          <div class="head-row"><span class="lab">Son mesajlar</span><button class="btn soft sm" data-goto="messages">Tümü</button></div>
          <div class="mini-list" id="recent"></div>
        </div>
      </div>
      <div class="quick">
        <button class="card" type="button" data-new-project><span class="qi"><i class="fa-solid fa-plus"></i></span>Yeni proje ekle</button>
        <button class="card" type="button" data-goto="cv"><span class="qi"><i class="fa-solid fa-pen"></i></span>CV'yi düzenle</button>
        <a class="card" href="../cv.php" target="_blank" rel="noopener"><span class="qi"><i class="fa-solid fa-eye"></i></span>Online CV</a>
        <a class="card" href="../araclar.html" target="_blank" rel="noopener"><span class="qi"><i class="fa-solid fa-toolbox"></i></span>Araçlar sayfası</a>
      </div>
    </section>

    <!-- ── İSTATİSTİKLER ── -->
    <section class="tab" data-panel="stats" hidden>
      <div class="kpis">
        <div class="card kpi dark"><span class="lab">Ziyaretçi</span><b id="s-visitors">0</b><small>son 30 gün · günlük tekil</small></div>
        <div class="card kpi"><span class="lab">Sayfa görüntüleme</span><b id="s-views">0</b><small>ana sayfa + blog</small></div>
        <div class="card kpi lime"><span class="lab">CV indirme</span><b id="s-cv">0</b><small>son 30 gün</small></div>
        <div class="card kpi"><span class="lab">Araç kullanımı</span><b id="s-tools">0</b><small>araçlar + CV Maker</small></div>
      </div>
      <div class="card">
        <div class="head-row"><span class="lab">Günlük tekil ziyaretçi · son 30 gün</span><span class="mu" style="font-size:13px" id="s-range"></span></div>
        <div class="chart" id="s-chart" role="img" aria-label="Son 30 günün günlük ziyaretçi sayıları"></div>
      </div>
      <div class="grid3">
        <div class="card"><span class="lab">En çok bakılan projeler</span><div class="rank" id="s-top-projects"></div></div>
        <div class="card"><span class="lab">En çok kullanılan araçlar</span><div class="rank" id="s-top-tools"></div></div>
        <div class="card"><span class="lab">En çok okunan yazılar</span><div class="rank" id="s-top-posts"></div></div>
      </div>
      <p class="help">Çerez kullanılmaz ve IP adresi saklanmaz. Ziyaretçiler günlük değişen anonim bir özetle sayılır; arama motoru botları hariç tutulur.</p>
    </section>

    <!-- ── BLOG / SERTİFİKA / REFERANS (ortak liste) ── -->
    <?php foreach (ENTITIES as $name => $def): ?>
    <section class="tab" data-panel="<?= $name ?>" hidden>
      <div class="toolbar">
        <label class="search"><i class="fa-solid fa-magnifying-glass mu"></i><input type="search" data-entity-search="<?= $name ?>" placeholder="Ara…" aria-label="Ara"></label>
        <button class="btn" type="button" data-entity-new="<?= $name ?>"><i class="fa-solid fa-plus"></i>Yeni <?= mb_strtolower($def['label']) ?></button>
      </div>
      <p class="help"><?= [
        'posts' => 'Yayında olan yazılar blog sayfasında ve ana sayfada (son 3) görünür. Taslaklar yalnızca burada durur.',
        'certificates' => 'Sertifikalar, kurslar ve başarılar ana sayfadaki "Sertifikalar" bölümünde listelenir. Liste boşken bölüm gizlenir.',
        'testimonials' => 'Seninle çalışmış kişilerin kısa yorumları. Yalnızca gerçek kişilerden, izin alarak ekle. Liste boşken bölüm gizlenir.',
        'trips' => 'Ana sayfadaki pasaporta damga olarak basılır. Sıra numarası küçük olan önce gelir.',
        'gigs' => 'Ana sayfadaki sahne durağında yaka kartı olarak asılır. Rolün kartın rengini belirler. Yalnızca gerçekten yer aldığın etkinlikleri ekle.',
        'bookings' => 'Ziyaretçilerin iletişim bölümündeki "Görüşme ayarla" sekmesinden gönderdiği talepler. Onayladığında ya da reddettiğinde kişiye e-postayla haber ver (✉ düğmesi hazır taslak açar). Bekleyen ve onaylanan saatler sitede dolu görünür. Uygun saatleri Ayarlar sekmesinden belirle.',
        'guestbook' => 'Ziyaretçilerin bıraktığı notlar. Onayladıkların ana sayfada ve defter sayfasında görünür, onaylanmayanlar yalnızca burada durur.',
      ][$name] ?>
      <?= $name === 'posts' ? ' <a href="../blog.php" target="_blank" rel="noopener" style="text-decoration:underline">Blogu aç ↗</a>' : '' ?><?= $name === 'guestbook' ? ' <a href="../defter.php" target="_blank" rel="noopener" style="text-decoration:underline">Defteri aç ↗</a>' : '' ?></p>
      <div class="plist" data-entity-list="<?= $name ?>"></div>
    </section>
    <?php endforeach; ?>

    <!-- ── PROJELER ── -->
    <section class="tab" data-panel="projects" hidden>
      <div class="toolbar">
        <label class="search"><i class="fa-solid fa-magnifying-glass mu"></i><input type="search" id="p-search" placeholder="Proje ara…" aria-label="Proje ara"></label>
        <div class="seg" id="p-filter" role="group" aria-label="Durum">
          <button class="on" data-f="all">Tümü</button><button data-f="on">Yayında</button><button data-f="off">Gizli</button>
        </div>
      </div>
      <p class="help">Sıra numarası küçük olan ana sayfada önce görünür. Anahtarla bir projeyi silmeden sitede gizleyebilirsin.</p>
      <div class="plist" id="plist"></div>
    </section>

    <!-- ── MESAJLAR ── -->
    <section class="tab" data-panel="messages" hidden>
      <div class="toolbar">
        <label class="search"><i class="fa-solid fa-magnifying-glass mu"></i><input type="search" id="m-search" placeholder="Ad, e-posta veya konu ara…" aria-label="Mesaj ara"></label>
        <div class="seg" id="m-filter" role="group" aria-label="Durum">
          <button class="on" data-f="all">Tümü</button><button data-f="new">Okunmamış</button><button data-f="read">Okundu</button>
        </div>
      </div>
      <div class="inbox">
        <div class="card mlist" id="mlist"></div>
        <article class="card reader" id="reader">
          <div class="reader-empty" style="flex:1"><div><i class="fa-regular fa-envelope-open"></i><p>Okumak için soldan bir mesaj seç.</p></div></div>
        </article>
      </div>
    </section>

    <!-- ── CV ── -->
    <section class="tab" data-panel="cv" hidden>
      <div class="cv-wrap">
        <form class="card form-stack" id="cv-form">
          <div class="head-row"><span class="lab">CV bilgileri</span>
            <span style="display:flex;gap:6px"><a class="btn soft sm" href="../cv.php" target="_blank" rel="noopener">Online CV</a><a class="btn soft sm" href="../cv.php?download=1" target="_blank" rel="noopener">PDF</a></span></div>
          <p class="help">Liste bölümlerinde her kaydı <b>boş satırla</b> ayır. İlk satır: <code>Başlık | Alt başlık | Yer | Tarih</code>, alttaki satırlar madde olur. Yetenek ve dil satırları: <code>Etiket: değer</code>.
            <?= $cvInfo['updated_at'] ? 'Son kayıt: ' . date('d.m.Y H:i', strtotime($cvInfo['updated_at'])) : '<b>Henüz kaydedilmedi</b>, şu an varsayılan bilgiler gösteriliyor.' ?></p>
          <div class="grid2">
            <div class="field"><label for="cv-name">Ad Soyad *</label><input id="cv-name" name="name" value="<?= $h($cv['name']) ?>" required></div>
            <div class="field"><label for="cv-title">Unvan</label><input id="cv-title" name="title" value="<?= $h($cv['title']) ?>"></div>
            <div class="field"><label for="cv-loc">Konum</label><input id="cv-loc" name="location" value="<?= $h($cv['location']) ?>"></div>
            <div class="field"><label for="cv-phone">Telefon</label><input id="cv-phone" name="phone" value="<?= $h($cv['phone']) ?>"></div>
            <div class="field"><label for="cv-email">E-posta</label><input id="cv-email" name="email" type="email" value="<?= $h($cv['email']) ?>"></div>
            <div class="field"><label for="cv-web">Web sitesi</label><input id="cv-web" name="website" type="url" value="<?= $h($cv['website']) ?>" placeholder="https://"></div>
            <div class="field"><label for="cv-li">LinkedIn</label><input id="cv-li" name="linkedin" type="url" value="<?= $h($cv['linkedin']) ?>"></div>
            <div class="field"><label for="cv-gh">GitHub</label><input id="cv-gh" name="github" type="url" value="<?= $h($cv['github']) ?>"></div>
          </div>
          <div class="field"><label for="cv-sum">Profil / özet</label><textarea id="cv-sum" name="summary" rows="4"><?= $h($cv['summary']) ?></textarea></div>
          <div class="field"><label for="cv-edu">Eğitim</label><textarea id="cv-edu" name="education" rows="3"><?= $h($cv['education']) ?></textarea></div>
          <div class="field"><label for="cv-exp">Deneyim</label><textarea id="cv-exp" name="experience" rows="6"><?= $h($cv['experience']) ?></textarea></div>
          <div class="field"><label for="cv-proj">CV'ye özel projeler</label><textarea id="cv-proj" name="projects" rows="7"><?= $h($cv['projects']) ?></textarea></div>
          <label class="check"><input type="checkbox" name="include_site_projects" <?= $cv['include_site_projects'] ? 'checked' : '' ?>> Sitedeki yayındaki projeleri de CV'ye ekle</label>
          <div class="field"><label for="cv-skills">Teknik yetenekler</label><textarea id="cv-skills" name="skills" rows="6"><?= $h($cv['skills']) ?></textarea></div>
          <div class="field"><label for="cv-act">Kulüp ve aktiviteler</label><textarea id="cv-act" name="activities" rows="3"><?= $h($cv['activities']) ?></textarea></div>
          <div class="grid2">
            <div class="field"><label for="cv-lang">Diller</label><textarea id="cv-lang" name="languages" rows="4"><?= $h($cv['languages']) ?></textarea></div>
            <div class="field"><label for="cv-extra">Ek bilgiler</label><textarea id="cv-extra" name="extra" rows="4"><?= $h($cv['extra']) ?></textarea></div>
          </div>
          <div><button type="submit" class="btn">CV'yi kaydet</button></div>
        </form>
        <div class="card preview"><iframe id="cv-preview" src="../cv.php?embed=1" title="CV önizleme"></iframe></div>
      </div>
    </section>

    <!-- ── AYARLAR ── -->
    <section class="tab" data-panel="settings" hidden>
      <div class="settings">
        <div class="card form-stack" id="photo-card">
          <span class="lab">Profil fotoğrafı</span>
          <div class="photo-row">
            <div class="photo-prev" id="photo-prev" data-pos="<?= $h($settings['profile_pos']) ?>">
              <?php if ($settings['profile_photo']): ?><figure class="id-card"><span class="id-photo-wrap"><img src="../<?= $h($settings['profile_photo']) ?>" alt="Profil fotoğrafı"></span><figcaption><b>Ege Kavlak</b><img src="../img/logo.svg" alt=""></figcaption></figure><?php else: ?><img class="ph-logo" src="../img/logo.svg" alt=""><?php endif; ?>
            </div>
            <div class="form-stack" style="align-content:start">
              <p class="help">Ana sayfadaki büyük kartta görünür. Dik (portre) bir fotoğraf en iyi sonucu verir; en az 300 × 300 piksel, en fazla 8 MB. Fotoğraf yokken kartta logo görünür.</p>
              <label class="btn" style="width:max-content"><input type="file" id="photo-input" accept="image/jpeg,image/png,image/webp" hidden><i class="fa-solid fa-upload"></i><span id="photo-btn-label"><?= $settings['profile_photo'] ? 'Fotoğrafı değiştir' : 'Fotoğraf yükle' ?></span></label>
              <div class="field"><label>Kadraj</label>
                <div class="seg" id="photo-pos" role="group" aria-label="Kadraj">
                  <?php foreach (['top' => 'Üst', 'center' => 'Orta', 'bottom' => 'Alt'] as $k => $v): ?><button type="button" data-pos="<?= $k ?>" class="<?= $settings['profile_pos'] === $k ? 'on' : '' ?>"><?= $v ?></button><?php endforeach; ?>
                </div><small>Yüzün kesiliyorsa “Üst”ü seç.</small></div>
              <button type="button" class="btn danger sm" id="photo-del" style="width:max-content" <?= $settings['profile_photo'] ? '' : 'hidden' ?>><i class="fa-solid fa-trash"></i>Fotoğrafı kaldır</button>
            </div>
          </div>
        </div>
        <form class="card form-stack" id="design-form">
          <span class="lab">Site tasarımı</span>
          <div class="field"><label for="ds-home">Ziyaretçiyi hangi tasarım karşılasın?</label>
            <select id="ds-home" name="home_design"><?php foreach (HOME_DESIGNS as $k => $v): ?><option value="<?= $k ?>" <?= $settings['home_design'] === $k ? 'selected' : '' ?>><?= $h($v) ?></option><?php endforeach; ?></select>
            <small>Gezegen: gün boyu dönen 3D gezegen. Cesur: dev E-G-E harfleri ve tam ekran renkler.</small></div>
          <label class="check"><span class="switch"><input type="checkbox" name="design_switch" <?= $settings['design_switch'] ? 'checked' : '' ?>><span></span></span> Ziyaretçi sağ alttaki düğmeyle tasarımı değiştirebilsin</label>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="submit" class="btn">Kaydet</button> <a class="btn soft" href="../index.php?tasarim=gezegen" target="_blank" rel="noopener">Gezegen'i aç</a> <a class="btn soft" href="../index.php?tasarim=cesur" target="_blank" rel="noopener">Cesur'u aç</a></div>
        </form>
        <form class="card form-stack" id="settings-form">
          <span class="lab">Bildirimler &amp; site</span>
          <label class="check"><span class="switch"><input type="checkbox" name="notify_enabled" <?= $settings['notify_enabled'] ? 'checked' : '' ?>><span></span></span> Yeni mesaj, görüşme talebi ya da defter notu gelince e-posta gönder</label>
          <div class="field"><label for="st-mail">Bildirim e-postası</label><input id="st-mail" name="notify_email" type="email" value="<?= $h($settings['notify_email']) ?>" placeholder="egekav@hotmail.com"></div>
          <?php if (!$mailReady): ?><p class="alert info" style="font-size:13px">Bu bilgisayarda e-posta gönderimi yapılandırılmamış, bildirimler yerelde gitmez. Site bir hostinge yüklenince çalışır.</p><?php endif; ?>
          <label class="check"><span class="switch"><input type="checkbox" name="telegram_enabled" <?= $settings['telegram_enabled'] ? 'checked' : '' ?>><span></span></span> Telegram'dan da bildir (mesaj, görüşme talebi, defter notu)</label>
          <details class="tg-help"><summary>Telegram bildirimi nasıl kurulur?</summary>
            <ol><li>Telegram'da <b>@BotFather</b>'a <code>/newbot</code> yaz, bota bir ad ver. Verdiği <b>token</b>'ı aşağıya yapıştır.</li>
            <li>Oluşturduğun bota bir kez <code>/start</code> yaz.</li>
            <li><b>@userinfobot</b>'a herhangi bir mesaj at; sana söylediği <b>Id</b> numarası sohbet kimliğindir.</li>
            <li>Kaydet, sonra “Test mesajı gönder”e bas.</li></ol>
            <p>E-postanın aksine Telegram yerel bilgisayarda da çalışır.</p></details>
          <div class="grid2">
            <div class="field"><label for="st-tg-token">Bot token</label><input id="st-tg-token" name="telegram_token" value="<?= $h($settings['telegram_token']) ?>" placeholder="123456789:AA…" autocomplete="off" spellcheck="false"></div>
            <div class="field"><label for="st-tg-chat">Sohbet kimliği</label><input id="st-tg-chat" name="telegram_chat" value="<?= $h($settings['telegram_chat']) ?>" placeholder="123456789" autocomplete="off"></div>
          </div>
          <div><button type="button" class="btn soft sm" id="tg-test"><i class="fa-brands fa-telegram"></i>Test mesajı gönder</button></div>
          <div class="field"><label for="st-url">Site adresi</label><input id="st-url" name="site_url" type="url" value="<?= $h($settings['site_url']) ?>" placeholder="https://egekavlak.com"><small>Yayına alınca doldur; paylaşım kartları ve site haritası bu adresi kullanır.</small></div>
          <div><button type="submit" class="btn">Kaydet</button></div>
        </form>
        <form class="card form-stack" id="meet-form">
          <span class="lab">Görüşme saatleri</span>
          <label class="check"><span class="switch"><input type="checkbox" name="meet_enabled" <?= $meet['enabled'] ? 'checked' : '' ?>><span></span></span> Sitede görüşme talebi al</label>
          <div class="field"><label>Günler</label>
            <div class="day-pick"><?php foreach ([1 => 'Pzt', 2 => 'Sal', 3 => 'Çar', 4 => 'Per', 5 => 'Cum', 6 => 'Cmt', 7 => 'Paz'] as $n => $d): ?><label><input type="checkbox" name="meet_days" value="<?= $n ?>" <?= in_array($n, $meet['days'], true) ? 'checked' : '' ?>><span><?= $d ?></span></label><?php endforeach; ?></div></div>
          <div class="grid2">
            <div class="field"><label for="mt-start">Başlangıç</label><input id="mt-start" name="meet_start" type="time" value="<?= $h($meet['start']) ?>" required></div>
            <div class="field"><label for="mt-end">Bitiş</label><input id="mt-end" name="meet_end" type="time" value="<?= $h($meet['end']) ?>" required></div>
            <div class="field"><label for="mt-len">Görüşme süresi</label><select id="mt-len" name="meet_len"><?php foreach ([15, 20, 30, 45, 60] as $m): ?><option value="<?= $m ?>" <?= $meet['len'] === $m ? 'selected' : '' ?>><?= $m ?> dakika</option><?php endforeach; ?></select></div>
            <div class="field"><label for="mt-hor">Kaç gün ileriye</label><input id="mt-hor" name="meet_horizon" type="number" min="3" max="60" value="<?= (int)$meet['horizon'] ?>"></div>
          </div>
          <div class="field"><label for="mt-where">Nerede?</label><input id="mt-where" name="meet_where" maxlength="120" value="<?= $h($meet['where']) ?>" placeholder="Google Meet (bağlantı e-postayla gelir)"><small>Ziyaretçiye saat seçerken gösterilir. Saatler İstanbul saatine göredir; en erken <?= MEET_NOTICE_HOURS ?> saat sonrası seçilebilir.</small></div>
          <div><button type="submit" class="btn">Kaydet</button></div>
        </form>
        <div class="card form-stack">
          <span class="lab">Yedek</span>
          <p class="help">Tüm projeler, mesajlar, yazılar ve CV tek dosyada iner. Düzenli aralıklarla yedek almanı öneririm.</p>
          <div><a class="btn lime" href="../php/backup.php"><i class="fa-solid fa-download"></i>Veritabanı yedeğini indir</a></div>
          <p class="help" style="font-size:12.5px">Geri yüklemek için: siteyi durdur, inen <code>.sqlite</code> dosyasını <code>data/portfolio.sqlite</code> adıyla değiştir.</p>
        </div>
        <form class="card form-stack" id="pw-form">
          <span class="lab">Şifre değiştir</span>
          <div class="field"><label for="pw-cur">Mevcut şifre</label><input id="pw-cur" name="current" type="password" autocomplete="current-password" required></div>
          <div class="field"><label for="pw-new">Yeni şifre</label><input id="pw-new" name="new" type="password" autocomplete="new-password" minlength="8" required><small>En az 8 karakter.</small></div>
          <div class="field"><label for="pw-rep">Yeni şifre (tekrar)</label><input id="pw-rep" name="repeat" type="password" autocomplete="new-password" minlength="8" required></div>
          <div><button type="submit" class="btn">Şifreyi değiştir</button></div>
        </form>
        <div class="card">
          <span class="lab">Oturum</span>
          <div class="kv">
            <div><span>Kullanıcı</span><b><?= $h($user) ?></b></div>
            <div><span>Otomatik çıkış</span><span><?= ADMIN_TIMEOUT / 60 ?> dk hareketsizlikte</span></div>
            <div><span>Giriş koruması</span><span>5 hatalı denemede 60 sn bekleme</span></div>
            <div><span>Veritabanı</span><span><?= $dbError ? 'Bağlantı yok' : 'Bağlı' ?></span></div>
          </div>
          <div style="margin-top:18px"><a class="btn danger" href="logout.php"><i class="fa-solid fa-arrow-right-from-bracket"></i>Çıkış yap</a></div>
        </div>
      </div>
    </section>
  </main>
</div>

<!-- ══════════ PROJE MODALI ══════════ -->
<dialog class="modal" id="project-modal" aria-labelledby="pm-title">
  <form id="project-form" method="dialog">
    <div class="modal-head"><h3 id="pm-title">Yeni proje</h3><button type="button" class="icon-btn" data-close aria-label="Kapat"><i class="fa-solid fa-xmark"></i></button></div>
    <div class="modal-body">
      <input type="hidden" name="id">
      <div class="grid3" style="grid-template-columns:80px 1fr 110px">
        <div class="field"><label for="pf-emoji">Emoji</label><input id="pf-emoji" name="emoji" maxlength="4" placeholder="🖥️"></div>
        <div class="field"><label for="pf-title">Başlık *</label><input id="pf-title" name="title" required minlength="2"></div>
        <div class="field"><label for="pf-order">Sıra</label><input id="pf-order" name="sort_order" type="number" value="0"></div>
      </div>
      <div class="field"><label for="pf-desc">Açıklama *</label><textarea id="pf-desc" name="description" rows="3" required minlength="5"></textarea></div>
      <div class="field"><label for="pf-bul">Maddeler · her satır bir madde</label><textarea id="pf-bul" name="bullets" rows="4" placeholder="Ne yaptın? Örn. Tablo şemasını tasarladım"></textarea><small>Ana sayfadaki proje kartında ok işaretli liste olarak görünür.</small></div>
      <div class="field"><label for="pf-content">Detay sayfası · Markdown</label><textarea id="pf-content" name="content" rows="8" placeholder="## Sorun&#10;Ne çözmek istedin?&#10;&#10;## Çözüm&#10;Nasıl yaptın, hangi kararları aldın?&#10;&#10;## Sonuç&#10;Ne öğrendin, ne işe yaradı?"></textarea><small>Proje detay sayfasında görünür. Boş bırakırsan açıklama ve maddeler gösterilir. **kalın**, *italik*, ## başlık, - liste, [bağlantı](https://…)</small></div>
      <div class="field"><label>Ekran görüntüleri</label>
        <div class="img-manager" id="img-manager"></div>
        <small id="img-hint">İlk görsel kapak olur. JPG, PNG, WebP · en fazla 5 MB.</small>
      </div>
      <div class="field"><label for="pf-slug">Adres</label><input id="pf-slug" name="slug" placeholder="otomatik: başlıktan üretilir"><small id="pf-slug-hint">proje.php?slug=…</small></div>
      <div class="grid2">
        <div class="field"><label for="pf-cat">Kategori</label><select id="pf-cat" name="category"><?php foreach (PROJECT_CATEGORIES as $k => $v): ?><option value="<?= $k ?>"><?= e($v) ?></option><?php endforeach; ?></select></div>
        <div class="field"><label for="pf-tags">Etiketler · virgülle</label><input id="pf-tags" name="tags" placeholder="PHP, MySQL, JS"></div>
        <div class="field"><label for="pf-demo">Demo bağlantısı</label><input id="pf-demo" name="demo_url" placeholder="https://… veya araclar.html"></div>
        <div class="field"><label for="pf-gh">GitHub bağlantısı</label><input id="pf-gh" name="github_url" placeholder="https://github.com/…"></div>
      </div>
      <label class="check"><span class="switch"><input type="checkbox" name="is_active" checked><span></span></span> Sitede göster</label>
    </div>
    <div class="modal-foot">
      <button type="button" class="btn danger" id="pm-delete" hidden><i class="fa-solid fa-trash"></i>Sil</button>
      <span style="display:flex;gap:8px;margin-left:auto"><button type="button" class="btn soft" data-close>Vazgeç</button><button type="submit" class="btn" id="pm-save">Kaydet</button></span>
    </div>
  </form>
</dialog>

<!-- ══════════ İÇERİK MODALI (yazı / sertifika / referans) ══════════ -->
<dialog class="modal wide" id="entity-modal" aria-labelledby="em-title">
  <form id="entity-form" method="dialog">
    <div class="modal-head"><h3 id="em-title">Yeni</h3><button type="button" class="icon-btn" data-close aria-label="Kapat"><i class="fa-solid fa-xmark"></i></button></div>
    <div class="modal-body" id="em-body"></div>
    <div class="modal-foot">
      <button type="button" class="btn danger" id="em-delete" hidden><i class="fa-solid fa-trash"></i>Sil</button>
      <span style="display:flex;gap:8px;margin-left:auto"><button type="button" class="btn soft" data-close>Vazgeç</button><button type="submit" class="btn" id="em-save">Kaydet</button></span>
    </div>
  </form>
</dialog>

<!-- ══════════ ONAY MODALI ══════════ -->
<dialog class="modal confirm" id="confirm-modal" aria-labelledby="cf-title">
  <div class="modal-head"><h3 id="cf-title">Emin misin?</h3></div>
  <div class="modal-body"><p id="cf-text" class="mu"></p></div>
  <div class="modal-foot"><span style="display:flex;gap:8px;margin-left:auto"><button type="button" class="btn soft" id="cf-no">Vazgeç</button><button type="button" class="btn danger" id="cf-yes">Sil</button></span></div>
</dialog>

<div class="toast" id="toast" role="status" aria-live="polite"></div>

<script id="boot" type="application/json"><?= json_encode($boot, $jsonFlags) ?></script>
<script src="admin.js"></script>
</body>
</html>
