<?php
/**
 * includes/home/gezegen.php — "Gezegen" tasarımının üst kısmı
 * Tek gün, tek gezegen: her [data-stop] bir durak. Sahne: js/planet.js
 */
?>
<div class="journey" id="journey">
  <nav class="rail" aria-label="<?= te('Duraklar') ?>">
    <span class="rail-clock" id="scene-clock" aria-hidden="true">06:24</span>
    <a href="#hero" data-for="hero"><?= te('Kalkış') ?></a>
    <a href="#kod" data-for="kod"><?= te('Kod') ?></a>
    <a href="#gezi" data-for="istanbul">İstanbul</a>
    <a href="#amerika" data-for="amerika"><?= te('Amerika') ?></a>
    <a href="#etkinlik" data-for="sahne"><?= te('Sahne') ?></a>
  </nav>

  <section class="stop" id="hero" data-stop="hero">
    <div class="wide"><div class="panel">
      <h1>Ege Kavlak</h1>
      <p class="lead"><?= te('Yazılım mühendisliği son sınıf öğrencisiyim. Kod yazar, gezer, etkinlik kurarım. Burası benim küçük gezegenim.') ?></p>
      <div class="acts">
        <a href="#kod" class="btn"><?= te('Tura başla') ?></a>
        <a href="#projects" class="btn alt"><?= te('Projeler') ?></a>
      </div>
      <p class="hint"><?= te('Gezegeni tutup çevirebilirsin.') ?></p>
    </div></div>
  </section>

  <section class="stop" id="kod" data-stop="kod">
    <div class="wide"><div class="panel">
      <h2><?= te('Sabah: masanın başı') ?></h2>
      <p class="lead"><?= te('React Native ile mobil, Python ile yapay zekâ ve güvenlik, PHP ve JavaScript ile web. Terminal çalışıyor, bir komut dene.') ?></p>
      <?php require __DIR__ . '/terminal.php'; ?>
    </div></div>
  </section>

  <section class="stop" id="gezi">
    <span class="mark" data-stop="istanbul"></span>
    <span class="mark" id="amerika" data-stop="amerika"></span>
    <div class="hold"><div class="wide"><div class="panel">
      <h2><?= te('İkindi: bavul yarı toplu') ?></h2>
      <p class="lead"><?= te('Yeni yer görmeyi yeni teknoloji öğrenmek kadar seviyorum. Damgalar birikiyor.') ?></p>
      <div class="passport"><div class="pp">
        <div class="pp-id">
          <img src="<?= e($photo !== '' ? $photo : 'img/logo.svg') ?>" alt="" loading="lazy" style="object-position:<?= $photoPos ?>">
          <div><b>Ege Kavlak</b><?= te('Çıkış noktası: İstanbul') ?></div>
        </div>
        <div class="pp-page">
          <?php foreach ($trips as $i => $tr): ?>
            <div class="stamp" data-i="<?= $i ?>"<?= $tr['note'] ? ' title="' . te($tr['note']) . '"' : '' ?>><small><?= te(TRIP_KINDS[$tr['kind']] ?? '') ?></small><b><?= te($tr['place']) ?></b><small><?= e(implode(', ', array_filter([t($tr['country']), worldDate($tr['visited_on'])]))) ?></small></div>
          <?php endforeach; ?>
          <a class="stamp next" href="#guestbook"><?= te('Sıradaki durak? Deftere yaz') ?></a>
        </div>
        <div class="pp-code" aria-hidden="true">while (bilet) { git(); öğren(); dön(); }</div>
      </div></div>
    </div></div></div>
  </section>

  <section class="stop" id="etkinlik" data-stop="sahne">
    <div class="wide"><div class="panel">
      <h2><?= te('Gece: sahnenin iki tarafı') ?></h2>
      <p class="lead"><?= te('Etkinliklerde hem kalabalığın içindeyim hem de kuran ekipte. Bu merak, etkinlik ekipleri için bir uygulamaya bile dönüştü.') ?></p>
      <div class="passes" tabindex="0" role="group" aria-label="<?= te('Etkinlikler') ?>">
        <?php foreach ($gigs as $g): $tag = $g['url'] ? 'a' : 'div'; ?>
          <<?= $tag ?> class="pass <?= e($g['role']) ?>"<?= $g['url'] ? ' href="' . e($g['url']) . '" target="_blank" rel="noopener"' : '' ?>>
            <div class="pass-in"><div class="pass-role"><?= te(GIG_ROLES[$g['role']] ?? '') ?></div>
            <div class="pass-body"><b><?= te($g['title']) ?></b><p><?= te((string)$g['note']) ?></p><small><?= e(implode(', ', array_filter([$g['place'], worldDate($g['held_on'])]))) ?></small></div></div>
          </<?= $tag ?>>
        <?php endforeach; ?>
        <a class="pass invite" href="#contact"><div class="pass-in"><b><?= te('Bu kart senin etkinliğin') ?></b><?= te('Birlikte bir şey kuralım, bana yaz.') ?></div></a>
      </div>
    </div></div>
  </section>
</div>
