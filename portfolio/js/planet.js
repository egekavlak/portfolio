/**
 * planet.js — "Gezegen" tasarımının 3D sahnesi
 *
 * Bir gün, tek gezegen: gün doğumunda pist, sabah çalışma masası, ikindide İstanbul,
 * gün batımında Amerika, gece sahne. Sayfa kaydıkça [data-stop] bölümüne denk gelen
 * durak tepeye gelir; gökyüzü, güneş ve pencereler saate göre değişir.
 *
 * 3d/kit.js modelleme · 3d/models.js nesneler · 3d/land.js arazi ve gökyüzü
 * window.World = { plane(), confetti(), spin() }  (js/world.js'teki terminal kullanır)
 */
import * as THREE from './vendor/three.min.js';
import { Kit, R, G, TAU, ANGLE, C, rad, mats, onPlanet, plantWord, letters } from './3d/kit.js';
import { buildLand, buildClouds, buildSky, time } from './3d/land.js';
import * as model from './3d/models.js';
import { createStage3D } from './3d/engine.js';

const host = document.getElementById('scene');
const journey = document.getElementById('journey');
const EN = window.LANG === 'en';

/* ── Saatler: [gökyüzü üst, orta, alt] · güneş · ışık. Koyu temada bütün gün gecedir. ── */
const DAY = {
  hero:     { sky: ['#5fa6d8', '#a9d3e6', '#ffe3bd'], sun: [.8, .3, 1.1], sunC: '#ffd9a0', key: '#ffe2b8', keyI: 2.9, dir: [-6, 6, 8], hemi: ['#d8e6f2', '#d9b98c'], hemiI: .8, env: .42, lamp: .12, stars: 0, ink: 'dark', clock: 6.4 },
  kod:      { sky: ['#4d9fd6', '#8fcbe8', '#e4f3f0'], sun: [.92, .92, .6], sunC: '#fff2cf', key: '#fff4de', keyI: 2.9, dir: [-5, 9, 8], hemi: ['#dde9f2', '#b8c79a'], hemiI: .8, env: .45, lamp: .1, stars: 0, ink: 'dark', clock: 9.5 },
  istanbul: { sky: ['#e8935a', '#f7b978', '#ffe4b4'], sun: [.9, .5, 1.25], sunC: '#ffdf9e', key: '#ffd08a', keyI: 3.6, dir: [6, 5, 8], hemi: ['#ffe2bd', '#b98a5e'], hemiI: 1.05, env: .45, lamp: .3, stars: 0, ink: 'dark', clock: 17.6 },
  amerika:  { sky: ['#2b2260', '#8e2f63', '#ff7a45'], sun: [.66, .3, 1.35], sunC: '#ffb067', key: '#ff9c64', keyI: 3.1, dir: [5, 3.6, 8], hemi: ['#b58ad6', '#8a4632'], hemiI: 1.05, env: .32, lamp: .8, stars: .35, ink: 'light', clock: 20.3 },
  sahne:    { sky: ['#070a1c', '#131442', '#3d1f5c'], sun: [.8, .2, 0], sunC: '#000000', key: '#93a4ff', keyI: 1.05, dir: [-5, 7, 8], hemi: ['#5f6be0', '#3b2350'], hemiI: .85, env: .16, lamp: 1, stars: 1, ink: 'light', clock: 23.2 },
  contact:  { sky: ['#101a45', '#46477f', '#e98f74'], sun: [.3, .12, .7], sunC: '#ffb98a', key: '#ffb99a', keyI: 2, dir: [-6, 5, 8], hemi: ['#8f9be8', '#7a5560'], hemiI: 1, env: .28, lamp: .9, stars: .6, ink: 'light', clock: 5.3 },
};
const nightOf = (sky, over = {}) => ({ sky, sun: [.8, .8, 0], sunC: '#000000', key: '#9fb0ff', keyI: 1.25, dir: [-5, 8, 8], hemi: ['#6a78e6', '#31325c'], hemiI: .95, env: .2, lamp: 1, stars: 1, ink: 'light', ...over });
const NIGHT = {
  hero: nightOf(['#060b1f', '#0f1b45', '#27376f'], { clock: 6.4 }), kod: nightOf(['#050d1c', '#0c2540', '#1c4a60'], { clock: 9.5 }), istanbul: nightOf(['#0a0a22', '#231a4a', '#6a3550'], { clock: 17.6 }),
  amerika: nightOf(['#0a0820', '#2a1445', '#7a2d48'], { clock: 20.3 }), sahne: nightOf(['#070a1c', '#131442', '#3d1f5c'], { clock: 23.2 }), contact: nightOf(['#070c22', '#182150', '#4b3a68'], { clock: 5.3 }),
};
const compile = d => ({ ...d, sky: d.sky.map(c => new THREE.Color(c)), sunC: new THREE.Color(d.sunC), key: new THREE.Color(d.key), hemi: d.hemi.map(c => new THREE.Color(c)) });
const MOOD = Object.fromEntries(Object.keys(DAY).map(k => [k, [compile(DAY[k]), compile(NIGHT[k])]]));

