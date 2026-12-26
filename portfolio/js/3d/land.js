/**
 * land.js — yer şekilleri, deniz, bitki örtüsü, bulutlar ve gökyüzü
 */
import * as THREE from '../vendor/three.min.js';
import { Kit, R, G, TAU, ANGLE, C, rad } from './kit.js';

export const time = { value: 0 };       // bütün gölgelendiricilerin paylaştığı saat
const smooth = THREE.MathUtils.smoothstep;

/* ── Yükseklik haritası ── */
export const dirOf = (x, z = 0) => new THREE.Vector3(Math.sin(x) * Math.cos(z), Math.cos(x) * Math.cos(z), Math.sin(z));
const STATIONS = Object.fromEntries(Object.entries(ANGLE).map(([k, a]) => [k, dirOf(a)]));
const BLOBS = [
  [STATIONS.kod, .6], [STATIONS.istanbul, .64], [STATIONS.amerika, .68], [STATIONS.sahne, .62], [STATIONS.pist, .5],
  [dirOf(rad(35), .92), .4], [dirOf(rad(205), .85), .46], [dirOf(rad(-20), 1.02), .3], [dirOf(rad(112), 1.12), .26], [dirOf(rad(292), 1.05), .27],
];
const noise = v => Math.sin(v.x * 4.1 + 1.3) * Math.sin(v.y * 3.7 + .6) * Math.sin(v.z * 4.3 + 2.1) + .45 * Math.sin(v.x * 9 + v.y * 7) * Math.sin(v.z * 8 + 1) + .2 * Math.sin(v.y * 19 + v.x * 13) * Math.sin(v.z * 17);
const bosX = dirOf(ANGLE.istanbul + Math.PI / 2);

/** > 0 kara, < 0 deniz; büyüklüğü kıyıya uzaklıkla artar */
export function land(v) {
  let l = -1;
  for (const [d, r] of BLOBS) l = Math.max(l, r - v.angleTo(d));
  l += noise(v) * .06;
  if (v.angleTo(STATIONS.istanbul) < 1.05) {          // Boğaz
    const x = v.dot(bosX) - .2 - Math.sin(v.z * 6) * .035;
    l = Math.min(l, (Math.abs(x) - .125) * 1.2);
  }
  return l;
}
const nearest = v => { let m = 9; for (const k in STATIONS) m = Math.min(m, v.angleTo(STATIONS[k])); return m; };
/** Yarıçap: duraklar düz, araları tepelik */
export function heightAt(v, l = land(v)) {
  if (l <= 0) return R - .04 - Math.min(.16, -l * .6);
  const flat = R - .04 + (G - R + .04) * smooth(l, 0, .07);
  const wild = smooth(nearest(v), .56, .8) * smooth(l, .06, .24);
  return flat + wild * (.05 + .1 * Math.max(0, noise(v) + .5));
}

