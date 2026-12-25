// The family's home interiors: the living room and Pip's bedroom. Built as a separate set (inward-facing rooms),
// placed far from the island; the window shows a painted street backdrop (night or morning).
import * as THREE from 'three';
import { rbox, mat, part } from './rig.js';
import { canvasTex, rng, tex, clamp, lerp } from './core.js';
import { makeWallClock, makeWindowFrame } from './props.js';

const pivot = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
// a door frame (two jambs and a lintel) around a 2.3 x 4.4 opening, in the door group's local frame
const doorFrame = g => { const m = mat('#efe6d6'); part(rbox(0.32, 4.6, 0.3, 0.04), m, -1.31, 2.3, 0, g); part(rbox(0.32, 4.6, 0.3, 0.04), m, 1.31, 2.3, 0, g); part(rbox(2.94, 0.32, 0.3, 0.04), m, 0, 4.56, 0, g); };

function backdrop(kind) {
  return canvasTex('backdrop-' + kind, 1024, 768, (x, w, h) => {
    const day = kind === 'day', R0 = rng(day ? 5 : 6);
    const g = x.createLinearGradient(0, 0, 0, h * 0.7);
    if (day) { g.addColorStop(0, '#6fb2ee'); g.addColorStop(1, '#f7dcb4'); } else { g.addColorStop(0, '#060c26'); g.addColorStop(1, '#2c3f78'); }
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    if (!day) { x.fillStyle = '#e8eeff'; for (let i = 0; i < 160; i++) { x.globalAlpha = 0.3 + R0() * 0.7; x.fillRect(R0() * w, R0() * h * 0.5, 2, 2); } x.globalAlpha = 1;
      const mg = x.createRadialGradient(780, 130, 10, 780, 130, 160); mg.addColorStop(0, 'rgba(220,230,255,0.5)'); mg.addColorStop(1, 'rgba(220,230,255,0)'); x.fillStyle = mg; x.fillRect(600, 0, 360, 320);
      x.fillStyle = '#fff8e4'; x.beginPath(); x.arc(780, 130, 44, 0, 7); x.fill(); }
    else { x.fillStyle = 'rgba(255,255,255,0.85)'; for (const [cx, cy, s] of [[200, 120, 1], [620, 80, 0.8], [880, 170, 1.1]]) for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(cx + k * 34 * s, cy + Math.sin(k * 2) * 10, 34 * s, 0, 7); x.fill(); } }
    // houses across the street
    let hx = -40;
    while (hx < w) {
      const bw = 170 + R0() * 90, bh = 260 + R0() * 120, top = h * 0.88 - bh;
      const wall = day ? ['#e8dcc4', '#c98a6e', '#d9c19a', '#c9d3c0'][Math.floor(R0() * 4)] : ['#28304d', '#2f2a44', '#323a52'][Math.floor(R0() * 3)];
      x.fillStyle = wall; x.fillRect(hx, top, bw, bh);
      x.fillStyle = day ? '#7A3B2E' : '#151a2e'; x.beginPath(); x.moveTo(hx - 12, top); x.lineTo(hx + bw / 2, top - 70); x.lineTo(hx + bw + 12, top); x.fill();
      for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
        const lit = !day && R0() > 0.3; x.fillStyle = day ? '#8fb3d9' : lit ? '#ffc36e' : '#1c2238';
        x.fillRect(hx + 30 + c * (bw - 100), top + 40 + r * 110, 40, 60);
      }
      hx += bw + 14;
    }
    x.fillStyle = day ? '#8b8378' : '#1d2030'; x.fillRect(0, h * 0.88, w, h * 0.12);
    // a lamp post
    x.fillStyle = day ? '#2a2e33' : '#0e1018'; x.fillRect(300, h * 0.45, 12, h * 0.45);
    if (!day) { const lg = x.createRadialGradient(306, h * 0.44, 4, 306, h * 0.44, 120); lg.addColorStop(0, 'rgba(255,190,110,0.9)'); lg.addColorStop(1, 'rgba(255,190,110,0)'); x.fillStyle = lg; x.fillRect(180, h * 0.3, 260, 240); }
  });
}

