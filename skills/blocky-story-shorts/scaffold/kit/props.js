// Props and the dog for The Town Lifts At Midnight. Same blocky look as rig.js.
import * as THREE from 'three';
import { rbox, mat, part } from './rig.js';
import { canvasTex, rng, clamp, lerp, tex } from './core.js';

const pivot = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

// ---------- Biscuit: a blocky tan dog ----------
function dogFace(f) {
  const key = 'dogface-' + JSON.stringify(f);
  return canvasTex(key, 256, 256, (x, w, h) => {
    const ink = '#1b1414';
    for (const sx of [-1, 1]) {
      const ex = 128 + sx * 58, ey = 104;
      x.fillStyle = ink;
      if (f.eyes === 'happy') { x.lineWidth = 12; x.strokeStyle = ink; x.lineCap = 'round'; x.beginPath(); x.arc(ex, ey + 14, 22, 1.15 * Math.PI, 1.85 * Math.PI); x.stroke(); }
      else if (f.eyes === 'closed') { x.lineWidth = 10; x.strokeStyle = ink; x.lineCap = 'round'; x.beginPath(); x.arc(ex, ey, 20, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke(); }
      else { const r = f.eyes === 'wide' ? 30 : 25; x.beginPath(); x.ellipse(ex, ey, r * 0.85, r, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(ex - 7, ey - 9, 7, 0, 7); x.fill(); }
      if (f.sad) { x.strokeStyle = ink; x.lineWidth = 9; x.beginPath(); x.moveTo(ex - sx * 24, ey - 40); x.lineTo(ex + sx * 18, ey - 30); x.stroke(); }
    }
  }, { srgb: true });
}
export function makeDog({ scale = 0.6 } = {}) {
  const fur = mat('#C8955A', { rough: 0.85 }), dark = mat('#8A5A30', { rough: 0.85 }), cream = mat('#F1E3CC', { rough: 0.85 }), nose = mat('#1d1512', { rough: 0.3 });
  const root = new THREE.Group(); root.scale.setScalar(scale); root.rotation.order = 'YXZ';
  const body = pivot(root, 0, 1.25, 0);
  part(rbox(1.15, 1.0, 1.9, 0.28), fur, 0, 0, 0, body);
  part(rbox(0.9, 0.3, 1.5, 0.12), cream, 0, -0.42, 0.05, body);            // belly
  part(rbox(0.5, 0.45, 0.12, 0.1), mat('#c0392b', { rough: 0.5 }), 0, 0.15, 0.95, body);   // red collar tag area
  part(rbox(1.2, 0.2, 0.3, 0.08), mat('#c0392b', { rough: 0.5 }), 0, 0.28, 0.82, body);
  const legs = [[-0.34, 0.68], [0.34, 0.68], [-0.34, -0.68], [0.34, -0.68]].map(([lx, lz]) => {
    const p = pivot(body, lx, -0.35, lz);
    part(rbox(0.38, 0.8, 0.38, 0.12), fur, 0, -0.38, 0, p);
    part(rbox(0.42, 0.18, 0.5, 0.08), cream, 0, -0.82, 0.05, p);
    return p;
  });
  const neck = pivot(body, 0, 0.45, 0.85);
  const head = pivot(neck, 0, 0.35, 0.25);
  part(rbox(1.05, 0.98, 0.95, 0.28), fur, 0, 0, 0, head);
  part(rbox(0.62, 0.42, 0.5, 0.16), cream, 0, -0.22, 0.6, head);        // snout
  part(rbox(0.28, 0.2, 0.16, 0.08), nose, 0, -0.1, 0.86, head);
  const tongue = part(rbox(0.22, 0.06, 0.26, 0.05), mat('#e3707c', { rough: 0.5 }), 0, -0.45, 0.72, head);
  const faceMat = new THREE.MeshStandardMaterial({ map: dogFace({}), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), faceMat); face.position.set(0, 0.06, 0.481); head.add(face);
  const ears = [-1, 1].map(sx => { const p = pivot(head, sx * 0.52, 0.38, -0.05); part(rbox(0.18, 0.62, 0.42, 0.08), dark, sx * 0.04, -0.28, 0, p); return p; });
  const tail = pivot(body, 0, 0.3, -0.92);
  part(rbox(0.2, 0.2, 0.75, 0.08), fur, 0, 0.1, -0.32, tail);
  tail.rotation.x = -0.7;
  const dog = { root, body, head, neck, legs, ears, tail, tongue, face: faceMat };
  dog.setFace = f => { const k = JSON.stringify(f); if (dog._fk !== k) { dog._fk = k; faceMat.map = dogFace(f); faceMat.needsUpdate = true; } };
  // p: x,y,z,ry,rx (whole dog), run (phase in cycles), amt (0..1 run strength), tail (wag 0..1), hx/hy (head), ears (flap), tuck (legs folded for a jump), sit
  dog.set = (p = {}) => {
    root.position.set(p.x || 0, p.y || 0, p.z || 0); root.rotation.set(p.rx || 0, p.ry || 0, 0);
    const ph = (p.run || 0) * Math.PI * 2, a = p.amt ?? 0;
    const sw = [Math.sin(ph), Math.sin(ph + Math.PI), Math.sin(ph + 0.6), Math.sin(ph + Math.PI + 0.6)];
    legs.forEach((l, i) => { l.rotation.x = sw[i] * 0.85 * a + (p.tuck || 0) * (i < 2 ? -1.1 : 1.1); });
    body.position.y = 1.25 + Math.abs(Math.cos(ph)) * 0.18 * a - (p.sit || 0) * 0.35;
    body.rotation.x = -(p.sit || 0) * 0.5 + Math.sin(ph * 2) * 0.05 * a;
    if (p.sit) { legs[2].rotation.x = -1.2 * p.sit; legs[3].rotation.x = -1.2 * p.sit; }
    head.rotation.set(p.hx || 0, p.hy || 0, p.hz || 0);
    const wag = Math.sin((p.t || 0) * 22) * 0.7 * (p.tail ?? 0.5);
    tail.rotation.set(-0.7 - 0.3 * (p.tail ?? 0.5) + (p.tailDown || 0) * 1.6, wag, 0);
    ears.forEach((e, i) => { e.rotation.z = (i ? -1 : 1) * (0.15 + (p.ears || 0) * 0.6); e.rotation.x = -(p.ears || 0) * 0.5; });
    tongue.visible = !!p.tongue;
  };
  dog.set({}); return dog;
}

// ---------- Mr. Hobb's bike ----------
export function makeBike() {
  const g = new THREE.Group(); const red = mat('#C0392B', { rough: 0.35, metal: 0.4 }), black = mat('#1c1c1c', { rough: 0.6 }), chrome = mat('#d6d6d6', { rough: 0.25, metal: 0.9 });
  const R0 = 0.85;
  const wheels = [-1.25, 1.25].map(x0 => {
    const w = new THREE.Group(); w.position.set(0, R0, x0); g.add(w);
    part(new THREE.TorusGeometry(R0, 0.1, 10, 40).rotateY(Math.PI / 2), black, 0, 0, 0, w);
    part(new THREE.TorusGeometry(R0 - 0.1, 0.03, 6, 40).rotateY(Math.PI / 2), chrome, 0, 0, 0, w);
    for (let i = 0; i < 6; i++) { const s = part(new THREE.CylinderGeometry(0.02, 0.02, R0 * 2 - 0.2, 4), chrome, 0, 0, 0, w); s.rotation.x = i * Math.PI / 6; }
    part(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 10).rotateZ(Math.PI / 2), chrome, 0, 0, 0, w);
    return w;
  });
  const tube = (a, b, r = 0.075, m = red) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); const L = A.distanceTo(B);
    const c = part(new THREE.CylinderGeometry(r, r, L, 8), m, 0, 0, 0, g); c.position.copy(A).add(B).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return c; };
  const bb = [0, 0.75, -0.1], seat = [0, 1.75, -0.45], head = [0, 1.75, 0.9];
  tube(bb, seat); tube(bb, head); tube(seat, head); tube(bb, [0, R0, -1.25]); tube(seat, [0, R0, -1.25]); tube(head, [0, R0, 1.25], 0.07, chrome);
  part(rbox(0.32, 0.12, 0.62, 0.06), black, 0, 1.92, -0.5, g);
  tube([0, 1.75, 0.9], [0, 2.1, 0.85], 0.06, chrome); tube([-0.45, 2.12, 0.8], [0.45, 2.12, 0.8], 0.06, chrome);
  for (const sx of [-1, 1]) part(rbox(0.14, 0.12, 0.3, 0.05), black, sx * 0.48, 2.12, 0.8, g);
  part(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 14).rotateZ(Math.PI / 2), chrome, 0.08, 0.75, -0.1, g);
  // basket on the front
  part(rbox(0.7, 0.45, 0.5, 0.06), mat('#a87a45', { rough: 0.9, map: tex.wood([1, 1], '#a87a45') }), 0, 1.85, 1.25, g);
  g.userData.wheels = wheels;
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------- small props ----------
export function makeFeather() {
  const t = canvasTex('feather', 128, 512, (x, w, h) => {
    x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.95)';
    x.beginPath(); x.moveTo(w / 2, 10); x.bezierCurveTo(w * 0.95, h * 0.25, w * 0.9, h * 0.7, w / 2, h - 60); x.bezierCurveTo(w * 0.1, h * 0.7, w * 0.05, h * 0.25, w / 2, 10); x.fill();
    x.strokeStyle = 'rgba(200,205,220,0.9)'; x.lineWidth = 2; for (let i = 0; i < 30; i++) { const y = 40 + i * 14; x.beginPath(); x.moveTo(w / 2, y); x.lineTo(w * 0.12 + (i % 3) * 3, y - 24); x.moveTo(w / 2, y); x.lineTo(w * 0.88 - (i % 3) * 3, y - 24); x.stroke(); }
    x.strokeStyle = '#d8d2c4'; x.lineWidth = 5; x.beginPath(); x.moveTo(w / 2, 20); x.lineTo(w / 2, h - 4); x.stroke();
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 1.4), new THREE.MeshStandardMaterial({ map: t, transparent: true, side: THREE.DoubleSide, alphaTest: 0.05, roughness: 0.8, emissive: '#ffffff', emissiveIntensity: 0.15, emissiveMap: t }));
  const g = new THREE.Group(); g.add(m); return g;
}

