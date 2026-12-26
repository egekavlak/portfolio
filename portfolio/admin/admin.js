/**
 * admin.js — yönetim paneli
 * Bölümler, listeler ve tüm işlemler (sayfa yenilenmeden).
 */
const $  = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const low = s => String(s ?? '').toLocaleLowerCase('tr-TR');
const num = n => (+n || 0).toLocaleString('tr-TR');

const state = JSON.parse($('#boot').textContent);
state.projects.forEach(p => { p.is_active = +p.is_active; p.sort_order = +p.sort_order; p.images ||= []; });
const CAT = { mobile: 'Mobil', web: 'Web', ai: 'Yapay zekâ ve veri', game: 'Oyun', security: 'Güvenlik', frontend: 'Frontend', fullstack: 'Full-stack', php: 'PHP / MySQL' };

/* ── Yardımcılar ── */
const needLogin = () => { if (!$('#auth-modal').open) $('#auth-modal').showModal(); };   // yazılanlar kaybolmasın diye sayfadan çıkılmaz
$('#au-back').addEventListener('click', () => $('#auth-modal').close());
async function api(endpoint, body) {
  try {
    const res = await fetch(`../php/${endpoint}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (res.status === 401) { needLogin(); return { success: false, message: 'Oturum kapandı, kaydedilmedi.' }; }
    return await res.json();
  } catch {
    return { success: false, message: 'Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.' };
  }
}
let toastTimer;
function toast(msg, isError = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.toggle('error', isError);
  if (t.matches(':popover-open')) t.hidePopover();
  t.showPopover();                                  // açık çekmecenin de üstünde kalır
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.hidePopover(), isError ? 5000 : 2800);
}
function confirmBox(text, yesLabel = 'Sil', title = 'Emin misin?') {
  const d = $('#confirm-modal');
  $('#cf-title').textContent = title;
  $('#cf-text').textContent = text;
  $('#cf-yes').textContent = yesLabel;
  d.showModal();
  $('#cf-no').focus();
  return new Promise(resolve => {
    const done = v => { resolve(v); d.close(); };
    $('#cf-yes').onclick = () => done(true);
    $('#cf-no').onclick = () => done(false);
    d.onclose = () => resolve(false);
  });
}
const toDate = s => new Date(String(s).replace(' ', 'T'));
const fmtDate = (s, withTime = true) => {
  const d = toDate(s);
  if (isNaN(d)) return '';
  const today = new Date();
  if (withTime && d.toDateString() === today.toDateString()) return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', ...(d.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {}) });
};

/* ── Oturumu canlı tut: son 5 dakikada bir şey yazıldıysa ── */
let lastInput = 0;
addEventListener('input', () => { lastInput = Date.now(); });
setInterval(() => { if (Date.now() - lastInput < 3e5) fetch('../php/ping.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).catch(() => {}); }, 24e4);

/* ── Kaydedilmemiş değişiklik takibi ── */
const dirty = new Set();
function setDirty(form, on) {
  on ? dirty.add(form) : dirty.delete(form);
  $$('.dirty-note', form).forEach(n => { n.hidden = !on; });
  $$('[data-clean]', form).forEach(n => { n.hidden = on; });
}
['#project-form', '#entity-form', '#cv-form'].forEach(id => $(id).addEventListener('input', e => { if (e.target.type !== 'file') setDirty($(id), true); }));
addEventListener('beforeunload', e => { if (dirty.size) e.preventDefault(); });
function wireSheet(modal, form) {
  const tryClose = async () => {
    if (dirty.has(form) && !(await confirmBox('Yazdığın değişiklikler kaydedilmedi. Şimdi kapatırsan kaybolur.', 'Kaydetmeden kapat', 'Kapatılsın mı?'))) return;
    setDirty(form, false);
    modal.close();
  };
  modal.addEventListener('cancel', e => { if (e.target === modal) { e.preventDefault(); tryClose(); } });
  modal.addEventListener('click', e => { if (e.target === modal) tryClose(); });
  $$('[data-close]', modal).forEach(b => b.addEventListener('click', tryClose));
}

/* ── Markdown önizleme (sitedeki çeviriciyle) ── */
document.addEventListener('click', async e => {
  const btn = e.target.closest('[data-md-toggle]');
  if (!btn) return;
  const box = btn.closest('[data-md]'), area = $('textarea', box), view = $('.md-view', box);
  if (!view.hidden) { view.hidden = true; area.hidden = false; btn.textContent = 'Önizle'; area.focus(); return; }
  const r = await api('preview_md.php', { text: area.value });
  if (!r.success) return toast(r.message || 'Önizleme açılamadı.', true);
  view.innerHTML = r.html || '<p class="mu">Henüz bir şey yazmadın.</p>';   // sunucuda kaçışlanmış HTML
  view.hidden = false; area.hidden = true; btn.textContent = 'Yazmaya dön';
});

/* ══════════ Bölümler (#hash) ══════════ */
const live = (n, on) => (state.content[n] || []).filter(x => !!+x[on]).length;
const plural = (n, on, a, b) => { const t = (state.content[n] || []).length, l = live(n, on); return t ? `${l} ${a}${t - l ? `, ${t - l} ${b}` : ''}` : 'Henüz kayıt yok'; };
const TABS = {
  overview:     { t: 'Genel bakış', tone: 'hot', icon: 'house', sub: () => new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }), acts: '<a class="btn" href="../index.php" target="_blank" rel="noopener">Siteyi aç</a>' },
  messages:     { t: 'Mesajlar', tone: 'cobalt', icon: 'inbox', sub: () => { const u = unread(); return state.messages.length ? `${u ? `${u} okunmamış, ` : 'Hepsi okundu, '}toplam ${state.messages.length}` : 'Henüz mesaj gelmedi'; } },
  bookings:     { t: 'Görüşmeler', tone: 'cobalt', icon: 'calendar-check', sub: () => { const w = waiting.bookings().length; return w ? `${w} talep yanıtını bekliyor` : 'Yanıt bekleyen talep yok'; }, add: 'Görüşme ekle' },
  guestbook:    { t: 'Defter notları', tone: 'cobalt', icon: 'book-open', sub: () => { const w = waiting.guestbook().length; return w ? `${w} not onayını bekliyor` : 'Onay bekleyen not yok'; }, alt: '<a class="btn alt" href="../defter.php" target="_blank" rel="noopener">Defteri aç</a>' },
  projects:     { t: 'Projeler', tone: 'sun', icon: 'layer-group', sub: () => { const a = state.projects.filter(p => p.is_active).length; return `${a} yayında, ${state.projects.length - a} gizli`; }, acts: '<button class="btn" type="button" data-new-project>Yeni proje</button>' },
  posts:        { t: 'Blog', tone: 'sun', icon: 'pen-nib', sub: () => plural('posts', 'is_published', 'yayında', 'taslak'), add: 'Yeni yazı', alt: '<a class="btn alt" href="../blog.php" target="_blank" rel="noopener">Blogu aç</a>' },
  trips:        { t: 'Geziler', tone: 'sun', icon: 'plane', sub: () => plural('trips', 'is_active', 'yer sitede', 'gizli'), add: 'Gezi ekle' },
  gigs:         { t: 'Etkinlikler', tone: 'sun', icon: 'ticket', sub: () => plural('gigs', 'is_active', 'etkinlik sitede', 'gizli'), add: 'Etkinlik ekle' },
  certificates: { t: 'Sertifikalar', tone: 'sun', icon: 'award', sub: () => (state.content.certificates || []).length ? `${state.content.certificates.length} kayıt sitede` : 'Henüz kayıt yok', add: 'Sertifika ekle' },
  testimonials: { t: 'Referanslar', tone: 'sun', icon: 'quote-left', sub: () => plural('testimonials', 'is_active', 'referans sitede', 'gizli'), add: 'Referans ekle' },
  cv:           { t: 'CV', tone: 'sun', icon: 'file-lines', sub: () => 'Kaydettiğinde online CV ve PDF birlikte güncellenir', acts: '<a class="btn" href="../cv.php" target="_blank" rel="noopener">Online CV</a><a class="btn alt" href="../cv.php?download=1" target="_blank" rel="noopener">PDF</a>' },
  stats:        { t: 'İstatistikler', tone: 'plum', icon: 'chart-simple', sub: () => { const d = state.stats.days || []; return d.length ? `${fmtDate(d[0].d + ' 12:00', false)} – bugün, son 30 gün` : 'Son 30 gün'; } },
  settings:     { t: 'Ayarlar', tone: 'plum', icon: 'gear', sub: () => 'Her bölüm kendi düğmesiyle kaydedilir' },
};
const TONE = { hot: '#ff4a00', cobalt: '#1532ee', sun: '#ffbe00', plum: '#2a1758' };
const unread = () => state.messages.filter(m => m.status === 'new').length;
const waiting = {
  bookings: () => (state.content.bookings || []).filter(b => b.status === 'new' && toDate(b.slot) >= new Date()),
  guestbook: () => (state.content.guestbook || []).filter(g => !+g.is_approved),
};
let tabNow = '';
function drawBand() {
  const T = TABS[tabNow];
  $('#page-title').textContent = T.t;
  $('#page-sub').textContent = T.sub();
}
function showTab(tab, anchor) {
  if (!TABS[tab]) tab = 'overview';
  const T = TABS[tab], changed = tab !== tabNow;
  tabNow = tab;
  $$('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== tab; });
  $$('button[data-tab]').forEach(b => { b.classList.toggle('active', b.dataset.tab === tab); b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  document.body.dataset.tone = T.tone;
  $('meta[name="theme-color"]').content = TONE[T.tone];
  document.title = `${T.t} · Panel`;
  drawBand();
  $('#page-acts').innerHTML = (T.alt || '') + (T.acts || (T.add ? `<button class="btn" type="button" data-entity-new="${tab}">${T.add}</button>` : ''));
  menu(false);
  if (location.hash.slice(1) !== tab) history.replaceState(null, '', '#' + tab);
  if (changed) scrollTo(0, 0);
  if (tab === 'cv' && !$('#cv-preview').src) $('#cv-preview').src = $('#cv-preview').dataset.src;
  if (anchor) $(`[data-anchor="${anchor}"]`)?.scrollIntoView();
}
function menu(open) {
  $('#side').classList.toggle('open', open);
  $('#menu-btn').classList.toggle('active', open);
  $('#menu-btn').setAttribute('aria-expanded', open);
}
$('#menu-btn').addEventListener('click', () => menu(!$('#side').classList.contains('open')));
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS[h]) showTab(h); });
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab],[data-goto],[data-new-project],[data-entity-new],[data-cmdk]');
  if (!t) return;
  if (t.dataset.tab) showTab(t.dataset.tab);
  else if (t.dataset.goto) showTab(t.dataset.goto, t.dataset.anchorTo);
  else if ('newProject' in t.dataset) openProject();
  else if (t.dataset.entityNew) openEntity(t.dataset.entityNew);
  else openCmdk();
});

/* Tema (sitedeki çerezle ortak) */
const themeBtn = $('#theme-toggle');
function syncTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  themeBtn.innerHTML = dark ? '<i class="fa-solid fa-sun"></i><span>Açık tema</span>' : '<i class="fa-solid fa-moon"></i><span>Koyu tema</span>';
}
function flipTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  document.cookie = `theme=${next}; expires=${new Date(Date.now() + 365 * 864e5).toUTCString()}; path=/; SameSite=Lax`;
  syncTheme();
}
themeBtn.addEventListener('click', flipTheme);
syncTheme();

/* ══════════ Grafik: günlük ziyaretçi sütunları ══════════ */
function niceMax(m) { const p = 10 ** Math.floor(Math.log10(Math.max(1, m))); return Math.max(4, [1, 2, 4, 5, 10].map(k => k * p).find(v => v >= m)); }
function drawBars(el, days, tall = false) {
  if (!days.length) { el.innerHTML = '<p class="empty">Henüz veri yok.</p>'; return; }
  const top = niceMax(Math.max(...days.map(d => d.v))), peak = Math.max(...days.map(d => d.v));
  const long = d => new Date(d + 'T12:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
  const peakAt = days.findLastIndex(d => d.v === peak);
  el.innerHTML = `<div class="plot ${tall ? 'tall' : ''}"><div class="plot-in">
      ${[1, .5].map(k => `<div class="gl" style="bottom:${k * 100}%"><span>${num(top * k)}</span></div>`).join('')}
      ${days.map((d, i) => `<button type="button" class="bar ${d.v ? '' : 'zero'}" data-i="${i}" aria-label="${long(d.d)}: ${d.v} ziyaretçi, ${d.c} görüntüleme"><i style="height:${d.v / top * 100}%"></i>${peak && i === peakAt ? `<b style="bottom:calc(${d.v / top * 100}% + 2px)">${num(d.v)}</b>` : ''}</button>`).join('')}
    </div><div class="xax" aria-hidden="true">${days.map((d, i) => `<span>${i === days.length - 1 ? 'Bugün' : (days.length - 1 - i) % 7 === 0 ? fmtDate(d.d + ' 12:00', false) : ''}</span>`).join('')}</div>
    <div class="tip" hidden><b></b><span></span></div></div>
    <details class="asdata"><summary>Tablo olarak göster</summary><div><table><thead><tr><th>Gün</th><th>Ziyaretçi</th><th>Görüntüleme</th></tr></thead><tbody>${[...days].reverse().map(d => `<tr><td>${long(d.d)}</td><td>${num(d.v)}</td><td>${num(d.c)}</td></tr>`).join('')}</tbody></table></div></details>`;
  const plot = $('.plot', el), tip = $('.tip', el);
  const show = e => {
    const b = e.target.closest('.bar');
    if (!b) { tip.hidden = true; return; }
    const d = days[+b.dataset.i];
    $('b', tip).textContent = `${num(d.v)} ziyaretçi`;
    $('span', tip).textContent = `${long(d.d)}, ${num(d.c)} görüntüleme`;
    tip.hidden = false;
    const p = plot.getBoundingClientRect(), r = b.getBoundingClientRect(), half = tip.offsetWidth / 2;
    tip.style.left = Math.max(half, Math.min(p.width - half, r.left - p.left + r.width / 2)) + 'px';
  };
  plot.addEventListener('pointermove', show);
  plot.addEventListener('focusin', show);
  plot.addEventListener('pointerleave', () => { tip.hidden = true; });
  plot.addEventListener('focusout', () => { tip.hidden = true; });
}

/* ══════════ Genel bakış ══════════ */
function renderOverview() {
  /* Bekleyenler: mesaj, görüşme, defter notu, taslak yazı */
  const row = (icon, title, text, acts) => `<li><i class="k fa-solid fa-${icon}"></i><div><b>${title}</b><p>${text}</p></div><div class="acts">${acts}</div></li>`;
  const items = [
    ...state.messages.filter(m => m.status === 'new').map(m => row('inbox', esc(m.name), `${esc(m.subject)} · ${fmtDate(m.created_at)}`, `<button class="btn sm" data-open-msg="${m.id}">Oku</button>`)),
    ...waiting.bookings().map(b => row('calendar-check', `${esc(b.name)}, ${esc(fmtSlot(b.slot))}`, esc(b.topic || 'Konu yazılmamış'), `<button class="btn sm" data-q="bookings:${b.id}:status:approved">Onayla</button><button class="btn soft sm" data-q="bookings:${b.id}:status:declined">Reddet</button>`)),
    ...waiting.guestbook().map(g => row('book-open', `${esc(g.name)} deftere yazdı`, `“${esc(g.message)}”`, `<button class="btn sm" data-q="guestbook:${g.id}:is_approved:1">Yayınla</button><button class="btn soft sm" data-edit-e="guestbook:${g.id}">Aç</button>`)),
    ...(state.content.posts || []).filter(p => !+p.is_published).map(p => row('pen-nib', esc(p.title), 'Taslak yazı', `<button class="btn soft sm" data-edit-e="posts:${p.id}">Devam et</button>`)),
  ];
  const cap = 8;
  $('#todo').innerHTML = items.length ? `<ul class="todo">${items.slice(0, cap).join('')}</ul>${items.length > cap ? `<p class="help" style="margin-top:12px">${items.length - cap} kayıt daha var.</p>` : ''}` : '<p class="clear">Bekleyen iş yok.</p>';

  /* Öneriler: siteyi iyileştirecek eksikler, en fazla 3 */
  const noImg = state.projects.filter(p => p.is_active && !p.images.length).length;
  const n = k => (state.content[k] || []).length;
  const tips = [
    !state.notify && ['Bildirimler kapalı. Biri sana yazınca haberin olmuyor.', 'Bildirimleri aç', 'data-goto="settings" data-anchor-to="set-bildirim"'],
    noImg && [`Yayındaki ${noImg} projenin ekran görüntüsü yok.`, 'Göster', 'data-noimg'],
    n('gigs') < 4 && [`Etkinlik listende ${n('gigs') || 'henüz kayıt yok'}${n('gigs') ? ' kayıt var' : ''}. Yer aldığın diğerlerini de ekle.`, 'Etkinlik ekle', 'data-entity-new="gigs"'],
    n('trips') < 4 && [`Gezi listende ${n('trips') || 'henüz kayıt yok'}${n('trips') ? ' yer var' : ''}. Gördüğün diğer yerleri de ekle.`, 'Gezi ekle', 'data-entity-new="trips"'],
    !n('posts') && ['Blogda henüz yazı yok.', 'İlk yazını yaz', 'data-entity-new="posts"'],
  ].filter(Boolean).slice(0, 3);
  $('#tips').innerHTML = tips.length ? `<h2 class="sec-h">Siteyi güçlendir</h2><ul>${tips.map(([a, b, c]) => `<li><p>${a}</p><button class="link" type="button" ${c}>${b}</button></li>`).join('')}</ul>` : '';

  const days = state.stats.days || [];
  $('#o-visitors').textContent = num(state.stats.totals?.visitors);
  $('#o-today').textContent = days.length ? `bugün ${num(days.at(-1).v)}` : 'bugün 0';
  updateCounts();
}
$('[data-panel="overview"]').addEventListener('click', async e => {
  const m = e.target.closest('[data-open-msg]'), q = e.target.closest('[data-q]'), ed = e.target.closest('[data-edit-e]');
  if (m) { showTab('messages'); openMessage(+m.dataset.openMsg); }
  if (ed) { const [name, id] = ed.dataset.editE.split(':'); openEntity(name, state.content[name].find(x => +x.id === +id)); }
  if (q) { const [name, id, field, value] = q.dataset.q.split(':'); q.disabled = true; await quickSave(name, state.content[name].find(x => +x.id === +id), field, value); }
  if (e.target.closest('[data-noimg]')) { showTab('projects'); $('#p-filter [data-f="noimg"]').click(); }
});
$('#o-designs').addEventListener('change', async e => {
  const r = await api('save_settings.php', { group: 'design', home_design: e.target.value, design_switch: $('#design-form').elements.design_switch.checked });
  if (r.success) { $('#design-form').elements.home_design.value = e.target.value; toast(`Siteyi artık ${e.target.value === 'cesur' ? 'Cesur' : 'Gezegen'} açıyor.`); }
  else { $(`#o-designs input[value="${$('#design-form').elements.home_design.value}"]`).checked = true; toast(r.message || 'Kaydedilemedi.', true); }
});

/* ══════════ Projeler ══════════ */
let pFilter = 'all';
const byOrder = (a, b) => a.sort_order - b.sort_order || String(b.created_at).localeCompare(a.created_at);
function renderProjects() {
  const q = low($('#p-search').value.trim());
  const all = [...state.projects].sort(byOrder);
  const seen = new Set();                              // ana sayfadaki büyük tanıtımlar: her kategorinin ilki, en fazla 5 (js/main.js)
  const vitrin = new Set(all.filter(p => p.is_active && !seen.has(p.category) && seen.add(p.category)).slice(0, 5).map(p => p.id));
  const list = all
    .filter(p => ({ all: true, on: p.is_active, off: !p.is_active, noimg: p.is_active && !p.images.length })[pFilter])
    .filter(p => !q || low(`${p.title} ${p.tags} ${p.description}`).includes(q));
  $('#plist').classList.toggle('fixed', pFilter !== 'all' || !!q);
  $('#plist').innerHTML = list.length ? list.map(p => `
    <article class="prow ${p.is_active ? '' : 'off'}" data-id="${p.id}">
      <button class="grip" type="button" aria-label="${esc(p.title)}: sırasını değiştir, yukarı ve aşağı ok tuşlarıyla" title="Sürükle"><i class="fa-solid fa-grip-vertical"></i></button>
      <span class="thumb">${p.images[0] ? `<img src="../${esc(p.images[0].path)}" alt="" loading="lazy">` : esc(p.emoji || '🖥️')}</span>
      <div style="min-width:0"><h3><button type="button" data-edit>${esc(p.title)}</button></h3><p>${esc(p.description)}</p></div>
      <span class="cat">${vitrin.has(p.id) ? '<span class="badge ok">Vitrin</span> ' : ''}<span class="mu">${esc(CAT[p.category] || p.category)}</span></span>
      <label class="vis"><span class="switch"><input type="checkbox" data-toggle ${p.is_active ? 'checked' : ''} aria-label="${esc(p.title)} sitede görünsün"><span></span></span>${p.is_active ? 'Yayında' : 'Gizli'}</label>
      <div class="acts">
        ${p.is_active ? `<a class="icon-btn" href="../proje.php?slug=${encodeURIComponent(p.slug || '')}" target="_blank" rel="noopener" title="Sayfayı aç" aria-label="Sayfayı aç"><i class="fa-solid fa-arrow-up-right-from-square"></i></a>` : ''}
        <button class="icon-btn" type="button" data-edit title="Düzenle" aria-label="Düzenle"><i class="fa-solid fa-pen"></i></button>
        <button class="icon-btn danger" type="button" data-del title="Sil" aria-label="Sil"><i class="fa-solid fa-trash"></i></button>
      </div>
    </article>`).join('')
    : `<p class="empty">${state.projects.length ? 'Uyan proje yok.' : 'Henüz proje yok. “Yeni proje” ile ilkini ekle.'}</p>`;
  if (tabNow === 'projects') drawBand();
}
$('#p-search').addEventListener('input', renderProjects);
$('#p-filter').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  pFilter = b.dataset.f;
  $$('#p-filter button').forEach(o => o.classList.toggle('on', o === b));
  renderProjects();
});
const projectOf = el => state.projects.find(x => +x.id === +el.closest('.prow').dataset.id);
$('#plist').addEventListener('click', e => {
  if (e.target.closest('[data-edit]')) openProject(projectOf(e.target));
  if (e.target.closest('[data-del]')) deleteProject(projectOf(e.target));
});
$('#plist').addEventListener('change', async e => {
  if (!e.target.matches('[data-toggle]')) return;
  const p = projectOf(e.target), on = e.target.checked;
  const r = await api('toggle_project.php', { id: p.id, is_active: on });
  if (r.success) p.is_active = on ? 1 : 0;
  toast(r.message || 'Güncellenemedi.', !r.success);
  renderProjects(); renderOverview();
});

