<?php
/**
 * blog.php — yayındaki yazıların listesi
 */
require_once 'includes/layout.php';
require_once 'includes/markdown.php';

$db = tryDB();
$posts = $db ? $db->query('SELECT title, slug, excerpt, content, created_at FROM posts WHERE is_published = 1 ORDER BY created_at DESC')->fetchAll() : [];
trackEvent('pageview', 'blog');

pageStart([
    'title'       => 'Blog · Ege Kavlak',
    'description' => 'Ege Kavlak\'ın yazılım, web geliştirme ve öğrendikleri üzerine notları.',
    'path'        => 'blog.php',
    'active'      => 'blog',
]);
?>
<header class="blog-head">
  <h1>Notlar &amp; <span class="serif">yazılar</span></h1>
  <p>Öğrendiklerim, projelerden çıkan dersler ve küçük rehberler.</p>
</header>

<?php if (!$posts): ?>
  <div class="card empty-state" style="margin-top:20px"><i class="fa-regular fa-pen-to-square"></i><p>Henüz yazı yok. İlk yazı yakında.</p></div>
<?php else: ?>
  <div class="posts">
    <?php foreach ($posts as $i => $post): ?>
      <a class="card post-card<?= $i === 0 && count($posts) > 2 ? ' feature' : '' ?>" href="yazi.php?slug=<?= e(rawurlencode($post['slug'])) ?>">
        <time datetime="<?= e(substr($post['created_at'], 0, 10)) ?>"><?= e(date('d.m.Y', strtotime($post['created_at']))) ?> · <?= max(1, (int)round(str_word_count(strip_tags($post['content'])) / 200)) ?> dk okuma</time>
        <h2><?= e($post['title']) ?></h2>
        <p><?= e($post['excerpt'] ?: mdExcerpt($post['content'], 150)) ?></p>
        <span class="more">Oku →</span>
      </a>
    <?php endforeach; ?>
  </div>
<?php endif; ?>
<?php pageEnd();
