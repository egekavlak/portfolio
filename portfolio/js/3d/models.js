/**
 * models.js — sahnedeki bütün modeller (dışarıdan dosya yüklenmez)
 *
 * Her fonksiyon bir bağlam alır (kit.js: onPlanet / onFloor); böylece aynı masa
 * hem gezegenin üstünde hem de dev harfin rafında durabilir.
 * lamps: gece yanan ışıklar. Her biri fn(güç 0–1) biçiminde çağrılır.
 */
import * as THREE from '../vendor/three.min.js';
import { Kit, C, TAU, screen, glow, letters } from './kit.js';

export const lamps = [];
export const live = { hype: 0 };           // kalabalığın coşkusu (konfetiyle artar)
const EN = window.LANG === 'en';
const PI = Math.PI;

/** Kelimeyi düz zeminde kurar (tabela, levha) */
function word(k, text, size, depth, color, [x, y, z] = [0, 0, 0], rot) {
  const { width, list } = letters(text, depth, .02);
  for (const l of list) { l.geo.scale(size, size, size); k.add(l.geo, color, [x + (l.x - width / 2) * size, y, z], rot); }
}
/** Işık + hale; gece açılır */
function lamp(parent, color, pos, size, power = 0, reach = 2.4) {
  const g = glow(color, size); g.position.set(...pos); parent.add(g);
  let p = null;
  if (power) { p = new THREE.PointLight(color, 0, reach, 1.6); p.position.set(...pos); parent.add(p); }
  const set = (k, flick = 1) => { g.material.opacity = k * .9 * flick; if (p) p.intensity = power * k * flick; };
  lamps.push(set);
  return set;
}

