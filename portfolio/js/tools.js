/**
 * ARAÇLAR — tools.js
 * Araç listesi, arama + QR (11 tür), döviz, 15 birim kategorisi, sayı tabanı, renk,
 * pomodoro, kronometre, PDF birleştir/ayır, görsel dönüştür, görselden PDF,
 * metin dönüştürücü, kodlayıcı, şifre oluşturucu, JSON, kelime sayacı, görsel sıkıştırma.
 * Kariyer / öğrenci / geliştirici araçları: js/tools-extra.js
 * Hepsi tarayıcıda çalışır.
 */

/* ══════════════ ORTAK ══════════════ */
const $ = id => document.getElementById(id);
const root = document.documentElement;
const escHtml = str => String(str).replace(/[&<>"']/g, s => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]));
const fmtSize = b => b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`;
const fmtNum = (x, max = 6) => {
  if (!isFinite(x)) return '—';
  const a = Math.abs(x);
  if (a !== 0 && (a < 1e-6 || a >= 1e15)) return x.toExponential(4).replace('.', ',');
  return x.toLocaleString('tr-TR', { maximumFractionDigits: max });
};

function setCookie(name, value, days = 365) {
  document.cookie = `${name}=${value}; expires=${new Date(Date.now() + days * 864e5).toUTCString()}; path=/; SameSite=Lax`;
}
const themeBtn = $('theme-toggle');
const currentTheme = () => root.getAttribute('data-theme') || 'light';
const syncThemeIcon = () => { themeBtn.innerHTML = currentTheme() === 'dark' ? '<i class="fa-solid fa-sun"></i><span>Açık tema</span>' : '<i class="fa-solid fa-moon"></i><span>Koyu tema</span>'; };
syncThemeIcon();
themeBtn.addEventListener('click', () => {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next); setCookie('theme', next); syncThemeIcon();
});
$('hamburger').addEventListener('click', () => { const open = $('nav-links').classList.toggle('open'); $('hamburger').classList.toggle('open', open); $('hamburger').setAttribute('aria-expanded', open); });
$('year').textContent = new Date().getFullYear();

let toastTimer;
function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast('Kopyalandı'); }
  catch { toast('Kopyalanamadı'); }
}
function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/* ══════════════ BİRİM TANIMLARI ══════════════ */
// Her birim: [ad, temel birime çarpan]. Sıcaklık ve yakıt özel fonksiyonla çevrilir.
const UNIT_CATS = {
  uzunluk: { name: 'Uzunluk', icon: 'fa-ruler', desc: 'Nanometreden ışık yılına kadar metrik ve imparatorluk birimleri.', def: ['m', 'ft'], units: {
    nm: ['Nanometre', 1e-9], um: ['Mikrometre', 1e-6], mm: ['Milimetre', 1e-3], cm: ['Santimetre', .01], dm: ['Desimetre', .1],
    m: ['Metre', 1], km: ['Kilometre', 1000], in: ['İnç', .0254], ft: ['Fit', .3048], yd: ['Yarda', .9144],
    mi: ['Mil', 1609.344], nmi: ['Deniz mili', 1852], au: ['Astronomik birim', 149597870700], ly: ['Işık yılı', 9.4607304725808e15] } },
  alan: { name: 'Alan', icon: 'fa-vector-square', desc: 'Metrekare, dönüm, hektar, akre, milkare ve daha fazlası.', def: ['m2', 'donum'], units: {
    mm2: ['Milimetrekare', 1e-6], cm2: ['Santimetrekare', 1e-4], m2: ['Metrekare', 1], donum: ['Dönüm', 1000], ha: ['Hektar', 1e4],
    km2: ['Kilometrekare', 1e6], in2: ['İnçkare', .00064516], ft2: ['Fitkare', .09290304], yd2: ['Yardakare', .83612736],
    ac: ['Akre', 4046.8564224], mi2: ['Milkare', 2589988.110336] } },
  hacim: { name: 'Hacim', icon: 'fa-flask', desc: 'Litre, metreküp, galon ve mutfak ölçüleri (su bardağı, kaşık).', def: ['l', 'galus'], units: {
    ml: ['Mililitre', .001], cl: ['Santilitre', .01], dl: ['Desilitre', .1], l: ['Litre', 1], m3: ['Metreküp', 1000],
    cm3: ['Santimetreküp', .001], tsp: ['Çay kaşığı (5 ml)', .005], tbsp: ['Yemek kaşığı (15 ml)', .015],
    cay: ['Çay bardağı (100 ml)', .1], su: ['Su bardağı (200 ml)', .2], cupus: ['Cup (ABD)', .2365882365],
    flozus: ['Sıvı ons (ABD)', .0295735295625], ptus: ['Pint (ABD)', .473176473], qtus: ['Quart (ABD)', .946352946],
    galus: ['Galon (ABD)', 3.785411784], galuk: ['Galon (İngiltere)', 4.54609], in3: ['İnçküp', .016387064], ft3: ['Fitküp', 28.316846592],
    bbl: ['Varil (petrol)', 158.987294928] } },
  agirlik: { name: 'Ağırlık', icon: 'fa-weight-hanging', desc: 'Miligramdan tona; ons, pound, stone ve karat.', def: ['kg', 'lb'], units: {
    mg: ['Miligram', 1e-6], g: ['Gram', .001], kg: ['Kilogram', 1], t: ['Ton', 1000], ct: ['Karat', .0002],
    oz: ['Ons', .028349523125], lb: ['Pound', .45359237], st: ['Stone', 6.35029318],
    tus: ['Kısa ton (ABD)', 907.18474], tuk: ['Uzun ton (İngiltere)', 1016.0469088] } },
  sicaklik: { name: 'Sıcaklık', icon: 'fa-temperature-half', desc: 'Celsius, Fahrenheit, Kelvin ve Rankine.', def: ['c', 'f'], units: {
    c: ['Celsius (°C)'], f: ['Fahrenheit (°F)'], k: ['Kelvin (K)'], r: ['Rankine (°R)'] },
    toBase: (v, u) => ({ c: v + 273.15, f: (v - 32) * 5 / 9 + 273.15, k: v, r: v * 5 / 9 }[u]),
    fromBase: (v, u) => ({ c: v - 273.15, f: (v - 273.15) * 9 / 5 + 32, k: v, r: v * 9 / 5 }[u]) },
  hiz: { name: 'Hız', icon: 'fa-gauge-high', desc: 'km/sa, m/sn, mil/sa, knot, Mach ve ışık hızı.', def: ['kmh', 'mph'], units: {
    ms: ['Metre/saniye', 1], kmh: ['Kilometre/saat', 1 / 3.6], mph: ['Mil/saat', .44704], kn: ['Knot', 1852 / 3600],
    fts: ['Fit/saniye', .3048], mach: ['Mach (deniz seviyesi)', 340.29], c: ['Işık hızı', 299792458] } },
  sure: { name: 'Zaman birimi', icon: 'fa-hourglass-half', desc: 'Nanosaniyeden yüzyıla.', def: ['h', 'min'], units: {
    ns: ['Nanosaniye', 1e-9], us: ['Mikrosaniye', 1e-6], ms: ['Milisaniye', .001], s: ['Saniye', 1], min: ['Dakika', 60],
    h: ['Saat', 3600], d: ['Gün', 86400], w: ['Hafta', 604800], mo: ['Ay (ortalama)', 2629746], y: ['Yıl (365,25 gün)', 31557600],
    dec: ['On yıl', 315576000], cen: ['Yüzyıl', 3155760000] } },
  veri: { name: 'Veri boyutu', icon: 'fa-database', desc: 'Bit, bayt ve hem 1000 (KB, MB) hem 1024 (KiB, MiB) tabanlı birimler.', def: ['GB', 'MB'], units: {
    bit: ['Bit', 1 / 8], B: ['Bayt (B)', 1], KB: ['Kilobayt (KB)', 1e3], MB: ['Megabayt (MB)', 1e6], GB: ['Gigabayt (GB)', 1e9],
    TB: ['Terabayt (TB)', 1e12], PB: ['Petabayt (PB)', 1e15], KiB: ['Kibibayt (KiB)', 1024], MiB: ['Mebibayt (MiB)', 1048576],
    GiB: ['Gibibayt (GiB)', 1073741824], TiB: ['Tebibayt (TiB)', 1099511627776], Kb: ['Kilobit (Kb)', 125], Mb: ['Megabit (Mb)', 125000],
    Gb: ['Gigabit (Gb)', 125000000] } },
  enerji: { name: 'Enerji', icon: 'fa-bolt', desc: 'Joule, kalori, kilovatsaat, BTU ve elektronvolt.', def: ['kcal', 'kj'], units: {
    j: ['Joule', 1], kj: ['Kilojoule', 1000], mj: ['Megajoule', 1e6], cal: ['Kalori', 4.184], kcal: ['Kilokalori', 4184],
    wh: ['Watt-saat', 3600], kwh: ['Kilovat-saat', 3.6e6], btu: ['BTU', 1055.05585262], ev: ['Elektronvolt', 1.602176634e-19],
    ftlb: ['Fit-pound', 1.3558179483] } },
  guc: { name: 'Güç', icon: 'fa-plug', desc: 'Watt, kilowatt, beygir gücü ve BTU/saat.', def: ['kw', 'ps'], units: {
    w: ['Watt', 1], kw: ['Kilowatt', 1000], mw: ['Megawatt', 1e6], hp: ['Beygir gücü (mekanik, hp)', 745.69987158],
    ps: ['Beygir gücü (metrik, PS)', 735.49875], btuh: ['BTU/saat', .29307107], kcalh: ['Kilokalori/saat', 1.163] } },
  basinc: { name: 'Basınç', icon: 'fa-gauge', desc: 'Pascal, bar, atmosfer, psi ve mmHg.', def: ['bar', 'psi'], units: {
    pa: ['Pascal', 1], hpa: ['Hektopascal', 100], kpa: ['Kilopascal', 1000], mpa: ['Megapascal', 1e6], bar: ['Bar', 1e5],
    mbar: ['Milibar', 100], atm: ['Atmosfer', 101325], psi: ['Psi', 6894.757293168], mmhg: ['mmHg', 133.322387415],
    inhg: ['inHg', 3386.388640341], torr: ['Torr', 101325 / 760] } },
  aci: { name: 'Açı', icon: 'fa-compass-drafting', desc: 'Derece, radyan, grad, dakika ve saniye.', def: ['deg', 'rad'], units: {
    deg: ['Derece', 1], rad: ['Radyan', 180 / Math.PI], grad: ['Grad', .9], arcmin: ['Açı dakikası', 1 / 60],
    arcsec: ['Açı saniyesi', 1 / 3600], turn: ['Tam tur', 360] } },
  yakit: { name: 'Yakıt tüketimi', icon: 'fa-gas-pump', desc: 'L/100 km, km/L ve mil/galon (ABD/İngiltere).', def: ['l100', 'mpgus'], units: {
    l100: ['Litre/100 km'], kml: ['Kilometre/litre'], mpgus: ['Mil/galon (ABD)'], mpguk: ['Mil/galon (İngiltere)'] },
    // Temel birim: km/L
    toBase: (v, u) => ({ l100: 100 / v, kml: v, mpgus: v * .425143707, mpguk: v * .354006189 }[u]),
    fromBase: (v, u) => ({ l100: 100 / v, kml: v, mpgus: v / .425143707, mpguk: v / .354006189 }[u]) },
  frekans: { name: 'Frekans', icon: 'fa-wave-square', desc: 'Hertz, kilohertz, megahertz, gigahertz ve devir/dakika.', def: ['mhz', 'khz'], units: {
    hz: ['Hertz', 1], khz: ['Kilohertz', 1e3], mhz: ['Megahertz', 1e6], ghz: ['Gigahertz', 1e9], rpm: ['Devir/dakika (rpm)', 1 / 60] } },
};

/* ══════════════ ARAÇ LİSTESİ ══════════════ */
// [başlık, çerçeve rengi (tools.css › data-tone), araçlar]
const GROUPS = [
  ['Dosya dönüştür', 'cobalt', [
    { id: 'belge', name: 'Word / PowerPoint / Excel → PDF', icon: 'fa-file-export' },
    { id: 'pdf-word', name: 'PDF → Word', icon: 'fa-file-word' },
    { id: 'pdf-pptx', name: 'PDF → PowerPoint', icon: 'fa-file-powerpoint' },
    { id: 'pdf-gorsel', name: 'PDF → JPG / PNG', icon: 'fa-file-image' },
    { id: 'gorsel-pdf', name: 'Görselden PDF', icon: 'fa-file-pdf' },
    { id: 'tablo', name: 'Excel ↔ CSV / JSON', icon: 'fa-file-excel' },
    { id: 'heic', name: 'HEIC / SVG → JPG', icon: 'fa-mobile-screen' },
    { id: 'ses', name: 'Ses dönüştür (MP3, WAV)', icon: 'fa-file-audio' },
  ]],
  ['PDF & görsel', 'sun', [
    { id: 'pdf', name: 'PDF birleştir', icon: 'fa-layer-group' },
    { id: 'pdf-ayir', name: 'PDF ayır', icon: 'fa-scissors' },
    { id: 'donustur', name: 'Görsel dönüştür', icon: 'fa-image' },
    { id: 'sikistir', name: 'Görsel sıkıştır', icon: 'fa-compress' },
    { id: 'ico', name: 'Favicon & ICO', icon: 'fa-icons' },
  ]],
  ['Öğrenci', 'plum', [
    { id: 'gano', name: 'Not ortalaması', icon: 'fa-graduation-cap' },
    { id: 'devamsizlik', name: 'Devamsızlık', icon: 'fa-user-clock' },
    { id: 'sinav', name: 'Sınav planı', icon: 'fa-hourglass-half' },
    { id: 'ders', name: 'Ders programı', icon: 'fa-calendar-week' },
    { id: 'kart', name: 'Bilgi kartları', icon: 'fa-layer-group' },
  ]],
  ['Kariyer', 'hot', [
    { id: 'ilan', name: 'İlan–CV eşleştirici', icon: 'fa-magnifying-glass-chart' },
    { id: 'onyazi', name: 'Ön yazı oluşturucu', icon: 'fa-envelope-open-text' },
    { id: 'linkedin', name: 'LinkedIn başlık & özet', icon: 'fa-id-badge' },
    { id: 'mulakat', name: 'Mülakat kartları', icon: 'fa-user-tie' },
    { id: 'basvuru', name: 'Başvuru takip panosu', icon: 'fa-table-columns' },
    { id: 'maas', name: 'Net–brüt maaş', icon: 'fa-money-bill-wave' },
  ]],
  ['Geliştirici', 'cobalt', [
    { id: 'regex', name: 'Regex test', icon: 'fa-asterisk' },
    { id: 'sql', name: 'SQL oyun alanı', icon: 'fa-database' },
    { id: 'readme', name: 'README oluşturucu', icon: 'fa-file-lines' },
    { id: 'kontrast', name: 'Renk kontrastı', icon: 'fa-circle-half-stroke' },
    { id: 'kodgorsel', name: 'Kod görseli', icon: 'fa-image' },
    { id: 'zaman', name: 'Zaman damgası & cron', icon: 'fa-clock-rotate-left' },
    { id: 'proje-oner', name: 'Bana proje öner', icon: 'fa-lightbulb' },
  ]],
  ['Metin', 'sun', [
    { id: 'metin', name: 'Metin dönüştürücü', icon: 'fa-font' },
    { id: 'kodla', name: 'Base64 / URL kodla', icon: 'fa-code' },
    { id: 'slug', name: 'Slug dönüştürücü', icon: 'fa-link' },
    { id: 'json', name: 'JSON biçimlendirici', icon: 'fa-file-code' },
    { id: 'sayac', name: 'Kelime sayacı', icon: 'fa-calculator' },
  ]],
  ['Çeviriciler', 'plum', [
    { id: 'doviz', name: 'Döviz', icon: 'fa-coins' },
    ...Object.entries(UNIT_CATS).map(([id, c]) => ({ id, name: c.name, icon: c.icon, panel: 'unit' })),
    { id: 'taban', name: 'Sayı tabanı', icon: 'fa-hashtag' },
    { id: 'renk', name: 'Renk kodu', icon: 'fa-palette' },
  ]],
  ['QR & şifre', 'hot', [
    { id: 'qr', name: 'QR kod oluşturucu', icon: 'fa-qrcode' },
    { id: 'sifre', name: 'Şifre oluşturucu', icon: 'fa-key' },
  ]],
  ['Süre tut', 'cobalt', [
    { id: 'pomodoro', name: 'Pomodoro', icon: 'fa-stopwatch' },
    { id: 'kronometre', name: 'Kronometre', icon: 'fa-clock' },
  ]],
];
const ALIASES = { birim: 'uzunluk' };
const TOOL_MAP = Object.fromEntries(GROUPS.flatMap(([, tone, items]) => items.map(t => [t.id, { ...t, tone }])));
const toolBtn = (t, cls) => `<button class="${cls}" data-tool="${t.id}" type="button"><i class="fa-solid ${t.icon}" aria-hidden="true"></i><span>${t.name}</span></button>`;

$('sb-groups').innerHTML = GROUPS.map(([title, , items]) => `
  <div class="sb-group"><h4>${title}</h4>${items.map(t => toolBtn(t, 'sb-item')).join('')}</div>`).join('') + '<p class="sb-empty" hidden>Sonuç yok</p>';
$('ix-groups').innerHTML = GROUPS.map(([title, tone, items]) => `
  <section class="ix-g${items.length < 3 ? ' half' : ''}" data-tone="${tone}"><h2>${title}<small>${items.length} araç</small></h2>
    <div class="ix-list">${items.map(t => toolBtn(t, 'ix-item')).join('')}</div></section>`).join('') + '<p class="ix-empty" hidden></p>';

/* Arama: araç adında, bölüm adında ve açıklamasında arar; "sifre" yazınca "Şifre"yi de bulur */
const fold = t => t.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
const SEARCH = Object.fromEntries(GROUPS.flatMap(([title, , items]) => items.map(t => {
  const head = t.panel ? null : document.querySelector(`#p-${t.id} .tp-head div`);
  return [t.id, { name: fold(t.name), all: fold(`${t.name} ${title} ${t.panel ? `${UNIT_CATS[t.id].desc} birim çevir ${Object.values(UNIT_CATS[t.id].units).map(u => u[0]).join(' ')}` : head?.textContent || ''}`) }];
})));
function filterTools(box, query) {
  const words = fold(query.trim()).split(/\s+/).filter(Boolean);
  const score = id => words.every(w => SEARCH[id].name.includes(w)) ? 2 : words.every(w => SEARCH[id].all.includes(w)) ? 1 : 0;
  let best = null;
  box.querySelectorAll('.sb-group, .ix-g').forEach(g => {
    let vis = 0;
    g.querySelectorAll('[data-tool]').forEach(b => {
      const n = score(b.dataset.tool);
      b.hidden = !n; vis += n > 0;
      if (words.length && n > (best?.n || 0)) best = { n, id: b.dataset.tool };
    });
    g.hidden = !vis;
  });
  const empty = box.querySelector('.sb-empty, .ix-empty');
  empty.hidden = !words.length || !!best;
  empty.textContent = `“${query.trim()}” için araç bulunamadı.`;
  return best?.id;
}
[['sb-search', 'sb-groups'], ['ix-search', 'ix-groups']].forEach(([input, box]) => {
  $(input).addEventListener('input', e => {
    filterTools($(box), e.target.value);
    if (input === 'ix-search') $('ix-recent').hidden = !!e.target.value.trim() || !$('ix-recent-list').children.length;
  });
  $(input).addEventListener('keydown', e => {
    if (e.key === 'Enter') { const id = filterTools($(box), e.target.value); if (id) openTool(id); }
    if (e.key === 'Escape' && e.target.value) { e.preventDefault(); e.target.value = ''; e.target.dispatchEvent(new Event('input')); }
  });
});
addEventListener('keydown', e => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName);
  if (!((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') && !(e.key === '/' && !typing)) return;
  e.preventDefault();
  const ix = document.body.dataset.view === 'index';
  if (!ix && innerWidth <= 900) setSidebar(true);
  $(ix ? 'ix-search' : 'sb-search').focus(); $(ix ? 'ix-search' : 'sb-search').select();
});

/* Son kullanılanlar (yalnızca bu tarayıcıda) */
const RECENT = 'recentTools';
const recent = () => { try { return (JSON.parse(localStorage.getItem(RECENT)) || []).filter(id => TOOL_MAP[id]); } catch { return []; } };
function drawRecent() {
  const ids = recent();
  $('ix-recent').hidden = !ids.length;
  $('ix-recent-list').innerHTML = ids.map(id => toolBtn(TOOL_MAP[id], 'ix-chip')).join('');
}

function setSidebar(open) {
  $('sidebar').classList.toggle('open', open);
  $('sb-current').setAttribute('aria-expanded', open);
  document.body.classList.toggle('sb-open', open);
}
$('sb-current').addEventListener('click', () => setSidebar(!$('sidebar').classList.contains('open')));

const initialized = new Set();
/** id boşsa araç listesi açılır. push: adres çubuğuna yeni kayıt ekle (geri tuşu çalışsın). */
function openTool(id, push = true) {
  id = ALIASES[id] || id;
  const tool = TOOL_MAP[id], body = document.body;
  if (push && location.hash.slice(1) !== (tool ? id : '')) history.pushState(null, '', tool ? '#' + id : location.pathname + location.search);
  setSidebar(false);
  body.dataset.view = tool ? 'tool' : 'index';
  body.dataset.tone = tool ? tool.tone : 'hot';
  document.querySelectorAll('.tool-panel').forEach(p => p.classList.toggle('active', !!tool && p.id === 'p-' + (tool.panel || id)));
  document.querySelectorAll('.sb-item').forEach(b => {
    const on = b.dataset.tool === id;
    b.classList.toggle('active', on); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  });
  scrollTo(0, 0);
  if (!tool) {
    document.title = 'Araçlar — Ege Kavlak';
    drawRecent();
    window.dispatchEvent(new CustomEvent('toolopen', { detail: '' }));
    return;
  }
  $('sb-current-name').textContent = tool.name;
  document.title = `${tool.name} — Araçlar`;
  const on = document.querySelector('.sb-item.active'), list = $('sb-groups');
  if (on.offsetTop < list.scrollTop || on.offsetTop + on.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = on.offsetTop - list.clientHeight / 2;
  try { localStorage.setItem(RECENT, JSON.stringify([id, ...recent().filter(x => x !== id)].slice(0, 6))); } catch { /* gizli sekme */ }
  if (tool.panel === 'unit') setUnitCat(id);
  if (id === 'doviz' && !initialized.has('doviz')) { initialized.add('doviz'); initCurrency(); }
  window.dispatchEvent(new CustomEvent('toolopen', { detail: id }));
  trackTool(id);
}

// Çerezsiz kullanım sayacı (php/track.php) — her araç sayfa başına bir kez sayılır
const trackedTools = new Set();
function trackTool(id) {
  if (trackedTools.has(id) || location.protocol === 'file:') return;
  trackedTools.add(id);
  const body = new Blob([JSON.stringify({ type: 'tool_use', ref: id })], { type: 'application/json' });
  if (navigator.sendBeacon) navigator.sendBeacon('php/track.php', body);
}
document.querySelector('.app').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) openTool(b.dataset.tool); });
window.addEventListener('hashchange', () => openTool(location.hash.slice(1), false));

