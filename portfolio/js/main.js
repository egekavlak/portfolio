/**
 * PORTFOLIO — main.js · Ege Kavlak
 * Ana sayfanın tüm client-side etkileşimleri
 *
 *  1. Tema (açık / koyu) + cookie
 *  2. Nav — aktif link, hamburger
 *  3. Sayaç animasyonu
 *  4. Projeler — AJAX + yığın kartlar
 *  5. Kaydırmaya bağlı efektler (şeritler, canlanan metin, yığın)
 *  6. Araç çantası — nerede kullandım + projeye göre filtre
 *  7. CV Maker — canlı önizleme + PDF
 *  8. İletişim formu — validasyon + AJAX (+ 8b. görüşme ayarla)
 *  9. Saat + hava durumu
 * 10. CV popup (cv.php)
 * 11. Küçük işler (yıl, e-posta kopyala)
 */

const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];
const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Dil: index.php window.LANG ve window.I18N sözlüğünü verir (Türkçede sözlük boştur)
const LANG = window.LANG || 'tr';
const LOCALE = LANG === 'en' ? 'en-GB' : 'tr-TR';
const T = s => (window.I18N && window.I18N[s]) || s;

// Çerezsiz istatistik (php/track.php). Aynı olay sayfa başına bir kez sayılır.
const tracked = new Set();
function track(type, ref = '') {
  const k = type + ':' + ref;
  if (tracked.has(k)) return;
  tracked.add(k);
  const body = JSON.stringify({ type, ref });
  if (navigator.sendBeacon) navigator.sendBeacon('php/track.php', new Blob([body], { type: 'application/json' }));
  else fetch('php/track.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
}

function escHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]));
}

/* ══════════════════════════════════════════════
   1. TEMA (açık / koyu) + Cookie
══════════════════════════════════════════════ */
const themeBtn = $('#theme-toggle');

