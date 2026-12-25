// doc3d kit: the documentary look (grey clay world in a black void, glowing faceless figures,
// one red accent, fog, light shafts, grain, typed date cards, label boxes). Deterministic: everything is a function of t.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const W = 1920, H = 1080;
export const LOOK = {
  void: 0x050506, clay: 0xd6d5d0, clayDark: 0x9c9b97, red: 0xff2a2a, blue: 0x39b6ff,
  fog: 0.06, bloom: [0.7, 0.55, 0.7], grain: 0.08,
};
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ap = (t, t0, d) => clamp((t - t0) / d);
export const sine = x => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x));
export const eOut = x => 1 - Math.pow(1 - clamp(x), 3);
export const back = x => { x = clamp(x); const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
export const lerp = (a, b, k) => a + (b - a) * k;

export function setup() {
  const out = document.getElementById('out'), ctx = out.getContext('2d');
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(W, H, false); renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(LOOK.void);
  scene.fog = new THREE.FogExp2(LOOK.void, LOOK.fog);
  const camera = new THREE.PerspectiveCamera(32, W / H, 0.1, 200);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), ...LOOK.bloom));
  composer.addPass(new OutputPass());
  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '?';
  // grain tiles (fixed seed, so frames are repeatable)
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const grain = [];
  for (let k = 0; k < 6; k++) {
    const c = document.createElement('canvas'); c.width = 480; c.height = 270;
    const g = c.getContext('2d'), im = g.createImageData(480, 270);
    for (let i = 0; i < im.data.length; i += 4) { const v = rnd() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); grain.push(c);
  }
  return { out, ctx, renderer, scene, camera, composer, gpu, grain };
}

export const clay = (c = LOOK.clay, rough = 0.92) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0 });
export function box(w, h, d, mat, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

// Glowing faceless figure (capsules). pose(t-based) via .pose({walk, phase, armLift})
export function figure(color = LOOK.blue, { light = true, smock = false, glow = 0.9 } = {}) {
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: glow, roughness: 0.4, transparent: true, opacity: 0.9 });
  const g = new THREE.Group();
  const cap = (r, l) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 12), mat); m.castShadow = true; return m; };
  const torso = cap(0.2, 0.5); torso.position.y = 1.25; g.add(torso);
  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 14), mat); pelvis.scale.set(1.15, 0.7, 0.9); pelvis.position.y = 0.95; pelvis.castShadow = true; g.add(pelvis);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 16), mat); head.position.y = 1.78; head.castShadow = true; g.add(head);
  const limb = (x, y, r, l) => { const p = new THREE.Group(); p.position.set(x, y, 0); const c = cap(r, l); c.position.y = -l / 2 - r; p.add(c); g.add(p); return p; };
  const legL = limb(-0.1, 0.92, 0.085, 0.62), legR = limb(0.1, 0.92, 0.085, 0.62);
  const armL = limb(-0.29, 1.5, 0.065, 0.5), armR = limb(0.29, 1.5, 0.065, 0.5);
  if (light) { const pl = new THREE.PointLight(color, 1.6, 3.5, 2); pl.position.y = 1.2; g.add(pl); }
  if (smock) {
    const pts = [[0.0, 1.62], [0.17, 1.6], [0.27, 1.5], [0.26, 1.2], [0.29, 0.9], [0.33, 0.62], [0.0, 0.62]].map(([r, y]) => new THREE.Vector2(r, y));
    const sm = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), new THREE.MeshStandardMaterial({ color: 0xe9e7e2, emissive: 0x9fb4c8, emissiveIntensity: 0.35, roughness: 0.8, transparent: true, opacity: 0.93 }));
    sm.castShadow = true; g.add(sm); g.userData.smock = sm;
  }
  g.userData = { ...g.userData, torso, head, legL, legR, armL, armR, mat, pelvis };
  g.pose = ({ walk = 0, phase = 0, reach = 0, carry = 0, sit = 0, nod = 0 } = {}) => {
    const s = Math.sin(phase) * 0.55 * walk;
    const armSwing = s * 0.8 * (1 - carry);
    legL.rotation.x = s - sit * 1.45; legR.rotation.x = -s - sit * 1.45;
    armL.rotation.x = -armSwing - reach * 1.4 - carry * 1.05; armR.rotation.x = armSwing - reach * 1.4 - carry * 1.05;
    armL.rotation.z = -carry * 0.25; armR.rotation.z = carry * 0.25;
    const drop = sit * 0.5;
    torso.position.y = 1.25 - drop + Math.abs(Math.cos(phase)) * 0.03 * walk; head.position.y = torso.position.y + 0.53;
    head.rotation.x = nod;
    pelvis.position.y = 0.95 - drop; legL.position.y = legR.position.y = 0.92 - drop; armL.position.y = armR.position.y = 1.5 - drop;
    if (g.userData.smock) { g.userData.smock.position.y = -drop; g.userData.smock.scale.y = 1 - sit * 0.25; }
  };
  return g;
}

// light shaft: additive gradient plane facing camera-ish
export function shaft(scene, x, z, top, w, h, tilt = 0.25, strength = 0.22) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  const gx = g.createLinearGradient(0, 0, 64, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: strength, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const grp = new THREE.Group();
  for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.rotation.y = k * Math.PI / 2; grp.add(m); }
  grp.position.set(x, top - h / 2, z); grp.rotation.z = tilt; scene.add(grp); return grp;
}