/* ══════════════ 1. QR KOD ══════════════ */
let qrType = 'url';
const qrVal = k => {
  const el = document.querySelector(`.qr-form[data-for="${qrType}"] [data-k="${k}"]`);
  if (!el) return '';
  return el.type === 'checkbox' ? el.checked : el.value.trim();
};
const wifiEsc = s => s.replace(/([\\;,:"])/g, '\\$1');
const icsDate = v => v ? v.replace(/[-:]/g, '') + '00' : '';

function qrPayload() {
  const v = qrVal;
  switch (qrType) {
    case 'url': { const u = v('url'); return u && !/^[a-z]+:/i.test(u) ? 'https://' + u : u; }
    case 'text': return v('text');
    case 'wifi': return `WIFI:T:${v('enc')};S:${wifiEsc(v('ssid'))};${v('enc') !== 'nopass' ? `P:${wifiEsc(v('pass'))};` : ''}${v('hidden') ? 'H:true;' : ''};`;
    case 'vcard': return ['BEGIN:VCARD', 'VERSION:3.0',
      `N:${v('last')};${v('first')};;;`, `FN:${[v('first'), v('last')].filter(Boolean).join(' ')}`,
      v('org') && `ORG:${v('org')}`, v('title') && `TITLE:${v('title')}`,
      v('phone') && `TEL;TYPE=CELL:${v('phone')}`, v('email') && `EMAIL:${v('email')}`,
      v('url') && `URL:${v('url')}`, v('addr') && `ADR;TYPE=HOME:;;${v('addr')};;;;`, 'END:VCARD'].filter(Boolean).join('\n');
    case 'email': {
      const q = new URLSearchParams();
      if (v('subject')) q.set('subject', v('subject'));
      if (v('body')) q.set('body', v('body'));
      const qs = q.toString().replace(/\+/g, '%20');
      return `mailto:${v('to')}${qs ? '?' + qs : ''}`;
    }
    case 'sms': return `SMSTO:${v('phone').replace(/\s/g, '')}:${v('msg')}`;
    case 'tel': return `tel:${v('phone').replace(/\s/g, '')}`;
    case 'whatsapp': {
      const num = v('phone').replace(/\D/g, '');
      return `https://wa.me/${num}${v('msg') ? '?text=' + encodeURIComponent(v('msg')) : ''}`;
    }
    case 'geo': return `geo:${v('lat')},${v('lng')}`;
    case 'event': return ['BEGIN:VEVENT', `SUMMARY:${v('title')}`,
      v('start') && `DTSTART:${icsDate(v('start'))}`, v('end') && `DTEND:${icsDate(v('end'))}`,
      v('loc') && `LOCATION:${v('loc')}`, v('desc') && `DESCRIPTION:${v('desc')}`, 'END:VEVENT'].filter(Boolean).join('\n');
    case 'social': return v('platform') + v('user').replace(/^@/, '');
  }
  return '';
}

// js/vendor/qrcode.min.js (qrcode-generator, MIT). Türkçe karakterler için UTF-8.
if (window.qrcode) qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

function drawQR() {
  const text = qrPayload();
  const canvas = $('qr-canvas'), ctx = canvas.getContext('2d');
  $('qr-payload').textContent = text || '(boş)';
  $('qr-error').textContent = '';
  if (!window.qrcode) { $('qr-error').textContent = 'QR kütüphanesi yüklenemedi.'; return; }
  let model;
  try {
    model = qrcode(0, $('qr-ecl').value);   // 0: içeriğe göre en küçük boyut
    model.addData(text || ' '); model.make();
  } catch {
    $('qr-error').textContent = 'İçerik çok uzun. Metni kısalt ya da hata düzeltmeyi düşür.';
    return;
  }
  const size = +$('qr-size').value, margin = +$('qr-margin').value;
  // Her karecik tam piksel olsun: yarım pikselde yoğun kodlar okunmaz. Artan boşluk kenara eklenir.
  const n = model.getModuleCount(), cell = Math.max(1, Math.floor(size / (n + margin * 2)));
  const off = Math.floor((size - n * cell) / 2);
  canvas.width = canvas.height = size;
  ctx.fillStyle = $('qr-bg').value; ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = $('qr-fg').value;
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (model.isDark(r, c)) ctx.fillRect(off + c * cell, off + r * cell, cell, cell);
}

document.querySelectorAll('#qr-types button').forEach(b => b.addEventListener('click', () => {
  qrType = b.dataset.type;
  document.querySelectorAll('#qr-types button').forEach(x => x.classList.toggle('active', x === b));
  document.querySelectorAll('.qr-form').forEach(f => f.classList.toggle('active', f.dataset.for === qrType));
  drawQR();
}));
document.querySelector('.qr-form[data-for="url"]').classList.add('active');
let qrTimer;
$('p-qr').addEventListener('input', e => {
  if (e.target.type === 'color') e.target.nextElementSibling.textContent = e.target.value.toUpperCase();
  if (e.target.id === 'qr-margin') $('qr-margin-val').textContent = e.target.value;
  clearTimeout(qrTimer); qrTimer = setTimeout(drawQR, 120);
});
$('qr-download').addEventListener('click', () => $('qr-canvas').toBlob(b => downloadBlob(b, `qr-${qrType}.png`), 'image/png'));
$('qr-copy').addEventListener('click', () => copyText(qrPayload()));
$('qr-geo-me').addEventListener('click', () => {
  navigator.geolocation?.getCurrentPosition(({ coords }) => {
    document.querySelector('[data-for="geo"] [data-k="lat"]').value = coords.latitude.toFixed(6);
    document.querySelector('[data-for="geo"] [data-k="lng"]').value = coords.longitude.toFixed(6);
    drawQR();
  }, () => toast('Konum alınamadı'));
});
// Etkinlik için varsayılan tarih: yarın 10:00–11:00
{
  const d = new Date(Date.now() + 864e5); d.setHours(10, 0, 0, 0);
  const iso = x => new Date(x - x.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  document.querySelector('[data-for="event"] [data-k="start"]').value = iso(d);
  document.querySelector('[data-for="event"] [data-k="end"]').value = iso(new Date(+d + 36e5));
}
drawQR();

/* ══════════════ 2. DÖVİZ ══════════════ */
const FX_API = 'https://api.frankfurter.dev/v1';
const fxCache = {};
let fxNames = {};
const FX_POPULAR = ['TRY', 'USD', 'EUR', 'GBP', 'CHF', 'JPY', 'CNY', 'CAD', 'AUD', 'SEK', 'NOK', 'DKK', 'PLN', 'RUB'];

async function initCurrency() {
  try {
    fxNames = await (await fetch(`${FX_API}/currencies`)).json();
    const tr = new Intl.DisplayNames('tr', { type: 'currency' });
    Object.keys(fxNames).forEach(c => { fxNames[c] = tr.of(c) || fxNames[c]; });
    const opts = Object.entries(fxNames).map(([c, n]) => `<option value="${c}">${c} — ${escHtml(n)}</option>`).join('');
    $('fx-from').innerHTML = opts; $('fx-to').innerHTML = opts;
    $('fx-from').value = 'USD'; $('fx-to').value = 'TRY';
    $('fx-quick').innerHTML = [['USD', 'TRY'], ['EUR', 'TRY'], ['GBP', 'TRY'], ['EUR', 'USD'], ['TRY', 'USD']]
      .map(([a, b]) => `<button data-a="${a}" data-b="${b}">${a} → ${b}</button>`).join('');
    convertCurrency();
  } catch {
    initialized.delete('doviz');
    $('fx-result').textContent = 'Kurlar alınamadı';
  }
}
async function getRates(base) {
  if (!fxCache[base]) fxCache[base] = await (await fetch(`${FX_API}/latest?base=${base}`)).json();
  return fxCache[base];
}
async function convertCurrency() {
  const amount = parseFloat($('fx-amount').value) || 0;
  const from = $('fx-from').value, to = $('fx-to').value;
  if (!from) return;
  try {
    const data = await getRates(from);
    const rates = { ...data.rates, [from]: 1 };
    const fmt = (n, cur) => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: cur, maximumFractionDigits: 2 }).format(n);
    $('fx-result').textContent = fmt(amount * rates[to], to);
    $('fx-rate').textContent = `1 ${from} = ${fmtNum(rates[to], 4)} ${to} · 1 ${to} = ${fmtNum(1 / rates[to], 4)} ${from} · ${new Date(data.date).toLocaleDateString('tr-TR')}`;
    const codes = [...FX_POPULAR, ...Object.keys(rates).filter(c => !FX_POPULAR.includes(c))].filter(c => c !== from && rates[c]);
    $('fx-table').innerHTML = codes.map(c =>
      `<button data-to="${c}" class="${c === to ? 'current' : ''}"><span class="k">${c} · ${escHtml(fxNames[c] || '')}</span><span class="v">${fmtNum(amount * rates[c], 2)}</span></button>`).join('');
  } catch {
    $('fx-result').textContent = 'Kurlar alınamadı';
  }
}
['fx-amount', 'fx-from', 'fx-to'].forEach(id => $(id).addEventListener('input', convertCurrency));
$('fx-swap').addEventListener('click', () => { [$('fx-from').value, $('fx-to').value] = [$('fx-to').value, $('fx-from').value]; convertCurrency(); });
$('fx-quick').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('fx-from').value = b.dataset.a; $('fx-to').value = b.dataset.b; convertCurrency(); });
$('fx-table').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('fx-to').value = b.dataset.to; convertCurrency(); });

