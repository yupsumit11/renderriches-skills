// "The Day the Mona Lisa Vanished": the RR-03 demo film. Every time comes from the narration's word times (vo/film.js).
import * as THREE from 'three';
import { setup, LOOK, clay, box, figure, shaft, dust, screenPos, composite, typed, label, card, black, camPath, expose, ap, sine, eOut, lerp, clamp } from '../../kit.js';

const K = setup(); const { scene, camera, composer, renderer } = K;
const FILM = window.FILM; const DURATION = FILM.duration;
const LINES = Object.fromEntries(FILM.lines.map(l => [l.id, l]));
const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const W = (id, w, n = 0) => { const ws = LINES[id].words.filter(x => norm(x.w).startsWith(norm(w))); if (!ws[n]) throw new Error(`no word ${id}/${w}`); return ws[n].s; };
const S = id => LINES[id].s, E = id => LINES[id].e;

// ---------- scene times ----------
const T = {
  ext: 0, gal: W('f03', 'Carr') + 0.55, stair: W('f06', 'stairwell') + 0.1, split: E('f06') + 0.65, empty: E('f07') + 0.75,
  room: E('f10') + 0.6, map: E('f12') + 0.6, dealer: E('f13') + 0.4, alone: E('f14') + 0.7, back: E('f15') + 0.65, outside: W('f16', 'famous') - 0.05,
};
const CUTS = [T.gal, T.stair, T.split, T.empty, T.room, T.map, T.dealer, T.alone, T.back, T.outside];

// ---------- light ----------
const hemi = new THREE.HemisphereLight(0xb8c6dc, 0x0b0b0e, 0.22); scene.add(hemi);
const key = new THREE.DirectionalLight(0xf4f1ea, 3.0); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004;
scene.add(key, key.target);
const setKey = (x, y, z, tx, ty, tz, I, ext = 10) => {
  key.position.set(x, y, z); key.target.position.set(tx, ty, tz); key.intensity = I;
  const c = key.shadow.camera; if (c.right !== ext) { Object.assign(c, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 80 }); c.updateProjectionMatrix(); }
};
const redMat = new THREE.MeshStandardMaterial({ color: LOOK.red, emissive: LOOK.red, emissiveIntensity: 1.1, roughness: 0.5 });
const C = clay(), CD = clay(LOOK.clayDark), CF = clay(0xb9b8b3), DARK = clay(0x0c0c0e);
const sets = {};
const group = name => { const g = new THREE.Group(); g.visible = false; scene.add(g); sets[name] = g; return g; };

// ---------- the painting (one object, carried between sets) ----------
function portraitTexture() {
  const c = document.createElement('canvas'); c.width = 140; c.height = 204; const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 204); sky.addColorStop(0, '#5d6a5a'); sky.addColorStop(0.45, '#7a7556'); sky.addColorStop(1, '#2a1a10');
  g.fillStyle = sky; g.fillRect(0, 0, 140, 204);
  g.fillStyle = '#4b5a4f'; g.beginPath(); g.moveTo(0, 96); g.quadraticCurveTo(30, 70, 52, 92); g.lineTo(0, 120); g.fill();
  g.beginPath(); g.moveTo(140, 88); g.quadraticCurveTo(112, 66, 92, 90); g.lineTo(140, 116); g.fill();
  g.fillStyle = '#1e140e'; g.beginPath(); g.ellipse(70, 66, 30, 38, 0, 0, 7); g.fill();
  g.fillStyle = '#8a6a44'; g.beginPath(); g.ellipse(70, 70, 21, 28, 0, 0, 7); g.fill();
  g.fillStyle = '#2a1c12'; g.beginPath(); g.moveTo(14, 204); g.quadraticCurveTo(24, 112, 70, 102); g.quadraticCurveTo(116, 112, 126, 204); g.fill();
  g.fillStyle = '#7d5f3e'; g.beginPath(); g.moveTo(50, 104); g.quadraticCurveTo(70, 132, 90, 104); g.fill();
  g.fillStyle = '#8a6a44'; g.beginPath(); g.ellipse(64, 176, 26, 9, -0.15, 0, 7); g.fill();
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
const PT = portraitTexture();
function makePainting() {
  const g = new THREE.Group();
  const frame = new THREE.Group(); g.add(frame);
  box(0.95, 1.3, 0.12, redMat, 0, 0, -0.02, frame);
  const panel = new THREE.Group(); g.add(panel);
  box(0.74, 1.06, 0.05, redMat, 0, 0, 0.03, panel);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.02), new THREE.MeshStandardMaterial({ map: PT, emissiveMap: PT, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.7 }));
  face.position.z = 0.058; panel.add(face);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.42, 0.22), new THREE.MeshStandardMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.1, depthWrite: false }));
  glass.position.z = 0.04; g.add(glass);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(glass.geometry), new THREE.LineBasicMaterial({ color: 0xbfe2ff, transparent: true, opacity: 0.25 }));
  glass.add(edges);
  g.userData = { frame, panel, glass, edges };
  return g;
}
const painting = makePainting(); scene.add(painting);
const glowRed = new THREE.PointLight(LOOK.red, 3.0, 4.5, 2); scene.add(glowRed);

// ---------- 1 · the Louvre from outside ----------
const ext = group('ext');
{
  const stone = clay(0xcfcdc7), roof = clay(0x8f8e8a), ground = clay(0x3a3a3c, 0.98);
  box(60, 0.2, 26, ground, -6, -0.1, -2, ext);
  const water = new THREE.Mesh(new THREE.BoxGeometry(70, 0.1, 5.5), new THREE.MeshStandardMaterial({ color: 0x0d1418, roughness: 0.25, metalness: 0.4 }));
  water.position.set(-6, -0.05, 7.2); water.receiveShadow = true; ext.add(water);
  box(70, 0.35, 0.4, stone, -6, 0.15, 4.3, ext); box(70, 0.35, 0.4, stone, -6, 0.15, 10.1, ext);       // quays
  const wing = (x0, x1, z, d, h) => { box(x1 - x0, h, d, stone, (x0 + x1) / 2, h / 2, z, ext); box(x1 - x0 - 0.2, 0.7, d - 0.5, roof, (x0 + x1) / 2, h + 0.35, z, ext); };
  wing(-22, 4, 2.6, 1.5, 2.2);                     // Grande Galerie along the river
  wing(-22, 4, -6.4, 1.5, 2.2);                    // north wing
  wing(4, 12, 2.6, 1.8, 2.6); wing(4, 12, -6.4, 1.8, 2.6);                // Cour Carree, south and north
  box(1.8, 2.6, 9.0, stone, 4.9, 1.3, -1.9, ext); box(1.8, 2.6, 9.0, stone, 11.1, 1.3, -1.9, ext);     // Cour Carree, west and east
  for (const [x, z] of [[-22, 2.6], [-22, -6.4], [4.9, 2.6], [4.9, -6.4], [11.1, 2.6], [11.1, -6.4], [-9, 2.6], [-9, -6.4]]) {
    box(2.4, 3.2, 2.4, stone, x, 1.6, z, ext); box(2.0, 1.2, 2.0, roof, x, 3.7, z, ext);                // pavilions
  }
  box(12, 0.05, 6.5, clay(0x6d6c68), -9, 0.02, -1.9, ext);                // gardens between the wings
  for (let i = 0; i < 12; i++) box(1.2, 0.08, 0.7, clay(0xe9e6df, 0.6), -20 + i * 2, 2.95, 2.6, ext);   // skylights
  const sky = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 1.1), redMat); sky.position.set(2.3, 2.98, 2.6); ext.add(sky);
  ext.userData.sky = sky;
  box(0.6, 0.3, 5.8, stone, 6.5, 0.4, 7.2, ext);                          // a bridge
  ext.userData.redPos = new THREE.Vector3(2.3, 3.2, 2.6);
}

