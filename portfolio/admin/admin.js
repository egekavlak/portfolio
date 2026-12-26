/**
 * ADMIN — admin.js
 * Sekmeler, listeler ve tüm işlemler (sayfa yenilenmeden).
 */
const $  = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const state = JSON.parse($('#boot').textContent);
state.projects.forEach(p => { p.is_active = +p.is_active; p.sort_order = +p.sort_order; p.images ||= []; });
const CAT = { mobile: 'Mobil', web: 'Web', ai: 'Yapay Zekâ & Veri', game: 'Oyun', security: 'Güvenlik', frontend: 'Frontend', fullstack: 'Full-Stack', php: 'PHP / MySQL' };

/* ── Yardımcılar ── */
async function api(endpoint, body) {
  try {
    const res = await fetch(`../php/${endpoint}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (res.status === 401) { location.href = 'login.php?timeout=1'; return { success: false }; }
    return await res.json();
  } catch {
    return { success: false, message: 'Bağlantı hatası.' };
  }
}
let toastTimer;
function toast(msg, isError = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.toggle('error', isError);
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}
function confirmBox(text, yesLabel = 'Sil') {
  const d = $('#confirm-modal');
  $('#cf-text').textContent = text;
  $('#cf-yes').textContent = yesLabel;
  d.showModal();
  return new Promise(resolve => {
    const done = v => { d.close(); $('#cf-yes').onclick = $('#cf-no').onclick = null; resolve(v); };
    $('#cf-yes').onclick = () => done(true);
    $('#cf-no').onclick = () => done(false);
    d.onclose = () => resolve(false);
  });
}
const fmtDate = (s, withTime = true) => {
  const d = new Date(String(s).replace(' ', 'T'));
  if (isNaN(d)) return '';
  const today = new Date();
  if (withTime && d.toDateString() === today.toDateString()) return d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', ...(d.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {}) });
};
const initials = n => String(n || '?').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toLocaleUpperCase('tr-TR');

/* ══════════ Sekmeler (#hash) ══════════ */
const TITLES = { overview: 'Genel <span class="serif">bakış</span>', stats: '<span class="serif">İstatistikler</span>', projects: '<span class="serif">Projeler</span>', messages: '<span class="serif">Mesajlar</span>', posts: '<span class="serif">Blog</span>', certificates: '<span class="serif">Sertifikalar</span>', testimonials: '<span class="serif">Referanslar</span>', trips: '<span class="serif">Geziler</span>', gigs: '<span class="serif">Etkinlikler</span>', bookings: '<span class="serif">Görüşmeler</span>', guestbook: 'Ziyaretçi <span class="serif">defteri</span>', cv: 'CV <span class="serif">düzenle</span>', settings: '<span class="serif">Ayarlar</span>' };
function showTab(tab) {
  if (!TITLES[tab]) tab = 'overview';
  $$('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== tab; });
  $$('.nav-item[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  $('#page-title').innerHTML = TITLES[tab];
  $('#side').classList.remove('open');
  if (location.hash.slice(1) !== tab) history.replaceState(null, '', '#' + tab);
}
$$('.nav-item[data-tab]').forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
$$('[data-goto]').forEach(b => b.addEventListener('click', () => showTab(b.dataset.goto)));
addEventListener('hashchange', () => showTab(location.hash.slice(1)));
$('#menu-btn').addEventListener('click', () => $('#side').classList.toggle('open'));

/* Tema (sitedeki cookie ile ortak) */
const themeBtn = $('#theme-toggle');
function syncTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  themeBtn.innerHTML = dark ? '<i class="fa-solid fa-sun"></i><span>Açık tema</span>' : '<i class="fa-solid fa-moon"></i><span>Koyu tema</span>';
}
themeBtn.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  document.cookie = `theme=${next}; expires=${new Date(Date.now() + 365 * 864e5).toUTCString()}; path=/; SameSite=Lax`;
  syncTheme();
});
syncTheme();

/* ══════════ Genel bakış ══════════ */
function renderOverview() {
  const active = state.projects.filter(p => p.is_active).length;
  const unread = state.messages.filter(m => m.status === 'new').length;
  $('#k-projects').textContent = state.projects.length;
  $('#k-projects-sub').textContent = `${active} yayında · ${state.projects.length - active} gizli`;
  $('#k-messages').textContent = state.messages.length;
  $('#k-unread').textContent = unread;
  $('#k-14').textContent = state.chart.reduce((a, d) => a + d.c, 0);
  const uc = $('#unread-count');
  uc.textContent = unread;
  uc.hidden = !unread;

  const max = Math.max(1, ...state.chart.map(d => d.c));
  $('#chart').innerHTML = state.chart.map(d => {
    const day = new Date(d.d + 'T12:00');
    return `<div class="bar" title="${day.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}: ${d.c} mesaj">
      <i class="${d.c ? 'has' : ''}" style="height:${Math.max(3, (d.c / max) * 100)}%">${d.c ? `<span>${d.c}</span>` : ''}</i>
      <small>${day.getDate()}</small></div>`;
  }).join('');

  const recent = state.messages.slice(0, 5);
  $('#recent').innerHTML = recent.length ? recent.map(m => `
    <a href="#messages" data-open-msg="${m.id}">
      <span class="av">${esc(initials(m.name))}</span>
      <span><b>${esc(m.name)}${m.status === 'new' ? ' <span class="badge new">Yeni</span>' : ''}</b><small>${esc(m.subject)}</small></span>
      <small class="mono">${fmtDate(m.created_at)}</small>
    </a>`).join('') : '<p class="empty">Henüz mesaj yok.</p>';
  $$('[data-open-msg]', $('#recent')).forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    showTab('messages');
    openMessage(+a.dataset.openMsg);
  }));
}

/* ══════════ Projeler ══════════ */
let pFilter = 'all';
function renderProjects() {
  const q = $('#p-search').value.trim().toLocaleLowerCase('tr-TR');
  const list = state.projects
    .filter(p => pFilter === 'all' || (pFilter === 'on' ? p.is_active : !p.is_active))
    .filter(p => !q || `${p.title} ${p.tags} ${p.description}`.toLocaleLowerCase('tr-TR').includes(q))
    .sort((a, b) => a.sort_order - b.sort_order || String(b.created_at).localeCompare(a.created_at));

  $('#plist').innerHTML = list.length ? list.map(p => `
    <article class="card prow ${p.is_active ? '' : 'off'}" data-id="${p.id}">
      <span class="emo">${esc(p.emoji || '🖥️')}</span>
      <div style="min-width:0">
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.description)}</p>
        <div class="tags">${String(p.tags || '').split(',').map(t => t.trim()).filter(Boolean).map(t => `<span>${esc(t)}</span>`).join('')}</div>
      </div>
      <span class="cat"><span class="badge">${esc(CAT[p.category] || p.category)}</span><br><small class="order">sıra ${p.sort_order}</small></span>
      <label class="vis"><span class="switch"><input type="checkbox" data-toggle ${p.is_active ? 'checked' : ''} aria-label="${esc(p.title)} sitede görünsün"><span></span></span>${p.is_active ? 'Yayında' : 'Gizli'}</label>
      <div class="acts">
        <a class="icon-btn" href="../proje.php?slug=${encodeURIComponent(p.slug || '')}" target="_blank" rel="noopener" title="Sayfayı aç" aria-label="Detay sayfasını aç"><i class="fa-solid fa-arrow-up-right-from-square"></i></a>
        <button class="icon-btn" data-edit title="Düzenle" aria-label="Düzenle"><i class="fa-solid fa-pen"></i></button>
        <button class="icon-btn danger" data-del title="Sil" aria-label="Sil"><i class="fa-solid fa-trash"></i></button>
      </div>
    </article>`).join('')
    : `<div class="card empty">${state.projects.length ? 'Aramaya uyan proje yok.' : 'Henüz proje yok. Sağ üstteki “Yeni proje” ile ilkini ekle.'}</div>`;
}
$('#p-search').addEventListener('input', renderProjects);
$$('#p-filter button').forEach(b => b.addEventListener('click', () => {
  pFilter = b.dataset.f;
  $$('#p-filter button').forEach(o => o.classList.toggle('on', o === b));
  renderProjects();
}));
$('#plist').addEventListener('click', async e => {
  const row = e.target.closest('.prow');
  if (!row) return;
  const p = state.projects.find(x => x.id == row.dataset.id);
  if (e.target.closest('[data-edit]')) openProject(p);
  if (e.target.closest('[data-del]')) deleteProject(p);
});
$('#plist').addEventListener('change', async e => {
  if (!e.target.matches('[data-toggle]')) return;
  const p = state.projects.find(x => x.id == e.target.closest('.prow').dataset.id);
  const on = e.target.checked;
  const r = await api('toggle_project.php', { id: p.id, is_active: on });
  if (r.success) { p.is_active = on ? 1 : 0; toast(r.message); }
  else { e.target.checked = !on; toast(r.message || 'Güncellenemedi.', true); }
  renderProjects(); renderOverview();
});

async function deleteProject(p) {
  if (!(await confirmBox(`“${p.title}” kalıcı olarak silinecek. Sadece gizlemek istersen anahtarı kapat.`))) return false;
  const r = await api('delete_project.php', { id: p.id });
  if (!r.success) { toast(r.message || 'Silinemedi.', true); return false; }
  state.projects = state.projects.filter(x => x.id !== p.id);
  toast('Proje silindi.');
  renderProjects(); renderOverview();
  return true;
}

/* Proje modalı */
const pModal = $('#project-modal');
const pForm  = $('#project-form');
let editing = null;
function openProject(p = null) {
  editing = p;
  pForm.reset();
  $('#pm-title').textContent = p ? 'Projeyi düzenle' : 'Yeni proje';
  $('#pm-delete').hidden = !p;
  const f = pForm.elements;
  f.id.value = p?.id || '';
  f.emoji.value = p?.emoji || '';
  f.title.value = p?.title || '';
  f.sort_order.value = p ? p.sort_order : (Math.max(0, ...state.projects.map(x => x.sort_order)) + 1);
  f.description.value = p?.description || '';
  f.bullets.value = p?.bullets || '';
  f.category.value = p?.category || 'web';
  f.tags.value = p?.tags || '';
  f.demo_url.value = p?.demo_url || '';
  f.github_url.value = p?.github_url || '';
  f.is_active.checked = p ? !!p.is_active : true;
  f.content.value = p?.content || '';
  f.slug.value = p?.slug || '';
  $('#pf-slug-hint').textContent = p?.slug ? `proje.php?slug=${p.slug}` : 'Boş bırakırsan başlıktan üretilir.';
  renderImages();
  pModal.showModal();
  f.title.focus();
}
$$('[data-new-project]').forEach(b => b.addEventListener('click', () => openProject()));
$$('[data-close]', pModal).forEach(b => b.addEventListener('click', () => pModal.close()));
$('#pm-delete').addEventListener('click', async () => { if (editing && await deleteProject(editing)) pModal.close(); });

pForm.addEventListener('submit', async e => {
  e.preventDefault();
  const f = pForm.elements;
  const body = {
    id: +f.id.value || 0, emoji: f.emoji.value, title: f.title.value, sort_order: +f.sort_order.value || 0,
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
  toast(isNew ? 'Proje eklendi. Şimdi ekran görüntüsü ekleyebilirsin.' : r.message);
  if (isNew) { pForm.elements.id.value = saved.id; $('#pm-title').textContent = 'Projeyi düzenle'; $('#pm-delete').hidden = false; f.slug.value = saved.slug; renderImages(); }
  else pModal.close();
  renderProjects(); renderOverview();
});

/* ══════════ Mesajlar ══════════ */
let mFilter = 'all';
let currentMsg = null;
function renderMessages() {
  const q = $('#m-search').value.trim().toLocaleLowerCase('tr-TR');
  const list = state.messages
    .filter(m => mFilter === 'all' || m.status === mFilter)
    .filter(m => !q || `${m.name} ${m.email} ${m.subject} ${m.message}`.toLocaleLowerCase('tr-TR').includes(q));
  $('#mlist').innerHTML = list.length ? list.map(m => `
    <button class="mitem ${m.status === 'new' ? 'unread' : ''} ${currentMsg === m.id ? 'sel' : ''}" data-id="${m.id}">
      <span class="dot"></span>
      <span><b>${esc(m.name)}</b><span class="s">${esc(m.subject)}</span><small>${esc(m.message)}</small></span>
      <time>${fmtDate(m.created_at)}</time>
    </button>`).join('') : `<p class="empty">${state.messages.length ? 'Uygun mesaj yok.' : 'Henüz mesaj gelmedi.'}</p>`;
}
$('#m-search').addEventListener('input', renderMessages);
$$('#m-filter button').forEach(b => b.addEventListener('click', () => {
  mFilter = b.dataset.f;
  $$('#m-filter button').forEach(o => o.classList.toggle('on', o === b));
  renderMessages();
}));
$('#mlist').addEventListener('click', e => {
  const item = e.target.closest('.mitem');
  if (item) openMessage(+item.dataset.id);
});

async function setStatus(m, status) {
  const r = await api('mark_read.php', { id: m.id, status });
  if (r.success) m.status = status; else toast('Durum güncellenemedi.', true);
  renderMessages(); renderOverview();
  return r.success;
}

function openMessage(id) {
  const m = state.messages.find(x => +x.id === id);
  if (!m) return;
  currentMsg = m.id;
  if (m.status === 'new') setStatus(m, 'read').then(() => drawReader(m));
  drawReader(m);
  renderMessages();
  if (innerWidth < 860) $('#reader').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function drawReader(m) {
  const created = new Date(String(m.created_at).replace(' ', 'T'));
  const replyHref = `mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent('Re: ' + m.subject)}`;
  $('#reader').innerHTML = `
    <div class="head-row"><span class="badge ${m.status === 'new' ? 'new' : ''}">${m.status === 'new' ? 'Okunmadı' : 'Okundu'}</span><small class="mono mu">${isNaN(created) ? '' : created.toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short' })}</small></div>
    <h2>${esc(m.subject)}</h2>
    <div class="from"><span class="av">${esc(initials(m.name))}</span><span><b>${esc(m.name)}</b><span class="mu" style="user-select:all">${esc(m.email)}</span></span></div>
    <div class="body">${esc(m.message)}</div>
    <div class="r-acts">
      <a class="btn" href="${replyHref}"><i class="fa-solid fa-reply"></i>Yanıtla</a>
      <button class="btn soft" data-copy><i class="fa-regular fa-copy"></i>E-postayı kopyala</button>
      <button class="btn soft" data-unread>${m.status === 'new' ? '<i class="fa-solid fa-check"></i>Okundu işaretle' : '<i class="fa-solid fa-envelope"></i>Okunmadı işaretle'}</button>
      <button class="btn danger" data-delmsg style="margin-left:auto"><i class="fa-solid fa-trash"></i>Sil</button>
    </div>`;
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
    $('#reader').innerHTML = '<div class="reader-empty" style="flex:1"><div><i class="fa-regular fa-envelope-open"></i><p>Mesaj silindi.</p></div></div>';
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
  toast('CV güncellendi.');
  $('#cv-preview').src = '../cv.php?embed=1&t=' + Date.now();
});

/* ══════════ Ayarlar ══════════ */
$('#pw-form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target.elements;
  if (f.new.value !== f.repeat.value) { toast('Yeni şifreler eşleşmiyor.', true); return; }
  const r = await api('change_password.php', { current: f.current.value, new: f.new.value, repeat: f.repeat.value });
  if (!r.success) { toast(r.message || 'Değiştirilemedi.', true); return; }
  e.target.reset();
  toast(r.message);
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
    <div class="img-tile">
      <img src="../${esc(img.path)}" alt="">
      ${i === 0 ? '<span class="cover-tag">KAPAK</span>' : ''}
      <div class="img-acts">
        ${i ? `<button type="button" data-cover="${img.id}" title="Kapak yap" aria-label="Kapak yap"><i class="fa-solid fa-star"></i></button>` : ''}
        <button type="button" data-del-img="${img.id}" title="Sil" aria-label="Görseli sil"><i class="fa-solid fa-trash"></i></button>
      </div>
    </div>`).join('') +
    `<label class="img-add" id="img-add"><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden><span><i class="fa-solid fa-plus"></i><br>Görsel ekle</span></label>`;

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
        if (res.status === 401) { location.href = 'login.php?timeout=1'; return; }
        const r = await res.json();
        if (r.success) editing.images.push(r.image); else toast(`${file.name}: ${r.message}`, true);
      } catch { toast(`${file.name} yüklenemedi.`, true); }
    }
    renderImages(); renderProjects();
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
      renderImages(); toast(r.message);
    }
    if (del) {
      const imgId = +del.dataset.delImg;
      const r = await api('image_action.php', { id: imgId, action: 'delete' });
      if (!r.success) return toast(r.message || 'Silinemedi.', true);
      editing.images = editing.images.filter(x => x.id !== imgId);
      renderImages(); toast(r.message);
    }
  };
}

