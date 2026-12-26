/**
 * kit.js — modelleme araçları
 *
 * Kit, küçük parçaları (yuvarlatılmış kutu, silindir, küre, halat…) toplayıp
 * malzeme başına tek geometride birleştirir; her durak birkaç çizim çağrısıyla biter.
 * Parçaların yere yakın ve aşağı bakan yüzleri hafifçe koyulaştırılır (ucuz ortam gölgesi).
 */
import * as THREE from '../vendor/three.min.js';
import { WORDS } from './letters.js';

export const R = 2;             // deniz seviyesi
export const G = 2.07;          // durakların düz zemini
export const TAU = Math.PI * 2;
export const rad = d => d * Math.PI / 180;
export const M = () => new THREE.Matrix4();

/** Durakların gezegen çevresindeki açıları */
export const ANGLE = { pist: rad(-51), kod: 0, istanbul: rad(82), amerika: rad(168), sahne: rad(258) };

export const C = {
  ink: '#191c2c', coal: '#2a2e42', steel: '#8d94a8', silver: '#c9cedb', white: '#f6f3ec', bone: '#e6dcc8',
  orange: '#ea4000', amber: '#ffa91a', teal: '#157f78', sky: '#7fb7d6', navy: '#22386b', rose: '#d9727a',
  walnut: '#6b3f27', oak: '#c48a55', stone: '#d3c3a4', stone2: '#b9a684', roof: '#b4452b', lead: '#5f7391',
  rock: '#c4603a', rock2: '#9c4429', rock3: '#e08a55', leaf: '#4d7f46', leaf2: '#6c9a4c', leaf3: '#2f6243', road: '#34374a',
  skin: ['#f0c6a0', '#d99f73', '#a86c45', '#7a4a2f'],
};

/* ── Malzemeler ── */
export const mats = {
  solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .68, metalness: 0 }),
  gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: .08 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .75 }),
  window: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .2, emissive: '#ffb74a', emissiveIntensity: 0 }),
  bulb: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
};
const CASTS = { solid: 1, gloss: 1, metal: 1 };

export class Kit {
  constructor() { this.parts = {}; this.base = M(); this.mat = 'solid'; this.ground = true; }
  use(mat) { this.mat = mat; return this; }

  /** Gezegen yüzeyinde (x: çevre boyunca, z: izleyiciye doğru) dik duran bir yer seç */
  at(x, z = 0, turn = 0, scale = 1, h = G) {
    this.base = M().makeRotationZ(-x / G)
      .multiply(M().makeRotationX(z / G))
      .multiply(M().makeTranslation(0, h, 0))
      .multiply(M().makeRotationY(turn))
      .multiply(M().makeScale(scale, scale, scale));
    this.ground = true;
    return this;
  }
  /** Düz zeminde bir yer (harf tasarımı): x, y, z konumu */
  put(x, y, z, turn = 0, scale = 1) {
    this.base = M().makeTranslation(x, y, z).multiply(M().makeRotationY(turn)).multiply(M().makeScale(scale, scale, scale));
    this.ground = true;
    return this;
  }
  /** Gezegenden bağımsız model (araç, uçak…) */
  free() { this.base = M(); this.ground = false; return this; }

  add(geo, color, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0]) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv'); g.deleteAttribute('uv1');
    g.applyMatrix4(M().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
    const c = new THREE.Color(color), p = g.attributes.position, nrm = g.attributes.normal, a = new Float32Array(p.count * 3);
    const flat = this.mat === 'bulb' || this.mat === 'window';
    for (let i = 0; i < p.count; i++) {
      let k = 1;
      if (!flat) {
        k = .86 + .14 * (nrm.getY(i) * .5 + .5);
        if (this.ground) k *= .7 + .3 * THREE.MathUtils.smoothstep(p.getY(i), -.02, .16);
      }
      a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.applyMatrix4(this.base);
    (this.parts[this.mat] ||= []).push(g);
    return this;
  }
  // box / cyl / cone: y her zaman parçanın alt kenarıdır
  box(w, h, d, c, [x, y, z] = [0, 0, 0], r, round) {
    const m = Math.min(w, h, d);
    const geo = m < .012 || Math.max(w, h, d) < .05 ? new THREE.BoxGeometry(w, h, d) : new THREE.RoundedBoxGeometry(w, h, d, 2, round ?? Math.min(m * .24, .022));
    return this.add(geo, c, [x, y + h / 2, z], r);
  }
  cyl(r1, r2, h, c, [x, y, z] = [0, 0, 0], seg = 20, r) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), c, [x, y + h / 2, z], r); }
  /** Köşeleri keskin kalan çok kenarlı gövde (çatı, kaya) */
  prism(r1, r2, h, c, [x, y, z] = [0, 0, 0], seg = 4, r) {
    const g = new THREE.CylinderGeometry(r1, r2, h, seg).toNonIndexed();
    g.computeVertexNormals();
    return this.add(g, c, [x, y + h / 2, z], r);
  }
  ball(r, c, p, [sx, sy, sz] = [1, 1, 1], rot, detail = 3) {
    const g = new THREE.IcosahedronGeometry(r, detail);
    g.scale(sx, sy, sz);
    return this.add(g, c, p, rot);
  }
  /** Yaprak kümesi: hafif girintili küre */
  puff(r, c, p, seed = 0) {
    const g = new THREE.IcosahedronGeometry(r, 3), q = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < q.count; i++) {
      v.fromBufferAttribute(q, i);
      const n = v.clone().normalize();
      v.multiplyScalar(1 + .1 * Math.sin(n.x * 6 + seed) * Math.sin(n.y * 7 + seed * 2) + .07 * Math.sin(n.z * 9 + seed * 3));
      q.setXYZ(i, v.x, v.y * .94, v.z);
    }
    const merged = THREE.mergeVertices((g.deleteAttribute('uv'), g.deleteAttribute('normal'), g), 1e-4);
    merged.computeVertexNormals();
    return this.add(merged, c, p);
  }
  capsule(r, len, c, p, rot) { return this.add(new THREE.CapsuleGeometry(r, len, 4, 12), c, p, rot); }
  lathe(pts, c, p = [0, 0, 0], seg = 32) { return this.add(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), seg), c, p); }
  ring(r, t, c, p, rot, arc = TAU) { return this.add(new THREE.TorusGeometry(r, t, 8, 32, arc), c, p, rot); }
  rope(pts, r, c, seg = 24) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 6), c); }

  build(parent, { shadow = true } = {}) {
    for (const [name, list] of Object.entries(this.parts)) {
      const m = new THREE.Mesh(THREE.mergeGeometries(list), mats[name]);
      m.castShadow = shadow && !!CASTS[name];
      m.receiveShadow = !!CASTS[name];
      parent.add(m);
    }
    this.parts = {};
    return parent;
  }
}