// ---------- 2 · the Salon Carre ----------
const gal = group('gal');
const PAINT_WALL = new THREE.Vector3(0, 2.25, -5.72);
const outline = new THREE.Group();
{
  box(14, 0.3, 12, CF, 0, -0.15, 0, gal);
  box(14, 6.2, 0.35, C, 0, 3.1, -6, gal);
  box(0.35, 6.2, 12, C, -7, 3.1, 0, gal);
  box(14, 0.25, 0.6, C, 0, 6.3, -5.85, gal);
  for (let i = -6; i <= 6; i += 1.5) box(0.025, 0.004, 12, clay(0x8d8c88), i, 0.002, 0, gal);
  box(13.2, 0.02, 2.2, clay(0x55524d, 0.95), 0, 0.012, -2.9, gal);
  const frame = (w, h, x, y, z = -5.8, wall = gal) => { const g = new THREE.Group(); g.position.set(x, y, z); wall.add(g); box(w, h, 0.12, CD, 0, 0, 0, g); box(w - 0.3, h - 0.3, 0.14, C, 0, 0, 0.02, g); return g; };
  frame(3.2, 2.4, -4.6, 2.6); frame(3.0, 2.2, 4.6, 2.7); frame(2.0, 1.4, -4.6, 4.8); frame(2.2, 1.5, 4.6, 4.9);
  frame(1.6, 2.2, -2.15, 2.4); frame(1.6, 2.2, 2.15, 2.4);
  for (const z of [-0.6, 3.6]) { const g = new THREE.Group(); g.rotation.y = Math.PI / 2; g.position.set(-6.8, 0, 0); gal.add(g); frame(2.6, 2, z, 2.6, 0, g); }
  box(0.4, 3.0, 1.5, DARK, -6.95, 1.5, -4.6, gal);          // door to the back stairs
  box(0.4, 3.0, 1.5, DARK, -6.95, 1.5, 1.6, gal);           // door from the next gallery
  const pegMat = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0 }); gal.userData.pegMat = pegMat;
  for (const [px, py] of [[-0.56, 0.45], [0.56, 0.45], [-0.56, -0.45], [0.56, -0.45]]) {
    const p = box(0.07, 0.07, 0.22, pegMat, px, py, 0, new THREE.Group()); p.parent.position.copy(PAINT_WALL); gal.add(p.parent);
    (gal.userData.pegs ||= []).push(p);
  }
  for (const [w, h, x, y] of [[0.97, 0.04, 0, 0.66], [0.97, 0.04, 0, -0.66], [0.04, 1.34, -0.47, 0], [0.04, 1.34, 0.47, 0]]) box(w, h, 0.02, redMat, x, y, 0, outline);
  outline.position.copy(PAINT_WALL).add(new THREE.Vector3(0, 0, -0.05)); gal.add(outline);
  shaft(gal, -1.2, -3.6, 9.5, 2.2, 10, 0.32, 0.16); shaft(gal, 2.6, -2.2, 9.5, 1.6, 10, 0.32, 0.10);
  dust(gal, 0.4, -3.2, 5, 4, 6.5);
}
const galMotes = gal.children.find(o => o.isPoints);

// ---------- 3 · the back stairs ----------
const stair = group('stair');
{
  box(10, 0.3, 4, C, 0, -0.15, -1, stair);                                    // top landing
  for (let i = 0; i < 10; i++) { const top = -0.15 - 0.3 * i, h = top + 3.15; box(2.0, h, 0.45, C, -3.4, top - h / 2, 1.2 + i * 0.45, stair); }  // steps down toward the camera
  box(10, 0.3, 8.5, CF, 0, -3.15, 5.25, stair);                               // lower floor
  box(10, 9, 0.35, C, 0, 1.2, -3, stair);                                     // back wall
  box(0.35, 9, 14, C, -5, 1.2, 3, stair);                                     // left wall
  box(0.4, 2.6, 1.4, DARK, -4.85, -1.7, 6.0, stair);                          // side door (dark until it opens)
  const doorLight = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.5), new THREE.MeshBasicMaterial({ color: 0xfff6e0, transparent: true, opacity: 0, fog: false }));
  doorLight.rotation.y = Math.PI / 2; doorLight.position.set(-4.62, -1.7, 6.0); stair.add(doorLight); stair.userData.doorLight = doorLight;
  const dl = new THREE.PointLight(0xfff0d0, 0, 9, 1.5); dl.position.set(-4.1, -1.4, 6.0); stair.add(dl); stair.userData.dl = dl;
  for (let i = 0; i < 4; i++) box(0.9, 0.7, 0.05, CD, -3.6 + i * 1.0, 0.35, -2.78, stair);   // student canvases leaning on the wall
  shaft(stair, -2.6, -0.6, 6, 1.4, 9, 0.2, 0.12);
}
const frameBits = new THREE.Group(); stair.add(frameBits);
{
  const fMat = clay(0x8f8e8a);
  const bars = [[0.95, 0.12, 0, 0.6], [0.95, 0.12, 0, -0.6], [0.12, 1.3, -0.42, 0], [0.12, 1.3, 0.42, 0]];
  frameBits.userData.bars = bars.map(([w, h, x, y]) => box(w, h, 0.1, fMat, x, y, 0, frameBits));
  const pane = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.4, 0.02), new THREE.MeshStandardMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.22, roughness: 0.05 }));
  frameBits.add(pane); frameBits.userData.pane = pane;
}

// ---------- 4 · accounts differ ----------
const split = group('split');
const clockHands = new THREE.Group();
{
  const L = new THREE.Group(); L.position.set(-4.8, 0, 0); split.add(L);
  box(5, 0.3, 4.2, CF, 0, -0.15, 0, L); box(5, 4.2, 0.3, C, 0, 2.1, -2.1, L);
  const door = box(1.3, 2.5, 0.35, new THREE.MeshBasicMaterial({ color: 0x8f7d5c, fog: false }), 0, 1.25, -2.05, L);
  const warm = new THREE.PointLight(0xffd9a0, 2.2, 7, 1.5); warm.position.set(0, 1.4, -1.4); L.add(warm);
  const clock = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 40), clay(0xf0eee8)); clock.rotation.x = Math.PI / 2; clock.position.set(0, 3.35, -1.92); L.add(clock);
  clockHands.position.set(0, 3.35, -1.86); L.add(clockHands);
  box(0.035, 0.3, 0.02, clay(0x111111), 0, 0.15, 0, clockHands);                                  // minute hand at 12
  const hh = box(0.05, 0.22, 0.02, clay(0x111111), 0, 0, 0, new THREE.Group()); hh.parent.rotation.z = Math.PI; hh.position.y = 0.11; clockHands.add(hh.parent);   // hour hand at 6? set below
  clockHands.userData.hour = hh.parent;
  const R = new THREE.Group(); R.position.set(4.8, 0, 0); split.add(R);
  box(5, 0.3, 4.2, CF, 0, -0.15, 0, R); box(5, 4.2, 0.3, C, 0, 2.1, -2.1, R); box(0.3, 4.2, 4.2, C, 2.35, 2.1, 0, R);
  for (let i = 0; i < 3; i++) box(2.0, 0.08, 0.6, CD, 1.1, 0.9 + i * 0.9, -1.7, R);             // shelves
  for (const [x, z, s] of [[-1.7, -1.3, 0.7], [-0.9, -1.5, 0.55], [1.7, 0.9, 0.6]]) box(s, s, s, CD, x, s / 2, z, R);   // crates
  const win = box(0.9, 0.7, 0.35, new THREE.MeshBasicMaterial({ color: 0x5f7fb0, fog: false }), -0.6, 3.0, -2.05, R);
  const cool = new THREE.PointLight(0x7fa8ff, 1.6, 6, 1.5); cool.position.set(-0.6, 2.6, -1.3); R.add(cool);
  split.userData = { L, R };
}
const walker = figure(LOOK.blue, { smock: true, light: true }); split.userData.L.add(walker);
const sitters = [0, 1, 2].map(i => { const f = figure(LOOK.blue, { smock: true, light: i === 1, glow: 0.6 }); f.position.set(-1.1 + i * 0.95, 0, 0.2 - (i % 2) * 0.4); f.rotation.y = 0.3 - i * 0.25; f.pose({ sit: 1 }); split.userData.R.add(f); return f; });

// ---------- 5 · detectives and the crowd (same gallery) ----------
let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const detectives = [], crowd = [];
for (let i = 0; i < 60; i++) {
  const f = figure(0x2a62ff, { light: false, glow: 0.75 }); f.visible = false; gal.add(f);
  const col = i % 10, row = Math.floor(i / 10);
  f.userData.home = new THREE.Vector3(-5.6 + col * 1.25 + (rnd() - 0.5) * 0.4, 0, -3.6 + row * 1.45 + (rnd() - 0.5) * 0.4);
  f.userData.from = new THREE.Vector3(-8, 0, 1.6); f.userData.delay = rnd() * 2.2; f.userData.face = rnd() * 6.28; detectives.push(f);
}
const picasso = figure(0xdad6cc, { light: true, glow: 0.55 }); picasso.visible = false; gal.add(picasso);
for (let i = 0; i < 46; i++) {
  const f = figure(0xd9dde4, { light: false, glow: 0.5 }); f.visible = false; gal.add(f);
  const row = Math.floor(i / 9), col = i % 9;
  f.userData.home = new THREE.Vector3(-4.2 + col * 1.0 + (row % 2) * 0.5 + (rnd() - 0.5) * 0.25, 0, -3.3 + row * 0.95 + (rnd() - 0.5) * 0.25);
  f.userData.delay = row * 0.35 + rnd() * 0.6; crowd.push(f);
}