/* ══════════ İstatistikler ══════════ */
const REF_NAMES = { blog: 'Blog sayfası', qr: 'QR kod', doviz: 'Döviz', pomodoro: 'Pomodoro', kronometre: 'Kronometre', pdf: 'PDF birleştir', 'pdf-ayir': 'PDF ayır', donustur: 'Görsel dönüştür', 'gorsel-pdf': 'Görselden PDF', metin: 'Metin dönüştürücü', kodla: 'Base64 / URL', sifre: 'Şifre oluşturucu', slug: 'Slug dönüştürücü', json: 'JSON biçimlendirici', sayac: 'Kelime sayacı', sikistir: 'Görsel sıkıştırma', taban: 'Sayı tabanı', renk: 'Renk kodu', home: 'Ana sayfa (mini)' };
function renderStats() {
  const s = state.stats;
  const t = s.totals || {};
  $('#s-visitors').textContent = (t.visitors || 0).toLocaleString('tr-TR');
  $('#s-views').textContent = (t.pageview || 0).toLocaleString('tr-TR');
  $('#s-cv').textContent = (t.cv_download || 0).toLocaleString('tr-TR');
  $('#s-tools').textContent = ((t.tool_use || 0) + (t.cvmaker_pdf || 0)).toLocaleString('tr-TR');
  const days = s.days || [];
  if (days.length) $('#s-range').textContent = `${new Date(days[0].d + 'T12:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })} – bugün`;
  const max = Math.max(1, ...days.map(d => d.v));
  const chart = $('#s-chart');
  chart.classList.add('dense');
  chart.innerHTML = days.map((d, i) => {
    const day = new Date(d.d + 'T12:00');
    return `<div class="bar" title="${day.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}: ${d.v} ziyaretçi, ${d.c} görüntüleme">
      <i class="${d.v ? 'has' : ''}" style="height:${Math.max(3, (d.v / max) * 100)}%">${d.v && d.v === max ? `<span>${d.v}</span>` : ''}</i>
      <small>${i % 5 === 4 || i === days.length - 1 ? day.getDate() : ''}</small></div>`;
  }).join('');
  const projName = Object.fromEntries(state.projects.map(p => [p.slug, p.title]));
  const postName = Object.fromEntries((state.content.posts || []).map(p => [p.slug, p.title]));
  const rank = (el, rows, names, empty) => {
    const top = Math.max(1, ...rows.map(r => +r.c));
    $(el).innerHTML = rows.length ? rows.map(r => `<div><i style="width:${(r.c / top) * 100}%"></i><span>${esc(names[r.ref] || r.ref || '—')}</span><b>${r.c}</b></div>`).join('') : `<p class="mu" style="font-size:13.5px">${empty}</p>`;
  };
  rank('#s-top-projects', s.projects || [], projName, 'Henüz proje görüntülenmedi.');
  rank('#s-top-tools', s.tools || [], REF_NAMES, 'Henüz araç kullanılmadı.');
  rank('#s-top-posts', s.posts || [], postName, 'Henüz yazı okunmadı.');
}