export function makeMug() {
  const g = new THREE.Group(); const m = mat('#f4f1ea', { rough: 0.3 });
  part(new THREE.CylinderGeometry(0.22, 0.2, 0.46, 16), m, 0, 0.23, 0, g);
  part(new THREE.CylinderGeometry(0.23, 0.23, 0.1, 16), mat('#c0392b', { rough: 0.4 }), 0, 0.3, 0, g);
  part(new THREE.TorusGeometry(0.12, 0.04, 8, 16), m, 0.26, 0.24, 0, g);
  part(new THREE.CircleGeometry(0.19, 16).rotateX(-Math.PI / 2), mat('#4a2a18', { rough: 0.2 }), 0, 0.42, 0, g);
  return g;
}

function clockTex(key) {
  return canvasTex(key, 512, 512, (x, w, h) => {
    x.fillStyle = '#fbf6ea'; x.beginPath(); x.arc(256, 256, 250, 0, 7); x.fill();
    x.strokeStyle = '#3a2a1e'; x.lineWidth = 22; x.beginPath(); x.arc(256, 256, 240, 0, 7); x.stroke();
    x.fillStyle = '#2b1d14'; x.font = 'bold 70px Georgia'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; x.fillText(String(i), 256 + Math.sin(a) * 178, 256 - Math.cos(a) * 178); }
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, r0 = i % 5 ? 218 : 206; x.lineWidth = i % 5 ? 4 : 8; x.beginPath(); x.moveTo(256 + Math.sin(a) * r0, 256 - Math.cos(a) * r0); x.lineTo(256 + Math.sin(a) * 230, 256 - Math.cos(a) * 230); x.stroke(); }
  });
}
// wall clock: set(minutesPast11) like the tower
export function makeWallClock(r = 0.9) {
  const g = new THREE.Group();
  part(new THREE.CylinderGeometry(r * 1.08, r * 1.08, 0.18, 40).rotateX(Math.PI / 2), mat('#6b3f22', { rough: 0.5 }), 0, 0, 0, g);
  const f = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ map: clockTex('wallclock'), roughness: 0.5 })); f.position.z = 0.1; g.add(f);
  const hm = mat('#1d1a18', { rough: 0.4 });
  const hour = pivot(g, 0, 0, 0.13); part(rbox(0.09, r * 0.55, 0.03, 0.02), hm, 0, r * 0.25, 0, hour);
  const min = pivot(g, 0, 0, 0.16); part(rbox(0.06, r * 0.8, 0.03, 0.02), hm, 0, r * 0.38, 0, min);
  const sec = pivot(g, 0, 0, 0.18); part(rbox(0.025, r * 0.85, 0.02, 0.01), mat('#c0392b'), 0, r * 0.32, 0, sec);
  part(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 12).rotateX(Math.PI / 2), mat('#c9a227', { metal: 0.8, rough: 0.3 }), 0, 0, 0.2, g);
  g.userData.set = (mins, secs = 0) => { min.rotation.z = -mins / 60 * Math.PI * 2; hour.rotation.z = -((11 + mins / 60) / 12) * Math.PI * 2; sec.rotation.z = -secs / 60 * Math.PI * 2; };
  return g;
}

