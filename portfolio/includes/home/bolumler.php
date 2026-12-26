<?php
/**
 * includes/home/bolumler.php — iki tasarımın ortak bölümleri
 * Hakkımda, projeler, teknolojiler, araçlar, CV maker, yazılar, defter ve iletişim.
 * Görünüm: css/world.css (gezegen) + css/cesur.css (cesur tasarımda üstüne yüklenir)
 */
?>
<div class="ground">
<main>

<section id="projects" class="sect">
  <div class="wide sec-head">
    <h2><?= te('İşler') ?></h2>
    <p><?= $L === 'en' ? $projectCount . ' projects. One is live, one is my graduation project, some are still in progress.' : $projectCount . ' proje. Biri yayında, biri bitirme projem, bazıları hâlâ geliştirme aşamasında.' ?></p>
  </div>
  <!-- Öne çıkanlar: her kategorinin panelde en üstte duran projesi (js/main.js + js/visuals.js) -->
  <div class="cases" id="cases" aria-live="polite"><div class="loading-spinner"><div class="spinner"></div><p><?= te('Projeler yükleniyor…') ?></p></div></div>
  <div class="wide index">
    <div class="index-head">
      <h3><?= te('Hepsi') ?></h3>
      <div class="filter-btns" role="group" aria-label="<?= te('Kategori') ?>">
        <button class="filter-btn active" type="button" data-filter="all"><?= te('Tümü') ?></button>
        <button class="filter-btn" type="button" data-filter="mobile"><?= te('Mobil') ?></button>
        <button class="filter-btn" type="button" data-filter="web">Web</button>
        <button class="filter-btn" type="button" data-filter="ai"><?= te('Yapay Zekâ & Veri') ?></button>
        <button class="filter-btn" type="button" data-filter="game"><?= te('Oyun') ?></button>
        <button class="filter-btn" type="button" data-filter="security"><?= te('Güvenlik') ?></button>
      </div>
    </div>
    <div id="projects-container"></div>
  </div>
</section>

<section id="about" class="sect">
  <div class="wide about">
    <figure class="portrait"><img src="<?= e($photo !== '' ? $photo : 'img/logo.svg') ?>" alt="Ege Kavlak" style="object-position:<?= $photoPos ?>" loading="lazy" width="591" height="720"></figure>
    <div class="about-main">
      <h2><?= te('Hakkımda') ?></h2>
      <p class="scroll-text" id="scroll-text"><?= t('Haliç Üniversitesi\'nde Yazılım Mühendisliği son sınıf öğrencisiyim. En büyük projem <strong>eventAS</strong>: etkinlik personeli için vardiya, yoklama ve mesajlaşma sunan, yayında olan bir platform. Bitirme projemde şifreli haberleşmeye <strong>ortadaki adam</strong> saldırısını inceliyorum, boş zamanımda Unity ile bir dedektif oyunu yapıyorum. Ekran başında değilsem ya yoldayım ya da bir <strong>etkinliğin</strong> içindeyim.') ?></p>
      <dl class="facts">
        <div><dt><?= te('Okul') ?></dt><dd>Haliç Üniversitesi, 2022–</dd></div>
        <div><dt><?= te('Şu an') ?></dt><dd>eventAS, 2026–</dd></div>
        <div><dt>2025</dt><dd><?= te('Work and Travel, ABD') ?></dd></div>
        <div><dt><?= te('Kulüp') ?></dt><dd>Club of Developer, <?= te('sponsorluk ekibi') ?></dd></div>
        <div><dt><?= te('Diller') ?></dt><dd><?= te('Türkçe, İngilizce (orta–iyi), Almanca (temel)') ?></dd></div>
        <div><dt><?= te('Merak') ?></dt><dd><?= te('Mobil ürünler, doğal dil işleme, siber güvenlik, oyun tasarımı') ?></dd></div>
      </dl>
      <div class="acts">
        <a href="cv.php" class="btn" data-cv-open><?= te('CV\'mi gör') ?></a>
        <a href="cv.php?download=1" class="btn alt" data-cv-open="download"><?= te('PDF indir') ?></a>
        <span class="soc">
          <a href="https://linkedin.com/in/ege-kavlak-105b27252" target="_blank" rel="noopener" aria-label="LinkedIn"><i class="fa-brands fa-linkedin-in"></i></a>
          <a href="https://github.com/egekavlak" target="_blank" rel="noopener" aria-label="GitHub"><i class="fa-brands fa-github"></i></a>
          <a href="https://instagram.com/ege_kavlak" target="_blank" rel="noopener" aria-label="Instagram"><i class="fa-brands fa-instagram"></i></a>
          <a href="mailto:egekav@hotmail.com" aria-label="Email"><i class="fa-solid fa-envelope"></i></a>
        </span>
      </div>
    <aside class="card wx" id="weather-widget" data-sky="day-clear" aria-label="Weather">
      <div class="wx-top">
        <div>
          <button type="button" class="w-city" id="w-city" title="<?= te('Konumumu kullan') ?>"><i class="fa-solid fa-location-arrow"></i> <span id="w-city-name">İstanbul</span></button>
          <div class="w-clock"><span id="w-time">--:--</span><span class="w-sec" id="w-sec">--</span></div>
          <div class="w-date" id="w-date">&nbsp;</div>
        </div>
        <div class="w-now">
          <div class="w-icon" id="w-icon">⛅</div>
          <div class="w-temp" id="w-temp">--°</div>
          <div class="w-desc"><span id="w-desc"><?= te('Yükleniyor…') ?></span> <span id="w-hl"></span></div>
        </div>
      </div>
      <div class="w-forecast" id="w-forecast"></div>
    </aside>
    </div>
  </div>