export function dust(scene, cx, cz, w, d, h, n = 420) {
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const base = new Float32Array(n * 3), pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { base[i * 3] = cx + (rnd() - 0.5) * w; base[i * 3 + 1] = rnd() * h; base[i * 3 + 2] = cz + (rnd() - 0.5) * d; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.022, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(pts);
  pts.at = t => { for (let i = 0; i < n; i++) { const ph = i * 1.7; pos[i * 3] = base[i * 3] + Math.sin(t * 0.3 + ph) * 0.25; pos[i * 3 + 1] = (base[i * 3 + 1] + t * 0.06) % h; pos[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.25 + ph) * 0.25; } geo.attributes.position.needsUpdate = true; };
  return pts;
}

export function screenPos(v, camera) {
  const p = v.clone().project(camera); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H, p.z];
}

// ---------- 2D overlay ----------
export function composite(K, t, frame) {
  const { ctx, renderer, grain } = K;
  ctx.drawImage(renderer.domElement, 0, 0, W, H);
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.85)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = LOOK.grain; ctx.globalCompositeOperation = 'overlay';
  ctx.drawImage(grain[frame % grain.length], 0, 0, W, H); ctx.restore();
}

// typed date card, typewriter with a cursor
export function typed(ctx, t, t0, text, x, y, { size = 34, cps = 22, hold = 99, color = '#e9e6df', cursorUntil = 99, align = 'left', fadeIn = 0 } = {}) {
  if (t < t0 || t > t0 + hold) return;
  const n = Math.floor((t - t0) * cps), s = text.slice(0, n);
  const fade = clamp((t0 + hold - t) / 0.5);
  ctx.save(); ctx.globalAlpha = fade * (fadeIn ? clamp((t - t0) / fadeIn) : 1); ctx.font = `bold ${size}px "Courier New", monospace`; ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic'; if (align === 'center') x -= ctx.measureText(text).width / 2; ctx.fillText(s, x, y);
  if (n < text.length || (t < cursorUntil && Math.floor(t * 2.2) % 2 === 0)) { const w = ctx.measureText(s).width; ctx.fillRect(x + w + 4, y - size * 0.8, size * 0.5, size * 0.95); }
  ctx.restore();
}

// coloured label box with a pointer to a screen point
export function label(ctx, t, t0, text, px, py, { color = '#2b8cff', ink = '#fff', dx = 0, dy = -120, size = 40, until = 1e9 } = {}) {
  if (t < t0 || t > until) return;
  const k = back(ap(t, t0, 0.35));
  ctx.save(); ctx.font = `800 ${size}px Inter`;
  const w = ctx.measureText(text).width + size * 0.9, h = size * 1.45;
  const bx = px + dx, by = py + dy;
  ctx.globalAlpha = clamp(ap(t, t0, 0.15)) * clamp((until - t) / 0.3);
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(bx, by + h / 2 * k); ctx.stroke();
  ctx.translate(bx, by); ctx.scale(k, k);
  ctx.fillStyle = color; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 2);
  ctx.restore();
}

// small source card (grey text on a dark plate)
export function card(ctx, t, t0, lines, x, y, { w = 520, until = 1e9, size = 24 } = {}) {
  if (t < t0 || t > until) return;
  const a = clamp(ap(t, t0, 0.3)) * clamp((until - t) / 0.3), h = 22 + lines.length * size * 1.35;
  ctx.save(); ctx.globalAlpha = a * 0.9; ctx.fillStyle = 'rgba(14,14,16,0.85)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, w, h);
  ctx.globalAlpha = a; ctx.font = `600 ${size}px Inter`; ctx.textBaseline = 'top';
  lines.forEach((l, i) => { ctx.fillStyle = i === 0 ? '#9a9890' : '#e9e6df'; ctx.fillText(l, x + 18, y + 12 + i * size * 1.35); });
  ctx.restore();
}
export function black(ctx, a) { if (a <= 0) return; ctx.save(); ctx.globalAlpha = clamp(a); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.restore(); }

// camera path through keys [t, [x,y,z], [lx,ly,lz], fov?]: cubic Hermite, smooth through keys, still at both ends
export function camPath(keys, t) {
  const n = keys.length; if (t <= keys[0][0]) return keys[0]; if (t >= keys[n - 1][0]) return keys[n - 1];
  let i = 0; while (keys[i + 1][0] < t) i++;
  const [t0, p0, l0, f0 = 32] = keys[i], [t1, p1, l1, f1 = 32] = keys[i + 1], dt = t1 - t0, u = (t - t0) / dt;
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const m = (j, k, c) => (j <= 0 || j >= n - 1) ? 0 : 0.8 * (keys[j + 1][k][c] - keys[j - 1][k][c]) / (keys[j + 1][0] - keys[j - 1][0]);
  const mix = (k, c) => h00 * keys[i][k][c] + h10 * dt * m(i, k, c) + h01 * keys[i + 1][k][c] + h11 * dt * m(i + 1, k, c);
  return [t, [0, 1, 2].map(c => mix(1, c)), [0, 1, 2].map(c => mix(2, c)), f0 + (f1 - f0) * (0.5 - 0.5 * Math.cos(Math.PI * u))];
}

export function expose(K, DURATION, renderAt) {
  window.OPENER = { ready: false, DURATION, gpu: K.gpu, seekFrame: async t => { renderAt(t); } };
  window.grab = q => K.out.toDataURL('image/jpeg', q);
  document.fonts.load('800 40px Inter').then(() => document.fonts.ready).then(() => { renderAt(0); window.OPENER.ready = true; });
}
