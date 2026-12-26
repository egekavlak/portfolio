/**
 * ARAÇLAR (3) — tools-more.js
 * LinkedIn başlık & özet, mülakat kartları, net–brüt maaş (2026), ders programı,
 * bilgi kartları (Leitner), SQL oyun alanı (sql.js), README oluşturucu.
 * tools.js ve tools-extra.js'teki yardımcıları kullanır ($, escHtml, toast, copyText,
 * downloadBlob, store, uid, isoDay, cvDraft, pad2).
 */

const fmtTL = x => x.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';

/* ══════════════ 29. LINKEDIN BAŞLIK & ÖZET ══════════════ */
const LI_KEY = 'linkedinGen';
const liEls = [...document.querySelectorAll('[data-li]')];
const liVal = () => Object.fromEntries(liEls.map(el => [el.dataset.li, el.value.trim()]));
const csv = s => s.split(',').map(x => x.trim()).filter(Boolean);
const joinAnd = (a, w) => a.length <= 1 ? (a[0] || '') : `${a.slice(0, -1).join(', ')} ${w} ${a.at(-1)}`;

function liRender() {
  const v = liVal(); store.set(LI_KEY, v);
  const en = v.lang === 'en', warm = v.tone === 'warm';
  const skills = csv(v.skills).slice(0, 5), focus = csv(v.focus).slice(0, 3);
  const role = v.role || (en ? 'Software Engineering Student' : 'Yazılım Mühendisliği Öğrencisi');
  const org = v.org;
  const heads = en ? [
    `${role}${org ? ` at ${org}` : ''}${skills.length ? ` | ${skills.join(' · ')}` : ''}`,
    `${focus[0] ? focus[0] + ' ' : ''}Developer in the making${skills.length ? ` · ${skills.slice(0, 3).join(', ')}` : ''}${v.goal ? ` · Open to ${v.goal}` : ''}`,
    `${role} | Building ${focus.length ? joinAnd(focus, '&') : 'web applications'}${org ? ` | ${org}` : ''}`,
    `I build ${focus[0] || 'useful software'} with ${joinAnd(skills.slice(0, 3), 'and') || 'modern tools'}${v.goal ? ` · Looking for ${v.goal}` : ''}`,
    `${skills.slice(0, 4).join(' | ') || role}${org ? ` @ ${org}` : ''}`,
  ] : [
    `${role}${org ? ` @ ${org}` : ''}${skills.length ? ` | ${skills.join(' · ')}` : ''}`,
    `${focus[0] ? focus[0] + ' alanında ' : ''}kendini geliştiren yazılımcı${skills.length ? ` · ${skills.slice(0, 3).join(', ')}` : ''}${v.goal ? ` · ${v.goal} için açığım` : ''}`,
    `${role} | ${focus.length ? joinAnd(focus, 've') + ' üzerine çalışıyorum' : 'Web uygulamaları geliştiriyorum'}${org ? ` | ${org}` : ''}`,
    `${joinAnd(skills.slice(0, 3), 've') || 'Modern araçlar'} ile ${focus[0] ? focus[0].toLocaleLowerCase('tr-TR') : 'işe yarayan yazılımlar'} geliştiriyorum${v.goal ? ` · ${v.goal} arıyorum` : ''}`,
    `${skills.slice(0, 4).join(' | ') || role}${org ? ` @ ${org}` : ''}`,
  ];
  $('li-heads').innerHTML = [...new Set(heads)].map(h => `<button type="button" class="li-head ${h.length > 220 ? 'over' : ''}" data-copy="${escHtml(h)}"><span>${escHtml(h)}</span><small>${h.length}/220 · kopyala</small></button>`).join('');

  const about = en ? [
    warm ? `Hi! I'm ${role.toLowerCase().startsWith('a ') ? '' : 'a '}${role}${org ? ` at ${org}` : ''} who loves turning ideas into working software. 👋` : `I am a ${role}${org ? ` at ${org}` : ''} focused on ${focus.length ? joinAnd(focus, 'and') : 'building reliable software'}.`,
    skills.length ? `I work mainly with ${joinAnd(skills, 'and')}, and I enjoy learning whatever a project needs.` : '',
    v.win ? `Recently, I ${v.win.replace(/^i\s+/i, '').replace(/\.$/, '')}.` : '',
    `What I care about: clean and maintainable code, clear communication, and products that are genuinely useful to people.`,
    v.goal ? `I am currently looking for ${v.goal}. Feel free to reach out${warm ? ' — always happy to chat!' : '.'}` : `Feel free to reach out${warm ? ' — always happy to chat!' : '.'}`,
  ] : [
    // Kurum adına ek getirmiyoruz ("Haliç Üniversitesi'de" gibi ses uyumu hataları olmasın)
    warm ? `Merhaba! 👋 ${role}${org ? ` · ${org}` : ''}. Fikirleri çalışan yazılıma dönüştürmeyi seviyorum.` : `${role}${org ? ` · ${org}` : ''}. ${focus.length ? joinAnd(focus, 've') + ' üzerine' : 'Güvenilir yazılımlar geliştirmeye'} odaklanıyorum.`,
    skills.length ? `Ağırlıklı olarak ${joinAnd(skills, 've')} ile çalışıyorum; projenin ihtiyacı neyse onu öğrenmekten keyif alıyorum.` : '',
    v.win ? `Son olarak ${v.win.replace(/\.$/, '')}.` : '',
    `Önem verdiklerim: temiz ve sürdürülebilir kod, açık iletişim ve insanların gerçekten işine yarayan ürünler.`,
    v.goal ? `Şu an ${v.goal} arıyorum. Bir fikrin ya da fırsatın varsa yazmaktan çekinme${warm ? ', sohbet etmeyi severim!' : '.'}` : `Bir fikrin ya da fırsatın varsa yazmaktan çekinme${warm ? ', sohbet etmeyi severim!' : '.'}`,
  ];
  $('li-about').value = about.filter(Boolean).join('\n\n');
  liCount();
}
const liCount = () => { const n = $('li-about').value.length; $('li-count').textContent = `— ${n} / 2600 karakter`; };
(() => { const s = store.get(LI_KEY, null); if (s) liEls.forEach(el => { if (s[el.dataset.li] != null) el.value = s[el.dataset.li]; }); })();
liEls.forEach(el => el.addEventListener('input', liRender));
$('li-about').addEventListener('input', liCount);
$('li-heads').addEventListener('click', e => { const b = e.target.closest('[data-copy]'); if (b) copyText(b.dataset.copy); });
$('li-copy').addEventListener('click', () => copyText($('li-about').value));
$('li-fill').addEventListener('click', () => {
  const d = cvDraft(); if (!d) return toast('CV oluşturucuda kayıtlı bilgi bulunamadı');
  const set = (k, v) => { const el = liEls.find(e => e.dataset.li === k); if (el && v) el.value = v; };
  set('role', d.rol); set('skills', csv(d.bec || '').slice(0, 5).join(', '));
  const firstEdu = (d.egt || '').split('\n')[0].split('|')[0].trim(); set('org', firstEdu);
  liRender(); toast('CV bilgilerin dolduruldu');
});
liRender();