/* ══════════ Yazı / sertifika / referans (ortak) ══════════ */
const eModal = $('#entity-modal');
const eForm = $('#entity-form');
let eCurrent = null; // { name, item }
const MEET_STATUS = { new: ['Bekliyor', 'new'], approved: ['Onaylandı', 'ok'], declined: ['Reddedildi', 'off'] };
const fmtSlot = s => {
  const d = new Date(String(s).replace(' ', 'T'));
  return isNaN(d) ? s : d.toLocaleString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};
const isPast = s => new Date(String(s).replace(' ', 'T')) < new Date();
const summary = (name, it) => ({
  posts: [it.title, `${+it.is_published ? 'Yayında' : 'Taslak'} · ${fmtDate(it.created_at, false)}`],
  bookings: [`${fmtSlot(it.slot)} · ${it.name}`, `${it.email} — ${String(it.topic || '').slice(0, 90)}${String(it.topic || '').length > 90 ? '…' : ''}`],
  guestbook: [it.name, `“${String(it.message).slice(0, 100)}${String(it.message).length > 100 ? '…' : ''}” · ${fmtDate(it.created_at)}`],
  certificates: [it.title, [it.issuer, it.issued_on].filter(Boolean).join(' · ') || '—'],
  trips: [it.place, [it.country, state.entities.trips.fields.kind.options[it.kind], it.visited_on].filter(Boolean).join(' · ')],
  gigs: [it.title, [state.entities.gigs.fields.role.options[it.role], it.place, it.held_on].filter(Boolean).join(' · ')],
  testimonials: [it.name, `${it.role ? it.role + ' · ' : ''}“${String(it.quote).slice(0, 80)}${String(it.quote).length > 80 ? '…' : ''}”`],
}[name]);