/* Sürükleyerek sıralama (fare, dokunma ve ok tuşları) */
async function saveOrder() {
  const ids = $$('#plist .prow').map(r => +r.dataset.id);
  const before = new Map(state.projects.map(p => [p.id, p.sort_order]));
  ids.forEach((id, i) => { state.projects.find(p => +p.id === id).sort_order = i + 1; });
  const r = await api('reorder_projects.php', { ids });
  if (!r.success) state.projects.forEach(p => { p.sort_order = before.get(p.id); });
  toast(r.message || 'Sıra kaydedilemedi.', !r.success);
  renderProjects();
}
$('#plist').addEventListener('pointerdown', e => {
  const grip = e.target.closest('.grip');
  if (!grip || e.button) return;
  e.preventDefault();
  const list = $('#plist'), row = grip.closest('.prow'), start = $$('.prow', list).indexOf(row);
  let y = e.clientY, raf = 0;
  row.classList.add('drag'); document.body.classList.add('sorting');
  const step = () => {
    const edge = y < 90 ? -12 : y > innerHeight - 90 ? 12 : 0;
    if (edge) scrollBy(0, edge);
    const over = $$('.prow', list).filter(r => r !== row).find(r => { const b = r.getBoundingClientRect(); return y < b.top + b.height / 2; });
    if ((over || null) !== row.nextElementSibling) list.insertBefore(row, over || null);
    raf = requestAnimationFrame(step);
  };
  const move = ev => { y = ev.clientY; };
  const end = ev => {
    cancelAnimationFrame(raf);
    removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
    row.classList.remove('drag'); document.body.classList.remove('sorting');
    if (ev.type === 'pointercancel') return renderProjects();
    if ($$('.prow', list).indexOf(row) !== start) saveOrder();
  };
  addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
  raf = requestAnimationFrame(step);
});
$('#plist').addEventListener('keydown', async e => {
  if (!e.target.matches('.grip') || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
  e.preventDefault();
  const row = e.target.closest('.prow'), up = e.key === 'ArrowUp', sib = up ? row.previousElementSibling : row.nextElementSibling;
  if (!sib) return;
  up ? sib.before(row) : sib.after(row);
  const id = row.dataset.id;
  await saveOrder();
  $(`.prow[data-id="${id}"] .grip`)?.focus();
});

async function deleteProject(p) {
  if (!(await confirmBox(`“${p.title}” kalıcı olarak silinecek. Yalnızca gizlemek istersen “Yayında” anahtarını kapat.`))) return false;
  const r = await api('delete_project.php', { id: p.id });
  if (!r.success) { toast(r.message || 'Silinemedi.', true); return false; }
  state.projects = state.projects.filter(x => x.id !== p.id);
  toast('Proje silindi.');
  renderProjects(); renderOverview();
  return true;
}

/* Proje çekmecesi */
const pModal = $('#project-modal');
const pForm  = $('#project-form');
let editing = null;
wireSheet(pModal, pForm);
function resetMd(form) { $$('[data-md]', form).forEach(b => { $('.md-view', b).hidden = true; $('textarea', b).hidden = false; $('[data-md-toggle]', b).textContent = 'Önizle'; }); }
function openProject(p = null) {
  editing = p;
  pForm.reset(); resetMd(pForm); setDirty(pForm, false);
  $('#pm-title').textContent = p ? p.title : 'Yeni proje';
  $('#pm-delete').hidden = !p;
  const f = pForm.elements;
  f.id.value = p?.id || '';
  f.sort_order.value = p ? p.sort_order : Math.max(0, ...state.projects.map(x => x.sort_order)) + 1;
  for (const k of ['emoji', 'title', 'description', 'bullets', 'tags', 'demo_url', 'github_url', 'content', 'slug']) f[k].value = p?.[k] || '';
  f.category.value = p?.category || 'web';
  f.is_active.checked = p ? !!p.is_active : true;
  $('#pf-slug-hint').textContent = p?.slug ? `proje.php?slug=${p.slug}` : 'Boş bırakırsan başlıktan üretilir.';
  renderImages();
  pModal.showModal();
  $('.modal-body', pModal).scrollTop = 0;
  (p ? $('.modal-body', pModal) : f.title).focus();
}
$('#pm-delete').addEventListener('click', async () => { if (editing && await deleteProject(editing)) { setDirty(pForm, false); pModal.close(); } });

pForm.addEventListener('submit', async e => {
  e.preventDefault();
  const f = pForm.elements;
  const body = {
    id: +f.id.value || 0, emoji: f.emoji.value, title: f.title.value.trim(), sort_order: +f.sort_order.value || 0,
    description: f.description.value, bullets: f.bullets.value, category: f.category.value, tags: f.tags.value,
    demo_url: f.demo_url.value, github_url: f.github_url.value, is_active: f.is_active.checked,
    content: f.content.value, slug: f.slug.value,
  };
  const btn = $('#pm-save');
  btn.disabled = true;
  const r = await api('save_project.php', body);
  btn.disabled = false;
  if (!r.success) { toast(r.message || 'Kaydedilemedi.', true); return; }

  const saved = { ...body, id: r.id, slug: r.slug, images: editing?.images || [], is_active: body.is_active ? 1 : 0, emoji: body.emoji || '🖥️',
    bullets: body.bullets.split('\n').map(s => s.trim()).filter(Boolean).join('\n'),
    created_at: editing?.created_at || new Date().toISOString().slice(0, 19).replace('T', ' ') };
  const isNew = !editing;
  if (editing) Object.assign(editing, saved); else { state.projects.push(saved); editing = saved; }
  setDirty(pForm, false);
  toast(isNew ? 'Proje eklendi. Şimdi ekran görüntüsü ekleyebilirsin.' : r.message);
  if (isNew) { f.id.value = saved.id; $('#pm-title').textContent = saved.title; $('#pm-delete').hidden = false; f.slug.value = saved.slug; renderImages(); }
  else pModal.close();
  renderProjects(); renderOverview();
});

/* ══════════ Mesajlar ══════════ */
let mFilter = 'all';
let currentMsg = null;
const EMPTY_READER = '<p class="reader-empty">Okumak için listeden bir mesaj seç.</p>';
function renderMessages() {
  const q = low($('#m-search').value.trim());
  const list = state.messages
    .filter(m => mFilter === 'all' || m.status === mFilter)
    .filter(m => !q || low(`${m.name} ${m.email} ${m.subject} ${m.message}`).includes(q));
  $('#mlist').innerHTML = list.length ? list.map(m => `
    <button type="button" class="mitem ${m.status === 'new' ? 'unread' : ''} ${currentMsg === m.id ? 'sel' : ''}" data-id="${m.id}">
      <span class="dot"></span>
      <span style="min-width:0"><b>${esc(m.name)}${m.status === 'new' ? '<span class="vh"> (okunmadı)</span>' : ''}</b><span class="s">${esc(m.subject)}</span><small>${esc(m.message)}</small></span>
      <time>${fmtDate(m.created_at)}</time>
    </button>`).join('') : `<p class="empty">${state.messages.length ? 'Uyan mesaj yok.' : 'Henüz mesaj gelmedi. İletişim formundan gelenler burada görünür.'}</p>`;
  if (tabNow === 'messages') drawBand();
}
$('#m-search').addEventListener('input', renderMessages);
$('#m-filter').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  mFilter = b.dataset.f;
  $$('#m-filter button').forEach(o => o.classList.toggle('on', o === b));
  renderMessages();
});
$('#mlist').addEventListener('click', e => {
  const item = e.target.closest('.mitem');
  if (item) openMessage(+item.dataset.id);
});
async function setStatus(m, status) {
  const r = await api('mark_read.php', { id: m.id, status });
  if (r.success) m.status = status; else toast(r.message || 'Durum güncellenemedi.', true);
  renderMessages(); renderOverview();
  return r.success;
}
function openMessage(id) {
  const m = state.messages.find(x => +x.id === id);
  if (!m) return;
  currentMsg = m.id;
  if (m.status === 'new') setStatus(m, 'read').then(() => { if (currentMsg === m.id) drawReader(m); });
  drawReader(m);
  renderMessages();
  $('#inbox').classList.add('reading');
  if (innerWidth < 900) $('#inbox').scrollIntoView();
}
function drawReader(m) {
  const created = toDate(m.created_at);
  const replyHref = `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent('Re: ' + m.subject)}`;
  $('#reader').innerHTML = `
    <button type="button" class="btn soft sm back" data-back><i class="fa-solid fa-arrow-left"></i>Mesajlar</button>
    <h2>${esc(m.subject)}</h2>
    <div class="from"><b>${esc(m.name)}</b><span class="mu" style="user-select:all">${esc(m.email)}</span><br><span class="mu">${isNaN(created) ? '' : created.toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' })}</span></div>
    <div class="body">${esc(m.message)}</div>
    <div class="r-acts">
      <a class="btn" href="${replyHref}">Yanıtla</a>
      <button type="button" class="btn soft" data-copy>E-postayı kopyala</button>
      <button type="button" class="btn soft" data-unread>${m.status === 'new' ? 'Okundu işaretle' : 'Okunmadı işaretle'}</button>
      <button type="button" class="btn danger" data-delmsg>Sil</button>
    </div>`;
  $('[data-back]').onclick = () => $('#inbox').classList.remove('reading');
  $('[data-copy]').onclick = async () => {
    try { await navigator.clipboard.writeText(m.email); toast('E-posta kopyalandı.'); } catch { toast('Kopyalanamadı.', true); }
  };
  $('[data-unread]').onclick = async () => { if (await setStatus(m, m.status === 'new' ? 'read' : 'new')) drawReader(m); };
  $('[data-delmsg]').onclick = async () => {
    if (!(await confirmBox(`${m.name} adlı kişinin mesajı kalıcı olarak silinecek.`))) return;
    const r = await api('delete_message.php', { id: m.id });
    if (!r.success) { toast(r.message || 'Silinemedi.', true); return; }
    state.messages = state.messages.filter(x => x.id !== m.id);
    currentMsg = null;
    $('#reader').innerHTML = EMPTY_READER;
    $('#inbox').classList.remove('reading');
    toast('Mesaj silindi.');
    renderMessages(); renderOverview();
  };
}