/* ══════════════ 30. MÜLAKAT KARTLARI ══════════════ */
// [kategori, soru, ipuçları]
const IV = [
  ['dav', 'Kendinden bahseder misin?', ['1–2 dakika: şimdi → geçmiş → gelecek sırası', 'Pozisyonla ilgili 2–3 güçlü yanını bir örnekle bağla', 'Özgeçmişini baştan okuma; hikâye anlat']],
  ['dav', 'Neden bu şirkette çalışmak istiyorsun?', ['Şirketin ürününden / değerlerinden somut bir şey söyle', 'Kendi hedefinle nasıl örtüştüğünü göster', 'Sadece "büyük şirket" deme; araştırdığını belli et']],
  ['dav', 'En büyük zayıf yönün ne?', ['Gerçek ama işi engellemeyen bir yön seç', 'Onu geliştirmek için ne yaptığını anlat', '"Mükemmeliyetçiyim" gibi klişelerden kaçın']],
  ['dav', 'Bir ekip arkadaşınla anlaşmazlık yaşadığın bir durumu anlat.', ['STAR kullan', 'Kişiyi değil konuyu konuştuğunu göster', 'Nasıl ortak bir noktaya vardığınızı ve sonucu söyle']],
  ['dav', 'Başarısız olduğun bir projeden bahset.', ['Sorumluluğu kabul et, suçlama yapma', 'Ne öğrendiğin ve sonra neyi farklı yaptığın asıl önemli kısım']],
  ['dav', 'Sıkı bir teslim tarihine nasıl yetiştin?', ['Önceliklendirme ve kapsamı küçültme örneği ver', 'İletişimi (beklentiyi erken bildirme) vurgula']],
  ['dav', 'Kendi başına yeni bir teknolojiyi nasıl öğrenirsin?', ['Gerçek bir örnek: ne öğrendin, hangi kaynaklarla, ne kadar sürede', 'Küçük bir proje yaparak öğrendiğini göster']],
  ['dav', '5 yıl sonra kendini nerede görüyorsun?', ['Pozisyonla uyumlu bir gelişim çizgisi çiz', 'Uzmanlaşmak istediğin alanı söyle']],
  ['dav', 'Bize sormak istediğin bir şey var mı?', ['Mutlaka 2–3 soru hazırla', 'Örn: "İlk 3 ayda başarılı biri ne yapmış olur?", "Ekip kod incelemesini nasıl yapıyor?"']],
  ['web', 'Bir tarayıcıya URL yazıp Enter\'a bastığında neler olur?', ['DNS çözümleme → TCP/TLS bağlantısı → HTTP isteği', 'Sunucu yanıtı → HTML ayrıştırma → CSS/JS indirme', 'Render: DOM + CSSOM → layout → paint']],
  ['web', 'GET ile POST arasındaki fark nedir?', ['GET veri okur, parametreler URL\'de; önbelleğe alınabilir, idempotent', 'POST veri gönderir/oluşturur, gövdede taşır', 'Hassas veriyi asla GET ile gönderme']],
  ['web', 'Çerez, localStorage ve sessionStorage farkı?', ['Çerez her istekle sunucuya gider, süresi ayarlanabilir (~4 KB)', 'localStorage kalıcı, ~5 MB, yalnızca tarayıcıda', 'sessionStorage sekme kapanınca silinir']],
  ['web', 'CORS nedir, neden hata alırız?', ['Tarayıcının farklı kökenler arası istekleri kısıtlaması', 'Sunucu Access-Control-Allow-Origin başlığıyla izin verir', 'Ön kontrol (preflight) OPTIONS isteği']],
  ['web', 'HTTP durum kodlarından 200, 301, 401, 403, 404, 500 ne anlatır?', ['2xx başarılı, 3xx yönlendirme, 4xx istemci hatası, 5xx sunucu hatası', '401: kimlik doğrulama yok, 403: yetki yok']],
  ['web', 'REST API tasarlarken nelere dikkat edersin?', ['Kaynak odaklı URL: /users/42', 'Doğru HTTP fiili ve durum kodu', 'Sürümleme, sayfalama, tutarlı hata biçimi']],
  ['js', 'var, let ve const farkı nedir?', ['var fonksiyon kapsamlı ve hoisting ile undefined olur', 'let/const blok kapsamlı, TDZ', 'const yeniden atanamaz ama nesnenin içi değişebilir']],
  ['js', '== ile === farkı?', ['== tür dönüşümü yapar ("1" == 1 true)', '=== tür ve değer aynı olmalı; neredeyse her zaman bunu kullan']],
  ['js', 'Closure nedir? Bir örnek ver.', ['Fonksiyonun tanımlandığı kapsamdaki değişkenleri hatırlaması', 'Örnek: sayaç üreten fonksiyon, private değişken']],
  ['js', 'Event loop nasıl çalışır?', ['Call stack, Web API\'ler, görev kuyrukları', 'Microtask (Promise) kuyruğu macrotask (setTimeout) öncesinde boşalır']],
  ['js', 'Promise ve async/await farkı?', ['async/await, Promise üzerine kurulu daha okunur bir yazım', 'Hata yakalama: .catch() ↔ try/catch', 'Paralel işler için Promise.all']],
  ['php', 'SQL injection nedir, nasıl önlenir?', ['Kullanıcı girdisinin sorguya doğrudan eklenmesiyle sorgunun değişmesi', 'Prepared statements (PDO) ile parametre bağlama', 'Asla string birleştirerek sorgu kurma']],
  ['php', 'XSS nedir, nasıl korunursun?', ['Kullanıcı girdisinin sayfada script olarak çalışması', 'Çıktıda htmlspecialchars ile kaçış', 'Content-Security-Policy başlığı']],
  ['php', 'Şifreleri veritabanında nasıl saklarsın?', ['Asla düz metin ya da MD5 değil', 'password_hash (bcrypt/argon2) + password_verify', 'Tuz (salt) otomatik eklenir']],
  ['php', 'Session ile cookie farkı nedir?', ['Session verisi sunucuda, tarayıcıda yalnızca kimliği (cookie) durur', 'Girişten sonra session_regenerate_id ile oturum sabitlemeyi önle']],
  ['php', 'CSRF nedir, nasıl önlenir?', ['Başka sitenin, oturumu açık kullanıcı adına istek göndermesi', 'Form token\'ı, SameSite çerez, JSON + özel başlık zorunluluğu']],
  ['sql', 'INNER JOIN ile LEFT JOIN farkı?', ['INNER: iki tabloda eşleşen satırlar', 'LEFT: soldaki tüm satırlar, eşleşmeyen sağ taraf NULL']],
  ['sql', 'WHERE ile HAVING farkı?', ['WHERE gruplamadan önce satırları süzer', 'HAVING GROUP BY sonrası grupları süzer (COUNT, SUM vb.)']],
  ['sql', 'İndeks nedir, ne zaman kullanılır?', ['Aramayı hızlandıran veri yapısı (genelde B-tree)', 'Sık WHERE / JOIN yapılan sütunlara', 'Yazma işlemlerini biraz yavaşlatır, her sütuna koyma']],
  ['sql', 'Normalizasyon nedir?', ['Veri tekrarını azaltmak için tabloları bölme', '1NF: atomik değerler, 2NF: tam bağımlılık, 3NF: geçişli bağımlılık yok']],
  ['sql', 'Transaction ve ACID ne demek?', ['Ya hep ya hiç çalışan işlemler bütünü', 'Atomicity, Consistency, Isolation, Durability', 'Örnek: para transferi']],
  ['oop', 'OOP\'nin dört temel ilkesi nedir?', ['Kapsülleme, kalıtım, çok biçimlilik, soyutlama', 'Her biri için kısa bir kod örneği hazırla']],
  ['oop', 'Interface ile abstract class farkı?', ['Interface yalnızca sözleşme; bir sınıf birden çok uygulayabilir', 'Abstract class ortak kod içerebilir; tek kalıtım']],
  ['oop', 'Bir dizide tekrar eden elemanları nasıl bulursun? Karmaşıklığı ne?', ['Hash set ile tek geçiş: O(n) zaman, O(n) bellek', 'Sıralayıp komşulara bakmak: O(n log n)']],
  ['oop', 'Yığın (stack) ve kuyruk (queue) farkı? Nerede kullanılır?', ['Stack LIFO: geri al, çağrı yığını, parantez kontrolü', 'Queue FIFO: görev kuyruğu, BFS']],
  ['oop', 'Git\'te merge ile rebase farkı?', ['Merge geçmişi korur, birleştirme commit\'i oluşturur', 'Rebase commit\'leri yeniden yazar, düz bir geçmiş verir', 'Paylaşılan dallarda rebase yapma']],
];
const IV_CATS = [['all', 'Hepsi'], ['dav', 'Davranışsal'], ['web', 'Web & HTTP'], ['js', 'JavaScript'], ['php', 'PHP & güvenlik'], ['sql', 'SQL'], ['oop', 'OOP, algoritma & Git']];
const IV_KEY = 'interviewCards';
const ivState = { cat: 'all', idx: 0, order: [], ...store.get(IV_KEY, {}) };
ivState.marks ||= {};
let ivTimer = null, ivLeft = 120;
$('iv-cat').innerHTML = IV_CATS.map(([k, n]) => `<button data-v="${k}" class="${k === ivState.cat ? 'active' : ''}">${n}</button>`).join('');
function ivShuffle() {
  const pool = IV.map((q, i) => i).filter(i => ivState.cat === 'all' || IV[i][0] === ivState.cat);
  // "Tekrar çalışacağım" denenler öne, "rahatım" denenler sona
  const w = i => (ivState.marks[i] === 'again' ? 0 : ivState.marks[i] === 'ok' ? 2 : 1) + Math.random();
  ivState.order = pool.sort((a, b) => w(a) - w(b)); ivState.idx = 0;
}
function ivShow() {
  if (!ivState.order.length) ivShuffle();
  const i = ivState.order[ivState.idx % ivState.order.length];
  const [cat, q, tips] = IV[i];
  $('iv-card').innerHTML = `<span class="iv-tag">${IV_CATS.find(c => c[0] === cat)[1]}</span><h2>${escHtml(q)}</h2>
    <ul class="iv-tips" hidden>${tips.map(t => `<li>${escHtml(t)}</li>`).join('')}</ul>
    <small>${ivState.idx % ivState.order.length + 1} / ${ivState.order.length}${ivState.marks[i] ? ` · ${ivState.marks[i] === 'ok' ? 'daha önce rahat dedin' : 'tekrar çalışacaksın'}` : ''}</small>`;
  ivStop();
  const vals = Object.values(ivState.marks);
  $('iv-stats').innerHTML = [[IV.length, 'Soru'], [vals.filter(v => v === 'ok').length, 'Rahatım'], [vals.filter(v => v === 'again').length, 'Tekrar']].map(([v, k]) => `<div><b>${v}</b><span>${k}</span></div>`).join('');
  store.set(IV_KEY, { cat: ivState.cat, marks: ivState.marks });
}
function ivStop() { clearInterval(ivTimer); ivTimer = null; ivLeft = 120; $('iv-timer').querySelector('span').textContent = '2:00 başlat'; $('iv-timer').classList.remove('running'); }
$('iv-timer').addEventListener('click', () => {
  if (ivTimer) return ivStop();
  $('iv-timer').classList.add('running');
  const tick = () => {
    $('iv-timer').querySelector('span').textContent = `${Math.floor(ivLeft / 60)}:${pad2(ivLeft % 60)} · durdur`;
    if (ivLeft-- <= 0) { ivStop(); toast('Süre doldu. İpuçlarına bak!'); $('iv-card').querySelector('.iv-tips').hidden = false; }
  };
  tick(); ivTimer = setInterval(tick, 1000);
});
$('iv-reveal').addEventListener('click', () => { const t = $('iv-card').querySelector('.iv-tips'); t.hidden = !t.hidden; });
const ivMark = m => { ivState.marks[ivState.order[ivState.idx % ivState.order.length]] = m; ivState.idx++; ivShow(); };
$('iv-ok').addEventListener('click', () => ivMark('ok'));
$('iv-again').addEventListener('click', () => ivMark('again'));
$('iv-cat').addEventListener('click', e => {
  const b = e.target.closest('[data-v]'); if (!b) return;
  ivState.cat = b.dataset.v; $('iv-cat').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
  ivShuffle(); ivShow();
});
ivShuffle(); ivShow();
window.addEventListener('toolopen', e => { if (e.detail !== 'mulakat') ivStop(); });