function renderEntity(name) {
  const list = $(`[data-entity-list="${name}"]`);
  const q = ($(`[data-entity-search="${name}"]`).value || '').trim().toLocaleLowerCase('tr-TR');
  const items = (state.content[name] || []).filter(it => !q || JSON.stringify(it).toLocaleLowerCase('tr-TR').includes(q));
  const label = state.entities[name].label.toLocaleLowerCase('tr-TR');
  list.innerHTML = items.length ? items.map(it => {
    const [title, sub] = summary(name, it);
    const off = (name === 'posts' && !+it.is_published) || (['testimonials', 'trips', 'gigs'].includes(name) && !+it.is_active)
      || (name === 'bookings' && (it.status === 'declined' || isPast(it.slot)));
    let badge = '<span></span>', quick = '';
    if (name === 'posts') badge = `<span class="badge ${+it.is_published ? 'ok' : 'off'}">${+it.is_published ? 'Yayında' : 'Taslak'}</span>`;
    if (name === 'guestbook') {
      badge = `<span class="badge ${+it.is_approved ? 'ok' : 'new'}">${+it.is_approved ? 'Yayında' : 'Onay bekliyor'}</span>`;
      quick = `<button class="icon-btn" data-e-quick="is_approved:${+it.is_approved ? 0 : 1}" title="${+it.is_approved ? 'Yayından kaldır' : 'Onayla'}" aria-label="${+it.is_approved ? 'Yayından kaldır' : 'Onayla'}"><i class="fa-solid ${+it.is_approved ? 'fa-eye-slash' : 'fa-check'}"></i></button>`;
    }
    if (name === 'bookings') {
      const [lbl, cls] = MEET_STATUS[it.status] || MEET_STATUS.new;
      const gone = isPast(it.slot) && it.status !== 'declined';
      badge = `<span class="badge ${gone ? 'off' : cls}">${gone ? 'Geçti' : lbl}</span>`;
      quick = (it.status !== 'approved' ? `<button class="icon-btn" data-e-quick="status:approved" title="Onayla" aria-label="Onayla"><i class="fa-solid fa-check"></i></button>` : '')
        + (it.status !== 'declined' ? `<button class="icon-btn" data-e-quick="status:declined" title="Reddet" aria-label="Reddet"><i class="fa-solid fa-ban"></i></button>` : '')
        + `<a class="icon-btn" href="${esc(meetMail(it))}" title="Kişiye e-posta yaz" aria-label="Kişiye e-posta yaz"><i class="fa-solid fa-envelope"></i></a>`;
    }
    return `<article class="card erow ${off ? 'off' : ''}" data-id="${it.id}">
      <div style="min-width:0"><h3>${esc(title)}</h3><p>${esc(sub)}</p></div>
      ${badge}
      <div class="acts">${quick}
        ${name === 'posts' && +it.is_published ? `<a class="icon-btn" href="../yazi.php?slug=${encodeURIComponent(it.slug)}" target="_blank" rel="noopener" title="Yazıyı aç" aria-label="Yazıyı aç"><i class="fa-solid fa-arrow-up-right-from-square"></i></a>` : ''}
        <button class="icon-btn" data-e-edit title="Düzenle" aria-label="Düzenle"><i class="fa-solid fa-pen"></i></button>
        <button class="icon-btn danger" data-e-del title="Sil" aria-label="Sil"><i class="fa-solid fa-trash"></i></button>
      </div>
    </article>`;
  }).join('') : `<div class="card empty">${(state.content[name] || []).length ? 'Aramaya uyan kayıt yok.' : `Henüz ${label} yok. “Yeni ${label}” ile ekle.`}</div>`;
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
  const now = new Date();
  const n = {
    bookings: (state.content.bookings || []).filter(b => b.status === 'new' && new Date(String(b.slot).replace(' ', 'T')) >= now).length,
    guestbook: (state.content.guestbook || []).filter(g => !+g.is_approved).length,
  };
  Object.entries(n).forEach(([k, v]) => { const el = $(`[data-count="${k}"]`); if (el) { el.textContent = v; el.hidden = !v; } });
}

