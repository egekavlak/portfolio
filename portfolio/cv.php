<?php
/**
 * cv.php — Online CV
 * Admin panelindeki CV bilgileri + sitedeki aktif projelerden otomatik oluşturulur.
 *   cv.php            → tarayıcıda önizleme
 *   cv.php?download=1 → açılır açılmaz PDF olarak indirir
 *   cv.php?embed=1    → ana sayfadaki popup içinde (araç çubuğu olmadan)
 */
require_once __DIR__ . '/includes/cv_data.php';

$cv      = cvLoad();
$embed   = isset($_GET['embed']);
$d       = $cv['data'];
$e       = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
$host    = fn($url) => preg_replace('#^https?://(www\.)?#', '', rtrim($url, '/'));

$education  = cvParseEntries($d['education']);
$experience = cvParseEntries($d['experience']);
$projects   = cvParseEntries($d['projects']);
$activities = cvParseEntries($d['activities']);
$skills     = cvParsePairs($d['skills']);
$languages  = cvParsePairs($d['languages']);
$extra      = cvParseLines($d['extra']);

// Sitedeki projeleri ekle (CV'de aynı başlıkla zaten yazılmış olanları atla)
if ($d['include_site_projects']) {
    $known = array_map(fn($p) => mb_strtolower($p['title']), $projects);
    foreach (cvSiteProjects() as $p) {
        if (in_array(mb_strtolower($p['title']), $known, true)) continue;
        $link = $p['github_url'] && $p['github_url'] !== '#' ? $p['github_url']
              : ($p['demo_url'] && $p['demo_url'] !== '#' ? $p['demo_url'] : '');
        $projects[] = [
            'title'    => $p['title'],
            'subtitle' => $p['tags'] ? str_replace(',', ', ', $p['tags']) : '',
            'place'    => '',
            'date'     => '',
            'link'     => $link,
            'bullets'  => [$p['description']],
        ];
    }
}

$fileName = 'CV_' . preg_replace('/[^A-Za-z0-9]+/', '_',
    strtr($d['name'], ['ğ'=>'g','Ğ'=>'G','ü'=>'u','Ü'=>'U','ş'=>'s','Ş'=>'S','ı'=>'i','İ'=>'I','ö'=>'o','Ö'=>'O','ç'=>'c','Ç'=>'C'])) . '.pdf';