/* ══════════════ 31. NET–BRÜT MAAŞ (2026) ══════════════ */
// Kaynak: 2026 bordro parametreleri (GİB / SGK). Yıl değişince yalnızca bu blok güncellenir.
const PAY = {
  year: 2026, minGross: 33030, sgkCeil: 297270, empSgk: .14, empUnemp: .01, stamp: .00759,
  erSgk: .2175, erUnemp: .02, incentive: .05,
  brackets: [[190000, .15], [400000, .20], [1500000, .27], [5300000, .35], [Infinity, .40]],
};
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
/** Kümülatif matrah üzerinden toplam gelir vergisi */
function taxOn(cum) {
  let tax = 0, prev = 0;
  for (const [lim, rate] of PAY.brackets) {
    if (cum <= prev) break;
    tax += (Math.min(cum, lim) - prev) * rate; prev = lim;
  }
  return tax;
}
const r2 = x => Math.round(x * 100) / 100;
/** Sabit brüt maaşla 12 ayın bordrosu */
function payroll(gross, incentive) {
  const minBase = PAY.minGross * (1 - PAY.empSgk - PAY.empUnemp);       // asgari ücretin vergi matrahı
  const minStamp = r2(PAY.minGross * PAY.stamp);
  let cum = 0;
  return MONTHS.map((name, m) => {
    const base = Math.min(gross, PAY.sgkCeil);
    const sgk = r2(base * PAY.empSgk), unemp = r2(base * PAY.empUnemp);
    const taxBase = gross - sgk - unemp;
    const tax = taxOn(cum + taxBase) - taxOn(cum); cum += taxBase;
    const exempt = taxOn(minBase * (m + 1)) - taxOn(minBase * m);      // asgari ücret istisnası (o ay)
    const gv = r2(Math.max(0, tax - exempt));
    const dv = r2(Math.max(0, gross * PAY.stamp - minStamp));
    const net = r2(gross - sgk - unemp - gv - dv);
    const erRate = PAY.erSgk - (incentive ? PAY.incentive : 0);
    const cost = r2(gross + base * erRate + base * PAY.erUnemp);
    return { name, gross, sgk, unemp, taxBase: r2(taxBase), cum: r2(cum), gv, dv, net, cost };
  });
}
/** Belirli ay için hedef nete ulaşan brütü bul (ikili arama) */
function grossFor(net, month, incentive) {
  let lo = net, hi = net * 2.2 + 1000;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; payroll(mid, incentive)[month].net < net ? lo = mid : hi = mid; }
  return r2(hi);
}
let salMode = 'b2n';
$('sal-month').innerHTML = MONTHS.map((m, i) => `<option value="${i}">${m}</option>`).join('');
$('sal-month').value = Math.min(11, new Date().getFullYear() === PAY.year ? new Date().getMonth() : 0);
function salRun() {
  const amt = +$('sal-amt').value || 0, month = +$('sal-month').value, inc = $('sal-inc').checked;
  if (amt <= 0) { $('sal-top').textContent = '—'; $('sal-break').innerHTML = ''; $('sal-table').innerHTML = ''; return; }
  const gross = salMode === 'b2n' ? amt : grossFor(amt, month, inc);
  const rows = payroll(gross, inc), r = rows[month];
  $('sal-top-lab').textContent = salMode === 'b2n' ? `${MONTHS[month]} net maaşı` : `${MONTHS[month]} için gereken brüt`;
  $('sal-top').textContent = fmtTL(salMode === 'b2n' ? r.net : gross);
  const warn = gross < PAY.minGross ? '<p class="sal-warn">Tutar 2026 brüt asgari ücretinin (33.030 TL) altında.</p>' : '';
  $('sal-break').innerHTML = warn + [
    ['Brüt', r.gross], ['SGK işçi payı (%14)', -r.sgk], ['İşsizlik sigortası (%1)', -r.unemp],
    ['Gelir vergisi', -r.gv], ['Damga vergisi', -r.dv], ['Net', r.net, 'tot'], ['İşverene toplam maliyet', r.cost, 'cost'],
  ].map(([k, v, c]) => `<div class="${c || ''}"><span>${k}</span><b>${v < 0 ? '−' : ''}${fmtTL(Math.abs(v))}</b></div>`).join('');
  const sum = k => rows.reduce((a, x) => a + x[k], 0);
  $('sal-table').innerHTML = `<thead><tr><th>Ay</th><th>Brüt</th><th>SGK + işsizlik</th><th>Gelir vergisi</th><th>Damga</th><th>Net</th><th>Kümülatif matrah</th></tr></thead><tbody>` +
    rows.map((x, i) => `<tr class="${i === month ? 'on' : ''}"><td>${x.name}</td><td>${fmtTL(x.gross)}</td><td>${fmtTL(x.sgk + x.unemp)}</td><td>${fmtTL(x.gv)}</td><td>${fmtTL(x.dv)}</td><td><b>${fmtTL(x.net)}</b></td><td>${fmtTL(x.cum)}</td></tr>`).join('') +
    `</tbody><tfoot><tr><td>Yıllık</td><td>${fmtTL(sum('gross'))}</td><td>${fmtTL(sum('sgk') + sum('unemp'))}</td><td>${fmtTL(sum('gv'))}</td><td>${fmtTL(sum('dv'))}</td><td><b>${fmtTL(sum('net'))}</b></td><td></td></tr></tfoot>`;
}
$('sal-mode').addEventListener('click', e => {
  const b = e.target.closest('[data-v]'); if (!b) return;
  salMode = b.dataset.v; $('sal-mode').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
  $('sal-label').textContent = salMode === 'b2n' ? 'Aylık brüt maaş (TL)' : 'İstediğin aylık net maaş (TL)';
  salRun();
});
$('sal-quick').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { $('sal-amt').value = b.dataset.v; salRun(); } });
['sal-amt', 'sal-month', 'sal-inc'].forEach(id => $(id).addEventListener('input', salRun));
salRun();