function setCookie(name, value, days = 365) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${value}; expires=${expires}; path=/; SameSite=Lax`;
}
const currentTheme = () => root.getAttribute('data-theme') || 'light';
function syncThemeIcon() {
  // Koyu temada güneş (açığa geç), açık temada ay (koyuya geç)
  themeBtn.innerHTML = currentTheme() === 'dark' ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
}
if (themeBtn) {
  syncThemeIcon();
  themeBtn.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    setCookie('theme', next);
    syncThemeIcon();
  });
}

/* ══════════════════════════════════════════════
   2. NAV — menü, araçlar menüsü, hızlı arama: js/nav.js
   Burada yalnızca kaydırırken aktif bölümü işaretleme kalıyor.
══════════════════════════════════════════════ */
function highlightActiveSection() {
  const y = window.scrollY + 140;
  $$('section[id]').forEach(sec => {
    const link = $(`.nav-links a[href="#${sec.id}"]`);
    if (link) link.classList.toggle('active', y >= sec.offsetTop && y < sec.offsetTop + sec.offsetHeight);
  });
}

/* ══════════════════════════════════════════════
   3. SAYAÇ ANİMASYONU (hero "Kısaca" kartı)
══════════════════════════════════════════════ */
const statsEl = $('#hero-stats');
if (statsEl) {
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      $$('[data-count]', entry.target).forEach(el => {
        const target = +el.dataset.count;
        let current = 0;
        const timer = setInterval(() => {
          current = Math.min(current + 1, target);
          el.textContent = current;
          if (current >= target) clearInterval(timer);
        }, 70);
      });
      counterObserver.unobserve(entry.target);
    });
  }, { threshold: 0.4 });
  counterObserver.observe(statsEl);
}

/* ══════════════════════════════════════════════
   4. PROJELER — AJAX (PHP) + yığın kartlar
══════════════════════════════════════════════ */
const projectsContainer = $('#projects-container');
const CATEGORY_LABELS = { frontend: 'Frontend', fullstack: 'Full-Stack', php: 'PHP / MySQL' };

async function loadProjects(filter = 'all') {
  projectsContainer.innerHTML = '<div class="loading-spinner"><div class="spinner"></div><p>Projeler yükleniyor…</p></div>';
  try {
    const url = filter === 'all' ? 'php/get_projects.php' : `php/get_projects.php?category=${encodeURIComponent(filter)}`;
    const res  = await fetch(url);
    const data = await res.json();
    if (!data.success) renderProjects(demoProjects(filter));         // DB bağlantısı yok → örnek projeler
    else if (data.projects.length > 0) renderProjects(data.projects);
    else projectsContainer.innerHTML = `<p class="proj-empty">${T('Bu kategoride henüz proje yok.')}</p>`;
  } catch {
    renderProjects(demoProjects(filter));                            // PHP çalışmıyor → örnek projeler
  }
}

// Proje başlığına göre sağdaki görseli seç
function visualFor(p) {
  const t = String(p.title || '').toLocaleLowerCase('tr-TR');
  const has = (...k) => k.some(w => t.includes(w));
  if (has('bookify', 'rezervasyon')) {
    const days = Array.from({ length: 21 }, (_, i) => i + 2)
      .map(d => `<span class="${d === 8 ? 'on' : [5, 11, 14].includes(d) ? 'bk' : ''}">${d}</span>`).join('');
    return { bg: '#ffe7d6', html: `<div class="cal"><div class="mh"><span>Kasım</span><span style="font-size:13px;font-weight:500">3 rezervasyon</span></div>${['Pt','Sa','Ça','Pe','Cu','Ct','Pz'].map(d => `<span>${d}</span>`).join('')}${days}</div>` };
  }
  if (has('araç', 'arac', 'tool', 'qr')) {
    const pat = '1110111100110011110111010101011101111011001011101'.split('');
    return { bg: '#eaf9c4', html: `<div class="qrw"><div class="qrbox"><div class="qr">${pat.map(c => `<i class="${c === '0' ? 'e' : ''}"></i>`).join('')}</div><small>egekavlak.com</small></div></div><div class="mini"><span><i class="fa-solid fa-coins"></i>Döviz</span><span><i class="fa-solid fa-stopwatch"></i>24:59</span></div>` };
  }
  if (has('java')) {
    return { bg: '#fff1c9', html: '<div class="fx"><div class="tb">☕ Hesap Makinesi — JavaFX</div><div class="bd"><div class="row">Ürün<i></i></div><div class="row">Tutar<i></i></div><div class="row">KDV %<i></i></div><span class="go">Hesapla</span><div class="res">Toplam: 1.200,00 ₺</div></div></div>' };
  }
  if (has('panel', 'yönetim', 'admin', 'kullanıcı')) {
    return { bg: '#efeaff', html: '<div class="tbl"><div class="r h"><span>Proje</span><span>Kategori</span><span>Durum</span></div><div class="r"><span>Portfolyo</span><span class="c2">fullstack</span><span class="st ok">Yayında</span></div><div class="r"><span>Bookify</span><span class="c2">mysql</span><span class="st ok">Yayında</span></div><div class="r"><span>Java GUI</span><span class="c2">java</span><span class="st dr">Taslak</span></div></div>' };
  }
  if (has('hava', 'weather')) {
    return { bg: '#dceaff', html: '<div class="wcard"><div><div class="c">İstanbul</div><div class="tt">16°</div></div><div style="text-align:right;font-size:14px">⛅<br>Parçalı bulutlu</div><div class="hrs"><span>Şimdi<br>⛅<br>16°</span><span>15<br>☁️<br>16°</span><span>16<br>⛅<br>15°</span><span>17<br>🌤<br>14°</span><span>18<br>🌙<br>13°</span></div></div>' };
  }
  if (has('portfolyo', 'portfolio')) {
    return { bg: 'radial-gradient(100% 100% at 0 0,#dfe5ff,#eef0ff 60%,#f4efff)', html: '<div class="browser"><div class="bar"><i></i><i></i><i></i><span>egekavlak.com</span></div><div class="pin"><div class="h"><small>● Yeni projelere açığım</small>Ege<br>Kavlak</div><div class="b"></div><div class="o"></div><div class="y"></div><div></div><div></div><div></div><div></div></div></div>' };
  }
  const palette = ['#e6ecff', '#ffe9dc', '#e3f7e9', '#f1e9ff', '#fff4cf', '#dff1ff'];
  return { bg: palette[(p.title || '').length % palette.length], html: `<div class="v-generic">${escHtml(p.emoji || '🖥️')}</div>` };
}

function renderProjects(projects) {
  const total = String(projects.length).padStart(2, '0');
  projectsContainer.innerHTML = projects.map((p, i) => {
    const v = visualFor(p);
    const tags = String(p.tags || '').split(',').map(t => t.trim()).filter(Boolean);
    const bullets = Array.isArray(p.bullets) ? p.bullets : [];
    const url = p.slug ? `proje.php?slug=${encodeURIComponent(p.slug)}` : '';
    const visual = p.cover ? `<img class="cover" src="${escHtml(p.cover)}" alt="${escHtml(p.title)} ekran görüntüsü" loading="lazy">` : v.html;
    return `
    <article class="sc" data-category="${escHtml(p.category)}" style="--i:${i}">
      <div class="info">
        <div class="top"><span class="chip">${escHtml(T(CATEGORY_LABELS[p.category] || p.category || 'Proje'))}</span><span class="no">${String(i + 1).padStart(2, '0')} / ${total}</span></div>
        <h3>${url ? `<a href="${url}">${escHtml(p.title)}</a>` : escHtml(p.title)}</h3>
        <p>${escHtml(p.description)}</p>
        ${bullets.length ? `<ul>${bullets.map(b => `<li>${escHtml(b)}</li>`).join('')}</ul>` : ''}
        <div class="foot">
          <div class="stk">${tags.map(t => `<span>${escHtml(t)}</span>`).join('')}</div>
          <div class="plinks">
            ${url ? `<a class="p" href="${url}">${T('Detaylar')} <i class="fa-solid fa-arrow-right"></i></a>` : ''}
            ${p.demo_url && p.demo_url !== '#' ? `<a href="${escHtml(p.demo_url)}"${/^https?:/.test(p.demo_url) ? ' target="_blank" rel="noopener"' : ''}>Demo <i class="fa-solid fa-arrow-up-right-from-square"></i></a>` : ''}
            ${p.github_url && p.github_url !== '#' ? `<a href="${escHtml(p.github_url)}" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i> GitHub</a>` : ''}
          </div>
        </div>
      </div>
      <div class="vis" style="background:${v.bg}">${visual}${url ? `<a class="vis-link" href="${url}" aria-label="${escHtml(p.title)}" tabindex="-1"></a>` : ''}</div>
    </article>`;
  }).join('');
  stackCards = $$('.sc', projectsContainer);
  requestFrame();
}

function demoProjects(filter) {
  const all = [
    { title: 'Portfolyo Web Sitesi', category: 'fullstack', tags: 'PHP, MySQL, JS, CSS', emoji: '💼', demo_url: '#', github_url: 'https://github.com/egekavlak',
      description: 'Şu an baktığın site. İçerik veritabanından AJAX ile geliyor, admin panelinden yönetiliyor.',
      bullets: ['Projeler ve mesajlar MySQL\'de, Fetch API ile yükleniyor', 'Admin paneli: proje ekle/sil, mesajları oku, CV\'yi düzenle', 'PDO prepared statements, password_hash, session koruması'] },
    { title: 'Bookify', category: 'php', tags: 'MySQL, SQL', emoji: '📅', demo_url: '#', github_url: '#',
      description: 'MySQL tabanlı çevrimiçi rezervasyon sistemi. Mimariyi planlayıp dokümantasyonunu hazırladım.',
      bullets: ['Tablo şeması ve ilişkileri tasarladım', 'CREATE, INSERT, UPDATE ve SELECT sorgularını yazdım', 'Sistem mimarisi ve proje dokümantasyonu'] },
    { title: 'Online Araçlar', category: 'frontend', tags: 'JavaScript, Fetch API', emoji: '🧰', demo_url: 'araclar.html', github_url: '#',
      description: 'Gündelik işler için tarayıcıda çalışan küçük araçlar. Kurulum yok, hesap yok.',
      bullets: ['QR kod üretici ve döviz çevirici', 'Birim çevirici ve Pomodoro zamanlayıcı', 'PDF birleştirme ve dosya dönüştürme'] },
    { title: 'Java GUI & JavaFX', category: 'frontend', tags: 'Java, JavaFX, Swing', emoji: '☕', demo_url: '#', github_url: '#',
      description: 'Java Swing ve JavaFX ile temel arayüz uygulamaları.',
      bullets: ['Scene Builder ve FXML ile ekran tasarımı', 'Event handling ve kullanıcı etkileşimleri', 'Form yapıları ve hesaplama ekranları'] },
    { title: 'Yönetim Paneli', category: 'php', tags: 'PHP, PDO, MySQL', emoji: '🔐', demo_url: '#', github_url: '#',
      description: 'Session ve PDO ile güvenli giriş, CRUD işlemleri ve yetki kontrolü.',
      bullets: ['password_hash (BCRYPT) ile şifre saklama', 'session_regenerate_id ile oturum güvenliği', 'htmlspecialchars ile XSS koruması'] },
    { title: 'Hava Durumu Widget\'ı', category: 'frontend', tags: 'JavaScript, Fetch API', emoji: '🌤️', demo_url: '#hero', github_url: '#',
      description: 'Konuma göre anlık hava ve tahmin gösteren, iOS\'tan ilham alan widget.',
      bullets: ['Tarayıcı konumu ile şehir tespiti', 'Open-Meteo API\'sinden Fetch ile veri', 'Gökyüzüne göre değişen arka plan'] },
  ];
  return filter === 'all' ? all : all.filter(p => p.category === filter);
}

$$('.filter-btn').forEach(btn => btn.addEventListener('click', () => {
  $$('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  loadProjects(btn.dataset.filter);
}));
loadProjects();

/* ══════════════════════════════════════════════
   5. KAYDIRMAYA BAĞLI EFEKTLER
══════════════════════════════════════════════ */
// 5a. Hakkımda metnini kelimelere böl (<strong>, <em> korunur)
const scrollText = $('#scroll-text');
function splitWords(node) {
  [...node.childNodes].forEach(child => {
    if (child.nodeType === Node.TEXT_NODE) {
      const frag = document.createDocumentFragment();
      child.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
        const span = document.createElement('span');
        span.className = 'wd';
        span.textContent = part;
        frag.appendChild(span);
      });
      child.replaceWith(frag);
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      splitWords(child);
    }
  });
}
let scrollWords = [];
if (scrollText) { splitWords(scrollText); scrollWords = $$('.wd', scrollText); }

const bandsEl = $('.bands');
const tracks  = $$('.track');
let stackCards = [];

function updateEffects() {
  const vh = window.innerHeight;

  // Şeritler: sayfa kaydıkça zıt yönlere kayar
  if (bandsEl) {
    const prog = vh - bandsEl.getBoundingClientRect().top;
    tracks.forEach(t => {
      const dir = +t.dataset.dir;
      t.style.transform = `translateX(${(dir > 0 ? -600 : 0) + dir * prog * 0.45}px)`;
    });
  }

  // Hakkımda: metnin üstü ekranın %80'ine gelince başlar
  if (scrollText) {
    const r = scrollText.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (vh * 0.8 - r.top) / (r.height + vh * 0.3)));
    const lit = reduceMotion ? scrollWords.length : Math.round(p * scrollWords.length);
    scrollWords.forEach((w, i) => w.classList.toggle('on', i < lit));
  }

  // Proje yığını: üstüne yeni kart bindikçe alttaki küçülür ve kararır
  if (!reduceMotion) {
    stackCards.forEach((card, i) => {
      let depth = 0;
      for (let j = i + 1; j < stackCards.length; j++) {
        const top    = stackCards[j].getBoundingClientRect().top;
        const sticky = parseFloat(getComputedStyle(stackCards[j]).top) || 0;
        depth += Math.min(1, Math.max(0, (vh - top) / (vh - sticky)));
      }
      card.style.transform = depth ? `scale(${1 - depth * 0.04})` : '';
      card.style.filter    = depth ? `brightness(${1 - Math.min(depth, 3) * 0.12})` : '';
    });
  }

  highlightActiveSection();
}
let ticking = false;
function requestFrame() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { updateEffects(); ticking = false; });
}
window.addEventListener('scroll', requestFrame, { passive: true });
window.addEventListener('resize', requestFrame);
requestFrame();

/* ══════════════════════════════════════════════
   6. ARAÇ ÇANTASI — her teknolojinin kullanıldığı yerler
══════════════════════════════════════════════ */
const PROJECT_NAMES = { portfolyo: 'Portfolyo', bookify: 'Bookify', araclar: 'Online Araçlar', javafx: 'Java GUI', panel: 'Yönetim Paneli', hava: 'Hava Widget\'ı', okul: 'Okul dersleri' };
const KIT = [
  { n: 'PHP',            c: 'Backend',    ic: 'fa-brands fa-php',            col: '#777bb3', bg: 'rgba(119,123,179,.14)', lv: 4, p: ['portfolyo', 'panel'],
    d: 'Admin paneli, AJAX uç noktaları, CV kaydı. Session, PDO ve password_hash ile güvenli giriş.',
    en: 'Admin panel, AJAX endpoints, CV storage. Secure login with sessions, PDO and password_hash.' },
  { n: 'MySQL',          c: 'Veritabanı', ic: 'fa-solid fa-database',        col: '#00758f', bg: 'rgba(0,117,143,.12)',   lv: 4, p: ['portfolyo', 'bookify', 'panel'],
    d: 'Projeler, mesajlar ve CV verisi için ilişkisel şema. Bookify\'ın tüm rezervasyon altyapısı.',
    en: 'Relational schema for projects, messages and CV data. The whole booking backend of Bookify.' },
  { n: 'JavaScript',     c: 'Frontend',   ic: 'fa-brands fa-js',             col: '#c99a00', bg: 'rgba(240,196,25,.16)',  lv: 4, p: ['portfolyo', 'araclar', 'hava'],
    d: 'Fetch API ile AJAX, form doğrulama, kaydırma efektleri, saat ve hava widget\'ı, tüm online araçlar.',
    en: 'AJAX with the Fetch API, form validation, scroll effects, the clock & weather widget and every online tool.' },
  { n: 'HTML5',          c: 'Frontend',   ic: 'fa-brands fa-html5',          col: '#e44d26', bg: 'rgba(228,77,38,.12)',   lv: 5, p: ['portfolyo', 'araclar', 'panel', 'hava'],
    d: 'Semantik yapı, erişilebilir formlar ve her projenin arayüz iskeleti.',
    en: 'Semantic structure, accessible forms and the skeleton of every project.' },
  { n: 'CSS3',           c: 'Frontend',   ic: 'fa-brands fa-css3-alt',       col: '#2965f1', bg: 'rgba(41,101,241,.12)',  lv: 5, p: ['portfolyo', 'araclar', 'panel', 'hava'],
    d: 'Grid ve Flexbox ile bento düzenler, değişkenlerle açık/koyu tema, responsive tasarım.',
    en: 'Bento layouts with Grid and Flexbox, light/dark themes with variables, responsive design.' },
  { n: 'SQL',            c: 'Veritabanı', ic: 'fa-solid fa-table',           col: '#0e7c5a', bg: 'rgba(14,124,90,.12)',   lv: 3, p: ['bookify', 'portfolyo', 'panel'],
    d: 'CREATE, INSERT, UPDATE, SELECT; prepared statements ile güvenli sorgular.',
    en: 'CREATE, INSERT, UPDATE, SELECT; safe queries with prepared statements.' },
  { n: 'Java',           c: 'Masaüstü',   ic: 'fa-brands fa-java',           col: '#e76f00', bg: 'rgba(231,111,0,.12)',   lv: 3, p: ['javafx', 'okul'],
    d: 'Nesne yönelimli programlama, veri yapıları ve algoritma dersleri; masaüstü uygulamalar.',
    en: 'Object-oriented programming, data structures and algorithms courses; desktop apps.' },
  { n: 'JavaFX & Swing', c: 'Masaüstü',   ic: 'fa-solid fa-window-maximize', col: '#3d8bd4', bg: 'rgba(61,139,212,.12)',  lv: 2, p: ['javafx'],
    d: 'Scene Builder ve FXML ile ekranlar, event handling, form ve hesaplama arayüzleri.',
    en: 'Screens with Scene Builder and FXML, event handling, forms and calculators.' },
  { n: 'Git & GitHub',   c: 'Araç',       ic: 'fa-brands fa-git-alt',        col: '#f05033', bg: 'rgba(240,80,51,.12)',   lv: 3, p: ['portfolyo', 'bookify', 'araclar', 'javafx', 'panel', 'hava'],
    d: 'Tüm projelerde sürüm kontrolü; kodlar GitHub\'da: egekavlak.',
    en: 'Version control in every project; code lives on GitHub: egekavlak.' },
];
const kitEl = $('#kit');
if (kitEl) {
  kitEl.innerHTML = KIT.map(t => `
    <article class="card tool" data-p="${t.p.join(' ')}">
      <div class="hd"><span class="ic" style="background:${t.bg};color:${t.col}"><i class="${t.ic}"></i></span>
        <div><b>${t.n}</b><small>${t.c}</small></div>
        <span class="cnt">${t.p.filter(x => x !== 'okul').length} ${T('projede')}</span></div>
      <div class="meter" role="img" aria-label="${T('Kullanım sıklığı')} ${t.lv}/5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= t.lv ? 'f' : ''}"></i>`).join('')}</div>
      <p>${LANG === 'en' && t.en ? t.en : t.d}</p>
      <div class="where"><span class="lab">${T('Kullandığım yerler')}</span>${t.p.map(k => `<a href="${k === 'araclar' ? 'araclar.html' : '#projects'}">${PROJECT_NAMES[k]}</a>`).join('')}</div>
    </article>`).join('');

  $$('#kit-filter button').forEach(b => b.addEventListener('click', () => {
    const key = b.dataset.p;
    $$('#kit-filter button').forEach(o => o.setAttribute('aria-pressed', o === b));
    $$('.tool', kitEl).forEach(card => {
      const on = key === 'all' || card.dataset.p.split(' ').includes(key);
      card.classList.toggle('dim', !on);
      card.classList.toggle('hit', on && key !== 'all');
    });
  }));
}