/* ══════════════ 3. BİRİM ÇEVİRİCİ (genel) ══════════════ */
let unitCat = null;
function setUnitCat(key) {
  if (unitCat === key) return;
  unitCat = key;
  const cat = UNIT_CATS[key];
  $('u-title').textContent = `${cat.name} çevirici`;
  $('u-desc').textContent = cat.desc;
  $('u-icon').className = `fa-solid ${cat.icon}`;
  const opts = Object.entries(cat.units).map(([k, [n]]) => `<option value="${k}">${n}</option>`).join('');
  $('u-from').innerHTML = opts; $('u-to').innerHTML = opts;
  [$('u-from').value, $('u-to').value] = cat.def;
  $('u-value').value = key === 'yakit' ? 6 : key === 'sicaklik' ? 25 : 1;
  convertUnit();
}
function convertVal(v, from, to) {
  const cat = UNIT_CATS[unitCat];
  if (cat.toBase) return cat.fromBase(cat.toBase(v, from), to);
  return v * cat.units[from][1] / cat.units[to][1];
}
const unitShort = k => {
  const n = UNIT_CATS[unitCat].units[k][0];
  const m = n.match(/\(([^)]+)\)$/);
  if (m && !/ABD|İngiltere|ortalama|gün|ml|metrik|mekanik|deniz/.test(m[1])) return m[1];
  return n.charAt(0).toLocaleLowerCase('tr-TR') + n.slice(1);   // "Galon (ABD)" → "galon (ABD)"
};
function convertUnit() {
  const v = parseFloat($('u-value').value);
  const from = $('u-from').value, to = $('u-to').value;
  if (isNaN(v)) { $('u-result').textContent = '—'; $('u-formula').textContent = ''; $('u-table').innerHTML = ''; return; }
  const out = convertVal(v, from, to);
  $('u-result').textContent = `${fmtNum(out)} ${unitShort(to)}`;
  $('u-formula').textContent = `${fmtNum(v)} ${unitShort(from)} = ${fmtNum(out)} ${unitShort(to)}`;
  $('u-table').innerHTML = Object.entries(UNIT_CATS[unitCat].units).filter(([k]) => k !== from).map(([k, [n]]) =>
    `<button data-k="${k}" class="${k === to ? 'current' : ''}"><span class="k">${n}</span><span class="v">${fmtNum(convertVal(v, from, k))}</span></button>`).join('');
}
['u-value', 'u-from', 'u-to'].forEach(id => $(id).addEventListener('input', convertUnit));
$('u-swap').addEventListener('click', () => { [$('u-from').value, $('u-to').value] = [$('u-to').value, $('u-from').value]; convertUnit(); });
$('u-table').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('u-to').value = b.dataset.k; convertUnit(); });
$('u-copy').addEventListener('click', () => copyText($('u-result').textContent));