/* ══════════════ 32. DERS PROGRAMI ══════════════ */
const TT_KEY = 'timetable';
const TT_DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const TT_COLORS = ['#ff6a2b', '#ffbe00', '#5fd08f', '#8fa2ff', '#ff8fb0', '#6fd3e8', '#d9b3ff', '#d9c08a'];
const ttState = store.get(TT_KEY, null) || { items: [
  { id: uid(), name: 'Veri Yapıları', day: 0, start: '09:00', end: '11:50', room: 'B-204' },
  { id: uid(), name: 'Web Programlama', day: 1, start: '13:00', end: '15:50', room: 'Lab-2' },
  { id: uid(), name: 'İngilizce III', day: 3, start: '10:00', end: '11:50', room: 'A-101' },
] };
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const ttColor = name => TT_COLORS[[...new Set(ttState.items.map(x => x.name))].indexOf(name) % TT_COLORS.length];   // aynı ders aynı renk
function ttConflicts() {
  const bad = new Set();
  ttState.items.forEach((a, i) => ttState.items.forEach((b, j) => {
    if (i < j && a.day === b.day && mins(a.start) < mins(b.end) && mins(b.start) < mins(a.end)) { bad.add(a.id); bad.add(b.id); }
  }));
  return bad;
}
function ttRange() {
  const it = ttState.items;
  const from = Math.min(8 * 60, ...it.map(x => mins(x.start)));
  const to = Math.max(18 * 60, ...it.map(x => mins(x.end)));
  const days = Math.max(5, ...it.map(x => x.day + 1));
  return { from: Math.floor(from / 60) * 60, to: Math.ceil(to / 60) * 60, days };
}
function ttRender() {
  store.set(TT_KEY, ttState);
  const { from, to, days } = ttRange(), bad = ttConflicts();
  const hours = []; for (let t = from; t < to; t += 60) hours.push(t);
  const ppm = 1.1;   // dakika başına piksel
  $('tt-grid').style.setProperty('--days', days);
  $('tt-grid').innerHTML = `<div class="tt-corner"></div>${TT_DAYS.slice(0, days).map(d => `<div class="tt-day">${d}</div>`).join('')}
    <div class="tt-times" style="height:${(to - from) * ppm}px">${hours.map(t => `<span style="top:${(t - from) * ppm}px">${pad2(t / 60)}:00</span>`).join('')}</div>
    ${TT_DAYS.slice(0, days).map((d, di) => `<div class="tt-col" style="height:${(to - from) * ppm}px">${hours.map(t => `<i style="top:${(t - from) * ppm}px"></i>`).join('')}
      ${ttState.items.filter(x => x.day === di).map(x => `<button type="button" class="tt-item${bad.has(x.id) ? ' clash' : ''}" data-id="${x.id}" title="Silmek için tıkla"
        style="top:${(mins(x.start) - from) * ppm}px;height:${(mins(x.end) - mins(x.start)) * ppm}px;--c:${ttColor(x.name)}">
        <b>${escHtml(x.name)}</b><span>${x.start}–${x.end}${x.room ? ' · ' + escHtml(x.room) : ''}</span></button>`).join('')}</div>`).join('')}`;
  $('tt-warn').textContent = bad.size ? `⚠ Çakışan dersler var: ${ttState.items.filter(x => bad.has(x.id)).map(x => x.name).join(', ')}` : '';
}
$('tt-add').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target.elements;
  if (mins(f.end.value) <= mins(f.start.value)) return toast('Bitiş saati başlangıçtan sonra olmalı');
  ttState.items.push({ id: uid(), name: f.name.value.trim(), day: +f.day.value, start: f.start.value, end: f.end.value, room: f.room.value.trim() });
  f.name.value = ''; f.room.value = ''; ttRender(); f.name.focus();
});
$('tt-grid').addEventListener('click', e => {
  const b = e.target.closest('.tt-item'); if (!b) return;
  const it = ttState.items.find(x => x.id === b.dataset.id);
  if (confirm(`"${it.name}" (${TT_DAYS[it.day]} ${it.start}) silinsin mi?`)) { ttState.items = ttState.items.filter(x => x !== it); ttRender(); }
});
$('tt-clear').addEventListener('click', () => { if (ttState.items.length && confirm('Tüm dersler silinsin mi?')) { ttState.items = []; ttRender(); } });
// Telefon duvar kâğıdı: 1170×2532 (iPhone oranı), koyu zemin
$('tt-png').addEventListener('click', () => {
  if (!ttState.items.length) return toast('Önce ders ekle');
  const { from, to, days } = ttRange();
  const W = 1170, H = 2532, top = 640, left = 110, bottom = 160;
  const colW = (W - left - 40) / days, ppm = (H - top - bottom) / (to - from);
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1c1038'); g.addColorStop(1, '#1c1038'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#f5f5f7'; x.font = '400 132px "Special Gothic Condensed One", system-ui, sans-serif'; x.fillText('DERS PROGRAMI', left, top - 150);
  x.font = '600 30px "Special Gothic", system-ui, sans-serif';
  TT_DAYS.slice(0, days).forEach((d, i) => { x.fillStyle = 'rgba(245,245,247,.7)'; x.textAlign = 'center'; x.fillText(d.slice(0, 3), left + colW * i + colW / 2, top - 40); });
  x.textAlign = 'right'; x.font = '500 26px "Special Gothic", system-ui, sans-serif';
  for (let t = from; t <= to; t += 60) {
    const y = top + (t - from) * ppm;
    x.fillStyle = 'rgba(245,245,247,.45)'; x.fillText(`${pad2(t / 60)}:00`, left - 18, y + 9);
    x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(left, y, W - left - 40, 2);
  }
  x.textAlign = 'left';
  ttState.items.forEach(it => {
    const bx = left + colW * it.day + 6, by = top + (mins(it.start) - from) * ppm + 3, bw = colW - 12, bh = (mins(it.end) - mins(it.start)) * ppm - 6;
    x.fillStyle = ttColor(it.name); x.fillRect(bx, by, bw, bh);
    x.save(); x.beginPath(); x.rect(bx, by, bw, bh); x.clip();
    x.fillStyle = '#0b0b10'; x.font = '700 30px "Special Gothic", system-ui, sans-serif';
    const words = it.name.split(' '); let line = '', ly = by + 44;
    words.forEach(w => { if (x.measureText(line + w).width > bw - 28 && line) { x.fillText(line.trim(), bx + 14, ly); ly += 36; line = ''; } line += w + ' '; });
    x.fillText(line.trim(), bx + 14, ly);
    x.font = '500 24px "Special Gothic", system-ui, sans-serif'; x.fillText(`${it.start}–${it.end}`, bx + 14, ly + 36);
    if (it.room) x.fillText(it.room, bx + 14, ly + 66);
    x.restore();
  });
  c.toBlob(b => downloadBlob(b, 'ders-programi.png'), 'image/png');
});
// Dönem sonu tahmini: güz için 16 Ocak, bahar için 15 Haziran
{ const d = new Date(), m = d.getMonth(), y = d.getFullYear(); $('tt-end').value = m > 6 ? `${y + 1}-01-16` : m === 0 && d.getDate() <= 16 ? `${y}-01-16` : `${y}-06-15`; }
$('tt-ics').addEventListener('click', () => {
  if (!ttState.items.length) return toast('Önce ders ekle');
  const end = $('tt-end').value;
  if (!end || end < isoDay(new Date())) { $('tt-end').focus(); return toast('Dönemin bittiği günü seç'); }
  const local = (d, t) => `${isoDay(d).replace(/-/g, '')}T${t.replace(':', '')}00`;
  const ev = ttState.items.map(it => {
    const d = new Date(); d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + ((it.day + 1 - d.getDay() + 7) % 7));       // bu haftaki o gün (Pzt=1)
    return ['BEGIN:VEVENT', `UID:${it.id}@egekavlak-ders`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
      `DTSTART;TZID=Europe/Istanbul:${local(d, it.start)}`, `DTEND;TZID=Europe/Istanbul:${local(d, it.end)}`,
      `RRULE:FREQ=WEEKLY;UNTIL=${end.replace(/-/g, '')}T235959Z`, `SUMMARY:${it.name.replace(/[,;]/g, ' ')}`, it.room ? `LOCATION:${it.room.replace(/[,;]/g, ' ')}` : '', 'END:VEVENT'].filter(Boolean).join('\r\n');
  });
  downloadBlob(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ege Kavlak//Ders Programi//TR', ...ev, 'END:VCALENDAR'].join('\r\n')], { type: 'text/calendar' }), 'ders-programi.ics');
});
ttRender();