// ---------- 6 · Peruggia's room ----------
const room = group('room');
const trunkGlow = new THREE.PointLight(LOOK.red, 0, 3.5, 2);
{
  box(8, 0.3, 7, CF, 0, -0.15, 0, room); box(8, 5, 0.3, C, 0, 2.5, -3.5, room); box(0.3, 5, 7, C, -4, 2.5, 0, room);
  box(2.4, 0.55, 1.3, C, -2.6, 0.28, -2.6, room); box(0.7, 0.18, 1.1, clay(0xe6e4de), -3.45, 0.64, -2.6, room);     // bed and pillow
  box(1.4, 0.08, 0.9, CD, 1.6, 0.85, -2.6, room); for (const [x, z] of [[1.0, -2.9], [2.2, -2.9], [1.0, -2.3], [2.2, -2.3]]) box(0.07, 0.85, 0.07, CD, x, 0.42, z, room);
  box(0.9, 0.7, 0.3, new THREE.MeshBasicMaterial({ color: 0x9cb6d8, fog: false }), 0.2, 3.0, -3.4, room);              // window
  shaft(room, 0.6, -2.2, 6, 1.0, 6, -0.35, 0.14);
  const trunk = new THREE.Group(); trunk.position.set(-0.7, 0, -2.4); room.add(trunk);
  box(1.3, 0.62, 0.75, clay(0x6e6a62), 0, 0.31, 0, trunk);
  const lid = box(1.34, 0.14, 0.79, clay(0x5e5a52), 0, 0.69, 0, trunk);
  const slit = box(1.2, 0.04, 0.6, redMat, 0, 0.6, 0, trunk); slit.visible = false;
  trunkGlow.position.set(-0.7, 0.9, -2.0); room.add(trunkGlow);
  room.userData = { trunk, lid, slit };
  box(0.3, 2.8, 1.3, DARK, 3.95, 1.4, 1.2, room);                    // door, right
}
const peruRoom = figure(LOOK.blue, { light: true }); room.add(peruRoom);
const police = [0, 1].map(i => { const f = figure(0x2a62ff, { light: i === 0, glow: 0.75 }); room.add(f); return f; });

// ---------- 7 · the map ----------
const map = group('map');
const LL = (lat, lon) => new THREE.Vector3((lon - 7) * 0.71 * 1.1, 0, -(lat - 45.5) * 1.1);
const FRANCE = [[51.05, 2.37], [50.95, 1.85], [50.72, 1.6], [50.1, 1.4], [49.7, 0.2], [49.49, 0.1], [49.35, -0.6], [49.65, -1.62], [49.2, -1.6], [48.64, -1.51], [48.65, -2.0], [48.8, -3.0], [48.6, -4.5], [48.03, -4.73], [47.75, -3.37], [47.27, -2.2], [46.6, -1.8], [46.16, -1.15], [45.62, -1.03], [44.66, -1.17], [43.48, -1.56], [43.36, -1.77], [42.85, -0.5], [42.7, 0.7], [42.45, 1.7], [42.44, 3.17], [42.7, 3.04], [43.1, 3.1], [43.4, 3.7], [43.53, 4.1], [43.35, 4.6], [43.3, 5.37], [43.12, 5.93], [43.27, 6.64], [43.7, 7.27], [43.78, 7.5], [44.1, 7.65], [44.4, 6.9], [44.9, 6.75], [45.3, 7.1], [45.83, 6.86], [46.2, 6.1], [46.6, 6.4], [47.0, 6.9], [47.5, 7.0], [47.58, 7.59], [48.1, 7.6], [48.58, 7.75], [48.97, 8.2], [49.15, 6.8], [49.5, 6.37], [49.8, 5.4], [50.1, 4.8], [50.3, 4.1], [50.75, 3.2]];
const SWISS = [[47.58, 7.59], [47.7, 8.6], [47.6, 9.6], [47.05, 9.6], [46.9, 10.45], [46.5, 10.4], [46.3, 9.3], [46.0, 9.0], [46.4, 8.4], [45.9, 7.0], [46.2, 6.1], [46.6, 6.4], [47.0, 6.9], [47.5, 7.0]];
const ITALY = [[43.79, 7.53], [43.82, 7.78], [44.3, 8.48], [44.41, 8.93], [44.1, 9.82], [43.55, 10.3], [42.93, 10.5], [42.44, 11.2], [42.09, 11.79], [41.73, 12.28], [41.45, 12.62], [41.21, 13.57], [40.84, 14.25], [40.63, 14.37], [40.68, 14.77], [40.07, 15.52], [39.5, 15.95], [38.73, 16.15], [38.11, 15.65], [37.92, 15.9], [38.4, 16.55], [39.08, 17.13], [39.4, 17.0], [40.47, 17.24], [40.05, 17.98], [39.8, 18.36], [40.15, 18.49], [40.64, 17.94], [41.13, 16.87], [41.63, 15.92], [41.9, 16.18], [41.92, 15.6], [42.0, 14.99], [42.46, 14.21], [43.62, 13.52], [44.06, 12.57], [44.42, 12.2], [44.95, 12.5], [45.44, 12.33], [45.65, 13.78], [46.0, 13.6], [46.5, 13.7], [46.65, 12.5], [47.0, 12.2], [46.9, 11.2], [46.5, 10.4], [46.3, 9.3], [46.0, 9.0], [46.4, 8.4], [45.9, 7.0], [45.3, 7.1], [44.9, 6.75], [44.4, 6.9], [44.1, 7.65]];
const SICILY = [[38.27, 15.65], [37.5, 15.1], [36.68, 15.08], [36.7, 14.4], [37.1, 13.6], [37.6, 12.6], [38.0, 12.5], [38.12, 13.36], [38.0, 14.0]];
const CORSICA = [[43.0, 9.4], [42.7, 9.45], [41.39, 9.2], [41.6, 8.8], [42.1, 8.6], [42.6, 8.75]];
const SARDINIA = [[41.25, 9.2], [40.9, 9.7], [40.0, 9.7], [39.2, 9.55], [38.9, 8.6], [39.2, 8.4], [40.0, 8.45], [40.6, 8.2], [41.0, 8.3]];
const SPAIN_EDGE = [[43.36, -1.77], [43.4, -3.0], [43.0, -4.0], [41.0, -4.0], [41.0, 2.2], [41.5, 2.6], [42.44, 3.17], [42.45, 1.7], [42.7, 0.7], [42.85, -0.5]];
const GERMANY_EDGE = [[48.97, 8.2], [49.5, 9.5], [50.6, 9.5], [51.2, 6.5], [51.05, 3.4], [50.75, 3.2], [50.3, 4.1], [50.1, 4.8], [49.8, 5.4], [49.5, 6.37], [49.15, 6.8]];
const AUSTRIA_EDGE = [[47.6, 9.6], [47.7, 13.2], [46.6, 14.2], [46.5, 13.7], [46.65, 12.5], [47.0, 12.2], [46.9, 11.2], [46.5, 10.4], [46.9, 10.45], [47.05, 9.6]];
function land(pts, h, mat) {
  const sh = new THREE.Shape(pts.map(([la, lo]) => { const v = LL(la, lo); return new THREE.Vector2(v.x, -v.z); }));
  const geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
  const m = new THREE.Mesh(geo, mat); m.rotation.x = -Math.PI / 2; m.castShadow = m.receiveShadow = true; map.add(m); return m;
}
{
  const main = clay(0xcfcdc7), side = clay(0x6a6966);
  land(FRANCE, 0.22, main); land(ITALY, 0.22, main); land(SWISS, 0.34, clay(0xbdbbb5)); land(SICILY, 0.22, main); land(CORSICA, 0.22, main); land(SARDINIA, 0.22, main);
  land(SPAIN_EDGE, 0.12, side); land(GERMANY_EDGE, 0.12, side); land(AUSTRIA_EDGE, 0.12, side);
  for (const [la, lo] of [[48.857, 2.352], [43.77, 11.25]]) { const v = LL(la, lo); const d = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 24), new THREE.MeshBasicMaterial({ color: 0xffffff })); d.position.set(v.x, 0.32, v.z); map.add(d); }
}
const routePts = [[48.857, 2.352], [47.32, 5.04], [46.1, 6.4], [45.2, 7.3], [44.6, 9.0], [43.77, 11.25]].map(([a, o]) => LL(a, o).setY(0.36));
const route = new THREE.CatmullRomCurve3(routePts);
const routeMesh = new THREE.Mesh(new THREE.TubeGeometry(route, 200, 0.06, 8), redMat); map.add(routeMesh);
const routeTotal = routeMesh.geometry.index.count;
const train = box(0.18, 0.18, 0.36, redMat, 0, 0, 0, map);

