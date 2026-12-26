<?php
/**
 * includes/home/cesur.php — "Cesur" tasarımının üst kısmı
 * Dev E-G-E harfleri: Ekran, Gezi, Etkinlik. Sahne: js/cesur.js
 */
$en = $L === 'en';
$big = $en ? ['Engineering', 'Getaways', 'Events'] : ['Ekran', 'Gezi', 'Etkinlik'];
?>
<div class="journey" id="journey">
  <?php foreach ([['kod', 0], ['gezi', 1], ['etkinlik', 2]] as [$id, $i]): ?>
    <a class="pin" href="#<?= $id ?>" data-letter="<?= $i ?>"><?= $big[$i] ?></a>
  <?php endforeach; ?>

  <section class="stop" id="hero" data-stop="hero">
    <div class="wide"><div class="panel">
      <h1>Ege Kavlak</h1>
      <p class="lead"><?= te('Yazılım mühendisliği son sınıf öğrencisiyim. Adımın üç harfi beni anlatmaya yetiyor: ekran, gezi, etkinlik.') ?></p>
      <div class="acts">
        <a href="#kod" class="btn"><?= te('İlk harfe gir') ?></a>
        <a href="#projects" class="btn alt"><?= te('Projeler') ?></a>
      </div>
    </div></div>
  </section>

  <section class="stop" id="kod" data-stop="kod">
    <div class="wide"><div class="panel">
      <h2><?= $big[0] ?></h2>
      <p class="lead"><?= te('React Native ile mobil, Python ile yapay zekâ ve güvenlik, PHP ve JavaScript ile web. Terminal çalışıyor, bir komut dene.') ?></p>
      <?php require __DIR__ . '/terminal.php'; ?>
    </div></div>
  </section>

  <section class="stop" id="gezi" data-stop="gezi">
    <span class="mark" id="amerika"></span>
    <div class="wide"><div class="panel">
      <h2><?= $big[1] ?></h2>
      <p class="lead"><?= te('Yeni yer görmeyi yeni teknoloji öğrenmek kadar seviyorum. Pano doldukça güncelleniyor.') ?></p>
      <!-- Kalkış panosu: js/world.js harfleri çevirerek yazar -->
      <div class="board" id="board" role="table" aria-label="<?= te('Gezi') ?>">
        <?php foreach ($trips as $tr): ?>
          <div class="board-row" role="row"<?= $tr['note'] ? ' title="' . te($tr['note']) . '"' : '' ?>>
            <b role="cell" data-flap><?= te($tr['place']) ?></b>
            <span role="cell" data-flap><?= e(worldDate($tr['visited_on']) ?: '–') ?></span>
            <em role="cell"><?= te(TRIP_KINDS[$tr['kind']] ?? '') ?></em>
          </div>
        <?php endforeach; ?>
        <a class="board-row next" role="row" href="#guestbook"><b role="cell" data-flap>?</b><span role="cell"></span><em role="cell"><?= te('Sıradaki durağı sen yaz') ?></em></a>
      </div>
    </div></div>
  </section>

  <section class="stop" id="etkinlik" data-stop="sahne">
    <div class="wide"><div class="panel">
      <h2><?= $big[2] ?></h2>
      <p class="lead"><?= te('Etkinliklerde hem kalabalığın içindeyim hem de kuran ekipte. Bu merak, etkinlik ekipleri için bir uygulamaya bile dönüştü.') ?></p>
      <!-- Festival afişi gibi: her etkinlik bir satır -->
      <div class="lineup" tabindex="0" role="group" aria-label="<?= te('Etkinlikler') ?>">
        <?php foreach ($gigs as $g): $tag = $g['url'] ? 'a' : 'div'; ?>
          <<?= $tag ?> class="act <?= e($g['role']) ?>"<?= $g['url'] ? ' href="' . e($g['url']) . '" target="_blank" rel="noopener"' : '' ?>>
            <b><?= te($g['title']) ?></b>
            <span><strong><?= te(GIG_ROLES[$g['role']] ?? '') ?></strong><?php $meta = implode(', ', array_filter([$g['place'], worldDate($g['held_on'])])); if ($meta): ?> <?= e($meta) ?><?php endif; ?></span>
            <p><?= te((string)$g['note']) ?></p>
          </<?= $tag ?>>
        <?php endforeach; ?>
        <a class="act invite" href="#contact"><b><?= te('Senin etkinliğin') ?></b><span><?= te('Birlikte bir şey kuralım, bana yaz.') ?></span></a>
      </div>
    </div></div>
  </section>
</div>