/* ══════════════ 33. BİLGİ KARTLARI (Leitner) ══════════════ */
const FC_KEY = 'flashcards';
const FC_DAYS = [0, 1, 2, 4, 8, 16];          // kutu → kaç gün sonra tekrar
const fcState = store.get(FC_KEY, null) || { current: 'ing', decks: { ing: { name: 'İngilizce kelimeler', cards: [
  ['reliable', 'güvenilir'], ['requirement', 'gereksinim'], ['deadline', 'son teslim tarihi'], ['feature', 'özellik'], ['improve', 'geliştirmek, iyileştirmek'],
].map(([f, b]) => ({ id: uid(), f, b, box: 1, due: isoDay(new Date()) })) } } };
const fcSave = () => store.set(FC_KEY, fcState);
const deck = () => fcState.decks[fcState.current];
let fcFlipped = false;
function fcDue() { const t = isoDay(new Date()); return deck() ? deck().cards.filter(c => c.due <= t) : []; }
function fcRender() {
  const ids = Object.keys(fcState.decks);
  if (!fcState.decks[fcState.current]) fcState.current = ids[0];
  $('fc-deck').innerHTML = ids.map(k => `<option value="${k}" ${k === fcState.current ? 'selected' : ''}>${escHtml(fcState.decks[k].name)} (${fcState.decks[k].cards.length})</option>`).join('');
  const d = deck();
  if (!d) { $('fc-study').innerHTML = '<p class="result-sub">Bir deste oluştur.</p>'; $('fc-stats').innerHTML = ''; return; }
  const due = fcDue();
  const box = n => d.cards.filter(c => c.box === n).length;
  $('fc-stats').innerHTML = [[due.length, 'Bugün çalışılacak'], [d.cards.length, 'Toplam kart'], [box(5), 'Öğrenildi (5. kutu)']].map(([v, k]) => `<div><b>${v}</b><span>${k}</span></div>`).join('');
  fcFlipped = false;
  if (!due.length) {
    const next = d.cards.map(c => c.due).sort()[0];
    $('fc-study').innerHTML = `<div class="fc-done"><i class="fa-solid fa-circle-check"></i><b>${d.cards.length ? 'Bugünlük bitti!' : 'Deste boş'}</b><span>${d.cards.length ? `Sıradaki tekrar: ${trDate(next + 'T00:00', { day: 'numeric', month: 'long' })}` : 'Aşağıdan kart ekle.'}</span>${d.cards.length ? '<button class="btn btn-soft btn-sm" id="fc-cram">Yine de hepsini çalış</button>' : ''}</div>`;
  } else {
    const c = due[0];
    $('fc-study').innerHTML = `<button type="button" class="fc-card" id="fc-card" aria-label="Kartı çevir"><span class="fc-face front">${escHtml(c.f)}</span><span class="fc-face back">${escHtml(c.b)}</span><small>${c.box}. kutu · çevirmek için tıkla ya da boşluk</small></button>
      <div class="btn-row fc-answer" hidden><button class="btn btn-soft btn-sm" data-ans="0"><i class="fa-solid fa-xmark"></i> Bilemedim <kbd>1</kbd></button><button class="btn btn-white btn-sm" data-ans="1"><i class="fa-solid fa-check"></i> Bildim <kbd>2</kbd></button></div>`;
  }
  $('fc-list').innerHTML = d.cards.map(c => `<div class="fc-row"><span>${escHtml(c.f)}</span><span>${escHtml(c.b)}</span><small>${c.box}. kutu</small><button class="round-btn" data-del="${c.id}" aria-label="Kartı sil"><i class="fa-solid fa-xmark"></i></button></div>`).join('');
  fcSave();
}
function fcFlip() {
  const card = $('fc-card'); if (!card) return;
  fcFlipped = !fcFlipped; card.classList.toggle('flipped', fcFlipped);
  document.querySelector('.fc-answer').hidden = !fcFlipped;
}
function fcAnswer(ok) {
  const c = fcDue()[0]; if (!c) return;
  c.box = ok ? Math.min(5, c.box + 1) : 1;
  const d = new Date(); d.setDate(d.getDate() + (ok ? FC_DAYS[c.box] : 0));
  c.due = isoDay(d);
  if (!ok) { const cards = deck().cards; cards.push(cards.splice(cards.indexOf(c), 1)[0]); }   // bilinmeyen kart sona
  fcRender();
}
$('fc-study').addEventListener('click', e => {
  if (e.target.closest('#fc-card')) return fcFlip();
  const a = e.target.closest('[data-ans]'); if (a) return fcAnswer(a.dataset.ans === '1');
  if (e.target.closest('#fc-cram')) { const t = isoDay(new Date()); deck().cards.forEach(c => { c.due = t; }); fcRender(); }
});
document.addEventListener('keydown', e => {
  if (!$('p-kart').classList.contains('active') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  if (e.key === ' ') { e.preventDefault(); fcFlip(); }
  if (fcFlipped && (e.key === '1' || e.key === '2')) fcAnswer(e.key === '2');
});
$('fc-deck').addEventListener('change', e => { fcState.current = e.target.value; fcRender(); });
$('fc-new-deck').addEventListener('click', () => {
  const name = prompt('Deste adı:', 'Yeni deste'); if (!name?.trim()) return;
  const id = uid(); fcState.decks[id] = { name: name.trim().slice(0, 50), cards: [] }; fcState.current = id;
  fcRender(); $('fc-edit').open = true; $('fc-front').focus();
});
$('fc-del-deck').addEventListener('click', () => {
  if (!deck() || !confirm(`"${deck().name}" destesi ve ${deck().cards.length} kart silinsin mi?`)) return;
  delete fcState.decks[fcState.current]; fcState.current = Object.keys(fcState.decks)[0]; fcRender();
});
const fcPush = (f, b) => { if (f && b && deck()) deck().cards.push({ id: uid(), f: f.slice(0, 200), b: b.slice(0, 400), box: 1, due: isoDay(new Date()) }); };
$('fc-add').addEventListener('click', () => {
  if (!deck()) return toast('Önce bir deste oluştur');
  const f = $('fc-front').value.trim(), b = $('fc-back').value.trim();
  if (!f || !b) return toast('Ön ve arka yüzü doldur');
  fcPush(f, b); $('fc-front').value = $('fc-back').value = ''; $('fc-front').focus(); fcRender();
});
$('fc-bulk-add').addEventListener('click', () => {
  if (!deck()) return toast('Önce bir deste oluştur');
  let n = 0;
  $('fc-bulk').value.split('\n').forEach(l => { const [f, ...b] = l.split(/[;\t]/); if (f?.trim() && b.join(';').trim()) { fcPush(f.trim(), b.join(';').trim()); n++; } });
  $('fc-bulk').value = ''; fcRender(); toast(`${n} kart eklendi`);
});
$('fc-list').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (b) { deck().cards = deck().cards.filter(c => c.id !== b.dataset.del); fcRender(); } });
$('fc-export').addEventListener('click', () => deck() && downloadBlob(new Blob([JSON.stringify({ name: deck().name, cards: deck().cards.map(({ f, b }) => ({ f, b })) }, null, 2)], { type: 'application/json' }), `${deck().name.replace(/\s+/g, '-').toLowerCase()}.json`));
$('fc-import').addEventListener('change', async e => {
  const file = e.target.files[0]; e.target.value = ''; if (!file) return;
  try {
    const d = JSON.parse(await file.text());
    if (!Array.isArray(d.cards)) throw 0;
    const id = uid(); fcState.decks[id] = { name: String(d.name || file.name).slice(0, 50), cards: [] }; fcState.current = id;
    d.cards.forEach(c => fcPush(String(c.f || '').trim(), String(c.b || '').trim()));
    fcRender(); toast(`${deck().cards.length} kart yüklendi`);
  } catch { toast('Dosya okunamadı'); }
});
fcRender();

