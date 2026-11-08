<?php
/**
 * proje.php?slug=… — proje detay sayfası
 * Galeri, detaylı anlatım (Markdown), maddeler, teknolojiler, önceki/sonraki proje.
 */
require_once 'includes/layout.php';
require_once 'includes/markdown.php';

$slug = (string)($_GET['slug'] ?? '');
$db = tryDB();
$p = null;
if ($db && $slug !== '') {
    $s = $db->prepare('SELECT * FROM projects WHERE slug = ? AND is_active = 1');
    $s->execute([$slug]);
    $p = $s->fetch() ?: null;
}

if (!$p) {
    http_response_code(404);
    pageStart(['title' => 'Proje bulunamadı · Ege Kavlak', 'path' => 'proje.php']);
    echo '<div class="card empty-state" style="margin-top:30px"><i class="fa-regular fa-folder-open"></i><h1 style="font-size:28px;color:var(--ink)">Proje bulunamadı</h1><p>Bu proje kaldırılmış ya da gizlenmiş olabilir.</p><p style="margin-top:16px"><a class="btn" href="index.php#projects">Tüm projeler</a></p></div>';
    pageEnd();
    exit;
}

trackEvent('project_view', $p['slug']);

$images  = projectImages($db, (int)$p['id']);
$bullets = splitBullets($p['bullets'] ?? '');
$tags    = array_filter(array_map('trim', explode(',', (string)$p['tags'])));
$cats    = ['frontend' => 'Frontend', 'fullstack' => 'Full-Stack', 'php' => 'PHP / MySQL'];

// Önceki / sonraki (ana sayfadaki sıraya göre)
$all = $db->query('SELECT slug, title FROM projects WHERE is_active = 1 ORDER BY sort_order ASC, created_at DESC')->fetchAll();
$idx = array_search($p['slug'], array_column($all, 'slug'), true);
$prev = $idx > 0 ? $all[$idx - 1] : null;
$next = $idx !== false && $idx < count($all) - 1 ? $all[$idx + 1] : null;

pageStart([
    'title'       => $p['title'] . ' · Ege Kavlak',
    'description' => mdExcerpt($p['description'] . ' ' . ($p['content'] ?? '')),
    'path'        => 'proje.php?slug=' . rawurlencode($p['slug']),
    'image'       => $images[0]['path'] ?? 'img/og.png',
    'type'        => 'article',
    'active'      => 'projects',
]);
?>
<nav class="crumbs" aria-label="Konum"><a href="index.php">Ana sayfa</a><i class="fa-solid fa-chevron-right" style="font-size:10px"></i><a href="index.php#projects">Projeler</a><i class="fa-solid fa-chevron-right" style="font-size:10px"></i><span><?= e($p['title']) ?></span></nav>

<section class="p-hero">
  <div class="card info">
    <div class="meta"><span class="chip"><?= e($cats[$p['category']] ?? $p['category']) ?></span><span class="chip mono"><?= e(date('Y', strtotime($p['created_at']))) ?></span></div>
    <h1><?= e($p['title']) ?></h1>
    <p class="lead"><?= e($p['description']) ?></p>
    <div class="stk"><?php foreach ($tags as $t): ?><span><?= e($t) ?></span><?php endforeach; ?></div>
    <div class="acts">
      <?php if ($p['demo_url'] !== '' && $p['demo_url'] !== '#'): ?><a class="btn" href="<?= e($p['demo_url']) ?>"<?= preg_match('~^https?://~', $p['demo_url']) ? ' target="_blank" rel="noopener"' : '' ?>>Canlı demo <i class="fa-solid fa-arrow-up-right-from-square"></i></a><?php endif; ?>
      <?php if ($p['github_url'] !== '' && $p['github_url'] !== '#'): ?><a class="btn soft" href="<?= e($p['github_url']) ?>" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i> Kaynak kod</a><?php endif; ?>
    </div>
  </div>
  <div class="card gallery">
    <div class="big" style="background:<?= projectTint($p['title']) ?>">
      <?php if ($images): ?><img id="gallery-main" src="<?= e($images[0]['path']) ?>" alt="<?= e($p['title']) ?> ekran görüntüsü"><?php else: ?><span aria-hidden="true"><?= e($p['emoji'] ?: '🖥️') ?></span><?php endif; ?>
    </div>
    <?php if (count($images) > 1): ?>
      <div class="thumbs"><?php foreach ($images as $i => $img): ?><button type="button" class="<?= $i ? '' : 'on' ?>" data-shot="<?= e($img['path']) ?>" aria-label="<?= $i + 1 ?>. görsel"><img src="<?= e($img['path']) ?>" alt="" loading="lazy"></button><?php endforeach; ?></div>
    <?php endif; ?>
  </div>
</section>

<section class="p-body">
  <article class="card prose">
    <?php if (trim((string)$p['content']) !== ''): ?>
      <?= md($p['content']) ?>
    <?php else: ?>
      <h2>Proje hakkında</h2>
      <p><?= e($p['description']) ?></p>
      <?php if ($bullets): ?><ul><?php foreach ($bullets as $b): ?><li><?= e($b) ?></li><?php endforeach; ?></ul><?php endif; ?>
    <?php endif; ?>
  </article>
  <aside class="p-side">
    <?php if ($bullets): ?>
      <div class="card"><span class="lab">Neler yaptım</span><ul><?php foreach ($bullets as $b): ?><li><?= e($b) ?></li><?php endforeach; ?></ul></div>
    <?php endif; ?>
    <div class="card interest"><span class="lab">Benzer bir şey mi lazım?</span><p>Bu proje hakkında soru sormak ya da birlikte çalışmak için yaz.</p><a class="btn lime sm" href="index.php#contact" style="align-self:flex-start">İletişime geç</a></div>
  </aside>
</section>

<?php if ($prev || $next): ?>
<nav class="p-nav" aria-label="Diğer projeler">
  <?php if ($prev): ?><a class="card" href="proje.php?slug=<?= e(rawurlencode($prev['slug'])) ?>"><span class="lab">← Önceki proje</span><b><?= e($prev['title']) ?></b></a><?php else: ?><span></span><?php endif; ?>
  <?php if ($next): ?><a class="card" href="proje.php?slug=<?= e(rawurlencode($next['slug'])) ?>"><span class="lab">Sonraki proje →</span><b><?= e($next['title']) ?></b></a><?php endif; ?>
</nav>
<?php endif; ?>
<?php pageEnd();