</section>

<section id="skills" class="sect">
  <div class="wide">
    <div class="sec-head"><h2><?= te('Neyle yapıyorum') ?></h2><p><?= te('Bir proje seç, o projede kullandıklarım kalsın. Bir teknolojiye tıkla, nerede kullandığımı gör.') ?></p></div>
    <div class="pf" role="group" aria-label="<?= te('Projeye göre') ?>" id="kit-filter">
      <button type="button" data-p="all" aria-pressed="true"><?= te('Hepsi') ?></button>
      <button type="button" data-p="eventas" aria-pressed="false">eventAS</button>
      <button type="button" data-p="berberim" aria-pressed="false">Berberim</button>
      <button type="button" data-p="mitm" aria-pressed="false"><?= te('Bitirme projesi') ?></button>
      <button type="button" data-p="spoiler" aria-pressed="false"><?= te('Spoiler tespiti') ?></button>
      <button type="button" data-p="trade" aria-pressed="false"><?= te('Trade botu') ?></button>
      <button type="button" data-p="kapici" aria-pressed="false">Kapıcı</button>
      <button type="button" data-p="portfolyo" aria-pressed="false"><?= te('Portfolyo') ?></button>
    </div>
    <div class="kit" id="kit"></div>
  </div>
</section>

<section id="github" class="sect" hidden>
  <div class="wide">
    <div class="sec-head"><h2>GitHub</h2><p><?= te('Herkese açık repolarım; GitHub\'dan otomatik güncellenir.') ?></p></div>
    <div class="gh-grid" id="gh-grid"></div>
    <div class="gh-foot"><div class="gh-langs" id="gh-langs"></div><a class="btn alt sm" href="https://github.com/egekavlak" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i> <?= te('Profili aç') ?></a></div>
  </div>
</section>

