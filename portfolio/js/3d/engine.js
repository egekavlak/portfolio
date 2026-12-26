/**
 * engine.js — iki tasarımın ortak çizim döngüsü
 * Renderer, stüdyo yansımaları, görünürlük kontrolü, yavaş cihazda çözünürlük düşürme
 * ve "hareketi azalt" tercihi burada çözülür; sahneler yalnızca içeriğini tarif eder.
 */
import * as THREE from '../vendor/three.min.js';

export function createStage3D({ host, fail, fov = 28, z = 16 }, build) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (e) { fail(); return; }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  host.prepend(renderer.domElement);

  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(fov, 1, 1, 80);
  cam.position.z = z;
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new THREE.RoomEnvironment(), .04).texture;
  pm.dispose();

  let api, clock = 0;
  const draw = dt => { api.frame(dt); renderer.render(scene, cam); };
  const frameOnce = () => requestAnimationFrame(() => draw(0));
  api = build({ scene, cam, renderer, still, frameOnce });

  let dpr = Math.min(devicePixelRatio || 1, innerWidth < 900 ? 1.75 : 2);
  const size = () => {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    api.resize(w, h);
  };

  let running = false, last = 0, slow = 0;
  const tick = now => {
    if (document.hidden || !api.visible()) { running = false; return; }
    const raw = (now - last) / 1000; last = now;
    if (raw < .5) { slow = raw > .029 ? slow + 1 : Math.max(0, slow - 1); if (slow > 45 && dpr > 1) { dpr = Math.max(1, dpr * .78); slow = 0; size(); } }
    draw(Math.max(0, Math.min(raw, .05)));   // ilk karede zaman geri gidebilir
    requestAnimationFrame(tick);
  };
  const wake = () => {
    if (still) { if (api.visible()) frameOnce(); return; }
    if (!running && !document.hidden && api.visible()) { running = true; last = performance.now(); requestAnimationFrame(tick); }
  };
  size(); draw(0);
  api.ready();
  addEventListener('scroll', wake, { passive: true });
  document.addEventListener('visibilitychange', wake);
  new ResizeObserver(() => { size(); wake(); if (still) frameOnce(); }).observe(host);
  new ResizeObserver(() => { api.resize(host.clientWidth, host.clientHeight); wake(); }).observe(document.body);
  if (still) new MutationObserver(frameOnce).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  Promise.all(['400 40px "Special Gothic Condensed One"', '600 40px "Special Gothic"', '600 20px "JetBrains Mono"'].map(f => document.fonts.load(f, 'ŞİA'))).then(() => { api.fonts?.(); if (still) frameOnce(); }).catch(() => {});
  wake();
}