/* ══════════ CV ══════════ */
$('#cv-form').addEventListener('submit', async e => {
  e.preventDefault();
  const body = Object.fromEntries(new FormData(e.target).entries());
  body.include_site_projects = e.target.include_site_projects.checked;
  const btn = $('button[type="submit"]', e.target);
  btn.disabled = true;
  const r = await api('save_cv.php', body);
  btn.disabled = false;
  if (!r.success) { toast(r.message || 'Kaydedilemedi.', true); return; }
  setDirty(e.target, false);
  $('[data-clean]', e.target).textContent = 'Az önce kaydedildi';
  toast('CV güncellendi.');
  $('#cv-preview').src = '../cv.php?embed=1&t=' + Date.now();
});

/* ══════════ Proje görselleri ══════════ */
function renderImages() {
  const box = $('#img-manager');
  const id = +pForm.elements.id.value;
  if (!id) {
    box.innerHTML = '<p class="help">Görsel eklemek için önce projeyi kaydet.</p>';
    return;
  }
  const imgs = editing?.images || [];
  box.innerHTML = imgs.map((img, i) => `
    <div class="img-tile"><img src="../${esc(img.path)}" alt="Ekran görüntüsü ${i + 1}">
      <div class="img-acts">${i ? `<button type="button" class="link" data-cover="${img.id}">Kapak yap</button>` : '<span>Kapak</span>'}
        <button type="button" class="icon-btn danger" data-del-img="${img.id}" aria-label="Görseli sil"><i class="fa-solid fa-trash"></i></button></div>
    </div>`).join('') +
    `<label class="img-add" id="img-add"><input type="file" class="vh" accept="image/jpeg,image/png,image/webp,image/gif" multiple><span>Görsel ekle</span></label>`;

  $('#img-add input').addEventListener('change', async e => {
    const files = [...e.target.files];
    const add = $('#img-add');
    add.classList.add('busy');
    for (const file of files) {
      const fd = new FormData();
      fd.append('project_id', id);
      fd.append('image', file);
      try {
        const res = await fetch('../php/upload_image.php', { method: 'POST', headers: { 'X-Requested-With': 'fetch' }, body: fd });
        if (res.status === 401) { add.classList.remove('busy'); return needLogin(); }
        const r = await res.json();
        if (r.success) editing.images.push(r.image); else toast(`${file.name}: ${r.message}`, true);
      } catch { toast(`${file.name} yüklenemedi.`, true); }
    }
    renderImages(); renderProjects(); renderOverview();
  });
  box.onclick = async e => {
    const cover = e.target.closest('[data-cover]');
    const del = e.target.closest('[data-del-img]');
    if (cover) {
      const imgId = +cover.dataset.cover;
      const r = await api('image_action.php', { id: imgId, action: 'cover' });
      if (!r.success) return toast(r.message || 'Olmadı.', true);
      const img = editing.images.find(x => x.id === imgId);
      editing.images = [img, ...editing.images.filter(x => x.id !== imgId)];
      renderImages(); renderProjects(); toast(r.message);
    }
    if (del) {
      const imgId = +del.dataset.delImg;
      if (!(await confirmBox('Bu ekran görüntüsü kalıcı olarak silinecek.'))) return;
      const r = await api('image_action.php', { id: imgId, action: 'delete' });
      if (!r.success) return toast(r.message || 'Silinemedi.', true);
      editing.images = editing.images.filter(x => x.id !== imgId);
      renderImages(); renderProjects(); toast(r.message);
    }
  };
}