/* ══════════════════════════════════════════════
   6b. ONLINE ARAÇLAR — canlı döviz + hızlı QR
══════════════════════════════════════════════ */
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
}

// Döviz (Frankfurter — Avrupa Merkez Bankası kurları, araclar.html ile aynı kaynak)
const fxAmt = $('#fx-amt');
if (fxAmt) {
  const FX_API = 'https://api.frankfurter.dev/v1';
  const CURRENCIES = { TRY: 'Türk lirası', USD: 'ABD doları', EUR: 'Euro', GBP: 'İngiliz sterlini', CHF: 'İsviçre frangı', JPY: 'Japon yeni', CAD: 'Kanada doları', AUD: 'Avustralya doları', CNY: 'Çin yuanı', SEK: 'İsveç kronu' };
  const fxFrom = $('#fx-from'), fxTo = $('#fx-to');
  const opts = Object.entries(CURRENCIES).map(([c, n]) => `<option value="${c}" title="${n}">${c}</option>`).join('');
  fxFrom.innerHTML = opts; fxTo.innerHTML = opts;
  fxFrom.value = 'USD'; fxTo.value = 'TRY';
  const cache = {};
  const PAIRS = [['USD', 'TRY'], ['EUR', 'TRY'], ['GBP', 'TRY'], ['EUR', 'USD']];
  $('#fx-quick').innerHTML = PAIRS.map(([a, b]) => `<button type="button" data-a="${a}" data-b="${b}">${a} → ${b}</button>`).join('');

  async function rates(base) {
    if (!cache[base]) {
      const res = await fetch(`${FX_API}/latest?base=${base}`);
      if (!res.ok) throw new Error(res.status);
      cache[base] = await res.json();
    }
    return cache[base];
  }
  async function convert() {
    const a = fxFrom.value, b = fxTo.value, amt = parseFloat(fxAmt.value) || 0;
    $$('#fx-quick button').forEach(x => x.classList.toggle('on', x.dataset.a === a && x.dataset.b === b));
    const fmt = (v, c) => v.toLocaleString(LOCALE, { style: 'currency', currency: c, maximumFractionDigits: v < 1 ? 4 : 2 });
    if (a === b) { $('#fx-result').textContent = fmt(amt, b); $('#fx-rate').textContent = T('Aynı para birimi'); return; }
    try {
      const d = await rates(a);
      const r = d.rates[b];
      $('#fx-result').textContent = fmt(amt * r, b);
      $('#fx-rate').textContent = `1 ${a} = ${r.toLocaleString(LOCALE, { maximumFractionDigits: 4 })} ${b} · ${new Date(d.date + 'T12:00').toLocaleDateString(LOCALE, { day: 'numeric', month: 'long' })} ${T('kuru')}`;
    } catch {
      $('#fx-result').textContent = '—';
      $('#fx-rate').textContent = T('Kur alınamadı. İnternet bağlantını kontrol et.');
    }
  }
  [fxAmt, fxFrom, fxTo].forEach(el => el.addEventListener('input', () => { convert(); track('tool_use', 'doviz'); }));
  $('#fx-swap').addEventListener('click', () => { [fxFrom.value, fxTo.value] = [fxTo.value, fxFrom.value]; convert(); });
  $('#fx-quick').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    fxFrom.value = b.dataset.a; fxTo.value = b.dataset.b; convert();
  });

  // QR (qrcodejs — yalnızca bölüme yaklaşınca yüklenir)
  const qrBox = $('#qr-box'), qrText = $('#qr-text');
  let qr = null, qrTimer;
  const drawQR = () => {
    const text = qrText.value.trim() || ' ';
    if (!qr) {
      qrBox.innerHTML = '';
      qr = new window.QRCode(qrBox, { text, width: 300, height: 300, colorDark: '#0e0e10', colorLight: '#ffffff', correctLevel: window.QRCode.CorrectLevel.M });
    } else {
      qr.makeCode(text);
    }
  };
  qrText.addEventListener('input', () => { track('tool_use', 'qr'); clearTimeout(qrTimer); qrTimer = setTimeout(() => qr && drawQR(), 200); });
  $('#qr-dl').addEventListener('click', () => {
    const canvas = $('canvas', qrBox);
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = 'qr-kod.png';
    a.click();
  });

  const toolsObserver = new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting) return;
    toolsObserver.disconnect();
    convert();
    loadScript('https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js')
      .then(drawQR)
      .catch(() => { qrBox.innerHTML = `<small class="mu" style="text-align:center">${T('QR yüklenemedi')}</small>`; });
  }, { rootMargin: '400px' });
  toolsObserver.observe($('#tools'));
}