function wallpaper(key, base, dot) {
  return canvasTex(key, 256, 256, (x, w, h) => {
    x.fillStyle = base; x.fillRect(0, 0, w, h); x.fillStyle = dot;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); const cx = i * 64 + 32 + (j % 2) * 32, cy = j * 64 + 32; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 - Math.PI / 2; x.lineTo(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9); x.lineTo(cx + Math.cos(a + 0.63) * 4, cy + Math.sin(a + 0.63) * 4); } x.fill(); }
    x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, h - 6, w, 6);
  });
}

// room: inward-facing box with floor, walls, ceiling. Returns group + wall helpers.
function wallGeo(len, RH, holes = []) {
  const sh = new THREE.Shape(); sh.moveTo(-len / 2, 0); sh.lineTo(len / 2, 0); sh.lineTo(len / 2, RH); sh.lineTo(-len / 2, RH); sh.closePath();
  for (const [cx, cy, w, h] of holes) { const p = new THREE.Path(); p.moveTo(cx - w / 2, cy - h / 2); p.lineTo(cx - w / 2, cy + h / 2); p.lineTo(cx + w / 2, cy + h / 2); p.lineTo(cx + w / 2, cy - h / 2); p.closePath(); sh.holes.push(p); }
  const g = new THREE.ShapeGeometry(sh); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
  return g;
}
function room(parent, { W: RW, D: RD, H: RH = 6.5, wall, floorBase = '#9a6a42', trim = '#efe6d6', holes = [[], [], [], []] }) {
  const g = new THREE.Group(); parent.add(g);
  const floor = part(new THREE.PlaneGeometry(RW, RD).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex.wood([RW / 5, RD / 5], floorBase), roughness: 0.6 }), 0, 0, 0, g);
  floor.castShadow = false;
  part(new THREE.PlaneGeometry(RW, RD).rotateX(Math.PI / 2), mat('#f3ede2', { rough: 0.95 }), 0, RH, 0, g).castShadow = false;
  const wmat = new THREE.MeshStandardMaterial({ map: wall, roughness: 0.9 });
  const walls = [
    [RW, 0, -RD / 2, 0], [RW, 0, RD / 2, Math.PI], [RD, -RW / 2, 0, Math.PI / 2], [RD, RW / 2, 0, -Math.PI / 2],
  ].map(([len, x0, z0, ry], wi) => { const m = part(wallGeo(len, RH, holes[wi]), wmat, x0, 0, z0, g); m.rotation.y = ry; m.castShadow = false;
    const sk = part(rbox(len, 0.4, 0.12, 0.03), mat(trim, { rough: 0.7 }), x0, 0.2, z0, g); sk.rotation.y = ry; sk.translateZ(0.06); return m; });
  return { g, walls, W: RW, D: RD, H: RH };
}

// window cut into a wall: frame + glass + backdrop; at (x, y) on the back wall (z = -D/2)
function wallWindow(parent, { x: wx, y: wy, z: wz, ry = 0, w = 3.2, h = 3.4, dayNight }) {
  const g = new THREE.Group(); g.position.set(wx, wy, wz); g.rotation.y = ry; parent.add(g);
  const bdMat = new THREE.MeshBasicMaterial({ map: backdrop('night') });
  const bd = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.4, w * 1.8), bdMat); bd.position.z = -2.2; g.add(bd);
  // reveal (wall thickness) so the backdrop is only seen through the hole
  const rv = mat('#e8e0d2', { rough: 0.8 });
  part(new THREE.BoxGeometry(w + 6, 4, 2.2), rv, 0, h / 2 + 2, -1.1, g); part(new THREE.BoxGeometry(w + 6, 4, 2.2), rv, 0, -h / 2 - 2, -1.1, g);
  part(new THREE.BoxGeometry(3, h, 2.2), rv, -w / 2 - 1.5, 0, -1.1, g); part(new THREE.BoxGeometry(3, h, 2.2), rv, w / 2 + 1.5, 0, -1.1, g);
  const fr = makeWindowFrame({ w, h, curtain: '#d9a441' }); fr.position.z = 0.05; g.add(fr);
  // casement panels on hinges (open = 1)
  const glassMat = new THREE.MeshStandardMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.18, roughness: 0.1, depthWrite: false });
  const panels = [-1, 1].map(sx => { const p = pivot(g, sx * w / 2, 0, -0.1); const inner = new THREE.Group(); p.add(inner);
    part(rbox(w / 2, h, 0.12, 0.03), mat('#efe6d6'), -sx * w / 4, 0, 0, inner).material = mat('#efe6d6');
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(w / 2 - 0.3, h - 0.3), glassMat); gl.position.set(-sx * w / 4, 0, 0.07); inner.add(gl);
    // panel = frame only: hollow it by scaling a dark-less frame look: thin bars
    inner.children[0].scale.set(1, 1, 1); inner.children[0].visible = false;
    for (const [bx, by, bw2, bh2] of [[0, h / 2 - 0.1, w / 2, 0.2], [0, -h / 2 + 0.1, w / 2, 0.2], [-w / 4 + 0.1, 0, 0.2, h], [w / 4 - 0.1, 0, 0.2, h], [0, 0, w / 2, 0.12]]) part(rbox(bw2, bh2, 0.14, 0.03), mat('#efe6d6'), -sx * w / 4 + bx, by, 0, inner);
    p.userData.sx = sx; return p; });
  g.userData = { backdrop: bdMat, frame: fr, panels,
    set: (open, kind) => { panels.forEach(p => { p.rotation.y = p.userData.sx * open * 1.9; }); bdMat.map = backdrop(kind); } };
  return g;
}

