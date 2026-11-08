<?php
/**
 * defter.php — ziyaretçi defteri: onaylanmış tüm notlar + not bırakma formu
 */
require_once 'includes/layout.php';

$db = tryDB();
$notes = $db ? $db->query('SELECT name, message, created_at FROM guestbook WHERE is_approved = 1 ORDER BY created_at DESC LIMIT 300')->fetchAll() : [];
trackEvent('pageview', 'defter');

pageStart([
    'title'       => t('Ziyaretçi defteri') . ' · Ege Kavlak',
    'description' => t('Siteye uğrayanların bıraktığı notlar. Sen de bir not bırak.'),
    'path'        => 'defter.php',
]);
?>
<header class="blog-head">
  <h1><?= te('Ziyaretçi') ?> <span class="serif"><?= te('defteri') ?></span></h1>
  <p><?= te('Geçerken bir not bırak: bir fikir, bir öneri ya da sadece bir merhaba.') ?> <?= count($notes) ? '· ' . count($notes) . ' ' . te('not') : '' ?></p>
</header>

<section id="guestbook" style="margin-top:20px">
  <div class="gb-grid">
    <form class="card gb-form" id="gb-form" novalidate>
      <div class="hp" aria-hidden="true"><label for="gb-website"><?= te('Bu alanı boş bırak') ?></label><input type="text" id="gb-website" name="website" tabindex="-1" autocomplete="off"></div>
      <div class="inp"><label for="gb-name"><?= te('Adın') ?></label><input id="gb-name" name="name" maxlength="80" placeholder="<?= te('Adın ya da takma adın') ?>" autocomplete="given-name"></div>
      <div class="inp"><label for="gb-msg"><?= te('Notun') ?> <span class="gb-left mono" id="gb-left">500</span></label><textarea id="gb-msg" name="message" rows="3" maxlength="500" placeholder="<?= te('Siteyi beğendin mi? Aklına gelen bir şey var mı?') ?>"></textarea></div>
      <div class="gb-status" id="gb-status" role="status"></div>
      <div class="form-foot"><span class="mu" style="font-size:12.5px"><?= te('Notlar onaylandıktan sonra görünür.') ?></span><button type="submit" class="btn" id="gb-send"><?= te('Not bırak') ?> <i class="fa-solid fa-feather-pointed"></i></button></div>
    </form>
    <?php if (!$notes): ?>
      <div class="card gb-note gb-empty"><blockquote><?= te('Defter henüz boş. İlk notu sen bırak!') ?></blockquote><figcaption><b>Ege</b></figcaption></div>
    <?php endif; ?>
    <?php foreach ($notes as $i => $n): ?>
      <figure class="card gb-note" style="--tilt:<?= [-1.2, .8, -.5, 1.1, -.9, .6][$i % 6] ?>deg">
        <blockquote><?= nl2br(e($n['message'])) ?></blockquote>
        <figcaption><b><?= e($n['name']) ?></b><time datetime="<?= e(substr($n['created_at'], 0, 10)) ?>"><?= e(date('d.m.Y', strtotime($n['created_at']))) ?></time></figcaption>
      </figure>
    <?php endforeach; ?>
  </div>
</section>
<script src="js/guestbook.js" defer></script>
<?php pageEnd();