/* ══════════════ 4. SAYI TABANI ══════════════ */
const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';
function parseBig(str, base) {
  str = str.trim().toLowerCase().replace(/[\s_]/g, '');
  let neg = false;
  if (str.startsWith('-')) { neg = true; str = str.slice(1); }
  if (base === 16) str = str.replace(/^0x/, ''); else if (base === 2) str = str.replace(/^0b/, ''); else if (base === 8) str = str.replace(/^0o/, '');
  if (!str) throw new Error('Bir sayı gir.');
  let n = 0n; const B = BigInt(base);
  for (const ch of str) {
    const d = DIGITS.indexOf(ch);
    if (d < 0 || d >= base) throw new Error(`"${ch}" ${base} tabanında geçerli bir rakam değil.`);
    n = n * B + BigInt(d);
  }
  return neg ? -n : n;
}
const toBase = (n, b) => (n < 0n ? '-' : '') + (n < 0n ? -n : n).toString(b).toUpperCase();
const group = (s, size) => s.replace(new RegExp(`\\B(?=(\\w{${size}})+(?!\\w))`, 'g'), ' ');
function convertBase() {
  $('nb-error').textContent = '';
  try {
    const n = parseBig($('nb-value').value, +$('nb-base').value);
    const rows = [['İkilik (2)', group(toBase(n, 2), 4)], ['Sekizlik (8)', toBase(n, 8)], ['Onluk (10)', n.toLocaleString('tr-TR')],
      ['Onaltılık (16)', group(toBase(n, 16), 4)], ['Otuzaltılık (36)', toBase(n, 36)]];
    $('nb-table').innerHTML = rows.map(([k, v]) => `<button data-copy="${escHtml(v.replace(/[ .]/g, ''))}"><span class="k">${k}</span><span class="v">${escHtml(v)}</span></button>`).join('');
    const cb = Math.min(36, Math.max(2, +$('nb-custom').value || 36));
    $('nb-custom-out').textContent = toBase(n, cb);
  } catch (err) {
    $('nb-error').textContent = err.message; $('nb-table').innerHTML = ''; $('nb-custom-out').textContent = '—';
  }
}
['nb-value', 'nb-base', 'nb-custom'].forEach(id => $(id).addEventListener('input', convertBase));
$('nb-table').addEventListener('click', e => { const b = e.target.closest('button'); if (b) copyText(b.dataset.copy); });
convertBase();