const NOISE_GLSL = `
  float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

function globe(radius, detail, shape) {
  let g = new THREE.IcosahedronGeometry(radius, detail);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  g = THREE.mergeVertices(g, 1e-5);
  const p = g.attributes.position, lv = new Float32Array(p.count), v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const l = lv[i] = land(v);
    v.multiplyScalar(shape(v, l));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.setAttribute('aL', new THREE.BufferAttribute(lv, 1));
  g.computeVertexNormals();
  return g;
}

export function buildLand(wheel) {
  /* Kara: kum, çim ve çöl geçişleri piksel düzeyinde hesaplanır */
  const usa = STATIONS.amerika;
  const landMat = new THREE.MeshStandardMaterial({ roughness: .92 });
  landMat.onBeforeCompile = s => {
    s.uniforms.uUsa = { value: usa };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aL; varying float vL; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = aL; vP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vL; varying vec3 vP; uniform vec3 uUsa;${NOISE_GLSL}`)
      .replace('#include <color_fragment>', `
        float n1 = vn(vP * 5.), n2 = vn(vP * 19.), n3 = vn(vP * 70.);
        vec3 grass = mix(vec3(.115,.245,.085), vec3(.235,.36,.12), n1 * .7 + n2 * .3);
        grass = mix(grass, vec3(.36,.42,.15), smoothstep(.6, .95, n2) * .5);
        vec3 dry = mix(vec3(.62,.33,.14), vec3(.78,.47,.22), n1 * .6 + n2 * .4);
        float ang = acos(clamp(dot(normalize(vP), uUsa), -1., 1.));
        grass = mix(dry, grass, smoothstep(.5, .66, ang + (n1 - .5) * .16));
        vec3 sand = mix(vec3(.80,.62,.38), vec3(.90,.75,.51), n2);
        float edge = vL + (n2 - .5) * .028;
        vec3 ground = mix(sand, grass, smoothstep(.042, .06, edge));
        ground *= mix(.62, 1., smoothstep(-.03, .02, vL));
        float slope = smoothstep(2.12, 2.24, length(vP));
        ground = mix(ground, ground * 1.12 + vec3(.02), slope);
        diffuseColor.rgb = ground * (.93 + .14 * n3);`);
  };
  const earth = new THREE.Mesh(globe(1, 52, heightAt), landMat);
  earth.receiveShadow = true;
  wheel.add(earth);

  /* Deniz: derinlik rengi, kıyı köpüğü ve güneş pırıltısı */
  const seaMat = new THREE.MeshStandardMaterial({ roughness: .2, metalness: .05, transparent: true });
  seaMat.onBeforeCompile = s => {
    s.uniforms.uT = time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aL; varying float vL; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = aL; vP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vL; varying vec3 vP; uniform float uT;${NOISE_GLSL}`)
      .replace('#include <color_fragment>', `
        float d = clamp(-vL, 0., .5);
        vec3 deep = vec3(.012,.115,.215), mid = vec3(.02,.27,.36), shoal = vec3(.16,.56,.53);
        vec3 w = mix(shoal, mid, smoothstep(.0, .1, d)); w = mix(w, deep, smoothstep(.08, .34, d));
        float nn = vn(vP * 14. + uT * .12);
        float wave = sin(d * 95. - uT * 1.1 + nn * 5.);
        float foam = smoothstep(.72, 1., wave) * smoothstep(.09, .01, d) * step(.35, nn);
        foam = max(foam, smoothstep(.014, .004, d + (nn - .5) * .012));
        diffuseColor.rgb = mix(w, vec3(.93,.97,.95), foam * .85);
        diffuseColor.a = mix(.86, 1., smoothstep(.0, .06, d));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 q = vP * 24.; float e = .35;
        float a0 = vn(q + vec3(uT*.5,0.,uT*.3));
        vec3 gr = vec3(vn(q + vec3(e+uT*.5,0.,uT*.3)) - a0, vn(q + vec3(uT*.5,e,uT*.3)) - a0, vn(q + vec3(uT*.5,0.,e+uT*.3)) - a0);
        normal = normalize(normal - (viewMatrix * vec4(gr, 0.)).xyz * .34);`);
  };
  const sea = new THREE.Mesh(globe(1, 34, () => R), seaMat);
  sea.receiveShadow = true;
  wheel.add(sea);

  /* Atmosfer: kenarda ince ışık */
  const airMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { c: { value: new THREE.Color('#bfe2ff') }, k: { value: .5 } },
    vertexShader: 'varying vec3 vN, vV; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec3 vN, vV; uniform vec3 c; uniform float k; void main(){ float f = pow(clamp(dot(-vN, vV) * 2.4, 0., 1.), 2.2); gl_FragColor = vec4(c, f * k); }',
  });
  wheel.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.16, 64, 48), airMat));

  /* ── Bitki örtüsü ── */
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const k = new Kit(), v = new THREE.Vector3();
  const tree = (kind, s) => {
    if (kind === 'round') k.cyl(.016, .026, .13, C.walnut, [0, -.02, 0], 8).puff(.1, rnd() < .5 ? C.leaf : C.leaf2, [0, .18, 0], s).puff(.065, C.leaf2, [.055, .25, .02], s + 2);
    else if (kind === 'pine') k.cyl(.014, .02, .1, C.walnut, [0, -.02, 0], 8).cyl(0, .105, .17, C.leaf3, [0, .07, 0], 14).cyl(0, .083, .15, C.leaf3, [0, .16, 0], 14).cyl(0, .056, .13, C.leaf, [0, .25, 0], 14);
    else k.cyl(.012, .016, .06, C.walnut, [0, -.02, 0], 8).ball(.05, C.leaf3, [0, .21, 0], [1, 3.4, 1]);
  };
  let n = 0;
  for (let i = 0; i < 1500 && n < 190; i++) {
    const x = rnd() * TAU, z = -.95 + rnd() * 2.35;
    v.copy(dirOf(x, z));
    const l = land(v);
    if (l < .1 || nearest(v) < .6) continue;
    const dry = v.angleTo(usa) < .78;
    if (dry && rnd() < .6) continue;
    // Kümeler hâlinde dursun, aralarda açıklık kalsın
    if (Math.sin(v.x * 7 + 2) * Math.sin(v.y * 8) * Math.sin(v.z * 7 + 1) < -.12) continue;
    k.at(x * G, z * G, rnd() * 6, .72 + rnd() * .62, heightAt(v, l));
    if (!dry && rnd() < .1) k.box(.15, .1, .12, C.white, [0, -.02, 0]).prism(.005, .115, .08, C.roof, [0, .08, 0], 4, [0, Math.PI / 4, 0]).use('window').box(.03, .035, .006, C.sky, [.03, .02, .06]).use('solid');
    else tree(v.angleTo(STATIONS.istanbul) < .95 && rnd() < .6 ? 'cypress' : rnd() < .45 ? 'pine' : 'round', i);
    n++;
  }
  // Yelkenliler
  for (let i = 0, b = 0; i < 500 && b < 9; i++) {
    const x = rnd() * TAU, z = .1 + rnd() * 1.05;
    v.copy(dirOf(x, z));
    if (land(v) > -.17) continue;
    k.at(x * G, z * G, rnd() * 6, .9, R - .012);
    k.ground = false;
    k.ball(.07, C.white, [0, .015, 0], [1.5, .5, .55]).box(.16, .012, .05, C.oak, [0, .03, 0]).cyl(.003, .004, .25, C.ink, [.01, .04, 0], 6);
    const sail = (pts, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts.flat()), 3)); g.computeVertexNormals(); k.add(g, col); };
    const a = [.0, .28, .002], c = [-.095, .06, .02], d = [0, .06, .002], e = [.075, .05, .014], f = [.022, .25, .002], h = [.022, .05, .002];
    const col = b % 3 === 0 ? C.orange : C.white;
    sail([a, c, d, a, d, c], col); sail([f, h, e, f, e, h], C.white);
    b++;
  }
  k.build(wheel);

  /* Çim: rüzgârda sallanan ince uçlar */
  const blade = new THREE.ConeGeometry(.0065, .055, 3); blade.translate(0, .022, 0);
  const grassMat = new THREE.MeshStandardMaterial({ roughness: 1 });
  grassMat.onBeforeCompile = s => {
    s.uniforms.uT = time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 gp = instanceMatrix[3].xyz; float sw = sin(uT * 1.8 + gp.x * 5. + gp.z * 4.) * .012; transformed.x += sw * smoothstep(0., .05, position.y);`);
  };
  const spots = [];
  for (let i = 0; i < 16000 && spots.length < 3200; i++) {
    const x = rnd() * TAU, z = -.35 + rnd() * 1.5;
    v.copy(dirOf(x, z));
    const l = land(v);
    if (l < .07 || v.angleTo(usa) < .62 || v.angleTo(STATIONS.kod) < .47 || (Math.abs(x - TAU - ANGLE.pist) < .5 && z > -.05 && z < .26)) continue;
    spots.push([x, z, heightAt(v, l)]);
  }
  const grass = new THREE.InstancedMesh(blade, grassMat, spots.length), col = new THREE.Color(), kk = new Kit();
  spots.forEach(([x, z, h], i) => {
    grass.setMatrixAt(i, kk.at(x * G, z * G, rnd() * 6, .6 + rnd() * .9, h).base);
    grass.setColorAt(i, col.set(rnd() < .035 ? (rnd() < .5 ? C.amber : C.white) : rnd() < .5 ? '#6f9c45' : '#86ae52'));
  });
  grass.receiveShadow = true;
  grass.frustumCulled = false;
  wheel.add(grass);

  return { airMat };
}