// a window frame with two curtains, for shots that look out of a window (place it in front of the camera)
export function makeWindowFrame({ w = 4, h = 5, curtain = '#d9a441' } = {}) {
  const g = new THREE.Group(); const wood = mat('#efe6d6', { rough: 0.7 });
  part(rbox(0.35, h, 0.4, 0.05), wood, -w / 2, 0, 0, g); part(rbox(0.35, h, 0.4, 0.05), wood, w / 2, 0, 0, g);
  part(rbox(w + 0.7, 0.35, 0.8, 0.05), wood, 0, -h / 2, 0.15, g); part(rbox(w + 0.7, 0.35, 0.4, 0.05), wood, 0, h / 2, 0, g);
  const cmat = new THREE.MeshStandardMaterial({ color: curtain, roughness: 0.9, side: THREE.DoubleSide });
  const curtains = [-1, 1].map(sx => {
    const geo = new THREE.PlaneGeometry(1.4, h + 0.6, 8, 16); const m = new THREE.Mesh(geo, cmat); m.position.set(sx * (w / 2 - 0.4), 0, -0.3); g.add(m);
    m.userData.base = geo.attributes.position.array.slice(); m.userData.sx = sx; return m;
  });
  g.userData.wave = (t, amt = 1) => curtains.forEach(m => {
    const pa = m.geometry.attributes.position, b = m.userData.base;
    for (let i = 0; i < pa.count; i++) { const x0 = b[i * 3], y0 = b[i * 3 + 1]; const k = (h / 2 + 0.3 - y0) / (h + 0.6);
      pa.setZ(i, Math.sin(x0 * 3 + t * 5 + y0) * 0.12 * amt * k - 0.5 * amt * k * k + Math.sin(t * 2.3 + y0 * 0.7) * 0.08 * amt);
      pa.setX(i, x0 + Math.sin(t * 3 + y0 * 1.3) * 0.1 * amt * k); }
    pa.needsUpdate = true; m.geometry.computeVertexNormals();
  });
  return g;
}