/* ══════════════ 5. RENK ══════════════ */
const probe = document.createElement('canvas').getContext('2d');
function parseColor(str) {
  // Tarayıcının kendi CSS çözümleyicisini kullan (hex, rgb, hsl, renk adları…)
  probe.fillStyle = '#000'; probe.fillStyle = str;
  const a = probe.fillStyle;
  probe.fillStyle = '#fff'; probe.fillStyle = str;
  if (a !== probe.fillStyle) return null;            // geçersiz renk
  probe.clearRect(0, 0, 1, 1); probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return { r, g, b };
}
const hex = ({ r, g, b }) => '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
function rgbToHsl({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min; s = l > .5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}
function rgbToHsv({ r, g, b }) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  const { h } = rgbToHsl({ r: r * 255, g: g * 255, b: b * 255 });
  return { h, s: Math.round(max ? d / max * 100 : 0), v: Math.round(max * 100) };
}
function rgbToCmyk({ r, g, b }) {
  const k = 1 - Math.max(r, g, b) / 255;
  if (k === 1) return [0, 0, 0, 100];
  return [r, g, b].map(x => Math.round((1 - x / 255 - k) / (1 - k) * 100)).concat(Math.round(k * 100));
}
function renderColor(str, fromPicker = false) {
  const c = parseColor(str);
  if (!c) { $('c-error').textContent = 'Geçersiz renk.'; return; }
  $('c-error').textContent = '';
  const h = rgbToHsl(c), v = rgbToHsv(c), [C, M, Y, K] = rgbToCmyk(c);
  if (!fromPicker) $('c-picker').value = hex(c).toLowerCase();
  $('c-swatch').style.background = hex(c);
  const rows = [['HEX', hex(c)], ['RGB', `rgb(${c.r}, ${c.g}, ${c.b})`], ['HSL', `hsl(${h.h}, ${h.s}%, ${h.l}%)`],
    ['HSV', `hsv(${v.h}, ${v.s}%, ${v.v}%)`], ['CMYK', `cmyk(${C}%, ${M}%, ${Y}%, ${K}%)`],
    ['Ondalık', String(c.r * 65536 + c.g * 256 + c.b)]];
  $('c-table').innerHTML = rows.map(([k, val]) => `<button data-copy="${val}"><span class="k">${k}</span><span class="v">${val}</span></button>`).join('');
  $('c-shades').innerHTML = [92, 82, 70, 60, 50, 40, 30, 20, 10].map(l =>
    `<button style="background:hsl(${h.h} ${h.s}% ${l}%)" data-c="hsl(${h.h}, ${h.s}%, ${l}%)" aria-label="Ton ${l}"></button>`).join('');
}
$('c-text').addEventListener('input', e => renderColor(e.target.value));
$('c-picker').addEventListener('input', e => { $('c-text').value = e.target.value; renderColor(e.target.value, true); });
$('c-table').addEventListener('click', e => { const b = e.target.closest('button'); if (b) copyText(b.dataset.copy); });
$('c-shades').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const c = parseColor(b.dataset.c); $('c-text').value = hex(c); renderColor(hex(c)); });
renderColor($('c-text').value);

/* ══════════════ 6. POMODORO ══════════════ */
const POMO_LABEL = { work: 'Odak zamanı', short: 'Kısa mola', long: 'Uzun mola' };
const pomoMin = m => Math.max(1, +$({ work: 'pomo-work', short: 'pomo-short', long: 'pomo-long' }[m]).value || 1);
const ring = $('pomo-ring'), CIRC = 2 * Math.PI * 96;
ring.style.strokeDasharray = CIRC;
let pomoMode = 'work', total = 1500, left = 1500, pomoTimer = null, endAt = 0, done = 0;
const baseTitle = () => `${TOOL_MAP.pomodoro.name} — Araçlar`;

function renderPomo() {
  const t = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
  $('pomo-time').textContent = t;
  ring.style.strokeDashoffset = CIRC * (1 - left / total);
  if (pomoTimer) document.title = `${t} · ${POMO_LABEL[pomoMode]}`;
}
function setPomoMode(mode) {
  stopPomo(); pomoMode = mode;
  total = left = pomoMin(mode) * 60;
  $('pomo-label').textContent = POMO_LABEL[mode];
  document.querySelectorAll('#pomo-modes button').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
  renderPomo();
}
function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, .35, .7].forEach(t => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(.25, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + t + .3);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + .3);
    });
  } catch {}
}
function stopPomo() {
  clearInterval(pomoTimer); pomoTimer = null;
  $('pomo-start').innerHTML = '<i class="fa-solid fa-play"></i> Başlat';
  if (location.hash === '#pomodoro') document.title = baseTitle();
}
function finishPomo() {
  stopPomo(); beep();
  if (pomoMode === 'work') { $('pomo-count').textContent = ++done; setPomoMode(done % 4 === 0 ? 'long' : 'short'); }
  else setPomoMode('work');
}
function startPomo() {
  endAt = Date.now() + left * 1000;   // arka plandaki sekmede kaymaması için bitiş anına göre say
  pomoTimer = setInterval(() => {
    left = Math.max(0, Math.round((endAt - Date.now()) / 1000));
    renderPomo();
    if (left === 0) finishPomo();
  }, 250);
  $('pomo-start').innerHTML = '<i class="fa-solid fa-pause"></i> Duraklat';
}
$('pomo-start').addEventListener('click', () => (pomoTimer ? stopPomo() : startPomo()));
$('pomo-reset').addEventListener('click', () => setPomoMode(pomoMode));
$('pomo-skip').addEventListener('click', finishPomo);
document.querySelectorAll('#pomo-modes button').forEach(b => b.addEventListener('click', () => setPomoMode(b.dataset.mode)));
['pomo-work', 'pomo-short', 'pomo-long'].forEach(id => $(id).addEventListener('change', () => { if (!pomoTimer) setPomoMode(pomoMode); }));
setPomoMode('work');

/* ══════════════ 7. KRONOMETRE ══════════════ */
let swStart = 0, swElapsed = 0, swRaf = null, laps = [];
const swFmt = ms => {
  const m = Math.floor(ms / 60000), s = Math.floor(ms / 1000) % 60, cs = Math.floor(ms / 10) % 100;
  const h = Math.floor(m / 60);
  return { main: `${h ? h + ':' : ''}${String(m % 60).padStart(2, '0')}:${String(s).padStart(2, '0')}`, cs: String(cs).padStart(2, '0') };
};
const swNow = () => swElapsed + (swRaf ? performance.now() - swStart : 0);
function swRender() { const f = swFmt(swNow()); $('sw-time').innerHTML = `${f.main}<small>.${f.cs}</small>`; }
function swTick() { swRender(); swRaf = requestAnimationFrame(swTick); }
function swRenderLaps() {
  const durs = laps.map((t, i) => t - (laps[i - 1] || 0));
  const min = Math.min(...durs), max = Math.max(...durs);
  $('sw-laps').innerHTML = durs.map((d, i) => ({ d, i })).reverse().map(({ d, i }) => {
    const f = swFmt(d), cls = laps.length > 2 ? (d === min ? 'best' : d === max ? 'worst' : '') : '';
    return `<li class="${cls}"><span>Tur ${i + 1}</span><span>${f.main}.${f.cs}</span></li>`;
  }).join('');
}
$('sw-start').addEventListener('click', () => {
  if (swRaf) {
    swElapsed = swNow(); cancelAnimationFrame(swRaf); swRaf = null;
    $('sw-start').innerHTML = '<i class="fa-solid fa-play"></i> Devam'; $('sw-lap').disabled = true;
  } else {
    swStart = performance.now(); swTick();
    $('sw-start').innerHTML = '<i class="fa-solid fa-pause"></i> Durdur'; $('sw-lap').disabled = false;
  }
});
$('sw-lap').addEventListener('click', () => { laps.push(swNow()); swRenderLaps(); });
$('sw-reset').addEventListener('click', () => {
  cancelAnimationFrame(swRaf); swRaf = null; swElapsed = 0; laps = [];
  $('sw-start').innerHTML = '<i class="fa-solid fa-play"></i> Başlat'; $('sw-lap').disabled = true;
  swRender(); swRenderLaps();
});

/* ══════════════ ORTAK: dosya listesi + sürükle-bırak ══════════════ */
const fileIcon = f => {
  const n = f.name.toLowerCase();
  if (f.type === 'application/pdf' || n.endsWith('.pdf')) return 'fa-file-pdf';
  if (/\.(docx?|odt|rtf|txt)$/.test(n)) return 'fa-file-word';
  if (/\.(pptx?|odp)$/.test(n)) return 'fa-file-powerpoint';
  if (/\.(xlsx?|ods|csv|tsv|json)$/.test(n)) return 'fa-file-excel';
  if (f.type.startsWith('audio/')) return 'fa-file-audio';
  if (f.type.startsWith('video/')) return 'fa-file-video';
  return 'fa-image';
};
function fileListUI({ input, drop, list, accept, onChange, reorder, single }) {
  let files = [];
  const render = () => {
    $(list).innerHTML = files.map((f, i) => `
      <li>
        <i class="fa-solid ${fileIcon(f)} fi-icon"></i>
        <span class="fi-name">${escHtml(f.name)}</span>
        <span class="fi-size">${fmtSize(f.size)}</span>
        ${reorder ? `<button class="fi-btn" data-act="up" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Yukarı"><i class="fa-solid fa-arrow-up"></i></button>
                     <button class="fi-btn" data-act="down" data-i="${i}" ${i === files.length - 1 ? 'disabled' : ''} aria-label="Aşağı"><i class="fa-solid fa-arrow-down"></i></button>` : ''}
        <button class="fi-btn" data-act="del" data-i="${i}" aria-label="Kaldır"><i class="fa-solid fa-xmark"></i></button>
      </li>`).join('');
    onChange(files);
  };
  const add = fl => { const ok = [...fl].filter(accept); files = single ? ok.slice(0, 1) : files.concat(ok); render(); };
  $(input).addEventListener('change', e => { add(e.target.files); e.target.value = ''; });
  const dz = $(drop);
  ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('over'); }));
  dz.addEventListener('drop', e => add(e.dataTransfer.files));
  $(list).addEventListener('click', e => {
    const b = e.target.closest('.fi-btn'); if (!b) return;
    const i = +b.dataset.i;
    if (b.dataset.act === 'del') files.splice(i, 1);
    if (b.dataset.act === 'up') [files[i - 1], files[i]] = [files[i], files[i - 1]];
    if (b.dataset.act === 'down') [files[i + 1], files[i]] = [files[i], files[i + 1]];
    render();
  });
  return { get files() { return files; } };
}
const isPdf = f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
const isImg = f => f.type.startsWith('image/');
const baseName = n => n.replace(/\.[^.]+$/, '');