<section id="tools" class="sect">
  <div class="wide">
    <div class="tools-top">
      <b class="n57" aria-hidden="true">57</b>
      <div>
        <h2><span class="sr-only">57 </span><?= te('ücretsiz araç') ?></h2>
        <p><?= te('Kayıt yok, kurulum yok; ofis belgesi çevirisi dışında dosyaların tarayıcından çıkmaz. İkisini burada deneyebilirsin.') ?></p>
        <a class="btn" href="araclar.html"><?= te('Hepsini aç') ?></a><?php if ($toolUses > 0): ?><span class="uses"><?= number_format($toolUses, 0, ',', '.') ?> <?= te('bu ay kullanım') ?></span><?php endif; ?>
      </div>
    </div>
    <div class="tools-grid">
      <div class="card fx-card">
        <div class="head-row"><span class="lab"><span class="dot"></span><?= te('Canlı döviz') ?></span><a class="btn soft sm" href="araclar.html#doviz"><?= te('Tam sürüm') ?> <i class="fa-solid fa-arrow-right"></i></a></div>
        <div class="fx-row">
          <div class="inp"><label for="fx-amt"><?= te('Tutar') ?></label><input id="fx-amt" type="number" inputmode="decimal" min="0" step="any" value="100"></div>
          <div class="inp"><label for="fx-from"><?= te('Kaynak') ?></label><select id="fx-from"></select></div>
          <button type="button" class="round-btn fx-swap" id="fx-swap" aria-label="<?= te('Para birimlerini değiştir') ?>"><i class="fa-solid fa-right-left"></i></button>
          <div class="inp"><label for="fx-to"><?= te('Hedef') ?></label><select id="fx-to"></select></div>
        </div>
        <div class="fx-out"><b id="fx-result">—</b><span class="mu" id="fx-rate"><?= te('Kur yükleniyor…') ?></span></div>
        <div class="fx-quick" id="fx-quick"></div>
      </div>
      <div class="card qr-card">
        <div class="head-row"><span class="lab"><?= te('Hızlı QR kod') ?></span><a class="btn soft sm" href="araclar.html#qr"><?= te('Wi-Fi, WhatsApp…') ?> <i class="fa-solid fa-arrow-right"></i></a></div>
        <div class="qr-live">
          <div class="qr-box" id="qr-box"><div class="spinner"></div></div>
          <div class="qr-side">
            <div class="inp"><label for="qr-text"><?= te('Bağlantı veya metin') ?></label><textarea id="qr-text" rows="3">https://github.com/egekavlak</textarea></div>
            <button type="button" class="btn" id="qr-dl"><i class="fa-solid fa-download"></i><?= te('PNG indir') ?></button>
          </div>
        </div>
      </div>
    </div>
    <?php
      $groups = [
          ['Çeviriciler', 17, 'fa-arrow-right-arrow-left', 'rgba(59,91,255,.12)', 'var(--blue)', ['doviz' => 'Döviz', 'uzunluk' => 'Uzunluk', 'agirlik' => 'Ağırlık', 'sicaklik' => 'Sıcaklık', 'alan' => 'Alan', 'hacim' => 'Hacim', 'hiz' => 'Hız', 'veri' => 'Veri boyutu', 'taban' => 'Sayı tabanı', 'renk' => 'Renk kodu']],
          ['Dosya & PDF', 13, 'fa-file-pdf', 'rgba(229,72,77,.12)', '#e5484d', ['belge' => 'Word / PPT → PDF', 'pdf-word' => 'PDF → Word', 'pdf-pptx' => 'PDF → PowerPoint', 'pdf-gorsel' => 'PDF → JPG', 'ses' => 'Ses → MP3', 'tablo' => 'Excel ↔ CSV', 'heic' => 'HEIC → JPG', 'pdf' => 'PDF birleştir', 'sikistir' => 'Görsel sıkıştır']],
          ['Zaman', 2, 'fa-stopwatch', 'rgba(34,197,94,.14)', '#16a34a', ['pomodoro' => 'Pomodoro', 'kronometre' => 'Kronometre']],
          ['Metin & kod', 7, 'fa-font', 'rgba(169,139,255,.18)', '#7c5cff', ['sifre' => 'Şifre oluşturucu', 'slug' => 'Slug dönüştürücü', 'json' => 'JSON biçimlendirici', 'sayac' => 'Kelime sayacı', 'metin' => 'Metin dönüştürücü', 'kodla' => 'Base64 / URL', 'qr' => 'QR kod']],
          ['Kariyer & öğrenci', 11, 'fa-graduation-cap', 'rgba(215,247,91,.35)', '#4a5a12', ['ilan' => 'İlan–CV eşleştirici', 'onyazi' => 'Ön yazı', 'linkedin' => 'LinkedIn özeti', 'mulakat' => 'Mülakat kartları', 'maas' => 'Net–brüt maaş', 'basvuru' => 'Başvuru takibi', 'gano' => 'Not ortalaması', 'ders' => 'Ders programı', 'kart' => 'Bilgi kartları', 'sinav' => 'Sınav planı']],
          ['Geliştirici', 7, 'fa-code', 'rgba(255,159,10,.16)', '#c2410c', ['sql' => 'SQL oyun alanı', 'regex' => 'Regex test', 'readme' => 'README oluşturucu', 'kontrast' => 'Renk kontrastı', 'kodgorsel' => 'Kod görseli', 'zaman' => 'Zaman damgası & cron', 'proje-oner' => 'Bana proje öner']],
      ];
    ?>
    <div class="tool-cols">
      <?php foreach ($groups as [$name, $count, $icon, $bg, $fg, $links]): ?>
        <div><h3><?= te($name) ?> <small><?= $count ?></small></h3><?php foreach ($links as $id => $label): ?><a href="araclar.html#<?= $id ?>"><?= te($label) ?></a><?php endforeach; ?></div>
      <?php endforeach; ?>
    </div>
  </div>