function renderEntries(array $entries, callable $e): void {
    foreach ($entries as $it): ?>
      <div class="entry">
        <div class="entry-head">
          <div>
            <h3><?= $e($it['title']) ?><?php if (!empty($it['link'])): ?> <a class="entry-link" href="<?= $e($it['link']) ?>" target="_blank" rel="noopener">↗</a><?php endif; ?></h3>
            <?php if ($it['subtitle']): ?><div class="entry-sub"><?= $e($it['subtitle']) ?></div><?php endif; ?>
          </div>
          <?php if ($it['date'] || $it['place']): ?>
          <div class="entry-meta">
            <?php if ($it['date']): ?><span><?= $e($it['date']) ?></span><?php endif; ?>
            <?php if ($it['place']): ?><span><?= $e($it['place']) ?></span><?php endif; ?>
          </div>
          <?php endif; ?>
        </div>
        <?php if ($it['bullets']): ?>
        <ul><?php foreach ($it['bullets'] as $b): ?><li><?= $e($b) ?></li><?php endforeach; ?></ul>
        <?php endif; ?>
      </div>
    <?php endforeach;
}
?><!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title><?= $e($d['name']) ?> — CV</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" />
  <style>
    :root { --ink:#16161d; --muted:#5e5e6b; --line:#e3e3ea; --accent:#4f46e5; --bg:#eceef3; }
    * { box-sizing:border-box; margin:0; padding:0; }
    body { background:var(--bg); color:var(--ink); font-family:'Inter',system-ui,sans-serif; font-size:13px; line-height:1.55; -webkit-font-smoothing:antialiased; }
    a { color:inherit; }

    /* Araç çubuğu */
    .toolbar { position:sticky; top:0; z-index:10; display:flex; gap:.5rem; align-items:center; justify-content:space-between; flex-wrap:wrap; padding:.75rem 16px; background:rgba(22,22,29,.92); backdrop-filter:blur(10px); color:#fff; }
    .toolbar .left { display:flex; gap:.75rem; align-items:center; font-size:12px; color:#b9b9c6; }
    .toolbar .actions { display:flex; gap:.5rem; }
    .tbtn { display:inline-flex; align-items:center; gap:.4rem; padding:.5rem .95rem; border-radius:999px; border:1px solid rgba(255,255,255,.18); background:transparent; color:#fff; font:600 12.5px 'Inter',sans-serif; text-decoration:none; cursor:pointer; }
    .tbtn:hover { background:rgba(255,255,255,.08); }
    .tbtn.primary { background:#fff; color:#16161d; border-color:#fff; }
    .tbtn.primary:hover { background:#e7e7ee; }
    .tbtn[disabled] { opacity:.6; cursor:progress; }

    /* A4 sayfa */
    .sheet { width:210mm; max-width:calc(100% - 32px); min-height:297mm; margin:24px auto 48px; background:#fff; padding:18mm 17mm; box-shadow:0 10px 40px rgba(20,20,40,.12); }
    header.cv-head { padding-bottom:14px; border-bottom:2px solid var(--ink); margin-bottom:6px; }
    .cv-head h1 { font-size:28px; font-weight:800; letter-spacing:-.02em; text-transform:uppercase; line-height:1.1; }
    .cv-head .role { color:var(--accent); font-weight:600; font-size:14px; margin-top:4px; }
    .contact { display:flex; flex-wrap:wrap; gap:4px 16px; margin-top:10px; color:var(--muted); font-size:12px; }
    .contact a { text-decoration:none; }
    .contact a:hover { color:var(--accent); }

    section.cv-sec { padding:12px 0 4px; break-inside:avoid-page; }
    .cv-sec h2 { font-size:11.5px; font-weight:700; letter-spacing:.14em; text-transform:uppercase; color:var(--accent); margin-bottom:8px; display:flex; align-items:center; gap:10px; }
    .cv-sec h2::after { content:""; flex:1; height:1px; background:var(--line); }
    .cv-sec p { color:#2c2c36; }

    .entry { margin-bottom:10px; break-inside:avoid; }
    .entry-head { display:flex; justify-content:space-between; gap:12px; align-items:baseline; }
    .entry h3 { font-size:13.5px; font-weight:700; }
    .entry-link { color:var(--accent); text-decoration:none; font-weight:600; }
    .entry-sub { font-weight:500; color:#33333d; font-size:12.5px; }
    .entry-meta { text-align:right; color:var(--muted); font-size:11.5px; white-space:nowrap; display:flex; flex-direction:column; }
    .entry ul, ul.plain { margin:4px 0 0 16px; color:#2c2c36; }
    .entry li, ul.plain li { margin:1px 0; }

    .pairs { display:grid; grid-template-columns:max-content 1fr; gap:3px 14px; }
    .pairs dt { font-weight:600; }
    .pairs dd { color:#2c2c36; }
    .two-col { display:grid; grid-template-columns:1fr 1fr; gap:0 28px; }

    .stamp { margin-top:18px; font-size:10.5px; color:#9a9aa8; text-align:right; }

    @media (max-width:720px) {
      .sheet { padding:24px 18px; min-height:0; margin:16px auto 32px; }
      .entry-head { flex-direction:column; gap:0; }
      .entry-meta { text-align:left; flex-direction:row; gap:8px; }
      .two-col { grid-template-columns:1fr; }
      .cv-head h1 { font-size:22px; }
    }

    /* Popup içinde */
    body.embed .sheet { margin:20px auto; }
    @media (max-width:720px) { body.embed .sheet { margin:12px auto; max-width:calc(100% - 24px); } }

    /* PDF oluşturulurken / yazdırırken */
    body.exporting .sheet { margin:0; box-shadow:none; max-width:none; width:210mm; min-height:0; }
    @page { size:A4; margin:0; }
    @media print {
      body { background:#fff; }
      .toolbar { display:none; }
      .sheet { margin:0; box-shadow:none; width:auto; max-width:none; min-height:0; }
      .stamp { display:none; }
    }
  </style>
</head>
<body<?= $embed ? ' class="embed"' : '' ?>>

  <?php if (!$embed): ?>
  <div class="toolbar">
    <div class="left">
      <a class="tbtn" href="index.php">← Siteye dön</a>
      <?php if ($cv['updated_at']): ?><span>Son güncelleme: <?= date('d.m.Y', strtotime($cv['updated_at'])) ?></span><?php endif; ?>
    </div>
    <div class="actions">
      <button class="tbtn" type="button" onclick="window.print()">Yazdır</button>
      <button class="tbtn primary" type="button" id="dl-btn">PDF indir ↓</button>
    </div>
  </div>
  <?php endif; ?>

  <article class="sheet" id="cv">
    <header class="cv-head">
      <h1><?= $e($d['name']) ?></h1>
      <?php if ($d['title']): ?><div class="role"><?= $e($d['title']) ?></div><?php endif; ?>
      <div class="contact">
        <?php if ($d['location']): ?><span><?= $e($d['location']) ?></span><?php endif; ?>
        <?php if ($d['phone']): ?><a href="tel:<?= $e(preg_replace('/\s+/', '', $d['phone'])) ?>"><?= $e($d['phone']) ?></a><?php endif; ?>
        <?php if ($d['email']): ?><a href="mailto:<?= $e($d['email']) ?>"><?= $e($d['email']) ?></a><?php endif; ?>
        <?php if ($d['linkedin']): ?><a href="<?= $e($d['linkedin']) ?>" target="_blank" rel="noopener"><?= $e($host($d['linkedin'])) ?></a><?php endif; ?>
        <?php if ($d['github']): ?><a href="<?= $e($d['github']) ?>" target="_blank" rel="noopener"><?= $e($host($d['github'])) ?></a><?php endif; ?>
        <?php if ($d['website']): ?><a href="<?= $e($d['website']) ?>" target="_blank" rel="noopener"><?= $e($host($d['website'])) ?></a><?php endif; ?>
      </div>
    </header>

    <?php if ($d['summary']): ?>
    <section class="cv-sec"><h2>Profil</h2><p><?= nl2br($e($d['summary'])) ?></p></section>
    <?php endif; ?>

    <?php if ($education): ?>
    <section class="cv-sec"><h2>Eğitim</h2><?php renderEntries($education, $e); ?></section>
    <?php endif; ?>

    <?php if ($experience): ?>
    <section class="cv-sec"><h2>Deneyim</h2><?php renderEntries($experience, $e); ?></section>
    <?php endif; ?>

    <?php if ($projects): ?>
    <section class="cv-sec"><h2>Projeler</h2><?php renderEntries($projects, $e); ?></section>
    <?php endif; ?>

    <?php if ($skills): ?>
    <section class="cv-sec"><h2>Teknik Yetenekler</h2>
      <dl class="pairs"><?php foreach ($skills as $s): ?><dt><?= $e($s['label']) ?></dt><dd><?= $e($s['value']) ?></dd><?php endforeach; ?></dl>
    </section>
    <?php endif; ?>

    <?php if ($activities): ?>
    <section class="cv-sec"><h2>Kulüp ve Aktiviteler</h2><?php renderEntries($activities, $e); ?></section>
    <?php endif; ?>

    <div class="two-col">
      <?php if ($languages): ?>
      <section class="cv-sec"><h2>Diller</h2>
        <dl class="pairs"><?php foreach ($languages as $l): ?><dt><?= $e($l['label']) ?></dt><dd><?= $e($l['value']) ?></dd><?php endforeach; ?></dl>
      </section>
      <?php endif; ?>
      <?php if ($extra): ?>
      <section class="cv-sec"><h2>Ek Bilgiler</h2>
        <ul class="plain"><?php foreach ($extra as $x): ?><li><?= $e($x) ?></li><?php endforeach; ?></ul>
      </section>
      <?php endif; ?>
    </div>

    <div class="stamp" data-html2canvas-ignore>Bu CV portfolyo sitesindeki güncel bilgilerden otomatik oluşturulmuştur.</div>
  </article>

  <script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js"></script>
  <script>
    const btn = document.getElementById('dl-btn');
    const fileName = <?= json_encode($fileName) ?>;

    // Ana sayfadaki popup da bu fonksiyonu çağırır (iframe.contentWindow.downloadPdf)
    async function downloadPdf() {
      if (typeof html2pdf === 'undefined') { window.print(); return; }
      if (btn) { btn.disabled = true; btn.textContent = 'Hazırlanıyor…'; }
      document.body.classList.add('exporting');
      try {
        await html2pdf().set({
          margin: 0,
          filename: fileName,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          pagebreak: { mode: ['css', 'legacy'], avoid: ['.entry', '.cv-sec h2'] },
        }).from(document.getElementById('cv')).save();
      } finally {
        document.body.classList.remove('exporting');
        if (btn) { btn.disabled = false; btn.textContent = 'PDF indir ↓'; }
      }
    }
    if (btn) btn.addEventListener('click', downloadPdf);

    // cv.php?download=1 ile gelindiyse otomatik indir
    if (new URLSearchParams(location.search).get('download') === '1') {
      (document.fonts ? document.fonts.ready : Promise.resolve()).then(downloadPdf);
    }
  </script>
</body>
</html>
