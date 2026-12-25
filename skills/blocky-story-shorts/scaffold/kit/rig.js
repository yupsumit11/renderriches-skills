// Blocky character rig: rounded-box body parts on pivots, a painted face decal, costume pieces.
// Units: about 5.5 tall for an adult kid-size figure (scale the root for others).
// Pose with rig.set({...}); every field defaults to 0 (standing, arms down, looking ahead).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const GEO = new Map();
export function rbox(w, h, d, r = 0.12, seg = 3) {
  const k = [w, h, d, r, seg].join(',');
  if (!GEO.has(k)) GEO.set(k, new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01)));
  return GEO.get(k);
}
const MAT = new Map();
export function mat(color, { rough = 0.55, metal = 0, emissive = null, ei = 1, map = null } = {}) {
  const k = [color, rough, metal, emissive, ei, map?.uuid].join('|');
  if (!MAT.has(k)) MAT.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, map, emissive: emissive ?? 0x000000, emissiveIntensity: ei }));
  return MAT.get(k);
}
export function part(geo, material, x = 0, y = 0, z = 0, parent = null) {
  const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m); return m;
}
const pivot = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

// ---------- faces ----------
const FACE_CACHE = new Map();
// f: { eyes:'open'|'closed'|'happy'|'wide'|'squint', lx, ly (pupil look -1..1), brow: 'flat'|'up'|'worry'|'angry',
//      mouth: 'smile'|'grin'|'o'|'open'|'flat'|'frown'|'wobble'|'teeth', blush (0..1), tear (0..1), glasses }
function faceKey(f) { return JSON.stringify(f); }
export function faceTexture(f) {
  const key = faceKey(f); if (FACE_CACHE.has(key)) return FACE_CACHE.get(key);
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const ink = '#1b1414', lx = (f.lx || 0) * 14, ly = (f.ly || 0) * 12;
  x.lineCap = 'round'; x.lineJoin = 'round';
  // blush
  if (f.blush) { x.globalAlpha = 0.35 * f.blush; x.fillStyle = '#ff6f7a'; for (const sx of [-1, 1]) { x.beginPath(); x.ellipse(256 + sx * 150, 330, 52, 28, 0, 0, 7); x.fill(); } x.globalAlpha = 1; }
  // eyes
  for (const sx of [-1, 1]) {
    const ex = 256 + sx * 100, ey = 232;
    x.fillStyle = ink; x.strokeStyle = ink;
    const e = f.eyes || 'open';
    if (e === 'closed') { x.lineWidth = 16; x.beginPath(); x.arc(ex, ey + 6, 34, 0.15 * Math.PI, 0.85 * Math.PI); x.stroke(); }
    else if (e === 'happy') { x.lineWidth = 16; x.beginPath(); x.arc(ex, ey + 22, 34, 1.15 * Math.PI, 1.85 * Math.PI); x.stroke(); }
    else {
      const ry = e === 'wide' ? 62 : e === 'squint' ? 24 : 54, rx = e === 'wide' ? 40 : 35;
      if (e === 'wide') { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(ex, ey, rx + 14, ry + 12, 0, 0, 7); x.fill(); x.lineWidth = 7; x.stroke(); x.fillStyle = ink;
        x.beginPath(); x.ellipse(ex + lx, ey + ly, 23, 30, 0, 0, 7); x.fill(); }
      else { x.beginPath(); x.ellipse(ex + lx * 0.6, ey + ly * 0.6, rx, ry, 0, 0, 7); x.fill(); }
      x.fillStyle = '#fff'; x.beginPath(); x.ellipse(ex + lx * 0.6 - 10, ey + ly * 0.6 - (e === 'squint' ? 4 : 19), 10, e === 'squint' ? 5 : 14, 0, 0, 7); x.fill();
    }
    // brows
    const b = f.brow || 'flat'; x.lineWidth = 15; x.strokeStyle = ink;
    const by = ey - (e === 'wide' ? 96 : 82), inner = b === 'worry' ? -16 : b === 'angry' ? 16 : b === 'up' ? -10 : 0, outer = b === 'worry' ? 10 : b === 'angry' ? -10 : b === 'up' ? -10 : 0;
    x.beginPath(); x.moveTo(ex - sx * 30, by + inner); x.lineTo(ex + sx * 34, by + outer); x.stroke();
  }
  // tears
  if (f.tear) { x.globalAlpha = f.tear; x.fillStyle = '#7fd3ff'; for (const sx of [-1, 1]) { x.beginPath(); x.ellipse(256 + sx * 100, 300 + 30 * f.tear, 12, 20, 0, 0, 7); x.fill(); } x.globalAlpha = 1; }
  // mouth
  const m = f.mouth || 'smile'; x.strokeStyle = ink; x.fillStyle = ink; x.lineWidth = 17; const my = 372;
  x.beginPath();
  if (m === 'smile') x.arc(256, my - 40, 66, 0.2 * Math.PI, 0.8 * Math.PI);
  else if (m === 'grin') { x.moveTo(190, my - 12); x.quadraticCurveTo(256, my + 52, 322, my - 12); x.closePath(); x.fill(); x.fillStyle = '#fff'; x.fillRect(206, my - 8, 100, 14); }
  else if (m === 'flat') { x.moveTo(214, my); x.lineTo(298, my); }
  else if (m === 'frown') x.arc(256, my + 44, 50, 1.22 * Math.PI, 1.78 * Math.PI);
  else if (m === 'o') { x.ellipse(256, my, 22, 28, 0, 0, 7); x.fill(); }
  else if (m === 'open') { x.ellipse(256, my, 40, 34, 0, 0, 7); x.fill(); x.fillStyle = '#d65a5a'; x.beginPath(); x.ellipse(256, my + 14, 22, 12, 0, 0, 7); x.fill(); }
  else if (m === 'wobble') { x.moveTo(206, my + 6); for (let i = 0; i <= 8; i++) x.lineTo(206 + i * 12.5, my + (i % 2 ? -8 : 8)); }
  else if (m === 'teeth') { x.roundRect(196, my - 26, 120, 52, 18); x.fill(); x.fillStyle = '#fff'; x.fillRect(206, my - 18, 100, 16); x.fillRect(206, my + 4, 100, 12); }
  x.stroke();
  if (f.glasses) { x.lineWidth = 10; x.strokeStyle = '#3a2a20'; for (const sx of [-1, 1]) { x.beginPath(); x.roundRect(256 + sx * 92 - 62, 236 - 50, 124, 100, 24); x.stroke(); } x.beginPath(); x.moveTo(226, 230); x.lineTo(286, 230); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  FACE_CACHE.set(key, t); return t;
}

// ---------- the rig ----------
// spec: { skin, shirt, pants, shoes, hair, hairStyle:'messy'|'short'|'bald'|'bun', hat:'none'|'cap'|'flatcap'|'hood',
//         hatColor, beard/moustache colour, hoodie, coat (longer torso), scale, headScale }
export function makeRig(spec = {}) {
  const S = { skin: '#E3AE84', shirt: '#E8742A', pants: '#2F4A73', shoes: '#F2F2EE', hair: '#5A3A22', hairStyle: 'messy', hat: 'none', hatColor: '#3d4a3a', scale: 1, headScale: 1, ...spec };
  const root = new THREE.Group(); root.scale.setScalar(S.scale); root.rotation.order = 'YXZ';
  const skin = mat(S.skin, { rough: 0.6 }), shirt = mat(S.shirt, { rough: 0.75 }), pants = mat(S.pants, { rough: 0.8 }), shoes = mat(S.shoes, { rough: 0.5 }), hair = mat(S.hair, { rough: 0.7 });
  const hips = pivot(root, 0, 2.0, 0);
  // legs
  const legs = [-1, 1].map(sx => {
    const hip = pivot(hips, sx * 0.5, 0, 0);
    part(rbox(0.94, 1.08, 0.94, 0.14), pants, 0, -0.52, 0, hip);
    const knee = pivot(hip, 0, -1.02, 0);
    part(rbox(0.9, 0.84, 0.9, 0.14), pants, 0, -0.4, 0, knee);
    part(rbox(0.98, 0.3, 1.16, 0.12), shoes, 0, -0.84, 0.09, knee);
    return { hip, knee };
  });
  // torso
  const torso = pivot(hips, 0, 0, 0);
  const tLen = S.coat ? 2.35 : 2.05;
  part(rbox(2.02, tLen, 1.04, 0.18), shirt, 0, 1.0 - (tLen - 2.05) / 2, 0, torso);
  if (S.hoodie) {
    part(rbox(1.3, 0.42, 0.06, 0.05), mat(new THREE.Color(S.shirt).multiplyScalar(0.82)), 0, 0.42, 0.53, torso); // pocket
    for (const sx of [-1, 1]) part(rbox(0.07, 0.55, 0.07, 0.03), mat('#f3efe6'), sx * 0.2, 1.55, 0.55, torso); // strings
    part(rbox(1.6, 0.5, 0.55, 0.2), mat(new THREE.Color(S.shirt).multiplyScalar(0.9)), 0, 2.02, -0.42, torso); // hood roll
  }
  if (S.buttons) for (let i = 0; i < 4; i++) part(new THREE.SphereGeometry(0.07, 12, 8), mat('#d8c7a0', { rough: 0.4 }), 0.16, 1.7 - i * 0.42, 0.53, torso);
  if (S.collar) part(rbox(1.0, 0.18, 0.2, 0.06), mat(S.collar), 0, 1.98, 0.42, torso);
  if (S.apron) part(rbox(1.6, 1.9, 0.06, 0.05), mat(S.apron, { rough: 0.85 }), 0, 0.82, 0.54, torso);
  // arms
  const arms = [-1, 1].map(sx => {
    const sh = pivot(torso, sx * 1.5, 1.82, 0);
    part(rbox(0.92, 1.05, 0.92, 0.15), shirt, 0, -0.42, 0, sh);
    const el = pivot(sh, 0, -0.95, 0);
    part(rbox(0.88, 0.7, 0.88, 0.14), shirt, 0, -0.28, 0, el);
    const hand = part(rbox(0.74, 0.42, 0.74, 0.16), skin, 0, -0.82, 0, el);
    if (S.cuff) part(rbox(0.94, 0.14, 0.94, 0.05), mat(S.cuff), 0, -0.6, 0, el);
    return { sh, el, hand };
  });
  // head
  const neck = pivot(torso, 0, 2.06, 0);
  const head = pivot(neck, 0, 0, 0); head.scale.setScalar(S.headScale);
  const hw = 1.5, hh = 1.42, hd = 1.42;
  part(rbox(hw, hh, hd, 0.32, 4), skin, 0, hh / 2 + 0.02, 0, head);
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTexture({}), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), faceMat); face.position.set(0, hh / 2 + 0.0, hd / 2 + 0.004); head.add(face);
  // hair / hats
  const top = hh + 0.02;
  if (S.hairStyle === 'messy') {
    part(rbox(1.62, 0.42, 1.56, 0.18), hair, 0, top - 0.06, -0.02, head);
    const tufts = [[-0.48, top + 0.12, 0.42, 0.5, 0.3, 0.5, 0.2], [0.12, top + 0.16, 0.5, 0.6, 0.32, 0.52, -0.15], [0.58, top + 0.08, 0.3, 0.46, 0.3, 0.46, 0.25], [-0.1, top + 0.1, -0.35, 0.8, 0.34, 0.7, 0]];
    for (const [x0, y0, z0, w, h, d, r] of tufts) { const m = part(rbox(w, h, d, 0.12), hair, x0, y0, z0, head); m.rotation.z = r; }
    part(rbox(1.6, 0.9, 0.32, 0.14), hair, 0, top - 0.48, -0.66, head);   // back
    for (const sx of [-1, 1]) part(rbox(0.16, 0.58, 1.1, 0.06), hair, sx * 0.79, top - 0.4, -0.14, head); // sides
    part(rbox(1.0, 0.22, 0.3, 0.1), hair, -0.2, top - 0.2, 0.62, head);   // fringe
  } else if (S.hairStyle === 'short') {
    part(rbox(1.6, 0.3, 1.52, 0.14), hair, 0, top - 0.06, -0.02, head);
    part(rbox(1.6, 0.7, 0.26, 0.12), hair, 0, top - 0.4, -0.66, head);
  } else if (S.hairStyle === 'bun') {
    part(rbox(1.6, 0.36, 1.54, 0.16), hair, 0, top - 0.06, -0.02, head);
    part(new THREE.SphereGeometry(0.4, 20, 14), hair, 0, top + 0.2, -0.5, head);
  }
  if (S.hat === 'flatcap') {
    const hm = mat(S.hatColor, { rough: 0.9 });
    part(rbox(1.66, 0.34, 1.6, 0.16), hm, 0, top + 0.06, -0.02, head);
    const brim = part(rbox(1.4, 0.1, 0.62, 0.05), hm, 0, top - 0.04, 0.88, head); brim.rotation.x = 0.12;
  } else if (S.hat === 'cap') {
    const hm = mat(S.hatColor, { rough: 0.7 });
    part(rbox(1.64, 0.46, 1.58, 0.22), hm, 0, top + 0.1, -0.02, head);
    part(rbox(1.2, 0.08, 0.7, 0.04), hm, 0, top - 0.04, 0.98, head);
  } else if (S.hat === 'hood') {
    const hm = mat(S.hatColor, { rough: 0.55 });
    part(rbox(1.86, 1.74, 1.5, 0.42, 4), hm, 0, hh / 2 + 0.12, -0.12, head);   // one hood shell; the face stays in front
    const rim = part(rbox(1.9, 0.26, 0.3, 0.12), hm, 0, hh + 0.02, 0.5, head); rim.rotation.x = -0.2;
  } else if (S.hat === 'baker') {
    const hm = mat('#fbfaf5', { rough: 0.8 });
    part(rbox(1.56, 0.3, 1.5, 0.12), hm, 0, top + 0.05, 0, head);
    part(new THREE.SphereGeometry(0.85, 24, 16), hm, 0, top + 0.62, 0, head).scale.set(1, 0.72, 0.95);
  }
  if (S.moustache) { const mm = mat(S.moustache, { rough: 0.9 }); for (const sx of [-1, 1]) { const m = part(rbox(0.5, 0.2, 0.16, 0.08), mm, sx * 0.24, hh * 0.38, hd / 2 + 0.06, head); m.rotation.z = sx * -0.25; } }
  if (S.ears !== false) for (const sx of [-1, 1]) part(rbox(0.14, 0.34, 0.26, 0.06), skin, sx * 0.79, hh * 0.5, 0, head);

  const rig = { root, hips, torso, neck, head, legs, arms, face: faceMat, spec: S, faceState: {} };
  rig.setFace = f => { const ff = { ...f }; const k = faceKey(ff); if (rig._fk !== k) { rig._fk = k; faceMat.map = faceTexture(ff); faceMat.needsUpdate = true; } };
  // pose fields (radians unless noted): x,y,z,ry (root), bob (hip height offset), lean (torso fwd +), twist, tilt (torso side)
  // hx (head nod, + = look down), hy (head turn), hz (head roll)
  // aLx/aRx (arm swing, - = forward/up), aLz/aRz (arm out to the side, + = out), eL/eR (elbow bend, + = bend)
  // lL/lR (leg swing, - = forward), kL/kR (knee bend, + = bend)
  rig.set = (p = {}) => {
    root.position.set(p.x || 0, p.y || 0, p.z || 0); root.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0);
    hips.position.y = 2.0 + (p.bob || 0);
    torso.rotation.set(p.lean || 0, p.twist || 0, p.tilt || 0);
    neck.rotation.set(p.hx || 0, p.hy || 0, p.hz || 0);
    arms[0].sh.rotation.set(p.aLx || 0, 0, -(p.aLz || 0)); arms[0].el.rotation.set(-(p.eL || 0), 0, 0);
    arms[1].sh.rotation.set(p.aRx || 0, 0, (p.aRz || 0)); arms[1].el.rotation.set(-(p.eR || 0), 0, 0);
    legs[0].hip.rotation.set(p.lL || 0, 0, 0); legs[0].knee.rotation.set(p.kL || 0, 0, 0);
    legs[1].hip.rotation.set(p.lR || 0, 0, 0); legs[1].knee.rotation.set(p.kR || 0, 0, 0);
  };
  rig.set({}); rig.setFace({});
  return rig;
}

// walking / running cycle added onto a base pose. phase in cycles, amt 0..1, run = bigger swing
export function gait(phase, amt = 1, run = false) {
  const s = Math.sin(phase * Math.PI * 2), c = Math.cos(phase * Math.PI * 2), A = run ? 0.95 : 0.5;
  return { lL: -s * A * amt, lR: s * A * amt, kL: Math.max(0, c) * (run ? 1.2 : 0.5) * amt, kR: Math.max(0, -c) * (run ? 1.2 : 0.5) * amt,
    aLx: s * A * 0.9 * amt, aRx: -s * A * 0.9 * amt, eL: (run ? 1.2 : 0.3) * amt, eR: (run ? 1.2 : 0.3) * amt,
    bob: Math.abs(c) * (run ? 0.22 : 0.08) * amt, lean: (run ? 0.22 : 0.03) * amt };
}