// a jagged crack along the street (island-local). reveal(k) shows the first k of it
export function makeStreetCrack(x0 = -16, x1 = -50, seed = 5) {
  const g = new THREE.Group(); const R0 = rng(seed); const black = mat('#0b0806', { rough: 1 }), lip = mat('#6d655c', { rough: 1 });
  const pts = []; let z = 0.5; for (let i = 0; i <= 40; i++) { z += (R0() - 0.5) * 1.1; z = clamp(z, -3, 3); pts.push(new THREE.Vector3(lerp(x0, x1, i / 40), 0.06, z)); }
  const segs = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], L = a.distanceTo(b), wid = 0.35 + R0() * 0.35;
    const s = new THREE.Group(); s.position.copy(a).add(b).multiplyScalar(0.5); s.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); g.add(s);
    part(new THREE.BoxGeometry(L + 0.2, 0.08, wid), black, 0, 0, 0, s);
    part(new THREE.BoxGeometry(L + 0.2, 0.14, 0.12), lip, 0, 0.03, wid / 2 + 0.05, s).rotation.x = 0.3;
    part(new THREE.BoxGeometry(L + 0.2, 0.14, 0.12), lip, 0, 0.03, -wid / 2 - 0.05, s).rotation.x = -0.3;
    if (R0() > 0.6) { const br = part(new THREE.BoxGeometry(1.2 + R0() * 1.5, 0.07, 0.14), black, 0.4, 0, 0, s); br.rotation.y = (R0() - 0.5) * 2; br.position.z = (R0() - 0.5) * 0.8; }
    segs.push(s);
  }
  g.userData.pts = pts;
  g.userData.reveal = k => segs.forEach((s, i) => { const v = clamp(k * segs.length - i); s.visible = v > 0; s.scale.set(1, 1, Math.max(0.01, v)); });
  return g;
}