/* ══════════════════════════════════════════════
   7. CV MAKER — ziyaretçiler kendi CV'sini hazırlar
══════════════════════════════════════════════ */
const cvForm = $('#cvf');
if (cvForm) {
  const cvPaper = $('#cvp');
  const STORE = 'cvMakerDraft';
  const fields = ['ad', 'rol', 'mail', 'tel', 'yer', 'web', 'li', 'gh', 'oz', 'den', 'egt', 'bec', 'dil'];
  const state = { tpl: 'modern', color: '#3b5bff', photo: '', sections: [] };

  // Eklenebilir bölümler: [başlık, ipucu, tür]. "chips" türleri modern şablonda yan sütuna gider.
  const SECTION_TYPES = {
    proj:   [T('Projeler'), T('her satır: Proje | Kısa açıklama | Tarih ya da bağlantı'), 'entries', 'fa-diagram-project'],
    cert:   [T('Sertifikalar'), T('her satır: Sertifika | Veren kurum | Tarih'), 'entries', 'fa-award'],
    course: [T('Kurslar & eğitimler'), T('her satır: Kurs | Kurum | Tarih'), 'entries', 'fa-chalkboard-user'],
    vol:    [T('Gönüllülük'), T('her satır: Rol | Kurum | Tarih'), 'entries', 'fa-hand-holding-heart'],
    award:  [T('Ödüller & başarılar'), T('her satır: Başlık | Kurum | Tarih'), 'entries', 'fa-trophy'],
    pub:    [T('Yayınlar'), T('her satır: Başlık | Yayın yeri | Tarih'), 'entries', 'fa-book'],
    ref:    [T('Referanslar'), T('her satır: Ad Soyad | Unvan, Kurum | E-posta / telefon'), 'entries', 'fa-user-check'],
    club:   [T('Kulüpler & topluluklar'), T('her satır: Kulüp | Rol | Tarih'), 'entries', 'fa-people-group'],
    int:    [T('İlgi alanları'), T('virgülle ayır: Satranç, Fotoğrafçılık…'), 'chips', 'fa-heart'],
    tools:  [T('Araçlar & yazılımlar'), T('virgülle ayır: VS Code, Git, Figma…'), 'chips', 'fa-screwdriver-wrench'],
    custom: [T('Özel bölüm'), T('Başlığı kendin yaz. "A | B | C" satırı kayıt, "-" ile başlayan satır madde, diğerleri paragraf olur.'), 'entries', 'fa-pen'],
  };
  const SAMPLE = {
    ad: 'Zeynep Arslan', rol: 'Grafik Tasarımcı', mail: 'zeynep@ornek.com', tel: '+90 555 000 00 00', yer: 'İzmir, Türkiye',
    web: 'zeyneparslan.design', li: 'linkedin.com/in/zeyneparslan', gh: '',
    oz: 'Marka kimliği ve dijital arayüz tasarımı üzerine 4 yıllık deneyim. Sade ve işlevsel tasarımları seviyorum.',
    den: 'Kıdemli Tasarımcı | Nokta Ajans | 2023 – Devam\n- 12 markanın kimlik yenilemesini yönettim\n- Tasarım sistemini kurup ekibe eğitim verdim\nGrafik Tasarımcı | Mavi Stüdyo | 2021 – 2023',
    egt: 'Dokuz Eylül Üniversitesi | Grafik Tasarım | 2017 – 2021',
    bec: 'Figma, Illustrator, Marka kimliği, UI', dil: 'Türkçe, İngilizce',
    sections: [
      { type: 'proj', title: T('Projeler'), body: 'Kahve Durağı | Yerel kafe zinciri için marka kimliği | 2024\nŞehir Rehberi | Mobil uygulama arayüzü | 2023' },
      { type: 'cert', title: T('Sertifikalar'), body: 'Google UX Design | Coursera | 2022' },
      { type: 'int', title: T('İlgi alanları'), body: 'Analog fotoğraf, Seramik, Bisiklet' },
    ],
  };
  const val = k => (cvForm.elements[k]?.value || '').trim();
  const list = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
  const bare = u => u.replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/$/, '');

  /** "A | B | C" → kayıt, "- x" → madde (bir önceki kayda bağlanır), diğer satırlar → paragraf */
  function blockHtml(text) {
    const out = [];
    let ul = null;
    const closeUl = () => { if (ul) { out.push(`<ul>${ul.join('')}</ul>`); ul = null; } };
    String(text || '').split('\n').map(l => l.trim()).filter(Boolean).forEach(l => {
      if (/^[-•*]\s*/.test(l)) { (ul ||= []).push(`<li>${escHtml(l.replace(/^[-•*]\s*/, ''))}</li>`); return; }
      closeUl();
      if (l.includes('|')) {
        const [a, b, c] = l.split('|').map(x => (x || '').trim());
        out.push(`<div class="ex"><b>${escHtml(a)}</b><span>${escHtml(b)}${c ? (b ? ' · ' : '') + escHtml(c) : ''}</span></div>`);
      } else out.push(`<p class="ln">${escHtml(l)}</p>`);
    });
    closeUl();
    return out.join('');
  }
  const chipsHtml = items => items.length ? `<div class="chips">${items.map(s => `<i>${escHtml(s)}</i>`).join('')}</div>` : '';
  const sec = (title, inner) => inner ? `<section class="cv-s"><h5>${escHtml(title)}</h5>${inner}</section>` : '';

  function renderCV() {
    const ad = val('ad') || T('Adın Soyadın');
    const ini = ad.split(/\s+/).map(w => w[0] || '').join('').slice(0, 2).toLocaleUpperCase('tr-TR');
    const contact = [['✉', val('mail')], ['☎', val('tel')], ['⌖', val('yer')], ['🌐', val('web') && bare(val('web'))], ['in', val('li') && bare(val('li'))], ['gh', val('gh') && bare(val('gh'))]]
      .filter(([, v]) => v).map(([i, v]) => `<span><em>${i}</em> ${escHtml(v)}</span>`).join('');
    const ci = `<div class="ci">${contact}</div>`;
    const photo = state.photo ? `<img class="ph-img" src="${state.photo}" alt="">` : '';

    const summary = sec(T('Hakkımda'), val('oz') ? `<p>${escHtml(val('oz'))}</p>` : '');
    const exp = sec(T('Deneyim'), blockHtml(val('den')));
    const edu = sec(T('Eğitim'), blockHtml(val('egt')));
    const skills = sec(T('Beceriler'), chipsHtml(list(val('bec'))));
    const langs = sec(T('Diller'), chipsHtml(list(val('dil'))));
    const extraSide = [], extraBody = [];
    state.sections.forEach(s => {
      const def = SECTION_TYPES[s.type] || SECTION_TYPES.custom;
      const html = def[2] === 'chips' ? sec(s.title || def[0], chipsHtml(list(s.body))) : sec(s.title || def[0], blockHtml(s.body));
      (def[2] === 'chips' ? extraSide : extraBody).push(html);
    });

    cvPaper.className = 'paper-a4 t-' + state.tpl + (state.photo ? ' has-photo' : '');
    cvPaper.style.setProperty('--ac', state.color);
    cvPaper.innerHTML = state.tpl === 'modern'
      ? `<div class="side">${photo || `<div class="ph">${escHtml(ini)}</div>`}<h4>${escHtml(ad)}</h4><div class="role">${escHtml(val('rol'))}</div><h5>${T('İletişim')}</h5>${ci}${skills}${langs}${extraSide.join('')}</div><div class="body">${summary}${exp}${edu}${extraBody.join('')}</div>`
      : `<div class="body"><div class="head">${photo}<div><h4>${escHtml(ad)}</h4><div class="role">${escHtml(val('rol'))}</div>${ci}</div></div>${summary}${exp}${edu}${extraBody.join('')}${skills}${langs}${extraSide.join('')}</div>`;
    requestAnimationFrame(pageCount);
  }
  // Önizleme kaç A4 sayfası tutuyor?
  function pageCount() {
    const w = cvPaper.clientWidth;
    if (!w) return;
    const pages = cvPaper.scrollHeight / (w * 1.414);
    const el = $('#cv-pages');
    el.hidden = pages <= 1.02;
    el.textContent = `${T('Yaklaşık')} ${Math.ceil(pages - 0.02)} ${T('sayfa')} · ${T('tek sayfa için metni kısaltabilirsin')}`;
  }

  /* ── Ek bölümler: düzenleyici ── */
  const secWrap = $('#cv-sections');
  $('#cv-add-list').innerHTML = Object.entries(SECTION_TYPES).map(([k, [name, , , icon]]) =>
    `<button type="button" data-add="${k}"><i class="fa-solid ${icon}"></i> ${escHtml(name)}</button>`).join('');
  function drawSections() {
    secWrap.innerHTML = state.sections.map((s, i) => {
      const def = SECTION_TYPES[s.type] || SECTION_TYPES.custom;
      return `<div class="cv-sec" data-i="${i}">
        <div class="cv-sec-head">
          <i class="fa-solid ${def[3]}" aria-hidden="true"></i>
          <input class="cv-sec-title" value="${escHtml(s.title)}" maxlength="60" aria-label="${T('Bölüm başlığı')}" placeholder="${T('Bölüm başlığı')}">
          <button type="button" class="round-btn" data-mv="-1" aria-label="${T('Yukarı taşı')}" ${i ? '' : 'disabled'}><i class="fa-solid fa-arrow-up"></i></button>
          <button type="button" class="round-btn" data-mv="1" aria-label="${T('Aşağı taşı')}" ${i < state.sections.length - 1 ? '' : 'disabled'}><i class="fa-solid fa-arrow-down"></i></button>
          <button type="button" class="round-btn" data-rm aria-label="${T('Bölümü kaldır')}"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="inp"><label>${escHtml(def[1])}</label>${def[2] === 'chips'
          ? `<input class="cv-sec-body" value="${escHtml(s.body)}">`
          : `<textarea class="cv-sec-body" rows="3">${escHtml(s.body)}</textarea>`}</div>
      </div>`;
    }).join('');
  }
  $('#cv-add-list').addEventListener('click', e => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    if (state.sections.length >= 12) return;
    const def = SECTION_TYPES[b.dataset.add];
    state.sections.push({ type: b.dataset.add, title: b.dataset.add === 'custom' ? '' : def[0], body: '' });
    drawSections(); renderCV(); save();
    const last = secWrap.lastElementChild;
    (b.dataset.add === 'custom' ? last.querySelector('.cv-sec-title') : last.querySelector('.cv-sec-body')).focus();
  });
  secWrap.addEventListener('input', e => {
    const box = e.target.closest('.cv-sec'); if (!box) return;
    const s = state.sections[box.dataset.i];
    if (e.target.classList.contains('cv-sec-title')) s.title = e.target.value;
    if (e.target.classList.contains('cv-sec-body')) s.body = e.target.value;
    // cvForm'un genel input dinleyicisi de çalışır (çizer + kaydeder)
  });
  secWrap.addEventListener('click', e => {
    const box = e.target.closest('.cv-sec'); if (!box) return;
    const i = +box.dataset.i;
    if (e.target.closest('[data-rm]')) {
      const s = state.sections[i];
      if (s.body.trim() && !confirm(`"${s.title || T('Özel bölüm')}" ${T('bölümü silinsin mi?')}`)) return;
      state.sections.splice(i, 1);
    } else if (e.target.closest('[data-mv]')) {
      const j = i + +e.target.closest('[data-mv]').dataset.mv;
      if (j < 0 || j >= state.sections.length) return;
      [state.sections[i], state.sections[j]] = [state.sections[j], state.sections[i]];
    } else return;
    drawSections(); renderCV(); save();
  });

  /* ── Fotoğraf: kare kırpıp 360 px JPEG'e küçült (taslakta küçük yer kaplasın) ── */
  function syncPhoto() {
    $('#cv-photo-prev').innerHTML = state.photo ? `<img src="${state.photo}" alt="">` : '<i class="fa-regular fa-user"></i>';
    $('#cv-photo-del').hidden = !state.photo;
  }
  $('#cv-photo').addEventListener('change', async e => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
      const side = Math.min(img.naturalWidth, img.naturalHeight), size = 360;
      const c = Object.assign(document.createElement('canvas'), { width: size, height: size });
      c.getContext('2d').drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(img.src);
      state.photo = c.toDataURL('image/jpeg', .85);
      syncPhoto(); renderCV(); save();
    } catch { note.textContent = T('Fotoğraf okunamadı.'); }
  });
  $('#cv-photo-del').addEventListener('click', () => { state.photo = ''; syncPhoto(); renderCV(); save(); });

  function collect() {
    const data = { tpl: state.tpl, color: state.color, photo: state.photo, sections: state.sections };
    fields.forEach(k => { data[k] = cvForm.elements[k].value; });
    return data;
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(collect())); }
    catch { note.textContent = T('Taslak kaydedilemedi (tarayıcı depolama alanı dolu olabilir).'); }
  }
  function fill(data) {
    fields.forEach(k => { cvForm.elements[k].value = data[k] || ''; });
    state.tpl = data.tpl || 'modern';
    state.color = data.color || '#3b5bff';
    state.photo = typeof data.photo === 'string' && data.photo.startsWith('data:image/') ? data.photo : '';
    state.sections = Array.isArray(data.sections) ? data.sections.filter(s => s && SECTION_TYPES[s.type]).map(s => ({ type: s.type, title: String(s.title || ''), body: String(s.body || '') })) : [];
    $$('.seg button', cvForm).forEach(b => b.setAttribute('aria-pressed', b.dataset.t === state.tpl));
    $$('.swatches button', cvForm).forEach(b => b.setAttribute('aria-pressed', b.dataset.c === state.color));
    drawSections(); syncPhoto();
  }

  const note = $('#cv-note');
  // Kayıtlı taslak varsa onu, yoksa örnek bilgileri göster
  let draft = null;
  try { draft = JSON.parse(localStorage.getItem(STORE)); } catch {}
  fill(draft || SAMPLE);
  renderCV();
  addEventListener('resize', () => requestAnimationFrame(pageCount));

  cvForm.addEventListener('input', e => { if (e.target.id === 'cv-photo') return; renderCV(); save(); });
  $$('.seg button', cvForm).forEach(b => b.addEventListener('click', () => {
    state.tpl = b.dataset.t;
    $$('.seg button', cvForm).forEach(o => o.setAttribute('aria-pressed', o === b));
    renderCV(); save();
  }));
  $$('.swatches button', cvForm).forEach(b => b.addEventListener('click', () => {
    state.color = b.dataset.c;
    $$('.swatches button', cvForm).forEach(o => o.setAttribute('aria-pressed', o === b));
    renderCV(); save();
  }));
  $('#cv-sample').addEventListener('click', () => { fill(SAMPLE); renderCV(); save(); });
  $('#cv-clear').addEventListener('click', () => {
    if (!confirm(T('Tüm CV bilgileri silinsin mi?'))) return;
    fill({}); renderCV(); save();
  });

  // PDF: html2pdf yalnızca ilk tıklamada yüklenir (cv.php ile aynı kütüphane)
  let html2pdfReady = null;
  const loadHtml2pdf = () => html2pdfReady ||= (window.html2pdf ? Promise.resolve()
    : loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js'));

  const dlBtn = $('#cv-dl');

  // ── Bağlantıyla paylaş: CV sunucuya kaydedilir, ?cv=TOKEN bağlantısı oluşur.
  // Aynı tarayıcıdan tekrar paylaşınca aynı bağlantı güncellenir (anahtar localStorage'da).
  const SHARE = 'cvMakerShare';
  const shareUrl = token => `${location.origin}${location.pathname}?cv=${token}#cv-maker`;
  $('#cv-share').addEventListener('click', async () => {
    const btn = $('#cv-share');
    btn.disabled = true;
    note.textContent = T('Bağlantı oluşturuluyor…');
    let prev = {};
    try { prev = JSON.parse(localStorage.getItem(SHARE)) || {}; } catch {}
    try {
      const res = await fetch('php/cv_share.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: prev.token, key: prev.key, data: collect() }) });
      const r = await res.json();
      if (!r.success) throw new Error(r.message);
      try { localStorage.setItem(SHARE, JSON.stringify({ token: r.token, key: r.key })); } catch {}
      const link = shareUrl(r.token);
      try { await navigator.clipboard.writeText(link); note.textContent = `${T('Bağlantı kopyalandı:')} ${link}`; }
      catch { note.textContent = `${T('Bağlantı hazır:')} ${link}`; }
    } catch (err) {
      note.textContent = `${T('Bağlantı oluşturulamadı.')} ${err.message || ''}`;
    } finally {
      btn.disabled = false;
    }
  });

  // Paylaşılan bir bağlantıyla gelindiyse o CV'yi yükle
  const sharedToken = new URLSearchParams(location.search).get('cv');
  if (sharedToken) {
    fetch(`php/cv_share.php?t=${encodeURIComponent(sharedToken)}`)
      .then(r => r.json())
      .then(r => {
        if (!r.success) { note.textContent = r.message; return; }
        fill(r.data); renderCV();
        note.textContent = T('Paylaşılan CV yüklendi. Değiştirip yeniden paylaşabilirsin.');
        $('#cv-maker').scrollIntoView();
      })
      .catch(() => {});
  }
  dlBtn.addEventListener('click', async () => {
    dlBtn.disabled = true;
    const label = dlBtn.innerHTML;
    dlBtn.textContent = T('Hazırlanıyor…');
    // A4 genişliğinde (794px) ekran dışı bir kopya oluştur, böylece PDF her ekranda aynı çıkar
    const holder = document.createElement('div');
    holder.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;';
    const clone = cvPaper.cloneNode(true);
    clone.removeAttribute('id');
    clone.style.cssText += ';width:794px;min-height:1123px;font-size:12px;border-radius:0;box-shadow:none;';
    holder.appendChild(clone);
    document.body.appendChild(holder);
    try {
      await loadHtml2pdf();
      if (document.fonts) await document.fonts.ready;
      // Birden fazla sayfaysa: modern şablonun yan sütunu tüm sayfaları kaplasın
      const pages = Math.max(1, Math.ceil(clone.scrollHeight / 1123 - 0.02));
      clone.style.minHeight = `${pages * 1123}px`;
      const name = (val('ad') || 'cv').toLocaleLowerCase('tr-TR').replace(/\s+/g, '-');
      await window.html2pdf().set({
        margin: 0,
        filename: `${name}-cv.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['css'], avoid: ['.ex', '.cv-s h5', '.chips', 'li', 'p'] },
      }).from(clone).save();
      note.textContent = T('PDF indirildi.');
      track('cvmaker_pdf');
    } catch {
      note.textContent = T('PDF oluşturulamadı. İnternet bağlantını kontrol edip tekrar dene.');
    } finally {
      holder.remove();
      dlBtn.disabled = false;
      dlBtn.innerHTML = label;
    }
  });
}

/* ══════════════════════════════════════════════
   8. İLETİŞİM FORMU — validasyon + AJAX
══════════════════════════════════════════════ */
const contactForm = $('#contact-form');
const PAGE_OPENED = Date.now();

function showError(id, msg) {
  const el = document.getElementById(id);
  if (el) { el.textContent = msg; el.previousElementSibling?.classList.add('error'); }
}
function clearErrors() {
  $$('.form-error').forEach(e => { e.textContent = ''; });
  $$('.inp.error').forEach(e => e.classList.remove('error'));
  const status = $('#form-status');
  status.className = '';
  status.textContent = '';
}
function validateForm(data) {
  let valid = true;
  if (data.name.trim().length < 2) { showError('err-name', T('Ad en az 2 karakter olmalıdır.')); valid = false; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) { showError('err-email', T('Geçerli bir e-posta adresi girin.')); valid = false; }
  if (data.subject.trim().length < 3) { showError('err-subject', T('Konu en az 3 karakter olmalıdır.')); valid = false; }
  if (data.message.trim().length < 10) { showError('err-message', T('Mesaj en az 10 karakter olmalıdır.')); valid = false; }
  return valid;
}

if (contactForm) {
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();
    const formData = {
      website: $('#fwebsite')?.value || '',      // bot tuzağı (boş olmalı)
      elapsed: Date.now() - PAGE_OPENED,          // çok hızlı gönderim = bot
      name:    $('#fname').value,
      email:   $('#femail').value,
      subject: $('#fsubject').value,
      message: $('#fmessage').value,
    };
    if (!validateForm(formData)) return;

    const btn = $('#send-btn');
    const btnText = $('.btn-text', btn);
    const btnLoad = $('.btn-loader', btn);
    btn.disabled = true;
    btnText.style.display = 'none';
    btnLoad.style.display = 'inline';
    const status = $('#form-status');

    try {
      const res = await fetch('php/send_message.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message || 'Sunucu hatası');
      status.className = 'success';
      status.textContent = T('Mesajın alındı. En kısa sürede dönüş yapacağım.');
      contactForm.reset();
    } catch (err) {
      status.className = 'error';
      status.textContent = `${T('Gönderilemedi:')} ${err.message} ${T('İstersen doğrudan egekav@hotmail.com adresine yazabilirsin.')}`;
    } finally {
      btn.disabled = false;
      btnText.style.display = 'inline';
      btnLoad.style.display = 'none';
    }
  });
}

/* ══════════════════════════════════════════════
   8b. GÖRÜŞME AYARLA — gün/saat seç + talep (php/meet.php)
══════════════════════════════════════════════ */
(() => {
  const meetForm = $('#meet-form');
  if (!meetForm) return;
  const tabs = { msg: $('#tab-msg'), meet: $('#tab-meet') };
  const panes = { msg: contactForm, meet: meetForm };
  let loaded = false, slots = {}, day = null, time = null, len = 30;

  function showPane(which) {
    Object.entries(tabs).forEach(([k, b]) => b.setAttribute('aria-pressed', k === which));
    Object.entries(panes).forEach(([k, p]) => { p.hidden = k !== which; });
    if (which === 'meet' && !loaded) load();
  }
  tabs.msg.addEventListener('click', () => showPane('msg'));
  tabs.meet.addEventListener('click', () => showPane('meet'));
  if (location.hash === '#meet') { showPane('meet'); }

  const dayFmt = (d, o) => new Date(d + 'T12:00').toLocaleDateString(LOCALE, o);

  async function load() {
    loaded = true;
    try {
      const res = await fetch('php/meet.php', { cache: 'no-store' });
      const j = await res.json();
      if (!j.success) throw new Error(j.message);
      slots = j.data.slots || {}; len = j.data.len;
      $('#meet-intro').textContent = `${T('Staj, proje ya da tanışma için kısa bir görüntülü görüşme. Uygun bir gün ve saat seç.')} (${len} ${T('dk')} · ${j.data.where})`;
      drawDays();
    } catch {
      loaded = false;
      $('#meet-days').innerHTML = `<p class="meet-empty">${T('Takvim yüklenemedi. Mesaj sekmesinden yazabilirsin.')}</p>`;
    }
  }
  function drawDays() {
    const days = Object.keys(slots);
    if (!days.length) {
      $('#meet-days').innerHTML = `<p class="meet-empty">${T('Önümüzdeki günlerde boş saat kalmadı. Mesaj sekmesinden yazarsan birlikte bir saat buluruz.')}</p>`;
      $('#meet-slots').innerHTML = '';
      return;
    }
    if (!slots[day]) day = days[0];
    $('#meet-days').innerHTML = days.map(d => `<button type="button" role="option" data-day="${d}" aria-selected="${d === day}">
      <small>${escHtml(dayFmt(d, { weekday: 'short' }))}</small><b>${+d.slice(8)}</b><span>${escHtml(dayFmt(d, { month: 'short' }))}</span></button>`).join('');
    drawSlots();
  }
  function drawSlots() {
    $('#meet-slots').innerHTML = (slots[day] || []).map(t => `<button type="button" role="option" data-time="${t}" aria-selected="${t === time}">${t}</button>`).join('');
    syncPick();
  }
  function syncPick() {
    const ok = day && time && (slots[day] || []).includes(time);
    $('#meet-pick').textContent = ok ? `${dayFmt(day, { weekday: 'long', day: 'numeric', month: 'long' })} · ${time}` : T('Henüz saat seçilmedi.');
    $('#meet-send').disabled = !ok;
  }
  $('#meet-days').addEventListener('click', e => {
    const b = e.target.closest('[data-day]'); if (!b) return;
    day = b.dataset.day; time = null;
    $$('[data-day]', $('#meet-days')).forEach(x => x.setAttribute('aria-selected', x === b));
    drawSlots();
  });
  $('#meet-slots').addEventListener('click', e => {
    const b = e.target.closest('[data-time]'); if (!b) return;
    time = b.dataset.time;
    $$('[data-time]', $('#meet-slots')).forEach(x => x.setAttribute('aria-selected', x === b));
    syncPick();
  });

  meetForm.addEventListener('submit', async e => {
    e.preventDefault();
    const st = $('#meet-status');
    const f = meetForm.elements;
    const say = (type, text) => { st.className = `gb-status ${type}`; st.textContent = text; };
    if (f.name.value.trim().length < 2) return say('error', T('Ad en az 2 karakter olmalıdır.'));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim())) return say('error', T('Geçerli bir e-posta adresi girin.'));
    if (f.topic.value.trim().length < 5) return say('error', T('Ne konuşmak istediğini kısaca yaz.'));
    const btn = $('#meet-send');
    btn.disabled = true;
    try {
      const res = await fetch('php/meet.php', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: f.name.value, email: f.email.value, topic: f.topic.value, slot: `${day} ${time}`, website: f.website.value, elapsed: Date.now() - PAGE_OPENED }),
      });
      const j = await res.json();
      if (!j.success) {
        if (res.status === 409) { time = null; loaded = false; await load(); }
        throw new Error(j.message);
      }
      say('success', `${T('Talebin alındı:')} ${$('#meet-pick').textContent}. ${T('Onaylayınca e-postayla görüşme bağlantısını göndereceğim.')}`);
      slots[day] = (slots[day] || []).filter(t => t !== time);
      if (!slots[day].length) delete slots[day];
      time = null; f.topic.value = '';
      drawDays();
    } catch (err) {
      say('error', `${T('Gönderilemedi:')} ${err.message}`);
      syncPick();
    }
  });
})();

/* ══════════════════════════════════════════════
   9. SAAT + HAVA DURUMU (Open-Meteo)
══════════════════════════════════════════════ */
const wTime = $('#w-time');
const wSec  = $('#w-sec');
const wDate = $('#w-date');

function tickClock() {
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  wTime.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  wSec.textContent  = pad(now.getSeconds());
  wDate.textContent = now.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
}
if (wTime) { tickClock(); setInterval(tickClock, 1000); }

// WMO hava kodu → [açıklama, gündüz ikonu, gece ikonu]
const WEATHER_CODES = {
  0: ['Açık', '☀️', '🌙'], 1: ['Az bulutlu', '🌤️', '🌙'], 2: ['Parçalı bulutlu', '⛅', '☁️'], 3: ['Kapalı', '☁️', '☁️'],
  45: ['Sisli', '🌫️', '🌫️'], 48: ['Kırağılı sis', '🌫️', '🌫️'],
  51: ['Hafif çisenti', '🌦️', '🌧️'], 53: ['Çisenti', '🌦️', '🌧️'], 55: ['Yoğun çisenti', '🌧️', '🌧️'],
  56: ['Donan çisenti', '🌧️', '🌧️'], 57: ['Donan çisenti', '🌧️', '🌧️'],
  61: ['Hafif yağmur', '🌦️', '🌧️'], 63: ['Yağmurlu', '🌧️', '🌧️'], 65: ['Şiddetli yağmur', '🌧️', '🌧️'],
  66: ['Donan yağmur', '🌧️', '🌧️'], 67: ['Donan yağmur', '🌧️', '🌧️'],
  71: ['Hafif kar', '🌨️', '🌨️'], 73: ['Karlı', '❄️', '❄️'], 75: ['Yoğun kar', '❄️', '❄️'], 77: ['Kar taneli', '🌨️', '🌨️'],
  80: ['Sağanak', '🌦️', '🌧️'], 81: ['Sağanak', '🌧️', '🌧️'], 82: ['Şiddetli sağanak', '⛈️', '⛈️'],
  85: ['Kar sağanağı', '🌨️', '🌨️'], 86: ['Yoğun kar sağanağı', '❄️', '❄️'],
  95: ['Gök gürültülü', '⛈️', '⛈️'], 96: ['Dolu ile fırtına', '⛈️', '⛈️'], 99: ['Dolu ile fırtına', '⛈️', '⛈️'],
};
const WEATHER_EN = { 0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Rime fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle',
  56: 'Freezing drizzle', 57: 'Freezing drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Freezing rain', 71: 'Light snow', 73: 'Snow',
  75: 'Heavy snow', 77: 'Snow grains', 80: 'Showers', 81: 'Showers', 82: 'Violent showers', 85: 'Snow showers', 86: 'Heavy snow showers', 95: 'Thunderstorm', 96: 'Hailstorm', 99: 'Hailstorm' };
const DEFAULT_LOC = { lat: 41.0082, lon: 28.9784, name: 'İstanbul' };
function loadLoc() { try { return JSON.parse(localStorage.getItem('weatherLoc')) || DEFAULT_LOC; } catch { return DEFAULT_LOC; } }
function saveLoc(loc) { try { localStorage.setItem('weatherLoc', JSON.stringify(loc)); } catch {} }
let weatherLoc = loadLoc();

function skyFor(code, isDay) {
  if (code >= 95) return 'storm';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  const rainy = code >= 51, cloudy = code >= 2;
  if (!isDay) return cloudy ? 'night-cloud' : 'night-clear';
  return rainy ? 'day-rain' : cloudy ? 'day-cloud' : 'day-clear';
}

async function loadWeather() {
  const desc = $('#w-desc');
  $('#w-city-name').textContent = weatherLoc.name;
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${weatherLoc.lat}&longitude=${weatherLoc.lon}` +
                `&current=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=5&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    const { current: c, daily: d } = await res.json();

    // Önümüzdeki 4 gün (bugün hariç)
    $('#w-forecast').innerHTML = d.time.slice(1, 5).map((day, i) => {
      const name = new Date(day + 'T12:00').toLocaleDateString(LOCALE, { weekday: 'short' });
      const icon = (WEATHER_CODES[d.weather_code[i + 1]] || ['', '🌡️'])[1];
      return `<div class="fc-day"><span class="fc-name">${name}</span><span>${icon}</span>` +
             `<span class="fc-temp">${Math.round(d.temperature_2m_max[i + 1])}° <span>${Math.round(d.temperature_2m_min[i + 1])}°</span></span></div>`;
    }).join('');
    let [label, dayIcon, nightIcon] = WEATHER_CODES[c.weather_code] || ['—', '🌡️', '🌡️'];
    if (LANG === 'en') label = WEATHER_EN[c.weather_code] || label;
    $('#w-temp').textContent = `${Math.round(c.temperature_2m)}°`;
    $('#w-icon').textContent = c.is_day ? dayIcon : nightIcon;
    $('#w-hl').textContent   = `· Y:${Math.round(d.temperature_2m_max[0])}° D:${Math.round(d.temperature_2m_min[0])}°`;
    desc.textContent = label;
    $('#weather-widget').dataset.sky = skyFor(c.weather_code, c.is_day);
  } catch {
    desc.textContent = T('Hava durumu alınamadı');
  }
}

const cityBtn = $('#w-city');
if (cityBtn) {
  loadWeather();
  setInterval(loadWeather, 15 * 60 * 1000);
  cityBtn.addEventListener('click', () => {
    if (!navigator.geolocation) return;
    cityBtn.classList.add('loading');
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      let name = T('Konumum');
      try {
        const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${coords.latitude}&longitude=${coords.longitude}&localityLanguage=${LANG}`);
        const g = await r.json();
        name = g.city || g.locality || g.principalSubdivision || name;
      } catch {}
      weatherLoc = { lat: coords.latitude, lon: coords.longitude, name };
      saveLoc(weatherLoc);
      await loadWeather();
      cityBtn.classList.remove('loading');
    }, () => cityBtn.classList.remove('loading'), { timeout: 10000 });
  });
}

