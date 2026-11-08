<?php
/**
 * yazi.php?slug=… — tek blog yazısı
 */
require_once 'includes/layout.php';
require_once 'includes/markdown.php';

$slug = (string)($_GET['slug'] ?? '');
$db = tryDB();
$post = null;
if ($db && $slug !== '') {
    $s = $db->prepare('SELECT * FROM posts WHERE slug = ? AND is_published = 1');
    $s->execute([$slug]);
    $post = $s->fetch() ?: null;
}

if (!$post) {
    http_response_code(404);
    pageStart(['title' => 'Yazı bulunamadı · Ege Kavlak', 'path' => 'blog.php', 'active' => 'blog']);
    echo '<div class="card empty-state" style="margin-top:30px"><i class="fa-regular fa-file"></i><h1 style="font-size:28px;color:var(--ink)">Yazı bulunamadı</h1><p style="margin-top:16px"><a class="btn" href="blog.php">Tüm yazılar</a></p></div>';
    pageEnd();
    exit;
}

trackEvent('post_view', $post['slug']);
$minutes = max(1, (int)round(str_word_count(strip_tags($post['content'])) / 200));

pageStart([
    'title'       => $post['title'] . ' · Ege Kavlak',
    'description' => $post['excerpt'] ?: mdExcerpt($post['content']),
    'path'        => 'yazi.php?slug=' . rawurlencode($post['slug']),
    'type'        => 'article',
    'active'      => 'blog',
]);
?>
<div class="article">
  <nav class="crumbs" aria-label="Konum"><a href="index.php">Ana sayfa</a><i class="fa-solid fa-chevron-right" style="font-size:10px"></i><a href="blog.php">Blog</a></nav>
  <header class="article-head">
    <h1><?= e($post['title']) ?></h1>
    <div class="meta">
      <time datetime="<?= e(substr($post['created_at'], 0, 10)) ?>"><?= e(date('d.m.Y', strtotime($post['created_at']))) ?></time>
      <span><?= $minutes ?> dk okuma</span>
      <button type="button" class="btn soft sm" data-copy-link><i class="fa-solid fa-link"></i> Bağlantıyı kopyala</button>
    </div>
  </header>
  <article class="card prose"><?= md($post['content']) ?></article>
  <p style="margin-top:20px"><a class="btn soft" href="blog.php">← Tüm yazılar</a></p>
</div>
<?php pageEnd();