// ---------- 8 · the dealer's room in Florence ----------
const dealer = group('dealer');
{
  box(9, 0.3, 7, CF, 0, -0.15, 0, dealer); box(9, 5, 0.3, C, 0, 2.5, -3.5, dealer); box(0.3, 5, 7, C, -4.5, 2.5, 0, dealer);
  const arch = new THREE.Mesh(new THREE.CircleGeometry(0.7, 30, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xa8bcd6, fog: false })); arch.position.set(-1.6, 3.1, -3.33); dealer.add(arch);
  box(1.4, 1.2, 0.05, new THREE.MeshBasicMaterial({ color: 0xa8bcd6, fog: false }), -1.6, 2.5, -3.33, dealer);
  shaft(dealer, -1.0, -1.6, 6, 1.2, 6, -0.3, 0.13);
  box(2.4, 0.1, 1.3, CD, 0, 0.9, -0.6, dealer); for (const [x, z] of [[-1.05, -1.1], [1.05, -1.1], [-1.05, -0.1], [1.05, -0.1]]) box(0.08, 0.9, 0.08, CD, x, 0.45, z, dealer);
  const lamp = new THREE.PointLight(0xffe2b0, 2.0, 5, 1.5); lamp.position.set(0.6, 2.2, -0.6); dealer.add(lamp);
  box(0.3, 2.9, 1.3, DARK, 4.45, 1.45, 1.4, dealer);
}
const dealerMan = figure(0xd9dde4, { light: false, glow: 0.55 }); dealer.add(dealerMan);
const director = figure(0xe8dcc4, { light: true, glow: 0.6 }); dealer.add(director);
const peruF = figure(LOOK.blue, { light: true }); dealer.add(peruF);
const police2 = [0, 1].map(i => { const f = figure(0x2a62ff, { light: i === 0, glow: 0.75 }); dealer.add(f); return f; });

// ---------- 9 · alone ----------
const alone = group('alone');
{
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.25, 64), CF); disc.position.y = -0.125; disc.receiveShadow = true; alone.add(disc);
  const it = ITALY.map(([a, o]) => { const v = LL(a, o); return new THREE.Vector3(v.x - LL(42.5, 12.5).x, 0.02, v.z - LL(42.5, 12.5).z).multiplyScalar(0.42); });
  const line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(it, true), 300, 0.025, 6, true), redMat); line.position.set(0.3, 0.02, 0.4); alone.add(line);
  shaft(alone, 0, 0, 9, 2.2, 10, 0, 0.2);
}
const peruAlone = figure(LOOK.blue, { light: true }); alone.add(peruAlone);

// ---------- main peruggia (gallery and stairs) ----------
const peru = figure(LOOK.blue, { smock: true, light: true }); scene.add(peru);

// ---------- motion helpers ----------
function walkAlong(f, pts, t0, t1, t, speed = 7.2) {
  const k = sine(ap(t, t0, t1 - t0)), n = pts.length - 1, u = k * n, i = Math.min(n - 1, Math.floor(u));
  const a = pts[i], b = pts[i + 1], f2 = u - i;
  f.position.set(lerp(a[0], b[0], f2), 0, lerp(a[1], b[1], f2));
  const moving = t > t0 && t < t1;
  f.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]);
  return moving ? Math.min(1, 4 * k * (1 - k) + 0.25) : 0;
}
const faceTo = (f, x, z, k = 1) => { const a = Math.atan2(x - f.position.x, z - f.position.z); let d = a - f.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); f.rotation.y += d * k; };

// ---------- camera keys per scene ----------
const g0 = T.gal;
const CAM = {
  ext: [[0, [-34, 30, 34], [-4, 0, -1], 34], [5.0, [-12, 14, 17], [0, 1.2, 0], 33], [T.gal, [0.6, 9.8, 9.4], [2.3, 2.4, 2.6], 30]],
  gal: [[g0, [-1.2, 8.8, 5.0], [0, 2.2, -5], 32], [W('f03', 'pegs') - 0.1, [-0.4, 2.55, -1.6], [0, 2.2, -5.7], 30], [S('f04') + 1.2, [3.6, 4.2, 5.8], [-2.6, 1.2, -1.2], 33],
        [W('f04', 'Vincenzo') + 0.6, [2.4, 2.8, 2.4], [-1.2, 1.5, -3.6], 32], [W('f05', 'glass') + 0.6, [0.9, 2.4, -2.3], [-0.2, 2.1, -5.7], 30], [S('f06') + 0.4, [2.0, 2.6, 1.4], [-1.0, 1.6, -4.4], 32], [T.stair, [-0.8, 3.0, 3.0], [-6.0, 1.4, -4.4], 33]],
  stair: [[T.stair, [1.0, 4.2, 4.6], [-3.2, 0.8, 0.0], 33], [W('f06', 'glass') + 0.3, [0.4, 2.0, 5.8], [-3.6, -0.4, 2.6], 34], [T.split, [-1.6, 0.2, 9.6], [-4.8, -1.6, 6.0], 34]],
  split: [[T.split, [0, 6.4, 17.5], [0, 1.0, -0.4], 34], [T.empty, [0, 4.8, 13.4], [0, 1.3, -0.4], 33]],
  empty: [[T.empty, [0.6, 2.45, -2.8], [0, 2.2, -5.7], 30], [W('f09', 'Sixty') + 0.3, [2.4, 4.0, 2.4], [-0.6, 1.6, -4.0], 32], [W('f09', 'Picasso') + 0.2, [5.6, 7.6, 9.4], [-0.8, 0.6, -1.6], 34],
          [W('f10', 'thousands'), [4.6, 5.6, 8.0], [-0.4, 1.2, -3.0], 33], [W('f10', 'Kafka'), [3.4, 4.2, 7.4], [-1.2, 1.4, -2.0], 31], [T.room, [2.6, 3.8, 6.4], [-0.6, 1.8, -4.0], 31]],
  room: [[T.room, [5.6, 5.2, 7.4], [0, 1.0, -1.2], 34], [S('f12'), [3.4, 3.4, 4.4], [-0.4, 0.8, -1.8], 33], [T.map, [0.9, 1.6, 0.4], [-0.7, 0.5, -2.4], 31]],
  map: [[T.map, [LL(48.86, 2.35).x + 1.6, 11.5, LL(48.86, 2.35).z + 9.5], [LL(48.86, 2.35).x + 0.8, 0.2, LL(48.86, 2.35).z + 1.2], 34],
        [W('f13', 'train'), [LL(46.5, 6.5).x + 1, 9.5, LL(46.5, 6.5).z + 8.5], [LL(46.2, 6.8).x, 0, LL(46.2, 6.8).z], 34], [T.dealer, [LL(44.5, 9.5).x + 2, 7.2, LL(44.5, 9.5).z + 6.2], [LL(44.2, 10.2).x, 0, LL(44.2, 10.2).z], 33]],
  dealer: [[T.dealer, [5.0, 4.6, 6.2], [0, 1.0, -0.8], 34], [W('f14', 'real'), [1.8, 2.6, 2.6], [0, 1.0, -0.6], 31], [T.alone, [-2.0, 3.0, 4.8], [0.4, 1.0, -0.6], 33]],
  alone: [[T.alone, [0, 3.0, 7.0], [0, 1.1, 0], 34], [T.back, [0, 1.9, 4.2], [0, 1.2, 0], 30]],
  back: [[T.back, [0.4, 2.35, -2.9], [0, 2.2, -5.7], 30], [T.outside, [-4.8, 7.6, 9.6], [-0.4, 1.4, -3.2], 34]],
  outside: [[T.outside, [-0.5, 9.5, 13.5], [2.3, 2.2, 2.6], 32], [DURATION, [-26, 46, 46], [-2, 0, -1], 34]],
};