function fieldHtml(key, f, val) {
  const id = `ef-${key}`;
  const hint = f.hint ? `<small>${esc(f.hint)}</small>` : '';
  const req = f.required ? ' required' : '';
  switch (f.type) {
    case 'bool':
      return `<label class="check"><span class="switch"><input type="checkbox" name="${key}" ${val ? 'checked' : ''}><span></span></span> ${esc(f.label)}</label>`;
    case 'textarea':
      return `<div class="field"><label for="${id}">${esc(f.label)}</label><textarea id="${id}" name="${key}" rows="3"${req}>${esc(val)}</textarea>${hint}</div>`;
    case 'markdown':
      return `<div class="field"><label for="${id}">${esc(f.label)}</label><textarea id="${id}" name="${key}" class="md-area"${req}>${esc(val)}</textarea>${hint}</div>`;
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
  $('#em-title').textContent = `${item ? def.label + ' düzenle' : 'Yeni ' + def.label.toLocaleLowerCase('tr-TR')}`;
  $('#em-delete').hidden = !item;
  const fields = Object.entries(def.fields);
  const SMALL = ['int', 'month', 'url', 'bool', 'datetime', 'select'];
  const small = fields.filter(([, f]) => SMALL.includes(f.type));
  const big = fields.filter(([, f]) => !SMALL.includes(f.type));
  const val = (k, f) => item ? (f.type === 'bool' ? !!+item[k] : item[k] ?? '') : (f.default ?? '');
  $('#em-body').innerHTML = big.map(([k, f]) => fieldHtml(k, f, val(k, f))).join('') +
    (small.length ? `<div class="grid2">${small.map(([k, f]) => fieldHtml(k, f, val(k, f))).join('')}</div>` : '');
  eModal.showModal();
  $('#em-body input, #em-body textarea')?.focus();
}

$$('[data-entity-new]').forEach(b => b.addEventListener('click', () => openEntity(b.dataset.entityNew)));
$$('[data-entity-search]').forEach(i => i.addEventListener('input', () => renderEntity(i.dataset.entitySearch)));
$$('[data-entity-list]').forEach(list => list.addEventListener('click', async e => {
  const row = e.target.closest('.erow');
  if (!row) return;
  const name = list.dataset.entityList;
  const item = state.content[name].find(x => +x.id === +row.dataset.id);
  if (e.target.closest('[data-e-edit]')) openEntity(name, item);
  if (e.target.closest('[data-e-del]')) deleteEntity(name, item);
  const q = e.target.closest('[data-e-quick]');
  if (q) {
    const [field, value] = q.dataset.eQuick.split(':');
    const body = { ...item, [field]: field === 'is_approved' ? value === '1' : value };
    const r = await api('crud.php', { entity: name, action: 'save', item: body });
    if (!r.success) return toast(r.message || 'Kaydedilemedi.', true);
    Object.assign(item, r.item);
    toast({ approved: 'Görüşme onaylandı. ✉ ile kişiye haber ver.', declined: 'Talep reddedildi.', 1: 'Not yayında.', 0: 'Not yayından kaldırıldı.' }[value] || r.message);
    renderEntity(name); updateCounts();
  }
}));
$$('[data-close]', eModal).forEach(b => b.addEventListener('click', () => eModal.close()));

async function deleteEntity(name, item) {
  const [title] = summary(name, item);
  if (!(await confirmBox(`“${title}” kalıcı olarak silinecek.`))) return false;
  const r = await api('crud.php', { entity: name, action: 'delete', item: { id: item.id } });
  if (!r.success) { toast(r.message || 'Silinemedi.', true); return false; }
  state.content[name] = state.content[name].filter(x => x.id !== item.id);
  toast(r.message);
  renderEntity(name); updateCounts();
  return true;
}
$('#em-delete').addEventListener('click', async () => {
  if (eCurrent?.item && await deleteEntity(eCurrent.name, eCurrent.item)) eModal.close();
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
  eModal.close();
  toast(r.message);
  renderEntity(name); updateCounts();
});

/* ══════════ Ayarlar: site tasarımı ══════════ */
$('#design-form').addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target.elements;
  const r = await api('save_settings.php', { group: 'design', home_design: f.home_design.value, design_switch: f.design_switch.checked });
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
}).then(async r => { if (r.status === 401) { location.href = 'login.php?timeout=1'; return {}; } return r.json(); })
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
  photoPrev.innerHTML = `<figure class="id-card"><span class="id-photo-wrap"><img src="../${esc(r.path)}?v=${Date.now()}" alt="Profil fotoğrafı"></span><figcaption><b>Ege Kavlak</b><img src="../img/logo.svg" alt=""></figcaption></figure>`;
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
renderOverview();
renderProjects();
renderMessages();
renderStats();
Object.keys(state.entities).forEach(renderEntity);
updateCounts();
showTab(location.hash.slice(1) || 'overview');