</section>

<!-- CV maker: kapalı durur, düğmeyle ya da #cv-maker bağlantısıyla açılır (js/main.js) -->
<section id="cv-maker" class="sect">
  <div class="wide">
    <div class="cv-open"><div><h2>CV Maker</h2><p><?= te('Bilgilerini yaz, şablonunu seç, PDF olarak indir ya da bağlantıyla paylaş. Herkes için ücretsiz.') ?></p></div><button type="button" class="btn" id="cvm-toggle" aria-expanded="false" aria-controls="cvm-body"><?= te('CV\'ni burada yap') ?></button></div>
    <div id="cvm-body" hidden>
    <div class="cvm">
      <form class="card ed" id="cvf" autocomplete="off">
        <div class="opt"><span class="lab"><?= te('Şablon') ?></span>
          <div class="seg" role="group" aria-label="<?= te('Şablon') ?>">
            <button type="button" data-t="modern" aria-pressed="true"><?= te('Modern') ?></button>
            <button type="button" data-t="klasik" aria-pressed="false"><?= te('Klasik') ?></button>
            <button type="button" data-t="minimal" aria-pressed="false"><?= te('Minimal') ?></button>
          </div>
        </div>
        <div class="opt"><span class="lab"><?= te('Vurgu rengi') ?></span>
          <div class="swatches" role="group" aria-label="<?= te('Vurgu rengi') ?>">
            <?php foreach (['#3b5bff' => 'Mavi', '#0e0e10' => 'Siyah', '#0f8a5f' => 'Yeşil', '#c2410c' => 'Turuncu', '#7c3aed' => 'Mor'] as $hex => $n): ?>
              <button type="button" data-c="<?= $hex ?>" aria-pressed="<?= $hex === '#3b5bff' ? 'true' : 'false' ?>" style="background:<?= $hex ?>" aria-label="<?= $n ?>"></button>
            <?php endforeach; ?>
          </div>
        </div>
        <div class="two">
          <div class="inp"><label for="cv-ad"><?= te('Ad Soyad') ?></label><input id="cv-ad" name="ad" placeholder="<?= te('Adın Soyadın') ?>"></div>
          <div class="inp"><label for="cv-rol"><?= te('Unvan') ?></label><input id="cv-rol" name="rol" placeholder="<?= te('Örn. Yazılım Geliştirici') ?>"></div>
        </div>
        <div class="two">
          <div class="inp"><label for="cv-mail"><?= te('E-posta') ?></label><input id="cv-mail" name="mail" type="email" placeholder="ornek@mail.com"></div>
          <div class="inp"><label for="cv-tel"><?= te('Telefon') ?></label><input id="cv-tel" name="tel" placeholder="+90 5xx xxx xx xx"></div>
        </div>
        <div class="inp"><label for="cv-yer"><?= te('Konum') ?></label><input id="cv-yer" name="yer" placeholder="<?= te('Şehir, Ülke') ?>"></div>
        <div class="inp"><label for="cv-oz"><?= te('Özet') ?></label><textarea id="cv-oz" name="oz" rows="3" placeholder="<?= te('Kendini 2-3 cümleyle anlat') ?>"></textarea></div>
        <div class="three">
          <div class="inp"><label for="cv-web"><?= te('Web sitesi') ?></label><input id="cv-web" name="web" placeholder="ornek.com"></div>
          <div class="inp"><label for="cv-li">LinkedIn</label><input id="cv-li" name="li" placeholder="linkedin.com/in/…"></div>
          <div class="inp"><label for="cv-gh">GitHub</label><input id="cv-gh" name="gh" placeholder="github.com/…"></div>
        </div>
        <div class="cv-photo">
          <span class="cv-photo-prev" id="cv-photo-prev" aria-hidden="true"><i class="fa-regular fa-user"></i></span>
          <div><b><?= te('Fotoğraf') ?></b><small class="mu"><?= te('İsteğe bağlı. Kare kırpılır, yalnızca bu tarayıcıda saklanır.') ?></small></div>
          <label class="btn soft sm"><input type="file" id="cv-photo" accept="image/*" hidden><i class="fa-solid fa-camera"></i><span><?= te('Seç') ?></span></label>
          <button type="button" class="btn soft sm" id="cv-photo-del" hidden><?= te('Kaldır') ?></button>
        </div>
        <div class="inp"><label for="cv-den"><?= te('Deneyim · her satır: Pozisyon | Şirket | Tarih') ?></label><textarea id="cv-den" name="den" rows="4"></textarea></div>
        <div class="inp"><label for="cv-egt"><?= te('Eğitim · her satır: Okul | Bölüm | Tarih') ?></label><textarea id="cv-egt" name="egt" rows="2"></textarea></div>
        <p class="cv-tip"><i class="fa-solid fa-lightbulb"></i> <?= te('İpucu: bir satırın altına "-" ile başlayan satırlar yazarsan madde işareti olarak eklenir.') ?></p>
        <div class="two">
          <div class="inp"><label for="cv-bec"><?= te('Beceriler · virgülle') ?></label><input id="cv-bec" name="bec" placeholder="Excel, Figma"></div>
          <div class="inp"><label for="cv-dil"><?= te('Diller · virgülle') ?></label><input id="cv-dil" name="dil" placeholder="<?= te('Türkçe') ?>, <?= te('İngilizce') ?>"></div>
        </div>
        <div id="cv-sections" class="cv-sections"></div>
        <div class="cv-add">
          <span class="lab"><?= te('Bölüm ekle') ?></span>
          <div class="cv-add-list" id="cv-add-list"></div>
        </div>
        <div class="opt"><span class="mu" style="font-size:13px"><?= te('Bilgiler yalnızca bu tarayıcıda saklanır.') ?></span>
          <span style="display:flex;gap:6px"><button type="button" class="btn soft sm" id="cv-sample"><?= te('Örnekle doldur') ?></button><button type="button" class="btn soft sm" id="cv-clear"><?= te('Temizle') ?></button></span>
        </div>
      </form>
      <div class="card stage">
        <div class="stage-bar"><span class="chip"><span class="dot"></span><?= te('Canlı önizleme · A4') ?></span>
          <span style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn soft" id="cv-share"><i class="fa-solid fa-link"></i><?= te('Bağlantıyla paylaş') ?></button><button type="button" class="btn" id="cv-dl"><?= te('PDF olarak indir') ?> <i class="fa-solid fa-arrow-down"></i></button></span></div>
        <div class="paper-a4 t-modern" id="cvp"></div>
        <span class="cv-pages" id="cv-pages" hidden></span>
        <span class="note" id="cv-note"><?= te('PDF tarayıcında oluşturulur. Paylaşım bağlantısı istersen sunucuya kaydedilir.') ?></span>
      </div>
    </div>
    </div>
  </div>