/* ══════════ İstatistikler ══════════ */
const REF_NAMES = { blog: 'Blog sayfası', qr: 'QR kod', doviz: 'Döviz', pomodoro: 'Pomodoro', kronometre: 'Kronometre', pdf: 'PDF birleştir', 'pdf-ayir': 'PDF ayır', donustur: 'Görsel dönüştür', 'gorsel-pdf': 'Görselden PDF', metin: 'Metin dönüştürücü', kodla: 'Base64 / URL', sifre: 'Şifre oluşturucu', slug: 'Slug dönüştürücü', json: 'JSON biçimlendirici', sayac: 'Kelime sayacı', sikistir: 'Görsel sıkıştırma', taban: 'Sayı tabanı', renk: 'Renk kodu', home: 'Ana sayfa (mini)' };
function renderStats() {
  const s = state.stats, t = s.totals || {};
  $('#s-visitors').textContent = num(t.visitors);
  $('#s-views').textContent = num(t.pageview);
  $('#s-cv').textContent = num(t.cv_download);
  $('#s-tools').textContent = num((t.tool_use || 0) + (t.cvmaker_pdf || 0));
  drawBars($('#s-chart'), s.days || [], true);
  drawBars($('#o-chart'), s.days || []);
  const projName = Object.fromEntries(state.projects.map(p => [p.slug, p.title]));
  const postName = Object.fromEntries((state.content.posts || []).map(p => [p.slug, p.title]));
  const rank = (el, rows, names, empty) => {
    const top = Math.max(1, ...rows.map(r => +r.c));
    $(el).innerHTML = rows.length ? rows.map(r => `<div><span>${esc(names[r.ref] || r.ref || '—')}</span><b>${num(r.c)}</b><i style="width:${(r.c / top) * 100}%"></i></div>`).join('') : `<p class="mu">${empty}</p>`;
  };
  rank('#s-top-projects', s.projects || [], projName, 'Henüz proje görüntülenmedi.');
  rank('#s-top-tools', s.tools || [], REF_NAMES, 'Henüz araç kullanılmadı.');
  rank('#s-top-posts', s.posts || [], postName, 'Henüz yazı okunmadı.');
}