/* ══════════════ 34. SQL OYUN ALANI (sql.js) ══════════════ */
const SQL_SEED = `
CREATE TABLE bolumler (id INTEGER PRIMARY KEY, ad TEXT NOT NULL, fakulte TEXT);
CREATE TABLE ogrenciler (id INTEGER PRIMARY KEY, ad TEXT, soyad TEXT, bolum_id INTEGER REFERENCES bolumler(id), sinif INTEGER, sehir TEXT, kayit_yili INTEGER);
CREATE TABLE dersler (id INTEGER PRIMARY KEY, kod TEXT, ad TEXT, kredi INTEGER, bolum_id INTEGER REFERENCES bolumler(id));
CREATE TABLE notlar (ogrenci_id INTEGER REFERENCES ogrenciler(id), ders_id INTEGER REFERENCES dersler(id), vize INTEGER, final INTEGER, donem TEXT);
INSERT INTO bolumler VALUES (1,'Yazılım Mühendisliği','Mühendislik'),(2,'Bilgisayar Mühendisliği','Mühendislik'),(3,'Endüstri Mühendisliği','Mühendislik'),(4,'Psikoloji','İnsan ve Toplum');
INSERT INTO ogrenciler VALUES
 (1,'Ege','Kavlak',1,2,'İstanbul',2024),(2,'Zeynep','Arslan',1,2,'İzmir',2024),(3,'Mert','Demir',2,3,'Ankara',2023),(4,'Elif','Yıldız',2,1,'İstanbul',2025),
 (5,'Can','Öztürk',3,4,'Bursa',2022),(6,'Ayşe','Kaya',4,2,'İstanbul',2024),(7,'Deniz','Şahin',1,3,'Antalya',2023),(8,'Selin','Aydın',1,1,'İstanbul',2025),
 (9,'Burak','Çelik',2,2,'İzmir',2024),(10,'Ece','Koç',3,3,'Ankara',2023);
INSERT INTO dersler VALUES (1,'YZM201','Veri Yapıları',6,1),(2,'YZM203','Web Programlama',5,1),(3,'BIL205','Veritabanı Sistemleri',5,2),(4,'END210','Yöneylem Araştırması',6,3),(5,'PSI101','Psikolojiye Giriş',4,4),(6,'MAT102','Lineer Cebir',5,NULL);
INSERT INTO notlar VALUES
 (1,1,78,85,'2025-Güz'),(1,2,90,95,'2025-Güz'),(1,6,60,72,'2025-Güz'),(2,1,88,79,'2025-Güz'),(2,2,70,82,'2025-Güz'),(3,3,55,48,'2025-Güz'),(3,6,40,35,'2025-Güz'),
 (4,3,92,88,'2025-Güz'),(5,4,65,70,'2025-Güz'),(6,5,81,77,'2025-Güz'),(7,1,45,52,'2025-Güz'),(7,2,85,90,'2025-Güz'),(8,6,72,68,'2025-Güz'),(9,3,67,74,'2025-Güz'),(10,4,58,61,'2025-Güz');
`;
const SQL_EXAMPLES = [
  ['Tümü', 'SELECT * FROM ogrenciler;'],
  ['JOIN', 'SELECT o.ad, o.soyad, b.ad AS bolum\nFROM ogrenciler o\nJOIN bolumler b ON b.id = o.bolum_id;'],
  ['GROUP BY', 'SELECT sehir, COUNT(*) AS kisi\nFROM ogrenciler\nGROUP BY sehir\nORDER BY kisi DESC;'],
  ['Ortalama', 'SELECT d.ad, ROUND(AVG(n.vize * 0.4 + n.final * 0.6), 1) AS ortalama\nFROM notlar n JOIN dersler d ON d.id = n.ders_id\nGROUP BY d.ad\nORDER BY ortalama DESC;'],
  ['LEFT JOIN', 'SELECT d.kod, d.ad, b.ad AS bolum\nFROM dersler d\nLEFT JOIN bolumler b ON b.id = d.bolum_id;'],
  ['Alt sorgu', 'SELECT ad, soyad FROM ogrenciler\nWHERE id IN (SELECT ogrenci_id FROM notlar WHERE final >= 85);'],
];
// [görev, çözüm sorgusu] — kullanıcının sonucu çözümle (sıra önemsiz) karşılaştırılır
const SQL_TASKS = [
  ['İstanbul\'da yaşayan öğrencilerin ad ve soyadlarını listele.', "SELECT ad, soyad FROM ogrenciler WHERE sehir = 'İstanbul'"],
  ['Kaç öğrenci var? (tek sayı)', 'SELECT COUNT(*) FROM ogrenciler'],
  ['Her bölümdeki öğrenci sayısını bölüm adıyla göster.', 'SELECT b.ad, COUNT(o.id) FROM bolumler b LEFT JOIN ogrenciler o ON o.bolum_id = b.id GROUP BY b.id'],
  ['Kredisi 5\'ten büyük derslerin kod ve adını getir.', 'SELECT kod, ad FROM dersler WHERE kredi > 5'],
  ['Finali vizesinden düşük olan öğrencilerin adlarını (tekrarsız) bul.', 'SELECT DISTINCT o.ad FROM notlar n JOIN ogrenciler o ON o.id = n.ogrenci_id WHERE n.final < n.vize'],
  ['Hiç notu olmayan öğrenci var mı? Adını getir (yoksa boş sonuç).', 'SELECT ad FROM ogrenciler WHERE id NOT IN (SELECT ogrenci_id FROM notlar)'],
  ['Ortalaması (vize %40 + final %60) 50\'nin altında kalan öğrenci–ders çiftlerinde öğrenci adı ve ders adını getir.', 'SELECT o.ad, d.ad FROM notlar n JOIN ogrenciler o ON o.id = n.ogrenci_id JOIN dersler d ON d.id = n.ders_id WHERE n.vize * 0.4 + n.final * 0.6 < 50'],
  ['En yüksek final notunu alan öğrencinin adı ve notu.', 'SELECT o.ad, n.final FROM notlar n JOIN ogrenciler o ON o.id = n.ogrenci_id ORDER BY n.final DESC LIMIT 1'],
];
const SQL_KEY = 'sqlPlayground';
const sqlProg = store.get(SQL_KEY, { done: [] });
let SQLlib = null, sqlDb = null, sqlLast = null;
const loadScriptOnce = src => new Promise((res, rej) => { const s = Object.assign(document.createElement('script'), { src, onload: res, onerror: rej }); document.head.appendChild(s); });
async function sqlInit() {
  if (SQLlib) return;
  try {
    await loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/sql-wasm.js');
    SQLlib = await window.initSqlJs({ locateFile: f => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/${f}` });
    sqlReset();
    $('sql-run').disabled = false;
    sqlRun();
  } catch {
    $('sql-schema').innerHTML = '<p class="result-sub">SQLite yüklenemedi. İnternet bağlantını kontrol et.</p>';
  }
}
function sqlReset() { sqlDb?.close(); sqlDb = new SQLlib.Database(); sqlDb.run(SQL_SEED); sqlSchema(); }
function sqlSchema() {
  const tables = sqlDb.exec("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")[0]?.values.map(v => v[0]) || [];
  $('sql-schema').innerHTML = tables.map(t => {
    const cols = sqlDb.exec(`PRAGMA table_info("${t.replace(/"/g, '""')}")`)[0]?.values || [];
    const n = sqlDb.exec(`SELECT COUNT(*) FROM "${t.replace(/"/g, '""')}"`)[0].values[0][0];
    return `<details><summary><button type="button" data-t="${escHtml(t)}">${escHtml(t)}</button> <small>${n} satır</small></summary><ul>${cols.map(c => `<li><span>${escHtml(c[1])}</span><small>${escHtml(c[2] || '')}${c[5] ? ' · PK' : ''}</small></li>`).join('')}</ul></details>`;
  }).join('') || '<p class="result-sub">Tablo yok.</p>';
}
const sqlNorm = res => JSON.stringify((res?.values || []).map(r => JSON.stringify(r.map(v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v))).sort());
function sqlTasks() {
  $('sql-tasks').innerHTML = SQL_TASKS.map(([t], i) => `<li class="${sqlProg.done.includes(i) ? 'done' : ''}"><i class="fa-solid ${sqlProg.done.includes(i) ? 'fa-circle-check' : 'fa-circle'}"></i><span>${escHtml(t)}</span></li>`).join('');
  $('sql-done').textContent = `— ${sqlProg.done.length}/${SQL_TASKS.length}`;
}
function sqlRun() {
  if (!sqlDb) return;
  const q = $('sql-in').value.trim(); if (!q) return;
  const t0 = performance.now();
  try {
    const res = sqlDb.exec(q);
    const ms = Math.round(performance.now() - t0);
    const last = res.at(-1);
    sqlLast = last || null;
    $('sql-csv').disabled = !last;
    const changed = sqlDb.getRowsModified();
    $('sql-msg').className = 'result-sub';
    $('sql-msg').textContent = last ? `${last.values.length} satır · ${ms} ms` : `Tamam. ${changed} satır etkilendi · ${ms} ms`;
    $('sql-out').innerHTML = last ? `<div class="sql-table-wrap"><table class="sql-table"><thead><tr>${last.columns.map(c => `<th>${escHtml(c)}</th>`).join('')}</tr></thead><tbody>${last.values.slice(0, 500).map(r => `<tr>${r.map(v => `<td class="${v === null ? 'null' : typeof v === 'number' ? 'num' : ''}">${v === null ? 'NULL' : escHtml(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
    if (/\b(create|drop|alter|insert|update|delete)\b/i.test(q)) sqlSchema();
    // Görev kontrolü: sonucu her görevin çözümüyle karşılaştır (temiz bir kopyada)
    if (last) {
      const ref = new SQLlib.Database(); ref.run(SQL_SEED);
      SQL_TASKS.forEach(([, sol], i) => {
        if (sqlProg.done.includes(i)) return;
        const exp = ref.exec(sol)[0] || { values: [] };
        if (exp.columns?.length === last.columns.length && sqlNorm(exp) === sqlNorm(last)) { sqlProg.done.push(i); toast(`✓ Görev ${i + 1} tamamlandı!`); }
      });
      ref.close(); store.set(SQL_KEY, sqlProg); sqlTasks();
    }
  } catch (err) {
    $('sql-msg').className = 'result-sub sql-err';
    $('sql-msg').textContent = 'Hata: ' + err.message;
    $('sql-out').innerHTML = '';
  }
}
$('sql-examples').innerHTML = SQL_EXAMPLES.map(([n], i) => `<button type="button" data-i="${i}">${n}</button>`).join('');
$('sql-examples').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { $('sql-in').value = SQL_EXAMPLES[b.dataset.i][1]; sqlRun(); } });
$('sql-schema').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { e.preventDefault(); $('sql-in').value = `SELECT * FROM ${b.dataset.t} LIMIT 20;`; sqlRun(); } });
$('sql-run').addEventListener('click', sqlRun);
$('sql-in').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); sqlRun(); } });
$('sql-reset').addEventListener('click', () => { if (SQLlib && confirm('Veritabanı ilk haline dönsün mü? Yaptığın değişiklikler silinir.')) { sqlReset(); sqlRun(); } });
$('sql-csv').addEventListener('click', () => {
  if (!sqlLast) return;
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  downloadBlob(new Blob(['﻿' + [sqlLast.columns, ...sqlLast.values].map(r => r.map(q).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), 'sorgu-sonucu.csv');
});
sqlTasks();
window.addEventListener('toolopen', e => { if (e.detail === 'sql') sqlInit(); });

/* ══════════════ 35. README OLUŞTURUCU ══════════════ */
const RM_KEY = 'readmeGen';
const rmEls = [...document.querySelectorAll('[data-rm]')];
const rmVal = () => Object.fromEntries(rmEls.map(el => [el.dataset.rm, el.value.trim()]));
const BADGE_COLORS = { php: '777BB4', mysql: '4479A1', sqlite: '003B57', javascript: 'F7DF1E', typescript: '3178C6', css: '1572B6', html: 'E34F26', python: '3776AB', java: 'ED8B00', react: '61DAFB', 'node.js': '339933', docker: '2496ED', laravel: 'FF2D20', vue: '4FC08D', flutter: '02569B', kotlin: '7F52FF', 'c#': '512BD4', go: '00ADD8' };
function rmBuild() {
  const v = rmVal(); store.set(RM_KEY, v);
  const lines = s => s.split('\n').map(x => x.trim()).filter(Boolean);
  const tech = csv(v.tech);
  const badge = t => `![${t}](https://img.shields.io/badge/${encodeURIComponent(t.replace(/-/g, '--').replace(/_/g, '__'))}-${BADGE_COLORS[t.toLowerCase()] || '555555'}?style=flat-square)`;
  const md = [
    `# ${v.name || 'Proje adı'}`, '',
    tech.length || v.license ? [...tech.map(badge), v.license ? `![Lisans](https://img.shields.io/badge/lisans-${encodeURIComponent(v.license.replace(/-/g, '--'))}-blue?style=flat-square)` : ''].filter(Boolean).join(' ') + '\n' : '',
    v.desc ? `${v.desc}\n` : '',
    v.demo ? `🔗 **Canlı demo:** ${v.demo}\n` : '',
    v.shot ? `![Ekran görüntüsü](${v.shot})\n` : '',
    lines(v.features).length ? `## ✨ Özellikler\n\n${lines(v.features).map(f => `- ${f}`).join('\n')}\n` : '',
    tech.length ? `## 🛠️ Kullanılan teknolojiler\n\n${tech.map(t => `- ${t}`).join('\n')}\n` : '',
    lines(v.install).length ? `## 🚀 Kurulum\n\n\`\`\`bash\n${lines(v.install).join('\n')}\n\`\`\`\n` : '',
    v.usage ? `## 📖 Kullanım\n\n${v.usage}\n` : '',
    `## 🤝 Katkı\n\nÖneri ve hata bildirimleri için bir *issue* açabilir ya da *pull request* gönderebilirsin.\n`,
    v.license ? `## 📄 Lisans\n\nBu proje ${v.license} lisansı ile lisanslanmıştır.${v.repo ? ` Ayrıntılar için [LICENSE](https://github.com/${v.repo}/blob/main/LICENSE) dosyasına bak.` : ''}\n` : '',
    v.author ? `---\n\n${v.author}${v.repo ? ` · [GitHub](https://github.com/${v.repo.split('/')[0]})` : ''}` : '',
  ].filter(x => x !== '').join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  $('rm-md').value = md;
  if (!$('rm-preview').hidden) $('rm-preview').innerHTML = mdPreview(md);
}
/** README önizlemesi için küçük bir Markdown çevirici (başlık, liste, kod bloğu, görsel, bağlantı, kalın, italik) */
function mdPreview(md) {
  const inline = s => escHtml(s)
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, a, u) => /^(https?:|[\w./-]+$)/.test(u) ? `<img src="${u}" alt="${a}">` : m)
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\*([^*]+)\*/g, '<i>$1</i>').replace(/`([^`]+)`/g, '<code>$1</code>');
  const out = []; let inCode = false, list = false;
  md.split('\n').forEach(l => {
    if (l.startsWith('```')) { if (list) { out.push('</ul>'); list = false; } out.push(inCode ? '</code></pre>' : '<pre><code>'); inCode = !inCode; return; }
    if (inCode) { out.push(escHtml(l) + '\n'); return; }
    if (/^- /.test(l)) { if (!list) { out.push('<ul>'); list = true; } out.push(`<li>${inline(l.slice(2))}</li>`); return; }
    if (list) { out.push('</ul>'); list = false; }
    const h = l.match(/^(#{1,3}) (.*)/);
    if (h) out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`);
    else if (l === '---') out.push('<hr>');
    else if (l.trim()) out.push(`<p>${inline(l)}</p>`);
  });
  if (list) out.push('</ul>');
  return out.join('');
}
(() => { const s = store.get(RM_KEY, null); if (s) rmEls.forEach(el => { if (s[el.dataset.rm] != null) el.value = s[el.dataset.rm]; }); })();
rmEls.forEach(el => el.addEventListener('input', rmBuild));
$('rm-view').addEventListener('click', e => {
  const b = e.target.closest('[data-v]'); if (!b) return;
  $('rm-view').querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
  const pv = b.dataset.v === 'preview';
  $('rm-md').hidden = pv; $('rm-preview').hidden = !pv;
  if (pv) $('rm-preview').innerHTML = mdPreview($('rm-md').value);
});
$('rm-copy').addEventListener('click', () => copyText($('rm-md').value));
$('rm-dl').addEventListener('click', () => downloadBlob(new Blob([$('rm-md').value], { type: 'text/markdown;charset=utf-8' }), 'README.md'));
rmBuild();