export function makeLantern() {
  const g = new THREE.Group(); const metal = mat('#2a2622', { rough: 0.5, metal: 0.5 });
  part(rbox(0.6, 0.12, 0.6, 0.03), metal, 0, 0.9, 0, g); part(rbox(0.6, 0.1, 0.6, 0.03), metal, 0, 0, 0, g);
  for (const [x0, z0] of [[-0.27, -0.27], [0.27, -0.27], [-0.27, 0.27], [0.27, 0.27]]) part(rbox(0.06, 0.9, 0.06, 0.02), metal, x0, 0.45, z0, g);
  const glass = new THREE.Mesh(rbox(0.46, 0.72, 0.46, 0.04), new THREE.MeshStandardMaterial({ color: '#ffe1a0', emissive: '#ffb45a', emissiveIntensity: 3 })); glass.position.y = 0.45; g.add(glass);
  const light = new THREE.PointLight('#ffb76a', 14, 14, 2); light.position.y = 0.45; g.add(light);
  g.userData.light = light; g.userData.glass = glass;
  return g;
}

// bench (seat top at y = seat)
export function makeBench(w = 4.6, seat = 0.62) {
  const g = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ map: tex.wood([1, 1], '#7B5434'), roughness: 0.8 });
  part(rbox(w, 0.16, 1.1, 0.04), wood, 0, seat - 0.08, 0, g);
  part(rbox(w, 1.1, 0.14, 0.04), wood, 0, seat + 0.62, -0.55, g).rotation.x = -0.12;
  for (const sx of [-1, 1]) { part(rbox(0.14, seat, 0.14, 0.03), wood, sx * (w / 2 - 0.2), seat / 2 - 0.08, 0.4, g); part(rbox(0.14, seat + 1.2, 0.14, 0.03), wood, sx * (w / 2 - 0.2), (seat + 1.2) / 2 - 0.08, -0.5, g); }
  return g;
}

export function makeBlanket(w = 4.4, h = 1.6) {
  const t = canvasTex('blanket', 256, 256, (x, W2, H2) => { x.fillStyle = '#b83b3b'; x.fillRect(0, 0, W2, H2); x.strokeStyle = '#f1e3cc'; x.lineWidth = 10; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 32 + 16, 0); x.lineTo(i * 32 + 16, H2); x.stroke(); x.beginPath(); x.moveTo(0, i * 32 + 16); x.lineTo(W2, i * 32 + 16); x.stroke(); } });
  return new THREE.Mesh(rbox(w, h, 0.3, 0.14), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
}

// tray of loaves (for the baker)
export function makeLoaves(n = 4, spacing = 0.7) {
  const g = new THREE.Group(); const crust = mat('#c9873e', { rough: 0.6 }), top = mat('#e2a85c', { rough: 0.6 });
  for (let i = 0; i < n; i++) { const l = part(rbox(0.62, 0.36, 0.42, 0.16), crust, (i - (n - 1) / 2) * spacing, 0.18, 0, g); part(rbox(0.5, 0.06, 0.3, 0.03), top, (i - (n - 1) / 2) * spacing, 0.37, 0, g); }
  return g;
}

export function softSprite(key, color, opacity = 1) {
  const t = canvasTex(key, 128, 128, (x, w, h) => { const g = x.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color, transparent: true, opacity, depthWrite: false }));
}