/* ══════════════════════════════════════════════
   10. CV POPUP — cv.php'yi sayfadan ayrılmadan önizle / indir
══════════════════════════════════════════════ */
const cvModal = $('#cv-modal');
if (cvModal && typeof cvModal.showModal === 'function') {
  const frame   = $('#cv-frame');
  const dlBtn   = $('#cv-download');
  const dlLabel = $('span', dlBtn);
  let frameReady = null;

  const loadFrame = () => frameReady ||= new Promise((resolve) => {
    frame.addEventListener('load', () => { cvModal.classList.add('loaded'); resolve(); }, { once: true });
    frame.src = 'cv.php?embed=1';
  });

  const downloadCv = async () => {
    await loadFrame();
    const win = frame.contentWindow;
    if (!win || typeof win.downloadPdf !== 'function') { window.open('cv.php?download=1', '_blank'); return; }
    dlBtn.disabled = true; dlLabel.textContent = T('Hazırlanıyor…');
    track('cv_download');
    try {
      if (win.document.fonts) await win.document.fonts.ready;
      await win.downloadPdf();
    } finally {
      dlBtn.disabled = false; dlLabel.textContent = T('PDF indir');
    }
  };
  const openCv = (autoDownload) => {
    cvModal.showModal();
    document.body.classList.add('cv-locked');
    loadFrame().then(() => { if (autoDownload) downloadCv(); });
  };

  $$('[data-cv-open]').forEach(a => a.addEventListener('click', (e) => {
    e.preventDefault();
    openCv(a.dataset.cvOpen === 'download');
  }));
  dlBtn.addEventListener('click', downloadCv);
  $('#cv-print').addEventListener('click', async () => {
    await loadFrame();
    frame.contentWindow.focus();
    frame.contentWindow.print();
  });
  $('#cv-close').addEventListener('click', () => cvModal.close());
  cvModal.addEventListener('close', () => document.body.classList.remove('cv-locked'));
  cvModal.addEventListener('click', (e) => { if (e.target === cvModal) cvModal.close(); });
}

