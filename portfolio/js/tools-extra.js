/**
 * ARAÇLAR (2) — tools-extra.js
 * Kariyer: ilan–CV eşleştirici, ön yazı, başvuru takip panosu
 * Öğrenci: not ortalaması, devamsızlık, sınav geri sayımı + çalışma planı
 * Geliştirici: regex, renk kontrastı, kod görseli, zaman damgası + cron, proje önerici
 * tools.js'teki ortak yardımcıları ($, escHtml, toast, copyText, downloadBlob) kullanır.
 * Her şey tarayıcıda çalışır; kayıt gereken araçlar localStorage kullanır.
 */

/* ══════════════ ORTAK ══════════════ */
const store = {
  get(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* gizli sekme vb. */ } },
};
const uid = () => Math.random().toString(36).slice(2, 10);
const pad2 = n => String(n).padStart(2, '0');
const isoDay = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const trDate = (d, o = { day: 'numeric', month: 'long', year: 'numeric' }) => new Date(d).toLocaleDateString('tr-TR', o);
const lowerTr = s => String(s).toLocaleLowerCase('tr-TR');
/** CV oluşturucunun (ana sayfa) localStorage taslağı */
const cvDraft = () => store.get('cvMakerDraft', null);
function cvDraftText(d) {
  if (!d) return '';
  const extra = Array.isArray(d.sections) ? d.sections.map(s => `${s.title}\n${s.body}`) : [];
  return [d.ad, d.rol, d.oz, d.den, d.egt, d.bec, d.dil, ...extra].filter(Boolean).join('\n').replace(/\|/g, ' · ');
}

/* ══════════════ 18. İLAN–CV EŞLEŞTİRİCİ ══════════════ */
// Teknik terimler: ilanda geçerse "teknik beceri" sayılır. [görünen ad, eş anlamlılar…]
const TECH = [
  ['JavaScript', 'javascript', 'js', 'es6'], ['TypeScript', 'typescript', 'ts'], ['React', 'react', 'react.js', 'reactjs'], ['React Native', 'react native'],
  ['Vue', 'vue', 'vue.js', 'vuejs'], ['Angular', 'angular'], ['Next.js', 'next.js', 'nextjs'], ['Node.js', 'node.js', 'nodejs', 'node'],
  ['Express', 'express', 'express.js'], ['HTML', 'html', 'html5'], ['CSS', 'css', 'css3'], ['Sass', 'sass', 'scss'], ['Tailwind', 'tailwind', 'tailwindcss'],
  ['Bootstrap', 'bootstrap'], ['jQuery', 'jquery'], ['PHP', 'php'], ['Laravel', 'laravel'], ['Symfony', 'symfony'], ['WordPress', 'wordpress'],
  ['Python', 'python'], ['Django', 'django'], ['Flask', 'flask'], ['FastAPI', 'fastapi'], ['Java', 'java'], ['Spring', 'spring', 'spring boot'],
  ['Kotlin', 'kotlin'], ['Swift', 'swift'], ['Flutter', 'flutter'], ['Dart', 'dart'], ['C#', 'c#'], ['.NET', '.net', 'asp.net', 'dotnet'],
  ['C++', 'c++'], ['C', 'c'], ['Go', 'golang'], ['Rust', 'rust'], ['Ruby', 'ruby', 'rails'],
  ['SQL', 'sql'], ['MySQL', 'mysql'], ['PostgreSQL', 'postgresql', 'postgres'], ['SQLite', 'sqlite'], ['MongoDB', 'mongodb', 'mongo'], ['Redis', 'redis'],
  ['Oracle', 'oracle'], ['MSSQL', 'mssql', 'sql server'], ['Firebase', 'firebase'], ['GraphQL', 'graphql'], ['REST API', 'rest', 'restful', 'rest api', 'api'],
  ['Git', 'git'], ['GitHub', 'github'], ['GitLab', 'gitlab'], ['Docker', 'docker'], ['Kubernetes', 'kubernetes', 'k8s'], ['Linux', 'linux'],
  ['AWS', 'aws', 'amazon web services'], ['Azure', 'azure'], ['GCP', 'gcp', 'google cloud'], ['CI/CD', 'ci/cd', 'jenkins', 'github actions'],
  ['Jest', 'jest'], ['Unit test', 'unit test', 'birim test', 'test'], ['Selenium', 'selenium'], ['Figma', 'figma'], ['UI/UX', 'ui/ux', 'ux', 'ui'],
  ['Agile', 'agile', 'çevik'], ['Scrum', 'scrum'], ['Jira', 'jira'], ['OOP', 'oop', 'nesne yönelimli', 'object oriented'],
  ['Veri yapıları', 'veri yapıları', 'data structures'], ['Algoritmalar', 'algoritma', 'algorithms'], ['Machine Learning', 'machine learning', 'makine öğrenmesi', 'ml'],
  ['Pandas', 'pandas'], ['NumPy', 'numpy'], ['Excel', 'excel'], ['Power BI', 'power bi'], ['Tableau', 'tableau'], ['JavaFX', 'javafx'], ['Swing', 'swing'],
  ['Android', 'android'], ['iOS', 'ios'], ['Unity', 'unity'], ['Photoshop', 'photoshop'], ['SEO', 'seo'], ['İngilizce', 'ingilizce', 'english'], ['Almanca', 'almanca', 'german'],
];
const STOP_ATS = new Set(('ve veya ile ama fakat de da ki bu şu o bir için gibi daha çok en mi mı mu mü ne ya hem ise ancak her olan olarak olmak sahip ' +
  'tercihen tercih aranan arıyoruz arayışımız ekibimize ekip katılacak çalışacak iyi bilgi bilgisi bilen konusunda deneyim deneyimli tecrübe tecrübeli ' +
  'yıl yıllık alanında ilgili gibi üzere için olması bulunan kendi tüm şirket şirketimiz pozisyon pozisyonu iş görev sorumluluklar nitelikler genel ' +
  'açık öğrenmeye öğrenmek yazabilen kullanabilen bilen yapabilen destek olmak katılmak yatkın derecede sebebi sebebidir artı temel ' +
  'adayların aday kişi takım yeteneği yetkinliği becerisi güçlü yüksek etkili sahibi mezun mezunu öğrencisi az en at olan olacak yapacak ' +
  'the a an and or of to in is it on for with as at by be are was this that we you our your will have has from who can able strong good ' +
  'experience knowledge skills skill years year work working team plus preferred required requirements responsibilities job role candidate ' +
  'ability understanding using use including etc like well within across new must should would about other more').split(/\s+/));
const SAMPLE_JOB = `Stajyer Web Geliştirici (Full-Stack)

Ekibimize katılacak, öğrenmeye açık bir stajyer arıyoruz.

Aranan nitelikler:
- Bilgisayar / Yazılım Mühendisliği öğrencisi
- HTML, CSS ve JavaScript bilgisi
- PHP veya Node.js ile backend geliştirme deneyimi
- MySQL ya da PostgreSQL ile SQL sorguları yazabilen
- Git ve GitHub kullanabilen
- REST API mantığını bilen
- React bilgisi tercih sebebidir
- Docker ile ilgili temel bilgi artı
- İyi derecede İngilizce, takım çalışmasına yatkın

Sorumluluklar:
- Web uygulamalarımızın ön yüz ve arka yüz geliştirmesine destek olmak
- Unit test yazmak, kod incelemelerine katılmak`;

/** Terim metinde geçiyor mu?
 *  Teknik terimler (exact) kelime sınırıyla aranır: "java" → "javascript"i saymaz, "PHP'de"yi sayar.
 *  Genel kelimelerde Türkçe ekler için gövde karşılaştırması da yapılır (geliştirme ~ geliştirici). */
function inText(hayLower, term, exact = false) {
  const t = lowerTr(term).trim();
  if (!t) return false;
  if (exact || t.length <= 3) {
    const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^\\p{L}\\p{N}+#])${esc}(?=$|[^\\p{L}\\p{N}+#])`, 'u').test(hayLower);
  }
  if (hayLower.includes(t)) return true;
  const stem = t.slice(0, Math.max(5, Math.ceil(t.length * .7)));
  return t.length >= 6 && hayLower.includes(stem);
}

