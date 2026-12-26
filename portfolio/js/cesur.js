/**
 * cesur.js — "Cesur" tasarımının 3D sahnesi
 *
 * Tek renk bir stüdyoda üç katlı bina gibi duran dev E-G-E harfleri:
 *   E → Ekran (kod) · G → Gezi · E → Etkinlik
 * Zemin, duvar ve harfler hep aynı renktir; yalnızca rafların içi renklidir.
 * Sayfa kaydıkça renk değişir, sırası gelmeyen harfler zeminin altına iner.
 *
 * Modeller js/3d/models.js'te (gezegen tasarımıyla ortak).
 * window.World = { plane(), confetti(), spin() }  (js/world.js'teki terminal kullanır)
 */
import * as THREE from './vendor/three.min.js';
import { Kit, C, TAU, rad, mats, onFloor } from './3d/kit.js';
import * as model from './3d/models.js';
import { createStage3D } from './3d/engine.js';

const host = document.getElementById('scene');
const journey = document.getElementById('journey');
const EN = window.LANG === 'en';

/* Harf ölçüleri */
const H = 6.6, T = .95, GAP = (H - T * 3) / 2, D = 2.3;
const FLOOR1 = T, FLOOR2 = T * 2 + GAP;                       // alt ve üst raf
const LETTERS = [{ x: -4.25, w: 3.3 }, { x: 0, w: 4.2 }, { x: 4.25, w: 3.3 }];

/* Renkler: [açık tema, koyu tema]; ink = üstündeki yazının rengi */
const MOOD = {
  hero:    { mono: ['#ef4300', '#8f2600'], key: 2.1, hemi: 1.0, env: .3, lamp: [.12, .9], ink: ['dark', 'light'] },
  kod:     { mono: ['#0d28e6', '#0a1a78'], key: 1.9, hemi: .95, env: .3, lamp: [.45, .95], ink: ['light', 'light'] },
  gezi:    { mono: ['#f2b000', '#6e4700'], key: 2.1, hemi: .95, env: .28, lamp: [.2, .95], ink: ['dark', 'light'] },
  sahne:   { mono: ['#3a1686', '#250d5c'], key: 1.7, hemi: .6, env: .06, lamp: [1, 1], ink: ['light', 'light'], keyC: '#9a86ff' },
  contact: { mono: ['#ef4300', '#8f2600'], key: 2.1, hemi: 1.0, env: .3, lamp: [.12, .9], ink: ['dark', 'light'] },
};
for (const m of Object.values(MOOD)) { m.mono = m.mono.map(c => new THREE.Color(c)); m.keyC = new THREE.Color(m.keyC || '#fff3e2'); }

