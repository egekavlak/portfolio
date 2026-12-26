/**
 * page.js — PHP alt sayfaları (proje, blog) için küçük betik
 * Tema düğmesi, mobil menü, görsel galerisi.
 */
(() => {
  const root = document.documentElement;
  const themeBtn = document.getElementById('theme-toggle');
  themeBtn?.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    document.cookie = `theme=${next}; expires=${new Date(Date.now() + 365 * 864e5).toUTCString()}; path=/; SameSite=Lax`;
    themeBtn.innerHTML = `<i class="fa-solid fa-${next === 'dark' ? 'sun' : 'moon'}"></i>`;
  });

  // Mobil menü ve hızlı arama: js/nav.js

  // Ekran görüntüsü olmayan projede ana sayfadaki görsel kullanılır (js/visuals.js)
  document.querySelectorAll('[data-visual]').forEach(el => {
    const v = window.Visuals?.pick({ title: el.dataset.visual });
    if (!v) return;
    const box = el.parentElement;
    box.style.cssText = `background:${v.bg};color:${v.fg};--c:${v.bg};--f:${v.fg}`;
    box.classList.add('vis', `vis-${v.key}`);
    if (v.key !== 'big') el.removeAttribute('aria-hidden');
    el.innerHTML = v.html;
    window.Visuals.wire(el);
  });

  // Galeri: küçük resme tıklayınca büyük görsel değişir
  const main = document.getElementById('gallery-main');
  document.querySelectorAll('[data-shot]').forEach(btn => btn.addEventListener('click', () => {
    main.src = btn.dataset.shot;
    document.querySelectorAll('[data-shot]').forEach(b => b.classList.toggle('on', b === btn));
  }));

  // Yazı içi bağlantıyı kopyala
  document.querySelectorAll('[data-copy-link]').forEach(b => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(location.href); b.textContent = 'Bağlantı kopyalandı'; } catch { /* sessizce geç */ }
  }));
})();
