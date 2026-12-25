// "Night town on an island": the set for The Town Lifts At Midnight.
// Island top at local y=0, centred on the origin, radius R. The street runs along x.
// buildTown(scene) -> handles; call town.update(t, state) every frame with
// state = { lift (island height), shake (0..1), crack (0..1), dust (time since rumble start or -1), rocks (time since lift start or -1),
//           clockMin (minutes past 11), clouds (bool), outside (bool: show the fields around the island) }
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { tex, canvasTex, softDot, rng, hash, noise1, clamp, lerp } from './core.js';
import { rbox, mat, part } from './rig.js';
import { makeBench, makeLantern } from './props.js';

export const R = 54;
const WARM = '#ffb45a';

function windowTex(kind) {
  return canvasTex('win-' + kind, 128, 192, (x, w, h) => {
    if (kind === 'lit') {
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffd28a'); g.addColorStop(1, '#ff9a3c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#c8572a'; x.fillRect(0, 0, 26, h); x.fillRect(w - 26, 0, 26, h);      // curtains
      x.fillStyle = '#ffe9b8'; x.beginPath(); x.ellipse(w / 2, h * 0.36, 26, 32, 0, 0, 7); x.fill(); // lamp glow
    } else if (kind === 'dim') { x.fillStyle = '#2a3552'; x.fillRect(0, 0, w, h); x.fillStyle = '#3d4b70'; x.fillRect(10, 10, w / 2 - 14, h / 2 - 14); }
    else { x.fillStyle = '#ffcf7a'; x.fillRect(0, 0, w, h); }
    x.fillStyle = '#2b1d14'; x.fillRect(w / 2 - 5, 0, 10, h); x.fillRect(0, h / 2 - 5, w, 10);   // mullions
  });
}
const NIGHTMATS = [];   // [material, night emissiveIntensity, day emissiveIntensity]
const glowMat = (m, night, day) => { NIGHTMATS.push([m, night, day]); return m; };
const winMat = kind => glowMat(new THREE.MeshStandardMaterial({ map: windowTex(kind), emissive: '#ffffff', emissiveMap: windowTex(kind), emissiveIntensity: kind === 'lit' ? 1.6 : 0.25, roughness: 0.3 }), kind === 'lit' ? 1.6 : kind === 'shop' ? 1 : 0.25, kind === 'shop' ? 0.25 : 0.04);

function prismRoof(w, d, rh, overhang, material) {
  const s = new THREE.Shape(); const hd = d / 2 + overhang;
  s.moveTo(-hd, 0); s.lineTo(hd, 0); s.lineTo(0, rh); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w + overhang * 2, bevelEnabled: false });
  g.translate(0, 0, -(w + overhang * 2) / 2); g.rotateY(Math.PI / 2);
  const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; return m;
}

function house(o) {
  const { w, d, h, wall, wallColor, roofColor, seed } = o;
  const R0 = rng(seed);
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ map: wall === 'brick' ? tex.brick([w / 8, h / 8], wallColor) : tex.plaster([w / 10, h / 10], wallColor), roughness: 0.9 });
  const body = part(new THREE.BoxGeometry(w, h, d), wallMat, 0, h / 2, 0, g);
  // trim band between floors
  part(new THREE.BoxGeometry(w + 0.3, 0.4, d + 0.3), mat('#d9ccb4', { rough: 0.8 }), 0, h * 0.5, 0, g);
  const rh = d * 0.42;
  const roof = prismRoof(w, d, rh, 0.8, new THREE.MeshStandardMaterial({ map: tex.roof([w / 6, 2], roofColor), roughness: 0.75 }));
  roof.position.y = h; g.add(roof);
  if (R0() > 0.3) part(rbox(1.4, 3.2, 1.4, 0.1), new THREE.MeshStandardMaterial({ map: tex.brick([0.4, 0.6], '#7d4a3a') }), (R0() - 0.5) * w * 0.6, h + rh * 0.6, -d * 0.18, g);
  // windows front (+z) and back (-z)
  const floors = Math.max(2, Math.round(h / 6.2)); const cols = Math.max(2, Math.round(w / 4.2));
  for (const side of [1, -1]) for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    if (side === 1 && f === 0 && c === Math.floor(cols / 2)) continue;   // door goes here
    if (o.skip && side === 1 && o.skip(f, c)) continue;
    const wx = -w / 2 + (c + 0.5) * (w / cols), wy = (f + 0.55) * (h / floors);
    const kind = R0() < (side === 1 ? 0.72 : 0.55) ? 'lit' : 'dim';
    const fr = part(rbox(2.2, 3.1, 0.3, 0.06), mat('#3b2a1e', { rough: 0.7 }), wx, wy, side * (d / 2 + 0.05), g);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.7), winMat(kind)); gl.position.set(wx, wy, side * (d / 2 + 0.22)); if (side < 0) gl.rotation.y = Math.PI; g.add(gl);
    const sill = part(rbox(2.5, 0.22, 0.6, 0.05), mat('#d9ccb4'), wx, wy - 1.6, side * (d / 2 + 0.25), g);
    (g.userData.windows ||= []).push({ f, c, side, wx, wy, glass: gl, frame: fr, sill });
  }
  // door
  const dc = Math.floor(cols / 2), dx = -w / 2 + (dc + 0.5) * (w / cols);
  const hallTex = canvasTex('hall', 128, 256, (x, w, h) => { x.fillStyle = '#e9b778'; x.fillRect(0, 0, w, h); x.fillStyle = '#b27a46'; for (let i = 0; i < 8; i++) x.fillRect(w * 0.45 + i * 8, h - 20 - i * 22, w, 22); x.fillStyle = '#ffe2a8'; x.beginPath(); x.arc(w * 0.3, h * 0.18, 16, 0, 7); x.fill(); x.fillStyle = '#7a4a2a'; x.fillRect(0, h - 14, w, 14); });
  const hall = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 3.9), glowMat(new THREE.MeshStandardMaterial({ map: hallTex, emissive: '#ffffff', emissiveMap: hallTex, emissiveIntensity: 0.9 }), 0.9, 0.35)); hall.position.set(dx, 1.97, d / 2 + 0.02); g.add(hall);
  const door = new THREE.Group(); door.position.set(dx - 1.2, 0, d / 2 + 0.1); g.add(door);
  part(rbox(2.4, 4.0, 0.4, 0.08), mat(o.door || '#5a3424', { rough: 0.6 }), 1.2, 2.0, 0, door);
  part(new THREE.SphereGeometry(0.14, 10, 8), mat('#d4af37', { rough: 0.3, metal: 0.8 }), 1.95, 2.0, 0.26, door);
  part(rbox(3.2, 0.3, 1.4, 0.06), mat('#8f8a84'), dx, 0.15, d / 2 + 0.7, g);
  Object.assign(g.userData, { w, d, h, rh, doorX: dx, door });
  return g;
}

