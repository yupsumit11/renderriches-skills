// RenderRiches story kit: stage (renderer + post), deterministic helpers, captions, procedural textures.
// Everything on screen is a pure function of time t, so any frame can be rendered in any order.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const W = 1080, H = 1920;

// ---------- math ----------
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const lin = (a, b, t) => clamp((t - a) / (b - a));
export const ss = (a, b, t) => { const k = lin(a, b, t); return k * k * (3 - 2 * k); };
export const sine = k => (1 - Math.cos(Math.PI * clamp(k))) / 2;          // smooth start and stop
export const easeIn = k => clamp(k) ** 2.2;
export const easeOut = k => 1 - (1 - clamp(k)) ** 2.2;
export function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
export function noise1(x, seed = 0) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i + seed * 57.31), hash(i + 1 + seed * 57.31), u) * 2 - 1; }
export function rng(seed) { let s = (seed >>> 0) || 1; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- stage ----------
export function makeStage({ exposure = 1.0, bloom = [0.42, 0.5, 0.95], fov = 38 } = {}) {
  const out = document.getElementById('out'); const ctx = out.getContext('2d');
  const glc = document.createElement('canvas'); glc.width = W; glc.height = H;
  const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, W / H, 0.1, 6000);
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), ...bloom);
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());
  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown';
  return { renderer, scene, camera, composer, bloomPass, out, ctx, glc, gpu };
}

// camera helper: position, look target, fov, roll (radians)
const _up = new THREE.Vector3();
export function setCam(camera, pos, look, fov = 38, roll = 0) {
  camera.position.copy(pos); camera.up.set(0, 1, 0); camera.lookAt(look);
  if (roll) camera.rotateZ(roll);
  if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
}
// interpolate two camera keys {p, l, fov, roll} with k in 0..1 (already eased)
export function camLerp(a, b, k) {
  return { p: a.p.clone().lerp(b.p, k), l: a.l.clone().lerp(b.l, k), fov: lerp(a.fov ?? 38, b.fov ?? 38, k), roll: lerp(a.roll ?? 0, b.roll ?? 0, k) };
}
// handheld drift (deterministic), amp in world units
export function drift(t, amp = 0.15, seed = 1) { return V3(noise1(t * 0.7, seed) * amp, noise1(t * 0.6, seed + 3) * amp, noise1(t * 0.5, seed + 7) * amp * 0.5); }