function atsRun() {
  const job = $('ats-job').value, cv = $('ats-cv').value;
  const jobL = ' ' + lowerTr(job).replace(/\s+/g, ' ') + ' ', cvL = ' ' + lowerTr(cv).replace(/\s+/g, ' ') + ' ';
  if (job.trim().length < 40 || cv.trim().length < 20) {
    $('ats-detail').hidden = true;
    $('ats-score').textContent = '—'; $('ats-ring').style.setProperty('--p', 0); $('ats-ring').dataset.level = '';
    $('ats-summary').textContent = job.trim().length < 40 ? 'İlan metnini yapıştır (en az birkaç cümle).' : 'Şimdi CV metnini ekle.';
    return;
  }
  // 1) Teknik terimler
  const tech = TECH.filter(([, ...alts]) => alts.some(a => inText(jobL, a, true)))
    .map(([name, ...alts]) => ({ name, ok: alts.some(a => inText(cvL, a, true)) || inText(cvL, name, true) }));
  // 2) Sık geçen diğer kelimeler (teknik terimler hariç)
  const techWords = new Set(TECH.flatMap(t => t.slice(1).map(lowerTr)));
  const freq = {};
  (lowerTr(job).match(/[\p{L}][\p{L}\p{N}+#.-]*/gu) || []).map(w => w.replace(/[.-]+$/, ''))
    .filter(w => w.length > 3 && !STOP_ATS.has(w) && !techWords.has(w)).forEach(w => { freq[w] = (freq[w] || 0) + 1; });
  const words = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([w, n]) => ({ name: w, n, ok: inText(cvL, w) }));

  const techScore = tech.length ? tech.filter(t => t.ok).length / tech.length : 1;
  const wordScore = words.length ? words.filter(w => w.ok).length / words.length : 1;
  const score = Math.round((tech.length ? techScore * .75 + wordScore * .25 : wordScore) * 100);

  $('ats-score').textContent = `%${score}`;
  $('ats-ring').style.setProperty('--p', score);
  $('ats-ring').dataset.level = score >= 70 ? 'hi' : score >= 45 ? 'mid' : 'lo';
  $('ats-summary').textContent = score >= 70 ? 'Güçlü eşleşme. CV\'n bu ilanın diliyle büyük ölçüde örtüşüyor.'
    : score >= 45 ? 'Orta eşleşme. Bildiğin ama yazmadığın becerileri eklersen puan hızla yükselir.'
    : 'Zayıf eşleşme. CV\'yi bu ilana göre uyarlamanı ya da daha uygun ilanlara bakmanı öneririm.';
  const chip = x => `<span class="kw ${x.ok ? 'ok' : 'miss'}"><i class="fa-solid ${x.ok ? 'fa-check' : 'fa-xmark'}"></i>${escHtml(x.name)}${x.n > 1 ? ` <small>×${x.n}</small>` : ''}</span>`;
  $('ats-tech').innerHTML = tech.length ? tech.sort((a, b) => a.ok - b.ok).map(chip).join('') : '<span class="kw">İlanda tanıdık bir teknik terim bulunamadı</span>';
  $('ats-words').innerHTML = words.sort((a, b) => a.ok - b.ok).map(chip).join('');

  const missTech = tech.filter(t => !t.ok).map(t => t.name);
  const tips = [];
  if (missTech.length) tips.push(`<b>Eksik teknik beceriler:</b> ${missTech.map(escHtml).join(', ')}. Bunları gerçekten biliyorsan CV'ne, mümkünse bir projeyle birlikte ekle. Bilmiyorsan ilanda "tercih sebebi" olanları ayırt et; hepsini bilmen beklenmez.`);
  const years = job.match(/(\d+)\s*\+?\s*(yıl|years?)/i);
  if (years) tips.push(`İlan <b>${escHtml(years[0])}</b> deneyim istiyor. Deneyimin azsa staj, proje ve gönüllü çalışmalarını tarihleriyle yazarak açığı kapat.`);
  if (/ingilizce|english/i.test(job) && !/ingilizce|english/i.test(cv)) tips.push('İlan İngilizce istiyor ama CV\'nde dil seviyen geçmiyor. "İngilizce — B2 / İleri" gibi net bir satır ekle.');
  if (cv.length < 600) tips.push('CV metnin kısa görünüyor. Projelerinde ne yaptığını ve hangi teknolojiyi kullandığını birer cümleyle anlat.');
  if (!/\d/.test(cv)) tips.push('Sayılarla somutlaştır: "3 kişilik ekipte", "10.000 satırlık veri", "%40 daha hızlı" gibi ifadeler dikkat çeker.');
  tips.push('Aday takip sistemleri (ATS) çoğunlukla düz metin okur. Tablo ve görsel içinde kalan yazıları algılayamayabilir; becerilerini düz metin olarak yaz.');
  $('ats-tips').innerHTML = tips.map(t => `<li>${t}</li>`).join('');
  $('ats-detail').hidden = false;
}
['ats-job', 'ats-cv'].forEach(id => $(id).addEventListener('input', () => { clearTimeout(atsRun.t); atsRun.t = setTimeout(atsRun, 250); }));
$('ats-fill').addEventListener('click', () => {
  const t = cvDraftText(cvDraft());
  if (!t) return toast('CV oluşturucuda kayıtlı bilgi bulunamadı');
  $('ats-cv').value = t; atsRun(); toast('CV bilgilerin getirildi');
});
$('ats-sample').addEventListener('click', () => { $('ats-job').value = SAMPLE_JOB; atsRun(); });
atsRun();

/* ══════════════ 19. ÖN YAZI ══════════════ */
const CL_KEY = 'coverLetterForm';
const clEls = [...document.querySelectorAll('[data-cl]')];
const clVal = () => Object.fromEntries(clEls.map(el => [el.dataset.cl, el.value.trim()]));
const listJoin = (arr, and) => arr.length <= 1 ? (arr[0] || '') : `${arr.slice(0, -1).join(', ')} ${and} ${arr[arr.length - 1]}`;

function coverLetter(v) {
  const skills = v.skills.split(',').map(s => s.trim()).filter(Boolean).slice(0, 5);
  const today = new Date();
  if (v.lang === 'en') {
    const co = v.company || '[Company]', pos = v.position || '[Position]';
    const warm = v.tone === 'warm';
    return [
      today.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), '',
      warm ? `Hi ${co} team,` : `Dear Hiring Manager,`, '',
      `I am writing to apply for the ${pos} position at ${co}. ${v.role ? `As a ${v.role}, ` : ''}I enjoy turning ideas into working software and I am eager to contribute to a team where I can keep learning.`, '',
      skills.length ? `My main strengths are ${listJoin(skills, 'and')}. ${v.win ? `For example, I ${v.win.replace(/^i\s+/i, '')}. ` : ''}Working on real projects taught me to break problems down, write maintainable code and ask the right questions early.` : (v.win ? `Recently, I ${v.win}. ` : ''),
      '',
      v.why ? `What draws me to ${co} is ${v.why}. I would love to bring my energy and curiosity to your team.` : `I am particularly interested in ${co} because of the impact your products have on users, and I would love to bring my energy and curiosity to your team.`, '',
      `Thank you for your time and consideration. I would be happy to discuss how I can contribute${warm ? ' — looking forward to hearing from you!' : '.'}`, '',
      warm ? 'Best wishes,' : 'Sincerely,', v.name || '[Your Name]',
    ].join('\n').replace(/\n{3,}/g, '\n\n');
  }
  const co = v.company || '[Şirket]', pos = v.position || '[Pozisyon]';
  const warm = v.tone === 'warm';
  return [
    today.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }), '',
    warm ? `Merhaba ${co} ekibi,` : 'Sayın İşe Alım Yetkilisi,', '',
    `${co} bünyesindeki ${pos} pozisyonu için başvurumu iletmek istiyorum. ${v.role ? `${v.role} olarak fikirleri` : 'Fikirleri'} çalışan yazılıma dönüştürmekten keyif alıyorum ve sürekli öğrenebileceğim bir ekibe katkı sunmak istiyorum.`, '',
    skills.length ? `En güçlü olduğum alanlar ${listJoin(skills, 've')}. ${v.win ? `Örneğin ${v.win.replace(/[.]$/, '')}. ` : ''}Gerçek projeler üzerinde çalışmak bana problemi parçalara ayırmayı, sürdürülebilir kod yazmayı ve doğru soruları erkenden sormayı öğretti.` : (v.win ? `Son olarak ${v.win.replace(/[.]$/, '')}.` : ''),
    '',
    v.why ? `${co} ekibine ilgi duymamın en büyük nedeni ${v.why.replace(/[.]$/, '')}. Enerjimi ve merakımı ekibinize taşımak isterim.` : `${co} ekibinin ürünleriyle kullanıcıların hayatına dokunma biçimi beni heyecanlandırıyor. Enerjimi ve merakımı ekibinize taşımak isterim.`, '',
    `Zaman ayırdığınız için teşekkür ederim. Nasıl katkı sağlayabileceğimi bir görüşmede konuşmaktan memnuniyet duyarım${warm ? '. Haberlerinizi bekliyorum!' : '.'}`, '',
    warm ? 'Sevgiler,' : 'Saygılarımla,', v.name || '[Adın Soyadın]',
  ].join('\n').replace(/\n{3,}/g, '\n\n');
}
function clRender() {
  const v = clVal();
  store.set(CL_KEY, v);
  $('cl-text').value = coverLetter(v);
  clWords();
}
function clWords() {
  const n = ($('cl-text').value.match(/\S+/g) || []).length;
  $('cl-words').textContent = `${n} kelime · ${n > 400 ? 'biraz uzun, 250–350 kelime idealdir' : n < 150 ? 'kısa ve öz' : 'ideal uzunlukta'}`;
}
(() => { const saved = store.get(CL_KEY, null); if (saved) clEls.forEach(el => { if (saved[el.dataset.cl] != null) el.value = saved[el.dataset.cl]; }); })();
clEls.forEach(el => el.addEventListener('input', clRender));
$('cl-text').addEventListener('input', clWords);
$('cl-fill').addEventListener('click', () => {
  const d = cvDraft();
  if (!d) return toast('CV oluşturucuda kayıtlı bilgi bulunamadı');
  const set = (k, v) => { const el = clEls.find(e => e.dataset.cl === k); if (el && v) el.value = v; };
  set('name', d.ad); set('role', d.rol); set('skills', (d.bec || '').split(',').slice(0, 5).join(', ').trim());
  clRender(); toast('CV bilgilerin dolduruldu');
});
$('cl-copy').addEventListener('click', () => copyText($('cl-text').value));
$('cl-dl').addEventListener('click', () => downloadBlob(new Blob([$('cl-text').value], { type: 'text/plain;charset=utf-8' }), `on-yazi-${(clVal().company || 'basvuru').replace(/\s+/g, '-').toLowerCase()}.txt`));
$('cl-mail').addEventListener('click', () => {
  const v = clVal();
  location.href = `mailto:?subject=${encodeURIComponent(`${v.position || 'Başvuru'} — ${v.name || ''}`.trim())}&body=${encodeURIComponent($('cl-text').value)}`;
});
clRender();

/* ══════════════ 20. BAŞVURU TAKİP PANOSU ══════════════ */
const JB_KEY = 'jobBoard';
const STAGES = [
  ['save', 'Kaydedildi', 'fa-bookmark'], ['applied', 'Başvuruldu', 'fa-paper-plane'], ['interview', 'Mülakat', 'fa-comments'],
  ['offer', 'Teklif', 'fa-trophy'], ['rejected', 'Olumsuz', 'fa-circle-xmark'],
];
let jobs = store.get(JB_KEY, []);
const jbSave = () => store.set(JB_KEY, jobs);
const daysSince = d => d ? Math.floor((Date.now() - new Date(d + 'T00:00')) / 864e5) : null;

function jbRender() {
  const today = isoDay(new Date());
  $('jb-board').innerHTML = STAGES.map(([key, name, icon]) => {
    const list = jobs.filter(j => j.stage === key);
    return `<div class="jb-col" data-stage="${key}">
      <h4><i class="fa-solid ${icon}"></i>${name}<span>${list.length}</span></h4>
      <div class="jb-cards">${list.map(j => {
        const ago = daysSince(j.applied);
        const due = j.remind && j.remind <= today;
        const stale = j.stage === 'applied' && ago >= 10 && !j.remind;
        let host = '';
        try { host = j.url ? new URL(j.url).hostname.replace(/^www\./, '') : ''; } catch { /* geçersiz bağlantı */ }
        return `<article class="jb-card${due ? ' due' : ''}" draggable="true" data-id="${j.id}" tabindex="0" aria-label="${escHtml(j.company)} — düzenlemek için Enter">
          <b>${escHtml(j.company)}</b>${j.position ? `<span>${escHtml(j.position)}</span>` : ''}
          <div class="jb-meta">${j.applied ? `<small><i class="fa-regular fa-calendar"></i> ${ago === 0 ? 'bugün' : ago + ' gün önce'}</small>` : ''}
            ${host ? `<a href="${escHtml(j.url)}" target="_blank" rel="noopener" onclick="event.stopPropagation()"><i class="fa-solid fa-link"></i> ${escHtml(host)}</a>` : ''}</div>
          ${due ? `<em class="jb-flag"><i class="fa-solid fa-bell"></i> Hatırlatma: ${trDate(j.remind, { day: 'numeric', month: 'short' })}</em>` : ''}
          ${stale ? `<em class="jb-flag soft"><i class="fa-solid fa-hourglass"></i> ${ago} gündür ses yok, kısa bir takip e-postası at</em>` : ''}
          ${j.note ? `<p>${escHtml(j.note.slice(0, 90))}${j.note.length > 90 ? '…' : ''}</p>` : ''}
          <div class="jb-move"><button type="button" data-move="-1" aria-label="Önceki aşama">‹</button><button type="button" data-move="1" aria-label="Sonraki aşama">›</button></div>
        </article>`;
      }).join('') || '<p class="jb-empty">Buraya sürükle</p>'}</div>
    </div>`;
  }).join('');
  const n = k => jobs.filter(j => j.stage === k).length;
  const sent = jobs.filter(j => j.stage !== 'save').length;
  const answered = n('interview') + n('offer') + n('rejected');
  $('jb-stats').innerHTML = [[jobs.length, 'Toplam'], [sent, 'Başvuru'], [n('interview'), 'Mülakat'], [n('offer'), 'Teklif'],
    [sent ? `%${Math.round(answered / sent * 100)}` : '—', 'Dönüş oranı']].map(([v, k]) => `<div><b>${v}</b><span>${k}</span></div>`).join('');
}
function jbMove(id, stage) {
  const j = jobs.find(x => x.id === id);
  if (!j || j.stage === stage) return;
  j.stage = stage;
  if (stage === 'applied' && !j.applied) j.applied = isoDay(new Date());
  jbSave(); jbRender();
}
$('jb-add').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target.elements;
  jobs.unshift({ id: uid(), company: f.company.value.trim(), position: f.position.value.trim(), url: f.url.value.trim(), stage: 'save', applied: '', remind: '', note: '' });
  e.target.reset(); jbSave(); jbRender(); f.company.focus();
});
const board = $('jb-board');
let dragId = null;
board.addEventListener('dragstart', e => { const c = e.target.closest('.jb-card'); if (!c) return; dragId = c.dataset.id; c.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; });
board.addEventListener('dragend', () => { dragId = null; board.querySelectorAll('.dragging, .over').forEach(x => x.classList.remove('dragging', 'over')); });
board.addEventListener('dragover', e => { const col = e.target.closest('.jb-col'); if (!col || !dragId) return; e.preventDefault(); board.querySelectorAll('.jb-col.over').forEach(c => c !== col && c.classList.remove('over')); col.classList.add('over'); });
board.addEventListener('drop', e => { const col = e.target.closest('.jb-col'); if (!col || !dragId) return; e.preventDefault(); jbMove(dragId, col.dataset.stage); });
board.addEventListener('click', e => {
  const card = e.target.closest('.jb-card'); if (!card) return;
  const mv = e.target.closest('[data-move]');
  if (mv) {
    const j = jobs.find(x => x.id === card.dataset.id);
    const i = STAGES.findIndex(s => s[0] === j.stage) + +mv.dataset.move;
    if (STAGES[i]) jbMove(j.id, STAGES[i][0]);
    return;
  }
  jbOpen(card.dataset.id);
});
board.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('jb-card')) jbOpen(e.target.dataset.id); });