/* ── Bulutlar ── */
export function buildClouds(parent) {
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#ffffff', emissiveIntensity: .12 });
  const group = new THREE.Group(), puffs = [];
  const shapes = [
    [[0, 0, .2], [.22, -.03, .15], [-.23, -.04, .14], [.08, .1, .15], [-.1, .07, .13], [.38, -.06, .09], [-.38, -.07, .08]],
    [[0, 0, .16], [.18, -.02, .12], [-.17, -.03, .11], [.03, .08, .11]],
  ];
  for (let i = 0; i < 8; i++) {
    const list = shapes[i % 2].map(([x, y, r]) => { const b = new THREE.IcosahedronGeometry(r, 4); b.scale(1, .82, .85); b.translate(x, y, 0); return b; });
    const m = new THREE.Mesh(THREE.mergeGeometries(list), mat);
    m.castShadow = true;
    m.position.y = 3.02 + (i % 3) * .16;
    m.scale.setScalar(.72 + (i % 3) * .16);
    const h = new THREE.Group();
    h.rotation.set(-.36 + (i % 3) * .07, 0, i / 8 * TAU + (i % 2) * .2);
    h.add(m); group.add(h); puffs.push([h, m]);
  }
  parent.add(group);
  // Bulutlar gezegenin çevresinde döner ama hep yatay durur
  const turn = a => { group.rotation.z = a; for (const [h, m] of puffs) m.rotation.z = -(a + h.rotation.z); };
  turn(0);
  return { group, mat, turn };
}