/* ══════════ Ortak kayıtlar: yazı, gezi, etkinlik, sertifika, referans, görüşme, defter ══════════ */
const eModal = $('#entity-modal');
const eForm = $('#entity-form');
let eCurrent = null; // { name, item }
wireSheet(eModal, eForm);
const MEET_STATUS = { new: ['Bekliyor', 'new'], approved: ['Onaylandı', 'ok'], declined: ['Reddedildi', 'off'] };
const fmtSlot = s => {
  const d = toDate(s);
  return isNaN(d) ? s : d.toLocaleString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};
const isPast = s => toDate(s) < new Date();
const cutText = (s, n) => String(s ?? '').length > n ? String(s).slice(0, n) + '…' : String(s ?? '');
const joinDot = a => a.filter(Boolean).join(' · ');
const summary = (name, it) => ({
  posts: [it.title, joinDot([fmtDate(it.created_at, false), cutText(it.excerpt, 120)])],
  bookings: [it.name, joinDot([it.email, cutText(it.topic, 200)])],
  guestbook: [it.name, `${it.message}\n${fmtDate(it.created_at)}`],
  certificates: [it.title, joinDot([it.issuer, it.issued_on])],
  trips: [it.place, joinDot([it.country, state.entities.trips.fields.kind.options[it.kind], it.visited_on, it.note])],
  gigs: [it.title, joinDot([state.entities.gigs.fields.role.options[it.role], it.place, it.held_on, it.note])],
  testimonials: [it.name, joinDot([it.role, cutText(it.quote, 160)])],
}[name]);