const sceneAt = t => t < T.gal ? 'ext' : t < T.stair ? 'gal' : t < T.split ? 'stair' : t < T.empty ? 'split' : t < T.room ? 'empty' : t < T.map ? 'room' : t < T.dealer ? 'map' : t < T.alone ? 'dealer' : t < T.back ? 'alone' : t < T.outside ? 'back' : 'outside';
const SETOF = { ext: 'ext', gal: 'gal', stair: 'stair', split: 'split', empty: 'gal', room: 'room', map: 'map', dealer: 'dealer', alone: 'alone', back: 'gal', outside: 'ext' };

function renderAt(t) {
  const sc = sceneAt(t);
  for (const [k, g] of Object.entries(sets)) g.visible = k === SETOF[sc];
  painting.visible = peru.visible = false; glowRed.intensity = 0;
  hemi.intensity = 0.22; scene.fog.density = LOOK.fog;
  for (const f of [...detectives, ...crowd, picasso]) f.visible = false;
  outline.visible = false; gal.userData.pegMat.emissiveIntensity = 0;
  { const u = painting.userData; u.edges.material.opacity = 0.25; u.glass.material.opacity = 0.12; u.frame.visible = u.glass.visible = true; painting.scale.setScalar(1); painting.quaternion.identity(); }
  const ctx = K.ctx; const overlay = [];

  if (sc === 'ext') {
    setKey(-20, 30, 18, -4, 0, 0, 2.6, 26); scene.fog.density = 0.022;
    ext.userData.sky.material = redMat;
    glowRed.position.copy(ext.userData.redPos); glowRed.intensity = 3.2; glowRed.distance = 7;
    overlay.push(() => {
      typed(ctx, t, S('f01'), 'PARIS', 96, 118, { size: 40, cursorUntil: W('f01', 'Monday') });
      typed(ctx, t, W('f01', 'Monday'), 'MONDAY, 21 AUGUST 1911', 96, 168, { size: 40 });
      const [lx, ly] = screenPos(new THREE.Vector3(-8, 3.3, -1.9), camera);
      label(ctx, t, W('f02', 'Louvre'), 'THE LOUVRE', lx, ly, { color: '#f2f0ea', ink: '#111', dx: -60, dy: -110, size: 34, until: T.gal - 0.35 });
      typed(ctx, t, W('f02', 'closed'), 'CLOSED TO VISITORS', 96, 218, { size: 40, color: '#c9c6bf' });
      const [sx, sy] = screenPos(ext.userData.redPos, camera);
      label(ctx, t, W('f03', 'Salon'), 'SALON CARRÉ', sx, sy, { color: '#e8322f', dx: 220, dy: -120, size: 34, until: T.gal - 0.15 });
    });
  }

  if (sc === 'gal' || sc === 'empty' || sc === 'back') {
    setKey(-3, 14, 4, 0, 0, -3, 3.0, 11);
    galMotes.at(t);
    glowRed.position.set(0, 2.2, -4.9); glowRed.distance = 4.5; glowRed.intensity = 3.0 + Math.sin(t * 2) * 0.25;
  }
  if (sc === 'gal') {
    painting.visible = true; peru.visible = true;
    const tE = S('f04') + 0.05, tArrive = W('f04', 'Vincenzo') + 0.5;
    const tLift = S('f06'), tTake = W('f06', 'lifts') + 0.55, tGo = W('f06', 'takes') - 0.15;
    let walk = 0;
    if (t < tGo) walk = walkAlong(peru, [[-8.2, 1.6], [-5.6, 1.4], [-2.6, -1.6], [-0.95, -4.35]], tE, tArrive, t);
    else walk = walkAlong(peru, [[-0.95, -4.35], [-2.4, -4.0], [-5.0, -4.45], [-7.6, -4.6]], tGo, T.stair + 0.5, t);
    if (t >= tArrive && t < tGo) faceTo(peru, 0, -6, 1);
    const reach = sine(ap(t, tLift - 0.25, 0.5)) * (1 - ap(t, tTake, 0.3));
    const carry = t >= tTake ? 1 : 0;
    peru.pose({ walk, phase: t * 7.2, reach, carry: sine(ap(t, tTake - 0.2, 0.4)) });
    // painting: wall, then lifted toward the chest
    const k = sine(ap(t, tLift + 0.15, tTake - tLift));
    peru.updateMatrixWorld(true);
    const hold = peru.localToWorld(new THREE.Vector3(0, 1.32, 0.42));
    painting.position.lerpVectors(PAINT_WALL, hold, k);
    const qWall = new THREE.Quaternion(), qHold = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, peru.rotation.y + Math.PI, 0));
    painting.quaternion.slerpQuaternions(qWall, qHold, k);
    painting.scale.setScalar(lerp(1, 0.82, k));
    const gl = clamp(ap(t, W('f05', 'glass'), 0.3)) * (1 - ap(t, W('f05', 'helped') + 1.4, 0.6));
    painting.userData.edges.material.opacity = 0.25 + gl * 0.75; painting.userData.glass.material.opacity = 0.12 + gl * 0.18;
    const pegFlash = clamp(ap(t, W('f03', 'four'), 0.2)) * (1 - ap(t, W('f03', 'pegs') + 0.9, 0.5));
    gal.userData.pegMat.emissiveIntensity = pegFlash * 0.9;
    glowRed.position.copy(painting.position).add(new THREE.Vector3(0, 0, 0.8));
    overlay.push(() => {
      const [mx, my] = screenPos(PAINT_WALL.clone().add(new THREE.Vector3(0, 0.7, 0)), camera);
      label(ctx, t, W('f03', 'painting'), 'THE MONA LISA', mx, my, { color: '#e8322f', dx: 300, dy: -110, until: S('f04') + 0.8 });
      const [fx, fy] = screenPos(peru.position.clone().setY(1.95), camera);
      label(ctx, t, W('f04', 'Vincenzo'), 'VINCENZO PERUGGIA', fx, fy, { color: '#2b8cff', dx: -280, dy: -90, size: 38, until: S('f06') - 0.2 });
      label(ctx, t, W('f05', 'helped'), 'HELPED BUILD ITS GLASS CASE', fx, fy + 70, { color: '#2b8cff', dx: -300, dy: 40, size: 30, until: S('f06') - 0.2 });
    });
  }
  if (sc === 'stair') {
    setKey(4, 12, 8, -1, -1, 2, 2.4, 10); peru.visible = true; painting.visible = true;
    const tStrip = W('f06', 'strips'), tDown = W('f06', 'glass') + 0.1, tOut = W('f06', 'walks');
    let walk = 0;
    if (t < tStrip) walk = walkAlong(peru, [[-3.7, -1.3], [-3.2, 0.1]], T.stair, tStrip - 0.1, t);
    else walk = walkAlong(peru, [[-3.2, 0.1], [-3.3, 1.2], [-3.4, 5.4], [-4.4, 6.0], [-5.6, 6.0]], tDown, T.split - 0.1, t);
    // walking down the steps: lower y between z 1.0 and 5.4
    peru.position.y = -3.0 * clamp((peru.position.z - 1.0) / 4.4);
    if (t >= tStrip - 0.1 && t < tDown) peru.rotation.y = 0;
    peru.pose({ walk, phase: t * 7.2, carry: 1 });
    peru.updateMatrixWorld(true);
    painting.position.copy(peru.localToWorld(new THREE.Vector3(0, 1.32, 0.42)));
    painting.quaternion.setFromEuler(new THREE.Euler(0, peru.rotation.y + Math.PI, 0)); painting.scale.setScalar(0.82);
    const strip = ap(t, tStrip, 0.25);
    painting.userData.frame.visible = strip <= 0; painting.userData.glass.visible = strip <= 0;
    frameBits.visible = strip > 0;
    if (strip > 0) {
      const tf = t - tStrip, base = new THREE.Vector3(-3.2, 1.32, 0.52);
      frameBits.userData.bars.forEach((b, i) => { const dir = [[0, 1], [0, -1], [-1, 0], [1, 0]][i]; const fall = Math.min(1.32 / 0.82 + [0.6, -0.6, 0, 0][i] - 0.1, 0.5 * 9.8 * Math.max(0, tf - 0.15) ** 2);
        b.position.set([0, 0, -0.42, 0.42][i] + dir[0] * tf * 0.4, [0.6, -0.6, 0, 0][i] - fall + dir[1] * 0.1 * Math.min(tf, 0.3), 0); b.rotation.z = (i % 2 ? 1 : -1) * Math.min(1.4, tf * 2.2); });
      const pane = frameBits.userData.pane; pane.position.set(-0.6 * Math.min(tf, 0.8), Math.max(-1.32 / 0.82 + 0.05, -0.5 * 9.8 * Math.max(0, tf - 0.3) ** 2), 0.2); pane.rotation.x = -Math.min(1.5, tf * 1.8);
      frameBits.position.copy(base); frameBits.rotation.y = Math.PI; frameBits.scale.setScalar(0.82);
    }
    const open = ap(t, tOut - 0.7, 0.6);
    stair.userData.doorLight.material.opacity = open * 0.45; stair.userData.dl.intensity = open * 1.6;
    glowRed.position.copy(painting.position).add(new THREE.Vector3(0.4, 0.3, 0.6)); glowRed.intensity = 2.6; glowRed.distance = 4.5;
  }
  if (sc === 'split') {
    setKey(0, 14, 8, 0, 0, -1, 1.6, 10); hemi.intensity = 0.16;
    const L = split.userData.L;
    const tw = W('f07', 'walked') - 0.4;
    const walk = walkAlong(walker, [[0, -2.6], [0, -0.6], [0.4, 0.9]], tw, tw + 2.4, t);
    walker.visible = t > tw - 0.2; walker.pose({ walk, phase: t * 7.2 });
    clockHands.userData.hour.rotation.z = -7 * Math.PI / 6;   // hour hand at 7
    sitters.forEach((f, i) => { f.pose({ sit: 1, nod: 0.18 + Math.sin(t * 0.9 + i) * 0.06 }); });
    const lOn = 0.4 + 0.6 * clamp(ap(t, W('f07', 'own') - 0.4, 0.5)), rOn = 0.4 + 0.6 * clamp(ap(t, W('f07', 'Other'), 0.5));
    split.userData.L.children.forEach(o => { if (o.isPointLight) o.intensity = 2.2 * lOn; });
    split.userData.R.children.forEach(o => { if (o.isPointLight) o.intensity = 1.6 * rOn; });
    overlay.push(() => {
      ctx.save(); ctx.globalAlpha = 0.35 * clamp(ap(t, T.split + 0.2, 0.6)); ctx.fillStyle = '#e9e6df'; ctx.fillRect(959, 230, 2, 760); ctx.restore();
      typed(ctx, t, W('f07', 'disputed') - 0.1, 'ACCOUNTS DIFFER', 960, 120, { size: 58, color: '#ff3b36', align: 'center', cursorUntil: E('f07') });
      const [ax, ay] = screenPos(new THREE.Vector3(-4.8, 4.3, -1.9), camera), [bx, by] = screenPos(new THREE.Vector3(4.8, 4.3, -1.9), camera);
      label(ctx, t, W('f07', 'own'), 'HIS ACCOUNT: THAT MORNING', ax, ay, { color: '#f2f0ea', ink: '#111', dy: -40, size: 30, until: T.empty - 0.2 });
      label(ctx, t, W('f07', 'Other'), 'OTHER ACCOUNTS: OVERNIGHT', bx, by, { color: '#f2f0ea', ink: '#111', dy: -40, size: 30, until: T.empty - 0.2 });
      card(ctx, t, W('f07', 'own') + 0.4, ['SOURCE', 'His 1913 interrogation (via Wikipedia)'], 200, 900, { w: 560, until: T.empty - 0.2 });
      card(ctx, t, W('f07', 'Other') + 0.4, ['SOURCES', 'NPR (2011) · Smithsonian Magazine (2011)'], 1160, 900, { w: 560, until: T.empty - 0.2 });
    });
  }
  if (sc === 'empty') {
    outline.visible = true; glowRed.position.set(0, 2.2, -4.9); glowRed.intensity = 1.6;
    const tD = W('f09', 'Sixty'), tOff = W('f10', 'When'), tC = W('f10', 'thousands') - 0.6;
    detectives.forEach((f, i) => {
      const t0 = tD + f.userData.delay * 0.8, k = sine(ap(t, t0, 1.6)), gone = ap(t, tOff + f.userData.delay * 0.4, 1.0);
      if (t < t0 || gone >= 1) return; f.visible = true;
      f.position.lerpVectors(f.userData.from, f.userData.home, k); f.rotation.y = k < 1 ? Math.atan2(f.userData.home.x - f.userData.from.x, f.userData.home.z - f.userData.from.z) : f.userData.face + Math.sin(t * 0.6 + i) * 0.3;
      f.userData.mat.opacity = 0.9 * (1 - gone); f.pose({ walk: k < 1 ? 1 : 0, phase: t * 7 + i, nod: 0.1 });
    });
    if (t > tD + 0.6 && t < tOff + 0.8) { picasso.visible = true; picasso.position.set(2.4, 0, 1.2); picasso.rotation.y = -0.6; picasso.pose({ nod: 0.12 }); picasso.userData.mat.opacity = 0.9 * (1 - ap(t, tOff, 0.8)); }
    crowd.forEach((f, i) => {
      const t0 = tC + f.userData.delay, k = sine(ap(t, t0, 1.5)); if (t < t0) return; f.visible = true;
      const from = f.userData.home.clone().add(new THREE.Vector3(0, 0, 6.5)); f.position.lerpVectors(from, f.userData.home, k);
      f.rotation.y = Math.PI + Math.sin(t * 0.5 + i) * 0.12; f.pose({ walk: k < 1 ? 1 : 0, phase: t * 7 + i * 0.7, nod: -0.08 });
    });
    overlay.push(() => {
      typed(ctx, t, S('f08'), 'THE NEXT DAY', 96, 118, { size: 40, hold: W('f10', 'When') - S('f08') });
      const [ox, oy] = screenPos(PAINT_WALL.clone().add(new THREE.Vector3(0, 0.7, 0)), camera);
      label(ctx, t, W('f08', 'gone') - 0.1, 'GONE', ox, oy, { color: '#e8322f', dx: 220, dy: -90, until: W('f09', 'Sixty') + 0.6 });
      if (t >= tD) { ctx.save(); ctx.globalAlpha = clamp(ap(t, tD, 0.3)) * clamp((tOff - t) / 0.4); ctx.font = '800 120px Inter'; ctx.fillStyle = '#4d86ff'; ctx.textAlign = 'right';
        ctx.fillText(String(Math.round(60 * eOut(ap(t, tD, 1.6)))), 1820, 190); ctx.font = '700 30px Inter'; ctx.fillStyle = '#e9e6df'; ctx.fillText('DETECTIVES', 1820, 236); ctx.restore(); }
      if (picasso.visible) { const [px, py] = screenPos(picasso.position.clone().setY(1.95), camera);
        label(ctx, t, W('f09', 'Pablo'), 'PABLO PICASSO: QUESTIONED', px, py, { color: '#2b8cff', dx: 180, dy: -110, size: 34, until: tOff + 0.3 }); }
      typed(ctx, t, W('f10', 'reopens') - 0.1, 'THE LOUVRE REOPENS', 96, 118, { size: 40 });
      const kaf = crowd[39]; if (kaf.visible) { const [kx, ky] = screenPos(kaf.position.clone().setY(1.95), camera);
        label(ctx, t, W('f10', 'Franz'), 'FRANZ KAFKA', kx, ky, { color: '#2b8cff', dx: -60, dy: -150, size: 34 }); }
    });
  }
  if (sc === 'back') {
    painting.visible = true; painting.position.copy(PAINT_WALL); painting.quaternion.identity(); painting.scale.setScalar(1);
    painting.userData.frame.visible = painting.userData.glass.visible = true;
    overlay.push(() => { typed(ctx, t, W('f16', 'theft') + 0.2, 'BACK IN THE LOUVRE', 96, 118, { size: 40, color: '#c9c6bf' }); });
  }
  if (sc === 'room') {
    setKey(-2, 12, 6, 0, 0, -1, 2.2, 8); hemi.intensity = 0.18;
    peruRoom.position.set(1.7, 0, -1.3); faceTo(peruRoom, 2.6, 1.2); peruRoom.pose({ nod: Math.sin(t * 1.3) * 0.05 });
    const tLeave = W('f11', 'believe') + 0.1;
    police.forEach((f, i) => {
      const home = [[2.9, 0.6], [3.3, -0.4]][i];
      if (t < tLeave) { f.position.set(home[0], 0, home[1]); faceTo(f, 1.7, -1.3); f.pose({ nod: 0.05 * Math.sin(t * 2 + i) }); }
      else { const w = walkAlong(f, [home, [3.4, 1.2], [5.2, 1.2]], tLeave + i * 0.3, tLeave + 1.9 + i * 0.3, t); f.pose({ walk: w, phase: t * 7 + i }); }
    });
    const tr = W('f12', 'trunk'), glow = clamp(ap(t, S('f12') + 0.4, 1.2));
    room.userData.slit.visible = glow > 0.05; trunkGlow.intensity = glow * 3.5; room.userData.lid.position.y = 0.69 + glow * 0.05;
    overlay.push(() => {
      typed(ctx, t, T.room + 0.1, "PERUGGIA'S ROOM, PARIS", 96, 118, { size: 40, hold: T.map - T.room - 0.4 });
      if (t < tLeave + 1.4) { const [px, py] = screenPos(police[0].position.clone().setY(1.95), camera);
        label(ctx, t, W('f11', 'police'), 'POLICE', px, py, { color: '#2b8cff', dx: 160, dy: -100, size: 34, until: tLeave + 1.2 }); }
      const [qx, qy] = screenPos(peruRoom.position.clone().setY(1.95), camera);
      label(ctx, t, W('f11', 'Peruggia'), 'NOT A SUSPECT', qx, qy, { color: '#2b8cff', dx: -230, dy: -110, size: 34, until: S('f12') + 0.3 });
      const [tx, ty] = screenPos(new THREE.Vector3(-0.7, 0.8, -2.4), camera);
      label(ctx, t, tr, 'THE MONA LISA', tx, ty, { color: '#e8322f', dx: 260, dy: -140, size: 38 });
      const yr = t < W('f12', 'years') ? null : String(1911 + Math.min(2, Math.floor(ap(t, W('f12', 'years'), 2.4) * 3)));
      if (yr) { ctx.save(); ctx.globalAlpha = clamp(ap(t, W('f12', 'years'), 0.3)); ctx.font = 'bold 96px "Courier New", monospace'; ctx.fillStyle = '#ff3b36'; ctx.textAlign = 'right'; ctx.fillText(yr, 1820, 180); ctx.restore(); }
    });
  }
  if (sc === 'map') {
    setKey(-6, 20, 10, 2, 0, 0, 2.6, 16); scene.fog.density = 0.02;
    const k = clamp(ap(t, W('f13', 'train') - 0.1, W('f13', 'Florence') - W('f13', 'train') + 0.5));
    routeMesh.geometry.setDrawRange(0, Math.floor(routeTotal * k / 3) * 3);
    const p = route.getPointAt(Math.max(0.001, k)), q = route.getPointAt(Math.min(0.999, k + 0.01));
    train.position.copy(p).setY(0.48); train.lookAt(q.setY(0.48)); train.visible = k > 0 && k < 1;
    glowRed.position.copy(p).setY(1.2); glowRed.intensity = k > 0 ? 4 : 0; glowRed.distance = 6;
    overlay.push(() => {
      typed(ctx, t, W('f13', 'December'), 'DECEMBER 1913', 96, 118, { size: 40 });
      const [ax, ay] = screenPos(LL(48.857, 2.352).setY(0.4), camera), [bx, by] = screenPos(LL(43.77, 11.25).setY(0.4), camera);
      label(ctx, t, T.map + 0.3, 'PARIS', ax, ay, { color: '#f2f0ea', ink: '#111', dx: -90, dy: -80, size: 32 });
      label(ctx, t, W('f13', 'Florence'), 'FLORENCE', bx, by, { color: '#f2f0ea', ink: '#111', dx: 120, dy: -80, size: 32 });
      typed(ctx, t, W('f13', 'train') + 0.1, 'BY TRAIN', 96, 168, { size: 40, color: '#c9c6bf' });
    });
  }
  if (sc === 'dealer') {
    setKey(-3, 12, 5, 0, 0, -1, 2.0, 8); hemi.intensity = 0.18;
    painting.visible = true; painting.position.set(0, 1.0, -0.6); painting.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)); painting.scale.setScalar(0.82);
    painting.userData.frame.visible = painting.userData.glass.visible = false;
    glowRed.position.set(0, 1.9, -0.6); glowRed.intensity = 2.4; glowRed.distance = 4;
    dealerMan.position.set(-1.7, 0, -0.9); faceTo(dealerMan, 0, -0.6); dealerMan.pose({ nod: 0.2 });
    peruF.position.set(1.8, 0, -0.2); faceTo(peruF, 0, -0.6); peruF.pose({ nod: 0.1 });
    const tDir = W('f14', 'calls') - 0.2;
    const w = walkAlong(director, [[-3.6, -2.6], [-1.6, -2.0], [-0.5, -1.55]], tDir, tDir + 1.8, t);
    if (t > tDir + 1.8) faceTo(director, 0, -0.6); director.pose({ walk: w, phase: t * 7, nod: t > tDir + 1.8 ? 0.45 : 0, reach: 0.25 * sine(ap(t, tDir + 2.0, 0.6)) });
    const tArr = W('f14', 'Peruggia') - 0.7;
    police2.forEach((f, i) => { const tgt = [[2.6, 0.5], [1.3, 0.9]][i]; const ww = walkAlong(f, [[4.8, 1.4], tgt], tArr + i * 0.2, tArr + 1.2 + i * 0.2, t); f.visible = t > tArr - 0.3;
      if (t > tArr + 1.2 + i * 0.2) faceTo(f, 1.8, -0.2); f.pose({ walk: ww, phase: t * 7 + i }); });
    overlay.push(() => {
      typed(ctx, t, T.dealer + 0.1, 'FLORENCE', 96, 118, { size: 40 });
      const [dx, dy] = screenPos(director.position.clone().setY(1.95), camera);
      label(ctx, t, W('f14', 'director'), 'DIRECTOR OF THE UFFIZI', dx, dy, { color: '#2b8cff', dx: -150, dy: -120, size: 32, until: W('f14', 'Peruggia') - 0.2 });
      const [px, py] = screenPos(new THREE.Vector3(0, 1.1, -0.6), camera);
      label(ctx, t, W('f14', 'real'), 'AUTHENTIC', px, py, { color: '#e8322f', dx: 230, dy: -150, size: 38 });
      const [ax, ay] = screenPos(peruF.position.clone().setY(1.95), camera);
      label(ctx, t, W('f14', 'arrested'), 'ARRESTED', ax, ay, { color: '#2b8cff', dx: 150, dy: -110, size: 40 });
    });
  }
  if (sc === 'alone') {
    setKey(0, 14, 2, 0, 0, 0, 2.6, 6); hemi.intensity = 0.1;
    peruAlone.position.set(0, 0, 0.2); peruAlone.rotation.y = 0.15 * Math.sin(t * 0.4); peruAlone.pose({ nod: 0.15 });
    overlay.push(() => { typed(ctx, t, W('f15', 'bringing') - 0.2, 'HIS CLAIM: RETURNING IT TO ITALY', 96, 118, { size: 40 }); });
  }
  if (sc === 'outside') {
    setKey(-20, 30, 18, -4, 0, 0, 2.6, 26); scene.fog.density = 0.022;
    const fadeWorld = ap(t, DURATION - 4.2, 2.6);
    key.intensity = 2.6 * (1 - fadeWorld); hemi.intensity = 0.22 * (1 - fadeWorld);
    glowRed.position.copy(ext.userData.redPos); glowRed.intensity = 7; glowRed.distance = 10;
    overlay.push(() => {
      typed(ctx, t, DURATION - 3.6, 'THE DAY THE MONA LISA VANISHED', 960, 520, { size: 54, align: 'center', cps: 26 });
      ctx.save(); ctx.globalAlpha = clamp(ap(t, DURATION - 2.6, 0.5)); ctx.font = '600 24px Inter'; ctx.fillStyle = '#9a9890'; ctx.textAlign = 'center';
      ctx.fillText('SOURCES: NPR (2011) · SMITHSONIAN MAGAZINE (2011) · WIKIPEDIA', 960, 580); ctx.restore();
    });
  }

  const [, p, l, fov] = camPath(CAM[sc], t);
  const drift = 0.04;
  camera.position.set(p[0] + Math.sin(t * 0.37) * drift, p[1] + Math.sin(t * 0.29) * drift, p[2] + Math.cos(t * 0.31) * drift);
  camera.lookAt(l[0], l[1], l[2]); camera.fov = fov; camera.updateProjectionMatrix();
  if (FLAT) { for (const o of gal.children) if (o.isPoints || o.userData.isShaft) o.visible = false; scene.fog.density = 0; hemi.intensity = 1.1; composer.passes[1].strength = 0; composer.render(); K.ctx.drawImage(renderer.domElement, 0, 0, 1920, 1080); return; }
  composer.render();
  composite(K, t, Math.round(t * 30));
  overlay.forEach(f => f());
  let b = 0; for (const c of CUTS) b = Math.max(b, 1 - Math.abs(t - c) / 0.3);
  b = Math.max(b, 1 - t / 0.6, ap(t, DURATION - 0.6, 0.6));
  black(ctx, b);
}