function loadImage(file) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error(`${file.name} okunamadı`));
    img.src = URL.createObjectURL(file);
  });
}
function imageToBlob(img, type, quality, maxW = 0) {
  let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
  if (maxW && w > maxW) { h = Math.round(h * maxW / w); w = maxW; }
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = c.getContext('2d');
  if (type === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); }   // JPG şeffaflığı desteklemez
  ctx.drawImage(img, 0, 0, w, h);
  return new Promise(res => c.toBlob(res, type, quality));
}

/* ══════════════ 8. PDF BİRLEŞTİR ══════════════ */
const pdfFiles = fileListUI({
  input: 'pdf-input', drop: 'pdf-drop', list: 'pdf-list', reorder: true, accept: isPdf,
  onChange: f => { $('pdf-merge').disabled = f.length < 2; $('pdf-status').textContent = f.length === 1 ? 'Birleştirmek için en az 2 PDF ekle.' : f.length ? `${f.length} dosya` : ''; },
});
$('pdf-merge').addEventListener('click', async () => {
  const btn = $('pdf-merge'), status = $('pdf-status');
  btn.disabled = true; status.textContent = 'Birleştiriliyor…';
  try {
    const { PDFDocument } = PDFLib;
    const out = await PDFDocument.create();
    for (const f of pdfFiles.files) {
      const src = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
      (await out.copyPages(src, src.getPageIndices())).forEach(p => out.addPage(p));
    }
    downloadBlob(new Blob([await out.save()], { type: 'application/pdf' }), 'birlestirilmis.pdf');
    status.textContent = `Hazır: ${out.getPageCount()} sayfa`;
  } catch (err) {
    status.textContent = 'Birleştirilemedi: ' + (err.message || 'dosya okunamadı');
  } finally { btn.disabled = pdfFiles.files.length < 2; }
});

/* ══════════════ 9. PDF AYIR ══════════════ */
let splitDoc = null;
const splitFiles = fileListUI({
  input: 'split-input', drop: 'split-drop', list: 'split-list', single: true, accept: isPdf,
  onChange: async f => {
    splitDoc = null; $('split-run').disabled = true; $('split-total').textContent = ''; $('split-status').textContent = '';
    if (!f.length) return;
    try {
      splitDoc = await PDFLib.PDFDocument.load(await f[0].arrayBuffer(), { ignoreEncryption: true });
      const n = splitDoc.getPageCount();
      $('split-total').textContent = `(toplam ${n})`;
      $('split-range').value = `1-${n}`;
      $('split-run').disabled = false;
    } catch { $('split-status').textContent = 'PDF okunamadı.'; }
  },
});
function parseRanges(str, max) {
  const pages = [];
  for (const part of str.split(',').map(s => s.trim()).filter(Boolean)) {
    const m = part.match(/^(\d+)\s*(?:-\s*(\d+))?$/);
    if (!m) throw new Error(`"${part}" anlaşılamadı`);
    let a = +m[1], b = m[2] ? +m[2] : a;
    if (a > b) [a, b] = [b, a];
    if (a < 1 || b > max) throw new Error(`Sayfa aralığı 1–${max} olmalı`);
    for (let i = a; i <= b; i++) pages.push(i - 1);
  }
  if (!pages.length) throw new Error('Sayfa seç');
  return pages;
}
$('split-run').addEventListener('click', async () => {
  const status = $('split-status'), btn = $('split-run');
  try {
    const pages = parseRanges($('split-range').value, splitDoc.getPageCount());
    btn.disabled = true; status.textContent = 'Hazırlanıyor…';
    const { PDFDocument } = PDFLib, name = baseName(splitFiles.files[0].name);
    if ($('split-mode').value === 'one') {
      const out = await PDFDocument.create();
      (await out.copyPages(splitDoc, pages)).forEach(p => out.addPage(p));
      downloadBlob(new Blob([await out.save()], { type: 'application/pdf' }), `${name}-secilen.pdf`);
      status.textContent = `Hazır: ${pages.length} sayfa`;
    } else {
      for (const p of pages) {
        const out = await PDFDocument.create();
        const [page] = await out.copyPages(splitDoc, [p]); out.addPage(page);
        downloadBlob(new Blob([await out.save()], { type: 'application/pdf' }), `${name}-sayfa-${p + 1}.pdf`);
        await new Promise(r => setTimeout(r, 250));
      }
      status.textContent = `Hazır: ${pages.length} ayrı dosya`;
    }
  } catch (err) { status.textContent = err.message; }
  finally { btn.disabled = !splitDoc; }
});

/* ══════════════ 10. GÖRSEL DÖNÜŞTÜR ══════════════ */
const convFiles = fileListUI({
  input: 'conv-input', drop: 'conv-drop', list: 'conv-list', accept: isImg,
  onChange: f => { $('conv-run').disabled = !f.length; $('conv-status').textContent = f.length ? `${f.length} görsel` : ''; },
});
$('conv-quality').addEventListener('input', e => { $('conv-q-val').textContent = e.target.value; });
$('conv-run').addEventListener('click', async () => {
  const btn = $('conv-run'), status = $('conv-status');
  const format = $('conv-format').value, quality = +$('conv-quality').value / 100, maxW = +$('conv-maxw').value;
  const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[format];
  btn.disabled = true; status.textContent = 'Dönüştürülüyor…';
  let before = 0, after = 0;
  try {
    for (const f of convFiles.files) {
      const img = await loadImage(f);
      const blob = await imageToBlob(img, format, quality, maxW);
      URL.revokeObjectURL(img.src);
      before += f.size; after += blob.size;
      downloadBlob(blob, `${baseName(f.name)}.${ext}`);
      await new Promise(r => setTimeout(r, 250));   // tarayıcı çoklu indirmeyi engellemesin
    }
    const diff = before ? Math.round((1 - after / before) * 100) : 0;
    status.textContent = `Hazır: ${convFiles.files.length} dosya · ${fmtSize(before)} → ${fmtSize(after)}${diff > 0 ? ` (%${diff} küçüldü)` : ''}`;
  } catch (err) { status.textContent = 'Dönüştürülemedi: ' + err.message; }
  finally { btn.disabled = !convFiles.files.length; }
});