/* ══════════ KOD ══════════ */
const CODE = [
  ['const', ' ege', ' = {'], ['', "  şehir: ", "'İstanbul',"], ['', '  üretir: ', "['mobil', 'web', 'yz'],"], ['', '', '};'], ['', '', ''],
  ['while', ' (merak)', ' {'], ['  await', ' kodla', '(fikir);'], ['  if', ' (bilet)', ' gez();'], ['  ', 'etkinlik', '.kur();'], ['', '', '}'], ['', '', ''],
  ['export', ' default', ' ege;'], ['', '', ''],
];
export function codeScreen(w, h, px = 768) {
  return screen(w, h, px, (x, W, H, t) => {
    const u = W / 768;
    x.fillStyle = '#10131f'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#191d2e'; x.fillRect(0, 0, W, 44 * u); x.fillRect(0, 0, 58 * u, H);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc((86 + i * 24) * u, 22 * u, 7 * u, 0, 7); x.fill(); });
    x.save(); x.beginPath(); x.rect(58 * u, 44 * u, W, H); x.clip();
    x.font = `600 ${27 * u}px "JetBrains Mono", Menlo, monospace`;
    const lh = 42 * u, off = (t * 24 * u) % (CODE.length * lh);
    for (let i = 0; i < CODE.length * 2; i++) {
      const y = 86 * u + i * lh - off, [a, b, c] = CODE[i % CODE.length];
      if (y < 20 * u || y > H + 40 * u) continue;
      let cx = 128 * u;
      x.fillStyle = '#4a5178'; x.fillText(String(i % CODE.length + 1).padStart(2, ' '), 74 * u, y);
      for (const [s, col] of [[a, '#ff7a4d'], [b, '#8fc7ff'], [c, /'/.test(c) ? '#ffcf70' : '#e6e9f5']]) { x.fillStyle = col; x.fillText(s, cx, y); cx += x.measureText(s).width; }
    }
    x.restore();
  });
}
function graphScreen(w, h) {
  return screen(w, h, 384, (x, W, H, t) => {
    x.fillStyle = '#0f1a1a'; x.fillRect(0, 0, W, H);
    x.lineWidth = 5; x.lineJoin = 'round';
    [['#2fd3b5', 0], ['#ff7a4d', 2.1]].forEach(([c, o]) => { x.strokeStyle = c; x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(i / 40 * W, H * .55 - Math.sin(i * .33 + t * 1.4 + o) * H * .16 - Math.sin(i * .9 + o) * H * .06); x.stroke(); });
    x.fillStyle = '#2fd3b5'; x.font = '700 26px "JetBrains Mono", Menlo, monospace'; x.fillText('$ git push', 18, H - 20);
  });
}
export function desk(c, active = () => true, shelf = false) {
  const { k, P } = c;
  P(0, .06);
  if (!shelf) k.cyl(.86, .86, .012, C.orange, [0, -.012, .12], 56).cyl(.72, .72, .012, C.bone, [0, -.009, .12], 56);       // halı
  k.box(1.52, .045, .7, C.walnut, [0, .42, 0], undefined, .012);
  k.use('metal');
  for (const s of [-1, 1]) for (const z of [-.27, .27]) k.cyl(.014, .011, .43, C.coal, [s * .68, -.01, z], 10, [0, 0, s * .06]);
  k.use('solid').box(.3, .3, .5, C.white, [.5, .1, -.02], undefined, .016);
  for (const y of [.13, .22, .31]) k.box(.27, .072, .012, '#e9e5da', [.5, y, .232]).box(.07, .01, .014, C.orange, [.5, y + .034, .242]);
  // monitör
  k.use('gloss').box(1.0, .6, .035, C.ink, [-.14, .58, -.2], undefined, .016);
  k.use('metal').box(.07, .16, .03, C.steel, [-.14, .465, -.225]).cyl(.13, .14, .014, C.steel, [-.14, .465, -.2], 32);
  // altlık, klavye, fare
  k.use('solid').box(.96, .006, .3, C.coal, [-.12, .465, .14]);
  k.use('gloss').box(.52, .022, .18, C.silver, [-.2, .47, .14], undefined, .008);
  k.use('solid');
  for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) {
    if (r === 3 && i > 2 && i < 9) continue;
    k.box(.034, .016, .034, (r === 0 && i === 0) || (r === 1 && i === 11) ? C.orange : (i + r * 5) % 11 === 0 ? C.teal : C.white, [-.42 + i * .04, .488, .08 + r * .04], [.06, 0, 0]);
  }
  k.box(.23, .016, .034, C.white, [-.2, .488, .2], [.06, 0, 0]);
  k.use('gloss').ball(.045, C.white, [.2, .478, .14], [.75, .5, 1.15]);
  // laptop
  k.use('metal').box(.36, .014, .25, C.silver, [.52, .465, .14], [0, -.32, 0], .006);
  // kupa, kitaplar, kulaklık
  k.use('gloss').cyl(.042, .036, .095, C.orange, [-.62, .465, .2], 24).ring(.028, .007, C.orange, [-.668, .515, .2]);
  k.use('solid').cyl(.036, .036, .003, '#3b2014', [-.62, .556, .2], 20);
  k.box(.24, .035, .17, C.teal, [-.58, .465, -.14], [0, .2, 0]).box(.22, .03, .16, C.amber, [-.585, .5, -.14], [0, .05, 0]).box(.2, .04, .15, C.bone, [-.58, .53, -.14], [0, .3, 0]);
  k.use('gloss').ring(.055, .008, C.ink, [-.58, .62, -.14], [0, .3, 0], PI).ball(.028, C.orange, [-.632, .612, -.124], [.6, 1, 1]).ball(.028, C.orange, [-.528, .612, -.156], [.6, 1, 1]);
  // masa lambası
  k.use('metal').cyl(.06, .066, .014, C.ink, [.68, .465, -.2], 28).cyl(.007, .007, .34, C.ink, [.65, .47, -.2], 10, [0, 0, .18]).cyl(.007, .007, .26, C.ink, [.52, .79, -.17], 10, [0, 0, 1.15]);
  k.use('gloss').cyl(.03, .075, .1, C.amber, [.395, .79, -.155], 28, [0, 0, -.35]);
  k.use('bulb').ball(.026, '#fff1c9', [.376, .782, -.152]).use('solid');
  // sandalye
  P(-.16, .62, PI - .35);
  k.box(.32, .05, .3, C.coal, [0, .23, 0], undefined, .022).box(.3, .34, .04, C.coal, [0, .32, -.15], [-.14, 0, 0], .018).use('metal').cyl(.018, .018, .18, C.steel, [0, .05, 0], 12);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; k.box(.16, .018, .026, C.steel, [Math.cos(a) * .08, .035, Math.sin(a) * .08], [0, -a, 0]).ball(.018, C.ink, [Math.cos(a) * .16, .014, Math.sin(a) * .16]); }
  k.use('solid');
  // sırt çantası: yolculuk hep masanın yanında
  shelf ? P(.62, .46, -.5) : P(.98, .34, -.5);
  k.box(.24, .3, .15, C.orange, [0, 0, 0], [-.08, 0, 0], .05).box(.18, .13, .06, '#d93f13', [0, .02, .085], [-.08, 0, 0], .024).box(.2, .012, .012, C.ink, [0, .2, .078]).cyl(.045, .045, .27, C.teal, [0, .315, -.01], 18, [0, 0, PI / 2]).ring(.03, .006, C.ink, [0, .33, -.02]);
  // bitki
  shelf ? P(-.68, .5, 0, .8) : P(-1.02, -.02);
  k.use('gloss').cyl(.12, .09, .17, C.white, [0, -.01, 0], 28).use('solid').cyl(.108, .108, .01, '#3a2a1e', [0, .15, 0], 24);
  for (let i = 0; i < 11; i++) { const a = i * 2.4, h = .24 + (i % 4) * .09, r = .06 + (i % 3) * .045; k.rope([[0, .15, 0], [Math.cos(a) * r * .5, h * .7, Math.sin(a) * r * .5], [Math.cos(a) * r, h, Math.sin(a) * r]], .005, C.leaf3, 8).ball(.075, i % 2 ? C.leaf : C.leaf2, [Math.cos(a) * (r + .045), h + .02, Math.sin(a) * (r + .045)], [1, .12, .72], [0, -a, .5]); }
  k.build(c.parent);

  const code = codeScreen(.96, .545), g = c.group(0, .06);
  code.mesh.position.set(-.14, .885, -.181); g.add(code.mesh);
  const lap = graphScreen(.33, .21), lid = new THREE.Group();
  const back = new Kit().free().use('metal').box(.36, .24, .01, C.silver, [0, 0, -.006], undefined, .004).build(new THREE.Group());
  lap.mesh.position.set(0, .12, .001); lid.add(back, lap.mesh);
  lid.position.set(.56, .476, .022); lid.rotation.set(0, -.32, 0); lid.children.forEach(o => { o.rotation.x = -.25; }); g.add(lid);
  let last = 0;
  c.anim(t => { if (t - last > .05 && active()) { last = t; code.paint(t); lap.paint(t); } });
  lamp(g, '#ffc46b', [.36, .74, -.14], .9, 1.5, 2.2);
  lamp(g, '#7fb4ff', [-.14, .9, .05], 1.7, .7, 1.8);
  // kahvenin buharı
  const puffs = [0, 1, 2].map(i => { const s = glow('#ffffff', .1); s.material.blending = THREE.NormalBlending ?? 1; g.add(s); return [s, i / 3]; });
  c.anim(t => puffs.forEach(([s, o]) => { const p = (t * .28 + o) % 1; s.position.set(-.62 + Math.sin(p * 6 + o * 9) * .018, .58 + p * .22, .2); s.material.opacity = Math.sin(p * PI) * .28; s.scale.setScalar(.06 + p * .1); }));
}

/* ══════════ İSTANBUL ══════════ */
export function galata({ k, P }, x = 0, z = 0, s = 1) {
  P(x, z, 0, s);
  k.lathe([[0, -.05], [.235, -.05], [.225, .02], [.205, .1], [.198, .62], [.21, .65], [.235, .69], [.238, .72], [0, .72]], C.stone);
  for (const y of [.16, .3, .44, .58]) k.lathe([[.2, y], [.209, y + .006], [.2, y + .012]], C.stone2);
  k.lathe([[0, .72], [.178, .72], [.176, .9], [.205, .925], [.205, .94], [0, .94]], C.stone);
  k.use('metal').ring(.228, .004, C.ink, [0, .775, 0], [PI / 2, 0, 0]);
  for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; k.box(.005, .055, .005, C.ink, [Math.sin(a) * .228, .72, Math.cos(a) * .228]); }
  k.use('solid').lathe([[.226, .925], [.2, .955], [.115, 1.16], [.03, 1.33], [0, 1.36]], C.lead);
  k.use('metal').cyl(.004, .006, .13, C.amber, [0, 1.35, 0], 8).ball(.014, C.amber, [0, 1.4, 0]).use('solid');
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, sx = Math.sin(a), cz = Math.cos(a); k.box(.044, .1, .02, C.stone2, [sx * .174, .765, cz * .174], [0, a, 0]).use('window').box(.03, .084, .012, C.sky, [sx * .182, .772, cz * .182], [0, a, 0], .005).use('solid'); }
  [[.12, 0], [.12, 2.2], [.34, .5], [.34, -.5], [.34, 2.7], [.34, -2.7], [.5, 0], [.5, 1.3], [.5, -1.3]].forEach(([y, a]) => { const r = .202, sx = Math.sin(a), cz = Math.cos(a); k.box(.056, .1, .016, C.stone2, [sx * r, y, cz * r], [0, a, 0]).use('window').box(.036, .08, .014, C.sky, [sx * (r + .005), y + .01, cz * (r + .005)], [0, a, 0], .005).use('solid'); });
}
export function house({ k, P }, x, z, w, h, color, turn = 0, d = w) {
  P(x, z, turn);
  k.box(w, h + .06, d, color, [0, -.06, 0], undefined, .008).box(w + .024, .02, d + .024, C.white, [0, h - .01, 0], undefined, .005);
  k.prism(.006, w * .8, w * .42, C.roof, [0, h + .008, 0], 4, [0, PI / 4, 0]);
  const rows = Math.max(1, Math.round((h - .06) / .115)), cols = w > .19 ? 3 : 2;
  for (let f = 0; f < rows; f++) for (let i = 0; i < cols; i++) {
    const wx = (i - (cols - 1) / 2) * (w / cols) * .92, wy = .045 + f * .115;
    if (f === 0 && i === 0) { k.box(.045, .085, .01, C.walnut, [wx, 0, d / 2 + .002]); continue; }
    k.box(.042, .068, .01, C.white, [wx, wy, d / 2]).use('window').box(.03, .054, .008, C.sky, [wx, wy + .007, d / 2 + .004], undefined, .002).use('solid').box(.05, .008, .018, C.white, [wx, wy - .006, d / 2 + .004]);
  }
  for (let f = 0; f < rows; f++) k.box(.01, .064, .04, C.white, [w / 2, .045 + f * .115, 0]).use('window').box(.008, .05, .03, C.sky, [w / 2 + .004, .052 + f * .115, 0], undefined, .002).use('solid');
}
export function mosque({ k, P }, x, z, s = 1) {
  P(x, z, 0, s);
  const half = (r, c, p) => k.add(new THREE.SphereGeometry(r, 32, 14, 0, TAU, 0, PI / 2), c, p);
  k.box(.46, .17, .4, C.stone, [0, -.04, 0]).box(.34, .1, .3, C.stone, [0, .12, 0]).cyl(.135, .14, .05, C.stone2, [0, .21, 0], 28);
  half(.138, C.lead, [0, .255, 0]);
  for (const sx of [-1, 1]) { half(.075, C.lead, [sx * .15, .125, .12]); half(.075, C.lead, [sx * .15, .125, -.12]); }
  half(.095, C.lead, [0, .16, .14]);
  k.use('metal').cyl(.003, .004, .07, C.amber, [0, .39, 0], 6).use('solid');
  for (let i = 0; i < 5; i++) k.use('window').box(.028, .056, .01, C.sky, [-.12 + i * .06, .02, .2], undefined, .003).use('solid');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.cyl(.017, .021, .5, C.white, [sx * .28, -.03, sz * .2], 14).cyl(.028, .02, .018, C.white, [sx * .28, .31, sz * .2], 14).cyl(.013, .015, .1, C.white, [sx * .28, .47, sz * .2], 12).cyl(0, .021, .12, C.lead, [sx * .28, .56, sz * .2], 14);
}
export function tram() {
  const k = new Kit().free();
  k.use('gloss').box(.36, .1, .13, C.orange, [0, .035, 0], undefined, .018).use('solid').box(.355, .085, .125, C.white, [0, .13, 0], undefined, .012).box(.38, .022, .145, C.orange, [0, .213, 0], undefined, .009).box(.2, .018, .09, C.white, [0, .233, 0]);
  for (const x of [-.13, -.065, 0, .065, .13]) k.use('window').box(.046, .056, .132, C.sky, [x, .145, 0], undefined, .004);
  k.box(.362, .054, .09, C.sky, [0, .147, 0], undefined, .004);
  k.use('metal').box(.29, .02, .1, C.ink, [0, .016, 0]).cyl(.003, .003, .15, C.ink, [-.03, .24, 0], 6, [0, 0, .5]);
  k.use('bulb').ball(.012, '#fff3c4', [.184, .085, 0]).ball(.01, '#ff5d3a', [-.183, .085, .03]);
  return k.build(new THREE.Group());
}
export function ferry() {
  const k = new Kit().free();
  k.ball(.1, C.white, [0, .03, 0], [.72, .5, 2.1]).box(.14, .035, .36, C.white, [0, .045, 0], undefined, .014).box(.125, .05, .28, C.white, [0, .08, -.01], undefined, .008).box(.135, .008, .3, C.bone, [0, .13, -.01]).box(.08, .035, .07, C.white, [0, .138, .08], undefined, .006);
  k.box(.148, .01, .4, C.ink, [0, .034, 0]).use('gloss').cyl(.024, .026, .085, C.amber, [0, .138, -.04], 18).cyl(.0245, .0245, .018, C.ink, [0, .205, -.04], 18);
  for (let i = 0; i < 6; i++) k.use('window').box(.128, .024, .03, C.sky, [0, .092, -.12 + i * .044], undefined, .002);
  return k.build(new THREE.Group());
}
export function cat({ k, P }, x, z, turn, y = 0, color = '#d98a3d') {
  P(x, z, turn);
  k.ball(.045, color, [0, y + .045, 0], [.8, 1.1, .85]).ball(.032, color, [0, y + .115, .014]).prism(0, .012, .022, color, [-.017, y + .136, .014], 4).prism(0, .012, .022, color, [.017, y + .136, .014], 4)
    .ball(.018, C.white, [0, y + .055, .034], [.8, 1.3, .6]).rope([[0, y + .01, -.03], [.05, y + .008, -.04], [.075, y + .01, .0], [.06, y + .012, .035]], .008, color, 12)
    .ball(.0045, C.ink, [-.012, y + .12, .044]).ball(.0045, C.ink, [.012, y + .12, .044]);
}
export function gulls(c, x, z, y, n = 4, R = .55) {
  for (let i = 0; i < n; i++) {
    const wing = s => { const k = new Kit().free().ball(.075, C.white, [s * .066, 0, 0], [1, .07, .34]).ball(.02, C.coal, [s * .135, 0, -.005], [1, .12, .6]); return k.build(new THREE.Group()); };
    const L = wing(-1), Rw = wing(1), bird = new THREE.Group();
    bird.add(L, Rw, new Kit().free().ball(.03, C.white, [0, -.004, .01], [.62, .62, 1.7]).ball(.007, C.amber, [0, -.004, .064]).build(new THREE.Group()));
    c.group(x, z).add(bird);
    c.anim(t => {
      const a = t * (.42 + i * .06) + i * 1.7, r = R + i * .09;
      bird.position.set(Math.cos(a) * r, y + i * .11 + Math.sin(a * 2) * .06, Math.sin(a) * r * .6);
      bird.rotation.set(0, -a + PI, .3);
      const f = Math.sin(t * 6 + i * 2) * .4 + .1; Rw.rotation.z = f; L.rotation.z = -f;
    });
  }
}