</section>
  <?php if ($posts): ?>
  <!-- ══════════════════ BLOG ══════════════════ -->
  <section id="blog" class="sect"><div class="wide">
    <div class="sec-head"><h2><?= te('Son yazılar') ?></h2><p><?= te('Öğrendiklerim ve projelerden notlar.') ?> <a href="blog.php" style="text-decoration:underline"><?= te('Tüm yazılar') ?> →</a></p></div>
    <div class="post-row">
      <?php foreach ($posts as $p): ?>
        <a class="card post-mini" href="yazi.php?slug=<?= e(rawurlencode($p['slug'])) ?>">
          <time datetime="<?= e(substr($p['created_at'], 0, 10)) ?>"><?= e($fmtDate($p['created_at'])) ?> · <?= $minutes($p['content']) ?> <?= te('dk okuma') ?></time>
          <h3><?= e($p['title']) ?></h3>
          <p><?= e($p['excerpt'] ?: mdExcerpt($p['content'], 130)) ?></p>
          <span class="more"><?= te('Oku →') ?></span>
        </a>
      <?php endforeach; ?>
    </div>
  </div></section>
  <?php endif; ?>
  <?php if ($certs || $refs): ?>
  <!-- ══════════════════ SERTİFİKALAR & REFERANSLAR ══════════════════ -->
  <section id="proof" class="sect"><div class="wide">
    <div class="sec-head"><h2><?= $certs ? te('Sertifikalar') : te('Referanslar') ?></h2><?php if ($refs): ?><p><?= te('Birlikte çalıştığım kişilerden.') ?></p><?php endif; ?></div>
    <div class="proof-grid<?= $certs && $refs ? '' : ' single' ?>">
      <?php if ($certs): ?>
        <div class="card cert-list">
          <?php foreach ($certs as $c): ?>
            <div class="cert">
              <span class="cert-ic"><i class="fa-solid fa-award"></i></span>
              <div><b><?= e($c['title']) ?></b><small><?= e(implode(' · ', array_filter([$c['issuer'], $c['issued_on']]))) ?></small></div>
              <?php if ($c['url']): ?><a class="btn soft sm" href="<?= e($c['url']) ?>" target="_blank" rel="noopener"><?= te('Doğrula') ?> <i class="fa-solid fa-arrow-up-right-from-square"></i></a><?php endif; ?>
            </div>
          <?php endforeach; ?>
        </div>
      <?php endif; ?>
      <?php if ($refs): ?>
        <div class="refs">
          <?php foreach ($refs as $r): ?>
            <figure class="card ref">
              <blockquote>“<?= e($r['quote']) ?>”</blockquote>
              <figcaption><span class="ref-av"><?= e(mb_strtoupper(mb_substr($r['name'], 0, 1))) ?></span><span><b><?= e($r['name']) ?></b><small><?= e($r['role']) ?></small></span></figcaption>
            </figure>
          <?php endforeach; ?>
        </div>
      <?php endif; ?>
    </div>
  </div></section>
  <?php endif; ?>

