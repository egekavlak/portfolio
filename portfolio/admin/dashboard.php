<?php
/**
 * admin/dashboard.php — Yönetim paneli
 * Kenar menüsü ve üst başlık bölüme göre renk değiştirir (admin.js › TABS).
 * Veriler sayfaya JSON olarak gömülür; listeler admin.js ile çizilir ve
 * işlemler (ekle/düzenle/sıra/sil/okundu) sayfa yenilenmeden yapılır.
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
$mailer = strtok((string)ini_get('sendmail_path'), ' ');
$mailReady = function_exists('mail') && $mailer && is_executable($mailer);   // ayar dolu olsa da program kurulu olmayabilir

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
    'notify'   => ($settings['notify_enabled'] && $mailReady) || $settings['telegram_enabled'],
    'mail'     => $mailReady,
];
$nav = [
    ''       => ['overview' => ['Genel bakış', 'house']],
    'Gelen'  => ['messages' => ['Mesajlar', 'inbox'], 'bookings' => ['Görüşmeler', 'calendar-check'], 'guestbook' => ['Defter', 'book-open']],
    'İçerik' => ['projects' => ['Projeler', 'layer-group'], 'posts' => ['Blog', 'pen-nib'], 'trips' => ['Geziler', 'plane'], 'gigs' => ['Etkinlikler', 'ticket'],
                 'certificates' => ['Sertifikalar', 'award'], 'testimonials' => ['Referanslar', 'quote-left'], 'cv' => ['CV', 'file-lines']],
    'Sistem' => ['stats' => ['İstatistikler', 'chart-simple'], 'settings' => ['Ayarlar', 'gear']],
];
$counts = ['messages' => $unread, 'bookings' => $pendingMeet, 'guestbook' => $pendingGuest];
$help = [
    'posts'        => 'Yayındaki yazılar blogda, son üçü ana sayfada görünür. Taslakları yalnızca sen görürsün.',
    'certificates' => 'Ana sayfadaki Sertifikalar bölümünde listelenir. Liste boşken bölüm gizlenir.',
    'testimonials' => 'Seninle çalışmış kişilerin kısa yorumları. Yalnızca gerçek kişilerden, izin alarak ekle. Liste boşken bölüm gizlenir.',
    'trips'        => 'Ana sayfadaki Gezi bölümünde sırayla görünür. Sıra numarası küçük olan önce gelir.',
    'gigs'         => 'Ana sayfadaki Etkinlik bölümünde sırayla görünür. Yalnızca gerçekten yer aldığın etkinlikleri ekle.',
    'bookings'     => 'İletişim bölümünden gelen görüşme talepleri. Onaylayınca ya da reddedince kişiye haber ver; “E-posta yaz” hazır taslak açar. Uygun saatleri Ayarlar bölümünden belirlersin.',
    'guestbook'    => 'Ziyaretçilerin bıraktığı notlar. Yayınladıkların ana sayfada ve defter sayfasında görünür.',
];
$photo = $settings['profile_photo'];
$jsonFlags = JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE;
?><!DOCTYPE html>
<html lang="tr" data-theme="<?= $theme ?>">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="robots" content="noindex" />
  <meta name="theme-color" content="#ff4a00" />
  <title>Yönetim paneli · Ege Kavlak</title>
  <?php fontLinks(); ?>
  <link rel="icon" href="../img/favicon.svg" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="../img/apple-touch-icon.png" />
  <link rel="stylesheet" href="../<?= asset('admin/admin.css') ?>" />
</head>
<body data-tone="hot">
<div class="shell">

  <!-- ══════════ KENAR MENÜSÜ ══════════ -->
  <aside class="side" id="side">
    <a class="brand" href="../index.php" target="_blank" rel="noopener"><img src="../img/logo.svg" alt="">Ege Kavlak</a>
    <button class="find" type="button" data-cmdk><i class="fa-solid fa-magnifying-glass"></i>Ara <kbd>⌘K</kbd></button>
    <nav aria-label="Panel">
      <?php foreach ($nav as $group => $items): ?>
      <?php if ($group): ?><span class="nav-sep"><?= $group ?></span><?php endif; ?>
      <?php foreach ($items as $tab => [$label, $icon]): ?><button class="nav-item" type="button" data-tab="<?= $tab ?>"><i class="fa-solid fa-<?= $icon ?>"></i><?= $label ?><?php if (isset($counts[$tab])): ?><span class="count" data-count="<?= $tab ?>" <?= $counts[$tab] ? '' : 'hidden' ?>><?= $counts[$tab] ?></span><?php endif; ?></button>
      <?php endforeach; endforeach; ?>
    </nav>
    <div class="side-foot">
      <a class="nav-item" href="../index.php" target="_blank" rel="noopener" title="Siteyi aç"><i class="fa-solid fa-arrow-up-right-from-square"></i>Siteyi aç</a>
      <button class="nav-item" id="theme-toggle" type="button" title="Temayı değiştir"><i class="fa-solid fa-moon"></i><span>Koyu tema</span></button>
      <a class="nav-item" href="logout.php" title="Çıkış yap"><i class="fa-solid fa-arrow-right-from-bracket"></i>Çıkış yap</a>
    </div>
  </aside>

  <main class="main">
    <header class="band">
      <div><h1 id="page-title">Genel bakış</h1><p id="page-sub"></p></div>
      <div class="acts" id="page-acts"></div>
    </header>

    <?php if ($dbError): ?><div class="tab"><p class="alert error">Veritabanına bağlanılamadı. Sunucuda <b>data/</b> klasörünün yazılabilir olduğunu kontrol et.</p></div><?php endif; ?>

    <!-- ── GENEL BAKIŞ ── -->
    <section class="tab" data-panel="overview">
      <div class="ov">
        <div>
          <h2 class="sec-h">Seni bekleyenler</h2>
          <div id="todo"></div>
          <div class="tips" id="tips"></div>
        </div>
        <div>
          <h2 class="sec-h">Ziyaretçiler</h2>
          <p class="hero-n" id="o-visitors">0</p><p>son 30 günde, <span id="o-today"></span></p>
          <div id="o-chart"></div>
        </div>
        <div>
          <div class="sec-top"><h2 class="sec-h">Sitenin açılış tasarımı</h2><button class="link" type="button" data-goto="settings">Ayarlar</button></div>
          <fieldset class="designs" id="o-designs"><legend class="vh">Açılış tasarımı</legend>
            <?php foreach (array_reverse(HOME_DESIGNS) as $k => $v): ?><label class="design"><input type="radio" name="o-design" value="<?= $k ?>" <?= $settings['home_design'] === $k ? 'checked' : '' ?>><img src="img/<?= $k ?>.webp" alt="" width="640" height="400" loading="lazy"><span><?= $h($v) ?> <em>Yayında</em></span></label><?php endforeach; ?>
          </fieldset>
        </div>
        <div>
          <h2 class="sec-h">Hızlı ekle</h2>
          <div class="shorts">
            <button type="button" data-new-project><i class="fa-solid fa-layer-group"></i>Proje</button>
            <button type="button" data-entity-new="gigs"><i class="fa-solid fa-ticket"></i>Etkinlik</button>
            <button type="button" data-entity-new="trips"><i class="fa-solid fa-plane"></i>Gezi</button>
            <button type="button" data-entity-new="posts"><i class="fa-solid fa-pen-nib"></i>Blog yazısı</button>
            <button type="button" data-entity-new="certificates"><i class="fa-solid fa-award"></i>Sertifika</button>
            <button type="button" data-goto="cv"><i class="fa-solid fa-file-lines"></i>CV'yi düzenle</button>
          </div>
        </div>
      </div>
    </section>

    <!-- ── MESAJLAR ── -->
    <section class="tab" data-panel="messages" hidden>
      <div class="toolbar">
        <label class="search"><i class="fa-solid fa-magnifying-glass mu"></i><input type="search" id="m-search" placeholder="Ad, e-posta veya konu ara" aria-label="Mesaj ara"></label>
        <div class="seg" id="m-filter" role="group" aria-label="Durum"><button type="button" class="on" data-f="all">Tümü</button><button type="button" data-f="new">Okunmamış</button><button type="button" data-f="read">Okundu</button></div>
      </div>
      <div class="inbox" id="inbox">
        <div class="mlist" id="mlist"></div>
        <article class="reader" id="reader"><p class="reader-empty">Okumak için listeden bir mesaj seç.</p></article>
      </div>
    </section>

    <!-- ── PROJELER ── -->
    <section class="tab" data-panel="projects" hidden>
      <div class="toolbar">
        <label class="search"><i class="fa-solid fa-magnifying-glass mu"></i><input type="search" id="p-search" placeholder="Proje ara" aria-label="Proje ara"></label>
        <div class="seg" id="p-filter" role="group" aria-label="Durum"><button type="button" class="on" data-f="all">Tümü</button><button type="button" data-f="on">Yayında</button><button type="button" data-f="off">Gizli</button><button type="button" data-f="noimg">Görselsiz</button></div>
      </div>
      <p class="help">Sırayı değiştirmek için satırı soldaki tutamaktan sürükle. Her kategorinin en üstteki projesi ana sayfada büyük tanıtılır (<b>Vitrin</b>).</p>
      <div class="plist" id="plist"></div>
    </section>

    <!-- ── ORTAK LİSTELER (görüşme, defter, blog, gezi, etkinlik, sertifika, referans) ── -->
    <?php foreach (ENTITIES as $name => $def): ?>
    <section class="tab" data-panel="<?= $name ?>" hidden>
      <div class="toolbar"><label class="search"><i class="fa-solid fa-magnifying-glass mu"></i><input type="search" data-entity-search="<?= $name ?>" placeholder="Ara" aria-label="<?= $h($def['label']) ?> ara"></label></div>
      <p class="help"><?= $help[$name] ?? '' ?></p>
      <div class="plist" data-entity-list="<?= $name ?>"></div>
    </section>
    <?php endforeach; ?>

    <!-- ── CV ── -->
    <section class="tab" data-panel="cv" hidden>
      <div class="cv-wrap">
        <form class="form-stack" id="cv-form">
          <p class="help">Liste bölümlerinde her kaydı <b>boş satırla</b> ayır. İlk satır <code>Başlık | Alt başlık | Yer | Tarih</code>, alttaki satırlar madde olur. Yetenek ve dil satırları: <code>Etiket: değer</code>.</p>
          <div class="grid2">
            <div class="field"><label for="cv-name">Ad soyad</label><input id="cv-name" name="name" value="<?= $h($cv['name']) ?>" required></div>
            <div class="field"><label for="cv-title">Unvan</label><input id="cv-title" name="title" value="<?= $h($cv['title']) ?>"></div>
            <div class="field"><label for="cv-loc">Konum</label><input id="cv-loc" name="location" value="<?= $h($cv['location']) ?>"></div>
            <div class="field"><label for="cv-phone">Telefon</label><input id="cv-phone" name="phone" value="<?= $h($cv['phone']) ?>"></div>
            <div class="field"><label for="cv-email">E-posta</label><input id="cv-email" name="email" type="email" value="<?= $h($cv['email']) ?>"></div>
            <div class="field"><label for="cv-web">Web sitesi</label><input id="cv-web" name="website" type="url" value="<?= $h($cv['website']) ?>" placeholder="https://"></div>
            <div class="field"><label for="cv-li">LinkedIn</label><input id="cv-li" name="linkedin" type="url" value="<?= $h($cv['linkedin']) ?>"></div>
            <div class="field"><label for="cv-gh">GitHub</label><input id="cv-gh" name="github" type="url" value="<?= $h($cv['github']) ?>"></div>
          </div>
          <div class="field"><label for="cv-sum">Özet</label><textarea id="cv-sum" name="summary" rows="4"><?= $h($cv['summary']) ?></textarea></div>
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
          <div class="save-bar"><button type="submit" class="btn">CV'yi kaydet</button><span class="dirty-note" hidden>Kaydedilmemiş değişiklik var</span>
            <span class="mu" data-clean><?= $cvInfo['updated_at'] ? 'Son kayıt: ' . date('d.m.Y H:i', strtotime($cvInfo['updated_at'])) : 'Henüz kaydedilmedi, varsayılan bilgiler gösteriliyor' ?></span></div>
        </form>
        <div class="preview"><iframe id="cv-preview" data-src="../cv.php?embed=1" title="CV önizleme"></iframe></div>
      </div>
    </section>

    <!-- ── İSTATİSTİKLER ── -->
    <section class="tab" data-panel="stats" hidden>
      <div class="figs">
        <div><b id="s-visitors">0</b><span>Ziyaretçi</span><small>günlük tekil</small></div>
        <div><b id="s-views">0</b><span>Sayfa görüntüleme</span><small>ana sayfa ve blog</small></div>
        <div><b id="s-cv">0</b><span>CV indirme</span></div>
        <div><b id="s-tools">0</b><span>Araç kullanımı</span><small>araçlar ve CV maker</small></div>
      </div>
      <h2 class="sec-h">Günlük ziyaretçi</h2>
      <div id="s-chart"></div>
      <div class="ranks">
        <div><h2 class="sec-h">En çok bakılan projeler</h2><div class="rank" id="s-top-projects"></div></div>
        <div><h2 class="sec-h">En çok kullanılan araçlar</h2><div class="rank" id="s-top-tools"></div></div>
        <div><h2 class="sec-h">En çok okunan yazılar</h2><div class="rank" id="s-top-posts"></div></div>
      </div>
      <p class="help">Çerez kullanılmaz ve IP adresi saklanmaz. Ziyaretçiler her gün değişen anonim bir özetle sayılır, arama motoru botları sayılmaz.</p>
    </section>

    <!-- ── AYARLAR ── -->
    <section class="tab" data-panel="settings" hidden>
      <div class="settings">
        <nav class="set-nav" aria-label="Ayar bölümleri"><a href="#set-tasarim">Site tasarımı</a><a href="#set-foto">Fotoğraf</a><a href="#set-bildirim">Bildirimler</a><a href="#set-gorusme">Görüşme saatleri</a><a href="#set-guvenlik">Şifre</a><a href="#set-yedek">Yedek</a></nav>
        <div>
          <form class="set" id="design-form" data-anchor="set-tasarim">
            <h2 class="sec-h">Site tasarımı</h2>
            <p class="help">Ziyaretçiyi hangi tasarım karşılasın?</p>
            <fieldset class="designs" style="margin:0"><legend class="vh">Açılış tasarımı</legend>
              <?php foreach (array_reverse(HOME_DESIGNS) as $k => $v): ?><label class="design"><input type="radio" name="home_design" value="<?= $k ?>" <?= $settings['home_design'] === $k ? 'checked' : '' ?>><img src="img/<?= $k ?>.webp" alt="" width="640" height="400" loading="lazy"><span><?= $h($v) ?> <em>Seçili</em></span></label><?php endforeach; ?>
            </fieldset>
            <label class="check"><span class="switch"><input type="checkbox" name="design_switch" <?= $settings['design_switch'] ? 'checked' : '' ?>><span></span></span> Ziyaretçi sağ alttaki düğmeyle tasarımı değiştirebilsin</label>
            <div class="acts"><button type="submit" class="btn">Tasarımı kaydet</button> <a class="btn soft" href="../index.php?tasarim=cesur" target="_blank" rel="noopener">Cesur'u aç</a> <a class="btn soft" href="../index.php?tasarim=gezegen" target="_blank" rel="noopener">Gezegen'i aç</a></div>
          </form>

          <div class="set" data-anchor="set-foto">
            <h2 class="sec-h">Profil fotoğrafı</h2>
            <div class="photo-row">
              <div class="photo-prev" id="photo-prev" data-pos="<?= $h($settings['profile_pos']) ?>"><?php if ($photo): ?><img src="../<?= $h($photo) ?>" alt="Profil fotoğrafı"><?php else: ?><img class="ph-logo" src="../img/logo.svg" alt=""><?php endif; ?></div>
              <div class="form-stack">
                <p class="help">Hakkımda bölümünde görünür. Dik bir fotoğraf en iyi sonucu verir: en az 300 × 300 piksel, en fazla 8 MB.</p>
                <div class="acts"><label class="btn"><input type="file" id="photo-input" accept="image/jpeg,image/png,image/webp" class="vh"><i class="fa-solid fa-upload"></i><span id="photo-btn-label"><?= $photo ? 'Fotoğrafı değiştir' : 'Fotoğraf yükle' ?></span></label>
                <button type="button" class="btn danger" id="photo-del" <?= $photo ? '' : 'hidden' ?>>Kaldır</button></div>
                <div class="field"><label id="pos-l">Kadraj</label>
                  <div class="seg" id="photo-pos" role="group" aria-labelledby="pos-l"><?php foreach (['top' => 'Üst', 'center' => 'Orta', 'bottom' => 'Alt'] as $k => $v): ?><button type="button" data-pos="<?= $k ?>" class="<?= $settings['profile_pos'] === $k ? 'on' : '' ?>"><?= $v ?></button><?php endforeach; ?></div>
                  <small>Yüzün kesiliyorsa “Üst”ü seç.</small></div>
              </div>
            </div>
          </div>

          <form class="set" id="settings-form" data-anchor="set-bildirim">
            <h2 class="sec-h">Bildirimler</h2>
            <p class="help">Yeni mesaj, görüşme talebi ya da defter notu geldiğinde sana haber verir.</p>
            <label class="check"><span class="switch"><input type="checkbox" name="notify_enabled" <?= $settings['notify_enabled'] ? 'checked' : '' ?>><span></span></span> E-posta gönder</label>
            <div class="field"><label for="st-mail">Bildirim e-postası</label><input id="st-mail" name="notify_email" type="email" value="<?= $h($settings['notify_email']) ?>" placeholder="ad@ornek.com"></div>
            <?php if (!$mailReady): ?><p class="alert info">Bu sunucuda e-posta gönderimi kurulu değil, e-posta bildirimleri gitmez. Telegram bildirimi çalışır.</p><?php endif; ?>
            <label class="check"><span class="switch"><input type="checkbox" name="telegram_enabled" <?= $settings['telegram_enabled'] ? 'checked' : '' ?>><span></span></span> Telegram'dan bildir</label>
            <details class="tg-help"><summary>Telegram bildirimi nasıl kurulur?</summary>
              <ol><li>Telegram'da <b>@BotFather</b>'a <code>/newbot</code> yaz, bota bir ad ver. Verdiği <b>token</b>'ı aşağıya yapıştır.</li>
              <li>Oluşturduğun bota bir kez <code>/start</code> yaz.</li>
              <li><b>@userinfobot</b>'a herhangi bir mesaj at; sana söylediği <b>Id</b> numarası sohbet kimliğindir.</li>
              <li>Kaydet, sonra “Test mesajı gönder”e bas.</li></ol></details>
            <div class="grid2">
              <div class="field"><label for="st-tg-token">Bot token</label><input id="st-tg-token" name="telegram_token" value="<?= $h($settings['telegram_token']) ?>" placeholder="123456789:AA…" autocomplete="off" spellcheck="false"></div>
              <div class="field"><label for="st-tg-chat">Sohbet kimliği</label><input id="st-tg-chat" name="telegram_chat" value="<?= $h($settings['telegram_chat']) ?>" placeholder="123456789" autocomplete="off"></div>
            </div>
            <div class="field"><label for="st-url">Site adresi</label><input id="st-url" name="site_url" type="url" value="<?= $h($settings['site_url']) ?>" placeholder="https://egekavlak.online"><small>Paylaşım kartları ve site haritası bu adresi kullanır.</small></div>
            <div class="acts"><button type="submit" class="btn">Bildirimleri kaydet</button> <button type="button" class="btn soft" id="tg-test"><i class="fa-brands fa-telegram"></i>Test mesajı gönder</button></div>
          </form>

          <form class="set" id="meet-form" data-anchor="set-gorusme">
            <h2 class="sec-h">Görüşme saatleri</h2>
            <label class="check"><span class="switch"><input type="checkbox" name="meet_enabled" <?= $meet['enabled'] ? 'checked' : '' ?>><span></span></span> Sitede görüşme talebi al</label>
            <div class="field"><label id="days-l">Günler</label>
              <div class="day-pick" role="group" aria-labelledby="days-l"><?php foreach ([1 => 'Pzt', 2 => 'Sal', 3 => 'Çar', 4 => 'Per', 5 => 'Cum', 6 => 'Cmt', 7 => 'Paz'] as $n => $d): ?><label><input type="checkbox" name="meet_days" value="<?= $n ?>" <?= in_array($n, $meet['days'], true) ? 'checked' : '' ?>><span><?= $d ?></span></label><?php endforeach; ?></div></div>
            <div class="grid2">
              <div class="field"><label for="mt-start">Başlangıç</label><input id="mt-start" name="meet_start" type="time" value="<?= $h($meet['start']) ?>" required></div>
              <div class="field"><label for="mt-end">Bitiş</label><input id="mt-end" name="meet_end" type="time" value="<?= $h($meet['end']) ?>" required></div>
              <div class="field"><label for="mt-len">Görüşme süresi</label><select id="mt-len" name="meet_len"><?php foreach ([15, 20, 30, 45, 60] as $m): ?><option value="<?= $m ?>" <?= $meet['len'] === $m ? 'selected' : '' ?>><?= $m ?> dakika</option><?php endforeach; ?></select></div>
              <div class="field"><label for="mt-hor">Kaç gün ilerisi seçilebilsin</label><input id="mt-hor" name="meet_horizon" type="number" min="3" max="60" value="<?= (int)$meet['horizon'] ?>"></div>
            </div>
            <div class="field"><label for="mt-where">Nerede?</label><input id="mt-where" name="meet_where" maxlength="120" value="<?= $h($meet['where']) ?>" placeholder="Google Meet (bağlantı e-postayla gelir)"><small>Ziyaretçiye saat seçerken gösterilir. Saatler İstanbul saatine göredir; en erken <?= MEET_NOTICE_HOURS ?> saat sonrası seçilebilir.</small></div>
            <div><button type="submit" class="btn">Saatleri kaydet</button></div>
          </form>

          <form class="set" id="pw-form" data-anchor="set-guvenlik">
            <h2 class="sec-h">Şifre değiştir</h2>
            <input type="text" name="username" value="<?= $h($user) ?>" autocomplete="username" hidden>
            <div class="field"><label for="pw-cur">Mevcut şifre</label><input id="pw-cur" name="current" type="password" autocomplete="current-password" required></div>
            <div class="grid2">
              <div class="field"><label for="pw-new">Yeni şifre</label><input id="pw-new" name="new" type="password" autocomplete="new-password" minlength="8" required><small>En az 8 karakter.</small></div>
              <div class="field"><label for="pw-rep">Yeni şifre, tekrar</label><input id="pw-rep" name="repeat" type="password" autocomplete="new-password" minlength="8" required></div>
            </div>
            <div><button type="submit" class="btn">Şifreyi değiştir</button></div>
            <p class="help">Kullanıcı adın <b><?= $h($user) ?></b>. <?= ADMIN_TIMEOUT / 60 ?> dakika hiçbir şey yapmazsan oturum kapanır. 5 hatalı girişten sonra 60 saniye beklenir.</p>
          </form>

          <div class="set" data-anchor="set-yedek">
            <h2 class="sec-h">Yedek</h2>
            <p class="help">Projeler, mesajlar, yazılar ve CV tek dosyada iner. Yüklediğin fotoğraflar bu dosyada yoktur. Geri yüklemek için siteyi durdur, inen dosyayı <code>data/portfolio.sqlite</code> adıyla değiştir.</p>
            <div><a class="btn" href="../php/backup.php"><i class="fa-solid fa-download"></i>Yedeği indir</a></div>
          </div>
        </div>
      </div>
    </section>
  </main>
</div>

<!-- Telefon: alt çubuk -->
<nav class="dock" aria-label="Kısayollar">
  <button type="button" data-tab="overview"><i class="fa-solid fa-house"></i>Bakış</button>
  <button type="button" data-tab="messages"><i class="fa-solid fa-inbox"></i>Mesajlar<span class="count" data-count="messages" <?= $unread ? '' : 'hidden' ?>><?= $unread ?></span></button>
  <button type="button" data-tab="projects"><i class="fa-solid fa-layer-group"></i>Projeler</button>
  <button type="button" data-cmdk><i class="fa-solid fa-magnifying-glass"></i>Ara</button>
  <button type="button" id="menu-btn" aria-expanded="false" aria-controls="side"><i class="fa-solid fa-bars"></i>Menü</button>
</nav>

<!-- ══════════ PROJE ══════════ -->
<dialog class="sheet" id="project-modal" aria-labelledby="pm-title">
  <form id="project-form" method="dialog">
    <div class="modal-head"><h3 id="pm-title">Yeni proje</h3><button type="button" class="icon-btn" data-close aria-label="Kapat"><i class="fa-solid fa-xmark"></i></button></div>
    <div class="modal-body" tabindex="-1">
      <input type="hidden" name="id"><input type="hidden" name="sort_order">
      <div class="field"><label for="pf-title">Başlık</label><input id="pf-title" name="title" required minlength="2"></div>
      <div class="field"><label for="pf-desc">Açıklama</label><textarea id="pf-desc" name="description" rows="3" required minlength="5"></textarea></div>
      <div class="field"><label for="pf-bul">Neler yaptın?</label><textarea id="pf-bul" name="bullets" rows="4" placeholder="Tablo şemasını tasarladım"></textarea><small>Her satır bir madde olur.</small></div>
      <div class="field"><label>Ekran görüntüleri</label>
        <div class="img-manager" id="img-manager"></div>
        <small id="img-hint">İlk görsel kapak olur. JPG, PNG ya da WebP, en fazla 5 MB.</small>
      </div>
      <div class="field" data-md><div class="field-top"><label for="pf-content">Detay sayfası</label><button type="button" class="link" data-md-toggle>Önizle</button></div><textarea id="pf-content" name="content" class="md-area" placeholder="## Sorun&#10;Ne çözmek istedin?&#10;&#10;## Çözüm&#10;Nasıl yaptın, hangi kararları aldın?&#10;&#10;## Sonuç&#10;Ne öğrendin, ne işe yaradı?"></textarea><div class="md-view" hidden></div><small>Boş bırakırsan açıklama ve maddeler gösterilir. **kalın**, *italik*, ## başlık, - liste, [bağlantı](https://…)</small></div>
      <div class="grid2">
        <div class="field"><label for="pf-cat">Kategori</label><select id="pf-cat" name="category"><?php foreach (PROJECT_CATEGORIES as $k => $v): ?><option value="<?= $k ?>"><?= e($v) ?></option><?php endforeach; ?></select></div>
        <div class="field"><label for="pf-tags">Teknolojiler</label><input id="pf-tags" name="tags" placeholder="PHP, MySQL, JS"><small>Virgülle ayır.</small></div>
        <div class="field"><label for="pf-demo">Demo bağlantısı</label><input id="pf-demo" name="demo_url" placeholder="https://"></div>
        <div class="field"><label for="pf-gh">GitHub bağlantısı</label><input id="pf-gh" name="github_url" placeholder="https://github.com/…"></div>
        <div class="field"><label for="pf-slug">Sayfa adresi</label><input id="pf-slug" name="slug" placeholder="başlıktan üretilir"><small id="pf-slug-hint"></small></div>
        <div class="field"><label for="pf-emoji">Emoji</label><input id="pf-emoji" name="emoji" maxlength="4" placeholder="🖥️"><small>Görsel yokken panelde görünür.</small></div>
      </div>
      <label class="check"><span class="switch"><input type="checkbox" name="is_active" checked><span></span></span> Sitede göster</label>
    </div>
    <div class="modal-foot">
      <button type="button" class="btn danger" id="pm-delete" hidden>Sil</button>
      <span class="right"><span class="dirty-note" hidden>Kaydedilmedi</span><button type="button" class="btn soft" data-close>Vazgeç</button><button type="submit" class="btn" id="pm-save">Kaydet</button></span>
    </div>
  </form>
</dialog>

<!-- ══════════ DİĞER KAYITLAR ══════════ -->
<dialog class="sheet" id="entity-modal" aria-labelledby="em-title">
  <form id="entity-form" method="dialog">
    <div class="modal-head"><h3 id="em-title">Yeni</h3><button type="button" class="icon-btn" data-close aria-label="Kapat"><i class="fa-solid fa-xmark"></i></button></div>
    <div class="modal-body" id="em-body" tabindex="-1"></div>
    <div class="modal-foot">
      <button type="button" class="btn danger" id="em-delete" hidden>Sil</button>
      <span class="right"><span class="dirty-note" hidden>Kaydedilmedi</span><button type="button" class="btn soft" data-close>Vazgeç</button><button type="submit" class="btn" id="em-save">Kaydet</button></span>
    </div>
  </form>
</dialog>

<dialog class="cmdk" id="cmdk" aria-label="Ara"><input type="text" id="ck-in" placeholder="Bölüm, proje, mesaj ya da işlem ara" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="ck-list" aria-label="Ara"><ul id="ck-list" role="listbox"></ul></dialog>

<dialog class="confirm" id="confirm-modal" aria-labelledby="cf-title"><div><h3 id="cf-title">Emin misin?</h3><p id="cf-text"></p><div class="acts"><button type="button" class="btn soft" id="cf-no">Vazgeç</button><button type="button" class="btn danger" id="cf-yes">Sil</button></div></div></dialog>

<dialog class="confirm" id="auth-modal" aria-labelledby="au-title"><div><h3 id="au-title">Oturumun kapandı</h3><p>Yazdıkların bu sayfada duruyor. Yeni sekmede giriş yap, sonra buraya dönüp tekrar kaydet.</p><div class="acts"><button type="button" class="btn soft" id="au-back">Giriş yaptım</button><a class="btn" href="login.php" target="_blank" rel="noopener">Giriş yap</a></div></div></dialog>

<div class="toast" id="toast" role="status" aria-live="polite" popover="manual"></div>

<script id="boot" type="application/json"><?= json_encode($boot, $jsonFlags) ?></script>
<script src="../<?= asset('admin/admin.js') ?>"></script>
</body>
</html>