createStage3D({ host, fail: () => journey.classList.add('no-gl') }, ({ scene, cam, still, frameOnce }) => {
  const jobs = [], anim = fn => jobs.push(fn);
  const mono = new THREE.MeshLambertMaterial({ toneMapped: false });   // yansıma yok: renk olduğu gibi kalsın

  /* Stüdyo: zemin duvara yumuşak bir kavisle döner */
  {
    const prof = [[26, 0], [-4, 0]];
    for (let i = 1; i <= 14; i++) { const a = i / 14 * Math.PI / 2; prof.push([-4 - Math.sin(a) * 7, 7 - Math.cos(a) * 7]); }
    prof.push([-11, 44]);
    const pos = [], idx = [];
    prof.forEach(([z, y], i) => { pos.push(-70, y, z, 70, y, z); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mono); m.receiveShadow = true; scene.add(m);
  }

  const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1);
  const key = new THREE.DirectionalLight('#fff3e2', 2.6);
  key.castShadow = true; key.shadow.mapSize.setScalar(innerWidth < 900 ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -11, right: 11, top: 11, bottom: -9, near: 1, far: 44 });
  key.shadow.normalBias = .035; key.shadow.radius = 6;
  key.position.set(-8, 14, 14); key.target.position.set(0, 2.6, 0);
  scene.add(hemi, key, key.target);

  /* Harflerin gövdesi */
  const group = LETTERS.map(({ x }) => { const g = new THREE.Group(), tilt = new THREE.Group(); g.position.x = x; g.add(tilt); scene.add(g); return { g, tilt }; });
  const slab = (list, x, y, w, h, d = D) => { const b = new THREE.RoundedBoxGeometry(w, h, d, 3, .07); b.translate(x, y + h / 2, 0); list.push(b.index ? b.toNonIndexed() : b); };
  const mount = (i, list) => { const m = new THREE.Mesh(THREE.mergeGeometries(list), mono); m.castShadow = m.receiveShadow = true; group[i].tilt.add(m); };
  for (const i of [0, 2]) {
    const w = LETTERS[i].w, l = [];
    slab(l, -w / 2 + T / 2, 0, T, H);
    for (const y of [0, T + GAP, H - T]) slab(l, .02, y, w - .04, T);
    slab(l, T / 2, .1, w - T, H - .2, .12);                    // arka duvar: rafların içi kapalı görünsün
    l[l.length - 1].translate(0, 0, -D / 2 + .1);
    mount(i, l);
  }
  {
    const w = LETTERS[1].w, l = [];
    slab(l, -w / 2 + T / 2, 0, T, H);
    slab(l, 0, 0, w, T); slab(l, 0, H - T, w, T);
    slab(l, w / 2 - T / 2, 0, T, T * 2 + GAP);                 // sağ alt duvar
    slab(l, w / 2 - 1.02, T + GAP, 2.04, T);                   // G'nin kolu
    slab(l, w / 2 - T / 2, H - T - .62, T, .8);                // üst uç
    slab(l, 0, .1, w - .3, H - .2, .12); l[l.length - 1].translate(0, 0, -D / 2 + .1);
    mount(1, l);
  }

  let at = 0, final = false;
  const near = i => () => final || at < .7 || Math.abs(at - i) < 1.1;
  const shelf = (i, x, y, z, s) => onFloor(group[i].tilt, anim, x, y, z, s);
  const painters = [], spill = [];

  /* E → Ekran: üstte çalışma masası, altta telefonlar ve sunucu */
  {
    const c = shelf(0, .46, FLOOR2, -.22, 1.42);
    model.desk(c, near(1), true);
    const b = shelf(0, .46, FLOOR1, 0, 1.42);
    model.rack(b, -.56, -.3, .25, 1.02);
    const ph = [model.phone(b, -.08, .02, .1, 'shift'), model.phone(b, .46, .16, -.16, 'chat')];
    painters.push(() => ph.forEach(p => p(0)));
    let n = -1;
    anim(t => { if (near(1)() && Math.floor(t * 12) !== n) { n = Math.floor(t * 12); ph[n % 2](t); } });
    model.cat(b, -.42, .5, .5, 0, '#d98a3d');
    b.P(.84, .5, .3); b.k.use('gloss').cyl(.05, .042, .11, C.orange, [-.62, 0, .06], 24).use('solid');
    b.k.build(b.parent);
  }
  /* G → Gezi: altta İstanbul, kolun üstünde Amerika */
  {
    const a = shelf(1, 0, FLOOR1, 0, 1.72), { k, P } = a;
    model.galata(a, -.42, -.12, 1.02);
    model.house(a, .02, -.36, .24, .46, '#e9d9b8'); model.house(a, .3, -.38, .25, .56, '#d9876a'); model.house(a, .56, -.34, .22, .4, '#9fb3b0');
    model.house(a, .1, -.06, .2, .28, '#c96f52', .05); model.house(a, .4, -.08, .21, .34, '#d9b25e', -.05);
    for (const [x, z] of [[-.12, -.1], [.6, .02]]) { P(x, z); k.cyl(.012, .016, .06, C.walnut, [0, -.02, 0], 8).ball(.045, C.leaf3, [0, .2, 0], [1, 3.6, 1]); }
    P(0, .3); k.use('metal').box(1.3, .006, .008, C.steel, [0, .001, -.035]).box(1.3, .006, .008, C.steel, [0, .001, .035]).use('solid');
    P(-.5, .5, .3); k.use('gloss').box(.17, .22, .09, C.teal, [0, 0, 0], undefined, .022).use('metal').rope([[-.03, .21, 0], [-.03, .3, 0], [.03, .3, 0], [.03, .21, 0]], .004, C.ink, 14).use('solid').box(.172, .012, .092, C.white, [0, .06, 0]).box(.172, .012, .092, C.white, [0, .14, 0]);
    model.cat(a, -.26, .52, -.4, 0, '#6b6f7d');
    k.build(a.parent);
    const tr = model.tram(), track = a.group(0, .3); track.add(tr);
    anim(t => { tr.position.x = Math.sin(t * .4) * .34; });
    model.gulls(a, .1, .2, 1.1, 3, .4);

    const u = shelf(1, 1.05, FLOOR2, 0, 1.62), q = u.k;
    u.P(0, .24); q.box(1.24, .012, .4, C.road, [0, -.004, 0], undefined, .001); for (let i = -4; i <= 4; i++) q.box(.07, .003, .014, C.amber, [i * .14, .008, 0]);
    const paint = model.roadSign(u, .1, -.26, -.08); painters.push(() => paint(0));
    model.cactus(u, -.48, -.2, 1.15); model.cactus(u, .56, -.34, 1.3); model.cactus(u, -.3, .56, .6);
    u.P(-.38, -.42); q.puff(.12, C.rock, [0, .03, 0], 3).puff(.08, C.rock2, [.13, .01, .05], 5);
    q.build(u.parent);
    const v = model.van(), road = u.group(0, .24); road.add(v); v.scale.setScalar(1.05);
    anim(t => { v.position.x = -.05 + Math.sin(t * .5) * .2; v.position.y = .008 + Math.abs(Math.sin(t * 10)) * .003; });
  }
  /* E → Etkinlik: altta sahne ve kalabalık, üstte kontrol masası */
  {
    const c = shelf(2, .48, FLOOR1, -.16, 1.06);
    model.stage(c, near(3), '#fff1d6'); c.k.build(c.parent);
    model.crowd(shelf(2, .48, FLOOR1, -.16, 1.06), { cols: 13, rows: 5, active: near(3) });
    // Yere taşan kalabalık: yalnızca etkinlik durağında ve sayfanın sonunda
    const kids = new Set(group[2].tilt.children);
    model.crowd(shelf(2, .1, 0, D / 2, 1.75), { cols: 17, rows: 4, x0: -.9, z0: .16, dz: .15, active: near(3) });
    spill.push(...group[2].tilt.children.filter(o => !kids.has(o)));
    const g = shelf(2, .48, FLOOR2, -.1, 1.28);
    model.control(g, near(3));
    g.P(0, 0);
    model.stringLights(g, [[-.9, 1.36, .7], [-.45, 1.2, .74], [0, 1.28, .74], [.45, 1.2, .74], [.9, 1.36, .7]], 11);
    g.k.build(g.parent);
  }

  /* Uçak harflerin arasından geçer */
  const { g: pl, prop } = model.plane(); pl.scale.setScalar(1.9); scene.add(pl);
  let flight = 0, loop = 0;
  const p0 = new THREE.Vector3(), p1 = new THREE.Vector3();
  const route = (a, out) => { const all = at < .5 || final; return out.set(cur.tx + Math.cos(a) * (all ? 7.2 : 3.4), (all ? 5.1 : 5.7) + Math.sin(a * 2 + .6) * .45, Math.sin(a) * 2.7 - (all ? .1 : .6)); };
  const fly = (t, dt) => {
    flight += dt * (.3 + loop * .9); loop = Math.max(0, loop - dt * .42);
    route(flight, p0); route(flight + .02, p1);
    pl.position.copy(p0); pl.lookAt(p1); pl.rotateY(-Math.PI / 2); pl.rotateX(-.35 + (loop > 0 ? (1 - loop) * TAU * 2 : 0));
    prop.rotation.x = t * 34;
  };

  /* ── Kamera ── */
  const cur = { tx: 0 };
  let W = 1, Hh = 1, small = false, stops = [], asp = 1.6;
  const contact = document.getElementById('contact');
  const K = 2 * Math.tan(rad(14));                               // 1 birim uzaklıkta görünen yükseklik
  const ORDER = ['hero', 'kod', 'gezi', 'sahne'];
  /** t: bakılan nokta, d: uzaklık, az/el: açı, sx/sy: konunun ekrandaki kayması (yarı ekran oranı), up: harflerin yüksekliği */
  const pose = n => {
    const all = n === 'hero' || n === 'contact', i = ORDER.indexOf(n) - 1;
    if (all) {
      const d = small ? 21 : Math.max(12.9 / (asp * K), 9.35 / K) + D / 2;
      return { tx: 0, ty: 3.3, tz: 0, d, az: small ? .3 : .09, el: small ? .13 : .1, sx: 0, sy: small ? .3 : .13, up: [1, 1, 1], pan: small ? 1 : 0 };
    }
    const L = LETTERS[i], d = small ? Math.max(6.9 / (.47 * K), 4.9 / (asp * K)) : Math.max(7.5 / K, (L.w + 1) / (.5 * asp * K)) + D / 2;
    return { tx: L.x, ty: H / 2, tz: 0, d, az: [.34, -.12, .3][i], el: small ? .16 : .13, sx: small ? 0 : .46, sy: small ? .47 : -.02, up: [0, 1, 2].map(j => +(j === i)), pan: 0 };
  };
  const resize = (w, h) => {
    W = w; Hh = h; asp = w / h; small = w < 900;
    const top = journey.getBoundingClientRect().top;
    stops = [...journey.querySelectorAll('[data-stop]')].map(el => ({ n: el.dataset.stop, y: el.getBoundingClientRect().top - top, pose: pose(el.dataset.stop) }));
  };
  const readScroll = () => {
    const y = -journey.getBoundingClientRect().top;
    let i = 0;
    while (i < stops.length - 2 && y >= stops[i + 1].y) i++;
    return i + THREE.MathUtils.smootherstep(THREE.MathUtils.clamp((y - stops[i].y) / (stops[i + 1].y - stops[i].y), 0, 1), .16, .94);
  };

  /* ── Etkileşim: harfin üstüne gelince kalkar, sürükleyince döner, tıklayınca durağına gider ── */
  const mouse = new THREE.Vector2(9, 9), look = new THREE.Vector2(), ray = new THREE.Raycaster();
  const boxes = LETTERS.map(({ x, w }) => new THREE.Box3(new THREE.Vector3(x - w / 2, 0, -D / 2), new THREE.Vector3(x + w / 2, H, D / 2)));
  let hover = -1, drag = null, extra = 0, vel = 0, spinT = 0;
  const lift = [0, 0, 0], hop = [0, 0, 0];
  const pick = () => { if (mouse.x > 5) return -1; ray.setFromCamera(new THREE.Vector2(mouse.x, -mouse.y), cam); let best = -1, bd = 1e9; boxes.forEach((b, i) => { if (lift[i] < .8) return; const p = ray.ray.intersectBox(b, p0); if (p) { const d = p.distanceTo(cam.position); if (d < bd) { bd = d; best = i; } } }); return best; };
  addEventListener('pointermove', e => {
    mouse.set(e.clientX / W * 2 - 1, e.clientY / Hh * 2 - 1);
    if (!drag) return;
    const d = (e.clientX - drag.x) / 260; drag.x = e.clientX; drag.moved += Math.abs(d); extra += d; vel = d * 60;
    host.classList.toggle('grabbing', drag.moved > .02);
    if (still) frameOnce();
  });
  host.addEventListener('pointerdown', e => { drag = { x: e.clientX, moved: 0 }; vel = 0; });
  let dragged = false;
  const drop = () => { if (drag) { dragged = drag.moved > .02; vel = dragged ? THREE.MathUtils.clamp(vel, -5, 5) : 0; } drag = null; host.classList.remove('grabbing'); };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  host.addEventListener('click', e => {
    if (dragged) { dragged = false; return; }
    mouse.set(e.clientX / W * 2 - 1, e.clientY / Hh * 2 - 1);
    const i = pick();
    if (i < 0) return;
    if (at < .5 || final) document.getElementById(['kod', 'gezi', 'etkinlik'][i])?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
    else if (i === 2) confetti(); else hop[i] = 1;
  });
  const rig = model.confettiRig(scene, still);
  const confetti = () => (at > 2.5 && !final ? rig.fire(LETTERS[2].x + .48, FLOOR1 + 1.3, .4, 1, .8) : rig.fire(0, 3, 2, 5, 1.8));

  /* ── Harflerin altındaki etiketler ── */
  const pins = [...document.querySelectorAll('.pin')].map(el => ({ el, i: +el.dataset.letter }));
  const placePins = () => pins.forEach(({ el, i }) => {
    const o = final ? 0 : THREE.MathUtils.clamp(1 - at * 5, 0, 1);
    el.style.opacity = o; el.style.visibility = o > .05 ? 'visible' : 'hidden';
    if (o <= .05) return;
    p0.set(LETTERS[i].x - LETTERS[i].w / 2, T * .62, D / 2).project(cam);
    el.style.transform = `translate(${((p0.x + 1) / 2 * W).toFixed(1)}px, ${((1 - p0.y) / 2 * Hh).toFixed(1)}px)`;
  });

  /* ── Kare ── */
  const lerp = THREE.MathUtils.lerp, damp = THREE.MathUtils.damp;
  const isNight = () => +(document.documentElement.getAttribute('data-theme') === 'dark');
  let night = isNight(), ink = '', clock = 0, first = true;
  const c1 = new THREE.Color(), c2 = new THREE.Color(), right = new THREE.Vector3(), upv = new THREE.Vector3(), tgt = new THREE.Vector3();
  const backOut = x => { const c = 1.35, y = x - 1; return 1 + (c + 1) * y * y * y + c * y * y; };
  const frame = dt => {
    clock += dt;
    final = contact.getBoundingClientRect().top < Hh && journey.getBoundingClientRect().bottom < 0;
    const to = readScroll();
    at = still ? Math.round(to) : first ? to : damp(at, to, 6, dt);
    let A, B, f;
    if (final) {
      // Sayfanın sonu: üç harf iletişim bölümünün altından tek tek yükselir
      const d = Math.max(12.9 / (asp * K), H / (.52 * K)), p = { tx: 0, ty: H / 2, tz: 0, d: d + D / 2, az: small ? .2 : .06, el: .12, sx: 0, sy: small ? -.36 : -.4, pan: 0 };
      const far = 1 - (contact.getBoundingClientRect().bottom - Hh) / (Hh * .5);
      p.up = [0, 1, 2].map(i => +(far > .25 + i * .14)); A = B = { n: 'contact', pose: p }; f = 0;
    }
    else { const i = Math.min(stops.length - 2, Math.floor(at)); f = at - i; A = stops[i]; B = stops[i + 1]; }
    for (const k in A.pose) if (k !== 'up') cur[k] = lerp(A.pose[k], B.pose[k], f);
    if (!final) cur.d += Math.sin(f * Math.PI) * 3;                 // renk değişirken kamera açılır
    night = still ? isNight() : damp(night, isNight(), 4, dt);

    /* renk ve ışık */
    const a = MOOD[A.n], b = MOOD[B.n], pick2 = m => typeof m === 'number' ? m : lerp(m[0], m[1], night), mix = k => lerp(pick2(a[k]), pick2(b[k]), f);
    c1.lerpColors(a.mono[0], a.mono[1], night); c2.lerpColors(b.mono[0], b.mono[1], night); mono.color.lerpColors(c1, c2, f);
    key.color.lerpColors(a.keyC, b.keyC, f); key.intensity = mix('key') * (1 - night * .45); hemi.intensity = mix('hemi') * (1 - night * .3); scene.environmentIntensity = mix('env');
    hemi.color.copy(mono.color).lerp(c1.set('#ffffff'), .72); hemi.groundColor.copy(mono.color).lerp(c1.set('#ffffff'), .35);
    const L = mix('lamp'); model.lamps.forEach(set => set(L)); mats.window.emissiveIntensity = L * 1.9; mats.bulb.color.setScalar(.75 + L * .6);
    const want = (f > .5 ? b : a).ink[night > .5 ? 1 : 0];
    if (want !== ink) { ink = want; document.documentElement.dataset.ink = ink; }

    /* harfler */
    if (!drag) { extra += vel * dt; vel *= Math.exp(-dt * 2.2); if (Math.abs(vel) < .5) extra = damp(extra, Math.round(extra / TAU) * TAU, 2.6, dt); }
    spinT = Math.max(0, spinT - dt * .55);
    const h = still || final ? -1 : pick();
    if (h !== hover) { hover = h; host.style.cursor = h >= 0 ? 'pointer' : ''; }
    group.forEach(({ g, tilt }, i) => {
      const u = lerp(A.pose.up[i], B.pose.up[i], f), order = first && !still ? 0 : u;
      lift[i] = still ? u : damp(lift[i], order, first ? 99 : 4.2 - i * .35, dt);
      hop[i] = damp(hop[i], 0, 3.4, dt);
      g.position.y = -(1 - backOut(THREE.MathUtils.clamp(lift[i], 0, 1))) * (H + 2.2) + (hover === i && at < .5 ? .001 : 0) + Math.sin(hop[i] * Math.PI) * .5;
      g.visible = lift[i] > .004;
      const spin = spinT > 0 ? THREE.MathUtils.smootherstep(THREE.MathUtils.clamp((1 - spinT) * 1.6 - i * .2, 0, 1), 0, 1) * TAU : 0;
      tilt.rotation.y = damp(tilt.rotation.y - spin, hover === i && at < .5 ? .16 : 0, 6, dt) + spin;
      if (!still && at > .5 && !final) tilt.rotation.y = extra + look.x * .1 + spin; else if (still) tilt.rotation.y = extra;
    });

    /* kamera */
    if (mouse.x < 5) look.lerp(mouse, 1 - Math.exp(-dt * 3));
    const az = cur.az + (at < .5 || final ? extra * .3 : 0) + (still ? 0 : look.x * .06), el = cur.el - (still ? 0 : look.y * .03);
    tgt.set(cur.tx + (cur.pan && !still ? Math.sin(clock * .28) * 3.9 * cur.pan : 0), cur.ty, cur.tz);
    cam.position.set(tgt.x + Math.sin(az) * Math.cos(el) * cur.d, tgt.y + Math.sin(el) * cur.d, tgt.z + Math.cos(az) * Math.cos(el) * cur.d);
    cam.lookAt(tgt); cam.updateMatrixWorld();
    right.setFromMatrixColumn(cam.matrixWorld, 0); upv.setFromMatrixColumn(cam.matrixWorld, 1);
    const half = cur.d * K / 2;
    cam.position.addScaledVector(right, -cur.sx * half * asp).addScaledVector(upv, -cur.sy * half);
    if (cam.position.y < .25) cam.position.y = .25;
    cam.updateMatrixWorld();

    for (const o of spill) o.visible = final || at > 2.2;
    for (const fn of jobs) fn(clock, dt);
    pl.visible = !final || lift[0] > .5;
    fly(clock, dt); rig.step(clock, dt); placePins();
    first = false;
  };

  window.World = { plane: () => { loop = 1; flight = at < .5 ? 1.2 : .4; }, confetti, spin: () => { spinT = 1; } };
  return {
    frame, resize,
    visible: () => journey.getBoundingClientRect().bottom > 0 || contact.getBoundingClientRect().top < innerHeight,
    fonts: () => painters.forEach(p => p()),
    ready: () => document.documentElement.classList.add('scene-ready'),
  };
});