function renderEntity(name) {
  const list = $(`[data-entity-list="${name}"]`);
  const q = low($(`[data-entity-search="${name}"]`).value.trim());
  const items = (state.content[name] || []).filter(it => !q || low(JSON.stringify(it)).includes(q));
  list.innerHTML = items.length ? items.map(it => {
    const [title, sub] = summary(name, it);
    const flag = { posts: 'is_published', testimonials: 'is_active', trips: 'is_active', gigs: 'is_active' }[name];
    const gone = name === 'bookings' && isPast(it.slot) && it.status !== 'declined';
    const off = (flag && !+it[flag]) || (name === 'bookings' && (it.status === 'declined' || gone));
    let badge = '<span></span>', quick = '', day = '';
    if (flag) badge = `<span class="badge ${+it[flag] ? 'ok' : 'off'}">${+it[flag] ? 'Yayında' : name === 'posts' ? 'Taslak' : 'Gizli'}</span>`;
    if (name === 'guestbook') {
      badge = `<span class="badge ${+it.is_approved ? 'ok' : 'new'}">${+it.is_approved ? 'Yayında' : 'Onay bekliyor'}</span>`;
      quick = `<button type="button" class="btn sm ${+it.is_approved ? 'soft' : ''}" data-e-quick="is_approved:${+it.is_approved ? 0 : 1}">${+it.is_approved ? 'Yayından kaldır' : 'Yayınla'}</button>`;
    }
    if (name === 'bookings') {
      const [lbl, cls] = MEET_STATUS[it.status] || MEET_STATUS.new, d = toDate(it.slot);
      day = `<div class="day"><b>${isNaN(d) ? '' : d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</b><span>${isNaN(d) ? esc(it.slot) : d.toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short' })}</span></div>`;
      badge = `<span class="badge ${gone ? 'off' : cls}">${gone ? 'Geçti' : lbl}</span>`;
      quick = gone ? '' : (it.status !== 'approved' ? '<button type="button" class="btn sm" data-e-quick="status:approved">Onayla</button>' : '')
        + (it.status === 'new' ? '<button type="button" class="btn soft sm" data-e-quick="status:declined">Reddet</button>' : '')
        + (it.status !== 'new' ? `<a class="btn soft sm" href="${esc(meetMail(it))}">E-posta yaz</a>` : '');
    }
    return `<article class="erow ${off ? 'off' : ''} ${day ? 'when' : ''}" data-id="${it.id}">${day}
      <div style="min-width:0"><h3><button type="button" data-e-edit>${esc(title)}</button></h3><p>${esc(sub)}</p></div>
      ${badge}
      <div class="acts">${quick}
        ${name === 'posts' && +it.is_published ? `<a class="icon-btn" href="../yazi.php?slug=${encodeURIComponent(it.slug)}" target="_blank" rel="noopener" title="Yazıyı aç" aria-label="Yazıyı aç"><i class="fa-solid fa-arrow-up-right-from-square"></i></a>` : ''}
        <button type="button" class="icon-btn" data-e-edit title="Düzenle" aria-label="Düzenle"><i class="fa-solid fa-pen"></i></button>
        <button type="button" class="icon-btn danger" data-e-del title="Sil" aria-label="Sil"><i class="fa-solid fa-trash"></i></button>
      </div>
    </article>`;
  }).join('') : `<p class="empty">${(state.content[name] || []).length ? 'Uyan kayıt yok.' : { bookings: 'Henüz görüşme talebi yok.', guestbook: 'Henüz deftere yazan yok.' }[name] || `Henüz kayıt yok. “${TABS[name].add}” ile başla.`}</p>`;
  if (tabNow === name) drawBand();
}

