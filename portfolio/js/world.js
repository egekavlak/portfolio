/**
 * world.js — üst bölümün sayfa tarafı (iki tasarım da kullanır)
 *  1. Terminal: yazılabilir ya da tuşlara tıklanabilir komutlar
 *  2. Pasaport: kaydırdıkça sıradaki damga basılır (gezegen)
 *  3. Kalkış panosu: harfler dönerek yerine oturur (cesur)
 *  4. Yaka kartları fareyle eğilir · yandaki durak çubuğu · tasarım değiştirici
 * 3D sahne js/planet.js ve js/cesur.js'tedir; WebGL yoksa buradaki her şey yine çalışır.
 */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const T = s => (window.I18N && window.I18N[s]) || s;
  const EN = window.LANG === 'en';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const go = id => document.getElementById(id)?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' });

  /* ── 1. Terminal ── */
  const out = $('#term-out'), form = $('#term-form'), input = $('#term-in');
  if (form) {
    const past = [];
    let pos = 0;
    const line = (text, cls = '') => {
      const d = document.createElement('div');
      if (cls) d.className = cls;
      d.textContent = text;                       // kullanıcı girdisi hiçbir zaman HTML olarak basılmaz
      out.append(d);
      while (out.children.length > 60) out.firstChild.remove();
      out.scrollTop = out.scrollHeight;
    };
    const theme = dark => { if ((document.documentElement.getAttribute('data-theme') === 'dark') !== dark) $('#theme-toggle')?.click(); };
    // Yaşam öyküsü, commit olarak (tarihler özgeçmişle aynı)
    const LOG = EN
      ? ['2026  feat: eventAS, a platform for event crews', '2025  feat: Work and Travel, USA', '2022  init: Haliç University, Software Engineering']
      : ['2026  feat: eventAS, etkinlik ekipleri için platform', '2025  feat: Work and Travel, ABD', '2022  init: Haliç Üniversitesi, Yazılım Mühendisliği'];
    const plain = s => s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/\.\w+$/, '');
    const cat = async name => {
      try {
        const list = (await (await fetch('php/get_projects.php')).json()).projects;
        const p = name && list.find(x => plain(x.title).includes(plain(name)));
        if (p) { line(p.title); line(p.description); line(p.tags); } else line(list.map(x => plain(x.title).split(/[ :]/)[0]).join('  '));
      } catch { line(T('Projeler okunamadı.')); }
    };
    const CMDS = [
      [['yardım', 'yardim', 'help', 'ls'], () => (EN ? 'whoami  git log  cat <project>  projects  travel  events  plane  spin  confetti  night  day  cv  contact  clear' : 'ben  git log  cat <proje>  projeler  gezi  etkinlik  uçak  çevir  konfeti  gece  gündüz  cv  iletişim  temizle')],
      [['ben', 'whoami'], () => T('Ege. Haliç Üniversitesi, Yazılım Mühendisliği. Kod yazar, bavul toplar, etkinlik kurar.')],
      [['projeler', 'projects'], () => { go('projects'); return T('Projelere iniyoruz…'); }],
      [['gezi', 'travel'], () => { go('gezi'); return T('Pasaportunu hazırla.'); }],
      [['etkinlik', 'etkinlikler', 'events'], () => { go('etkinlik'); return T('Sahneye geçiyoruz.'); }],
      [['uçak', 'ucak', 'plane'], () => { window.World?.plane(); return T('Kule, tam tur için izin istiyorum.'); }],
      [['çevir', 'cevir', 'spin'], () => { window.World?.spin(); return T('Dünya turu: 1,5 saniye.'); }],
      [['konfeti', 'confetti'], () => { window.World?.confetti(); return '🎉'; }],
      [['gece', 'night'], () => { theme(true); return T('Işıklar yandı.'); }],
      [['gündüz', 'gunduz', 'day'], () => { theme(false); return T('Günaydın.'); }],
      [['cv'], () => { ($('[data-cv-open]:not([data-cv-open="download"])') || {}).click?.(); return T('CV açılıyor…'); }],
      [['iletişim', 'iletisim', 'contact'], () => { go('contact'); return 'egekav@hotmail.com'; }],
      [['git'], a => { if (a[0] !== 'log') return EN ? 'usage: git log' : 'kullanım: git log'; LOG.forEach(l => line(l)); return ''; }],
      [['cat'], a => { cat(a.join(' ')); return ''; }],
      [['sudo'], () => T('Güzel deneme. Burada root benim.')],
      [['temizle', 'clear'], () => { out.textContent = ''; return ''; }],
    ];
    const run = raw => {
      const text = raw.trim();
      if (!text) return;
      past.push(text); pos = past.length;
      line(text, 'cmd');
      const key = text.split(/\s+/)[0].toLocaleLowerCase('tr-TR'), alt = text.split(/\s+/)[0].toLowerCase();
      const hit = CMDS.find(([names]) => names.includes(key) || names.includes(alt));
      const res = hit ? hit[1](text.split(/\s+/).slice(1)) : `${text.slice(0, 40)}: ${T('böyle bir komut yok. "yardım" yaz.')}`;
      if (res) line(res);
    };
    form.addEventListener('submit', e => { e.preventDefault(); run(input.value); input.value = ''; });
    input.addEventListener('keydown', e => {
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();
      pos = Math.max(0, Math.min(past.length, pos + (e.key === 'ArrowUp' ? -1 : 1)));
      input.value = past[pos] || '';
    });
    document.querySelectorAll('[data-cmd]').forEach(b => b.addEventListener('click', () => run(b.dataset.cmd)));
  }

  /* ── 2. Pasaport ── */
  const trip = $('#gezi'), stamps = [...document.querySelectorAll('.stamp[data-i]')];
  if (trip && stamps.length) {
    const sync = () => {
      const r = trip.getBoundingClientRect();
      const p = Math.min(.999, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
      const on = Math.floor(p * stamps.length);
      stamps.forEach((s, i) => s.classList.toggle('on', i === on));
    };
    addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
    sync();
  }

  /* ── 3. Kalkış panosu ── */
  const board = $('#board');
  if (board && !still) {
    const ABC = 'ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ0123456789';
    const flap = el => {
      const text = el.dataset.t ||= el.textContent, L = [...text];
      let f = 0;
      clearInterval(el.timer);
      el.setAttribute('aria-label', text);
      el.timer = setInterval(() => {
        f++;
        el.textContent = L.map((c, i) => (f > 5 + i * 2 || /[\s–?]/.test(c) ? c : ABC[(f * 7 + i * 11) % ABC.length])).join('');
        if (f > 6 + L.length * 2) { clearInterval(el.timer); el.textContent = text; }
      }, 42);
    };
    new IntersectionObserver(([e]) => { if (e.isIntersecting) board.querySelectorAll('[data-flap]').forEach((el, i) => setTimeout(flap, i * 90, el)); }, { threshold: .4 }).observe(board);
  }

  /* ── 4. Yaka kartları ── */
  if (!still && matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.pass').forEach(p => {
      p.addEventListener('pointermove', e => {
        const r = p.getBoundingClientRect();
        p.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - .5) * -14}deg`);
        p.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * 22}deg`);
      });
      p.addEventListener('pointerleave', () => { p.style.removeProperty('--rx'); p.style.removeProperty('--ry'); });
    });
  }

  /* Durak çubuğu: hangi duraktayız */
  const rail = [...document.querySelectorAll('.rail a')], marks = [...document.querySelectorAll('[data-stop]')];
  if (rail.length) {
    const sync = () => {
      const now = marks.filter(m => m.getBoundingClientRect().top < innerHeight * .5).pop()?.dataset.stop;
      rail.forEach(a => a.classList.toggle('on', a.dataset.for === now));
      rail[0].parentElement.classList.toggle('off', now === 'hero' || document.querySelector('.ground').getBoundingClientRect().top < innerHeight * .4);
    };
    addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
    sync();
  }

  /* Durak metinleri menünün altına girmeden solar */
  const fades = [...document.querySelectorAll('.stop .panel')];
  const fade = () => fades.forEach(p => {
    const r = p.getBoundingClientRect(), y = Math.max(r.top, r.bottom - innerHeight * .72);
    if (r.bottom > -200 && r.top < innerHeight) p.style.opacity = Math.min(1, Math.max(0, (y + 50) / 110)).toFixed(3);
  });
  addEventListener('scroll', () => requestAnimationFrame(fade), { passive: true });
  fade();

  /* Tasarım değiştirici: bulunduğun bölümde kal */
  document.querySelectorAll('.switch a').forEach(a => a.addEventListener('click', () => {
    const here = [...document.querySelectorAll('section[id]')].filter(s => s.getBoundingClientRect().top < innerHeight * .4).pop();
    if (here && here.id !== 'hero') a.href = a.href.split('#')[0] + '#' + here.id;
  }));
})();