// ---------- 2D overlay: vignette, grain, captions ----------
function noiseCanvas(seed) {
  const c = document.createElement('canvas'); c.width = 540; c.height = 960; const x = c.getContext('2d');
  const img = x.createImageData(540, 960); const r = rng(seed);
  for (let i = 0; i < img.data.length; i += 4) { const v = 128 + (r() - 0.5) * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
  x.putImageData(img, 0, 0); return c;
}
let GRAIN = null, VIG = null;
function vignette(strength) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const g = x.createRadialGradient(W / 2, H * 0.46, H * 0.28, W / 2, H * 0.5, H * 0.78);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${strength})`);
  x.fillStyle = g; x.fillRect(0, 0, W, H); return c;
}
export function composite(stage, t, { grain = 0.1, vig = 0.55, caption = null, label = null, fade = 0 } = {}) {
  const { ctx, glc } = stage;
  if (!GRAIN) { GRAIN = [1, 2, 3, 4].map(noiseCanvas); VIG = vignette(vig); }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.drawImage(glc, 0, 0);
  ctx.drawImage(VIG, 0, 0);
  if (grain > 0) { ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = grain; ctx.drawImage(GRAIN[Math.floor(t * 24) % 4], 0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
  if (fade > 0) { ctx.fillStyle = `rgba(0,0,0,${clamp(fade)})`; ctx.fillRect(0, 0, W, H); }
  if (caption) drawCaption(ctx, caption);
  if (label) { ctx.font = '600 34px monospace'; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(16, 16, 250, 50); ctx.fillStyle = '#fff'; ctx.fillText(label, 28, 54); }
}

// word timeline from STORY lines (global times). Returns the word to show at t with its pop progress.
export function captionAt(lines, t, { hold = 0.45 } = {}) {
  const words = lines.flatMap(l => l.words.map(w => ({ ...w, voice: l.voice })));
  for (let i = 0; i < words.length; i++) {
    const w = words[i], next = words[i + 1];
    const end = next && next.s - w.e < hold ? next.s : w.e + hold * 0.6;
    if (t >= w.s - 0.03 && t < end) return { text: w.w, k: (t - w.s + 0.03), voice: w.voice };
  }
  return null;
}
export const CAPTION = { font: 'Lilita One', size: 138, y: 1190, color: '#FFFFFF', alt: '#FFD84A', stroke: 18 };
function drawCaption(ctx, c) {
  const pop = c.k < 0.07 ? lerp(0.72, 1.1, c.k / 0.07) : c.k < 0.16 ? lerp(1.1, 1, (c.k - 0.07) / 0.09) : 1;
  ctx.save(); ctx.translate(W / 2, CAPTION.y); ctx.scale(pop, pop);
  ctx.font = `${CAPTION.size}px "${CAPTION.font}"`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let size = CAPTION.size; while (ctx.measureText(c.text).width > W * 0.86 && size > 60) { size -= 6; ctx.font = `${size}px "${CAPTION.font}"`; }
  ctx.lineJoin = 'round'; ctx.miterLimit = 2;
  ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
  ctx.strokeStyle = '#111'; ctx.lineWidth = CAPTION.stroke; ctx.strokeText(c.text, 0, 0);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = c.voice === 'hobb' ? CAPTION.alt : CAPTION.color; ctx.fillText(c.text, 0, 0);
  ctx.restore();
}

// ---------- procedural textures (canvas) ----------
const TEX = new Map();
export function canvasTex(key, w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
  const k = key + repeat.join('x');
  if (TEX.has(k)) return TEX.get(k);
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  TEX.set(k, t); return t;
}
function speckle(x, w, h, n, r, cols, seed) { const R = rng(seed); for (let i = 0; i < n; i++) { x.fillStyle = cols[Math.floor(R() * cols.length)]; x.globalAlpha = 0.25 + R() * 0.5; x.fillRect(R() * w, R() * h, r * (0.5 + R()), r * (0.5 + R())); } x.globalAlpha = 1; }
export const tex = {
  brick: (rep, base = '#9C5B43') => canvasTex('brick' + base, 512, 512, (x, w, h) => {
    x.fillStyle = '#5e463b'; x.fillRect(0, 0, w, h); const R = rng(3); const bh = 32, bw = 96;
    for (let r = 0; r < h / bh; r++) for (let c = -1; c < w / bw + 1; c++) {
      const ox = (r % 2) * bw / 2; const l = 0.82 + R() * 0.3; const col = new THREE.Color(base).multiplyScalar(l);
      x.fillStyle = `#${col.getHexString()}`; x.fillRect(c * bw + ox + 3, r * bh + 3, bw - 6, bh - 6);
    }
    speckle(x, w, h, 1800, 3, ['#000', '#fff'], 5);
  }, { repeat: rep }),
  plaster: (rep, base = '#E8DCC4') => canvasTex('plaster' + base, 256, 256, (x, w, h) => {
    x.fillStyle = base; x.fillRect(0, 0, w, h); speckle(x, w, h, 2500, 3, ['#00000022', '#ffffff33', '#8a7a6033'], 9);
  }, { repeat: rep }),
  stone: (rep, base = '#8D8A86') => canvasTex('stone' + base, 512, 512, (x, w, h) => {
    x.fillStyle = '#4f4c49'; x.fillRect(0, 0, w, h); const R = rng(11); const bh = 64;
    for (let r = 0; r < h / bh; r++) { let cx = -R() * 60; while (cx < w) { const bw = 70 + R() * 70; const l = 0.8 + R() * 0.35; const col = new THREE.Color(base).multiplyScalar(l); x.fillStyle = `#${col.getHexString()}`; x.fillRect(cx + 4, r * bh + 4, bw - 8, bh - 8); cx += bw; } }
    speckle(x, w, h, 3000, 3, ['#000', '#fff'], 12);
  }, { repeat: rep }),
  cobble: rep => canvasTex('cobble', 512, 512, (x, w, h) => {
    x.fillStyle = '#3f3a36'; x.fillRect(0, 0, w, h); const R = rng(21);
    for (let i = 0; i < 260; i++) { const cx = R() * w, cy = R() * h, rx = 14 + R() * 14, ry = 11 + R() * 10; const l = 0.65 + R() * 0.4; const col = new THREE.Color('#8b8378').multiplyScalar(l);
      x.fillStyle = `#${col.getHexString()}`; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { x.beginPath(); x.ellipse(cx + dx, cy + dy, rx, ry, R() * 3, 0, 7); x.fill(); } }
    speckle(x, w, h, 2000, 2, ['#000', '#fff'], 22);
  }, { repeat: rep }),
  roof: (rep, base = '#7A3B2E') => canvasTex('roof' + base, 256, 256, (x, w, h) => {
    x.fillStyle = '#2a1712'; x.fillRect(0, 0, w, h); const R = rng(31); const th = 32, tw = 42;
    for (let r = 0; r < h / th; r++) for (let c = -1; c < w / tw + 1; c++) { const l = 0.8 + R() * 0.35; const col = new THREE.Color(base).multiplyScalar(l); x.fillStyle = `#${col.getHexString()}`; x.beginPath(); x.roundRect(c * tw + (r % 2) * tw / 2 + 2, r * th + 2, tw - 4, th - 3, [0, 0, 10, 10]); x.fill(); }
  }, { repeat: rep }),
  wood: (rep, base = '#7B5434') => canvasTex('wood' + base, 256, 256, (x, w, h) => {
    x.fillStyle = base; x.fillRect(0, 0, w, h); const R = rng(41);
    for (let i = 0; i < 8; i++) { x.fillStyle = '#00000040'; x.fillRect(0, i * 32, w, 2); }
    for (let i = 0; i < 160; i++) { x.strokeStyle = R() > 0.5 ? '#00000022' : '#ffffff18'; x.beginPath(); const y = R() * h; x.moveTo(0, y); x.bezierCurveTo(w * .3, y + R() * 6 - 3, w * .6, y + R() * 6 - 3, w, y); x.stroke(); }
  }, { repeat: rep }),
  rock: rep => canvasTex('rock', 512, 512, (x, w, h) => {
    x.fillStyle = '#5a4a3e'; x.fillRect(0, 0, w, h); const R = rng(51);
    for (let i = 0; i < 400; i++) { const l = 0.55 + R() * 0.6; const col = new THREE.Color('#7a6552').multiplyScalar(l); x.fillStyle = `#${col.getHexString()}`; x.beginPath(); const cx = R() * w, cy = R() * h, r = 6 + R() * 26; x.moveTo(cx + r, cy); for (let a = 1; a < 7; a++) x.lineTo(cx + Math.cos(a) * r * (0.6 + R() * 0.5), cy + Math.sin(a) * r * (0.6 + R() * 0.5)); x.fill(); }
    speckle(x, w, h, 4000, 3, ['#000', '#d8c8b0'], 52);
  }, { repeat: rep }),
  grass: rep => canvasTex('grass', 256, 256, (x, w, h) => { x.fillStyle = '#3d5a2c'; x.fillRect(0, 0, w, h); speckle(x, w, h, 5000, 3, ['#2c4420', '#56783a', '#6b8a46'], 61); }, { repeat: rep }),
  dirt: rep => canvasTex('dirt', 256, 256, (x, w, h) => { x.fillStyle = '#4a3828'; x.fillRect(0, 0, w, h); speckle(x, w, h, 5000, 3, ['#2e2218', '#634b35', '#7a6046'], 71); }, { repeat: rep }),
};

export function softDot(key, inner, outer) {
  return canvasTex(key, 128, 128, (x, w, h) => {
    const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, inner); g.addColorStop(1, outer);
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  });
}