// ---------- sound cues (the same times the picture uses) ----------
const CUES = [];
const ty = (t0, text, cps = 22) => [...text].forEach((ch, i) => { if (ch !== ' ') CUES.push(['tick', +(t0 + i / cps).toFixed(3), 0.06 + 0.02 * (i % 3)]); });
const pop = (t, g = 0.16) => CUES.push(['pop', +t.toFixed(3), g]);
CUES.push(['drone', 0, 0.17, { dur: T.room + 1.5, root: 55.0 }], ['drone', T.room - 1.0, 0.17, { dur: DURATION - T.room + 1.0, root: 49.0 }]);
for (const c of CUES_CUTS()) CUES.push(['whoosh', +(c - 0.45).toFixed(3), 0.10, { dur: 0.9 }]);
function CUES_CUTS() { return CUTS; }
ty(S('f01'), 'PARIS'); ty(W('f01', 'Monday'), 'MONDAY, 21 AUGUST 1911'); ty(W('f02', 'closed'), 'CLOSED TO VISITORS');
pop(W('f02', 'Louvre')); pop(W('f03', 'Salon'));
pop(W('f03', 'painting')); CUES.push(['ding', W('f03', 'four'), 0.05, { f0: 2640 }], ['ding', W('f05', 'glass'), 0.06, { f0: 1980 }]);
pop(W('f04', 'Vincenzo')); pop(W('f05', 'helped'));
CUES.push(['thud', S('f06') + 0.45, 0.22]);
CUES.push(['clunk', W('f06', 'strips') + 0.4, 0.2], ['clunk', W('f06', 'strips') + 0.62, 0.14], ['wind', W('f06', 'walks') - 0.7, 0.12, { dur: 2.2, bright: 1600 }]);
ty(W('f07', 'disputed') - 0.1, 'ACCOUNTS DIFFER'); CUES.push(['hit', W('f07', 'disputed') - 0.1, 0.32]); pop(W('f07', 'own')); pop(W('f07', 'Other'));
ty(S('f08'), 'THE NEXT DAY'); CUES.push(['hit', W('f08', 'gone') - 0.1, 0.36]); pop(W('f08', 'gone') - 0.1);
CUES.push(['pebbles', W('f09', 'Sixty'), 0.10, { dur: 3.0 }]); pop(W('f09', 'Pablo'));
ty(W('f10', 'reopens') - 0.1, 'THE LOUVRE REOPENS'); CUES.push(['pebbles', W('f10', 'thousands') - 0.6, 0.10, { dur: 3.2 }]); pop(W('f10', 'Franz'));
ty(T.room + 0.1, "PERUGGIA'S ROOM, PARIS"); pop(W('f11', 'police')); pop(W('f11', 'Peruggia'));
CUES.push(['riser', S('f12') - 0.3, 0.10, { dur: 1.4 }], ['hit', W('f12', 'trunk'), 0.3]); pop(W('f12', 'trunk'));
for (let k = 0; k < 3; k++) CUES.push(['tick', +(W('f12', 'years') + k * 0.8).toFixed(3), 0.2]);
ty(W('f13', 'December'), 'DECEMBER 1913'); ty(W('f13', 'train') + 0.1, 'BY TRAIN'); pop(T.map + 0.3); pop(W('f13', 'Florence'));
CUES.push(['rumble', W('f13', 'train') - 0.1, 0.16, { dur: W('f13', 'Florence') - W('f13', 'train') + 1.2, swell: 0.6 }]);
ty(T.dealer + 0.1, 'FLORENCE'); pop(W('f14', 'director')); pop(W('f14', 'real')); CUES.push(['ding', W('f14', 'real'), 0.07, { f0: 990 }], ['hit', W('f14', 'arrested'), 0.34]); pop(W('f14', 'arrested'));
ty(W('f15', 'bringing') - 0.2, 'HIS CLAIM: RETURNING IT TO ITALY');
ty(W('f16', 'theft') + 0.2, 'BACK IN THE LOUVRE');
ty(DURATION - 3.6, 'THE DAY THE MONA LISA VANISHED', 26); CUES.push(['hit', DURATION - 3.6, 0.3]);
CUES.sort((a, b) => a[1] - b[1]);
window.CUES = CUES; window.DURATION = DURATION;