const dlg = $('jb-dialog'), editForm = $('jb-edit');
editForm.elements.stage.innerHTML = STAGES.map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
let editing = null;
function jbOpen(id) {
  editing = jobs.find(j => j.id === id);
  if (!editing) return;
  ['company', 'position', 'url', 'applied', 'remind', 'stage', 'note'].forEach(k => { editForm.elements[k].value = editing[k] || ''; });
  dlg.showModal();
}
editForm.addEventListener('submit', e => {
  if (e.submitter?.value !== 'save' || !editing) return;
  if (!editForm.elements.company.value.trim()) { e.preventDefault(); return; }
  ['company', 'position', 'url', 'applied', 'remind', 'stage', 'note'].forEach(k => { editing[k] = editForm.elements[k].value.trim(); });
  jbSave(); jbRender();
});
$('jb-cancel').addEventListener('click', () => dlg.close());
$('jb-del').addEventListener('click', () => {
  if (!editing || !confirm(`"${editing.company}" silinsin mi?`)) return;
  jobs = jobs.filter(j => j !== editing); jbSave(); jbRender(); dlg.close();
});
$('jb-export').addEventListener('click', () => downloadBlob(new Blob([JSON.stringify(jobs, null, 2)], { type: 'application/json' }), `basvurular-${isoDay(new Date())}.json`));
$('jb-csv').addEventListener('click', () => {
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['Şirket', 'Pozisyon', 'Aşama', 'Başvuru tarihi', 'Hatırlatma', 'Bağlantı', 'Not'],
    ...jobs.map(j => [j.company, j.position, STAGES.find(s => s[0] === j.stage)?.[1], j.applied, j.remind, j.url, j.note])];
  downloadBlob(new Blob(['﻿' + rows.map(r => r.map(q).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), `basvurular-${isoDay(new Date())}.csv`);
});
$('jb-import').addEventListener('change', async e => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data)) throw new Error();
    const valid = data.filter(j => j && typeof j.company === 'string' && STAGES.some(s => s[0] === j.stage))
      .map(j => ({ id: uid(), company: j.company.slice(0, 80), position: String(j.position || '').slice(0, 80), url: String(j.url || ''), stage: j.stage, applied: String(j.applied || ''), remind: String(j.remind || ''), note: String(j.note || '').slice(0, 1000) }));
    if (jobs.length && !confirm(`${valid.length} başvuru yüklenecek ve mevcut ${jobs.length} başvurunun yerine geçecek. Devam edilsin mi?`)) return;
    jobs = valid; jbSave(); jbRender(); toast(`${valid.length} başvuru yüklendi`);
  } catch { toast('Dosya okunamadı'); } finally { e.target.value = ''; }
});
jbRender();

/* ══════════════ 21. NOT ORTALAMASI ══════════════ */
const GPA_KEY = 'gpaCalc';
const SCALES = {
  std: [['AA', 4], ['BA', 3.5], ['BB', 3], ['CB', 2.5], ['CC', 2], ['DC', 1.5], ['DD', 1], ['FD', .5], ['FF', 0]],
  plus: [['A', 4], ['A-', 3.7], ['B+', 3.3], ['B', 3], ['B-', 2.7], ['C+', 2.3], ['C', 2], ['C-', 1.7], ['D+', 1.3], ['D', 1], ['F', 0]],
};
const gpaState = store.get(GPA_KEY, null) || { scale: 'std', prev: '', prevCr: '', target: '', rows: [
  { name: 'Veri Yapıları', cr: 6, g: 'BA' }, { name: 'Web Programlama', cr: 5, g: 'AA' }, { name: 'Olasılık ve İstatistik', cr: 5, g: 'CB' }, { name: 'İngilizce III', cr: 3, g: '' },
] };
const fmt2 = x => x.toFixed(2).replace('.', ',');
function gpaRowsHtml() {
  const scale = SCALES[gpaState.scale];
  return `<div class="gpa-head"><span>Ders</span><span>Kredi / AKTS</span><span>Harf notu</span><span></span></div>` + gpaState.rows.map((r, i) => `
    <div class="gpa-row" data-i="${i}">
      <input data-k="name" value="${escHtml(r.name)}" placeholder="Ders adı" aria-label="Ders adı" />
      <input data-k="cr" type="number" min="0" max="30" step="0.5" value="${r.cr}" aria-label="Kredi" />
      <select data-k="g" aria-label="Harf notu"><option value="">— henüz yok</option>${scale.map(([l, p]) => `<option value="${l}" ${r.g === l ? 'selected' : ''}>${l} · ${String(p).replace('.', ',')}</option>`).join('')}</select>
      <button type="button" class="round-btn" data-del aria-label="Dersi sil"><i class="fa-solid fa-xmark"></i></button>
    </div>`).join('');
}
function gpaCalc() {
  store.set(GPA_KEY, gpaState);
  const pts = Object.fromEntries(SCALES[gpaState.scale]);
  const graded = gpaState.rows.filter(r => r.g !== '' && pts[r.g] != null && +r.cr > 0);
  const cr = graded.reduce((a, r) => a + +r.cr, 0);
  const term = cr ? graded.reduce((a, r) => a + pts[r.g] * r.cr, 0) / cr : null;
  const prev = parseFloat(String(gpaState.prev).replace(',', '.')), prevCr = +gpaState.prevCr || 0;
  const hasPrev = !isNaN(prev) && prevCr > 0;
  const cum = term != null ? (hasPrev ? (prev * prevCr + term * cr) / (prevCr + cr) : term) : (hasPrev ? prev : null);
  const pending = gpaState.rows.filter(r => r.g === '' && +r.cr > 0);
  const out = [[term != null ? fmt2(term) : '—', 'Dönem ortalaması (YANO)'], [cum != null ? fmt2(cum) : '—', 'Genel ortalama (GANO)'], [cr + (hasPrev ? prevCr : 0), 'Toplam kredi']];
  if (term != null) {
    const tag = cum >= 3.5 ? 'Yüksek onur' : cum >= 3 ? 'Onur' : cum < 2 ? 'Sınamalı (2,00 altı)' : 'Başarılı';
    out.push([tag, 'Durum']);
  }
  $('gpa-out').innerHTML = out.map(([v, k]) => `<div><b>${v}</b><span>${k}</span></div>`).join('');

  // Hedef: notu girilmemiş derslerden ortalama kaç gerekiyor?
  const target = parseFloat(String(gpaState.target).replace(',', '.'));
  let hint = '';
  if (!isNaN(target) && pending.length) {
    const pendCr = pending.reduce((a, r) => a + +r.cr, 0);
    const baseCr = (hasPrev ? prevCr : 0) + cr, basePts = (hasPrev ? prev * prevCr : 0) + (term != null ? term * cr : 0);
    const need = (target * (baseCr + pendCr) - basePts) / pendCr;
    const letter = SCALES[gpaState.scale].slice().reverse().find(([, p]) => p >= need - 1e-9);
    hint = need > 4 ? `Notu girilmemiş ${pending.length} dersin hepsinden en yüksek notu alsan bile bu dönem ${fmt2(target)} hedefine ulaşılamıyor.`
      : need <= 0 ? `Hedef ${fmt2(target)} zaten garanti, kalan derslerden ne alırsan al.`
      : `${fmt2(target)} hedefi için notu girilmemiş ${pending.length} dersten (${pendCr} kredi) ortalama <b>${fmt2(need)}</b> almalısın${letter ? ` (yaklaşık ${letter[0]} ve üstü)` : ''}.`;
  } else if (!isNaN(target)) hint = 'Hedef hesaplaması için notu henüz belli olmayan dersleri "henüz yok" olarak bırak.';
  $('gpa-hint').innerHTML = hint;
}
function gpaDraw() { $('gpa-rows').innerHTML = gpaRowsHtml(); gpaCalc(); }
$('gpa-rows').addEventListener('input', e => {
  const row = e.target.closest('.gpa-row'); if (!row) return;
  const r = gpaState.rows[row.dataset.i], k = e.target.dataset.k;
  r[k] = k === 'cr' ? (+e.target.value || 0) : e.target.value;
  gpaCalc();
});
$('gpa-rows').addEventListener('click', e => {
  if (!e.target.closest('[data-del]')) return;
  gpaState.rows.splice(e.target.closest('.gpa-row').dataset.i, 1); gpaDraw();
});
$('gpa-add').addEventListener('click', () => { gpaState.rows.push({ name: '', cr: 5, g: '' }); gpaDraw(); $('gpa-rows').querySelector('.gpa-row:last-child input').focus(); });
$('gpa-clear').addEventListener('click', () => { if (confirm('Tüm dersler silinsin mi?')) { gpaState.rows = [{ name: '', cr: 5, g: '' }]; gpaDraw(); } });
[['gpa-prev', 'prev'], ['gpa-prev-cr', 'prevCr'], ['gpa-target', 'target']].forEach(([id, k]) => {
  $(id).value = gpaState[k]; $(id).addEventListener('input', e => { gpaState[k] = e.target.value; gpaCalc(); });
});
$('gpa-scale').value = gpaState.scale;
$('gpa-scale').addEventListener('change', e => {
  const from = Object.fromEntries(SCALES[gpaState.scale]), to = SCALES[e.target.value];
  // Notları en yakın karşılığa çevir
  gpaState.rows.forEach(r => { if (r.g !== '' && from[r.g] != null) r.g = to.reduce((b, x) => Math.abs(x[1] - from[r.g]) < Math.abs(b[1] - from[r.g]) ? x : b)[0]; });
  gpaState.scale = e.target.value; gpaDraw();
});
gpaDraw();

/* ══════════════ 22. DEVAMSIZLIK ══════════════ */
const ABS_KEY = 'absenceCalc';
const absState = store.get(ABS_KEY, null) || { weeks: 14, limit: 30, rows: [
  { name: 'Veri Yapıları', h: 4, miss: 6, limit: '' }, { name: 'Web Programlama (Lab)', h: 2, miss: 4, limit: 20 },
] };
function absDraw() {
  $('abs-weeks').value = absState.weeks; $('abs-limit').value = absState.limit;
  $('abs-list').innerHTML = absState.rows.map((r, i) => `
    <div class="abs-card" data-i="${i}">
      <div class="abs-inputs">
        <label class="field abs-name"><span>Ders</span><input data-k="name" value="${escHtml(r.name)}" placeholder="Ders adı" /></label>
        <label class="field"><span>Haftalık saat</span><input data-k="h" type="number" min="1" max="20" value="${r.h}" /></label>
        <label class="field"><span>Kaçırılan saat</span><input data-k="miss" type="number" min="0" max="400" value="${r.miss}" /></label>
        <label class="field"><span>Sınır % <em>(boş = ${absState.limit})</em></span><input data-k="limit" type="number" min="1" max="100" value="${r.limit}" placeholder="${absState.limit}" /></label>
        <button type="button" class="round-btn" data-del aria-label="Dersi sil"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="abs-res"></div>
    </div>`).join('');
  absCalc();
}
function absCalc() {
  store.set(ABS_KEY, absState);
  document.querySelectorAll('.abs-card').forEach(card => {
    const r = absState.rows[card.dataset.i];
    const total = r.h * absState.weeks;
    const lim = +(r.limit || absState.limit);
    const maxMiss = Math.floor(total * lim / 100);
    const left = maxMiss - r.miss;
    const pct = maxMiss ? Math.min(100, r.miss / maxMiss * 100) : 100;
    const lessons = Math.floor(Math.max(0, left) / r.h);
    const cls = left < 0 ? 'over' : pct >= 75 ? 'warn' : 'ok';
    card.querySelector('.abs-res').innerHTML = `
      <div class="abs-bar ${cls}"><i style="width:${pct}%"></i></div>
      <p class="abs-text ${cls}">${left < 0 ? `<b>Sınırı ${-left} saat aştın.</b> Bu dersten devamsızlıktan kalma riskin var; hocanla ya da danışmanınla konuş.`
        : left === 0 ? '<b>Hiç hakkın kalmadı.</b> Bundan sonraki her derse girmelisin.'
        : `<b>${left} saat</b> daha kaçırabilirsin ${lessons >= 1 ? `(bu dersten yaklaşık <b>${lessons} hafta</b>)` : '(bir haftalık dersten az)'}. Toplam ${total} saatin en fazla ${maxMiss} saati (%${lim}).`}</p>`;
  });
}
$('abs-list').addEventListener('input', e => {
  const card = e.target.closest('.abs-card'); if (!card) return;
  const k = e.target.dataset.k;
  absState.rows[card.dataset.i][k] = k === 'name' ? e.target.value : k === 'limit' ? e.target.value : Math.max(0, +e.target.value || 0);
  if (k === 'h' && !+e.target.value) absState.rows[card.dataset.i].h = 1;
  absCalc();
});
$('abs-list').addEventListener('click', e => { if (e.target.closest('[data-del]')) { absState.rows.splice(e.target.closest('.abs-card').dataset.i, 1); absDraw(); } });
$('abs-add').addEventListener('click', () => { absState.rows.push({ name: '', h: 3, miss: 0, limit: '' }); absDraw(); });
$('abs-weeks').addEventListener('input', e => { absState.weeks = Math.max(1, +e.target.value || 14); absCalc(); });
$('abs-limit').addEventListener('input', e => { absState.limit = Math.min(100, Math.max(1, +e.target.value || 30)); absDraw(); });
absDraw();