/* ══════════ AMERİKA ══════════ */
export function mesa({ k, P }, x, z, r, h) {
  P(x, z, x * 5);
  const bands = [C.rock2, C.rock, C.rock3, C.rock, C.rock2, C.rock3], n = 7;
  let y = -.06, rr = r;
  for (let i = 0; i < n; i++) { const hh = (h + .06) / n, r2 = r * (1 - .5 * Math.min(1, ((i + 1) / n) * 1.35) + (i % 2 ? .02 : -.01)); k.prism(r2, rr, hh * 1.02, bands[i % 6], [0, y, 0], 11, [0, i * .13, 0]); y += hh; rr = i < 2 ? r2 : r2 * (i % 2 ? .97 : 1.02); }
  for (let i = 0; i < 6; i++) { const a = i * 1.9; k.puff(.03 + (i % 3) * .014, C.rock, [Math.cos(a) * r * 1.06, .005, Math.sin(a) * r * 1.06], i); }
}
export function arch({ k, P }, x, z, s = 1, turn = 0) {
  P(x, z, turn, s);
  k.rope([[-.27, -.04, 0], [-.265, .22, .01], [-.2, .43, 0], [-.04, .53, -.01], [.13, .48, 0], [.23, .3, .01], [.25, .1, 0], [.25, -.04, 0]], .068, C.rock, 40)
    .puff(.1, C.rock2, [-.27, .03, 0], 1).puff(.095, C.rock2, [.25, .03, 0], 2).puff(.082, C.rock3, [-.1, .5, 0], 3).puff(.075, C.rock3, [.1, .5, 0], 4);
}
export function cactus({ k, P }, x, z, s = 1) {
  P(x, z, x * 4, s);
  k.capsule(.036, .26, C.leaf3, [0, .13, 0]).rope([[0, .12, 0], [.075, .125, 0], [.095, .15, 0], [.095, .235, 0]], .021, C.leaf3, 14).ball(.021, C.leaf3, [.095, .235, 0]).rope([[0, .17, 0], [-.06, .175, 0], [-.08, .2, 0], [-.08, .28, 0]], .019, C.leaf3, 14).ball(.019, C.leaf3, [-.08, .28, 0]).ball(.014, C.rose, [0, .3, 0]);
}
export function bigPine({ k, P }, x, z, s = 1) {
  P(x, z, x * 9, s);
  k.cyl(.02, .034, .16, C.walnut, [0, -.03, 0], 10);
  for (let i = 0; i < 5; i++) k.cyl(0, .17 - i * .026, .19 - i * .012, i % 2 ? C.leaf3 : '#2a5a3c', [0, .09 + i * .098, 0], 16);
}
export function roadSign(c, x, z, turn = 0) {
  const { k, P } = c;
  P(x, z, turn);
  k.use('metal').cyl(.013, .013, .6, C.steel, [-.24, -.04, -.01], 10).cyl(.013, .013, .6, C.steel, [.24, -.04, -.01], 10).use('solid').box(.68, .36, .022, C.white, [0, .42, 0], undefined, .01);
  const s = screen(.65, .33, 768, (x2, w, h) => {
    x2.fillStyle = '#0b6b47'; x2.fillRect(0, 0, w, h);
    x2.strokeStyle = '#fff'; x2.lineWidth = 8; x2.beginPath(); x2.roundRect(16, 16, w - 32, h - 32, 26); x2.stroke();
    x2.fillStyle = '#fff'; x2.textAlign = 'center';
    x2.font = '400 168px "Special Gothic Condensed One", "Arial Narrow", sans-serif'; x2.fillText(EN ? 'USA 2025' : 'ABD 2025', w / 2, 196);
    x2.font = '600 62px "Special Gothic", Arial, sans-serif'; x2.fillText('Work and Travel  ↑', w / 2, 308);
  });
  s.mesh.material.toneMapped = true;
  s.mesh.position.set(0, .6, .0125);
  c.group(x, z, turn).add(s.mesh);
  return s.paint;
}
export function van() {
  const k = new Kit().free();
  k.use('gloss').box(.5, .13, .23, C.teal, [0, .06, 0], undefined, .035).box(.49, .15, .222, C.white, [-.004, .16, 0], undefined, .04).box(.5, .012, .234, C.white, [0, .176, 0]);
  k.use('window').box(.014, .09, .176, C.sky, [.238, .195, 0], [0, 0, .1], .004).box(.012, .075, .16, C.sky, [-.248, .2, 0], undefined, .004);
  for (const x of [-.165, -.05, .065]) k.box(.095, .078, .226, C.sky, [x, .2, 0], undefined, .008);
  k.box(.07, .078, .226, C.sky, [.165, .2, 0], undefined, .008);
  k.use('metal').box(.018, .022, .23, C.silver, [.256, .066, 0]).box(.018, .022, .23, C.silver, [-.256, .066, 0]);
  for (const x of [-.155, .155]) for (const z of [-.1, .1]) k.use('solid').add(new THREE.CylinderGeometry(.056, .056, .046, 24), C.ink, [x, .056, z], [PI / 2, 0, 0]).use('metal').add(new THREE.CylinderGeometry(.03, .03, .05, 18), C.silver, [x, .056, z], [PI / 2, 0, 0]);
  k.box(.34, .008, .19, C.ink, [-.03, .325, 0]).use('solid').box(.12, .075, .13, C.orange, [-.12, .333, .0], undefined, .014).box(.1, .055, .12, C.amber, [0, .333, .01], undefined, .012).box(.09, .06, .1, C.walnut, [.09, .333, -.01], undefined, .008);
  k.use('gloss').ball(.11, C.white, [-.02, .43, .075], [2.1, .09, .4]).ball(.11, C.orange, [-.02, .433, .075], [1.9, .085, .12]);
  k.use('bulb').ball(.019, '#fff0c2', [.25, .115, .075], [.4, 1, 1]).ball(.019, '#fff0c2', [.25, .115, -.075], [.4, 1, 1]).box(.006, .02, .03, '#ff4a2a', [-.253, .105, .085]).box(.006, .02, .03, '#ff4a2a', [-.253, .105, -.085]);
  const g = k.build(new THREE.Group());
  lamp(g, '#ffe3a3', [.3, .11, .07], .42); lamp(g, '#ffe3a3', [.3, .11, -.07], .42);
  return g;
}
export function motel(c, x, z, turn = 0, s = 1) {
  const { k, P } = c;
  P(x, z, turn, s);
  k.use('metal').box(.035, .95, .035, C.coal, [-.12, -.03, 0]).use('gloss').box(.1, .62, .07, C.orange, [-.12, .42, 0], undefined, .014).box(.52, .2, .06, C.navy, [.08, .7, 0], undefined, .016);
  k.use('bulb'); word(k, 'MOTEL', .125, .02, '#ffe2a6', [.1, .738, .036]);
  for (let i = 0; i < 6; i++) k.ball(.011, '#ffcf6e', [-.12, .47 + i * .036, .04]);
  k.rope([[.3, .98, .03], [.12, 1.03, .03], [-.08, 1.02, .03], [-.18, .96, .03]], .009, '#ff7a5a', 16);
  k.use('solid').build(c.parent);
  lamp(c.group(x, z, turn, s), '#ff8a55', [.05, .8, .14], 1.5, 1.1, 2);
}
export function camp(c, x, z, turn = 0) {
  const { k, P } = c;
  P(x, z, turn);
  k.prism(.004, .22, .24, C.orange, [0, -.01, 0], 4, [0, PI / 4, 0]).prism(.002, .1, .17, C.ink, [0, 0, .078], 3, [-.36, PI, 0]);
  P(x + .32, z + .1);
  for (let i = 0; i < 3; i++) k.cyl(.012, .012, .13, C.walnut, [0, -.04, 0], 8, [PI / 2, i * 1.05, 0]);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.puff(.02, C.steel, [Math.cos(a) * .085, .005, Math.sin(a) * .085], i); }
  k.build(c.parent);
  const g = c.group(x + .32, z + .1), f = new Kit().free().use('bulb').cyl(0, .034, .12, '#ff8a2a', [0, .02, 0], 10).cyl(0, .02, .08, '#ffd76a', [.004, .02, .016], 10).build(new THREE.Group());
  g.add(f);
  const set = lamp(g, '#ff9a45', [0, .1, .02], .8, 1.2, 1.4);
  c.anim(t => { f.scale.set(1, .85 + Math.sin(t * 11) * .14 + Math.sin(t * 17) * .08, 1); f.rotation.y = t; });
  return set;
}
export function balloon() {
  const k = new Kit().free(), cols = [C.orange, C.white, C.orange, C.white, C.orange, C.amber, C.orange, C.white, C.orange, C.white, C.orange, C.amber];
  const prof = [[.03, -.3], [.09, -.24], [.19, -.1], [.25, .05], [.255, .15], [.2, .28], [.1, .36], [0, .38]].map(p => new THREE.Vector2(...p));
  cols.forEach((c, i) => k.add(new THREE.LatheGeometry(prof, 5, i / 12 * TAU, TAU / 12), c));
  k.box(.09, .07, .09, C.oak, [0, -.48, 0], undefined, .012);
  for (const x of [-1, 1]) for (const z of [-1, 1]) k.rope([[x * .036, -.41, z * .036], [x * .045, -.26, z * .045]], .002, C.ink, 2);
  k.use('bulb').cyl(0, .014, .05, '#ffb03a', [0, -.36, 0], 8);
  const g = k.build(new THREE.Group());
  lamp(g, '#ff9d45', [0, -.2, .1], .9);
  return g;
}