function bakery(o) {
  const g = house({ ...o, wall: 'plaster', wallColor: '#f0d9b5', roofColor: '#6b2f2a', skip: (f, c) => f === 0 });
  const { w, d } = g.userData;
  // shop window
  const win = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.42, 3.4), winMat('shop')); win.position.set(-w * 0.24, 2.6, d / 2 + 0.06); g.add(win);
  part(rbox(w * 0.46, 3.8, 0.3, 0.06), mat('#3b2a1e'), -w * 0.24, 2.6, d / 2 - 0.05, g);
  // striped awning
  const aw = canvasTex('awning', 256, 64, (x, W2, H2) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f6efe2' : '#c0392b'; x.fillRect(i * W2 / 8, 0, W2 / 8, H2); } });
  const awn = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.9, 2.6), new THREE.MeshStandardMaterial({ map: aw, side: THREE.DoubleSide, roughness: 0.8 }));
  awn.position.set(0, 4.9, d / 2 + 1.1); awn.rotation.x = -0.9; awn.castShadow = true; g.add(awn);
  // sign
  const sign = canvasTex('bakery-sign', 512, 128, (x, W2, H2) => { x.fillStyle = '#2b1a12'; x.fillRect(0, 0, W2, H2); x.strokeStyle = '#d4af37'; x.lineWidth = 8; x.strokeRect(8, 8, W2 - 16, H2 - 16); x.fillStyle = '#ffd98a'; x.font = 'bold 74px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BAKERY', W2 / 2, H2 / 2 + 4); });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.6), glowMat(new THREE.MeshStandardMaterial({ map: sign, emissive: '#ffffff', emissiveMap: sign, emissiveIntensity: 0.55 }), 0.55, 0.1));
  sg.position.set(0, 7.0, d / 2 + 0.12); g.add(sg);
  // bread in the window: little loaves
  for (let i = 0; i < 5; i++) part(rbox(0.9, 0.5, 0.6, 0.22), mat('#c9873e', { rough: 0.6 }), -w * 0.24 - 1.6 + i * 0.8, 1.3, d / 2 + 0.4, g);
  const uw = g.userData.windows.find(q => q.f === 1 && q.c === 1 && q.side === 1);
  const roomTex = canvasTex('bakeroom', 128, 192, (x, W2, H2) => { x.fillStyle = '#f0b46a'; x.fillRect(0, 0, W2, H2); x.fillStyle = '#9a6a3a'; for (let i = 0; i < 3; i++) x.fillRect(0, 40 + i * 50, W2, 8); x.fillStyle = '#c9873e'; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.ellipse(18 + j * 30, 30 + i * 50, 12, 8, 0, 0, 7); x.fill(); } });
  const bakeRoom = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.7), glowMat(new THREE.MeshStandardMaterial({ map: roomTex, emissive: '#ffffff', emissiveMap: roomTex, emissiveIntensity: 1.1 }), 1.1, 0.4));
  bakeRoom.position.set(uw.wx, uw.wy, d / 2 + 0.16); bakeRoom.visible = false; g.add(bakeRoom);
  const shutters = [-1, 1].map(sx => { const p = new THREE.Group(); p.position.set(uw.wx + sx * 1.1, uw.wy, d / 2 + 0.32); g.add(p);
    part(rbox(1.1, 2.9, 0.14, 0.04), new THREE.MeshStandardMaterial({ map: tex.wood([1, 1], '#3f6b5a'), roughness: 0.7 }), -sx * 0.55, 0, 0, p); p.userData.sx = sx; return p; });
  const bigSill = part(rbox(3.2, 0.24, 1.1, 0.05), mat('#d9ccb4'), uw.wx, uw.wy - 1.58, d / 2 + 0.5, g);
  g.userData.upper = { win: uw, bakeRoom, shutters, sillY: uw.wy - 1.46, sillZ: d / 2 + 0.6 };
  g.userData.openShutters = k => { shutters.forEach(p => { p.rotation.y = p.userData.sx * k * 2.6; }); bakeRoom.visible = k > 0.02; uw.glass.visible = k <= 0.02; };
  return g;
}

function clockFaceTex() {
  return canvasTex('clockface', 512, 512, (x, w, h) => {
    x.fillStyle = '#f3e6c4'; x.beginPath(); x.arc(256, 256, 250, 0, 7); x.fill();
    x.strokeStyle = '#2b1d14'; x.lineWidth = 14; x.beginPath(); x.arc(256, 256, 238, 0, 7); x.stroke();
    x.fillStyle = '#2b1d14'; x.font = 'bold 52px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const N = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.save(); x.translate(256 + Math.sin(a) * 182, 256 - Math.cos(a) * 182); x.rotate(a); x.fillText(N[i], 0, 0); x.restore(); }
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r0 = i % 5 ? 222 : 212; x.lineWidth = i % 5 ? 3 : 7; x.beginPath(); x.moveTo(256 + Math.sin(a) * r0, 256 - Math.cos(a) * r0); x.lineTo(256 + Math.sin(a) * 232, 256 - Math.cos(a) * 232); x.stroke(); }
  });
}