/** Görüşme talebine hazır e-posta taslağı (onay / ret) */
function meetMail(it) {
  const when = fmtSlot(it.slot);
  const body = it.status === 'declined'
    ? `Merhaba ${it.name},\n\n${when} için gönderdiğin görüşme talebini maalesef bu saatte karşılayamıyorum. Sitemden başka bir saat seçebilirsen sevinirim.\n\nSevgiler,\nEge`
    : `Merhaba ${it.name},\n\n${when} için görüşme talebini onayladım. Görüşme bağlantısı: \n\nKonu: ${it.topic || ''}\n\nGörüşmek üzere,\nEge`;
  const subj = it.status === 'declined' ? 'Görüşme talebin hakkında' : `Görüşme onayı · ${when}`;
  return `mailto:${it.email}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
}
function updateCounts() {
  const n = { messages: unread(), bookings: waiting.bookings().length, guestbook: waiting.guestbook().length };
  Object.entries(n).forEach(([k, v]) => $$(`[data-count="${k}"]`).forEach(el => { el.textContent = v; el.hidden = !v; }));
}
/** Listeden tek alan değiştir (onayla, reddet, yayınla) */
async function quickSave(name, item, field, value) {
  const r = await api('crud.php', { entity: name, action: 'save', item: { ...item, [field]: field === 'is_approved' ? value === '1' : value } });
  if (r.success) Object.assign(item, r.item);
  toast(r.success ? { approved: 'Görüşme onaylandı. Kişiye haber vermeyi unutma.', declined: 'Talep reddedildi.', 1: 'Not yayında.', 0: 'Not yayından kaldırıldı.' }[value] : r.message || 'Kaydedilemedi.', !r.success);
  renderEntity(name); renderOverview();
}

function fieldHtml(key, f, val) {
  const id = `ef-${key}`;
  const hint = f.hint ? `<small>${esc(f.hint)}</small>` : '';
  const req = f.required ? ' required' : '';
  switch (f.type) {
    case 'bool':
      return `<label class="check"><span class="switch"><input type="checkbox" name="${key}" ${val ? 'checked' : ''}><span></span></span> ${esc(f.label)}</label>`;
    case 'textarea':
      return `<div class="field"><label for="${id}">${esc(f.label)}</label><textarea id="${id}" name="${key}" rows="3"${req}${f.max ? ` maxlength="${f.max}"` : ''}>${esc(val)}</textarea>${hint}</div>`;
    case 'markdown':
      return `<div class="field" data-md><div class="field-top"><label for="${id}">${esc(f.label)}</label><button type="button" class="link" data-md-toggle>Önizle</button></div><textarea id="${id}" name="${key}" class="md-area">${esc(val)}</textarea><div class="md-view" hidden></div>${hint}</div>`;
    case 'int':
      return `<div class="field"><label for="${id}">${esc(f.label)}</label><input id="${id}" name="${key}" type="number" value="${esc(val)}"></div>`;
    case 'datetime':
      return `<div class="field"><label for="${id}">${esc(f.label)}</label><input id="${id}" name="${key}" type="datetime-local" value="${esc(String(val).replace(' ', 'T'))}"${req}></div>`;
    case 'select':
      return `<div class="field"><label for="${id}">${esc(f.label)}</label><select id="${id}" name="${key}">${Object.entries(f.options).map(([k, l]) => `<option value="${esc(k)}" ${k === val ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;
    case 'month':
      return `<div class="field"><label for="${id}">${esc(f.label)}</label><input id="${id}" name="${key}" inputmode="numeric" pattern="\\d{4}(-\\d{2})?" placeholder="2025 ya da 2025-06" title="YYYY ya da YYYY-AA" value="${esc(val)}">${hint}</div>`;
    case 'url':
      return `<div class="field"><label for="${id}">${esc(f.label)}</label><input id="${id}" name="${key}" type="url" placeholder="https://" value="${esc(val)}">${hint}</div>`;
    default:
      return `<div class="field"><label for="${id}">${esc(f.label)}</label><input id="${id}" name="${key}" value="${esc(val)}"${req}${f.max ? ` maxlength="${f.max}"` : ''}>${hint}</div>`;
  }
}

function openEntity(name, item = null) {
  const def = state.entities[name];
  eCurrent = { name, item };
  $('#em-title').textContent = item ? summary(name, item)[0] : TABS[name].add || `Yeni ${low(def.label)}`;
  $('#em-delete').hidden = !item;
  const fields = Object.entries(def.fields);
  const SMALL = ['int', 'month', 'url', 'datetime', 'select'];
  const val = (k, f) => item ? (f.type === 'bool' ? !!+item[k] : item[k] ?? '') : (f.default ?? '');
  const html = pick => fields.filter(([, f]) => pick(f.type)).map(([k, f]) => fieldHtml(k, f, val(k, f))).join('');
  const small = html(t => SMALL.includes(t));
  $('#em-body').innerHTML = html(t => !SMALL.includes(t) && t !== 'bool') + (small ? `<div class="grid2">${small}</div>` : '') + html(t => t === 'bool');
  setDirty(eForm, false);
  eModal.showModal();
  (item ? $('#em-body') : $('#em-body input, #em-body textarea'))?.focus();
}
$$('[data-entity-search]').forEach(i => i.addEventListener('input', () => renderEntity(i.dataset.entitySearch)));
$$('[data-entity-list]').forEach(list => list.addEventListener('click', e => {
  const row = e.target.closest('.erow');
  if (!row) return;
  const name = list.dataset.entityList;
  const item = state.content[name].find(x => +x.id === +row.dataset.id);
  if (e.target.closest('[data-e-edit]')) openEntity(name, item);
  if (e.target.closest('[data-e-del]')) deleteEntity(name, item);
  const q = e.target.closest('[data-e-quick]');
  if (q) { q.disabled = true; quickSave(name, item, ...q.dataset.eQuick.split(':')); }
}));

async function deleteEntity(name, item) {
  const [title] = summary(name, item);
  if (!(await confirmBox(`“${title}” kalıcı olarak silinecek.`))) return false;
  const r = await api('crud.php', { entity: name, action: 'delete', item: { id: item.id } });
  if (!r.success) { toast(r.message || 'Silinemedi.', true); return false; }
  state.content[name] = state.content[name].filter(x => x.id !== item.id);
  toast(r.message);
  renderEntity(name); renderOverview();
  return true;
}
$('#em-delete').addEventListener('click', async () => {
  if (eCurrent?.item && await deleteEntity(eCurrent.name, eCurrent.item)) { setDirty(eForm, false); eModal.close(); }
});
eForm.addEventListener('submit', async e => {
  e.preventDefault();
  const { name, item } = eCurrent;
  const body = { id: item?.id || 0 };
  Object.entries(state.entities[name].fields).forEach(([k, f]) => {
    const el = eForm.elements[k];
    body[k] = f.type === 'bool' ? el.checked : el.value;
  });
  const btn = $('#em-save');
  btn.disabled = true;
  const r = await api('crud.php', { entity: name, action: 'save', item: body });
  btn.disabled = false;
  if (!r.success) { toast(r.message || 'Kaydedilemedi.', true); return; }
  const list = state.content[name];
  const idx = list.findIndex(x => +x.id === +r.item.id);
  if (idx >= 0) list[idx] = r.item; else list.unshift(r.item);
  setDirty(eForm, false);
  eModal.close();
  toast(r.message);
  renderEntity(name); renderOverview();
});

/* ══════════ ⌘K: her şeyi ara ══════════ */
const ck = $('#cmdk'), ckIn = $('#ck-in'), ckList = $('#ck-list');
let ckItems = [], ckAt = 0;
function ckAll() {
  const go = (name, id) => () => { showTab(name); openEntity(name, state.content[name].find(x => +x.id === +id)); };
  return [
    ...Object.entries(TABS).map(([k, T]) => ({ i: T.icon, t: T.t, k: 'Bölüm', run: () => showTab(k) })),
    { i: 'plus', t: 'Yeni proje', k: 'İşlem', run: () => openProject() },
    ...['gigs', 'trips', 'posts', 'certificates', 'testimonials'].map(k => ({ i: 'plus', t: TABS[k].add, k: 'İşlem', run: () => openEntity(k) })),
    { i: 'circle-half-stroke', t: 'Temayı değiştir', k: 'İşlem', run: flipTheme },
    { i: 'arrow-up-right-from-square', t: 'Siteyi aç', k: 'İşlem', run: () => open('../index.php', '_blank', 'noopener') },
    { i: 'download', t: 'Yedeği indir', k: 'İşlem', run: () => { location.href = '../php/backup.php'; } },
    { i: 'key', t: 'Şifre değiştir', k: 'İşlem', run: () => showTab('settings', 'set-guvenlik') },
    { i: 'bell', t: 'Bildirim ayarları', k: 'İşlem', run: () => showTab('settings', 'set-bildirim') },
    ...[...state.projects].sort(byOrder).map(p => ({ i: 'layer-group', t: p.title, k: 'Proje', x: p.tags, run: () => { showTab('projects'); openProject(p); } })),
    ...state.messages.map(m => ({ i: 'inbox', t: `${m.name}: ${m.subject}`, k: 'Mesaj', x: `${m.email} ${m.message}`, run: () => { showTab('messages'); openMessage(+m.id); } })),
    ...Object.keys(state.entities).flatMap(n => (state.content[n] || []).map(it => ({ i: TABS[n].icon, t: summary(n, it)[0], k: state.entities[n].label, x: summary(n, it)[1], run: go(n, it.id) }))),
  ];
}
function drawCk() {
  const words = low(ckIn.value).split(/\s+/).filter(Boolean);
  const all = ckAll();
  ckItems = (words.length ? all.filter(o => { const hay = low(`${o.t} ${o.k} ${o.x || ''}`); return words.every(w => hay.includes(w)); })
    .sort((a, b) => low(b.t).startsWith(words[0]) - low(a.t).startsWith(words[0])) : all.slice(0, 21)).slice(0, 40);
  ckAt = 0;
  ckList.innerHTML = ckItems.length ? ckItems.map((o, i) => `<li role="option" id="ck-${i}" data-i="${i}"><i class="fa-solid fa-${o.i}"></i><span>${esc(o.t)}</span><small>${esc(o.k)}</small></li>`).join('') : '<li class="empty">Sonuç yok.</li>';
  markCk();
}
function markCk() {
  $$('li', ckList).forEach((li, i) => { li.classList.toggle('on', i === ckAt && !!ckItems.length); li.setAttribute('aria-selected', i === ckAt); });
  ckIn.setAttribute('aria-activedescendant', ckItems.length ? `ck-${ckAt}` : '');
  $('li.on', ckList)?.scrollIntoView({ block: 'nearest' });
}
function openCmdk() { if (ck.open || pModal.open || eModal.open) return; menu(false); ckIn.value = ''; ck.showModal(); drawCk(); ckIn.focus(); }
function runCk(i) { const o = ckItems[i]; if (o) { ck.close(); o.run(); } }
ckIn.addEventListener('input', drawCk);
ckIn.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (ckItems.length) { ckAt = (ckAt + (e.key === 'ArrowDown' ? 1 : -1) + ckItems.length) % ckItems.length; markCk(); } }
  if (e.key === 'Enter') { e.preventDefault(); runCk(ckAt); }
});
ckList.addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) runCk(+li.dataset.i); });
ckList.addEventListener('pointermove', e => { const li = e.target.closest('li[data-i]'); if (li && +li.dataset.i !== ckAt) { ckAt = +li.dataset.i; $$('li', ckList).forEach((x, i) => x.classList.toggle('on', i === ckAt)); } });
ck.addEventListener('click', e => { if (e.target === ck) ck.close(); });
addEventListener('keydown', e => {
  if (!(e.metaKey || e.ctrlKey)) return;
  if (e.key.toLowerCase() === 'k') { e.preventDefault(); ck.open ? ck.close() : openCmdk(); }
  if (e.key.toLowerCase() === 's') {                    // ⌘S: açık olan formu kaydet
    const form = $('#confirm-modal').open || $('#auth-modal').open ? null : pModal.open ? pForm : eModal.open ? eForm : tabNow === 'cv' ? $('#cv-form') : null;
    if (form) { e.preventDefault(); form.requestSubmit(); }
  }
});

/* ══════════ Ayarlar ══════════ */
$('.set-nav').addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a) return;
  e.preventDefault();
  $(`[data-anchor="${a.hash.slice(1)}"]`).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});
const setObs = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) $$('.set-nav a').forEach(a => a.classList.toggle('on', a.hash.slice(1) === e.target.dataset.anchor));
}), { rootMargin: '-15% 0px -75% 0px' });
$$('[data-anchor]').forEach(s => setObs.observe(s));
$('#pw-form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target.elements;
  if (f.new.value !== f.repeat.value) { toast('Yeni şifreler aynı değil.', true); return; }
  const r = await api('change_password.php', { current: f.current.value, new: f.new.value, repeat: f.repeat.value });
  if (!r.success) { toast(r.message || 'Değiştirilemedi.', true); return; }
  f.current.value = f.new.value = f.repeat.value = '';
  toast(r.message);
});
$('#design-form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target.elements;
  const r = await api('save_settings.php', { group: 'design', home_design: f.home_design.value, design_switch: f.design_switch.checked });
  if (r.success) $(`#o-designs input[value="${f.home_design.value}"]`).checked = true;
  toast(r.message || (r.success ? 'Kaydedildi.' : 'Kaydedilemedi.'), !r.success);
});

/* ══════════ Ayarlar: bildirim + site adresi ══════════ */
$('#settings-form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target.elements;
  const r = await api('save_settings.php', {
    notify_enabled: f.notify_enabled.checked, notify_email: f.notify_email.value, site_url: f.site_url.value,
    telegram_enabled: f.telegram_enabled.checked, telegram_token: f.telegram_token.value, telegram_chat: f.telegram_chat.value,
  });
  if (r.success) { state.notify = (f.notify_enabled.checked && state.mail) || f.telegram_enabled.checked; renderOverview(); }
  toast(r.message || (r.success ? 'Kaydedildi.' : 'Kaydedilemedi.'), !r.success);
});
$('#tg-test').addEventListener('click', async e => {
  const btn = e.currentTarget, f = $('#settings-form').elements;
  btn.disabled = true;
  const r = await api('save_settings.php', { group: 'telegram_test', telegram_token: f.telegram_token.value, telegram_chat: f.telegram_chat.value });
  btn.disabled = false;
  toast(r.message || 'Gönderilemedi.', !r.success);
});
$('#meet-form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target.elements;
  const r = await api('save_settings.php', {
    group: 'meet', meet_enabled: f.meet_enabled.checked,
    meet_days: $$('input[name="meet_days"]:checked', e.target).map(i => +i.value),
    meet_start: f.meet_start.value, meet_end: f.meet_end.value, meet_len: +f.meet_len.value,
    meet_horizon: +f.meet_horizon.value, meet_where: f.meet_where.value,
  });
  toast(r.message || (r.success ? 'Kaydedildi.' : 'Kaydedilemedi.'), !r.success);
});

