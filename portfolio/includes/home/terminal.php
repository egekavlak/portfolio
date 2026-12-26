<div class="term">
  <div class="term-out" id="term-out" role="log" aria-label="Terminal"><div class="cmd"><?= $L === 'en' ? 'whoami' : 'ben' ?></div><div><?= te('Ege. Haliç Üniversitesi, Yazılım Mühendisliği. Kod yazar, bavul toplar, etkinlik kurar.') ?></div></div>
  <form class="term-form" id="term-form"><label for="term-in">ege@dünya:~$</label><input id="term-in" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="60" placeholder="<?= te('yardım') ?>"></form>
</div>
<div class="keys" role="group" aria-label="<?= te('Hazır komutlar') ?>">
  <?php foreach ($L === 'en' ? ['help', 'git log', 'cat eventas', 'plane', 'spin', 'confetti', 'night', 'sudo'] : ['yardım', 'git log', 'cat eventas', 'uçak', 'çevir', 'konfeti', 'gece', 'sudo'] as $c): ?><button type="button" data-cmd="<?= $c ?>"><?= $c ?></button><?php endforeach; ?>
</div>