<section id="guestbook" class="sect">
  <div class="wide">
    <div class="sec-head"><h2><?= te('Ziyaretçi defteri') ?></h2><p><?= te('Geçerken bir not bırak: bir fikir, bir öneri ya da sadece bir merhaba.') ?><?php if ($noteCount > count($notes)): ?> <a href="defter.php"><?= te('Tüm notlar') ?> (<?= $noteCount ?>)</a><?php endif; ?></p></div>
    <div class="gb-grid">
      <form class="card gb-form" id="gb-form" novalidate>
        <div class="hp" aria-hidden="true"><label for="gb-website"><?= te('Bu alanı boş bırak') ?></label><input type="text" id="gb-website" name="website" tabindex="-1" autocomplete="off"></div>
        <div class="inp"><label for="gb-name"><?= te('Adın') ?></label><input id="gb-name" name="name" maxlength="80" placeholder="<?= te('Adın ya da takma adın') ?>" autocomplete="given-name"></div>
        <div class="inp"><label for="gb-msg"><?= te('Notun') ?> <span class="gb-left mono" id="gb-left">500</span></label><textarea id="gb-msg" name="message" rows="3" maxlength="500" placeholder="<?= te('Siteyi beğendin mi? Aklına gelen bir şey var mı?') ?>"></textarea></div>
        <div class="gb-status" id="gb-status" role="status"></div>
        <div class="form-foot"><span class="mu" style="font-size:12.5px"><?= te('Notlar onaylandıktan sonra görünür.') ?></span><button type="submit" class="btn" id="gb-send"><?= te('Not bırak') ?> <i class="fa-solid fa-feather-pointed"></i></button></div>
      </form>
      <?php if ($notes): ?>
        <?php foreach ($notes as $i => $n): ?>
          <figure class="card gb-note" style="--tilt:<?= [-1.2, .8, -.5, 1.1, -.9, .6][$i % 6] ?>deg">
            <blockquote><?= nl2br(e($n['message'])) ?></blockquote>
            <figcaption><b><?= e($n['name']) ?></b><time datetime="<?= e(substr($n['created_at'], 0, 10)) ?>"><?= e($fmtDate($n['created_at'])) ?></time></figcaption>
          </figure>
        <?php endforeach; ?>
      <?php else: ?>
        <div class="card gb-note gb-empty"><blockquote><?= te('Defter henüz boş. İlk notu sen bırak!') ?></blockquote><figcaption><b>Ege</b></figcaption></div>
      <?php endif; ?>
    </div>
  </div>