/* ══════════════ 11. GÖRSELDEN PDF ══════════════ */
const ipdfFiles = fileListUI({
  input: 'ipdf-input', drop: 'ipdf-drop', list: 'ipdf-list', reorder: true, accept: isImg,
  onChange: f => { $('ipdf-run').disabled = !f.length; $('ipdf-status').textContent = f.length ? `${f.length} görsel` : ''; },
});
const PAGE_SIZES = { a4: [595.28, 841.89], letter: [612, 792] };
$('ipdf-run').addEventListener('click', async () => {
  const btn = $('ipdf-run'), status = $('ipdf-status');
  btn.disabled = true; status.textContent = 'PDF oluşturuluyor…';
  try {
    const pdf = await PDFLib.PDFDocument.create();
    const size = $('ipdf-size').value, margin = +$('ipdf-margin').value;
    for (const f of ipdfFiles.files) {
      const img = await loadImage(f);
      const jpg = await imageToBlob(img, 'image/jpeg', .92);
      URL.revokeObjectURL(img.src);
      const e = await pdf.embedJpg(await jpg.arrayBuffer());
      let pw, ph;
      if (size === 'fit') { pw = e.width + margin * 2; ph = e.height + margin * 2; }
      else { [pw, ph] = PAGE_SIZES[size]; if (e.width > e.height) [pw, ph] = [ph, pw]; }   // yatay görsel → yatay sayfa
      const scale = Math.min((pw - margin * 2) / e.width, (ph - margin * 2) / e.height);
      const w = e.width * scale, h = e.height * scale;
      pdf.addPage([pw, ph]).drawImage(e, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
    }
    downloadBlob(new Blob([await pdf.save()], { type: 'application/pdf' }), 'gorseller.pdf');
    status.textContent = `Hazır: ${pdf.getPageCount()} sayfa`;
  } catch (err) { status.textContent = 'Oluşturulamadı: ' + err.message; }
  finally { btn.disabled = !ipdfFiles.files.length; }
});

/* ══════════════ 12. METİN ══════════════ */
const TR_ASCII = { ç: 'c', Ç: 'C', ğ: 'g', Ğ: 'G', ı: 'i', İ: 'I', ö: 'o', Ö: 'O', ş: 's', Ş: 'S', ü: 'u', Ü: 'U' };
const TX_OPS = {
  upper: s => s.toLocaleUpperCase('tr-TR'),
  lower: s => s.toLocaleLowerCase('tr-TR'),
  title: s => s.toLocaleLowerCase('tr-TR').replace(/(^|[\s\-("'])(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase('tr-TR')),
  sentence: s => s.toLocaleLowerCase('tr-TR').replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase('tr-TR')),
  ascii: s => s.replace(/[çÇğĞıİöÖşŞüÜ]/g, ch => TR_ASCII[ch]),
  slug: s => TX_OPS.ascii(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
  trim: s => s.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim(),
  reverse: s => [...s].reverse().join(''),
};
function txStats() {
  const s = $('tx-input').value;
  const words = (s.match(/\p{L}[\p{L}\p{N}'’-]*/gu) || []).length;
  const stats = [[s.length, 'Karakter'], [s.replace(/\s/g, '').length, 'Boşluksuz'], [words, 'Kelime'],
    [s ? s.split(/\n/).length : 0, 'Satır'], [(s.match(/[.!?]+(\s|$)/g) || []).length, 'Cümle'],
    [`${Math.max(words ? 1 : 0, Math.round(words / 200))} dk`, 'Okuma süresi']];
  $('tx-stats').innerHTML = stats.map(([v, k]) => `<div><b>${typeof v === 'number' ? v.toLocaleString('tr-TR') : v}</b><span>${k}</span></div>`).join('');
}
$('tx-input').addEventListener('input', txStats);
$('tx-actions').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $('tx-input').value = TX_OPS[b.dataset.op]($('tx-input').value); txStats(); });
$('tx-copy').addEventListener('click', () => copyText($('tx-input').value));
txStats();

/* ══════════════ 13. KODLAYICI ══════════════ */
let encMode = 'b64';
const b64enc = s => { const bytes = new TextEncoder().encode(s); let bin = ''; bytes.forEach(b => { bin += String.fromCharCode(b); }); return btoa(bin); };
const b64dec = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
const htmlDec = s => { const t = document.createElement('textarea'); t.innerHTML = s; return t.value; };
const ENC = {
  b64: [b64enc, b64dec],
  url: [encodeURIComponent, s => decodeURIComponent(s.replace(/\+/g, ' '))],
  html: [s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), htmlDec],
};
function runEnc(dir) {
  $('enc-error').textContent = '';
  try { $('enc-out').value = ENC[encMode][dir]($('enc-in').value); }
  catch { $('enc-error').textContent = dir ? 'Çözülemedi: girdi geçerli değil.' : 'Kodlanamadı.'; }
}
document.querySelectorAll('#enc-modes button').forEach(b => b.addEventListener('click', () => {
  encMode = b.dataset.mode;
  document.querySelectorAll('#enc-modes button').forEach(x => x.classList.toggle('active', x === b));
  runEnc(0);
}));
$('enc-encode').addEventListener('click', () => runEnc(0));
$('enc-decode').addEventListener('click', () => runEnc(1));
runEnc(0);

/* ══════════════ 13b. SLUG DÖNÜŞTÜRÜCÜ ══════════════ */
const SLUG_STOP = new Set('ve veya ile ama fakat de da ki bu şu o bir için gibi daha çok en mi mı mu mü ne nasıl neden hem ise ancak the a an and or of to in on for with is'.split(' '));
let slMode = 'single';
function toSlug(text, { sep = '-', lower = true, stop = false, digits = true, max = 0 } = {}) {
  let s = text.replace(/[çÇğĞıİöÖşŞüÜ]/g, ch => TR_ASCII[ch])
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')            // é → e, ñ → n
    .replace(/&/g, ' ve ');
  if (lower) s = s.toLowerCase();
  let words = s.split(/[^A-Za-z0-9]+/).filter(Boolean);
  if (!digits) words = words.map(w => w.replace(/[0-9]/g, '')).filter(Boolean);
  if (stop) {
    const kept = words.filter(w => !SLUG_STOP.has(w.toLowerCase()));
    if (kept.length) words = kept;                                   // hepsi bağlaçsa olduğu gibi bırak
  }
  let out = words.join(sep);
  if (max && out.length > max) {
    // Kelime ortasından kesme: sınırı aşmayan son ayraçta bitir
    const cut = out.slice(0, max + 1);
    const at = cut.lastIndexOf(sep);
    out = at > 0 ? cut.slice(0, at) : out.slice(0, max);
  }
  return out;
}
function slugOpts() {
  const o = Object.fromEntries([...document.querySelectorAll('#sl-opts input')].map(i => [i.dataset.opt, i.checked]));
  return { ...o, sep: $('sl-sep').value, max: +$('sl-max').value };
}
function drawSlug() {
  const opts = slugOpts();
  const base = $('sl-base').value.trim();
  if (slMode === 'bulk') {
    const lines = $('sl-in').value.split('\n').map(l => l.trim()).filter(Boolean);
    const slugs = lines.map(l => toSlug(l, opts)).filter(Boolean);
    // Toplu modda aynı slug tekrar ederse sonuna -2, -3 ekle
    const seen = {};
    const unique = slugs.map(sl => { seen[sl] = (seen[sl] || 0) + 1; return seen[sl] > 1 ? `${sl}${opts.sep}${seen[sl]}` : sl; });
    $('sl-result').textContent = unique.join('\n') || '—';
    $('sl-preview').textContent = unique.length ? `${unique.length} satır dönüştürüldü${unique.length !== slugs.length ? '' : ''}${unique.some((u, i) => u !== slugs[i]) ? ' · tekrar edenlere sıra numarası eklendi' : ''}` : '';
    return;
  }
  const slug = toSlug($('sl-in').value, opts);
  $('sl-result').textContent = slug || '—';
  $('sl-preview').textContent = slug ? `${base}${slug} · ${slug.length} karakter${slug.length > 60 ? ' · arama sonuçlarında kısaltılabilir' : ''}` : '';
}
$('sl-in').addEventListener('input', drawSlug);
['sl-sep', 'sl-base'].forEach(id => $(id).addEventListener('input', drawSlug));
$('sl-max').addEventListener('input', e => { $('sl-max-val').textContent = +e.target.value ? e.target.value : 'sınırsız'; drawSlug(); });
$('sl-opts').addEventListener('change', drawSlug);
$('sl-copy').addEventListener('click', () => copyText($('sl-result').textContent));
document.querySelectorAll('#sl-modes button').forEach(b => b.addEventListener('click', () => {
  slMode = b.dataset.mode;
  document.querySelectorAll('#sl-modes button').forEach(x => x.classList.toggle('active', x === b));
  $('sl-in-label').textContent = slMode === 'bulk' ? 'Başlıklar (her satır bir başlık)' : 'Başlık';
  $('sl-in').rows = slMode === 'bulk' ? 7 : 2;
  if (slMode === 'bulk' && !$('sl-in').value.includes('\n')) $('sl-in').value += '\nÇok Satırlı Örnek: Ürün & Hizmetler\nHakkımızda';
  drawSlug();
}));
drawSlug();

/* ══════════════ 14. ŞİFRE OLUŞTURUCU ══════════════ */
const PW_SETS = { upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', lower: 'abcdefghijklmnopqrstuvwxyz', digits: '0123456789', symbols: '!@#$%^&*()-_=+[]{};:,.?/' };
const PW_WORDS = ('elma armut deniz gemi kalem bulut orman nehir kitap masa kedi kopek yildiz gunes ay toprak ruzgar kartal aslan '
  + 'yaprak cicek dag tepe kopru yol sehir kapi pencere bahce kahve cay limon portakal kiraz cilek muz uzum karpuz kavun '
  + 'mavi yesil sari mor turuncu beyaz siyah gri pembe lacivert kirmizi altin gumus bronz demir bakir cam tas kum buz ates').split(' ');
let pwMode = 'chars';
const rnd = n => { const a = new Uint32Array(1); const lim = Math.floor(0x100000000 / n) * n; let x; do { crypto.getRandomValues(a); x = a[0]; } while (x >= lim); return x % n; };
function makePassword() {
  const len = +$('pw-len').value;
  if (pwMode === 'words') {
    const n = Math.max(3, Math.round(len / 5));
    const words = Array.from({ length: n }, () => PW_WORDS[rnd(PW_WORDS.length)]);
    words[rnd(n)] = words[0].charAt(0).toUpperCase() + words[0].slice(1);
    const pass = words.join('-') + '-' + rnd(100);
    return { pass, bits: n * Math.log2(PW_WORDS.length) + Math.log2(100) };
  }
  const opts = Object.fromEntries([...document.querySelectorAll('#pw-opts input')].map(i => [i.dataset.set, i.checked]));
  let sets = ['upper', 'lower', 'digits', 'symbols'].filter(k => opts[k]).map(k => PW_SETS[k]);
  if (!sets.length) sets = [PW_SETS.lower];
  if (opts.noAmbig) sets = sets.map(x => x.replace(/[O0Il1|]/g, ''));
  const all = sets.join('');
  // Her seçili kümeden en az bir karakter olsun, sonra karıştır
  const chars = sets.map(set => set[rnd(set.length)]);
  while (chars.length < len) chars.push(all[rnd(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) { const j = rnd(i + 1); [chars[i], chars[j]] = [chars[j], chars[i]]; }
  return { pass: chars.slice(0, len).join(''), bits: len * Math.log2(all.length) };
}
function drawPassword() {
  const { pass, bits } = makePassword();
  $('pw-result').textContent = pass;
  const levels = [[40, 'Zayıf', '#ff6b6b'], [60, 'Orta', '#ff9f43'], [80, 'Güçlü', '#22c55e'], [Infinity, 'Çok güçlü', '#16a34a']];
  const [, label, color] = levels.find(([max]) => bits < max);
  $('pw-bar').style.width = Math.min(100, bits / 1.28) + '%';
  $('pw-bar').style.background = color;
  // Saniyede 10 milyar deneme yapan bir saldırgan için ortalama kırılma süresi
  const secs = Math.pow(2, bits - 1) / 1e10;
  const span = secs < 60 ? 'saniyeler' : secs < 3600 ? `${Math.round(secs / 60)} dakika` : secs < 86400 ? `${Math.round(secs / 3600)} saat`
    : secs < 3.15e7 ? `${Math.round(secs / 86400)} gün` : secs < 3.15e9 ? `${Math.round(secs / 3.15e7)} yıl` : 'milyarlarca yıl';
  $('pw-strength').textContent = `${label} · yaklaşık ${Math.round(bits)} bit · tahminle kırılması: ${span}`;
}
$('pw-len').addEventListener('input', e => { $('pw-len-val').textContent = e.target.value; drawPassword(); });
$('pw-opts').addEventListener('change', drawPassword);
$('pw-new').addEventListener('click', drawPassword);
$('pw-copy').addEventListener('click', () => copyText($('pw-result').textContent));
document.querySelectorAll('#pw-modes button').forEach(b => b.addEventListener('click', () => {
  pwMode = b.dataset.mode;
  document.querySelectorAll('#pw-modes button').forEach(x => x.classList.toggle('active', x === b));
  $('pw-opts').hidden = pwMode === 'words';
  drawPassword();
}));
drawPassword();

/* ══════════════ 15. JSON ══════════════ */
const sortKeys = v => Array.isArray(v) ? v.map(sortKeys)
  : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort((a, b) => a.localeCompare(b, 'tr')).map(k => [k, sortKeys(v[k])])) : v;
/** İlk JSON hatasının yeri ve nedeni. Tarayıcı iletileri her zaman konum vermediği için metni kendimiz tararız. */
function jsonProblem(s) {
  let i = 0;
  const stop = (msg, at = i) => { throw { at, msg }; };
  const ws = () => { while (i < s.length && ' \t\r\n'.includes(s[i])) i++; };
  const str = () => {
    const from = i++;
    while (s[i] !== '"') {
      if (i >= s.length || s[i] === '\n') stop('metin kapanmamış, sonda " eksik', from);
      if (s[i] < ' ') stop('metnin içinde sekme gibi özel bir karakter var');
      if (s[i] === '\\' && !/^\\(["\\/bfnrt]|u[0-9a-f]{4})/i.test(s.slice(i, i + 6))) stop('geçersiz \\ kaçış dizisi');
      i += s[i] === '\\' ? 2 : 1;
    }
    i++;
  };
  const list = (close, item) => {
    i++; ws();
    if (s[i] === close) return i++;
    for (;;) {
      item(); ws();
      if (s[i] === close) return i++;
      if (s[i] !== ',') stop(i >= s.length ? `sonda ${close} eksik` : `burada , ya da ${close} olmalı`);
      const comma = i++; ws();
      if (s[i] === close) stop('sondaki virgül fazla', comma);
    }
  };
  const value = () => {
    ws();
    const c = s[i];
    if (c === '{') return list('}', () => {
      ws();
      if (s[i] !== '"') stop(i >= s.length ? 'sonda } eksik' : 'anahtar çift tırnak içinde olmalı');
      str(); ws();
      if (s[i] !== ':') stop('anahtardan sonra : olmalı');
      i++; value();
    });
    if (c === '[') return list(']', value);
    if (c === '"') return str();
    const m = /^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(s.slice(i, i + 400));
    if (!m) stop(i >= s.length ? 'burada bir değer eksik' : c === "'" ? 'tek tırnak yerine çift tırnak kullan' : 'burada bir değer olmalı');
    i += m[0].length;
  };
  try { value(); ws(); if (i < s.length) stop('JSON burada bitmeliydi, fazladan karakter var'); }
  catch (e) { if (e.msg) return e; }
  return null;
}
function jsonError(text, err) {
  const p = jsonProblem(text);
  if (!p) return `Geçersiz JSON: ${err.message}`;
  const before = text.slice(0, p.at);
  $('js-in').focus(); $('js-in').setSelectionRange(p.at, p.at + 1);
  return `Geçersiz JSON (satır ${before.split('\n').length}, sütun ${p.at - before.lastIndexOf('\n')}): ${p.msg}.`;
}
$('js-actions').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const text = $('js-in').value, st = $('js-status');
  try {
    let data = JSON.parse(text);
    if (b.dataset.op === 'sort') data = sortKeys(data);
    if (b.dataset.op !== 'validate') $('js-out').value = b.dataset.op === 'min' ? JSON.stringify(data) : JSON.stringify(data, null, 2);
    const size = new Blob([$('js-out').value || text]).size;
    st.className = 'result-sub ok';
    st.textContent = `Geçerli JSON · ${Array.isArray(data) ? `${data.length} öğeli dizi` : typeof data === 'object' && data ? `${Object.keys(data).length} anahtar` : typeof data} · ${fmtSize(size)}`;
  } catch (err) {
    st.className = 'result-sub err';
    st.textContent = jsonError(text, err);
  }
});
$('js-copy').addEventListener('click', () => copyText($('js-out').value));
$('js-dl').addEventListener('click', () => { if ($('js-out').value) downloadBlob(new Blob([$('js-out').value], { type: 'application/json' }), 'veri.json'); });

/* ══════════════ 16. KELİME SAYACI ══════════════ */
const STOP = new Set('ve veya ile ama fakat de da ki bu şu o bir için gibi daha çok en mi mı mu mü ne ya hem ise ancak her the a an and or of to in is it on for with as at by be are was this that'.split(' '));
const LIMITS = [['Tweet / X gönderisi', 280], ['Google meta açıklaması', 160], ['Sayfa başlığı (SEO)', 60], ['LinkedIn başlığı', 220], ['Instagram açıklaması', 2200]];
function wordCount() {
  const s = $('wc-in').value;
  const words = s.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || [];
  const sentences = (s.match(/[^.!?…]+[.!?…]+/g) || []).length || (words.length ? 1 : 0);
  const paras = s.split(/\n\s*\n/).filter(p => p.trim()).length;
  const read = Math.ceil(words.length / 200), speak = Math.ceil(words.length / 130);
  const stats = [[words.length, 'Kelime'], [s.length, 'Karakter'], [s.replace(/\s/g, '').length, 'Boşluksuz'], [sentences, 'Cümle'], [paras, 'Paragraf'],
    [`${read} dk`, 'Okuma'], [`${speak} dk`, 'Konuşma'], [words.length ? (words.reduce((a, w) => a + w.length, 0) / words.length).toFixed(1).replace('.', ',') : 0, 'Ort. kelime uzunluğu']];
  $('wc-stats').innerHTML = stats.map(([v, k]) => `<div><b>${typeof v === 'number' ? v.toLocaleString('tr-TR') : v}</b><span>${k}</span></div>`).join('');
  $('wc-limits').innerHTML = LIMITS.map(([name, max]) => `<div class="${s.length > max ? 'over' : ''}"><b>${name}</b><div class="bar"><i style="width:${Math.min(100, s.length / max * 100)}%"></i></div><small>${s.length.toLocaleString('tr-TR')} / ${max.toLocaleString('tr-TR')}${s.length > max ? ` · ${s.length - max} fazla` : ''}</small></div>`).join('');
  const freq = {};
  words.map(w => w.toLocaleLowerCase('tr-TR')).filter(w => w.length > 2 && !STOP.has(w)).forEach(w => { freq[w] = (freq[w] || 0) + 1; });
  const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 12);
  $('wc-top').innerHTML = top.length ? top.map(([w, n]) => `<span>${escHtml(w)} · ${n}</span>`).join('') : '<span>Henüz metin yok</span>';
}
$('wc-in').addEventListener('input', wordCount);
wordCount();

/* ══════════════ 17. GÖRSEL SIKIŞTIR ══════════════ */
const cmpFiles = fileListUI({
  input: 'cmp-input', drop: 'cmp-drop', list: 'cmp-list', accept: isImg,
  onChange: f => { $('cmp-run').disabled = !f.length; $('cmp-status').textContent = f.length ? `${f.length} görsel · ${fmtSize(f.reduce((a, x) => a + x.size, 0))}` : ''; },
});
$('cmp-quality').addEventListener('input', e => { $('cmp-q-val').textContent = e.target.value; });
$('cmp-run').addEventListener('click', async () => {
  const btn = $('cmp-run'), status = $('cmp-status'), out = $('cmp-results');
  const format = $('cmp-format').value, quality = +$('cmp-quality').value / 100, maxW = +$('cmp-maxw').value;
  const ext = format === 'image/webp' ? 'webp' : 'jpg';
  btn.disabled = true; status.textContent = 'Sıkıştırılıyor…'; out.innerHTML = '';
  let before = 0, after = 0;
  try {
    for (const f of cmpFiles.files) {
      const img = await loadImage(f);
      let blob = await imageToBlob(img, format, quality, maxW);
      URL.revokeObjectURL(img.src);
      const kept = blob.size >= f.size && format === f.type && !maxW;   // küçülmediyse orijinali koru
      if (kept) blob = f;
      before += f.size; after += blob.size;
      const gain = Math.round((1 - blob.size / f.size) * 100);
      const url = URL.createObjectURL(blob);
      const name = kept ? f.name : `${baseName(f.name)}-kucuk.${ext}`;
      out.insertAdjacentHTML('beforeend', `<li><i class="fa-solid fa-image fi-icon"></i><span class="fi-name">${escHtml(name)}</span>
        <span class="fi-size">${fmtSize(f.size)} → ${fmtSize(blob.size)} <span class="gain ${gain <= 0 ? 'neg' : ''}">${gain > 0 ? `−%${gain}` : 'küçülmedi'}</span></span>
        <a class="fi-btn" href="${url}" download="${escHtml(name)}" aria-label="İndir"><i class="fa-solid fa-download"></i></a></li>`);
    }
    const total = before ? Math.round((1 - after / before) * 100) : 0;
    status.textContent = `Hazır: ${fmtSize(before)} → ${fmtSize(after)}${total > 0 ? ` (%${total} küçüldü)` : ''}. Dosyaları tek tek indirebilirsin.`;
  } catch (err) { status.textContent = 'Sıkıştırılamadı: ' + err.message; }
  finally { btn.disabled = !cmpFiles.files.length; }
});

/* ══════════════ AÇILIŞ ══════════════ */
// İlk araç, tools-extra.js de yüklendikten sonra açılır (DOMContentLoaded)
document.addEventListener('DOMContentLoaded', () => openTool(location.hash.slice(1), false));
