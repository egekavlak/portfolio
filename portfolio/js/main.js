/**
 * PORTFOLIO — main.js
 * Tüm client-side etkileşimler
 * Author: Ad Soyad
 */

/* ══════════════════════════════════════════════
   1. TEMA (Dark / Light Mode) + Cookie
══════════════════════════════════════════════ */
const themeBtn = document.getElementById('theme-toggle');
const body     = document.body;

// Cookie yardımcıları
function setCookie(name, value, days = 365) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${value}; expires=${expires}; path=/; SameSite=Lax`;
}
function getCookie(name) {
  return document.cookie.split('; ').reduce((acc, part) => {
    const [k, v] = part.split('=');
    return k === name ? v : acc;
  }, null);
}

// Kayıtlı temayı uygula
const savedTheme = getCookie('theme');
if (savedTheme === 'light') {
  body.classList.replace('dark-mode', 'light-mode');
  themeBtn.textContent = '☀️';
}

themeBtn.addEventListener('click', () => {
  if (body.classList.contains('dark-mode')) {
    body.classList.replace('dark-mode', 'light-mode');
    themeBtn.textContent = '☀️';
    setCookie('theme', 'light');
  } else {
    body.classList.replace('light-mode', 'dark-mode');
    themeBtn.textContent = '🌙';
    setCookie('theme', 'dark');
  }
});

/* ══════════════════════════════════════════════
   2. NAV — Scroll & Active Link & Hamburger
══════════════════════════════════════════════ */
const navbar    = document.getElementById('navbar');
const hamburger = document.getElementById('hamburger');
const navLinks  = document.getElementById('nav-links');

window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
  highlightActiveSection();
}, { passive: true });

hamburger.addEventListener('click', () => {
  hamburger.classList.toggle('open');
  navLinks.classList.toggle('open');
});

// Aktif section'a göre nav linkini vurgula
function highlightActiveSection() {
  const sections = document.querySelectorAll('section[id]');
  const scrollY  = window.scrollY + 120;
  sections.forEach(sec => {
    const top    = sec.offsetTop;
    const height = sec.offsetHeight;
    const link   = document.querySelector(`.nav-links a[href="#${sec.id}"]`);
    if (link) link.classList.toggle('active', scrollY >= top && scrollY < top + height);
  });
}

/* ══════════════════════════════════════════════
   3. TYPED EFFECT (Hero başlık)
══════════════════════════════════════════════ */
const typedEl = document.getElementById('typed');
const words   = ['Full-Stack Developer.', 'Web Tasarımcı.', 'Problem Çözücü.'];
let wIdx = 0, cIdx = 0, deleting = false;

function typeEffect() {
  const word    = words[wIdx];
  const speed   = deleting ? 60 : 110;
  typedEl.textContent = deleting ? word.substring(0, cIdx--) : word.substring(0, cIdx++);

  if (!deleting && cIdx === word.length + 1) {
    setTimeout(() => { deleting = true; typeEffect(); }, 1800);
    return;
  }
  if (deleting && cIdx === -1) {
    deleting = false;
    cIdx = 0;
    wIdx = (wIdx + 1) % words.length;
  }
  setTimeout(typeEffect, speed);
}
typeEffect();

/* ══════════════════════════════════════════════
   4. SCROLL REVEAL
══════════════════════════════════════════════ */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const delay = entry.target.dataset.delay || 0;
      setTimeout(() => entry.target.classList.add('visible'), delay * 1000);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

/* ══════════════════════════════════════════════
   5. COUNTER ANİMASYONU (Stat kartlar)
══════════════════════════════════════════════ */
const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.querySelectorAll('[data-count]').forEach(el => {
        const target = +el.dataset.count;
        let current  = 0;
        const step   = Math.ceil(target / 50);
        const timer  = setInterval(() => {
          current = Math.min(current + step, target);
          el.textContent = current + (el.dataset.suffix || '');
          if (current >= target) clearInterval(timer);
        }, 30);
      });
      counterObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.4 });

const statsEl = document.querySelector('.about-stats');
if (statsEl) counterObserver.observe(statsEl);

/* ══════════════════════════════════════════════
   6. SKILL BAR ANİMASYONU
══════════════════════════════════════════════ */
const skillObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.querySelectorAll('.skill-fill').forEach(bar => bar.classList.add('animated'));
      skillObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.2 });

const skillsGrid = document.querySelector('.skills-grid');
if (skillsGrid) skillObserver.observe(skillsGrid);

/* ══════════════════════════════════════════════
   7. IMAGE SLIDER (Tech Stack)
══════════════════════════════════════════════ */
const slider     = document.getElementById('tech-slider');
const dotsWrap   = document.getElementById('slider-dots');
const slides     = slider ? slider.querySelectorAll('.slide') : [];
let currentSlide = 0;
let sliderTimer;

function buildDots() {
  slides.forEach((_, i) => {
    const d = document.createElement('div');
    d.className = 'dot' + (i === 0 ? ' active' : '');
    d.addEventListener('click', () => goToSlide(i));
    dotsWrap.appendChild(d);
  });
}

function goToSlide(idx) {
  slides[currentSlide].classList.remove('active');
  dotsWrap.children[currentSlide].classList.remove('active');
  currentSlide = (idx + slides.length) % slides.length;
  slides[currentSlide].classList.add('active');
  dotsWrap.children[currentSlide].classList.add('active');
  resetTimer();
}

function resetTimer() {
  clearInterval(sliderTimer);
  sliderTimer = setInterval(() => goToSlide(currentSlide + 1), 4000);
}

if (slides.length) {
  buildDots();
  document.getElementById('slide-prev').addEventListener('click', () => goToSlide(currentSlide - 1));
  document.getElementById('slide-next').addEventListener('click', () => goToSlide(currentSlide + 1));
  resetTimer();
}

/* ══════════════════════════════════════════════
   8. PROJELERİ AJAX İLE YÜKLE (PHP'den)
══════════════════════════════════════════════ */
const projectsContainer = document.getElementById('projects-container');

async function loadProjects(filter = 'all') {
  projectsContainer.innerHTML = `
    <div class="loading-spinner">
      <div class="spinner"></div>
      <p>Projeler yükleniyor...</p>
    </div>`;

  try {
    const url = filter === 'all'
      ? 'php/get_projects.php'
      : `php/get_projects.php?category=${encodeURIComponent(filter)}`;

    const res  = await fetch(url);
    const data = await res.json();

    if (data.success && data.projects.length > 0) {
      renderProjects(data.projects);
    } else {
      projectsContainer.innerHTML = '<p style="color:var(--muted);grid-column:1/-1;text-align:center;padding:2rem">Henüz proje yok.</p>';
    }
  } catch (err) {
    // PHP yoksa demo verileri göster
    renderProjects(demoProjects(filter));
  }
}

function renderProjects(projects) {
  projectsContainer.innerHTML = projects.map(p => `
    <div class="project-card" data-category="${p.category}">
      <div class="project-thumb">${p.emoji || '🖥️'}</div>
      <div class="project-body">
        <div class="project-tags">
          ${p.tags.split(',').map(t => `<span class="tag">${t.trim()}</span>`).join('')}
        </div>
        <div class="project-title">${escHtml(p.title)}</div>
        <div class="project-desc">${escHtml(p.description)}</div>
        <div class="project-links">
          ${p.demo_url  ? `<a href="${p.demo_url}"  target="_blank" class="project-link">Demo →</a>` : ''}
          ${p.github_url ? `<a href="${p.github_url}" target="_blank" class="project-link">GitHub →</a>` : ''}
        </div>
      </div>
    </div>`).join('');
}

function demoProjects(filter) {
  const all = [
    { title: 'E-Ticaret Sitesi',      category: 'fullstack', tags: 'PHP, MySQL, JS', description: 'Ürün yönetimi, sepet ve sipariş sistemi içeren tam fonksiyonel e-ticaret platformu.', emoji: '🛒', demo_url: '#', github_url: '#' },
    { title: 'Portfolyo (Bu Site)',    category: 'fullstack', tags: 'HTML, CSS, JS, PHP', description: 'AJAX, session, MySQL entegrasyonlu kişisel portfolyo sitesi.', emoji: '💼', demo_url: '#', github_url: '#' },
    { title: 'Not Alma Uygulaması',   category: 'frontend',  tags: 'HTML, CSS, JS',  description: 'localStorage kullanan hızlı not alma ve düzenleme uygulaması.', emoji: '📝', demo_url: '#', github_url: '#' },
    { title: 'Kullanıcı Paneli',      category: 'php',       tags: 'PHP, MySQL',     description: 'Session tabanlı güvenli giriş, kullanıcı CRUD yönetimi.', emoji: '🔐', demo_url: '#', github_url: '#' },
    { title: 'Hava Durumu',           category: 'frontend',  tags: 'JS, Fetch API',  description: 'Açık kaynak API ile anlık hava durumu verisi gösteren uygulama.', emoji: '🌤️', demo_url: '#', github_url: '#' },
    { title: 'Blog Sistemi',          category: 'php',       tags: 'PHP, MySQL, CSS','description': 'Admin panelli, kategori ve yorum desteğine sahip dinamik blog.', emoji: '✍️', demo_url: '#', github_url: '#' },
  ];
  return filter === 'all' ? all : all.filter(p => p.category === filter);
}

function escHtml(str) {
  return String(str).replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
}

// Filter butonları
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    loadProjects(btn.dataset.filter);
  });
});

// Sayfa açıldığında projeleri yükle
loadProjects();

/* ══════════════════════════════════════════════
   9. FORM VALİDASYON + AJAX GÖNDERME
══════════════════════════════════════════════ */
const contactForm = document.getElementById('contact-form');

function showError(id, msg) {
  const el = document.getElementById(id);
  if (el) { el.textContent = msg; el.previousElementSibling?.classList.add('error'); }
}
function clearErrors() {
  document.querySelectorAll('.form-error').forEach(e => e.textContent = '');
  document.querySelectorAll('.error').forEach(e => e.classList.remove('error'));
  const status = document.getElementById('form-status');
  status.className = '';
  status.textContent = '';
  status.style.display = 'none';
}

function validateForm(data) {
  let valid = true;
  if (!data.name.trim() || data.name.trim().length < 2) {
    showError('err-name', 'Ad en az 2 karakter olmalıdır.'); valid = false;
  }
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRe.test(data.email.trim())) {
    showError('err-email', 'Geçerli bir e-posta adresi girin.'); valid = false;
  }
  if (!data.subject.trim() || data.subject.trim().length < 3) {
    showError('err-subject', 'Konu en az 3 karakter olmalıdır.'); valid = false;
  }
  if (!data.message.trim() || data.message.trim().length < 10) {
    showError('err-message', 'Mesaj en az 10 karakter olmalıdır.'); valid = false;
  }
  return valid;
}

if (contactForm) {
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();

    const formData = {
      name:    document.getElementById('fname').value,
      email:   document.getElementById('femail').value,
      subject: document.getElementById('fsubject').value,
      message: document.getElementById('fmessage').value,
    };

    if (!validateForm(formData)) return;

    const btn      = document.getElementById('send-btn');
    const btnText  = btn.querySelector('.btn-text');
    const btnLoad  = btn.querySelector('.btn-loader');
    btn.disabled   = true;
    btnText.style.display = 'none';
    btnLoad.style.display = 'inline';

    const status = document.getElementById('form-status');

    try {
      const res  = await fetch('php/send_message.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await res.json();

      if (data.success) {
        status.className   = 'success';
        status.textContent = '✅ Mesajın alındı! En kısa sürede geri döneceğim.';
        status.style.display = 'block';
        contactForm.reset();
      } else {
        throw new Error(data.message || 'Sunucu hatası');
      }
    } catch (err) {
      status.className   = 'error';
      status.textContent = '❌ Gönderim başarısız: ' + err.message;
      status.style.display = 'block';
    } finally {
      btn.disabled = false;
      btnText.style.display = 'inline';
      btnLoad.style.display = 'none';
    }
  });
}

/* ══════════════════════════════════════════════
   10. YIL & GENEL
══════════════════════════════════════════════ */
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();