</section>
</main>
</div><!-- /.ground -->

<!-- Final: sahne yeniden görünür -->
<section id="contact" class="finale">
  <div class="wide contact-grid">
    <div class="contact-big">
      <h2><?= te($design === 'cesur' ? 'Yaz bana' : 'Sırada nereye?') ?></h2>
      <p class="lead"><?= te('Bir proje, bir staj ya da bir etkinlik için yazabilirsin. Genelde 24 saat içinde dönüyorum.') ?></p>
      <div class="contact-rows">
        <button type="button" class="crow" id="copy-mail"><span><small id="copy-lbl"><?= te('E-posta · kopyalamak için tıkla') ?></small>egekav@hotmail.com</span><i class="fa-regular fa-copy"></i></button>
        <a class="crow" href="https://linkedin.com/in/ege-kavlak-105b27252" target="_blank" rel="noopener"><span><small>LinkedIn</small>Ege Kavlak</span><i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        <a class="crow" href="https://github.com/egekavlak" target="_blank" rel="noopener"><span><small>GitHub</small>egekavlak</span><i class="fa-solid fa-arrow-up-right-from-square"></i></a>
      </div>
    </div>
      <div class="card contact-form">
      <?php if ($meetOn): ?>
      <div class="seg cf-seg" role="group" aria-label="<?= te('İletişim yöntemi') ?>">
        <button type="button" id="tab-msg" aria-controls="contact-form" aria-pressed="true"><i class="fa-regular fa-envelope"></i> <?= te('Mesaj gönder') ?></button>
        <button type="button" id="tab-meet" aria-controls="meet-form" aria-pressed="false"><i class="fa-regular fa-calendar"></i> <?= te('Görüşme ayarla') ?></button>
      </div>
      <?php endif; ?>
      <form id="contact-form" class="cf-pane" novalidate>
        <!-- Bot tuzağı: insanlar görmez, botlar doldurur -->
        <div class="hp" aria-hidden="true"><label for="fwebsite"><?= te('Bu alanı boş bırak') ?></label><input type="text" id="fwebsite" name="website" tabindex="-1" autocomplete="off"></div>
        <div class="two">
          <div><div class="inp"><label for="fname"><?= te('Ad Soyad *') ?></label><input type="text" id="fname" name="name" placeholder="<?= te('Adın Soyadın') ?>" autocomplete="name"></div><span class="form-error" id="err-name"></span></div>
          <div><div class="inp"><label for="femail"><?= te('E-posta *') ?></label><input type="email" id="femail" name="email" placeholder="ornek@mail.com" autocomplete="email"></div><span class="form-error" id="err-email"></span></div>
        </div>
        <div><div class="inp"><label for="fsubject"><?= te('Konu *') ?></label><input type="text" id="fsubject" name="subject" placeholder="<?= te('Mesajın konusu') ?>"></div><span class="form-error" id="err-subject"></span></div>
        <div><div class="inp"><label for="fmessage"><?= te('Mesaj *') ?></label><textarea id="fmessage" name="message" rows="5" placeholder="<?= te('Mesajını buraya yaz…') ?>"></textarea></div><span class="form-error" id="err-message"></span></div>
        <div id="form-status" role="status"></div>
        <div class="form-foot">
          <span class="mu" style="font-size:13px"><?= te('* zorunlu alan') ?></span>
          <button type="submit" class="btn" id="send-btn"><span class="btn-text"><?= te('Gönder') ?> <i class="fa-solid fa-paper-plane"></i></span><span class="btn-loader" style="display:none"><?= te('Gönderiliyor…') ?></span></button>
        </div>
      </form>
      <?php if ($meetOn): ?>
      <form id="meet-form" class="cf-pane" aria-label="<?= te('Görüşme ayarla') ?>" hidden novalidate>
        <div class="hp" aria-hidden="true"><label for="mt-website"><?= te('Bu alanı boş bırak') ?></label><input type="text" id="mt-website" name="website" tabindex="-1" autocomplete="off"></div>
        <p class="mu meet-intro" id="meet-intro"><?= te('Staj, proje ya da tanışma için kısa bir görüntülü görüşme. Uygun bir gün ve saat seç.') ?></p>
        <div class="meet-days" id="meet-days" role="listbox" aria-label="<?= te('Gün') ?>"><div class="spinner"></div></div>
        <div class="meet-slots" id="meet-slots" role="listbox" aria-label="<?= te('Saat') ?>"></div>
        <div class="two">
          <div class="inp"><label for="mt-name"><?= te('Ad Soyad *') ?></label><input id="mt-name" name="name" autocomplete="name" placeholder="<?= te('Adın Soyadın') ?>"></div>
          <div class="inp"><label for="mt-email"><?= te('E-posta *') ?></label><input id="mt-email" name="email" type="email" autocomplete="email" placeholder="ornek@mail.com"></div>
        </div>
        <div class="inp"><label for="mt-topic"><?= te('Ne konuşmak istersin? *') ?></label><textarea id="mt-topic" name="topic" rows="2" maxlength="1000" placeholder="<?= te('Örn. yaz stajı, ortak proje, web sitesi ihtiyacı…') ?>"></textarea></div>
        <div id="meet-status" class="gb-status" role="status"></div>
        <div class="form-foot">
          <span class="mu" style="font-size:13px" id="meet-pick"><?= te('Henüz saat seçilmedi.') ?></span>
          <button type="submit" class="btn" id="meet-send" disabled><?= te('Talep gönder') ?> <i class="fa-solid fa-calendar-check"></i></button>
        </div>
      </form>
      <?php endif; ?>
      </div>
  </div>
  <footer class="wide foot">
    <span>© <span id="year"><?= date('Y') ?></span> Ege Kavlak</span>
    <span><a href="blog.php">Blog</a><a href="araclar.html"><?= te('Araçlar') ?></a><a href="defter.php"><?= te('Defter') ?></a><a href="?lang=<?= $other ?>"><?= $other === 'en' ? 'English' : 'Türkçe' ?></a></span>
  </footer>
  <div class="show" aria-hidden="true"></div>
</section>