/* ══════════ SAHNE ══════════ */
function truss(k, a, b, w = .05) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(), up = Math.abs(d.y) > .5 * L;
  const off = up ? [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [x * w / 2, 0, z * w / 2]) : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([y, z]) => (Math.abs(d.x) > Math.abs(d.z) ? [0, y * w / 2, z * w / 2] : [z * w / 2, y * w / 2, 0]));
  const seg = Math.max(2, Math.round(L / (w * 1.7))), at = (o, u) => [A.x + d.x * u + o[0], A.y + d.y * u + o[1], A.z + d.z * u + o[2]];
  off.forEach((o, i) => {
    k.rope([at(o, 0), at(o, .5), at(o, 1)], .0055, C.silver, 2);
    const n = off[(i + 1) % 4], z = [];
    for (let s = 0; s <= seg; s++) z.push(at(s % 2 ? n : o, s / seg));
    for (let s = 0; s < seg; s++) k.rope([z[s], z[s + 1]], .003, C.silver, 1);
  });
}
const beamMat = color => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
  uniforms: { c: { value: new THREE.Color(color) }, k: { value: .3 } },
  vertexShader: 'varying vec3 vN, vV; varying float vY; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); vY = uv.y; gl_Position = projectionMatrix * p; }',
  fragmentShader: 'varying vec3 vN, vV; varying float vY; uniform vec3 c; uniform float k; void main(){ float e = pow(abs(dot(normalize(vN), vV)), 1.8); gl_FragColor = vec4(c, e * pow(vY, 1.5) * k); }',
});
export function beam(parent, color, len, width, pos, move) {
  const g = new THREE.ConeGeometry(width, len, 40, 1, true); g.translate(0, -len / 2, 0);
  const m = new THREE.Mesh(g, beamMat(color));
  m.position.set(...pos); parent.add(m);
  lamps.push(v => { m.material.uniforms.k.value = .1 + v * .62; });
  return t => { [m.rotation.x, m.rotation.z] = move(t); };
}
export function person(k, x, y, z, shirt, skin, arms = 0, turn = 0) {
  const c = Math.cos(turn), s = Math.sin(turn), p = (a, b, d) => [x + a * c + d * s, y + b, z - a * s + d * c];
  k.capsule(.019, .07, C.navy, p(-.02, .05, 0)).capsule(.019, .07, C.navy, p(.02, .05, 0)).capsule(.038, .06, shirt, p(0, .155, 0)).ball(.035, skin, p(0, .262, 0)).ball(.036, C.ink, p(0, .273, -.006), [1, .82, 1]);
  for (const q of [-1, 1]) arms ? k.capsule(.011, .08, skin, p(q * .055, .235, .01), [0, turn, -q * .35]) : k.capsule(.011, .08, shirt, p(q * .05, .15, .01), [0, turn, q * .25]);
}
export function stage(c, active = () => true, signColor = C.orange) {
  const { k, P } = c;
  P(0, -.12);
  k.box(1.76, .19, .74, C.coal, [0, -.05, 0], undefined, .012).box(1.72, .014, .7, C.walnut, [0, .138, 0]);
  k.use('bulb').box(1.7, .012, .006, C.orange, [0, .118, .372]).use('solid');
  for (const x of [-.25, 0, .25]) k.box(.2, .06, .1, C.coal, [x * 0, -.02 + (x + .25) * .1, .42 - (x + .25) * .02]);
  k.use('metal');
  for (const x of [-.82, .82]) { truss(k, [x, .14, -.28], [x, 1.18, -.28]); truss(k, [x, .14, .28], [x, 1.18, .28]); truss(k, [x, 1.18, -.28], [x, 1.18, .28]); }
  truss(k, [-.86, 1.18, .28], [.86, 1.18, .28]); truss(k, [-.86, 1.18, -.28], [.86, 1.18, -.28]);
  k.use('gloss').box(1.24, .74, .035, C.ink, [0, .24, -.29], undefined, .008);
  // asılı hoparlörler ve yer kabinleri
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) k.use('solid').box(.17, .07, .12, C.ink, [s * .97, 1.0 - i * .076, .27 + i * i * .004], [i * .07, 0, 0], .008).use('metal').box(.15, .05, .004, C.coal, [s * .97, 1.01 - i * .076, .334 + i * i * .004], [i * .07, 0, 0]);
    k.use('solid').box(.24, .2, .2, C.ink, [s * .68, .152, .2], undefined, .01).use('metal').add(new THREE.CylinderGeometry(.07, .07, .012, 28), C.coal, [s * .68, .252, .302], [PI / 2, 0, 0]);
  }
  // DJ masası, sunucu, mikrofon
  k.use('solid').box(.42, .17, .16, C.orange, [-.28, .152, -.06], undefined, .012).box(.38, .012, .14, C.ink, [-.28, .322, -.06]);
  k.use('metal').cyl(.045, .045, .008, C.silver, [-.38, .334, -.06], 24).cyl(.045, .045, .008, C.silver, [-.18, .334, -.06], 24).use('solid');
  person(k, -.28, .15, -.17, C.white, C.skin[1]);
  person(k, .18, .152, .12, C.orange, C.skin[0], 1, .1);
  k.use('metal').cyl(.004, .004, .23, C.silver, [.18, .152, .21], 8).cyl(.035, .04, .006, C.ink, [.18, .152, .21], 20).use('solid').ball(.014, C.ink, [.18, .39, .2]);
  // çelik bariyer
  P(0, .3);
  k.use('metal');
  for (let i = 0; i < 6; i++) { const x = -.75 + i * .3; k.box(.28, .008, .008, C.silver, [x, .11, 0]).box(.28, .008, .008, C.silver, [x, .01, 0]); for (let j = 0; j < 6; j++) k.box(.004, .1, .004, C.silver, [x - .12 + j * .048, .012, 0]); }
  k.use('solid');
  k.build(c.parent);

  // çatı yazısı: ampullü tabela
  const g = c.group(0, -.12);
  const sign = new Kit().free(); sign.use('gloss'); word(sign, EN ? 'STAGE' : 'SAHNE', .3, .16, signColor, [0, 1.215, .28]);
  sign.build(g);
  lamp(g, '#ff9a5c', [0, 1.5, .95], .01, 3.2, 2);
  const dots = new Kit().free().use('bulb'); for (let i = 0; i <= 26; i++) dots.ball(.012, '#ffe2a6', [-.8 + i * 1.6 / 26, 1.19, .33]); dots.build(g);
  const led = screen(1.18, .68, 768, (x, w, h, t) => {
    const q = x.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#2b0f52'); q.addColorStop(.5, '#8a1f55'); q.addColorStop(1, '#ff5a1f');
    x.fillStyle = q; x.fillRect(0, 0, w, h);
    x.globalAlpha = .9;
    for (let i = 0; i < 9; i++) { x.strokeStyle = i % 2 ? '#ffc53d' : '#fff'; x.lineWidth = 3 + (i % 3) * 3; x.beginPath(); const r = ((t * 90 + i * 70) % 640); x.globalAlpha = Math.max(0, 1 - r / 640) * .7; x.arc(w / 2, h * .56, r, 0, 7); x.stroke(); }
    x.globalAlpha = 1; x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '400 190px "Special Gothic Condensed One", "Arial Narrow", sans-serif'; x.fillText(EN ? 'WELCOME' : 'HOŞ GELDİN', w / 2, h * .56, w - 60);
    for (let i = 0; i < 40; i++) { const a = Math.abs(Math.sin(t * 2.6 + i * .7) * Math.cos(t * 1.4 + i * .31)); x.fillStyle = 'rgba(255,255,255,.92)'; x.fillRect(10 + i * 18.8, h - 8 - a * 74, 11, a * 74 + 8); }
  });
  led.mesh.position.set(0, .61, -.27); g.add(led.mesh);
  let last = 0;
  c.anim(t => { if (t - last > .045 && active()) { last = t; led.paint(t); } });
  const cols = ['#ff7a3a', '#ffd37a', '#ff5f9a', '#8f9bff', '#ffd37a', '#ff7a3a'];
  const heads = new Kit().free();
  cols.forEach((col, i) => {
    const x = -.7 + i * .28;
    heads.use('solid').box(.05, .035, .05, C.ink, [x, 1.11, .28]).cyl(.022, .026, .05, C.ink, [x, 1.065, .28], 16).use('bulb').ball(.018, col, [x, 1.063, .28]);
    c.anim(beam(g, col, 1.25, .2, [x, 1.07, .28], t => [.12 + Math.sin(t * .8 + i) * .28, Math.sin(t * 1.05 + i * 1.3) * .5]));
  });
  heads.build(g);
  lamp(g, '#ff7fae', [0, .7, -.05], 2.6, 2.2, 2.6);
  lamp(g, '#ffb46b', [0, .5, .55], .01, 1.6, 2.2);
  return led;
}
export function crowd(c, { cols = 13, rows = 5, x0 = -.74, dx = .123, z0 = .44, dz = .125, active = () => true } = {}) {
  const N = cols * rows;
  const mk = list => THREE.mergeGeometries(list.map(g => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; }));
  const torso = new THREE.CapsuleGeometry(.032, .08, 3, 10); torso.translate(0, .08, 0);
  const arm = s => { const a = new THREE.CapsuleGeometry(.009, .075, 2, 6); a.rotateZ(-s * .3); a.translate(s * .046, .185, .004); return a; };
  const bodyUp = mk([torso.clone(), arm(-1), arm(1)]), body = mk([torso.clone()]), head = new THREE.IcosahedronGeometry(.031, 2); head.translate(0, .19, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: .8 });
  const root = c.group(0, 0), hold = new THREE.Group(); c.parent.add(hold);
  root.removeFromParent();
  const shirts = [C.orange, C.white, C.teal, C.amber, C.rose, C.navy, C.bone, '#5f7391'], spots = [];
  for (let i = 0; i < N; i++) { const r = Math.floor(i / cols); spots.push({ x: x0 + (i % cols) * dx + (r % 2) * dx / 2 + Math.sin(i * 7.3) * .025, z: z0 + r * dz + Math.cos(i * 5.1) * .025, ph: (i * 1.7) % 6, up: (i * 7) % 5 < 3, s: .9 + ((i * 13) % 7) * .035 }); }
  const ups = spots.filter(s => s.up), downs = spots.filter(s => !s.up);
  const inst = (geo, list, color) => { const m = new THREE.InstancedMesh(geo, mat, list.length); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = true; m.frustumCulled = false; list.forEach((s, i) => m.setColorAt(i, new THREE.Color(color(s, i)))); hold.add(m); return m; };
  const A = inst(bodyUp, ups, (s, i) => shirts[(i * 5) % 8]), B = inst(body, downs, (s, i) => shirts[(i * 3 + 2) % 8]), HU = inst(head, ups, (s, i) => C.skin[(i * 3) % 4]), HD = inst(head, downs, (s, i) => C.skin[(i * 5 + 1) % 4]);
  const tmp = new THREE.Matrix4();
  const pose = t => {
    for (const [list, b, h] of [[ups, A, HU], [downs, B, HD]]) {
      list.forEach((s, i) => {
        const y = Math.max(0, Math.sin(t * (4.6 + live.hype * 3) + s.ph)) * (s.up ? .035 + live.hype * .09 : .012 + live.hype * .06);
        c.P(s.x, s.z, Math.sin(t * .6 + s.ph) * .25 + Math.PI, s.s);
        tmp.makeTranslation(0, y, 0).premultiply(c.k.base);
        b.setMatrixAt(i, tmp); h.setMatrixAt(i, tmp);
      });
      b.instanceMatrix.needsUpdate = h.instanceMatrix.needsUpdate = true;
    }
  };
  pose(0);
  c.anim((t, dt) => { live.hype = Math.max(0, live.hype - dt * .35); if (active()) pose(t); });
  // telefon ışıkları
  spots.filter((_, i) => i % 9 === 4).forEach(s => { const g = c.group(s.x, s.z); lamp(g, '#fff4dc', [.05, .27, .02], .11); });
}
export function stringLights(c, pts, n = 9) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), { k } = c;
  k.rope(pts, .003, C.ink, 30).use('bulb');
  for (let i = 0; i <= n; i++) { const p = curve.getPoint(i / n); k.ball(.013, '#ffd98a', [p.x, p.y - .014, p.z], [1, 1.2, 1], undefined, 1); }
  k.use('solid');
}