function clockTower() {
  const g = new THREE.Group(); const B = 10, Ht = 34;
  const stone = new THREE.MeshStandardMaterial({ map: tex.stone([2.2, 7], '#9a948c'), roughness: 0.9 });
  part(new THREE.BoxGeometry(B, Ht, B), stone, 0, Ht / 2, 0, g);
  part(new THREE.BoxGeometry(B + 1.2, 2.2, B + 1.2), new THREE.MeshStandardMaterial({ map: tex.stone([2.4, 0.5], '#8a847c') }), 0, 1.1, 0, g);
  part(new THREE.BoxGeometry(B + 0.8, 0.8, B + 0.8), mat('#cfc6b6'), 0, Ht - 9, 0, g);
  part(new THREE.BoxGeometry(B + 0.8, 0.8, B + 0.8), mat('#cfc6b6'), 0, Ht, 0, g);
  // belfry with arches (dark openings) + bell
  const bel = new THREE.Group(); bel.position.y = Ht; g.add(bel);
  for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) part(new THREE.BoxGeometry(1.6, 7, 1.6), stone, cx * 4.2, 3.5, cz * 4.2, bel);
  part(new THREE.BoxGeometry(B, 1, B), stone, 0, 7.5, 0, bel);
  const bell = new THREE.Mesh(new THREE.LatheGeometry([[0, 3.2], [1.2, 3.1], [1.6, 2.4], [1.9, 0.6], [2.5, 0], [2.3, -0.1], [0, 0.3]].map(p => new THREE.Vector2(p[0], p[1])), 28), mat('#b07a2a', { rough: 0.35, metal: 0.85 }));
  bell.position.y = 2.6; bell.castShadow = true; bel.add(bell);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(B * 0.82, 11, 4, 1), new THREE.MeshStandardMaterial({ map: tex.roof([3, 3], '#3f5a6b'), roughness: 0.7 }));
  roof.rotation.y = Math.PI / 4; roof.position.y = Ht + 8 + 5.5; roof.castShadow = true; g.add(roof);
  part(new THREE.CylinderGeometry(0.12, 0.12, 3, 6), mat('#c9a227', { metal: 0.9, rough: 0.3 }), 0, Ht + 8 + 12.2, 0, g);
  // four clock faces with hands
  const faceMat = glowMat(new THREE.MeshStandardMaterial({ map: clockFaceTex(), emissive: '#ffe2a6', emissiveMap: clockFaceTex(), emissiveIntensity: 0.55, roughness: 0.5 }), 0.55, 0.05);
  const hands = [];
  for (let i = 0; i < 4; i++) {
    const side = new THREE.Group(); side.rotation.y = i * Math.PI / 2; side.position.y = Ht - 4.6; g.add(side);
    const f = new THREE.Mesh(new THREE.CircleGeometry(3.6, 48), faceMat); f.position.z = B / 2 + 0.06; side.add(f);
    part(new THREE.TorusGeometry(3.7, 0.28, 10, 48), mat('#c9a227', { metal: 0.85, rough: 0.35 }), 0, 0, B / 2 + 0.08, side);
    const hm = mat('#1d1a18', { rough: 0.4, metal: 0.4 });
    const hour = new THREE.Group(); hour.position.z = B / 2 + 0.2; side.add(hour); part(rbox(0.36, 2.2, 0.12, 0.06), hm, 0, 1.0, 0, hour);
    const min = new THREE.Group(); min.position.z = B / 2 + 0.32; side.add(min); part(rbox(0.24, 3.2, 0.12, 0.05), hm, 0, 1.45, 0, min);
    part(new THREE.CylinderGeometry(0.3, 0.3, 0.3, 12).rotateX(Math.PI / 2), hm, 0, 0, B / 2 + 0.4, side);
    hands.push({ hour, min, side });
  }
  g.userData = { hands, bell, Ht, faceY: Ht - 4.6 };
  return g;
}

function lamp(lit = true) {
  const g = new THREE.Group(); const metal = mat('#1f2326', { rough: 0.5, metal: 0.6 });
  part(new THREE.CylinderGeometry(0.22, 0.32, 7.6, 10), metal, 0, 3.8, 0, g);
  part(new THREE.CylinderGeometry(0.5, 0.6, 0.6, 10), metal, 0, 0.3, 0, g);
  part(rbox(1.3, 0.2, 1.3, 0.05), metal, 0, 7.75, 0, g);
  const glass = new THREE.Mesh(new RoundedBoxGeometry(1.0, 1.3, 1.0, 2, 0.08), glowMat(new THREE.MeshStandardMaterial({ color: '#ffe1a0', emissive: WARM, emissiveIntensity: lit ? 3.2 : 0.1 }), 3.2, 0.05));
  glass.position.y = 8.55; g.add(glass);
  part(new THREE.ConeGeometry(0.95, 0.7, 4).rotateY(Math.PI / 4), metal, 0, 9.5, 0, g);
  g.userData.top = new THREE.Vector3(0, 8.55, 0);
  return g;
}

function tree(seed, s = 1) {
  const R0 = rng(seed); const g = new THREE.Group();
  part(new THREE.CylinderGeometry(0.4 * s, 0.6 * s, 5 * s, 7), mat('#4a3424', { rough: 0.9 }), 0, 2.5 * s, 0, g);
  const leaf = mat(['#2f4a2a', '#36552f', '#2a4426'][Math.floor(R0() * 3)], { rough: 0.85 });
  for (let i = 0; i < 4; i++) { const m = part(new THREE.IcosahedronGeometry((2.2 + R0() * 1.2) * s, 1), leaf, (R0() - 0.5) * 2.4 * s, (5.4 + R0() * 2.4) * s, (R0() - 0.5) * 2.4 * s, g); m.rotation.set(R0() * 3, R0() * 3, 0); }
  return g;
}

function cloudTex(i) {
  return canvasTex('cloud' + i, 256, 256, (x, w, h) => {
    const R0 = rng(100 + i);
    for (let k = 0; k < 14; k++) {
      const cx = w / 2 + (R0() - 0.5) * w * 0.55, cy = h * 0.55 + (R0() - 0.5) * h * 0.3, r = w * (0.14 + R0() * 0.16);
      const g = x.createRadialGradient(cx, cy - r * 0.3, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.6, 'rgba(225,232,255,0.6)'); g.addColorStop(1, 'rgba(160,175,220,0)');
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
    }
  }, { srgb: true });
}