createStage3D({ host, fail: () => journey.classList.add('no-gl') }, ({ scene, cam, renderer, still, frameOnce }) => {
  const world = new THREE.Group(), wheel = new THREE.Group();
  world.add(wheel); scene.add(world);
  const jobs = [], anim = fn => jobs.push(fn);

  const hemi = new THREE.HemisphereLight('#fff', '#888', 1);
  const key = new THREE.DirectionalLight('#fff', 3);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(innerWidth < 900 ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 34 });
  key.shadow.normalBias = .03; key.shadow.radius = 5;
  scene.add(hemi, key, key.target);

  const sky = buildSky(scene);
  const { airMat } = buildLand(wheel);
  const clouds = buildClouds(world);
  anim(t => clouds.turn(-t * .012));

  let at = 0, final = false;                       // kesirli durak sırası
  const ORDER = ['hero', 'kod', 'istanbul', 'amerika', 'sahne'];
  const near = name => () => final || at < .6 || Math.abs(at - ORDER.indexOf(name)) < 1;
  const station = name => { const g = new THREE.Group(); g.rotation.z = -ANGLE[name]; wheel.add(g); return onPlanet(g, anim); };

  /* Pist */
  {
    const c = station('pist');
    model.airfield(c); c.k.build(c.parent);
    const b = model.balloon(), h = c.group(.12, -.5); b.scale.setScalar(1.25); h.add(b);
    anim(t => { b.position.set(Math.sin(t * .3) * .06, 1.25 + Math.sin(t * .5) * .06, 0); b.rotation.y = t * .1; });
  }
  /* Kod masası */
  {
    const c = station('kod');
    // Masanın iki yanında dev süslü parantez
    const { list } = letters('{KOD}', .2, .02);
    [[list[0], -1.26, .1], [list[4], 1.2, -.1]].forEach(([l, x, turn]) => { l.geo.translate(-l.w / 2, 0, 0); l.geo.scale(1.42, 1.42, 1.42); c.P(x, -.34, turn); c.k.add(l.geo, C.orange, [0, .02, 0]); });
    model.desk(c, near('kod'));
  }
  /* İstanbul */
  {
    const c = station('istanbul'), { k } = c, h = (...a) => model.house(c, ...a);
    model.galata(c, -.42, -.04, 1.06);
    h(-.78, .1, .21, .3, '#e2b07a', .08); h(-1.02, -.04, .22, .4, '#d9876a', -.05); h(-.74, -.3, .23, .5, '#e9d9b8'); h(-1.0, -.34, .22, .56, '#9fb3b0', .1);
    h(-.6, .34, .19, .22, '#c96f52', .1); h(-.86, .38, .19, .26, '#efe3ca', -.08); h(-.3, .32, .17, .2, '#d9b25e', .05); h(-1.16, .26, .18, .24, '#8fa9b8', .1); h(-.16, -.3, .2, .36, '#d9876a');
    h(1.02, .14, .2, .27, '#efe3ca', -.05); h(1.24, .02, .2, .34, '#c96f52'); h(.9, .42, .19, .22, '#d9b25e', -.12); h(1.14, .4, .19, .27, '#9fb3b0', -.1); h(1.28, -.26, .2, .3, '#e2b07a');
    model.mosque(c, .92, -.24, 1.05);
    for (const [x, z] of [[-.2, .06], [-.13, -.06], [.72, .1], [.7, -.42], [1.1, .24], [-.62, -.06]]) { c.P(x, z); k.cyl(.012, .016, .06, C.walnut, [0, -.02, 0], 8).ball(.045, C.leaf3, [0, .2, 0], [1, 3.6, 1]); }
    model.cat(c, -.36, .62, .3); model.cat(c, -.5, .66, -.6, 0, '#6b6f7d');
    // tramvay hattı
    k.use('metal');
    for (let i = 0; i < 14; i++) { c.P(-1.2 + i * .082, .5); k.box(.084, .006, .008, C.steel, [0, .001, -.035]).box(.084, .006, .008, C.steel, [0, .001, .035]); }
    k.use('solid');
    // Boğaz köprüsü
    const bx = .42;
    k.use('gloss');
    for (const s of [-1, 1]) { c.P(bx + s * .3, -.02); for (const z of [-.075, .075]) k.box(.042, .9, .032, C.orange, [0, -.16, z], undefined, .008); for (const y of [.3, .5, .69]) k.box(.04, .03, .17, C.orange, [0, y, 0], undefined, .006); }
    c.P(bx, -.02); k.use('solid').box(1.16, .026, .18, C.white, [0, .26, 0], undefined, .006).box(1.16, .004, .13, C.road, [0, .286, 0]);
    k.use('metal');
    for (const z of [-.08, .08]) {
      k.rope([[-.3, .73, z], [-.2, .53, z], [-.1, .39, z], [0, .345, z], [.1, .39, z], [.2, .53, z], [.3, .73, z]], .0065, C.ink, 40).rope([[-.3, .73, z], [-.44, .48, z], [-.57, .29, z]], .0065, C.ink).rope([[.3, .73, z], [.44, .48, z], [.57, .29, z]], .0065, C.ink);
      for (let i = -6; i <= 6; i++) { const x = i * .043, y = .345 + 4.2 * x * x; k.box(.003, y - .28, .003, C.ink, [x, .28, z]); }
      for (let i = 1; i < 6; i++) for (const s of [-1, 1]) k.box(.003, Math.max(.01, .42 * (1 - i / 6.4)), .003, C.ink, [s * (.3 + i * .045), .28, z]);
    }
    k.use('bulb'); for (let i = -12; i <= 12; i++) for (const z of [-.093, .093]) k.ball(.0055, '#ffd98a', [i * .045, .285, z], undefined, undefined, 0);
    k.use('solid');
    plantWord(k, 'İSTANBUL', { x: -.62, z: .82, size: .15, depth: .3, color: C.white });
    k.build(c.parent);
    const tr = model.tram(), rail = new THREE.Group(); tr.position.set(0, G * Math.cos(.5 / G) + .005, G * Math.sin(.5 / G)); tr.rotation.x = .5 / G; rail.add(tr); c.parent.add(rail);
    anim(t => { rail.rotation.z = .33 + Math.sin(t * .25) * .17; });
    const f = model.ferry(), lane = new THREE.Group(), arm = new THREE.Group(); lane.rotation.z = -.42 / G; f.position.y = R - .008; arm.add(f); lane.add(arm); c.parent.add(lane);
    anim(t => { const a = t * .15; arm.rotation.x = .34 + Math.sin(a) * .24; f.rotation.y = Math.cos(a) > 0 ? 0 : Math.PI; f.rotation.z = Math.sin(t * 1.4) * .03; });
    model.gulls(c, .05, .15, 1.0, 5);
  }
  /* Amerika */
  let paintSign;
  {
    const c = station('amerika'), { k } = c;
    plantWord(k, EN ? 'ROAD' : 'YOL', { x: -.16, z: -.62, size: 1.16, depth: .34, color: C.rock, y: -.04 });
    model.mesa(c, -1.12, -.3, .26, .62); model.mesa(c, 1.1, -.42, .28, .74); model.mesa(c, -.86, -.72, .24, .9);
    model.arch(c, -.72, .02, .95, .3);
    for (const [x, z, s] of [[.86, -.1, 1], [1.12, .06, .82], [.98, -.62, 1.15], [1.24, -.14, .9], [-1.28, .1, .8]]) model.bigPine(c, x, z, s);
    for (const [x, z, s] of [[-1.06, .7, 1], [.02, .06, .95], [.78, .8, .9], [-.72, .72, .7]]) model.cactus(c, x, z, s);
    const bend = x => .4 + Math.sin(x * 2.6) * .07;
    for (let i = -34; i <= 34; i++) {
      const x = i * .042, z = bend(x), tn = -Math.atan(Math.cos(x * 2.6) * .182);
      c.P(x, z, tn); k.box(.05, .016, .27, C.road, [0, -.006, 0], undefined, .001).box(.05, .003, .007, C.white, [0, .0095, .118]).box(.05, .003, .007, C.white, [0, .0095, -.118]);
      if (((i + 40) % 4) < 2) k.box(.044, .003, .011, C.amber, [0, .0095, 0]);
    }
    model.motel(c, .56, .06, -.12, .95);
    paintSign = model.roadSign(c, .2, .74, -.1);
    model.camp(c, -.42, .86, .2);
    k.build(c.parent);
    const v = model.van(), spin = new THREE.Group(); spin.add(v); c.parent.add(spin);
    anim(t => {
      const p = Math.sin(t * .2), x = p * .82, z = bend(x), dirn = Math.cos(t * .2) >= 0 ? 1 : -1;
      spin.rotation.z = -x / G; v.position.set(0, G * Math.cos((z + dirn * .06) / G) + .012 + Math.abs(Math.sin(t * 10)) * .003, G * Math.sin((z + dirn * .06) / G)); v.rotation.set(z / G, dirn > 0 ? -Math.cos(x * 2.6) * .18 : Math.PI - Math.cos(x * 2.6) * .18, 0);
    });
  }
  /* Sahne */
  {
    const c = station('sahne'), { k } = c;
    model.stage(c, near('sahne'));
    model.crowd(c, { active: near('sahne') });
    for (const [x, z, col] of [[-1.16, .12, C.orange], [-1.1, .66, C.amber]]) { c.P(x, z); k.cyl(.17, .17, .2, C.white, [0, -.03, 0], 28).cyl(.02, .22, .18, col, [0, .17, 0], 28).cyl(.004, .004, .08, C.ink, [0, .35, 0], 6).use('window').box(.1, .12, .02, C.sky, [0, 0, .165]).use('solid'); }
    for (const s of [-1, 1]) { c.P(s * 1.02, .62); k.cyl(.007, .009, .5, C.coal, [0, -.03, 0], 8); }
    c.P(0, .62);
    model.stringLights(c, [[-1.0, .22, 0], [-.55, .3, .06], [0, .46, .08], [.55, .3, .06], [1.0, .22, 0]], 13);
    k.build(c.parent);
  }
  /* İsim: gezegenin arkasında duran dev harfler */
  const nameMat = new THREE.MeshLambertMaterial({ color: '#ff4a00', toneMapped: false });
  const nameG = new THREE.Group(); scene.add(nameG);
  const rows = {};
  const buildName = (words, depth) => {
    const g = new THREE.Group();
    words.forEach((w, r) => {
      const { width, list } = letters(w, depth, .022), row = new THREE.Group();
      for (const l of list) { const m = new THREE.Mesh(l.geo, nameMat); m.position.x = l.x - width / 2; m.castShadow = m.receiveShadow = true; row.add(m); }
      row.scale.setScalar(1 / width); row.position.y = r; row.userData.h = 1 / width; g.add(row);
    });
    let y = 0;
    [...g.children].reverse().forEach(row => { row.position.y = y; y += row.userData.h + .035; });
    g.userData.h = y - .035;
    return g;
  };
  /* Uçak ve izi */
  const { g: pl, prop } = model.plane(); pl.scale.setScalar(.92);
  const orbit = new THREE.Group(); orbit.rotation.set(.42, 0, 0); orbit.add(pl); world.add(orbit);
  const N = 46, trail = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.022, 1), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .75 }), N);
  trail.frustumCulled = false; orbit.add(trail);
  const tm = new THREE.Matrix4(); let flight = -1.1, loop = 0;
  const fly = (t, dt) => {
    // Duraklarda uçak masanın önünden değil, sahnenin gerisinden geçer
    orbit.rotation.x = THREE.MathUtils.damp(orbit.rotation.x, at > .5 && !final ? -.5 : .42, 3, dt);
    flight += dt * (.2 + loop * .7); loop = Math.max(0, loop - dt * .42);
    const r = 3.06 + Math.sin(t * .8) * .05;
    pl.position.set(Math.sin(flight) * r, Math.cos(flight) * r, 0);
    pl.rotation.set(0, 0, -flight); pl.rotateX(Math.sin(t * .7) * .22 + (loop > 0 ? (1 - loop) * TAU * 2 : 0));
    prop.rotation.x = t * 34;
    for (let i = 0; i < N; i++) { const a = flight - .14 - i * .021, s = (1 - i / N) * (.6 + i / N); trail.setMatrixAt(i, tm.makeScale(s, s, s).setPosition(Math.sin(a) * 3.06, Math.cos(a) * 3.06, Math.sin(i * 1.3) * .006)); }
    trail.instanceMatrix.needsUpdate = true;
  };

  /* ── Pozlar ── */
  const lerp = THREE.MathUtils.lerp;
  let W = 1, H = 1, halfW = 6, small = false, stops = [], nameTop = 0;
  const contact = document.getElementById('contact');
  const pose = n => {
    const fit = Math.min(1, halfW / 6.4);
    if (n === 'contact') {
      // Sayfanın sonu: gezegen iletişim bölümünün altındaki boşlukta doğar
      const s = small ? Math.min(1.16, halfW * .56) : 1.42, up = THREE.MathUtils.smoothstep(1 - (contact.getBoundingClientRect().bottom - H) / (H * .62), 0, 1);
      return { roll: rad(-51), x: 0, y: lerp(-4.6 - 3.2 * s, .55 - (G + 1.15) * s, up), s, tilt: .32 };
    }
    if (small) return n === 'hero' ? { roll: rad(-13), x: halfW * .1, y: nameTop / 1.2 - (G + (W < 600 ? 1.05 : 1.6)) * halfW * .62, s: halfW * .62, tilt: .3 } : { roll: ANGLE[n], x: 0, y: .98 - G * 1.12, s: 1.12, tilt: .34 };
    return n === 'hero' ? { roll: rad(-13), x: halfW * .4, y: -1.02 - G * 1.62 * Math.max(.72, fit), s: 1.62 * Math.max(.72, fit), tilt: .27 } : { roll: ANGLE[n], x: halfW * .42, y: -1.62 - G * 2.3 * fit, s: 2.3 * fit, tilt: .27 };
  };
  const resize = (w, h) => {
    W = w; H = h; small = w < 900;
    halfW = Math.tan(rad(14)) * 16 * cam.aspect;
    sky.asp.value = w / h;
    // İsim ekranın enini doldurur: masaüstünde tek satır, telefonda iki satır
    const two = w < 600, key = two ? 'm' : 'd', depthK = (16 + 3.2) / 16;
    rows[key] ||= buildName(two ? ['EGE', 'KAVLAK'] : ['EGE KAVLAK'], two ? .26 : .2);
    nameG.clear(); nameG.add(rows[key]);
    const wide = Math.min(halfW * 2 * (small ? .9 : .925), small ? 99 : 4.05 / rows[key].userData.h) * depthK;
    rows[key].scale.setScalar(wide);
    nameTop = (4 - (small ? 80 : 94) / h * 8) * depthK - rows[key].userData.h * wide;
    const top = journey.getBoundingClientRect().top;
    stops = [...journey.querySelectorAll('[data-stop]')].map(el => ({ n: el.dataset.stop, y: el.getBoundingClientRect().top - top, pose: pose(el.dataset.stop) }));
  };
  const readScroll = () => {
    const y = -journey.getBoundingClientRect().top;
    let i = 0;
    while (i < stops.length - 2 && y >= stops[i + 1].y) i++;
    const f = THREE.MathUtils.clamp((y - stops[i].y) / (stops[i + 1].y - stops[i].y), 0, 1);
    return i + THREE.MathUtils.smootherstep(f, .22, .96);
  };

  /* ── Elle çevirme ve fare paralaksı ── */
  let drag = null, extra = 0, vel = 0, spinLeft = 0; const mouse = new THREE.Vector2(), look = new THREE.Vector2();
  addEventListener('pointermove', e => {
    mouse.set(e.clientX / W * 2 - 1, e.clientY / H * 2 - 1);
    if (!drag) return;
    const d = (e.clientX - drag.x) / (small ? 170 : 280);
    drag.x = e.clientX; drag.moved += Math.abs(d); extra -= d; vel = -d * 60;
    host.classList.toggle('grabbing', drag.moved > .02);
    if (still) frameOnce();
  });
  host.addEventListener('pointerdown', e => { drag = { x: e.clientX, moved: 0 }; vel = 0; });
  const drop = () => { if (drag) vel = drag.moved > .02 ? THREE.MathUtils.clamp(vel, -5, 5) : 0; drag = null; host.classList.remove('grabbing'); };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);

  /* ── Işık ve gökyüzü ── */
  const isNight = () => document.documentElement.getAttribute('data-theme') === 'dark';
  let night = +isNight(), ink = '';
  const c1 = new THREE.Color(), c2 = new THREE.Color(), v2 = new THREE.Vector3();
  const clockEl = document.getElementById('scene-clock');
  const mix = (get, A, B, f) => lerp(lerp(get(A[0]), get(A[1]), night), lerp(get(B[0]), get(B[1]), night), f);
  const mixC = (out, get, A, B, f) => { c1.lerpColors(get(A[0]), get(A[1]), night); c2.lerpColors(get(B[0]), get(B[1]), night); return out.lerpColors(c1, c2, f); };
  const light = (na, nb, f, cur) => {
    const A = MOOD[na], B = MOOD[nb];
    mixC(sky.top.value, m => m.sky[0], A, B, f); mixC(sky.mid.value, m => m.sky[1], A, B, f); mixC(sky.low.value, m => m.sky[2], A, B, f);
    sky.sun.value.set(mix(m => m.sun[0], A, B, f), mix(m => m.sun[1], A, B, f)); sky.sunK.value = mix(m => m.sun[2], A, B, f); mixC(sky.sunC.value, m => m.sunC, A, B, f);
    sky.stars.value = mix(m => m.stars, A, B, f);
    mixC(key.color, m => m.key, A, B, f); key.intensity = mix(m => m.keyI, A, B, f);
    mixC(hemi.color, m => m.hemi[0], A, B, f); mixC(hemi.groundColor, m => m.hemi[1], A, B, f); hemi.intensity = mix(m => m.hemiI, A, B, f);
    scene.environmentIntensity = mix(m => m.env, A, B, f);
    const tx = cur.x, ty = cur.y + G * cur.s * (at > .5 || final ? .95 : .2);
    key.target.position.set(tx, ty, 0);
    key.position.set(tx + mix(m => m.dir[0], A, B, f), ty + mix(m => m.dir[1], A, B, f), mix(m => m.dir[2], A, B, f)).sub(key.target.position).normalize().multiplyScalar(16).add(key.target.position);
    const L = mix(m => m.lamp, A, B, f);
    model.lamps.forEach(set => set(L));
    mats.window.emissiveIntensity = L * 1.9;
    mats.bulb.color.setScalar(.75 + L * .6);
    airMat.uniforms.c.value.copy(sky.mid.value).lerp(c1.set('#ffffff'), .35); airMat.uniforms.k.value = .34;
    clouds.mat.color.copy(sky.low.value).lerp(c1.set('#ffffff'), .62); clouds.mat.emissive.copy(sky.mid.value); clouds.mat.emissiveIntensity = .22;
    trail.material.color.copy(clouds.mat.color);
    const m = f > .5 ? B : A, want = night > .5 ? 'light' : m[0].ink;
    if (want !== ink) { ink = want; document.documentElement.dataset.ink = ink; }
    if (clockEl && !final) { const h = lerp(A[0].clock, B[0].clock, f), s = `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`; if (clockEl.textContent !== s) clockEl.textContent = s; }
  };

  const rig = model.confettiRig(scene, still);
  const confetti = () => rig.fire(world.position.x, world.position.y + (G + .25) * world.scale.x, .4, .82 * world.scale.x);

  /* ── Kare ── */
  const cur = {};
  let clock = 0, first = true;
  const frame = dt => {
    clock += dt; time.value = clock;
    final = contact.getBoundingClientRect().top < H && journey.getBoundingClientRect().bottom < 0;
    const to = readScroll();
    at = still || first ? (still ? Math.round(to) : to) : THREE.MathUtils.damp(at, to, 6.5, dt); first = false;
    let A, B, f;
    if (final) { A = B = { n: 'contact', pose: pose('contact') }; f = 0; }
    else { const i = Math.min(stops.length - 2, Math.floor(at)); f = at - i; A = stops[i]; B = stops[i + 1]; }
    for (const k in A.pose) cur[k] = lerp(A.pose[k], B.pose[k], f);
    if (!final) cur.s *= 1 - Math.sin(f * Math.PI) * .16;                     // duraklar arasında kamera hafifçe geri çekilir
    if (!final && f > 0) cur.y += Math.sin(f * Math.PI) * .35;

    const free = final ? 1 : THREE.MathUtils.clamp(1 - at * 2, 0, 1);
    if (!drag) {
      extra += vel * dt; vel *= Math.exp(-dt * 1.8);
      if (spinLeft > 0) { const d = Math.min(spinLeft, dt * 4.2); extra += d; spinLeft -= d; }
      else { extra += dt * .045 * free; if (free < 1 && Math.abs(vel) < .6) extra = THREE.MathUtils.damp(extra, Math.round(extra / TAU) * TAU, 4 * (1 - free), dt); }
    }
    if (still && at > .5 && !final && !drag) extra = 0;
    look.lerp(mouse, 1 - Math.exp(-dt * 3));
    world.position.set(cur.x, cur.y, 0); world.scale.setScalar(cur.s);
    world.rotation.set(cur.tilt + (still ? 0 : look.y * .03), still ? 0 : look.x * .07, 0);
    wheel.rotation.z = cur.roll + extra;
    cam.position.set(still ? 0 : look.x * .28, still ? 0 : -look.y * .16, 16); cam.lookAt(0, 0, 0);

    const want = +isNight(); night = still ? want : THREE.MathUtils.damp(night, want, 4, dt);
    light(A.n, B.n, f, cur);
    for (const fn of jobs) fn(clock, dt);
    fly(clock, dt); rig.step(clock, dt);
    const up = THREE.MathUtils.clamp(at, 0, 1);
    nameG.visible = !final && at < .98;
    nameG.position.set(0, nameTop + up * up * 9, -3.2); nameG.rotation.x = -up * .5;
  };

  const ray = new THREE.Raycaster();
  host.addEventListener('click', e => {
    ray.setFromCamera(new THREE.Vector2(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2), cam);
    if (ray.ray.distanceToPoint(pl.getWorldPosition(v2)) < .55) loop = 1;
    else if (Math.round(at) === 4 && !final) confetti();
  });

  window.World = { plane: () => { loop = 1; flight = -(wheel.rotation.z - cur.roll) * 0 - .8; }, confetti, spin: () => { spinLeft = TAU; } };
  return {
    frame, resize,
    visible: () => journey.getBoundingClientRect().bottom > 0 || contact.getBoundingClientRect().top < innerHeight,
    fonts: () => paintSign(0),
    ready: () => document.documentElement.classList.add('scene-ready'),
  };
});