/* ══════════════════════════════════════════════
   11. KÜÇÜK İŞLER
══════════════════════════════════════════════ */
const yearEl = $('#year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

const copyBtn = $('#copy-mail');
if (copyBtn) {
  const lbl = $('#copy-lbl');
  const reset = () => setTimeout(() => { lbl.textContent = T('E-posta · kopyalamak için tıkla'); }, 1800);
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('egekav@hotmail.com');
      lbl.textContent = T('Kopyalandı');
    } catch {
      window.location.href = 'mailto:egekav@hotmail.com';
    }
    reset();
  });
}

/* ══════════════════════════════════════════════
   12. GITHUB — herkese açık repolar (php/github.php, 1 saat önbellek)
══════════════════════════════════════════════ */
const ghSection = $('#github');
if (ghSection) {
  const LANG_COLORS = { JavaScript: '#f1e05a', PHP: '#4F5D95', Java: '#b07219', HTML: '#e34c26', CSS: '#563d7c', Python: '#3572A5', TypeScript: '#3178c6', 'C#': '#178600', 'C++': '#f34b7d', C: '#555555', Kotlin: '#A97BFF', Swift: '#F05138' };
  const ghObserver = new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting) return;
    ghObserver.disconnect();
    fetch('php/github.php').then(r => r.json()).then(d => {
      if (!d.success || !d.repos.length) return;   // repo yoksa bölüm gizli kalır
      ghSection.hidden = false;
      $('#gh-grid').innerHTML = d.repos.map(r => `
        <a class="card gh-card" href="${escHtml(r.url)}" target="_blank" rel="noopener">
          <h3><i class="fa-regular fa-folder"></i>${escHtml(r.name)}</h3>
          <p>${escHtml(r.description || '')}</p>
          <div class="gh-meta">
            ${r.language ? `<span><i class="gh-dot" style="background:${LANG_COLORS[r.language] || '#8b8b92'}"></i>${escHtml(r.language)}</span>` : ''}
            ${r.stars ? `<span><i class="fa-regular fa-star"></i> ${r.stars}</span>` : ''}
            ${r.updated ? `<span>${T('güncellendi')} ${new Date(r.updated + 'T12:00').toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' })}</span>` : ''}
          </div>
        </a>`).join('');
      $('#gh-langs').innerHTML = Object.entries(d.languages || {}).slice(0, 6)
        .map(([l, n]) => `<span><i class="gh-dot" style="background:${LANG_COLORS[l] || '#8b8b92'}"></i>${escHtml(l)} · ${n}</span>`).join('');
      requestFrame();
    }).catch(() => {});
  }, { rootMargin: '600px' });
  // Bölüm gizliyken gözlenemez; projeler bölümüne yaklaşınca yükle
  ghObserver.observe($('#projects'));
}
