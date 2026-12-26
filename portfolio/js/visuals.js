/**
 * visuals.js — öne çıkan projelerin yanındaki görseller
 * Visuals.pick(proje) → { key, bg, fg, html }   (başlığa göre; tanımadığı projeye dev baş harf çizer)
 * Visuals.wire(kapsayıcı) → görsellerin içindeki düğmeleri çalıştırır
 */
window.Visuals = (() => {
  const EN = window.LANG === 'en';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hex = (s, seed) => [...s].slice(0, 13).map((c, i) => ((c.codePointAt(0) * 31 + seed * 57 + i * 91) % 256).toString(16).padStart(2, '0')).join(' ');

  /* ── eventAS: canlı siteden alınmış ekranlar ── */
  const eventas = () => `<div class="v-ev">
      <div class="v-web"><span></span><img src="img/isler/eventas-web.webp" width="1400" height="875" alt="${EN ? 'eventAS website home page' : 'eventAS sitesinin ana sayfası'}" loading="lazy"></div>
      <div class="v-tel"><img src="img/isler/eventas-mobil.webp" width="640" height="1385" alt="${EN ? 'eventAS on a phone' : 'eventAS sitesinin telefondaki görünümü'}" loading="lazy"></div>
    </div>`;

  /* ── MITM: araya girince mesajın değişmesi ── */
  const mitm = () => {
    const a = EN ? 'target: Kadıköy' : 'hedef: Kadıköy';
    return `<div class="v-mitm" data-on="0">
      <div class="v-row"><b>${EN ? 'Device A sends' : 'A cihazı gönderir'}</b><code>${a}</code></div>
      <div class="v-wire"><i></i><i></i><i></i><i></i><span class="v-m">${EN ? 'Attacker' : 'Saldırgan'}</span></div>
      <div class="v-row v-mid"><b>${EN ? 'On the network' : 'Ağda görünen'}</b><code>${hex(a, 3)}</code></div>
      <div class="v-row"><b>${EN ? 'Device B receives' : 'B cihazı alır'}</b><code class="v-got">${a}</code></div>
      <button type="button" class="v-btn">${EN ? 'Step in the middle' : 'Araya gir'}</button>
    </div>`;
  };

  /* ── Spoiler: hangi kelimeye ne kadar baktığı (temsili) ── */
  const REV = [
    { t: 'I never expected the detective to be the killer, great twist, 8/10', w: [.05, .2, .35, .1, .8, .2, .3, .1, 1, .25, .7, .5], s: 1, r: 8 },
    { t: 'Beautiful camera work and a strong cast, a bit slow in the middle, 7/10', w: [.4, .3, .25, .05, .05, .45, .35, .05, .1, .55, .05, .05, .15, .6], s: 0, r: 7 },
  ];
  const spoilerBody = i => {
    const v = REV[i];
    return `<p class="v-rev">${v.t.split(' ').map((x, n) => `<span style="--w:${v.w[n] ?? 0}">${x}</span>`).join(' ')}</p>
      <div class="v-out"><div><small>Spoiler</small><b>${v.s ? (EN ? 'Yes' : 'Var') : (EN ? 'No' : 'Yok')}</b></div><div><small>${EN ? 'Predicted rating' : 'Tahmin edilen puan'}</small><b>${v.r}</b></div></div>`;
  };
  const spoiler = () => `<div class="v-nlp"><div class="v-body">${spoilerBody(0)}</div><button type="button" class="v-btn" data-i="0">${EN ? 'Try another review' : 'Başka yorum dene'}</button><small class="v-note">${EN ? 'Illustration of the attention analysis, not a live model.' : 'Attention analizinin temsili gösterimi, canlı model değil.'}</small></div>`;

  /* ── Kapıcı: pencereye bas, ipucunu gör ── */
  const kapici = () => {
    const clue = EN ? ['Trash', 'Mail', 'Doorbell', 'Dues ledger'] : ['Çöp', 'Posta', 'Zil sesi', 'Aidat defteri'];
    const ic = ['fa-trash-can', 'fa-envelope', 'fa-bell', 'fa-book'], lit = [1, 6, 8];
    return `<div class="v-apt"><div class="v-wins">${Array.from({ length: 12 }, (_, i) => `<button type="button" aria-pressed="${lit.includes(i)}" aria-label="${EN ? 'Flat' : 'Daire'} ${12 - i}: ${clue[i % 4]}"><i class="fa-solid ${ic[i % 4]}"></i><span>${clue[i % 4]}</span></button>`).join('')}</div><div class="v-door"><i></i></div></div>`;
  };

  /* ── Hava: üç kaynak, tek eğri (temsili) ── */
  const hava = () => {
    const f = [x => 62 + 26 * Math.sin(x * 5.2 + .2) + 7 * Math.sin(x * 15), x => 70 + 30 * Math.sin(x * 5.2 + .55) - 6 * Math.sin(x * 11), x => 54 + 22 * Math.sin(x * 5.2 - .2) + 9 * Math.sin(x * 9 + 2)];
    const path = g => Array.from({ length: 61 }, (_, i) => `${i ? 'L' : 'M'}${(i / 60 * 400).toFixed(1)} ${g(i / 60).toFixed(1)}`).join('');
    const names = ['Open-Meteo', 'MET Norway', 'wttr.in'];
    return `<div class="v-sky"><svg viewBox="0 0 400 124" preserveAspectRatio="none" aria-hidden="true">${f.map(g => `<path d="${path(g)}" class="v-src"/>`).join('')}<path d="${path(x => (f[0](x) * .4 + f[1](x) * .35 + f[2](x) * .25))}" class="v-mix"/></svg>
      <ul>${names.map(n => `<li>${n}</li>`).join('')}<li class="v-sum">${EN ? 'Weighted blend' : 'Ağırlıklı ortalama'}</li></ul></div>`;
  };

  const big = p => `<div class="v-big" aria-hidden="true">${esc([...String(p.title || '?').trim()][0].toLocaleUpperCase('tr-TR'))}</div>`;
  const LIST = [
    ['eventas', ['eventas'], '#ff4a17', '#191c2c', eventas],
    ['mitm', ['mitm'], '#0d1c1b', '#e9fff6', mitm],
    ['nlp', ['spoiler'], '#f4b6c2', '#191c2c', spoiler],
    ['apt', ['kapici'], '#43203a', '#ffe9d2', kapici],
    ['sky', ['hava'], '#a9d8f2', '#191c2c', hava],
  ];
  const SPARE = [['#ffb52e', '#191c2c'], ['#157f78', '#ffffff'], ['#22386b', '#ffffff'], ['#e6dcc8', '#191c2c']];

  return {
    pick(p, i = 0) {
      const t = String(p.title || '').toLocaleLowerCase('tr-TR').replace(/ı/g, 'i'), hit = LIST.find(([, words]) => words.some(w => t.includes(w)));
      const [bg, fg] = hit ? [hit[2], hit[3]] : SPARE[i % SPARE.length];
      const cover = p.cover ? `<img class="v-cover" src="${esc(p.cover)}" alt="${esc(p.title)}" loading="lazy">` : '';
      return { key: hit ? hit[0] : 'big', bg, fg, html: hit ? hit[4]() : cover || big(p) };
    },
    wire(root) {
      root.querySelectorAll('.v-mitm .v-btn').forEach(b => b.addEventListener('click', () => {
        const box = b.closest('.v-mitm'), on = box.dataset.on !== '1';
        box.dataset.on = on ? '1' : '0';
        box.querySelector('.v-got').textContent = on ? (EN ? 'target: Beşiktaş' : 'hedef: Beşiktaş') : (EN ? 'target: Kadıköy' : 'hedef: Kadıköy');
        b.textContent = on ? (EN ? 'Step back' : 'Aradan çekil') : (EN ? 'Step in the middle' : 'Araya gir');
      }));
      root.querySelectorAll('.v-nlp .v-btn').forEach(b => b.addEventListener('click', () => {
        const i = (+b.dataset.i + 1) % REV.length; b.dataset.i = i;
        b.closest('.v-nlp').querySelector('.v-body').innerHTML = spoilerBody(i);
      }));
      root.querySelectorAll('.v-wins button').forEach(b => b.addEventListener('click', () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true')));
    },
  };
})();