/* ══════════ PİST ══════════ */
export function plane() {
  const k = new Kit().free();
  k.use('gloss');
  const body = new THREE.LatheGeometry([[0, -.3], [.018, -.29], [.036, -.2], [.066, -.04], [.078, .1], [.074, .2], [.056, .27], [.03, .3], [0, .305]].map(p => new THREE.Vector2(...p)), 28);
  k.add(body, C.orange, [0, 0, 0], [0, 0, -PI / 2]);
  k.ball(.4, C.white, [.06, -.012, 0], [.19, .03, 1.06]).ball(.4, C.white, [.05, .13, 0], [.17, .026, .94]);
  for (const z of [-.24, .24]) for (const x of [.01, .1]) k.cyl(.005, .005, .14, C.ink, [x, -.01, z], 6);
  k.ball(.14, C.white, [-.25, .012, 0], [.34, .05, 1]).ball(.1, C.orange, [-.265, .06, 0], [.42, .9, .07]);
  k.use('window').ball(.042, C.sky, [.02, .066, 0], [1.3, .8, .8]).use('metal').ball(.03, C.silver, [.31, 0, 0], [1, .7, .7]);
  k.use('solid').cyl(.004, .004, .1, C.ink, [.13, -.14, .06], 6, [.3, 0, 0]).cyl(.004, .004, .1, C.ink, [.13, -.14, -.06], 6, [-.3, 0, 0]);
  for (const z of [-.075, .075]) k.add(new THREE.CylinderGeometry(.03, .03, .018, 18), C.ink, [.13, -.14, z], [PI / 2, 0, 0]);
  const g = k.build(new THREE.Group());
  const prop = new THREE.Group(); prop.position.x = .33;
  prop.add(new Kit().free().box(.008, .3, .026, C.walnut, [0, -.15, 0]).build(new THREE.Group()));
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, .002, 32), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .16, depthWrite: false }));
  disc.rotation.z = PI / 2; prop.add(disc);
  g.add(prop);
  return { g, prop };
}
export function airfield(c) {
  const { k, P } = c;
  for (let i = -9; i <= 9; i++) { P(i * .1, .3); k.box(.106, .014, .3, C.road, [0, -.006, 0], undefined, .001); if (i % 2) k.box(.06, .003, .014, C.white, [0, .007, 0]); }
  for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { P(s * .82, .2 + j * .066); k.box(.1, .003, .03, C.white, [0, .007, 0]); }
  // kule
  P(-.46, -.16);
  k.cyl(.055, .08, .52, C.white, [0, -.03, 0], 24).cyl(.13, .07, .07, C.white, [0, .47, 0], 24).use('window').cyl(.135, .115, .09, C.sky, [0, .54, 0], 12).use('gloss').cyl(.15, .15, .022, C.orange, [0, .63, 0], 24).use('metal').cyl(.003, .004, .16, C.ink, [0, .65, 0], 6).use('bulb').ball(.012, '#ff5d3a', [0, .815, 0]).use('solid');
  k.box(.3, .12, .2, C.white, [.02, -.03, .02], undefined, .01).use('window').box(.24, .045, .012, C.sky, [.02, .03, .12], undefined, .003).use('solid');
  // hangar
  P(.36, -.2, .1);
  k.use('metal').cyl(.2, .2, .4, C.silver, [0, -.2, 0], 36, [PI / 2, 0, 0]).use('solid');
  for (const z of [-.12, 0, .12]) k.ring(.2, .008, C.white, [0, 0, z]);
  k.cyl(.165, .165, .012, C.ink, [0, -.006, .2], 32, [PI / 2, 0, 0]).box(.12, .1, .02, C.orange, [-.05, 0, .205]);
  // rüzgâr tulumu
  P(.78, .02);
  k.cyl(.006, .008, .42, C.silver, [0, -.02, 0], 8).cyl(.032, .018, .16, C.orange, [.09, .3, 0], 16, [0, 0, -1.45]);
  // yön tabelası
  P(-.24, .62, .15);
  k.cyl(.012, .014, .52, C.walnut, [0, -.03, 0], 10);
  [[C.orange, .4, 1], [C.white, .31, -1], [C.amber, .22, 1]].forEach(([col, y, s]) => k.box(.26, .066, .016, col, [s * .06, y, .014], undefined, .006).prism(0, .047, .05, col, [s * .206, y + .008, .014], 4, [0, PI / 4, -s * PI / 2]));
  // bavullar
  P(-.08, .02, .3);
  k.use('gloss').box(.17, .22, .09, C.teal, [0, -.005, 0], undefined, .022).box(.13, .16, .08, C.amber, [.17, -.005, .04], [0, -.4, 0], .018).use('metal').rope([[-.03, .21, 0], [-.03, .3, 0], [.03, .3, 0], [.03, .21, 0]], .004, C.ink, 14).use('solid').box(.172, .012, .092, C.white, [0, .06, 0]).box(.172, .012, .092, C.white, [0, .14, 0]);
}