function sofa(parent, x0, z0, ry = 0) {
  const g = new THREE.Group(); g.position.set(x0, 0, z0); g.rotation.y = ry; parent.add(g);
  const fab = mat('#4f6f8f', { rough: 0.95 }), cush = mat('#5f81a3', { rough: 0.95 });
  part(rbox(5.6, 0.7, 2.2, 0.2), fab, 0, 0.55, 0, g); part(rbox(5.6, 1.6, 0.6, 0.25), fab, 0, 1.4, -0.85, g);
  for (const sx of [-1, 1]) part(rbox(0.6, 1.2, 2.2, 0.25), fab, sx * 2.8, 1.0, 0, g);
  for (const sx of [-1, 1]) part(rbox(2.5, 0.35, 1.7, 0.16), cush, sx * 1.27, 1.05, 0.15, g);
  part(rbox(0.9, 0.9, 0.3, 0.2), mat('#e2b04a', { rough: 0.9 }), -2.1, 1.55, -0.4, g).rotation.z = 0.2;
  return g;
}

export function buildHome(scene, origin = new THREE.Vector3(0, -900, 0)) {
  const home = new THREE.Group(); home.position.copy(origin); scene.add(home);
  const H = {};
  // ---------- living room ----------
  const LR = room(home, { W: 18, D: 13, wall: wallpaper('wp-living', '#b9c9a7', '#a6b893'), holes: [[[-4, 3.4, 3.6, 3.2]], [], [], [[-2.5, 2.2, 2.3, 4.4]]] });
  H.living = LR.g;
  const win = wallWindow(LR.g, { x: -4, y: 3.4, z: -6.5, w: 3.6, h: 3.2 }); H.livingWindow = win;
  sofa(LR.g, -4, -4.6);
  const clock = makeWallClock(0.85); clock.position.set(3.2, 4.6, -6.42); LR.g.add(clock); H.wallClock = clock;
  // pictures
  const pic = (key, draw) => canvasTex(key, 128, 160, draw);
  const p1 = pic('pic-family', (x, w, h) => { x.fillStyle = '#7fb0d6'; x.fillRect(0, 0, w, h); x.fillStyle = '#5c8f4a'; x.fillRect(0, h * 0.65, w, h); for (const [cx, c] of [[30, '#E8742A'], [64, '#7a4fa0'], [98, '#F4C430']]) { x.fillStyle = c; x.fillRect(cx - 10, 70, 20, 36); x.fillStyle = '#E3AE84'; x.fillRect(cx - 9, 50, 18, 18); } });
  for (const [px, py, k] of [[6.2, 4.4, p1], [0.2, 4.8, pic('pic-boat', (x, w, h) => { x.fillStyle = '#9ec9e8'; x.fillRect(0, 0, w, h); x.fillStyle = '#3d6f9a'; x.fillRect(0, h * 0.6, w, h); x.fillStyle = '#c0392b'; x.beginPath(); x.moveTo(30, 96); x.lineTo(100, 96); x.lineTo(88, 110); x.lineTo(42, 110); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(64, 30); x.lineTo(64, 92); x.lineTo(100, 92); x.fill(); })]]) {
    part(rbox(1.3, 1.6, 0.1, 0.03), mat('#3a2a1e'), px, py, -6.44, LR.g);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.35), new THREE.MeshStandardMaterial({ map: k })); m.position.set(px, py, -6.38); LR.g.add(m);
  }
  // rug, floor lamp, side table, bookshelf, Pip's door on the right wall
  const rug = canvasTex('rug', 256, 256, (x, w, h) => { x.fillStyle = '#9c3d3d'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e9c46a'; x.lineWidth = 12; x.strokeRect(16, 16, w - 32, h - 32); x.strokeStyle = '#f1e3cc'; x.lineWidth = 5; x.strokeRect(36, 36, w - 72, h - 72); x.fillStyle = '#e9c46a'; x.beginPath(); x.moveTo(w / 2, 70); x.lineTo(w - 70, h / 2); x.lineTo(w / 2, h - 70); x.lineTo(70, h / 2); x.fill(); });
  part(new THREE.BoxGeometry(8, 0.06, 5.5), new THREE.MeshStandardMaterial({ map: rug, roughness: 1 }), 0, 0.03, 0.4, LR.g).castShadow = false;
  const lampG = new THREE.Group(); lampG.position.set(7.4, 0, -5); LR.g.add(lampG);
  part(new THREE.CylinderGeometry(0.08, 0.08, 4.4, 8), mat('#2a2622', { metal: 0.6, rough: 0.4 }), 0, 2.2, 0, lampG);
  part(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 16), mat('#2a2622'), 0, 0.06, 0, lampG);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 0.9, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#f3dfb0', emissive: '#ffb45a', emissiveIntensity: 1.2, side: THREE.DoubleSide })); shade.position.y = 4.5; lampG.add(shade);
  const lampLight = new THREE.PointLight('#ffbf7a', 38, 22, 1.6); lampLight.position.set(7.4, 4.2, -4.8); LR.g.add(lampLight);
  const fillLight = new THREE.PointLight('#ffd9a8', 22, 26, 1.4); fillLight.position.set(-1, 5.8, 3.5); LR.g.add(fillLight);
  const shelf = new THREE.Group(); shelf.position.set(-8.7, 0, 2); shelf.rotation.y = Math.PI / 2; LR.g.add(shelf);
  part(rbox(4, 5, 0.9, 0.05), mat('#6b4a30', { rough: 0.7 }), 0, 2.5, 0, shelf);
  const R0 = rng(4); for (let s = 0; s < 4; s++) for (let b = 0; b < 9; b++) { if (R0() < 0.15) continue; part(rbox(0.3, 0.8 + R0() * 0.3, 0.6, 0.03), mat(['#c0392b', '#2f6f9a', '#e2b04a', '#4a7a3a', '#8e5ea2'][Math.floor(R0() * 5)]), -1.6 + b * 0.4, 0.9 + s * 1.15, 0.1, shelf); }
  // Pip's door (right wall, x = +9): door on a hinge, with a sign
  const doorG = new THREE.Group(); doorG.position.set(8.96, 0, -2.5); doorG.rotation.y = -Math.PI / 2; LR.g.add(doorG);
  doorFrame(doorG);
  const dark = new THREE.Mesh(new THREE.BoxGeometry(2.5, 4.5, 2.4), new THREE.MeshBasicMaterial({ color: '#141722', side: THREE.BackSide })); dark.position.set(0, 2.25, -1.25); doorG.add(dark);
  const pipDoor = pivot(doorG, -1.15, 0, 0.05); part(rbox(2.3, 4.4, 0.16, 0.04), mat('#d9a441', { rough: 0.6 }), 1.15, 2.2, 0, pipDoor);
  const sign = canvasTex('pip-sign', 256, 128, (x, w, h) => { x.fillStyle = '#2f6f9a'; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, 24); x.fill(); x.fillStyle = '#ffd84a'; x.font = 'bold 76px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PIP ★', w / 2, h / 2 + 4); });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), new THREE.MeshStandardMaterial({ map: sign })); sg.position.set(1.15, 3.2, 0.1); pipDoor.add(sg);
  H.pipDoor = pipDoor;
  // treat bowl for Biscuit
  part(new THREE.CylinderGeometry(0.45, 0.35, 0.25, 16), mat('#c0392b', { rough: 0.4 }), 3.8, 0.13, 2.8, LR.g);
  H.livingLights = [lampLight, fillLight, shade];

  // ---------- Pip's bedroom (40 units to the side) ----------
  const PR = room(home, { W: 13, D: 11, wall: wallpaper('wp-pip', '#9cc4e4', '#ffe48a'), floorBase: '#a8774c', holes: [[], [[-3.6, 2.2, 2.4, 4.4]], [[0.5, 3.4, 3.0, 3.4]], []] });
  PR.g.position.x = 40; H.pip = PR.g;
  const pwin = wallWindow(PR.g, { x: -6.5, y: 3.4, z: -0.5, ry: Math.PI / 2, w: 3.0, h: 3.4 }); H.pipWindow = pwin;
  // bed against the back wall
  const bed = new THREE.Group(); bed.position.set(3.2, 0, -3.6); PR.g.add(bed); H.bed = bed;
  const wood = new THREE.MeshStandardMaterial({ map: tex.wood([1, 1], '#8a5a34'), roughness: 0.7 });
  part(rbox(3.4, 0.5, 6.2, 0.08), wood, 0, 0.7, 0, bed);
  part(rbox(3.4, 2.4, 0.3, 0.08), wood, 0, 1.2, -3.0, bed); part(rbox(3.4, 1.4, 0.3, 0.08), wood, 0, 0.7, 3.0, bed);
  part(rbox(3.2, 0.5, 5.9, 0.2), mat('#f4f1ea', { rough: 0.9 }), 0, 1.15, 0, bed);
  part(rbox(2.2, 0.45, 1.0, 0.22), mat('#ffffff', { rough: 0.9 }), 0, 1.6, -2.3, bed);
  const starBl = canvasTex('star-blanket', 256, 256, (x, w, h) => { x.fillStyle = '#f2c230'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const cx = i * 64 + 32 + (j % 2) * 16, cy = j * 64 + 32; x.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 - Math.PI / 2; x.lineTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14); x.lineTo(cx + Math.cos(a + 0.63) * 6, cy + Math.sin(a + 0.63) * 6); } x.fill(); } });
  const blanket = new THREE.Mesh(rbox(3.4, 0.3, 3.6, 0.14), new THREE.MeshStandardMaterial({ map: starBl, roughness: 0.95 })); blanket.position.set(0.2, 1.5, 1.0); blanket.rotation.set(0.05, 0.12, -0.08); blanket.castShadow = true; bed.add(blanket);
  const fold = new THREE.Mesh(rbox(3.0, 0.55, 1.1, 0.25), blanket.material); fold.position.set(-0.3, 1.65, -0.9); fold.rotation.set(0.3, 0.2, 0.1); bed.add(fold);
  // toys: rocket, blocks, star night light
  const rocket = new THREE.Group(); rocket.position.set(-2.5, 0, 2.2); PR.g.add(rocket);
  part(new THREE.CylinderGeometry(0.35, 0.35, 1.6, 12), mat('#f4f1ea'), 0, 1.1, 0, rocket); part(new THREE.ConeGeometry(0.35, 0.7, 12), mat('#c0392b'), 0, 2.25, 0, rocket);
  for (let i = 0; i < 3; i++) { const f = part(rbox(0.1, 0.6, 0.5, 0.03), mat('#c0392b'), Math.cos(i * 2.1) * 0.35, 0.5, Math.sin(i * 2.1) * 0.35, rocket); f.rotation.y = -i * 2.1; }
  for (const [bx, bz, c, r] of [[0.5, 3.4, '#2f6f9a', 0.3], [1.1, 3.6, '#e2b04a', 0.9], [0.8, 3.0, '#4a7a3a', 0.1]]) part(rbox(0.6, 0.6, 0.6, 0.06), mat(c), bx, 0.3, bz, PR.g).rotation.y = r;
  const nl = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), new THREE.MeshStandardMaterial({ color: '#ffe48a', emissive: '#ffd060', emissiveIntensity: 2.5 })); nl.position.set(5.6, 2.2, -5.2); nl.scale.set(1, 1, 0.4); PR.g.add(nl);
  // poster
  const post = canvasTex('pip-poster', 200, 260, (x, w, h) => { x.fillStyle = '#1f2d55'; x.fillRect(0, 0, w, h); x.fillStyle = '#C8955A'; x.fillRect(60, 110, 80, 60); x.fillRect(120, 80, 50, 50); x.fillStyle = '#ffd84a'; x.font = 'bold 34px Arial'; x.textAlign = 'center'; x.fillText('GOOD DOG', w / 2, 230); });
  const pm = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.1), new THREE.MeshStandardMaterial({ map: post })); pm.position.set(-2.4, 4.0, -5.45); PR.g.add(pm);
  // door on the front wall (z = +5.5) and the hall light that spills in when it opens
  const pdG = new THREE.Group(); pdG.position.set(3.6, 0, 5.46); pdG.rotation.y = Math.PI; PR.g.add(pdG);
  doorFrame(pdG);
  const hall = new THREE.Mesh(new THREE.BoxGeometry(2.5, 4.5, 2.4), new THREE.MeshBasicMaterial({ color: '#f3c98e', side: THREE.BackSide })); hall.position.set(0, 2.25, -1.25); pdG.add(hall);
  const inDoor = pivot(pdG, -1.15, 0, 0.05); part(rbox(2.3, 4.4, 0.16, 0.04), mat('#d9a441', { rough: 0.6 }), 1.15, 2.2, 0, inDoor);
  H.pipInDoor = inDoor;
  const hallSpot = new THREE.SpotLight('#ffcf8a', 0, 22, 0.42, 0.5, 1.2); hallSpot.position.set(3.6, 4.4, 7.5); hallSpot.target.position.set(3.2, 0, -2); PR.g.add(hallSpot, hallSpot.target); H.hallSpot = hallSpot;
  const moonSpot = new THREE.SpotLight('#9fb4ff', 0, 24, 0.5, 0.6, 1.2); moonSpot.position.set(-9.5, 6.5, -0.5); moonSpot.target.position.set(1, 0, 0); PR.g.add(moonSpot, moonSpot.target); H.moonSpot = moonSpot;
  const pipFill = new THREE.PointLight('#ffd9a8', 10, 22, 1.4); pipFill.position.set(0, 5.8, 2); PR.g.add(pipFill); H.pipFill = pipFill;
  const dayLight = new THREE.SpotLight('#fff1d6', 0, 30, 0.55, 0.6, 1.0); dayLight.position.set(-10, 7, -0.5); dayLight.target.position.set(2, 0, -1); PR.g.add(dayLight, dayLight.target); H.dayLight = dayLight;
  const dayLight2 = new THREE.SpotLight('#fff1d6', 0, 30, 0.6, 0.6, 1.0); dayLight2.position.set(-4, 7, -12); dayLight2.target.position.set(-2, 0, 2); LR.g.add(dayLight2, dayLight2.target); H.dayLight2 = dayLight2;

  // per-frame: kind 'night' | 'day'
  H.update = (t, s) => {
    const day = s.homeDay ? 1 : 0;
    win.userData.set(0, day ? 'day' : 'night');
    pwin.userData.set(s.pipWindowOpen ?? 0, day ? 'day' : 'night');
    pwin.userData.frame.userData.wave(t, s.curtainWave ?? 0);
    win.userData.frame.userData.wave(t, 0.05);
    clock.userData.set(s.wallMin ?? 58, s.wallSec ?? 0);
    pipDoor.rotation.y = -(s.pipDoorOpen || 0) * 1.6;
    inDoor.rotation.y = -(s.pipInDoorOpen || 0) * 1.5;
    hallSpot.intensity = (s.pipInDoorOpen || 0) * 30;
    moonSpot.intensity = day ? 0 : 22 * (s.moonSpot ?? 1);
    lampLight.intensity = day ? 8 : 38; fillLight.intensity = day ? 30 : 22; shade.material.emissiveIntensity = day ? 0.3 : 1.2;
    pipFill.intensity = day ? 26 : (s.pipFill ?? 6); nl.material.emissiveIntensity = day ? 0.3 : 2.5;
    dayLight.intensity = day ? 40 : 0; dayLight2.intensity = day ? 36 : 0;
  };
  H.group = home;
  return H;
}
