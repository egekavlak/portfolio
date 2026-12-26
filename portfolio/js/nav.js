/**
 * nav.js — üst menü (tüm sayfalar)
 *  - Mobil menü (hamburger)
 *  - "Araçlar" açılır menüsü
 *  - Okuma ilerleme çizgisi + kaydırınca küçülen menü
 *  - Hızlı arama paleti: ⌘K / Ctrl+K / "/" → bölüm, proje, araç ve işlemler
 */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const NAV = window.NAV || { home: false, lang: 'tr', langHref: '?lang=en' };
  const T = s => (window.I18N && window.I18N[s]) || s;
  const H = NAV.home ? '' : 'index.php';
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const norm = s => String(s).toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const navbar = $('#navbar');
  const links = $('#nav-links');
  const ham = $('#hamburger');
  if (!navbar) return;
  document.querySelectorAll('.kbd-mod').forEach(k => { k.textContent = isMac ? '⌘K' : 'Ctrl K'; });

  /* ── Mobil menü ── */
  const setMenu = open => {
    links.classList.toggle('open', open);
    ham.classList.toggle('open', open);
    ham.setAttribute('aria-expanded', open);
    onScroll();
  };
  ham.addEventListener('click', () => setMenu(!links.classList.contains('open')));
  links.addEventListener('click', e => { if (e.target.closest('a')) { setMenu(false); setDd(false); } });

  /* ── Araçlar açılır menüsü ── */
  const ddBtn = $('#tools-btn');
  const ddPanel = $('#tools-menu');
  const setDd = open => {
    ddPanel.hidden = !open;
    ddBtn.setAttribute('aria-expanded', open);
    ddBtn.classList.toggle('on', open);
  };
  ddBtn.addEventListener('click', e => { e.stopPropagation(); setDd(ddPanel.hidden); });
  document.addEventListener('click', e => { if (!e.target.closest('.nav-dd')) setDd(false); });
  // Masaüstünde üzerine gelince aç
  const dd = $('.nav-dd');
  let ddTimer;
  dd.addEventListener('mouseenter', () => { if (matchMedia('(hover:hover) and (min-width:1021px)').matches) { clearTimeout(ddTimer); setDd(true); } });
  dd.addEventListener('mouseleave', () => { if (matchMedia('(hover:hover) and (min-width:1021px)').matches) ddTimer = setTimeout(() => setDd(false), 180); });

  /* ── İlerleme çizgisi + küçülen menü ── */
  const bar = $('#nav-progress');
  const pill = document.querySelector('.switch');
  let ticking = false, lastY = scrollY;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
      navbar.classList.toggle('scrolled', scrollY > 40);
      // Ana sayfada menü 3D sahnenin üstündeyken saydam, içerik üstündeyken dolu olabilir (cesur tasarım)
      const ground = document.querySelector('.ground'), g = ground?.getBoundingClientRect(), end = document.querySelector('.finale')?.getBoundingClientRect();
      navbar.classList.toggle('solid', !g || (g.top < 60 && g.bottom > 60) || end?.top < -30 || links.classList.contains('open'));
      // Tasarım düğmesi içerik okunurken aşağı kaydırınca çekilir, yukarı kaydırınca geri gelir
      if (pill && g && Math.abs(scrollY - lastY) > 4) { pill.classList.toggle('away', scrollY > lastY && (g.top < innerHeight - 60 || innerWidth < 900) && scrollY < max - 80); lastY = scrollY; }
      ticking = false;
    });
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ── Hızlı arama paleti ── */
  const dlg = $('#cmdk');
  const input = $('#cmdk-input');
  const list = $('#cmdk-list');
  const STATIC = [
    // Bölümler
    ...[
      ['hero', 'fa-house', 'Ana sayfa'], ['kod', 'fa-terminal', 'Terminal'], ['gezi', 'fa-plane', 'Gezi'], ['etkinlik', 'fa-ticket', 'Etkinlikler'], ['about', 'fa-user', 'Hakkımda'], ['projects', 'fa-layer-group', 'Projeler'],
      ['skills', 'fa-toolbox', 'Araç çantası'], ['tools', 'fa-wand-magic-sparkles', 'Online araçlar'],
      ['cv-maker', 'fa-id-card', 'CV Maker'], ['contact', 'fa-envelope', 'İletişim'],
    ].map(([id, icon, name]) => ({ group: 'Sayfa', icon, name: T(name), href: `${H}#${id}` })),
    { group: 'Sayfa', icon: 'fa-pen-nib', name: 'Blog', href: 'blog.php' },
    { group: 'Sayfa', icon: 'fa-file-lines', name: T('Online CV'), href: 'cv.php' },
    // Araçlar
    ...[
      ['qr', 'fa-qrcode', 'QR kod'], ['doviz', 'fa-coins', 'Döviz'], ['sifre', 'fa-key', 'Şifre oluşturucu'],
      ['slug', 'fa-link', 'Slug dönüştürücü'], ['json', 'fa-file-code', 'JSON biçimlendirici'], ['sayac', 'fa-calculator', 'Kelime sayacı'], ['sikistir', 'fa-compress', 'Görsel sıkıştır'],
      ['pdf', 'fa-layer-group', 'PDF birleştir'], ['pdf-ayir', 'fa-scissors', 'PDF ayır'], ['donustur', 'fa-image', 'Görsel dönüştür'],
      ['gorsel-pdf', 'fa-file-image', 'Görselden PDF'], ['pomodoro', 'fa-stopwatch', 'Pomodoro'], ['kronometre', 'fa-clock', 'Kronometre'],
      ['metin', 'fa-font', 'Metin dönüştürücü'], ['kodla', 'fa-code', 'Base64 / URL'], ['uzunluk', 'fa-ruler', 'Birim çevirici'],
      ['taban', 'fa-hashtag', 'Sayı tabanı'], ['renk', 'fa-palette', 'Renk kodu'],
    ].map(([id, icon, name]) => ({ group: 'Araç', icon, name: T(name), href: `araclar.html#${id}` })),
    // İşlemler
    { group: 'İşlem', icon: 'fa-circle-half-stroke', name: T('Temayı değiştir'), run: () => $('#theme-toggle')?.click() },
    { group: 'İşlem', icon: 'fa-globe', name: NAV.lang === 'en' ? 'Türkçeye geç' : 'Switch to English', href: NAV.langHref },
    { group: 'İşlem', icon: 'fa-copy', name: T('E-posta adresini kopyala'), hint: 'egekav@hotmail.com', run: async () => {
      try { await navigator.clipboard.writeText('egekav@hotmail.com'); flash(T('Kopyalandı')); } catch { location.href = 'mailto:egekav@hotmail.com'; }
    } },
    { group: 'İşlem', icon: 'fa-download', name: T('CV\'yi indir (PDF)'), run: () => {
      const b = document.querySelector('[data-cv-open="download"]');
      if (b) b.click(); else location.href = 'cv.php?download=1';
    } },
    { group: 'İşlem', icon: 'fa-brands fa-github', name: 'GitHub', hint: 'egekavlak', href: 'https://github.com/egekavlak', ext: true },
    { group: 'İşlem', icon: 'fa-brands fa-linkedin', name: 'LinkedIn', href: 'https://linkedin.com/in/ege-kavlak-105b27252', ext: true },
  ];
  let items = STATIC.slice();
  let projectsLoaded = false;
  let results = [];
  let sel = 0;

  // Projeleri ilk açılışta yükle (veritabanından)
  function loadProjects() {
    if (projectsLoaded) return;
    projectsLoaded = true;
    fetch('php/get_projects.php').then(r => r.json()).then(d => {
      if (!d.success) return;
      const proj = d.projects.filter(p => p.slug).map(p => ({ group: 'Proje', icon: 'fa-folder-open', name: p.title, hint: p.tags, href: `proje.php?slug=${encodeURIComponent(p.slug)}` }));
      items = [...STATIC.filter(i => i.group === 'Sayfa'), ...proj, ...STATIC.filter(i => i.group !== 'Sayfa')];
      render();
    }).catch(() => {});
  }

  const GROUP_LABEL = { Sayfa: T('Sayfalar'), Proje: T('Projeler'), Araç: T('Araçlar'), İşlem: T('İşlemler') };
  function render() {
    const q = norm(input.value.trim());
    results = !q ? items : items
      .map(i => {
        const n = norm(i.name + ' ' + (i.hint || ''));
        const score = n.startsWith(q) ? 3 : n.split(/\s+/).some(w => w.startsWith(q)) ? 2 : n.includes(q) ? 1 : 0;
        return { i, score };
      })
      .filter(x => x.score)
      .sort((a, b) => b.score - a.score)
      .map(x => x.i);
    sel = Math.min(sel, Math.max(0, results.length - 1));
    if (!results.length) {
      list.innerHTML = `<li class="cmdk-empty">${esc(T('Sonuç yok'))} — <a href="${H}#contact">${esc(T('bana yaz'))}</a></li>`;
      input.removeAttribute('aria-activedescendant');
      return;
    }
    let last = '';
    list.innerHTML = results.map((r, idx) => {
      const head = !q && r.group !== last ? `<li class="cmdk-group" role="presentation">${esc(GROUP_LABEL[r.group] || r.group)}</li>` : '';
      last = r.group;
      const icon = r.icon.startsWith('fa-brands') ? r.icon : `fa-solid ${r.icon}`;
      return `${head}<li id="ck-${idx}" role="option" aria-selected="${idx === sel}" data-idx="${idx}" class="cmdk-item">
        <span class="ck-ic"><i class="${icon}"></i></span><span class="ck-name">${esc(r.name)}</span>
        ${r.hint ? `<span class="ck-hint">${esc(r.hint)}</span>` : ''}<span class="ck-grp">${esc(GROUP_LABEL[r.group] || '')}</span></li>`;
    }).join('');
    input.setAttribute('aria-activedescendant', `ck-${sel}`);
  }
  function move(d) {
    if (!results.length) return;
    sel = (sel + d + results.length) % results.length;
    list.querySelectorAll('.cmdk-item').forEach(li => li.setAttribute('aria-selected', +li.dataset.idx === sel));
    input.setAttribute('aria-activedescendant', `ck-${sel}`);
    $(`#ck-${sel}`)?.scrollIntoView({ block: 'nearest' });
  }
  function choose(idx) {
    const r = results[idx];
    if (!r) return;
    close();
    if (r.run) return r.run();
    if (r.ext) return window.open(r.href, '_blank', 'noopener');
    location.href = r.href;
  }
  function open() {
    if (dlg.open) return;
    setMenu(false); setDd(false);
    input.value = '';
    sel = 0;
    render();
    dlg.showModal();
    input.focus();
    loadProjects();
  }
  function close() { if (dlg.open) dlg.close(); }

  // Küçük bildirim (kopyalandı vb.)
  function flash(text) {
    let t = $('#nav-flash');
    if (!t) { t = Object.assign(document.createElement('div'), { id: 'nav-flash', className: 'nav-flash', role: 'status' }); document.body.appendChild(t); }
    t.textContent = text;
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 1600);
  }

  $('#cmdk-open').addEventListener('click', open);
  input.addEventListener('input', () => { sel = 0; render(); });
  input.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Enter') { e.preventDefault(); choose(sel); }
  });
  list.addEventListener('click', e => { const li = e.target.closest('.cmdk-item'); if (li) choose(+li.dataset.idx); });
  list.addEventListener('mousemove', e => {
    const li = e.target.closest('.cmdk-item');
    if (li && +li.dataset.idx !== sel) { sel = +li.dataset.idx; list.querySelectorAll('.cmdk-item').forEach(x => x.setAttribute('aria-selected', x === li)); }
  });
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });

  addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); dlg.open ? close() : open(); }
    else if (e.key === '/' && !typing && !dlg.open) { e.preventDefault(); open(); }
    else if (e.key === 'Escape') { setMenu(false); setDd(false); }
  });
})();