/* ══════════ HARF RAFLARI (cesur tasarım) ══════════ */
/** Ayakta duran dev telefon; ekranı eventAS'ın yaptığı işi anlatır */
export function phone(c, x, z, turn, kind, s = 1) {
  const { k, P } = c;
  P(x, z, turn, s);
  k.use('gloss').box(.52, 1.06, .07, C.ink, [0, 0, 0], undefined, .034).use('solid');
  const m = screen(.47, 1.0, 384, (q, w, h, t) => {
    const card = (y, hh, col, r = 26) => { q.fillStyle = col; q.beginPath(); q.roundRect(24, y, w - 48, hh, r); q.fill(); };
    const txt = (s2, x2, y, size, col, wt = 600) => { q.fillStyle = col; q.font = `${wt} ${size}px "Special Gothic", Arial, sans-serif`; q.fillText(s2, x2, y); };
    q.fillStyle = kind === 'qr' ? '#ff4a17' : '#f6f3ec'; q.fillRect(0, 0, w, h); q.textAlign = 'left';
    if (kind === 'qr') {
      txt(EN ? 'Check-in' : 'Yoklama', 28, 84, 46, '#191c2c');
      card(130, 336, '#fff');
      const pat = '1110111101011111011000111011010110100111011101011'; q.fillStyle = '#191c2c';
      for (let i = 0; i < 49; i++) if (pat[i] === '1') q.fillRect(52 + (i % 7) * 40.5, 156 + Math.floor(i / 7) * 40.5, 38, 38);
      const y = 156 + (Math.sin(t * 1.6) * .5 + .5) * 284; q.fillStyle = '#ff4a17'; q.fillRect(40, y, w - 80, 7);
      card(500, 96, '#191c2c'); txt(EN ? 'You\u2019re in' : 'Giriş yapıldı', 56, 560, 32, '#fff');
    } else if (kind === 'shift') {
      txt(EN ? 'Shifts' : 'Vardiyalar', 28, 84, 46, '#191c2c');
      (EN ? [['Trade fair', '09:00'], ['Congress', '12:30'], ['Gala', '19:00'], ['Concert', '21:00']] : [['Fuar', '09:00'], ['Kongre', '12:30'], ['Gala', '19:00'], ['Konser', '21:00']]).forEach(([a, b], i) => {
        const on = i === Math.floor(t / 1.6) % 4; card(126 + i * 134, 114, on ? '#191c2c' : '#fff'); txt(a, 50, 178 + i * 134, 34, on ? '#fff' : '#191c2c'); txt(b, 50, 216 + i * 134, 26, on ? '#ffb52e' : '#7a7d8c', 500); });
    } else {
      txt(EN ? 'Team' : 'Ekip', 28, 84, 46, '#191c2c');
      (EN ? [['Which gate?', 0], ['Gate B', 1], ['On my way', 0], ['Thanks!', 1]] : [['Hangi kapı?', 0], ['B kapısı', 1], ['Geliyorum', 0], ['Eline sağlık', 1]]).forEach(([a, me], i) => { if (i > (t / 1.1) % 6) return; q.font = '600 32px "Special Gothic", Arial'; const bw = q.measureText(a).width + 52; q.fillStyle = me ? '#157f78' : '#fff'; q.beginPath(); q.roundRect(me ? w - 24 - bw : 24, 130 + i * 118, bw, 88, 30); q.fill(); txt(a, me ? w + 2 - bw : 50, 186 + i * 118, 32, me ? '#fff' : '#191c2c'); });
    }
  });
  m.mesh.position.set(0, .53, .037);
  c.group(x, z, turn, s).add(m.mesh);
  return m.paint;
}
/** Yanıp sönen ışıklarıyla sunucu dolabı */
export function rack(c, x, z, turn = 0, s = 1) {
  const { k, P } = c;
  P(x, z, turn, s);
  k.use('gloss').box(.5, 1.12, .42, C.ink, [0, 0, 0], undefined, .02).use('metal');
  for (let i = 0; i < 8; i++) k.box(.43, .1, .02, i % 3 === 1 ? C.steel : C.coal, [0, .06 + i * .128, .21], undefined, .006);
  k.use('solid');
  const g = c.group(x, z, turn, s), cols = ['#57f0b5', '#ffb52e', '#ff5d3a'];
  for (let j = 0; j < 3; j++) {
    const b = new Kit().free().use('bulb');
    for (let i = 0; i < 8; i++) for (let n = 0; n < 3; n++) if ((i * 3 + n * 5) % 3 === j) b.ball(.011, cols[(i + n) % 3], [.08 + n * .045, .11 + i * .128, .224]);
    const o = b.build(new THREE.Group()); g.add(o);
    c.anim(t => { o.visible = Math.sin(t * (3.1 + j * 1.7) + j) > -.35; });
  }
}
/** Etkinlik kontrol masası: mikser, monitör, kulaklıklı ekip */
export function control(c, active = () => true) {
  const { k, P } = c;
  P(0, -.05);
  for (const x of [-.52, .52]) k.use('solid').box(.5, .34, .46, C.ink, [x, 0, 0], undefined, .014).use('metal').box(.52, .02, .48, C.silver, [x, .33, 0]).box(.02, .34, .48, C.silver, [x - .25, 0, 0]).box(.02, .34, .48, C.silver, [x + .25, 0, 0]);
  k.use('solid').box(1.5, .05, .56, C.coal, [0, .35, 0], [.2, 0, 0], .014);
  for (let i = 0; i < 22; i++) {
    const x = -.68 + i * .062;
    k.use('metal').box(.004, .004, .2, C.steel, [x, .398, .12], [.2, 0, 0]).use('solid').box(.024, .02, .034, i % 5 === 0 ? C.orange : C.white, [x, .4, .06 + ((i * 7) % 10) * .014], [.2, 0, 0]);
    for (let j = 0; j < 3; j++) k.cyl(.012, .013, .018, [C.amber, C.teal, C.rose][(i + j) % 3], [x, .425 + j * .009, -.05 - j * .05], 10, [.2, 0, 0]);
  }
  const m = screen(.62, .36, 512, (q, w, h, t) => {
    q.fillStyle = '#10131f'; q.fillRect(0, 0, w, h);
    q.fillStyle = '#fff'; q.font = '400 64px "Special Gothic Condensed One", "Arial Narrow"'; q.fillText(EN ? 'RUN OF SHOW' : 'AKIŞ', 24, 74);
    (EN ? ['Doors', 'Opening', 'Session', 'Closing'] : ['Kapı açılış', 'Açılış', 'Oturum', 'Kapanış']).forEach((s, i) => { const on = i === Math.floor(t / 2) % 4; q.fillStyle = on ? '#ff4a17' : '#262b40'; q.fillRect(24, 100 + i * 46, w - 48, 38); q.fillStyle = '#fff'; q.font = '600 23px "Special Gothic", Arial'; q.fillText(s, 40, 127 + i * 46); });
  });
  k.use('gloss').box(.66, .4, .03, C.ink, [.3, .62, -.24], undefined, .01).use('metal').cyl(.012, .012, .24, C.steel, [.3, .4, -.24], 10).use('solid');
  const g = c.group(0, -.05); m.mesh.position.set(.3, .82, -.223); g.add(m.mesh);
  c.anim(t => { if (active() && Math.floor(t * 2) !== m.n) { m.n = Math.floor(t * 2); m.paint(t); } });
  // ekip: kulaklık ve yaka kartı
  for (const [x, shirt, skin, turn] of [[-.34, C.orange, C.skin[0], .25], [.5, C.teal, C.skin[2], -.35]]) {
    P(x, .5, turn + PI, 2.6);
    person(k, 0, 0, 0, shirt, skin);
    k.use('gloss').ring(.038, .006, C.ink, [0, .27, 0], undefined, PI).ball(.013, C.ink, [-.038, .262, 0]).ball(.013, C.ink, [.038, .262, 0]).use('solid');
  }
  // yaka kartı askısı
  P(-.72, -.36);
  k.use('metal').cyl(.01, .01, 1.0, C.silver, [-.18, 0, 0], 8).cyl(.01, .01, 1.0, C.silver, [.3, 0, 0], 8).box(.5, .014, .014, C.silver, [.06, .99, 0]).use('solid');
  for (let i = 0; i < 6; i++) k.box(.008, .22, .008, [C.orange, C.amber, C.teal][i % 3], [-.12 + i * .075, .77, .01]).box(.056, .085, .006, C.white, [-.12 + i * .075, .69, .012], undefined, .003).box(.056, .024, .008, [C.orange, C.amber, C.teal][i % 3], [-.12 + i * .075, .75, .013]);
  // taşıma kasaları
  P(.78, .56, .3);
  k.box(.34, .24, .26, C.coal, [0, 0, 0], undefined, .012).use('metal').box(.35, .014, .27, C.silver, [0, .12, 0]).use('solid').box(.24, .18, .22, C.orange, [.02, .24, 0], [0, .3, 0], .012);
}