/* ══════════════ 23. SINAV GERİ SAYIMI + ÇALIŞMA PLANI ══════════════ */
const EX_KEY = 'examPlanner';
const exState = store.get(EX_KEY, null) || { hours: 3, weekend: true, exams: [] };
const exSave = () => store.set(EX_KEY, exState);
const EX_COLORS = ['#0a84ff', '#bf5af2', '#ff9f0a', '#30d158', '#ff375f', '#64d2ff'];
let exTick;

function countdown(dateStr) {
  const ms = new Date(dateStr) - Date.now();
  if (ms <= 0) return null;
  const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4);
  return { d, h, m };
}
function exDrawCards() {
  const list = exState.exams.slice().sort((a, b) => a.date.localeCompare(b.date));
  $('ex-cards').innerHTML = list.map(x => {
    const c = countdown(x.date);
    const i = exState.exams.indexOf(x);
    return `<div class="ex-card${c ? '' : ' past'}" style="--c:${EX_COLORS[i % EX_COLORS.length]}">
      <button type="button" class="ex-x" data-del="${x.id}" aria-label="${escHtml(x.name)} sınavını sil"><i class="fa-solid fa-xmark"></i></button>
      <b>${escHtml(x.name)}</b>
      <small>${new Date(x.date).toLocaleString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</small>
      <div class="ex-count">${c ? `<span><b>${c.d}</b>gün</span><span><b>${c.h}</b>saat</span><span><b>${c.m}</b>dk</span>` : '<em>Sınav geçti, umarım iyi geçmiştir!</em>'}</div>
      <small>${x.topics.length} konu</small>
    </div>`;
  }).join('');
  const any = exState.exams.length > 0;
  $('ex-opts').hidden = !any; $('ex-actions').hidden = !any;
}
/** Konuları günlere dağıtır: her sınav için bugünden sınavdan önceki güne kadar; son gün tekrar. */
function exPlan() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = {}; // iso → [{exam, text, kind}]
  const upcoming = exState.exams.filter(x => new Date(x.date) > Date.now());
  upcoming.forEach(x => {
    const examDay = new Date(x.date); examDay.setHours(0, 0, 0, 0);
    const avail = [];
    for (let d = new Date(today); d < examDay; d.setDate(d.getDate() + 1)) {
      const wd = d.getDay();
      if (exState.weekend || (wd !== 0 && wd !== 6)) avail.push(isoDay(d));
    }
    const color = EX_COLORS[exState.exams.indexOf(x) % EX_COLORS.length];
    const push = (iso, text, kind) => (days[iso] ||= []).push({ name: x.name, text, kind, color });
    if (!avail.length) { push(isoDay(examDay), 'Sınav günü: kısa bir göz gezdirme yeter.', 'review'); return; }
    const topics = x.topics.length ? x.topics : ['Ders notlarını baştan sona çalış'];
    const study = avail.length > 1 ? avail.slice(0, -1) : avail;     // son gün tekrar
    topics.forEach((t, i) => push(study[Math.floor(i * study.length / topics.length)], t, 'topic'));
    if (avail.length > 1) push(avail[avail.length - 1], 'Genel tekrar + çıkmış sorular', 'review');
    push(isoDay(examDay), `Sınav · ${new Date(x.date).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}`, 'exam');
  });
  const keys = Object.keys(days).sort();
  if (!keys.length) { $('ex-plan').innerHTML = exState.exams.length ? '<p class="result-sub">Yaklaşan sınav yok.</p>' : ''; return; }
  $('ex-plan').innerHTML = `<h3 class="table-title">Çalışma planın <small>— günde ${exState.hours} saat</small></h3><ol class="ex-plan">` + keys.map(k => {
    const items = days[k], study = items.filter(i => i.kind !== 'exam');
    const per = study.length ? Math.round(exState.hours * 60 / study.length) : 0;
    const d = new Date(k + 'T00:00'), isToday = k === isoDay(new Date());
    return `<li class="${isToday ? 'today' : ''}"><div class="ex-day"><b>${d.getDate()}</b><span>${d.toLocaleDateString('tr-TR', { month: 'short' })}</span><small>${isToday ? 'Bugün' : d.toLocaleDateString('tr-TR', { weekday: 'short' })}</small></div>
      <ul>${items.map(i => `<li class="${i.kind}" style="--c:${i.color}"><span class="ex-tag">${escHtml(i.name)}</span>${escHtml(i.text)}${i.kind !== 'exam' && per ? ` <small>~${per >= 60 ? (per / 60).toFixed(1).replace('.0', '').replace('.', ',') + ' sa' : per + ' dk'}</small>` : ''}</li>`).join('')}</ul></li>`;
  }).join('') + '</ol>';
}
function exRender() { exDrawCards(); exPlan(); }
$('ex-add').addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target.elements;
  if (new Date(f.date.value) <= Date.now()) return toast('Gelecekte bir tarih seç');
  exState.exams.push({ id: uid(), name: f.name.value.trim(), date: f.date.value, topics: f.topics.value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 60) });
  exSave(); e.target.reset(); exRender(); toast('Sınav eklendi, plan güncellendi');
});
$('ex-cards').addEventListener('click', e => {
  const b = e.target.closest('[data-del]'); if (!b) return;
  exState.exams = exState.exams.filter(x => x.id !== b.dataset.del); exSave(); exRender();
});
$('ex-hours').value = exState.hours; $('ex-weekend').checked = exState.weekend;
$('ex-hours').addEventListener('input', e => { exState.hours = Math.min(14, Math.max(1, +e.target.value || 3)); exSave(); exPlan(); });
$('ex-weekend').addEventListener('change', e => { exState.weekend = e.target.checked; exSave(); exPlan(); });
$('ex-ics').addEventListener('click', () => {
  const stamp = d => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const icsEsc = s => s.replace(/([\;,])/g, '\\$1').replace(/\n/g, '\\n');
  const ev = exState.exams.map(x => {
    const start = new Date(x.date), end = new Date(start.getTime() + 2 * 36e5);
    return ['BEGIN:VEVENT', `UID:${x.id}@egekavlak-araclar`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
      `SUMMARY:${icsEsc('Sınav: ' + x.name)}`, x.topics.length ? `DESCRIPTION:${icsEsc('Konular:\n' + x.topics.join('\n'))}` : '',
      'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc('Yarın sınav: ' + x.name)}`, 'END:VALARM', 'END:VEVENT'].filter(Boolean).join('\r\n');
  });
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ege Kavlak//Sinav Plani//TR', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n');
  downloadBlob(new Blob([ics], { type: 'text/calendar;charset=utf-8' }), 'sinavlar.ics');
});
$('ex-print').addEventListener('click', () => { document.body.classList.add('print-plan'); print(); setTimeout(() => document.body.classList.remove('print-plan'), 500); });
exRender();
window.addEventListener('toolopen', e => {
  clearInterval(exTick);
  if (e.detail === 'sinav') exTick = setInterval(exDrawCards, 30000);
});

/* ══════════════ 24. REGEX ══════════════ */
const RX_PRESETS = [
  ['E-posta', '(?<kullanici>[\\w.+-]+)@(?<alan>[\\w-]+\\.[\\w.]+)', 'g'],
  ['TR cep telefonu', '0?5\\d{2}[\\s-]?\\d{3}[\\s-]?\\d{2}[\\s-]?\\d{2}', 'g'],
  ['Tarih (GG.AA.YYYY)', '(\\d{2})\\.(\\d{2})\\.(\\d{4})', 'g'],
  ['URL', 'https?:\\/\\/[^\\s/$.?#].[^\\s]*', 'gi'],
  ['Sadece rakam', '^\\d+$', 'gm'],
  ['Hex renk', '#(?:[0-9a-fA-F]{3}){1,2}\\b', 'g'],
  ['Güçlü şifre', '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$', 'gm'],
];
$('rx-presets').innerHTML = RX_PRESETS.map(([n], i) => `<button type="button" data-i="${i}">${n}</button>`).join('');
$('rx-presets').addEventListener('click', e => {
  const b = e.target.closest('[data-i]'); if (!b) return;
  const [, p, f] = RX_PRESETS[b.dataset.i];
  $('rx-pattern').value = p;
  document.querySelectorAll('#rx-flags input').forEach(c => { c.checked = f.includes(c.value); });
  rxRun();
});
const rxFlags = () => [...document.querySelectorAll('#rx-flags input:checked')].map(c => c.value).join('');

/** İfadeyi parçalara ayırıp Türkçe açıklar (yaygın yapılar; tam bir ayrıştırıcı değildir). */
function rxExplain(src) {
  const out = [];
  const ESC = { d: 'bir rakam (0-9)', D: 'rakam olmayan bir karakter', w: 'bir harf, rakam ya da _', W: 'harf/rakam olmayan bir karakter', s: 'bir boşluk karakteri', S: 'boşluk olmayan bir karakter',
    b: 'kelime sınırı', B: 'kelime sınırı olmayan yer', n: 'yeni satır', t: 'sekme', r: 'satır başı (\\r)' };
  const quant = q => {
    if (!q) return '';
    const lazy = q.endsWith('?') && q.length > 1 ? ' (olabildiğince az)' : '';
    const b = lazy ? q.slice(0, -1) : q;
    if (b === '*') return ' — 0 ya da daha fazla kez' + lazy;
    if (b === '+') return ' — 1 ya da daha fazla kez' + lazy;
    if (b === '?') return ' — isteğe bağlı (0 ya da 1 kez)';
    const m = b.match(/^\{(\d+)(,?)(\d*)\}$/);
    if (m) return m[2] ? (m[3] ? ` — ${m[1]} ile ${m[3]} kez arası` : ` — en az ${m[1]} kez`) + lazy : ` — tam ${m[1]} kez`;
    return '';
  };
  let i = 0, depth = 0;
  const readQuant = () => { const m = src.slice(i).match(/^(\*\??|\+\??|\?|\{\d+,?\d*\}\??)/); if (m) { i += m[0].length; return m[0]; } return ''; };
  while (i < src.length) {
    const c = src[i], ind = depth;
    let tok = c, text = '';
    if (c === '\\') {
      const n = src[i + 1] || '';
      tok = '\\' + n; i += 2;
      if (/\d/.test(n)) text = `${n}. grubun yakaladığı metnin aynısı`;
      else text = ESC[n] || `"${n}" karakterinin kendisi`;
    } else if (c === '[') {
      const end = (() => { let j = i + 1; if (src[j] === '^') j++; if (src[j] === ']') j++; while (j < src.length && src[j] !== ']') { if (src[j] === '\\') j++; j++; } return j; })();
      tok = src.slice(i, end + 1); i = end + 1;
      const inner = tok.slice(1, -1), neg = inner.startsWith('^');
      const body = (neg ? inner.slice(1) : inner).replace(/\\d/g, 'rakam').replace(/\\w/g, 'harf/rakam/_').replace(/\\s/g, 'boşluk');
      text = `${neg ? 'şunlar DIŞINDA' : 'şunlardan'} bir karakter: ${body}`;
    } else if (c === '(') {
      const look = src.slice(i).match(/^\((\?:|\?=|\?!|\?<=|\?<!|\?<([A-Za-z_]\w*)>)?/);
      tok = look[0]; i += tok.length;
      text = { '?:': 'grup başlangıcı (yakalamaz)', '?=': 'ileriye bakış: ardından şu gelmeli', '?!': 'ileriye bakış: ardından şu gelmemeli', '?<=': 'geriye bakış: öncesinde şu olmalı', '?<!': 'geriye bakış: öncesinde şu olmamalı' }[look[1]]
        || (look[2] ? `"${look[2]}" adlı yakalama grubu başlangıcı` : 'yakalama grubu başlangıcı');
      out.push({ tok, text, ind }); depth++; continue;
    } else if (c === ')') {
      i++; depth = Math.max(0, depth - 1);
      const q = readQuant();
      out.push({ tok: ')' + q, text: 'grup sonu' + quant(q), ind: depth }); continue;
    } else if (c === '|') { i++; text = 'VEYA (soldaki ya da sağdaki)'; }
    else if (c === '^') { i++; text = 'satırın / metnin başı'; }
    else if (c === '$') { i++; text = 'satırın / metnin sonu'; }
    else if (c === '.') { i++; text = 'herhangi bir karakter'; }
    else {
      // ardışık düz karakterleri birleştir
      let j = i;
      while (j < src.length && !/[\\[\]().|^$*+?{]/.test(src[j])) j++;
      if (j > i + 1 && /[*+?{]/.test(src[j] || '')) j--;      // niceleyici yalnızca son karaktere uygulanır
      tok = src.slice(i, Math.max(j, i + 1)); i = Math.max(j, i + 1);
      text = tok.length > 1 ? `"${tok}" metninin kendisi` : `"${tok}" karakteri`;
    }
    const q = readQuant();
    out.push({ tok: tok + q, text: text + quant(q), ind });
  }
  return out;
}
function rxRun() {
  const src = $('rx-pattern').value, text = $('rx-text').value;
  let re;
  $('rx-err').textContent = '';
  try { re = new RegExp(src, rxFlags()); }
  catch (err) {
    $('rx-err').textContent = 'Geçersiz ifade: ' + err.message.replace(/^Invalid regular expression: /, '');
    $('rx-hl').innerHTML = escHtml(text) + '\n'; $('rx-matches').innerHTML = ''; $('rx-count').textContent = ''; $('rx-explain').innerHTML = '';
    return;
  }
  const matches = [];
  if (src) {
    if (re.global) { for (const m of text.matchAll(re)) { matches.push(m); if (matches.length > 1000) break; } }
    else { const m = re.exec(text); if (m) matches.push(m); }
  }
  let html = '', last = 0;
  matches.forEach((m, i) => {
    if (!m[0].length) return;
    html += escHtml(text.slice(last, m.index)) + `<mark class="${i % 2 ? 'alt' : ''}">${escHtml(m[0])}</mark>`;
    last = m.index + m[0].length;
  });
  $('rx-hl').innerHTML = html + escHtml(text.slice(last)) + '\n';
  $('rx-count').textContent = src ? `— ${matches.length} eşleşme` : '';
  $('rx-matches').innerHTML = matches.slice(0, 100).map((m, i) => {
    const groups = m.slice(1).map((g, gi) => [gi + 1, g]);
    const named = m.groups ? Object.entries(m.groups) : [];
    return `<div class="rx-m"><b>${i + 1}</b><code>${escHtml(m[0]) || '<em>boş</em>'}</code><small>konum ${m.index}</small>
      ${groups.length ? `<div class="rx-g">${(named.length ? named : groups).map(([k, v]) => `<span><i>${escHtml(k)}</i>${v == null ? '<em>—</em>' : escHtml(v)}</span>`).join('')}</div>` : ''}</div>`;
  }).join('') || `<p class="result-sub">${src ? 'Eşleşme yok.' : 'Bir ifade yaz.'}</p>`;
  $('rx-explain').innerHTML = rxExplain(src).map(p => `<li style="--ind:${p.ind}"><code>${escHtml(p.tok)}</code><span>${escHtml(p.text)}</span></li>`).join('');
  try { $('rx-replaced').textContent = src ? text.replace(re, $('rx-repl').value) : text; } catch { $('rx-replaced').textContent = ''; }
}
['rx-pattern', 'rx-text', 'rx-repl'].forEach(id => $(id).addEventListener('input', rxRun));
$('rx-flags').addEventListener('change', rxRun);
$('rx-text').addEventListener('scroll', e => { $('rx-hl').scrollTop = e.target.scrollTop; });
rxRun();

/* ══════════════ 25. RENK KONTRASTI ══════════════ */
const hexToRgb = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgbToHex = rgb => '#' + rgb.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('').toUpperCase();
const lum = rgb => { const [r, g, b] = rgb.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
const ratio = (a, b) => { const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x); return (l1 + .05) / (l2 + .05); };
function rgbListToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min, s = l > .5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}
function hslToRgb([h, s, l]) {
  if (!s) return [l * 255, l * 255, l * 255];
  const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
}
/** Tonu koruyup yalnızca açıklığı değiştirerek hedef orana ulaşan en yakın rengi bulur. */
function nearestPassing(fg, bg, target) {
  const [h, s, l0] = rgbListToHsl(fg);
  let best = null;
  for (let step = 0; step <= 100; step++) {
    for (const dir of [-1, 1]) {
      const l = l0 + dir * step / 100;
      if (l < 0 || l > 1) continue;
      const c = hslToRgb([h, s, l]);
      if (ratio(c, bg) >= target) { best = c; break; }
    }
    if (best) break;
  }
  return best && rgbToHex(best);
}
function ctRun() {
  const fg = hexToRgb($('ct-fg').value), bg = hexToRgb($('ct-bg').value);
  const r = ratio(fg, bg);
  $('ct-ratio').textContent = r.toFixed(2).replace('.', ',') + ' : 1';
  const pv = $('ct-preview');
  pv.style.color = $('ct-fg').value; pv.style.background = $('ct-bg').value;
  const checks = [['AA · normal metin', 4.5], ['AA · büyük metin (24px+ ya da 19px+ kalın)', 3], ['AAA · normal metin', 7], ['AAA · büyük metin', 4.5], ['Arayüz öğeleri, ikonlar', 3]];
  $('ct-checks').innerHTML = checks.map(([n, min]) => `<div class="ct-check ${r >= min ? 'pass' : 'fail'}"><i class="fa-solid ${r >= min ? 'fa-circle-check' : 'fa-circle-xmark'}"></i><span>${n}</span><b>${r >= min ? 'Geçti' : 'Kaldı'}</b><small>en az ${String(min).replace('.', ',')}</small></div>`).join('');
  const fixes = [];
  if (r < 4.5) { const c = nearestPassing(fg, bg, 4.5); if (c) fixes.push(['AA için metin rengi', c]); }
  if (r < 7) { const c = nearestPassing(fg, bg, 7); if (c) fixes.push(['AAA için metin rengi', c]); }
  $('ct-fix').innerHTML = fixes.length ? `<h3 class="table-title">Önerilen renkler <small>— aynı ton, farklı açıklık</small></h3>` + fixes.map(([n, c]) => `<button type="button" class="ct-sug" data-c="${c}"><span style="background:${c}"></span>${n}<b>${c}</b><small>uygula</small></button>`).join('') : '';
}
function ctSet(which, hex) {
  if (!/^#?[0-9a-f]{3}([0-9a-f]{3})?$/i.test(hex)) return;
  hex = rgbToHex(hexToRgb(hex));
  $(`ct-${which}`).value = hex.toLowerCase(); $(`ct-${which}-hex`).value = hex; ctRun();
}
['fg', 'bg'].forEach(w => {
  $(`ct-${w}`).addEventListener('input', e => { $(`ct-${w}-hex`).value = e.target.value.toUpperCase(); ctRun(); });
  $(`ct-${w}-hex`).addEventListener('input', e => { const v = e.target.value.trim(); if (/^#?([0-9a-f]{3}){1,2}$/i.test(v)) { $(`ct-${w}`).value = rgbToHex(hexToRgb(v)).toLowerCase(); ctRun(); } });
});
$('ct-swap').addEventListener('click', () => { const f = $('ct-fg').value, b = $('ct-bg').value; ctSet('fg', b); ctSet('bg', f); });
$('ct-fix').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) ctSet('fg', b.dataset.c); });
ctRun();

/* ══════════════ 26. KOD GÖRSELİ ══════════════ */
const CS_KW = {
  js: 'const let var function return if else for while do switch case break continue new class extends import from export default async await try catch finally throw typeof instanceof in of this null undefined true false yield static get set super delete void',
  php: 'function return if else elseif for foreach while do switch case break continue new class extends implements public private protected static echo print require require_once include use namespace try catch finally throw null true false array fn match as self parent const interface abstract',
  py: 'def return if elif else for while in not and or is import from as class try except finally raise with lambda None True False pass break continue yield global nonlocal async await print self',
  java: 'public private protected static final void int long double float boolean char byte short class interface extends implements new return if else for while do switch case break continue try catch finally throw throws import package this super null true false String var record enum abstract',
  sql: 'select from where and or not insert into values update set delete create table drop alter add primary key foreign references join left right inner outer on group by order having limit offset as distinct count sum avg min max null is in like between union all index unique default auto_increment varchar int text',
  css: 'important media root hover focus before after keyframes from to',
  html: '', plain: '',
};
const CS_THEMES = {
  gece:    { bg: '#16161e', fg: '#c0caf5', kw: '#bb9af7', str: '#9ece6a', num: '#ff9e64', com: '#565f89', fn: '#7aa2f7', tag: '#f7768e', ln: '#3b3f5c', bar: '#1f2030' },
  okyanus: { bg: '#0f1c2e', fg: '#d6e4f0', kw: '#5ccfe6', str: '#bae67e', num: '#ffae57', com: '#4f6b88', fn: '#ffd580', tag: '#f28779', ln: '#2b4561', bar: '#13243a' },
  gunduz:  { bg: '#ffffff', fg: '#24292f', kw: '#cf222e', str: '#0a3069', num: '#0550ae', com: '#8c959f', fn: '#8250df', tag: '#116329', ln: '#c9d1d9', bar: '#f3f4f6' },
  lime:    { bg: '#0e0e10', fg: '#f2f2f3', kw: '#d7f75b', str: '#a7f3d0', num: '#fdba74', com: '#6b6b73', fn: '#93c5fd', tag: '#f9a8d4', ln: '#34343a', bar: '#18181b' },
};
const CS_BGS = {
  mavi: ['#3b5bff', '#a98bff'], gunbatimi: ['#ff7a59', '#ffcc70'], nane: ['#34d399', '#0ea5e9'], gri: ['#d4d4d8', '#a1a1aa'], yok: null,
};
/** Basit sözdizimi renklendirici: satır satır [ [metin, tür], … ] döndürür. */
function csTokenize(code, lang) {
  const kw = new Set(CS_KW[lang].split(' ').filter(Boolean));
  const lineCom = { js: '//', php: '//', java: '//', css: null, sql: '--', py: '#', html: null, plain: null }[lang];
  const blockCom = ['js', 'php', 'java', 'css'].includes(lang) ? ['/*', '*/'] : lang === 'html' ? ['<!--', '-->'] : null;
  const lines = code.replace(/\t/g, '  ').split('\n');
  let inBlock = false;
  return lines.map(line => {
    const toks = [];
    let i = 0;
    const push = (t, k) => { if (t) toks.push([t, k]); };
    while (i < line.length) {
      if (lang === 'plain') { push(line.slice(i), 'fg'); break; }
      if (inBlock) {
        const e = line.indexOf(blockCom[1], i);
        if (e < 0) { push(line.slice(i), 'com'); i = line.length; } else { push(line.slice(i, e + blockCom[1].length), 'com'); i = e + blockCom[1].length; inBlock = false; }
        continue;
      }
      const rest = line.slice(i);
      if (blockCom && rest.startsWith(blockCom[0])) { inBlock = true; continue; }
      if (lineCom && rest.startsWith(lineCom)) { push(rest, 'com'); break; }
      if (lang === 'php' && rest.startsWith('#')) { push(rest, 'com'); break; }
      let m;
      if (lang === 'html' && (m = rest.match(/^<\/?[\w-]+/))) { push(m[0], 'tag'); i += m[0].length; continue; }
      if (lang === 'html' && (m = rest.match(/^[\w-]+(?==)/))) { push(m[0], 'fn'); i += m[0].length; continue; }
      if ((m = rest.match(/^(["'`])(?:\\.|(?!\1).)*\1?/))) { push(m[0], 'str'); i += m[0].length; continue; }
      if (lang === 'css' && (m = rest.match(/^[.#]?[\w-]+(?=\s*[{,])/))) { push(m[0], 'tag'); i += m[0].length; continue; }
      if (lang === 'css' && (m = rest.match(/^[\w-]+(?=\s*:)/))) { push(m[0], 'fn'); i += m[0].length; continue; }
      if ((m = rest.match(/^\$?[A-Za-z_][\w]*/))) {
        const w = m[0], low = lang === 'sql' ? w.toLowerCase() : w;
        const next = line.slice(i + w.length).trimStart()[0];
        push(w, kw.has(low) ? 'kw' : w.startsWith('$') ? 'tag' : next === '(' ? 'fn' : /^[A-Z]/.test(w) && lang !== 'sql' ? 'fn' : 'fg');
        i += w.length; continue;
      }
      if ((m = rest.match(/^\d[\d_.]*(?:e[+-]?\d+)?[a-z%]*/i))) { push(m[0], 'num'); i += m[0].length; continue; }
      if ((m = rest.match(/^\s+/))) { push(m[0], 'fg'); i += m[0].length; continue; }
      push(line[i], 'fg'); i++;
    }
    return toks;
  });
}
const CS_FONT = '"Geist Mono", "SF Mono", ui-monospace, Menlo, Consolas, monospace';
function csDraw() {
  const cv = $('cs-canvas'), ctx = cv.getContext('2d');
  const theme = CS_THEMES[$('cs-theme').value], bgKey = $('cs-bg').value, padO = +$('cs-pad').value;
  const lang = $('cs-lang').value, showLn = $('cs-lines').checked, title = $('cs-title').value.trim();
  const lines = csTokenize($('cs-code').value.replace(/\s+$/, ''), lang);
  const scale = 2, fs = 15, lh = 24, padI = 26, bar = 40;
  ctx.font = `${fs}px ${CS_FONT}`;
  const cw = ctx.measureText('M').width;
  const gutter = showLn ? (String(lines.length).length + 2) * cw : 0;
  const maxLen = Math.max(24, ...lines.map(l => l.reduce((a, [t]) => a + t.length, 0)));
  const winW = Math.ceil(padI * 2 + gutter + maxLen * cw), winH = bar + padI + lines.length * lh + padI - 8;
  const pad = CS_BGS[bgKey] ? padO : 0;
  const W = winW + pad * 2, H = winH + pad * 2;
  cv.width = W * scale; cv.height = H * scale;
  cv.style.aspectRatio = `${W} / ${H}`;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (CS_BGS[bgKey]) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, CS_BGS[bgKey][0]); g.addColorStop(1, CS_BGS[bgKey][1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  // pencere + gölge
  ctx.save();
  if (pad) { ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18; }
  ctx.fillStyle = theme.bg;
  ctx.beginPath(); ctx.roundRect(pad, pad, winW, winH, 14); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.roundRect(pad, pad, winW, winH, 14); ctx.clip();
  ctx.fillStyle = theme.bar; ctx.fillRect(pad, pad, winW, bar);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(pad + 22 + i * 20, pad + bar / 2, 6, 0, Math.PI * 2); ctx.fill(); });
  if (title) { ctx.font = `13px ${CS_FONT}`; ctx.fillStyle = theme.com; ctx.textAlign = 'center'; ctx.fillText(title, pad + winW / 2, pad + bar / 2 + 4.5); ctx.textAlign = 'left'; }
  ctx.font = `${fs}px ${CS_FONT}`; ctx.textBaseline = 'alphabetic';
  lines.forEach((toks, li) => {
    const y = pad + bar + padI + li * lh + fs - 2;
    let x = pad + padI;
    if (showLn) { ctx.fillStyle = theme.ln; ctx.textAlign = 'right'; ctx.fillText(String(li + 1), x + gutter - cw * 1.5, y); ctx.textAlign = 'left'; x += gutter; }
    toks.forEach(([t, k]) => { ctx.fillStyle = theme[k] || theme.fg; ctx.fillText(t, x, y); x += t.length * cw; });
  });
  ctx.restore();
}
const csInputs = ['cs-code', 'cs-lang', 'cs-theme', 'cs-bg', 'cs-title', 'cs-lines', 'cs-pad'];
csInputs.forEach(id => $(id).addEventListener('input', () => { $('cs-pad-v').textContent = $('cs-pad').value; csDraw(); }));
const csBlob = () => new Promise(res => $('cs-canvas').toBlob(res, 'image/png'));
$('cs-dl').addEventListener('click', async () => downloadBlob(await csBlob(), `${($('cs-title').value || 'kod').replace(/[^\w.-]+/g, '-').replace(/\.\w+$/, '')}.png`));
$('cs-copy').addEventListener('click', async () => {
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': csBlob() })]); toast('Görsel kopyalandı'); }
  catch { toast('Bu tarayıcı görsel kopyalamayı desteklemiyor, PNG indir'); }
});
// Yazı tipi yüklenince yeniden çiz (ölçüler değişir)
(document.fonts?.load(`15px "Geist Mono"`) || Promise.resolve()).finally(csDraw);
window.addEventListener('toolopen', e => { if (e.detail === 'kodgorsel') csDraw(); });

/* ══════════════ 27. ZAMAN DAMGASI + CRON ══════════════ */
const relTime = ms => {
  const rtf = new Intl.RelativeTimeFormat('tr', { numeric: 'auto' });
  const s = Math.round((ms - Date.now()) / 1000), a = Math.abs(s);
  const [v, u] = a < 60 ? [s, 'second'] : a < 3600 ? [Math.round(s / 60), 'minute'] : a < 86400 ? [Math.round(s / 3600), 'hour'] : a < 2592000 ? [Math.round(s / 86400), 'day'] : a < 31536000 ? [Math.round(s / 2592000), 'month'] : [Math.round(s / 31536000), 'year'];
  return rtf.format(v, u);
};
const tsRows = (el, rows) => { $(el).innerHTML = rows.map(([k, v]) => `<button type="button" data-copy="${escHtml(v)}"><span class="k">${k}</span><span class="v">${escHtml(v)}</span></button>`).join(''); };
function tsFromNumber() {
  const raw = $('ts-in').value.trim();
  if (!/^-?\d{1,16}$/.test(raw)) { $('ts-out').innerHTML = raw ? '<p class="result-sub">Yalnızca rakam gir.</p>' : ''; return; }
  const n = +raw, ms = Math.abs(n) >= 1e11 ? n : n * 1000;
  const d = new Date(ms);
  if (isNaN(d)) { $('ts-out').innerHTML = '<p class="result-sub">Geçersiz zaman damgası.</p>'; return; }
  tsRows('ts-out', [
    ['Birim', Math.abs(n) >= 1e11 ? 'milisaniye' : 'saniye'],
    ['Yerel saat', d.toLocaleString('tr-TR', { dateStyle: 'full', timeStyle: 'medium' })],
    ['UTC', d.toUTCString()], ['ISO 8601', d.toISOString()], ['Göreli', relTime(ms)],
  ]);
}
function tsFromDate() {
  const v = $('ts-date').value;
  if (!v) { $('ts-out2').innerHTML = ''; return; }
  const d = new Date(v);
  tsRows('ts-out2', [['Saniye', String(Math.floor(d / 1000))], ['Milisaniye', String(+d)], ['ISO 8601 (UTC)', d.toISOString()], ['Göreli', relTime(+d)]]);
}
['ts-out', 'ts-out2', 'cr-next'].forEach(id => $(id).addEventListener('click', e => { const b = e.target.closest('[data-copy]'); if (b) copyText(b.dataset.copy); }));
$('ts-in').addEventListener('input', tsFromNumber);
$('ts-date').addEventListener('input', tsFromDate);
let tsTimer;
function tsNow() { const n = Date.now(); $('ts-now').innerHTML = `<span>Şu an</span><b data-copy="${Math.floor(n / 1000)}" title="Kopyala">${Math.floor(n / 1000)}</b><small>${new Date(n).toLocaleTimeString('tr-TR')}</small>`; }
$('ts-now').addEventListener('click', e => { const b = e.target.closest('[data-copy]'); if (b) copyText(b.dataset.copy); });
$('ts-in').value = Math.floor(Date.now() / 1000);
const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 19);
$('ts-date').value = nowLocal;
tsNow(); tsFromNumber(); tsFromDate();
window.addEventListener('toolopen', e => { clearInterval(tsTimer); if (e.detail === 'zaman') tsTimer = setInterval(tsNow, 1000); });

// ── Cron ──
const CR_PRESETS = [['Her dakika', '* * * * *'], ['Her saat başı', '0 * * * *'], ['Her gün 09:00', '0 9 * * *'], ['Hafta içi 09:30', '30 9 * * 1-5'], ['Her 15 dakikada', '*/15 * * * *'], ['Pazartesi gece yarısı', '0 0 * * 1'], ['Ayın 1\'i 08:00', '0 8 1 * *'], ['Yılbaşı', '0 0 1 1 *']];
const CR_DAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const CR_MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
$('cr-presets').innerHTML = CR_PRESETS.map(([n, v]) => `<button type="button" data-v="${v}">${n}</button>`).join('');
$('cr-presets').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { $('cr-in').value = b.dataset.v; crRun(); } });
const CR_ALIAS = { '@yearly': '0 0 1 1 *', '@annually': '0 0 1 1 *', '@monthly': '0 0 1 * *', '@weekly': '0 0 * * 0', '@daily': '0 0 * * *', '@midnight': '0 0 * * *', '@hourly': '0 * * * *' };
const CR_NAMES = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12, sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
/** Bir cron alanını değer kümesine çevirir. */
function crField(str, min, max, name) {
  const set = new Set();
  for (const part of str.toLowerCase().split(',')) {
    const m = part.match(/^(\*|[\w]+(?:-[\w]+)?)(?:\/(\d+))?$/);
    if (!m) throw new Error(`${name} alanı anlaşılamadı: "${part}"`);
    const num = v => { const n = CR_NAMES[v] ?? +v; if (!Number.isInteger(n)) throw new Error(`${name}: "${v}" geçersiz`); return n; };
    let [a, b] = m[1] === '*' ? [min, max] : m[1].split('-').map(num);
    if (b === undefined) b = m[2] ? max : a;
    const step = m[2] ? +m[2] : 1;
    if (a < min || b > max || a > b || step < 1) throw new Error(`${name}: ${min}–${max} arasında olmalı`);
    for (let v = a; v <= b; v += step) set.add(v);
  }
  return set;
}
function crDescribeField(str, unit, names) {
  if (str === '*') return null;
  const nm = v => names ? names[+v] ?? v : v;
  let m;
  if ((m = str.match(/^\*\/(\d+)$/))) return `her ${m[1]} ${{ gün: 'günde', ay: 'ayda' }[unit] || unit} bir`;
  if ((m = str.match(/^(\d+)-(\d+)$/))) return `${nm(m[1])}–${nm(m[2])} arası`;
  return str.split(',').map(nm).join(', ');
}
function crRun() {
  let src = $('cr-in').value.trim().replace(/\s+/g, ' ');
  src = CR_ALIAS[src.toLowerCase()] || src;
  const f = src.split(' ');
  $('cr-err').textContent = '';
  try {
    if (f.length !== 5) throw new Error('5 alan olmalı: dakika saat gün ay haftanın-günü');
    const [mi, ho, dom, mo, dow] = [crField(f[0], 0, 59, 'Dakika'), crField(f[1], 0, 23, 'Saat'), crField(f[2], 1, 31, 'Gün'), crField(f[3], 1, 12, 'Ay'), crField(f[4].replace(/\b7\b/g, '0'), 0, 6, 'Haftanın günü')];
    // Türkçe açıklama
    const parts = [];
    const fixedTime = /^\d+$/.test(f[0]) && /^\d+$/.test(f[1]);
    if (fixedTime) parts.push(`saat ${pad2(f[1])}:${pad2(f[0])}'da`);
    else {
      const m = f[0] === '*' ? 'her dakika' : /^\*\/\d+$/.test(f[0]) ? `her ${f[0].slice(2)} dakikada bir` : `dakika ${crDescribeField(f[0])}'da`;
      const h = f[1] === '*' ? '' : /^\*\/\d+$/.test(f[1]) ? `, her ${f[1].slice(2)} saatte bir` : `, saat ${crDescribeField(f[1])} içinde`;
      parts.push(m + h);
    }
    const day = f[2] === '*' ? '' : `ayın ${crDescribeField(f[2], 'gün')}. günü`;
    const month = f[3] === '*' ? '' : `${crDescribeField(f[3], 'ay', [null, ...CR_MONTHS])} ayında`;
    const wd = f[4] === '*' ? '' : crDescribeField(f[4].replace(/\b7\b/g, '0'), 'gün', CR_DAYS).replace(/^Pazartesi–Cuma arası$/, 'hafta içi her gün') + (/(^|,)\w+$/.test(f[4]) && !f[4].includes('-') ? ' günleri' : '');
    const when = [month, day, wd].filter(Boolean).join(', ') || 'her gün';
    $('cr-text').textContent = `${when[0].toLocaleUpperCase('tr-TR') + when.slice(1)}, ${parts[0]}.`;
    // Sonraki çalışmalar (gün ve haftanın günü ikisi de kısıtlıysa: biri tutması yeter — cron kuralı)
    const domR = f[2] !== '*', dowR = f[4] !== '*';
    const runs = [];
    const d = new Date(); d.setSeconds(0, 0); d.setMinutes(d.getMinutes() + 1);
    for (let n = 0; n < 527040 && runs.length < 5; n++) {     // en fazla 1 yıl ileri
      const dayOk = domR && dowR ? (dom.has(d.getDate()) || dow.has(d.getDay())) : (dom.has(d.getDate()) && dow.has(d.getDay()));
      if (mo.has(d.getMonth() + 1) && dayOk && ho.has(d.getHours()) && mi.has(d.getMinutes())) runs.push(new Date(d));
      if (!mo.has(d.getMonth() + 1) || !dayOk) { d.setDate(d.getDate() + 1); d.setHours(0, 0, 0, 0); }
      else if (!ho.has(d.getHours())) { d.setHours(d.getHours() + 1, 0, 0, 0); }
      else d.setMinutes(d.getMinutes() + 1);
    }
    tsRows('cr-next', runs.map((r, i) => [`${i + 1}.`, r.toLocaleString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })]));
    if (!runs.length) $('cr-next').innerHTML = '<p class="result-sub">Önümüzdeki bir yıl içinde hiç çalışmıyor (ör. 30 Şubat).</p>';
  } catch (err) {
    $('cr-text').textContent = ''; $('cr-next').innerHTML = ''; $('cr-err').textContent = err.message;
  }
}
$('cr-in').addEventListener('input', crRun);
crRun();

/* ══════════════ 28. BANA PROJE ÖNER ══════════════ */
// [başlık, alan, seviye(1-3), süre(1-3), özet, teknolojiler, özellikler, ekstra, adımlar, öğrenecekler]
const IDEAS = [
  ['Kişisel harcama takipçisi', 'web', 1, 1, 'Harcamalarını kategoriye göre kaydedip ay sonunda nereye gittiğini gösteren tek sayfalık uygulama.', 'HTML, CSS, JavaScript, localStorage',
    ['Harcama ekle / sil (tutar, kategori, tarih)', 'Aylık toplam ve kategori dağılımı', 'Veriler tarayıcıda kalıcı (localStorage)'],
    ['Pasta grafiği (Canvas ya da Chart.js)', 'CSV dışa aktarma', 'Bütçe sınırı aşılınca uyarı'],
    ['Formu ve listeyi HTML/CSS ile çiz', 'Ekleme/silme mantığını JS dizisiyle yaz', 'localStorage ile kaydet ve yükle', 'Toplamları ve filtreyi ekle'],
    'DOM işlemleri, olay dinleyiciler, veri kalıcılığı'],
  ['Pomodoro + görev listesi', 'web', 1, 1, 'Görev seçip 25 dakikalık odak oturumları başlatan, günün sonunda kaç pomodoro yaptığını gösteren araç.', 'HTML, CSS, JavaScript',
    ['Görev ekle, tamamla', 'Odak / mola zamanlayıcısı ve sesli uyarı', 'Görev başına pomodoro sayacı'],
    ['Bildirim API ile masaüstü bildirimi', 'Haftalık istatistik', 'Karanlık tema'],
    ['Zamanlayıcıyı setInterval ile yap', 'Görev listesini ekle', 'Zamanlayıcıyı seçili göreve bağla', 'İstatistikleri localStorage\'a yaz'],
    'Zamanlayıcılar, durum yönetimi, Notification API'],
  ['Hava durumu panosu', 'web', 1, 1, 'Şehir aratıp anlık hava ve 5 günlük tahmini gösteren arayüz. Ücretsiz Open-Meteo API ile anahtar gerekmez.', 'JavaScript, Fetch API, Open-Meteo',
    ['Şehir arama (geocoding)', 'Anlık sıcaklık, rüzgâr, nem', '5 günlük tahmin kartları'],
    ['Konuma göre otomatik şehir', 'Son aranan şehirler', 'Hava durumuna göre değişen arka plan'],
    ['API yanıtını konsolda incele', 'Arama kutusu + fetch', 'Kartları çiz', 'Yükleniyor ve hata durumlarını ekle'],
    'Asenkron JavaScript, API kullanımı, hata yönetimi'],
  ['Quiz oyunu', 'web', 1, 1, 'Süreli çoktan seçmeli sorularla puan toplanan, sonunda doğru/yanlış özetini gösteren oyun.', 'HTML, CSS, JavaScript',
    ['Soru bankası (JSON)', 'Her soru için geri sayım', 'Skor ve sonuç ekranı'],
    ['Kategori seçimi', 'Yüksek skor tablosu (localStorage)', 'Open Trivia DB API\'den soru çekme'],
    ['Soruları JSON dizisi olarak yaz', 'Tek soru gösteren ekranı yap', 'Puan ve zamanlayıcı ekle', 'Sonuç ekranını tasarla'],
    'Oyun döngüsü, durum makinesi düşüncesi'],
  ['Markdown not defteri', 'web', 2, 2, 'Solda Markdown yazıp sağda canlı önizleme gören, notları etiketleyip arayabildiğin not uygulaması.', 'JavaScript, marked.js, IndexedDB',
    ['Canlı Markdown önizleme', 'Not listesi, arama, etiket', 'Otomatik kaydetme'],
    ['Kod bloklarında renklendirme', 'Notu .md olarak indir', 'PWA: çevrimdışı çalışma'],
    ['Editör + önizleme düzenini kur', 'Notları IndexedDB\'de sakla', 'Arama ve etiket filtresini ekle', 'Klavye kısayolları (Ctrl+S, Ctrl+K)'],
    'IndexedDB, üçüncü taraf kütüphane, kullanılabilirlik'],
  ['Film keşif sitesi', 'web', 2, 2, 'TMDB API ile film arayan, tür ve yıla göre filtreleyen, izleme listesi tutan site.', 'React ya da Vanilla JS, TMDB API',
    ['Arama + sonsuz kaydırma', 'Film detay sayfası (oyuncular, fragman)', 'İzleme listesi'],
    ['URL ile paylaşılabilir filtreler', 'Benzer filmler önerisi', 'Mobil uyumlu kaydırmalı kartlar'],
    ['API anahtarı al, istekleri dene', 'Liste ve detay sayfalarını kur', 'Filtreleri ve sayfalamayı ekle', 'İzleme listesini kalıcı yap'],
    'Yönlendirme (routing), sayfalama, API anahtarı güvenliği'],
  ['Erişilebilir tasarım sistemi', 'web', 3, 2, 'Buton, form, modal, sekme gibi bileşenlerden oluşan, klavye ve ekran okuyucuyla tam uyumlu küçük bir bileşen kütüphanesi.', 'HTML, CSS, JavaScript (Web Components)',
    ['Tema değişkenleri (açık/koyu)', 'Klavyeyle gezilebilir modal ve sekmeler', 'Her bileşen için dokümantasyon sayfası'],
    ['npm paketi olarak yayınlama', 'Görsel regresyon testi', 'WCAG kontrol listesi'],
    ['Renk ve boşluk değişkenlerini belirle', 'Buton ve form bileşenleri', 'Modal ve sekmelerde odak yönetimi', 'Dokümantasyon sitesi'],
    'Erişilebilirlik (ARIA), Web Components, API tasarımı'],

  ['Kütüphane ödünç sistemi', 'php', 1, 2, 'Kitapları ve üyeleri kaydedip ödünç verme / iade işlemlerini takip eden küçük bir yönetim paneli.', 'PHP, MySQL, PDO',
    ['Kitap ve üye ekleme (CRUD)', 'Ödünç ver / iade al', 'Geciken kitaplar listesi'],
    ['Giriş sistemi (password_hash)', 'Kitap kapağı yükleme', 'Arama ve sayfalama'],
    ['Tabloları tasarla: books, members, loans', 'PDO bağlantısı ve kitap CRUD', 'Ödünç/iade işlemleri', 'Gecikme sorgusu ve rapor ekranı'],
    'İlişkisel veritabanı, JOIN, prepared statements'],
  ['Kısa link servisi', 'php', 1, 1, 'Uzun bağlantıyı kısa koda çeviren ve kaç kez tıklandığını sayan servis.', 'PHP, SQLite ya da MySQL',
    ['Kısa kod üretme', 'Yönlendirme (header Location)', 'Tıklanma sayacı'],
    ['Özel kısa kod', 'QR kod çıktısı', 'Son kullanma tarihi'],
    ['links tablosunu oluştur', 'Form + kısa kod üret', 'Yönlendirme ve sayaç', 'İstatistik sayfası'],
    'URL yönlendirme, benzersiz kimlik üretimi'],
  ['Randevu sistemi', 'php', 2, 2, 'Kuaför, diyetisyen gibi işletmeler için müşterilerin boş saat seçip randevu aldığı sistem.', 'PHP, MySQL, JavaScript',
    ['Çalışma saatlerinden boş slot hesaplama', 'Randevu formu ve çakışma kontrolü', 'Yönetici paneli: onay / iptal'],
    ['E-posta ile onay', 'Takvim (.ics) dosyası', 'Birden fazla çalışan'],
    ['Veri modelini çiz (services, slots, bookings)', 'Boş saatleri hesaplayan fonksiyon', 'Ziyaretçi randevu ekranı', 'Yönetici paneli'],
    'Tarih/saat hesapları, işlem (transaction), yarış durumu'],
  ['Blog + yönetim paneli', 'php', 2, 2, 'Yazı ekleyip düzenlediğin, Markdown destekli, etiketli ve yorumlu bir blog sistemi.', 'PHP, MySQL, Markdown',
    ['Yazı CRUD + taslak/yayın', 'Etiketler ve etikete göre listeleme', 'Onaylı yorumlar'],
    ['RSS beslemesi', 'Okunma sayısı', 'Görsel yükleme ve küçültme'],
    ['posts, tags, comments tabloları', 'Admin girişi ve yazı editörü', 'Ön yüz listeleme + detay sayfası', 'Yorum ve moderasyon'],
    'Oturum yönetimi, XSS koruması, slug üretimi'],
  ['REST API + belgeler', 'php', 3, 2, 'Bir yapılacaklar uygulaması için kimlik doğrulamalı, sürümlü ve belgelenmiş bir REST API.', 'PHP (Slim ya da Laravel), MySQL, OpenAPI',
    ['Token tabanlı kimlik doğrulama', 'CRUD uç noktaları, doğru HTTP kodları', 'OpenAPI (Swagger) belgesi'],
    ['Hız sınırı (rate limit)', 'PHPUnit testleri', 'Docker ile tek komutla kurulum'],
    ['Uç noktaları ve veri modelini tasarla', 'Kimlik doğrulama katmanı', 'CRUD + doğrulama + hata biçimi', 'Belgeleri ve testleri yaz'],
    'API tasarımı, güvenlik, otomatik test'],
  ['Mini e-ticaret', 'php', 3, 3, 'Ürün listeleme, sepet, sipariş ve stok takibi olan küçük bir mağaza.', 'PHP, MySQL, JavaScript',
    ['Ürün kataloğu, kategori, arama', 'Oturuma bağlı sepet', 'Sipariş oluşturma ve stok düşme'],
    ['Kupon kodu', 'Sipariş durumu e-postası', 'Ödeme sağlayıcısının test (sandbox) modu'],
    ['Veri modeli: products, orders, order_items', 'Katalog ve ürün sayfası', 'Sepet ve sipariş akışı', 'Yönetici paneli ve raporlar'],
    'Veri bütünlüğü, işlemler, gerçekçi iş akışı'],

  ['Banka hesabı simülasyonu', 'java', 1, 1, 'Hesap açma, para yatırma/çekme ve havale yapılan konsol uygulaması.', 'Java (OOP)',
    ['Account sınıfı ve alt sınıflar (vadesiz, birikim)', 'Yetersiz bakiye için özel exception', 'İşlem geçmişi'],
    ['Dosyaya kaydetme', 'Faiz hesaplama', 'JUnit testleri'],
    ['Sınıfları tasarla (UML çiz)', 'Temel işlemleri yaz', 'Hata yönetimi ekle', 'Menü ile konsol arayüzü'],
    'Kapsülleme, kalıtım, istisnalar'],
  ['Öğrenci not sistemi (JavaFX)', 'java', 2, 2, 'Öğrenci ve ders ekleyip not giren, ortalama ve harf notu hesaplayan masaüstü uygulaması.', 'Java, JavaFX, SQLite',
    ['TableView ile öğrenci listesi', 'Not girişi ve ortalama', 'Arama ve sıralama'],
    ['Excel/CSV dışa aktarma', 'Grafikle not dağılımı', 'Scene Builder ile tasarım'],
    ['Model sınıfları', 'SQLite bağlantısı (JDBC)', 'Ekranları FXML ile kur', 'Hesaplamalar ve raporlar'],
    'MVC, JDBC, masaüstü arayüz'],
  ['Satranç motoru', 'java', 3, 3, 'Kurallara uygun hamle üreten ve basit bir yapay zekâyla oynayan satranç.', 'Java',
    ['Tahta gösterimi ve FEN okuma', 'Geçerli hamle üretimi (rok, geçerken alma dahil)', 'Minimax + alfa-beta budama'],
    ['JavaFX arayüzü', 'UCI protokolü desteği', 'Açılış kitabı'],
    ['Veri yapısını seç (8x8 dizi ya da bitboard)', 'Taş hamleleri ve şah kontrolü', 'Değerlendirme fonksiyonu', 'Arama algoritması'],
    'Algoritmalar, özyineleme, performans'],

  ['Dosya düzenleyici betik', 'py', 1, 1, 'İndirilenler klasörünü uzantıya göre alt klasörlere ayıran küçük bir otomasyon.', 'Python, pathlib',
    ['Uzantıya göre klasörleme', 'Aynı ad varsa yeniden adlandırma', '"Önce göster" (dry-run) modu'],
    ['Zamanlanmış çalışma', 'Tarihe göre klasörleme', 'Komut satırı argümanları (argparse)'],
    ['Dosyaları listele', 'Taşıma kurallarını yaz', 'Dry-run ve günlük ekle', 'argparse ile seçenekler'],
    'Dosya sistemi, otomasyon, CLI'],
  ['Telegram hatırlatıcı botu', 'py', 2, 1, '"/hatirlat 18:00 ilaç" yazınca zamanı gelince mesaj atan bot.', 'Python, python-telegram-bot, SQLite',
    ['Komutlarla hatırlatma ekleme / listeleme / silme', 'Zamanı gelince mesaj', 'Kullanıcı başına kayıt'],
    ['Tekrarlayan hatırlatmalar', 'Doğal dil ("yarın akşam")', 'Sunucuya kurulum'],
    ['BotFather ile bot oluştur', 'Komut işleyicileri yaz', 'Zamanlayıcı (job queue)', 'SQLite ile kalıcılık'],
    'Bot API, zamanlanmış görevler'],
  ['Veri analizi: ilan piyasası', 'py', 2, 2, 'Açık bir veri setiyle (ör. iş ilanları, kira fiyatları) analiz yapıp bulguları grafiklerle anlatan defter.', 'Python, pandas, matplotlib, Jupyter',
    ['Veri temizleme', 'En az 5 anlamlı soru ve cevabı', 'Grafiklerle hikâye anlatımı'],
    ['Streamlit ile etkileşimli pano', 'Basit regresyon modeli', 'Blog yazısı olarak yayınlama'],
    ['Veri setini seç ve tanı', 'Eksik/aykırı değerleri temizle', 'Sorular → analizler → grafikler', 'Sonuçları özetle'],
    'Veri temizleme, görselleştirme, analitik düşünme'],
  ['Görsel sınıflandırma uygulaması', 'py', 3, 3, 'Kendi topladığın küçük bir veri setiyle model eğitip web arayüzünden fotoğraf tahmin eden uygulama.', 'Python, PyTorch ya da TensorFlow, FastAPI',
    ['Veri toplama ve etiketleme', 'Hazır modelle transfer öğrenme', 'Fotoğraf yükleyip tahmin alan arayüz'],
    ['Karışıklık matrisi ve hata analizi', 'Modeli ONNX ile tarayıcıda çalıştırma', 'Docker ile dağıtım'],
    ['Problemi ve sınıfları belirle', 'Veri setini hazırla', 'Modeli eğit ve değerlendir', 'API + arayüz'],
    'Makine öğrenmesi iş akışı, model dağıtımı'],

  ['Alışveriş listesi uygulaması', 'mobil', 1, 1, 'Ev halkıyla paylaşılabilen, kategori bazlı alışveriş listesi.', 'Flutter ya da React Native',
    ['Ürün ekle, işaretle, sil', 'Kategoriye göre gruplama', 'Yerel kayıt'],
    ['Firebase ile paylaşım', 'Sık alınanlardan öneri', 'Ana ekran widget\'ı'],
    ['Ekranları tasarla', 'Liste durumunu yönet', 'Yerel veritabanı', 'Paylaşım özelliği'],
    'Mobil arayüz, durum yönetimi'],
  ['Alışkanlık takipçisi', 'mobil', 2, 2, 'Günlük alışkanlıklarını işaretleyip seri (streak) ve takvim ısı haritası gösteren uygulama.', 'Flutter, SQLite',
    ['Alışkanlık ekle (günlük / haftalık)', 'Seri sayacı ve ısı haritası', 'Günlük bildirim'],
    ['Karanlık tema', 'Yedekle / geri yükle', 'İstatistik ekranı'],
    ['Veri modeli ve SQLite', 'Ana liste + işaretleme', 'Isı haritası bileşeni', 'Bildirimler'],
    'Yerel bildirimler, özel bileşen çizimi'],
  ['Kampüs etkinlik uygulaması', 'mobil', 3, 3, 'Kulüplerin etkinlik yayınladığı, öğrencilerin katılım bildirip hatırlatma aldığı uygulama.', 'React Native ya da Flutter, Firebase',
    ['Rollere göre giriş (öğrenci / kulüp)', 'Etkinlik akışı ve filtre', 'Katılım + push bildirim'],
    ['QR ile yoklama', 'Harita entegrasyonu', 'Yönetici web paneli'],
    ['Kullanıcı hikâyelerini yaz', 'Firebase Auth + Firestore şeması', 'Akış ve detay ekranları', 'Bildirimler ve yayın'],
    'Kimlik doğrulama, gerçek zamanlı veri, ürün düşüncesi'],
];
const poState = { level: '1', area: 'all', time: 'all', idx: 0, list: [] };
function poFilter() {
  poState.list = IDEAS.filter(x => (poState.area === 'all' || x[1] === poState.area) && String(x[2]) === poState.level && (poState.time === 'all' || String(x[3]) === poState.time));
  // Tam eşleşme yoksa seviye koşulunu gevşet
  poState.loose = !poState.list.length;
  if (poState.loose) poState.list = IDEAS.filter(x => (poState.area === 'all' || x[1] === poState.area) && (poState.time === 'all' || String(x[3]) === poState.time));
  if (!poState.list.length) poState.list = IDEAS.filter(x => poState.area === 'all' || x[1] === poState.area);
  poState.list = poState.list.sort(() => Math.random() - .5);
  poState.idx = 0;
  poShow();
}
function poShow() {
  const x = poState.list[poState.idx % poState.list.length];
  const [title, , level, time, sum, tech, feats, extra, steps, learn] = x;
  const lv = ['', 'Başlangıç', 'Orta', 'İleri'][level], tm = ['', 'Hafta sonu', '1–2 hafta', '1 ay+'][time];
  const per = time === 1 ? 'Gün' : 'Hafta';
  $('po-card').innerHTML = `
    <div class="po-tags"><span>${lv}</span><span>${tm}</span><span>${escHtml(tech)}</span></div>
    <h2>${escHtml(title)}</h2><p class="po-sum">${escHtml(sum)}</p>
    <div class="po-grid">
      <div><h4><i class="fa-solid fa-list-check"></i> Temel özellikler</h4><ul>${feats.map(f => `<li>${escHtml(f)}</li>`).join('')}</ul>
        <h4><i class="fa-solid fa-rocket"></i> Bitirince ekleyebileceklerin</h4><ul class="po-extra">${extra.map(f => `<li>${escHtml(f)}</li>`).join('')}</ul></div>
      <div><h4><i class="fa-solid fa-route"></i> Yol haritası</h4><ol class="po-steps">${steps.map((s, i) => `<li><b>${per} ${i + 1}</b>${escHtml(s)}</li>`).join('')}</ol>
        <p class="po-learn"><i class="fa-solid fa-graduation-cap"></i> Öğreneceklerin: ${escHtml(learn)}</p></div>
    </div>`;
  $('po-count').textContent = `${poState.idx % poState.list.length + 1} / ${poState.list.length} fikir${poState.loose ? ' · bu seviyede uygun fikir yok, diğer seviyelerden gösteriliyor' : ''}`;
}
['po-level', 'po-area', 'po-time'].forEach(id => $(id).addEventListener('click', e => {
  const b = e.target.closest('[data-v]'); if (!b) return;
  $(id).querySelectorAll('button').forEach(x => x.classList.toggle('active', x === b));
  poState[id.slice(3)] = b.dataset.v;
  poFilter();
}));
$('po-next').addEventListener('click', () => { poState.idx++; poShow(); });
$('po-copy').addEventListener('click', () => {
  const x = poState.list[poState.idx % poState.list.length];
  const per = x[3] === 1 ? 'Gün' : 'Hafta';
  copyText(`${x[0]}\n${x[4]}\nTeknolojiler: ${x[5]}\n\nÖzellikler:\n${x[6].map(f => '- [ ] ' + f).join('\n')}\n\nEkstra:\n${x[7].map(f => '- [ ] ' + f).join('\n')}\n\nYol haritası:\n${x[8].map((s, i) => `${per} ${i + 1}: ${s}`).join('\n')}`);
});
poFilter();