/* ══════════ Profil fotoğrafı ══════════ */
const photoPrev = $('#photo-prev');
const photoReq = (body, isForm) => fetch('../php/profile_photo.php', {
  method: 'POST',
  headers: isForm ? { 'X-Requested-With': 'fetch' } : { 'X-Requested-With': 'fetch', 'Content-Type': 'application/json' },
  body: isForm ? body : JSON.stringify(body),
}).then(async r => { if (r.status === 401) { needLogin(); return { success: false, message: 'Oturum kapandı, kaydedilmedi.' }; } return r.json(); })
  .catch(() => ({ success: false, message: 'Bağlantı hatası.' }));

$('#photo-input').addEventListener('change', async e => {
  const file = e.target.files[0];
  if (!file) return;
  const label = $('#photo-btn-label');
  label.textContent = 'Yükleniyor…';
  const fd = new FormData();
  fd.append('photo', file);
  const r = await photoReq(fd, true);
  e.target.value = '';
  if (!r.success) { toast(r.message || 'Yüklenemedi.', true); label.textContent = 'Fotoğraf yükle'; return; }
  photoPrev.innerHTML = `<img src="../${esc(r.path)}?v=${Date.now()}" alt="Profil fotoğrafı">`;
  label.textContent = 'Fotoğrafı değiştir';
  $('#photo-del').hidden = false;
  toast(r.message);
});
$$('#photo-pos button').forEach(b => b.addEventListener('click', async () => {
  const r = await photoReq({ action: 'position', pos: b.dataset.pos });
  if (!r.success) return toast(r.message || 'Kaydedilemedi.', true);
  $$('#photo-pos button').forEach(x => x.classList.toggle('on', x === b));
  photoPrev.dataset.pos = r.pos;
  toast(r.message);
}));
$('#photo-del').addEventListener('click', async () => {
  if (!(await confirmBox('Profil fotoğrafı kaldırılacak; ana sayfada yerine logo görünecek.', 'Kaldır'))) return;
  const r = await photoReq({ action: 'delete' });
  if (!r.success) return toast(r.message || 'Kaldırılamadı.', true);
  photoPrev.innerHTML = '<img class="ph-logo" src="../img/logo.svg" alt="">';
  $('#photo-del').hidden = true;
  $('#photo-btn-label').textContent = 'Fotoğraf yükle';
  toast(r.message);
});

/* ── Başlat ── */
renderProjects();
renderMessages();
renderStats();
Object.keys(state.entities).forEach(renderEntity);
renderOverview();
showTab(location.hash.slice(1) || 'overview');