/** Konfeti: iki yandan patlar */
export function confettiRig(scene, still) {
  const N = 240, mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(.075, .045), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N);
  mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
  const bits = Array.from({ length: N }, (_, i) => { mesh.setColorAt(i, new THREE.Color(['#ff4a17', C.amber, C.white, C.rose, '#1fb5a6'][i % 5])); return { p: new THREE.Vector3(), v: new THREE.Vector3(), r: [Math.random() * 9, Math.random() * 9, Math.random() * 9] }; });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), size = new THREE.Vector3(1, 1, 1);
  let life = 0;
  return {
    fire(x, y, z, spread, s = 1) {
      if (still) return;
      live.hype = 1; life = 5; mesh.visible = true; size.setScalar(s);
      bits.forEach((b, i) => { const d = i % 2 ? 1 : -1; b.p.set(x + d * spread, y, z); b.v.set(-d * (.4 + Math.random() * 2.6), 4 + Math.random() * 4.5, (Math.random() - .2) * 2.4).multiplyScalar(s); });
    },
    step(t, dt) {
      if (life <= 0) return;
      life -= dt; if (life <= 0) { mesh.visible = false; return; }
      bits.forEach((b, i) => { b.v.y -= 4.6 * dt * size.x; b.v.multiplyScalar(1 - dt * 1.1); b.p.addScaledVector(b.v, dt); mesh.setMatrixAt(i, m.compose(b.p, q.setFromEuler(e.set(b.r[0] + t * 5, b.r[1] + t * 4, b.r[2])), size)); });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