/* ── 3D harfler ── */
const letterCache = {};
function letterGeometry(path, depth, bevel) {
  const key = path.length + path.slice(0, 40) + depth;
  if (letterCache[key]) return letterCache[key].clone();
  const sp = new THREE.ShapePath(), t = path.split(' ');
  for (let i = 0; i < t.length;) {
    const op = t[i++], n = k => +t[i + k] / 710;       // büyük harf yüksekliği = 1
    if (op === 'M') { sp.moveTo(n(0), n(1)); i += 2; }
    else if (op === 'L') { sp.lineTo(n(0), n(1)); i += 2; }
    else if (op === 'Q') { sp.quadraticCurveTo(n(0), n(1), n(2), n(3)); i += 4; }
    else if (op === 'C') { sp.bezierCurveTo(n(0), n(1), n(2), n(3), n(4), n(5)); i += 6; }
  }
  const g = new THREE.ExtrudeGeometry(sp.toShapes(), { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * .7, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, -depth / 2);
  letterCache[key] = g;
  return g.clone();
}
/** Kelimenin harfleri: [{ geo (sol alt köşe 0,0; yükseklik 1), x, w }] ve toplam genişlik */
export function letters(word, depth = .2, bevel = .014) {
  const d = WORDS[word];
  return { width: d.w / 710, list: d.l.map(([x, w, path]) => ({ geo: letterGeometry(path, depth, bevel), x: x / 710, w: w / 710 })) };
}
/** Kelimeyi gezegenin eğimine uyarak diker */
export function plantWord(kit, word, { x = 0, z = 0, size = 1, depth = .2, color, y = 0, turn = 0 }) {
  const { width, list } = letters(word, depth);
  for (const l of list) {
    const cx = (l.x + l.w / 2 - width / 2) * size;
    l.geo.translate(-l.w / 2, 0, 0); l.geo.scale(size, size, size);
    kit.at(x + cx, z, turn);
    kit.add(l.geo, color, [0, y, 0]);
  }
}

/** Canvas dokulu, kendinden ışıklı ekran */
export function screen(w, h, px, draw) {
  const cv = document.createElement('canvas');
  cv.width = px; cv.height = Math.round(px * h / w);
  const ctx = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  const paint = t => { draw(ctx, cv.width, cv.height, t); tex.needsUpdate = true; };
  paint(0);
  return { mesh, paint };
}

/** Yumuşak ışık halesi */
let glowTex;
export function glow(color, size) {
  if (!glowTex) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const x = cv.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.38)'); g.addColorStop(.6, 'rgba(255,255,255,.08)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    glowTex = new THREE.CanvasTexture(cv);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }));
  s.scale.setScalar(size);
  return s;
}

/** Bir nesneyi gezegen yüzeyindeki (x, z) noktasına dik oturtan grup */
export function stand(obj, x, z, h = G, turn = 0) {
  const g = new THREE.Group();
  g.applyMatrix4(new Kit().at(x, z, turn, 1, h).base);
  g.add(obj);
  return g;
}

/* ── Yerleştirme bağlamı: aynı modeller hem gezegende hem düz zeminde kurulabilsin ──
   P(x, z, dönüş, ölçek) → Kit'i o noktaya alır; group(...) → o noktada hareketli parça için boş grup açar */
export function onPlanet(parent, anim, x0 = 0, z0 = 0) {
  const k = new Kit();
  return {
    k, anim, parent,
    P: (x = 0, z = 0, turn = 0, s = 1) => k.at(x0 + x, z0 + z, turn, s),
    group: (x = 0, z = 0, turn = 0, s = 1) => { const g = stand(new THREE.Group(), x0 + x, z0 + z, G, turn); g.scale.multiplyScalar(s); parent.add(g); return g; },
  };
}
export function onFloor(parent, anim, x0, y0, z0, scale = 1) {
  const k = new Kit();
  return {
    k, anim, parent,
    P: (x = 0, z = 0, turn = 0, s = 1) => k.put(x0 + x * scale, y0, z0 + z * scale, turn, s * scale),
    group: (x = 0, z = 0, turn = 0, s = 1) => { const g = new THREE.Group(); g.position.set(x0 + x * scale, y0, z0 + z * scale); g.rotation.y = turn; g.scale.setScalar(s * scale); parent.add(g); return g; },
  };
}