// ---------- tutorial helpers: ?build (the gallery assembling piece by piece) and ?flat (the same frame without the look) ----------
const QS = new URLSearchParams(location.search), FLAT = QS.has('flat'), BUILD = QS.has('build');
for (const o of gal.children) if (o.isGroup && o.children.length === 2 && o.children[0].material?.blending === THREE.AdditiveBlending) o.userData.isShaft = true;
const PIECES = gal.children.filter(o => !o.isPoints && o !== outline && !o.userData.torso && !o.userData.isShaft && ![...detectives, ...crowd, picasso].includes(o));
PIECES.forEach(o => { o.userData.p0 = o.position.clone(); o.userData.s0 = o.scale.clone(); });
const BUILD_D = 9.0, B_STEP = 4.4 / PIECES.length, B_PAINT = 5.0, B_WALK = 5.9;
function buildAt(t) {
  for (const [k, g] of Object.entries(sets)) g.visible = k === 'gal';
  for (const f of [...detectives, ...crowd, picasso]) f.visible = false;
  outline.visible = false; hemi.intensity = 0.22; scene.fog.density = LOOK.fog * 0.55;
  setKey(-3, 14, 4, 0, 0, -3, 3.0, 11);
  PIECES.forEach((o, i) => { const k = eOut(ap(t, 0.45 + i * B_STEP, 0.42)); o.visible = k > 0.002; o.scale.copy(o.userData.s0).multiplyScalar(Math.max(0.002, k)); o.position.copy(o.userData.p0); o.position.y += (1 - k) * 1.4; });
  const kS = ap(t, 4.6, 1.0);
  for (const o of gal.children) if (o.userData.isShaft) { o.visible = kS > 0; o.children.forEach(m => { m.material.opacity = 0.16 * kS * (o.position.x > 0 ? 0.6 : 1); }); }
  galMotes.visible = kS > 0; galMotes.at(t);
  gal.userData.pegMat.emissiveIntensity = clamp(ap(t, B_PAINT - 0.7, 0.2)) * (1 - ap(t, B_PAINT + 0.3, 0.4)) * 0.9;
  const kp = eOut(ap(t, B_PAINT, 0.5));
  painting.visible = kp > 0.002; painting.position.copy(PAINT_WALL); painting.position.z += (1 - kp) * 1.2; painting.quaternion.identity(); painting.scale.setScalar(Math.max(0.002, kp));
  { const u = painting.userData; u.edges.material.opacity = 0.25; u.glass.material.opacity = 0.12; u.frame.visible = u.glass.visible = true; }
  glowRed.position.copy(PAINT_WALL).add(new THREE.Vector3(0, 0, 0.8)); glowRed.distance = 4.5; glowRed.intensity = 3.0 * kp;
  peru.visible = t > B_WALK;
  if (peru.visible) { const walk = walkAlong(peru, [[-8.2, 1.6], [-5.6, 1.4], [-2.6, -1.9]], B_WALK, BUILD_D + 0.4, t); peru.pose({ walk, phase: t * 7.2 }); }
  const u = sine(t / BUILD_D), a = lerp(0.5, 0.16, u), r = lerp(15.5, 10.0, u), y = lerp(8.8, 4.4, u);
  camera.position.set(-0.5 + r * Math.sin(a), y, -2.6 + r * Math.cos(a)); camera.lookAt(lerp(-1.2, -0.6, u), lerp(1.4, 2.0, u), lerp(-3.0, -4.4, u)); camera.fov = 40; camera.updateProjectionMatrix();
  composer.render(); composite(K, t, Math.round(t * 30)); black(K.ctx, 1 - ap(t, 0, 0.4));
}
if (BUILD) expose(K, BUILD_D, buildAt); else expose(K, DURATION, renderAt);
window.T = T;