/* ── Gökyüzü: tam ekran geçiş, güneş, yıldızlar ── */
export function buildSky(scene) {
  const u = {
    top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() },
    sun: { value: new THREE.Vector2(.5, .4) }, sunC: { value: new THREE.Color() }, sunK: { value: 1 }, stars: { value: 0 }, asp: { value: 1.6 }, uT: time,
  };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `varying vec2 vU; uniform vec3 top, mid, low, sunC; uniform vec2 sun; uniform float sunK, stars, asp, uT;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){
        float y = vU.y;
        vec3 c = mix(low, mid, smoothstep(.05, .46, y)); c = mix(c, top, smoothstep(.4, 1., y));
        vec2 d = (vU - sun) * vec2(asp, 1.); float r = length(d);
        c += sunC * (exp(-r * 3.2) * .42 + exp(-r * 11.) * .38 + smoothstep(.052, .049, r) * .9) * sunK;
        vec2 g = vU * vec2(asp, 1.) * 46., id = floor(g), f = fract(g) - .5; float s = h(id);
        vec2 o = (vec2(h(id + 3.), h(id + 7.)) - .5) * .7;
        float tw = .65 + .35 * sin(uT * (1. + s * 2.) + s * 40.);
        c += vec3(1., .96, .88) * smoothstep(.055 * (.4 + s), 0., length(f - o)) * step(.83, s) * stars * tw * smoothstep(.12, .5, y);
        c += (h(gl_FragCoord.xy) - .5) / 160.;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  m.renderOrder = -10; m.frustumCulled = false;
  scene.add(m);
  return u;
}