export function buildTown(scene) {
  const town = {};
  // ---------- sky ----------
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color('#050b22') }, mid: { value: new THREE.Color('#13224a') }, hor: { value: new THREE.Color('#3a4f86') }, moonDir: { value: new THREE.Vector3(-0.28, 0.27, -0.92).normalize() }, glowCol: { value: new THREE.Color(0.35, 0.42, 0.65) } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top, mid, hor, moonDir, glowCol; varying vec3 vD;
      void main(){ float h = clamp(vD.y, -1.0, 1.0);
        vec3 c = mix(hor, mid, smoothstep(-0.05, 0.25, h)); c = mix(c, top, smoothstep(0.25, 0.85, h));
        float m = max(dot(normalize(vD), moonDir), 0.0); c += glowCol * pow(m, 24.0) * 0.55 + glowCol * 0.6 * pow(m, 4.0) * 0.25;
        if (h < -0.05) c = mix(hor * 0.8, vec3(0.03,0.05,0.12), smoothstep(-0.05, -0.5, h));
        gl_FragColor = vec4(c, 1.0); }` });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), skyMat); sky.renderOrder = -10; scene.add(sky);
  // stars
  const R1 = rng(7), sp = [];
  for (let i = 0; i < 2600; i++) { const u = R1() * 2 - 1, a = R1() * Math.PI * 2; const y = Math.abs(u) * 0.95 + 0.03; const r = Math.sqrt(1 - y * y); sp.push(Math.cos(a) * r * 3800, y * 3800, Math.sin(a) * r * 3800); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#dfe8ff', size: 2.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85, depthWrite: false })); scene.add(stars);
  // moon
  const moonTex = canvasTex('moon', 512, 512, (x, w, h) => {
    const g = x.createRadialGradient(w * 0.45, h * 0.42, 10, w / 2, h / 2, w * 0.48); g.addColorStop(0, '#fffbea'); g.addColorStop(0.85, '#e9e4cf'); g.addColorStop(1, '#cfcab4');
    x.fillStyle = g; x.beginPath(); x.arc(w / 2, h / 2, w * 0.48, 0, 7); x.fill();
    const R0 = rng(9); for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(150,145,125,${0.18 + R0() * 0.25})`; x.beginPath(); x.arc(w * (0.2 + R0() * 0.6), h * (0.2 + R0() * 0.6), 8 + R0() * 40, 0, 7); x.fill(); }
  });
  const moonDir = skyMat.uniforms.moonDir.value;
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, fog: false, color: '#ffffff' })); moon.scale.setScalar(330); scene.add(moon);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDot('moonglow', 'rgba(190,210,255,0.32)', 'rgba(190,210,255,0)'), fog: false, blending: THREE.AdditiveBlending, depthWrite: false })); glow.scale.setScalar(950); scene.add(glow);
  town.sky = { sky, stars, moon, glow, moonDir };

  // ---------- lights ----------
  scene.fog = new THREE.FogExp2('#1a2850', 0.0011);
  const hemi = new THREE.HemisphereLight('#6d82c0', '#5a4636', 1.05); scene.add(hemi);
  const moonLight = new THREE.DirectionalLight('#c3d2ff', 2.2); moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(4096, 4096); Object.assign(moonLight.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 400 });
  moonLight.shadow.bias = -0.0005; moonLight.shadow.normalBias = 0.04; scene.add(moonLight, moonLight.target);
  const fill = new THREE.DirectionalLight('#7f90c8', 0.75); fill.position.set(0.62, 0.3, 0.72); scene.add(fill);   // soft cool fill from the side opposite the moon
  town.moonLight = moonLight; town.hemi = hemi; town.fill = fill;

  // ---------- island ----------
  const island = new THREE.Group(); scene.add(island); town.island = island;
  const topGeo = new THREE.CircleGeometry(R, 96); topGeo.rotateX(-Math.PI / 2);
  part(topGeo, new THREE.MeshStandardMaterial({ map: tex.grass([R / 6, R / 6]), roughness: 1 }), 0, 0, 0, island);
  const street = part(new THREE.PlaneGeometry(R * 2 - 2, 12).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex.cobble([R / 6, 1.2]), roughness: 0.85 }), 0, 0.03, 0, island);
  for (const sz of [-1, 1]) part(new THREE.BoxGeometry(R * 2 - 6, 0.35, 2.4), new THREE.MeshStandardMaterial({ map: tex.stone([R / 3, 0.3], '#a39d93') }), 0, 0.17, sz * 7.2, island);
  // rim band and rocky underside (a jagged inverted cone)
  const band = new THREE.CylinderGeometry(R, R * 0.985, 3.2, 96, 1, true);
  part(band, new THREE.MeshStandardMaterial({ map: tex.dirt([18, 1]), roughness: 1 }), 0, -1.6, 0, island);
  const cone = new THREE.ConeGeometry(R * 0.985, 64, 64, 14, true); cone.rotateX(Math.PI); cone.translate(0, -3.2 - 32, 0);
  const pa = cone.attributes.position; const v = new THREE.Vector3();
  for (let i = 0; i < pa.count; i++) {
    v.fromBufferAttribute(pa, i); const a = Math.atan2(v.z, v.x), k = clamp((-v.y - 3.2) / 64);
    const n = 1 + (0.22 * noise1(a * 5 + k * 3, 2) + 0.12 * noise1(a * 13 + k * 9, 5)) * Math.sqrt(k) - 0.04 * Math.sqrt(k);   // no ledge at the rim
    v.x *= n * (1 - 0.15 * k); v.z *= n * (1 - 0.15 * k); v.y += 4 * noise1(a * 7, 9) * k; pa.setXYZ(i, v.x, v.y, v.z);
  }
  cone.computeVertexNormals();
  part(cone, new THREE.MeshStandardMaterial({ map: tex.rock([10, 5]), roughness: 0.95, side: THREE.DoubleSide }), 0, 0, 0, island);
  // hanging roots
  const R2 = rng(13); const rootMat = mat('#4a3626', { rough: 1 });
  for (let i = 0; i < 70; i++) {
    const a = R2() * Math.PI * 2, rr = R * (0.55 + R2() * 0.42), y0 = -3 - (1 - rr / R) * 20;
    const pts = []; let px = Math.cos(a) * rr, pz = Math.sin(a) * rr; const L = 6 + R2() * 14;
    for (let k = 0; k <= 5; k++) pts.push(new THREE.Vector3(px + (R2() - 0.5) * 1.6 * k, y0 - L * k / 5, pz + (R2() - 0.5) * 1.6 * k));
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.18 + R2() * 0.2, 5);
    part(tube, rootMat, 0, 0, 0, island);
  }
  // rows of houses
  const palette = [['brick', '#9C5B43', '#5a3a32'], ['plaster', '#e8dcc4', '#7A3B2E'], ['plaster', '#d9c19a', '#46566b'], ['brick', '#8a4c3c', '#3e4a5a'], ['plaster', '#c9d3c0', '#7A3B2E'], ['plaster', '#e4c8b8', '#5a3a32']];
  const houses = []; const R3 = rng(17);
  const rows = [
    { z: -14.5, ry: 0, xs: [-42, -31, -20, -9, 2, 13] },
    { z: 14.5, ry: Math.PI, xs: [-31, -20, -9, 2, 13] },
  ];
  let idx = 0;
  for (const row of rows) for (const x0 of row.xs) {
    const p = palette[idx % palette.length]; const w = 10.4, d = 11, h = 12.5 + Math.floor(R3() * 3) * 2.2;
    let hs;
    if (row.z > 0 && x0 === 2) hs = bakery({ w, d, h: 13, seed: 900, door: '#7a2e22' });
    else hs = house({ w, d, h, wall: p[0], wallColor: p[1], roofColor: p[2], seed: 300 + idx, door: ['#5a3424', '#2f4a5a', '#6b2a2a', '#3a5a3a'][idx % 4],
      skip: row.z > 0 && x0 === -20 ? (f, c) => f === 1 && c === 1 : null });
    hs.position.set(x0, 0, row.z + (row.z > 0 && x0 === -31 ? 8.5 : 0)); hs.rotation.y = row.ry; island.add(hs); houses.push(hs);
    if (row.z > 0 && x0 === -31) town.hobbHouse = hs;
    if (row.z > 0 && x0 === -20) town.kidHouse = hs;
    if (row.z > 0 && x0 === 2) town.bakery = hs;
    idx++;
  }
  town.houses = houses;
  // island coordinates of a point given in a south-row house's local frame (those houses are turned to face the street)
  const southPt = (hs, lx, ly, lz) => new THREE.Vector3(hs.position.x - lx, ly, hs.position.z - lz);
  town.kidPt = (lx, ly, lz) => southPt(town.kidHouse, lx, ly, lz);
  town.hobbPt = (lx, ly, lz) => southPt(town.hobbHouse, lx, ly, lz);
  town.bakeryPt = (lx, ly, lz) => southPt(town.bakery, lx, ly, lz);
  // ---------- Mr. Hobb's porch and front yard (house-local: +z = toward the street) ----------
  {
    const hh = town.hobbHouse; const { d } = hh.userData; const white = mat('#efe6d6', { rough: 0.7 });
    const woodM = c => new THREE.MeshStandardMaterial({ map: tex.wood([2, 1], c), roughness: 0.8 });
    const porch = new THREE.Group(); porch.position.set(0, 0, d / 2); hh.add(porch);
    part(new THREE.BoxGeometry(10, 0.6, 3.4), woodM('#8a6a4a'), 0, 0.3, 1.7, porch);
    part(new THREE.BoxGeometry(10.6, 0.25, 3.9), woodM('#6b4a30'), 0, 4.9, 1.8, porch);
    for (const sx of [-1, 1]) part(rbox(0.32, 4.3, 0.32, 0.05), white, sx * 4.75, 2.75, 3.2, porch);
    for (const [x0, x1] of [[-4.75, 1.4], [3.8, 4.75]]) { const len = x1 - x0, n = Math.max(1, Math.round(len / 0.55));
      part(rbox(len, 0.16, 0.16, 0.04), white, (x0 + x1) / 2, 1.65, 3.25, porch);
      for (let i = 0; i <= n; i++) part(rbox(0.1, 1.05, 0.1, 0.02), white, x0 + i * len / n, 1.12, 3.25, porch); }
    part(new THREE.BoxGeometry(2.4, 0.3, 0.7), woodM('#7a5a3a'), 2.6, 0.15, 3.75, porch);
    const bench = makeBench(4.6, 0.62); bench.position.set(-2.2, 0.6, 0.85); porch.add(bench);
    const lantern = makeLantern(); lantern.position.set(1.0, 3.6, 2.7); lantern.scale.setScalar(0.9); porch.add(lantern); town.lantern = lantern;
    part(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 4), mat('#2a2622'), 1.0, 4.4, 2.7, porch);
    // picket fence along the pavement with a gate gap, a path, a mailbox, flowers
    const fz = 14.2 - d / 2;
    for (let xx = -7; xx <= 7.01; xx += 0.62) { if (xx > 1.5 && xx < 3.7) continue; part(rbox(0.22, 1.3, 0.1, 0.03), white, xx, 0.65, fz, porch); }
    for (const yy of [0.4, 1.0]) for (const [x0, x1] of [[-7, 1.4], [3.8, 7]]) part(rbox(x1 - x0, 0.12, 0.08, 0.02), white, (x0 + x1) / 2, yy, fz - 0.06, porch);
    for (let i = 0; i < 6; i++) part(new THREE.CylinderGeometry(0.42, 0.45, 0.08, 10), mat('#a39d93'), 2.6 + Math.sin(i * 1.7) * 0.2, 0.04, 4.4 + i * 0.85, porch);
    const mb = new THREE.Group(); mb.position.set(4.6, 0, fz - 0.5); porch.add(mb);
    part(rbox(0.16, 1.4, 0.16, 0.03), mat('#5a4636'), 0, 0.7, 0, mb); part(rbox(0.5, 0.45, 0.8, 0.12), mat('#2f6f9a', { rough: 0.4, metal: 0.3 }), 0, 1.55, 0, mb);
    part(rbox(0.06, 0.4, 0.2, 0.02), mat('#c0392b'), 0.28, 1.75, -0.1, mb);
    const R9 = rng(19); for (let i = 0; i < 22; i++) { const fx = -6.5 + R9() * 7.5, fz2 = 4.2 + R9() * 1.0; part(new THREE.SphereGeometry(0.16, 8, 6), mat(['#e86a8a', '#f2c230', '#f4f1ea', '#b07ad8'][i % 4], { rough: 0.6 }), fx, 0.35, fz2, porch); part(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 4), mat('#3f6a2a'), fx, 0.17, fz2, porch); }
    town.porch = porch;
    town.hobbBench = town.hobbPt(-2.2, 0.6 + 0.62, d / 2 + 0.85);   // seat centre (island coords)
    town.hobbYard = town.hobbPt(-2.6, 0, d / 2 + 6.4);                // where the bike lands
  }
  part(new THREE.PlaneGeometry(30, 22).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex.cobble([4, 3]), roughness: 0.85 }), 33, 0.025, 15, island);
  // clock tower at the east end, north side
  const tower = clockTower(); tower.position.set(32, 0, -15.5); island.add(tower); town.tower = tower;
  // lamps along both pavements
  const lamps = [];
  for (const sz of [-1, 1]) for (let x0 = -40; x0 <= 40; x0 += 13) { if (sz > 0 && (Math.abs(x0 + 6 + 18.25) < 6 || x0 + 6 > 28)) continue; const l = lamp(); l.position.set(x0 + (sz > 0 ? 6 : 0), 0.35, sz * 7.6); island.add(l); lamps.push(l); }
  town.lamps = lamps;
  const lampLights = [];
  for (let i = 0; i < 8; i++) { const pl = new THREE.PointLight(WARM, 70, 26, 2); island.add(pl); lampLights.push(pl); }
  town.lampLights = lampLights;
  // trees and fences in the back yards, near the rim
  const R4 = rng(23);
  for (let i = 0; i < 46; i++) {
    const a = R4() * Math.PI * 2, rr = R * (0.6 + R4() * 0.34); const x0 = Math.cos(a) * rr, z0 = Math.sin(a) * rr;
    if (Math.abs(z0) < 22 && Math.abs(x0) < 48) continue;
    if (Math.hypot(x0 - 32, z0 + 15.5) < 9) continue;
    if (x0 > -42 && x0 < -20 && z0 > 12 && z0 < 34) continue;   // Mr. Hobb's house and yard
    if (x0 > 16 && z0 > -4 && z0 < 44) continue;   // keep the plaza and the view of the clock clear
    const t = tree(500 + i, 0.8 + R4() * 0.5); t.position.set(x0, 0, z0); t.rotation.y = R4() * 6; island.add(t);
  }
  // kid's bay window (on the kid's house front, first floor): a box that sticks out of the facade with a lit room inside
  {
    const kh = town.kidHouse; const { d, h } = kh.userData;
    const bay = new THREE.Group(); bay.position.set(-1.75, 6.6, d / 2); kh.add(bay);   // local to house: +z = street side
    const BW = 6.2, BH = 6.8, BD = 3.4; const frame = mat('#d8cfbf', { rough: 0.7 });
    part(new THREE.BoxGeometry(BW + 0.6, 0.5, BD + 0.4), frame, 0, -0.25, BD / 2, bay);
    part(new THREE.BoxGeometry(BW + 0.6, 0.6, BD + 0.4), frame, 0, BH + 0.3, BD / 2, bay);
    for (const sx of [-1, 1]) part(new THREE.BoxGeometry(0.4, BH, BD), frame, sx * (BW / 2 + 0.1), BH / 2, BD / 2, bay);
    const wp = canvasTex('wallpaper', 256, 256, (x, w, h2) => { x.fillStyle = '#5c7f8f'; x.fillRect(0, 0, w, h2); x.fillStyle = '#6e93a3'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.beginPath(); x.arc(i * 32 + 16 + (j % 2) * 16, j * 32 + 16, 5, 0, 7); x.fill(); } });
    part(new THREE.PlaneGeometry(BW, BH), new THREE.MeshStandardMaterial({ map: wp, roughness: 0.9 }), 0, BH / 2, 0.05, bay);
    // poster + shelf inside
    const poster = canvasTex('poster', 256, 340, (x, w, h2) => { x.fillStyle = '#1f2d55'; x.fillRect(0, 0, w, h2); x.fillStyle = '#ffd84a'; x.beginPath(); x.arc(w / 2, h2 * 0.4, 60, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 40px Arial'; x.textAlign = 'center'; x.fillText('SPACE', w / 2, h2 * 0.82); });
    part(new THREE.PlaneGeometry(1.6, 2.1), new THREE.MeshStandardMaterial({ map: poster }), -1.9, 4.4, 0.08, bay);
    // glass
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), new THREE.MeshBasicMaterial({ map: canvasTex('glass', 128, 256, (x, w, h2) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h2); x.fillStyle = '#000'; x.globalAlpha = 0.6; x.fillRect(0, 0, w, h2); x.globalAlpha = 1; x.fillStyle = '#ffffff'; x.transform(1, 0, -0.5, 1, 0, 0); x.fillRect(70, 0, 14, h2); x.fillRect(100, 0, 5, h2); }), color: '#b8ccef', transparent: true, opacity: 0.12, depthWrite: false }));
    glass.position.set(0, BH / 2, BD + 0.02); bay.add(glass);
    const inLight = new THREE.PointLight('#ffc27a', 7, 12, 2); inLight.position.set(1.8, 5.9, 0.7); bay.add(inLight);
    town.bay = { group: bay, BW, BH, BD, light: inLight, glass };
  }

  // ---------- outside: fields, road, pit, distant trees ----------
  const outside = new THREE.Group(); scene.add(outside); town.outside = outside;
  const ringShape = new THREE.Shape(); ringShape.absarc(0, 0, 2600, 0, Math.PI * 2, false);
  const hole = new THREE.Path(); hole.absarc(0, 0, R + 0.2, 0, Math.PI * 2, true); ringShape.holes.push(hole);
  const ringGeo = new THREE.ShapeGeometry(ringShape, 96); ringGeo.rotateX(-Math.PI / 2);
  const uv = ringGeo.attributes.uv; const pp = ringGeo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i) / 260, pp.getZ(i) / 260);
  const fieldTex = canvasTex('farmland', 1024, 1024, (x, w, h2) => {
    const R0 = rng(77); x.fillStyle = '#2c3d22'; x.fillRect(0, 0, w, h2);
    const cols = ['#4d6b33', '#5e7d3c', '#7f7d45', '#8f7a4c', '#5b4a35', '#41602f', '#6f8a46'];
    const xs = [0], ys = [0]; while (xs[xs.length - 1] < w) xs.push(xs[xs.length - 1] + 120 + R0() * 200); while (ys[ys.length - 1] < h2) ys.push(ys[ys.length - 1] + 110 + R0() * 180);
    xs[xs.length - 1] = w; ys[ys.length - 1] = h2;
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
      const c = cols[Math.floor(R0() * cols.length)]; x.fillStyle = c; x.fillRect(xs[i] + 5, ys[j] + 5, xs[i + 1] - xs[i] - 10, ys[j + 1] - ys[j] - 10);
      if (R0() > 0.5) { x.strokeStyle = 'rgba(0,0,0,0.18)'; x.lineWidth = 3; for (let k = xs[i] + 12; k < xs[i + 1] - 8; k += 12) { x.beginPath(); x.moveTo(k, ys[j] + 8); x.lineTo(k, ys[j + 1] - 8); x.stroke(); } }
    }
    x.fillStyle = '#2a3a1f'; for (let i = 0; i < 90; i++) { x.beginPath(); x.arc(R0() * w, R0() * h2, 2 + R0() * 3, 0, 7); x.fill(); }
  });
  part(ringGeo, new THREE.MeshStandardMaterial({ map: fieldTex, roughness: 1, color: '#e6ecd8' }), 0, 0, 0, outside);
  for (const sx of [-1, 1]) part(new THREE.PlaneGeometry(600, 10).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex.dirt([60, 1]), roughness: 1 }), sx * (R + 300), 0.04, 0, outside);
  const pit = new THREE.CylinderGeometry(R + 0.2, R * 0.6, 40, 96, 1, true);
  part(pit, new THREE.MeshStandardMaterial({ map: tex.dirt([20, 3]), side: THREE.BackSide, roughness: 1, color: '#c9b08e', emissive: '#2a1d12', emissiveIntensity: 0.6 }), 0, -20, 0, outside);
  part(new THREE.CircleGeometry(R * 0.6, 48).rotateX(-Math.PI / 2), mat('#4a3626'), 0, -40, 0, outside);
  const crack = new THREE.Mesh(new THREE.RingGeometry(R + 0.2, R + 1.4, 128).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0b0806', transparent: true, opacity: 0 }));
  crack.position.y = 0.05; outside.add(crack); town.crack = crack;
  // distant tree line (instanced)
  {
    const N = 420, trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.7, 5, 6), mat('#3a2a1e'), N), crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(3.2, 1), mat('#3e5e2f', { rough: 0.9 }), N);
    const R5 = rng(29), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    for (let i = 0; i < N; i++) { const a = R5() * Math.PI * 2, rr = R + 40 + R5() * 520; const x0 = Math.cos(a) * rr, z0 = Math.sin(a) * rr; const ang = Math.atan2(z0, x0); if (Math.abs(z0) < 14 || (Math.abs(ang - 0.63) < 0.32 && rr < 260) || (Math.abs(ang - 2.9) < 0.3 && rr < 220)) { trunk.setMatrixAt(i, m4.makeScale(0, 0, 0)); crown.setMatrixAt(i, m4.makeScale(0, 0, 0)); continue; } const k = 0.8 + R5() * 0.9;
      trunk.setMatrixAt(i, m4.compose(new THREE.Vector3(x0, 2.5 * k, z0), q, s.set(k, k, k))); crown.setMatrixAt(i, m4.compose(new THREE.Vector3(x0, 7 * k, z0), q, s.set(k * 1.2, k * 1.4, k * 1.2))); }
    trunk.castShadow = crown.castShadow = true; outside.add(trunk, crown);
  }
  // low hills on the horizon
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + 0.3; const hill = new THREE.Mesh(new THREE.SphereGeometry(260 + (i % 3) * 80, 24, 12), mat('#1d2b22', { rough: 1 })); hill.scale.y = 0.22; hill.position.set(Math.cos(a) * 1500, -20, Math.sin(a) * 1500); outside.add(hill); }

  // ---------- cloud sea (for the floating shots) ----------
  const clouds = new THREE.Group(); scene.add(clouds); town.clouds = clouds;
  const cmats = [0, 1, 2, 3].map(i => new THREE.SpriteMaterial({ map: cloudTex(i), transparent: true, depthWrite: false, color: '#a9b8e6', opacity: 0.8, fog: true }));
  const R6 = rng(31);
  const cdark = [0, 1].map(i => new THREE.SpriteMaterial({ map: cloudTex(i + 4), transparent: true, depthWrite: false, color: '#4f5f8f', opacity: 0.9, fog: true }));
  for (let i = 0; i < 300; i++) {
    const a = R6() * Math.PI * 2, rr = 60 + Math.sqrt(R6()) * 1400; const s = 70 + R6() * 120; const low = i % 3 === 0;
    const c = new THREE.Sprite(low ? cdark[i % 2] : cmats[i % 4]); c.position.set(Math.cos(a) * rr, low ? -14 + R6() * 6 : (R6() - 0.3) * 14, Math.sin(a) * rr); c.scale.set(s * 1.7, s, 1); clouds.add(c);
  }
  clouds.position.y = 95;

  // ---------- lift-off fx ----------
  const dust = new THREE.Group(); scene.add(dust); town.dust = dust;
  const dmat = new THREE.SpriteMaterial({ map: softDot('dust', 'rgba(150,135,115,0.55)', 'rgba(150,135,115,0)'), transparent: true, depthWrite: false });
  for (let i = 0; i < 70; i++) { const s = new THREE.Sprite(dmat.clone()); const a = i / 70 * Math.PI * 2; s.userData = { a, k: hash(i) }; dust.add(s); }
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ map: tex.rock([1, 1]), roughness: 1 }), 160);
  rocks.castShadow = true; scene.add(rocks); town.rocks = rocks;
  const R7 = rng(37); town.rockData = Array.from({ length: 160 }, () => ({ a: R7() * Math.PI * 2, r: R * (0.55 + R7() * 0.45), t0: R7() * 6, s: 0.3 + R7() * 1.4, vx: (R7() - 0.5) * 6, vz: (R7() - 0.5) * 6, spin: R7() * 6 }));

  // ---------- cloud wisps drifting through the street (for "the bread cools in the clouds", the porch) ----------
  const wisps = new THREE.Group(); island.add(wisps); town.wisps = wisps;
  const wispMat = new THREE.SpriteMaterial({ map: cloudTex(2), transparent: true, depthWrite: false, color: '#c8d4f2', opacity: 0, fog: true });
  const R8 = rng(41);
  for (let i = 0; i < 46; i++) { const sp = new THREE.Sprite(wispMat); sp.userData = { x: (R8() - 0.5) * 160, z: (R8() - 0.5) * 70, y: (R8() - 0.5) * 5, s: 7 + R8() * 12, v: 0.6 + R8() * 0.8 }; wisps.add(sp); }
  // ---------- night <-> morning ----------
  const U = skyMat.uniforms;
  const NIGHT = { top: U.top.value.clone(), mid: U.mid.value.clone(), hor: U.hor.value.clone(), glow: U.glowCol.value.clone(), fog: new THREE.Color('#1a2850'), key: new THREE.Color('#c3d2ff'), hs: new THREE.Color('#6d82c0'), hg: new THREE.Color('#5a4636'), fill: new THREE.Color('#7f90c8'), dir: moonDir.clone() };
  const DAY = { top: new THREE.Color('#3f86d6'), mid: new THREE.Color('#8ec2ee'), hor: new THREE.Color('#f8dcb8'), glow: new THREE.Color(1.0, 0.82, 0.55), fog: new THREE.Color('#c4d8ee'), key: new THREE.Color('#fff0d6'), hs: new THREE.Color('#d6e8ff'), hg: new THREE.Color('#8a7a5a'), fill: new THREE.Color('#ffd9b0'), dir: new THREE.Vector3(0.62, 0.36, 0.7).normalize() };
  const setDay = k => {
    U.top.value.copy(NIGHT.top).lerp(DAY.top, k); U.mid.value.copy(NIGHT.mid).lerp(DAY.mid, k); U.hor.value.copy(NIGHT.hor).lerp(DAY.hor, k); U.glowCol.value.copy(NIGHT.glow).lerp(DAY.glow, k);
    moonDir.copy(NIGHT.dir).lerp(DAY.dir, k).normalize();
    scene.fog.color.copy(NIGHT.fog).lerp(DAY.fog, k); scene.fog.density = lerp(0.0011, 0.0008, k);
    stars.material.opacity = 0.85 * (1 - k); stars.visible = k < 0.99; moon.visible = glow.visible = k < 0.5;
    moonLight.color.copy(NIGHT.key).lerp(DAY.key, k); hemi.color.copy(NIGHT.hs).lerp(DAY.hs, k); hemi.groundColor.copy(NIGHT.hg).lerp(DAY.hg, k); fill.color.copy(NIGHT.fill).lerp(DAY.fill, k);
    for (const [m, n, d] of NIGHTMATS) m.emissiveIntensity = lerp(n, d, k);
    lampLights.forEach(l => { l.intensity = lerp(70, 0, k); });
    town.bay.light.intensity = lerp(7, 0.5, k);
    town.lantern.userData.light.intensity = lerp(14, 0, k); town.lantern.userData.glass.material.emissiveIntensity = lerp(3, 0.1, k);
  };
  // ---------- per-frame update ----------
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S3 = new THREE.Vector3(), P = new THREE.Vector3();
  town.update = (t, st, camera) => {
    const lift = st.lift || 0, shake = st.shake || 0;
    island.position.set(noise1(t * 22, 1) * 0.35 * shake, lift + noise1(t * 25, 2) * 0.25 * shake, noise1(t * 20, 3) * 0.35 * shake);
    island.rotation.set(noise1(t * 6, 4) * 0.004 * shake + (st.tilt || 0), 0, noise1(t * 5, 5) * 0.004 * shake);
    const k = st.day || 0; setDay(k);
    island.visible = !st.hideTown && !st.hideIsland; outside.visible = !st.hideTown && st.outside !== false; clouds.visible = !st.hideTown && !!st.clouds;
    clouds.position.set(st.cloudX || 0, st.cloudY ?? 95, 0);
    hemi.intensity = st.hemi ?? lerp(1.05, 1.7, k); moonLight.intensity = st.moon ?? lerp(2.2, 3.4, k); fill.intensity = st.fill ?? lerp(0.75, 0.5, k);
    const wo = st.wisps || 0; wisps.visible = wo > 0 && !st.hideTown; wispMat.opacity = wo;
    if (wo > 0) wisps.children.forEach(sp => { const u = sp.userData; sp.position.set(((u.x + t * u.v * (st.wispSpeed ?? 6) + 80) % 160 + 160) % 160 - 80, (st.wispY ?? 9) + u.y, u.z); sp.scale.set(u.s * 1.7, u.s, 1); });
    crack.material.opacity = clamp(st.crack || 0) * 0.95; crack.scale.setScalar(1 + 0.02 * (st.crack || 0));
    // sky follows the camera
    sky.position.copy(camera.position); stars.position.copy(camera.position);
    moon.position.copy(camera.position).addScaledVector(moonDir, 2400); glow.position.copy(moon.position);
    moonLight.position.copy(island.position).addScaledVector(moonDir, 200); moonLight.target.position.copy(island.position);
    // clock hands: minutes past 11
    const mins = st.clockMin ?? 59.5;
    for (const h of tower.userData.hands) { h.min.rotation.z = -mins / 60 * Math.PI * 2; h.hour.rotation.z = -((11 + mins / 60) / 12) * Math.PI * 2; }
    tower.userData.bell.rotation.z = (st.bell || 0) * Math.sin(t * 9) * 0.35;
    // lamp lights: put the 8 lights on the lamps nearest the camera
    const camLocal = island.worldToLocal(camera.position.clone());
    const near = lamps.map(l => [l, l.position.distanceToSquared(camLocal)]).sort((a, b) => a[1] - b[1]).slice(0, lampLights.length);
    near.forEach(([l], i) => { lampLights[i].position.copy(l.position).add(l.userData.top); });
    // dust ring at the rim (age in s since the rumble started)
    const dAge = st.dust ?? -1; dust.visible = dAge >= 0;
    if (dAge >= 0) dust.children.forEach((s, i) => {
      const u = s.userData, age = dAge - u.k * 0.6; const k = clamp(age / 2.6);
      const rr = R + 1 + k * (6 + 10 * u.k); s.position.set(Math.cos(u.a) * rr, 1.5 + k * (4 + 6 * u.k) + (st.dustY || 0), Math.sin(u.a) * rr);
      s.scale.setScalar(6 + k * 18); s.material.opacity = age < 0 ? 0 : Math.sin(Math.PI * k) * 0.9;
    });
    // falling rocks (age in s since the lift began): each leaves the underside at its own time and falls freely
    const rAge = st.rocks ?? -1; rocks.visible = rAge >= 0;
    if (rAge >= 0) town.rockData.forEach((r, i) => {
      const a = rAge - r.t0; if (a < 0) { rocks.setMatrixAt(i, M.makeScale(0, 0, 0)); return; }
      const liftAt = st.liftAt ? st.liftAt(t - a) : lift;           // island height when it broke off
      const y0 = liftAt - 4 - (1 - r.r / R) * 18;
      P.set(Math.cos(r.a) * r.r + r.vx * a, y0 - 18 * a * a, Math.sin(r.a) * r.r + r.vz * a);
      if (P.y < -60) { rocks.setMatrixAt(i, M.makeScale(0, 0, 0)); return; }
      E.set(r.spin * a, r.spin * a * 0.7, 0); Q.setFromEuler(E); rocks.setMatrixAt(i, M.compose(P, Q, S3.setScalar(r.s)));
    });
    rocks.instanceMatrix.needsUpdate = true;
  };
  return town;
}
