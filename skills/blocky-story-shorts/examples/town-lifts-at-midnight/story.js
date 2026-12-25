// The Town Lifts At Midnight — the full demo story (narration vo/story.*), 9:16, ~95 s.
// Every frame is a pure function of t. Shots are listed in SHOTS; each sets the world state, places the cast and the camera.
import * as THREE from 'three';
import { makeStage, setCam, composite, captionAt, V3, ss, lin, lerp, sine, easeIn, easeOut, clamp, noise1, drift, hash, canvasTex } from '../kit/core.js';
import { makeRig, gait, rbox, mat, part } from '../kit/rig.js';
import { buildTown, R } from '../kit/town.js';
import { buildHome } from '../kit/home.js';
import { makeDog, makeBike, makeFeather, makeMug, makeWindowFrame, makeStreetCrack, makeBlanket, makeLoaves, softSprite } from '../kit/props.js';

const DURATION = 95.5;
const PI = Math.PI;
const st = makeStage({ exposure: 1.12, bloom: [0.55, 0.45, 0.9], fov: 38 });
const { scene, camera } = st;
const town = buildTown(scene);
const HO = new THREE.Vector3(0, -900, 0);
const home = buildHome(scene, HO);
const label = new URLSearchParams(location.search).get('label');

// ---------- cast ----------
const KID = 0.62, PIPS = 0.44, ADULT = 0.7, DOGS = 0.48;
const me = makeRig({ shirt: '#E8742A', hoodie: true, pants: '#2F4A73', hair: '#5A3A22', skin: '#E3AE84', scale: KID });
const pip = makeRig({ shirt: '#F4C430', coat: true, pants: '#3b5b8c', shoes: '#c0392b', hat: 'hood', hatColor: '#F4C430', hairStyle: 'none', skin: '#E3AE84', scale: PIPS, headScale: 1.18 });
const hobb = makeRig({ shirt: '#4E6B47', buttons: true, collar: '#e8e0d0', pants: '#5b5148', shoes: '#3a2a20', hat: 'flatcap', hatColor: '#6b5b4a', hairStyle: 'short', hair: '#e6e2da', moustache: '#f1efe9', skin: '#EFC7A5', cuff: '#4E6B47', scale: ADULT });
const baker = makeRig({ shirt: '#f4f1ea', apron: '#e9e2d0', pants: '#4a4a52', shoes: '#2b2b2b', hat: 'baker', hairStyle: 'short', hair: '#3a2a1e', skin: '#B97A56', moustache: '#2d1f17', scale: ADULT });
const mom = makeRig({ shirt: '#7a4fa0', coat: true, pants: '#3a3550', shoes: '#2b2b2b', hairStyle: 'bun', hair: '#6b3f22', skin: '#E3AE84', scale: ADULT });
const dad = makeRig({ shirt: '#3f6f9a', collar: '#e8e0d0', pants: '#4a4238', shoes: '#2b2b2b', hairStyle: 'short', hair: '#5A3A22', skin: '#E3AE84', scale: 0.72 });
const folkA = makeRig({ shirt: '#2f6f9a', coat: true, pants: '#3a3a44', shoes: '#2b2b2b', hairStyle: 'bun', hair: '#2a1d14', skin: '#8d5a3b', scale: ADULT });
const folkB = makeRig({ shirt: '#6b8e3a', pants: '#4a4238', shoes: '#2b2b2b', hat: 'cap', hatColor: '#8a3a2a', hairStyle: 'short', hair: '#3a2a1e', skin: '#c68a64', scale: ADULT });
const RIGS = [me, pip, hobb, baker, mom, dad, folkA, folkB];
const dog = makeDog({ scale: DOGS });
const bike = makeBike(); const feather = makeFeather(); const mug = makeMug(); const mug2 = makeMug();
const blanket = makeBlanket(3.4, 1.6); const drape = makeBlanket(3.4, 1.1); drape.material = blanket.material;
const loaves = makeLoaves(4, 0.62);
const crack = makeStreetCrack(-17, -52, 5); crack.scale.set(1, 1, 1.7); town.island.add(crack);
const PROPS = [dog.root, bike, feather, mug, mug2, blanket, drape, loaves, crack];

// window seat in the kid's bay (for the face-to-the-glass shot)
part(new THREE.BoxGeometry(5.6, 1.4, 1.6), new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.8 }), 0, 0.7, 2.55, town.bay.group);
part(rbox(5.4, 0.3, 1.5, 0.12), mat('#c0392b', { rough: 0.9 }), 0, 1.5, 2.55, town.bay.group);
// a flower box under the bakery's upper window (it also hides the baker's legs when he leans out)
const BK = town.bakery.userData, UW = BK.upper.win;
{
  const fb = part(rbox(3.1, 1.0, 0.9, 0.08), new THREE.MeshStandardMaterial({ color: '#3f6b5a', roughness: 0.7 }), UW.wx, UW.wy - 2.22, BK.d / 2 + 0.45, town.bakery);
  for (let i = 0; i < 9; i++) part(new THREE.SphereGeometry(0.17, 8, 6), mat(['#d8434e', '#f2c230', '#f4f1ea'][i % 3], { rough: 0.6 }), UW.wx - 1.3 + i * 0.32, UW.wy - 2.0 + (i % 2) * 0.22, BK.d / 2 + 0.93, town.bakery);
}
// steam over the loaves, dust puff for the bike, crumbs off the rim, chips from the crack
const steam = [0, 1, 2].map(i => { const sp = softSprite('steam', '#ffffff', 0.4); town.bakery.add(sp); return sp; });
const puff = Array.from({ length: 9 }, () => { const sp = softSprite('puff', '#a58a66', 0.8); town.island.add(sp); return sp; });
const crumbs = Array.from({ length: 12 }, (_, i) => part(rbox(0.16 + hash(i) * 0.12, 0.14, 0.16, 0.03), mat(i % 2 ? '#5a4632' : '#3f5a2c'), 0, 0, 0, town.island));
const chips = Array.from({ length: 10 }, (_, i) => part(rbox(0.3 + hash(i + 9) * 0.3, 0.16, 0.3, 0.04), mat('#6d655c'), 0, 0, 0, town.island));
const bellLight = new THREE.PointLight('#ffcf8a', 0, 16, 2); bellLight.position.set(0, 38.5, 3.2); town.tower.add(bellLight);
{ const bm = town.tower.userData.bell.material; bm.metalness = 0.45; bm.roughness = 0.4; }
const FX = [...steam, ...puff, ...crumbs, ...chips];

// the wall + window we peek through (shot "Y")
const peek = new THREE.Group(); scene.add(peek);
{
  const sh = new THREE.Shape(); sh.moveTo(-6, -6); sh.lineTo(6, -6); sh.lineTo(6, 6); sh.lineTo(-6, 6); sh.closePath();
  const hole = new THREE.Path(); hole.moveTo(-0.85, -1.15); hole.lineTo(-0.85, 1.15); hole.lineTo(0.85, 1.15); hole.lineTo(0.85, -1.15); hole.closePath(); sh.holes.push(hole);
  const wall = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: '#56708f', roughness: 0.9 })); wall.position.z = -0.12; peek.add(wall);
  const fr = makeWindowFrame({ w: 3.8, h: 5.1, curtain: '#d9a441' }); fr.rotation.y = PI; fr.scale.setScalar(0.45); peek.add(fr); peek.userData.frame = fr;
  fr.children.forEach(m => { if (m.userData.sx) m.position.x = m.userData.sx * 2.05; });
  const glow = new THREE.PointLight('#ffc27a', 3, 6, 2); glow.position.set(0, 0.5, 1.5); peek.add(glow);
}

// ---------- helpers ----------
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
function put(obj, parent) { if (obj.parent !== parent) parent.add(obj); obj.visible = true; return obj; }
function show(rig, parent, pose, face) { put(rig.root, parent); rig.set(pose); if (face) rig.setFace(face); return rig; }
function pinHand(rig, i, target) {   // move the rig so arm i's hand sits on target (world)
  rig.root.updateMatrixWorld(true);
  const h = rig.arms[i].hand.getWorldPosition(_a);
  const r = rig.root.getWorldPosition(_b).add(target).sub(h);
  rig.root.position.copy(rig.root.parent.worldToLocal(r.clone()));
  rig.root.updateMatrixWorld(true);
}
const handW = (rig, i) => { rig.root.updateMatrixWorld(true); return rig.arms[i].hand.getWorldPosition(new THREE.Vector3()); };
const headW = rig => { rig.root.updateMatrixWorld(true); return rig.head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.71 * rig.spec.scale * rig.spec.headScale, 0).applyQuaternion(rig.head.getWorldQuaternion(new THREE.Quaternion()))); };
const faceDirW = rig => new THREE.Vector3(0, 0, 1).applyQuaternion(rig.head.getWorldQuaternion(new THREE.Quaternion()));
const isl = (x, y, z) => town.island.localToWorld(V3(x, y, z));
const heading = (dx, dz) => Math.atan2(dx, dz);
// seated: hips at (x, seatY, z), facing ry
const sitPose = (rig, x, seatY, z, ry, extra = {}) => ({ x, y: seatY - 1.53 * rig.spec.scale, z, ry, lL: -1.5, lR: -1.5, kL: 1.5, kR: 1.5, ...extra });
// walk/run from a to b between t0 and t1 (island-local {x,z}); returns pose
function travel(rig, a, b, t0, t1, t, { run = false, stride = 2.4, ease = false } = {}) {
  const x = ease ? ss(t0, t1, t) : lin(t0, t1, t); const d = Math.hypot(b.x - a.x, b.z - a.z);
  const moving = t > t0 && t < t1 ? 1 : 0;
  const ph = (x * d) / (stride * rig.spec.scale / 0.62);
  return { x: lerp(a.x, b.x, x), z: lerp(a.z, b.z, x), ry: heading(b.x - a.x, b.z - a.z), ...gait(ph, moving, run) };
}
const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = (o[k] || 0) + b[k]; return o; };

// faces
const F = {
  meCalm: { mouth: 'smile', blush: 0.5 }, meWide: { eyes: 'wide', brow: 'up', mouth: 'o', blush: 0.5 }, meRun: { eyes: 'wide', brow: 'worry', mouth: 'open', blush: 0.7 },
  meStrain: { eyes: 'squint', brow: 'worry', mouth: 'teeth', blush: 0.8 }, meTired: { eyes: 'happy', mouth: 'smile', blush: 0.6 },
  pipGrin: { eyes: 'happy', mouth: 'grin', blush: 0.9 }, pipWide: { eyes: 'wide', brow: 'up', mouth: 'o', blush: 0.8 }, pipCry: { eyes: 'closed', brow: 'worry', mouth: 'wobble', tear: true, blush: 1 },
  pipSleep: { eyes: 'closed', mouth: 'smile', blush: 0.8 }, pipPout: { eyes: 'squint', brow: 'angry', mouth: 'frown', blush: 1 },
  hobbSad: { eyes: 'squint', brow: 'worry', mouth: 'flat', glasses: true }, hobbGrit: { eyes: 'squint', brow: 'angry', mouth: 'teeth', glasses: true },
  hobbWarm: { eyes: 'happy', mouth: 'smile', glasses: true }, hobbWow: { eyes: 'wide', brow: 'up', mouth: 'o', glasses: true }, hobbGrin: { eyes: 'happy', brow: 'up', mouth: 'grin', glasses: true },
  happy: { eyes: 'happy', mouth: 'grin', blush: 0.4 }, smile: { mouth: 'smile', blush: 0.3 }, cross: { eyes: 'squint', brow: 'angry', mouth: 'flat', blush: 0.4 },
};

// ---------- timelines ----------
const LIFT0 = 2.3;
const liftB = t => t < LIFT0 ? 0 : 2.5 * (t - LIFT0) + 7 * (t - LIFT0) ** 2;          // the opening lift
const TEAR = 57.75;
const lift2 = t => { const x = lin(TEAR, 64.0, t); return 205 * x * x * (3 - 2 * x) + (t > 64 ? 1.5 * Math.sin((t - 64) * 0.7) : 0); };   // the story night
const STRIKES = [49.15, 49.60, 50.55, 51.5, 52.58, 53.05, 53.9, 54.7, 55.45, 56.15, 56.8, 57.37];
const strikeAge = t => { let a = 99; for (const s of STRIKES) if (t >= s) a = t - s; return a; };
const nightClock = t => t < 47.9 ? lerp(58.0, 59.85, lin(31.45, 47.6, t)) + 0.15 * ss(47.6, 47.9, t) : 60 + 0.25 * Math.exp(-(t - 47.9) * 9) * Math.sin((t - 47.9) * 40);
const RIM = new THREE.Vector3(-53.95, 0.02, 0);   // where my hand holds the island's edge (island-local)

// ---------- shots ----------
const SHOTS = [
  [0.00, 'A clock'], [1.72, 'B lift wide'], [4.12, 'C street'], [6.05, 'D tower'], [7.10, 'E everything'],
  [8.40, 'H one hour'], [9.80, 'I comes down'], [11.85, 'J hurry home'], [13.25, 'K door shuts'], [14.00, 'L twelve'],
  [16.60, 'M hobb porch'], [19.65, 'N bike in sky'], [21.70, 'O baker'], [23.60, 'P bread clouds'], [26.10, 'F kid window'],
  [28.95, 'G ground falls'], [31.45, 'Q wall clock'], [33.95, 'R head count'], [35.20, 'S mom'], [35.72, 'T dad'],
  [36.18, 'U pip door'], [38.15, 'V empty bed'], [39.68, 'X window open'], [41.65, 'Y peek street'], [43.60, 'Z chase'],
  [46.05, 'a i ran'], [46.75, 'b strike'], [48.95, 'c bell'], [49.95, 'd crack'], [52.45, 'e five six'],
  [53.50, 'f grab hand'], [54.80, 'g dog jumps'], [57.25, 'h twelve'], [57.90, 'i tears loose'], [59.85, 'j hanging'],
  [61.60, 'k over clouds'], [63.60, 'l slipping'], [65.25, 'm pip cries'], [67.05, 'n wrist'], [69.30, 'o hold on'],
  [70.80, 'p chain'], [73.70, 'q pull up'], [75.60, 'r porch night'], [78.35, 's one oclock'], [79.30, 't feather'],
  [82.95, 'u grounded'], [84.85, 'v biscuit'], [86.85, 'w morning'], [88.05, 'x hobb yard'], [91.85, 'y bike lands'],
];
const shotAt = t => { let i = 0; while (i + 1 < SHOTS.length && t >= SHOTS[i + 1][0]) i++; return [SHOTS[i][0], i + 1 < SHOTS.length ? SHOTS[i + 1][0] : DURATION, SHOTS[i][1]]; };

let T = 0, S = {};
function sync(cam) {
  setCam(camera, cam.p, cam.l, cam.fov, cam.roll || 0);
  town.update(T, S, camera); home.update(T, S); home.group.visible = !!S.home; peek.visible = !!S.peek;
  scene.updateMatrixWorld();
}
const H = (x, y, z) => V3(x, y + HO.y, z);            // living room
const P = (x, y, z) => V3(x + 40, y + HO.y, z);       // Pip's room
const I = (x, y, z) => V3(x, y + (S.lift || 0), z);   // on the island

// the human chain over the edge: hand = where my left hand holds on (world). Returns nothing; poses me, Pip, Biscuit.
function chain(t, hand, { sway = 0.08, myFace = F.meStrain, pipFace = F.pipWide, pipKick = 1 } = {}) {
  show(me, town.island, { ry: PI / 2, rx: -0.1 + Math.sin(t * 1.7) * sway * 0.5, rz: Math.sin(t * 1.3) * sway, aLx: -2.95, aLz: 0.05, eL: 0.05, aRx: 0.12, aRz: 0.42, eR: 0.15,
    lL: 0.2 + Math.sin(t * 4) * 0.12, kL: 0.35, lR: -0.15 - Math.sin(t * 4) * 0.12, kR: 0.55, hx: -0.3, hy: -0.25 }, myFace);
  pinHand(me, 0, hand);
  show(pip, town.island, { ry: -PI / 2 + 0.25, rx: 0.05, rz: Math.sin(t * 1.5 + 1) * sway, aRx: -3.0, aRz: 0.1, eR: 0.05, aLx: -0.95, aLz: -0.3, eL: 1.35,
    lL: Math.sin(t * 5) * 0.3 * pipKick, kL: 0.4, lR: -Math.sin(t * 5) * 0.3 * pipKick, kR: 0.5, hx: 0.15 }, pipFace);
  pinHand(pip, 1, handW(me, 1));
  dogHeld({ ears: 0.7, tailDown: 0.8, face: { eyes: 'wide', sad: true } });
}
function dogHeld({ ears = 0.3, tailDown = 0.3, tail = 0.3, face = { eyes: 'happy' }, tongue = false } = {}) {
  put(dog.root, pip.torso); dog.root.scale.setScalar(DOGS / PIPS);
  dog.set({ x: 0.05, y: -0.25, z: 1.15, ry: PI / 2, ears, tailDown, tail, t: T, tongue }); dog.setFace(face);
}
function dogFree(parent, p, face = { eyes: 'happy' }) { put(dog.root, parent); dog.root.scale.setScalar(DOGS); dog.set(p); dog.setFace(face); }
const dimLantern = () => { town.lantern.userData.light.intensity = 5; town.lantern.userData.glass.material.emissiveIntensity = 1.4; };
const doorOf = (x, south) => town.houses.find(h => h.position.x === x && (h.position.z > 0) === south).userData.door;
const holdMug = (rig, m) => { put(m, rig.arms[1].hand); m.scale.setScalar(1 / rig.spec.scale); m.position.set(0, -0.2, 0.5); m.rotation.set(0, 0, 0); };

// ---------- one frame ----------
function frame(t) {
  T = t;
  const [t0, t1, name] = shotAt(t); const u = (t - t0) / (t1 - t0), k = sine(u);
  S = { lift: 0, shake: 0, crack: 0, dust: -1, rocks: -1, clockMin: 59.5, clouds: false, outside: true, bell: 0 };
  const s = S;
  for (const r of RIGS) r.root.visible = false;
  for (const p of PROPS) p.visible = false;
  for (const f of FX) f.visible = false;
  for (const h of town.houses) h.userData.door.rotation.y = 0;
  BK.openShutters(0);
  crack.userData.reveal(0); bellLight.intensity = 0;
  let cam;
  const code = name.split(' ')[0];
  switch (code) {
    // ======== the legend ========
    case 'A': {
      const click = 1.25;
      s.clockMin = t < click ? 58.4 + 1.2 * lin(0, click, t) ** 3 : 60 + 0.25 * Math.exp(-(t - click) * 9) * Math.sin((t - click) * 40);
      s.bell = ss(click, click + 0.3, t);
      cam = { p: V3(lerp(38, 35.5, k), lerp(12, 14.5, k), lerp(26, 19, k)), l: V3(31.2, 27.0, -10.4), fov: 30, roll: lerp(0.04, -0.02, k) };
      sync(cam); break;
    }
    case 'B': {
      s.lift = liftB(t); s.shake = ss(1.8, 2.05, t) * (1 - 0.6 * ss(2.6, 3.4, t)); s.crack = ss(1.9, 2.4, t);
      s.dust = t - 1.85; s.rocks = t - 2.5; s.liftAt = liftB; s.clockMin = 60; s.bell = 1; s.hemi = 1.5;
      cam = { p: V3(lerp(118, 122, k), lerp(3.5, 5, k), lerp(84, 80, k)).add(drift(t, 0.5, 2)), l: V3(2, lerp(9, 12, k) + s.lift * 0.75, 0), fov: 44 };
      sync(cam); break;
    }
    case 'C': {
      s.lift = 36 + 8 * u; s.shake = 0.22; s.clockMin = 60.2; s.bell = 1; s.rocks = t - 2.5; s.liftAt = () => s.lift;
      cam = { p: I(lerp(-36, -12, k), 3.4, lerp(-2.5, -3.5, k)).add(drift(t, 0.12, 3)), l: I(lerp(-14, 6, k), lerp(7, 6, k), 12), fov: 44 };
      sync(cam); break;
    }
    case 'D': {
      s.lift = 48 + 4 * u; s.shake = 0.18; s.clockMin = 60.5; s.bell = 1;
      cam = { p: I(22, 2.2, 2.5).add(drift(t, 0.1, 4)), l: I(32, lerp(20, 36, k), -12), fov: 46, roll: 0.03 };
      sync(cam); break;
    }
    case 'E': {
      s.lift = 205; s.clouds = true; s.outside = false; s.clockMin = 62; s.bell = 0.4;
      const a = lerp(0.42, 0.3, k), r = lerp(205, 228, k);
      cam = { p: V3(Math.sin(a) * r, 196 + 6 * k, Math.cos(a) * r), l: V3(-6, 202, -30), fov: 40 };
      sync(cam); break;
    }
    case 'H': {   // one hour in the sky: the hands race round, clouds stream past
      s.lift = 205; s.clouds = true; s.outside = false; s.cloudX = -(t - t0) * 90; s.bell = 0.15;
      s.clockMin = 63 + 57 * ss(t0 + 0.15, t1 - 0.2, t);
      cam = { p: I(lerp(47, 45, k), lerp(24, 25.5, k), lerp(15, 12, k)), l: I(32, 29.4, -10.4), fov: 32 };
      sync(cam); break;
    }
    case 'I': {   // ...and then it comes back down
      const land = 11.05; s.lift = 62 * (1 - lin(t0 - 0.2, land, t)) ** 2.2; s.clockMin = 120;
      s.dust = t - (land - 0.15); s.shake = 0.35 * ss(land - 0.05, land + 0.05, t) * (1 - ss(land + 0.1, land + 0.8, t)); s.crack = 1 - ss(land, land + 0.7, t);
      cam = { p: V3(lerp(126, 121, k), lerp(5, 4, k), lerp(78, 83, k)), l: V3(2, 10 + s.lift * 0.6, 0), fov: 44 };
      sync(cam); break;
    }
    case 'J': {   // the one rule: everyone hurries home before twelve
      s.clockMin = 57.5;
      cam = { p: I(lerp(-13.4, -13.0, k), lerp(3.7, 3.3, k), lerp(-6.2, -4.4, k)), l: I(-11.9, 2.5, 9.0), fov: 42 };
      sync(cam);
      doorOf(-9, true).rotation.y = 1.3;
      show(folkA, town.island, travel(folkA, { x: -12.9, z: 0.0 }, { x: -11.6, z: 8.4 }, t0 - 0.1, t1 + 0.1, t, { run: true, stride: 2.8 }), { eyes: 'wide', brow: 'worry', mouth: 'o' });
      break;
    }
    case 'K': {   // be inside...
      s.clockMin = 57.7;
      cam = { p: I(lerp(-16.2, -15.7, k), 2.5, lerp(4.2, 4.8, k)), l: I(-11.6, 2.4, 9.1), fov: 40 };
      sync(cam);
      doorOf(-9, true).rotation.y = 1.3 * (1 - easeIn(lin(13.42, 13.66, t))) + 0.04 * Math.exp(-(t - 13.66) * 12) * Math.sin((t - 13.66) * 60) * (t > 13.66 ? 1 : 0);
      if (t < 13.5) show(folkA, town.island, travel(folkA, { x: -11.6, z: 8.4 }, { x: -11.6, z: 10.6 }, t0, 13.45, t, { run: true, stride: 2.8 }), { eyes: 'wide', brow: 'worry', mouth: 'o' });
      break;
    }
    case 'L': {   // ...before the clock strikes twelve
      const click = 15.33;
      s.clockMin = t < click ? 59 + 0.85 * lin(t0, click, t) ** 3 : 60 + 0.25 * Math.exp(-(t - click) * 9) * Math.sin((t - click) * 40);
      s.bell = ss(click, click + 0.3, t);
      cam = { p: I(lerp(27, 28.5, k), lerp(16, 17.5, k), lerp(19, 14, k)), l: I(31.6, 28.6, -10.4), fov: 27, roll: lerp(-0.03, 0.01, k) };
      sync(cam); break;
    }
    case 'M': {   // Mr. Hobb, on his porch, looking up
      s.lift = 205; s.outside = false; s.clouds = true; s.clockMin = 70; s.wisps = 0.14; s.wispY = 3.6; s.wispSpeed = 3;
      cam = { p: I(lerp(-27.4, -27.9, k), 3.0, lerp(5.4, 7.0, k)), l: I(-29.4, 2.4, 16.6), fov: 36 };
      sync(cam); dimLantern();
      const look = ss(17.6, 18.5, t);
      show(hobb, town.island, sitPose(hobb, -29.8, 1.22, 16.95, PI, { lean: 0.15, aLx: -0.75, eL: 0.6, aRx: -0.75, eR: 0.6, aLz: 0.08, aRz: 0.08, hx: lerp(0.25, -0.5, look), hy: 0.1 * look }), look > 0.5 ? F.hobbSad : { eyes: 'squint', mouth: 'flat', glasses: true });
      break;
    }
    case 'N': {   // his bike, still up there somewhere
      s.lift = 380; s.hideIsland = true; s.outside = false; s.clouds = true; s.cloudY = 372; s.cloudX = -(t - t0) * 5; s.hemi = 1.4;
      const B = V3(0, 386, 0);
      cam = { p: V3(lerp(7, 5.5, k), 384.5, lerp(15, 12.5, k)), l: B.clone().add(V3(0, 0.6, 0)), fov: 30 };
      sync(cam);
      put(bike, scene); bike.position.copy(B); bike.rotation.set(0.4 + t * 0.35, 0.8 + t * 0.22, 0.3 + t * 0.15);
      bike.userData.wheels.forEach((w, i) => { w.rotation.x = t * (1.5 + i); });
      break;
    }
    case 'O': {   // the baker opens his windows
      s.lift = 205; s.outside = false; s.clouds = true; s.clockMin = 75; s.wisps = 0.28; s.wispY = 10.5; s.wispSpeed = 3;
      cam = { p: I(lerp(2.6, 3.0, k), lerp(6.0, 6.4, k), lerp(0.6, 1.6, k)), l: I(-0.6, 9.5, 9.0), fov: 34 };
      sync(cam);
      const open = ss(22.3, 22.95, t), lean = ss(22.7, 23.35, t);
      BK.openShutters(open);
      if (open > 0.3) show(baker, town.bakery, { x: UW.wx, y: 6.8, z: BK.d / 2 - 0.6, lean: lerp(0.25, 0.8, lean), hx: lerp(-0.2, -0.65, lean),
        aLx: lerp(-1.6, -1.25, lean), aLz: lerp(0.9, 0.45, lean), eL: 0.4, aRx: lerp(-1.6, -1.25, lean), aRz: lerp(0.9, 0.45, lean), eR: 0.4 }, lean > 0.4 ? F.happy : F.smile);
      if (lean > 0.5) { put(loaves, town.bakery); loaves.position.set(UW.wx, BK.upper.sillY, BK.upper.sillZ - 0.2); }
      break;
    }
    case 'P': {   // so the bread cools in the clouds
      s.lift = 205; s.outside = false; s.clouds = true; s.clockMin = 76; s.wisps = 0.55; s.wispY = 9.4; s.wispSpeed = 4;
      cam = { p: I(lerp(1.0, 1.6, k), 11.9, lerp(-0.4, 0.6, k)), l: I(-0.6, 9.3, 8.8), fov: 38 };
      sync(cam);
      BK.openShutters(1);
      show(baker, town.bakery, { x: UW.wx, y: 6.8, z: BK.d / 2 - 0.6, lean: 0.7, hx: -0.5 + Math.sin(t * 1.3) * 0.05, aLx: -0.95, aLz: 0.62, eL: 0.6, aRx: -0.95, aRz: 0.62, eR: 0.6 }, { eyes: 'closed', mouth: 'smile', blush: 0.5 });
      put(loaves, town.bakery); loaves.position.set(UW.wx, BK.upper.sillY, BK.upper.sillZ - 0.2);
      steam.forEach((sp, i) => { const a = ((t * 0.45 + i / 3) % 1); sp.visible = true; sp.position.set(UW.wx - 0.9 + i * 0.9 + Math.sin(t * 2 + i) * 0.15, BK.upper.sillY + 0.5 + a * 2.2, BK.upper.sillZ - 0.2); sp.scale.setScalar(0.5 + a * 1.2); sp.material.opacity = 0.35 * Math.sin(PI * a); });
      break;
    }
    case 'F': {   // every kid presses their face to the glass
      s.lift = 70 + 6 * u; s.clockMin = 61; s.bell = 0.3; s.shake = 0.05; s.hemi = 1.2;
      const bx = -18.25, bz = 5.6, eye = s.lift + 6.6 + 1.4 + 2.95;
      cam = { p: V3(lerp(bx + 1.2, bx + 0.8, k), lerp(eye - 1.5, eye - 1.1, k), lerp(bz - 10.5, bz - 8.6, k)).add(drift(t, 0.04, 5)), l: V3(bx + 0.3, eye - 0.75, bz + 0.6), fov: 30 };
      sync(cam);
      const press = ss(26.9, 28.2, t), breathe = Math.sin(t * 2.4) * 0.02;
      show(me, town.bay.group, { x: 0.7, y: 1.65, z: lerp(2.35, 2.75, press), lean: 0.1 + 0.12 * press + breathe, hx: lerp(0.05, 0.3, press), hy: 0.05 * Math.sin(t * 0.9),
        aLx: lerp(-0.4, -2.3, ss(27.0, 27.9, t)), aLz: lerp(0.1, 0.38, press), eL: lerp(0.3, 0.55, press), aRx: lerp(-0.4, -2.3, ss(27.15, 28.05, t)), aRz: lerp(0.1, 0.38, press), eR: lerp(0.3, 0.55, press) },
        { eyes: Math.abs(t - 27.6) < 0.07 ? 'closed' : 'wide', lx: 0.1, ly: lerp(0.2, 1, press), brow: 'up', mouth: press > 0.6 ? 'o' : 'smile', blush: 0.6 });
      const pp = ss(27.3, 28.5, t);
      show(pip, town.bay.group, { x: -1.35, y: 1.65, z: lerp(2.5, 2.95, pp), lean: 0.12 * pp, hx: lerp(0, 0.25, pp), aLx: lerp(-0.3, -2.5, pp), aLz: 0.3, eL: 0.4, aRx: lerp(-0.3, -2.5, pp), aRz: 0.3, eR: 0.4 },
        { eyes: 'wide', ly: lerp(0, 1, pp), brow: 'up', mouth: pp > 0.5 ? 'grin' : 'o', blush: 0.9 });
      break;
    }
    case 'G': {
      const liftG = x => 80 + 30 * (x - t0) + 8 * (x - t0) ** 2;
      s.lift = liftG(t); s.clockMin = 61; s.shake = 0.06; s.rocks = t - t0 + 0.4; s.liftAt = liftG; s.hemi = 2.6; s.moon = 3.2;
      cam = { p: V3(lerp(R - 4.5, R - 2, k), s.lift + 9, -10.5), l: V3(R + 36, s.lift + 9 - 62, -15), fov: 56, roll: lerp(0.05, -0.02, k) };
      sync(cam); break;
    }
    // ======== last Tuesday: at home ========
    case 'Q': case 'R': case 'S': case 'T': case 'U': case 'V': case 'X': {
      s.hideTown = true; s.home = true; s.moon = 0; s.hemi = 0.3; s.fill = 0; s.wallMin = 58; s.wallSec = 14 + Math.floor(t - 31.45) + easeOut(lin(0, 0.12, (t - 31.45) % 1));
      // the family, in the living room (only some shots see them)
      const momSit = sitPose(mom, -5.3, 1.23, -4.65, 0, { lean: 0.12, aLx: -0.85, eL: 1.05, aRx: -0.85, eR: 1.05, aLz: -0.1, aRz: -0.1, hx: 0.3 });
      const knit = Math.sin(t * 9) * 0.05;
      if (code === 'Q') {
        cam = { p: H(lerp(3.5, 3.3, k), lerp(4.1, 4.45, k), lerp(-2.0, -3.6, k)), l: H(3.2, 4.6, -6.4), fov: 30 }; sync(cam);
      } else if (code === 'R') {
        cam = { p: H(lerp(5.5, 5.0, k), 4.1, lerp(5.7, 5.2, k)), l: H(-2.0, 2.2, -3.0), fov: 46 }; sync(cam);
        show(mom, home.living, merge(momSit, { aLx: knit, aRx: -knit }), { eyes: 'closed', mouth: 'smile', blush: 0.3 });
        show(dad, home.living, { x: -1.4, z: -5.0, ry: 0.35, aRx: -1.0, eR: 1.5, aRz: 0.1, aLz: 0.08, hx: 0.1 }, { mouth: 'smile', glasses: true });
        const point = ss(34.0, 34.4, t);
        show(me, home.living, { x: 0.9, z: -0.2, ry: lerp(-2.3, -2.1, k), aRx: lerp(0, -1.5, point), aRz: 0.15, eR: 0.2, hx: -0.05, hy: lerp(0.4, -0.2, ss(34.3, 35.1, t)) }, { eyes: 'squint', mouth: 'flat', lx: -0.4, blush: 0.4 });
        holdMug(dad, mug2);
      } else if (code === 'S') {
        cam = { p: H(lerp(-2.6, -2.9, k), 3.4, lerp(-0.4, -0.9, k)), l: H(-5.3, 3.2, -4.4), fov: 34 }; sync(cam);
        const up = ss(35.2, 35.4, t);
        show(mom, home.living, merge(momSit, { aLx: knit, aRx: -knit, hx: -0.3 * up }), up > 0.5 ? { eyes: 'happy', mouth: 'grin', blush: 0.5 } : { eyes: 'closed', mouth: 'smile', blush: 0.3 });
      } else if (code === 'T') {
        cam = { p: H(lerp(0.6, 0.4, k), 3.35, lerp(-1.0, -1.5, k)), l: H(-1.4, 3.2, -5.0), fov: 34 }; sync(cam);
        show(dad, home.living, { x: -1.4, z: -5.0, ry: 0.35, aRx: -1.0, eR: 1.5, aRz: 0.1, aLx: -0.2 - 0.5 * ss(35.75, 35.95, t), aLz: 0.08, hx: 0.12 * Math.sin((t - 35.72) * 14) * (1 - lin(35.9, 36.18, t)) }, { eyes: 'happy', mouth: 'smile', glasses: true });
        holdMug(dad, mug2);
      } else if (code === 'U') {
        cam = { p: H(lerp(4.3, 5.3, k), 3.3, lerp(-6.0, -5.5, k)), l: H(8.9, 2.7, -2.2), fov: 40 }; sync(cam);
        s.pipDoorOpen = 0.35 * ss(37.6, 38.1, t);
        show(me, home.living, merge(travel(me, { x: 6.0, z: 2.6 }, { x: 7.7, z: -1.6 }, 36.4, 37.6, t, { stride: 2.0 }), { aRx: -1.1 * ss(37.45, 37.7, t), eR: 0.3 }), F.meCalm);
      } else if (code === 'V') {
        s.pipInDoorOpen = ss(t0 - 0.2, t0 + 0.45, t); s.pipFill = 3;
        cam = { p: P(lerp(0.2, 0.5, k), 3.9, lerp(4.6, 4.2, k)), l: P(3.0, 1.1, -3.4), fov: 46 }; sync(cam);
        show(me, home.pip, { x: 3.2, z: -0.6, ry: PI, hx: 0.1, hy: -0.1, aLx: -0.3, aRx: -0.2 }, F.meWide);
      } else {   // X: his window was open
        s.pipWindowOpen = 1; s.curtainWave = 1; s.pipInDoorOpen = 1; s.pipFill = 3; s.moonSpot = 1.3;
        cam = { p: P(lerp(-0.4, -2.2, k), lerp(3.0, 3.25, k), lerp(2.9, 1.6, k)), l: P(-6.5, 3.4, -0.5), fov: 40 }; sync(cam);
      }
      break;
    }
    // ======== out in the street ========
    case 'Y': {   // from Pip's window: he is down in the street
      s.clockMin = nightClock(t); s.peek = true;
      const C = I(-22.4, 10.4, 8.2), L = I(-32, 0.4, 1.0);
      cam = { p: C.clone().add(drift(t, 0.04, 8)), l: L, fov: 54 };
      peek.position.copy(C).add(L.clone().sub(C).normalize().multiplyScalar(2.6)); peek.lookAt(C);
      sync(cam);
      peek.userData.frame.userData.wave(t, 0.6);
      const dx = lerp(-28.5, -34.5, u);
      dogFree(town.island, { x: dx, z: 1.2 + Math.sin(t * 3) * 0.3, ry: -PI / 2, run: t * 2.8, amt: 1, tail: 1, t, ears: 0.5, tongue: true });
      show(pip, town.island, merge(travel(pip, { x: -25.5, z: 1.6 }, { x: -31.5, z: 0.9 }, t0, t1, t, { run: true, stride: 2.3 }), { aLx: -1.3, aRx: -1.3 }), F.pipGrin);
      break;
    }
    case 'Z': {   // chasing our dog, Biscuit
      s.clockMin = nightClock(t);
      cam = { p: I(lerp(-45.5, -46.8, k), lerp(1.15, 1.3, k), lerp(2.5, 2.0, k)), l: I(-38.5, 1.0, 0.3), fov: 38 };
      sync(cam);
      const dx = lerp(-35.0, -41.2, u);
      dogFree(town.island, { x: dx, z: 0.4 + Math.sin(t * 2.6) * 0.25, ry: -PI / 2 + Math.sin(t * 2.6) * 0.2, run: t * 2.9, amt: 1, tail: 1, t, ears: 0.6, tongue: true, hy: Math.sin(t * 1.4) * 0.5 });
      show(pip, town.island, merge(travel(pip, { x: -31.6, z: 0.8 }, { x: -38.0, z: 0.5 }, t0, t1, t, { run: true, stride: 2.3 }), { aLx: -1.4, aRx: -1.4, aLz: 0.2, aRz: 0.2 }), F.pipGrin);
      break;
    }
    case 'a': {   // I ran
      s.clockMin = nightClock(t);
      cam = { p: I(lerp(-25.6, -25.3, k), 2.0, lerp(2.4, 2.8, k)), l: I(-22.6, 2.2, 8.6), fov: 42 };
      sync(cam);
      town.kidHouse.userData.door.rotation.y = 1.45 * easeOut(lin(46.06, 46.2, t)) - 0.06 * Math.sin(lin(46.2, 46.6, t) * PI);
      show(me, town.island, travel(me, { x: -22.6, z: 10.4 }, { x: -22.9, z: 5.2 }, 46.1, 46.75, t, { run: true, stride: 2.4 }), F.meRun);
      break;
    }
    case 'b': {   // and the clock started to strike
      s.clockMin = nightClock(t); s.bell = ss(47.95, 48.4, t);
      cam = { p: I(lerp(41.5, 40, k), lerp(18, 20, k), lerp(9, 6.5, k)), l: I(32, 32.2, -11), fov: 40 };
      sync(cam); break;
    }
    case 'c': {   // ONE. TWO.
      s.clockMin = 60; s.bell = 1.5; const a = strikeAge(t), hit = a < 0.3 ? Math.exp(-a * 14) : 0;
      bellLight.intensity = 60;
      cam = { p: I(lerp(32.4, 31.8, k), lerp(37.0, 37.5, k), lerp(-3.4, -4.6, k)).add(V3(noise1(t * 40, 1), noise1(t * 40, 2), 0).multiplyScalar(0.25 * hit)), l: I(32, 37.9, -15.5), fov: lerp(40, 37, k) };
      sync(cam); break;
    }
    case 'd': {   // the street cracked open behind me
      s.clockMin = 60; s.bell = 1; s.shake = 0.28;
      const kx = lerp(-25.5, -40.5, u);
      cam = { p: I(kx + 0.2, 9.6, -7.4), l: I(kx + 0.5, 0.6, 0.8), fov: 44 };
      sync(cam);
      show(me, town.island, merge({ x: kx, z: 0.6 + Math.sin(t * 2) * 0.2, ry: -PI / 2, ...gait(t * 2.4, 1, true) }, { hy: 0.35 * Math.sin(lin(50.6, 51.6, t) * PI) }), F.meRun);
      const tip = kx + 1.8; crack.visible = true; crack.userData.reveal((-17 - tip) / 35);
      puff.forEach((p, i) => { const a = ((t * 1.3 + i / puff.length) % 1); p.visible = true; p.position.set(tip + 0.5 + a * 3.5, 0.3 + a * 1.4, (hash(i) - 0.5) * 2.4); p.scale.setScalar(0.8 + a * 2.2); p.material.opacity = 0.55 * Math.sin(PI * a); });
      chips.forEach((c, i) => { const ph = ((t * 1.6 + hash(i)) % 1); c.visible = true; c.position.set(tip + 0.6 + ph * 2.2 * (hash(i + 3) - 0.2), 0.1 + 2.4 * ph * (1 - ph) * (1 + hash(i + 5)), (hash(i + 7) - 0.5) * 2.2); c.rotation.set(t * 6 + i, t * 4, 0); });
      break;
    }
    case 'e': {   // FIVE. SIX. — the west end: Pip and Biscuit out past the edge
      s.clockMin = 60; s.bell = 1; s.shake = 0.3; s.crack = 0.35 + 0.6 * ss(52.5, 53.4, t); s.dust = t - 52.6;
      cam = { p: I(lerp(-37.5, -38.5, k), 6.5, -5.0), l: I(-52, 0.8, 0.6), fov: 40 };
      sync(cam);
      crack.visible = true; crack.userData.reveal(1);
      show(me, town.island, merge({ x: lerp(-45.5, -52.5, u), z: 0.6, ry: -PI / 2, ...gait(t * 2.4, 1, true) }, {}), F.meRun);
      show(pip, scene, { x: -56.4, z: 0.3, ry: -PI / 2 + 0.3, aLx: -1.2, aRx: -1.2, aLz: 0.3, aRz: 0.3, hx: 0.25 }, F.pipGrin);
      dogFree(scene, { x: -58.8, z: 0.1, ry: PI / 2 - 0.3, sit: 0, run: t * 2, amt: 0.25, tail: 1, t, ears: 0.4, tongue: true });
      break;
    }
    case 'f': {   // I grabbed Pip's hand
      s.clockMin = 60; s.bell = 1; s.shake = 0.32; s.crack = 1; s.dust = t - 52.6;
      cam = { p: I(-55.3, 2.4, lerp(9.2, 8.5, k)), l: I(-55.4, 1.5, 0.4), fov: 42 };
      sync(cam);
      const reach = ss(53.75, 54.25, t);
      show(me, town.island, { x: lerp(-53.6, -54.3, reach), z: 0.75, ry: -PI / 2, lean: 0.2 * reach, aRx: lerp(-0.3, -1.35, reach), aRz: 0.1, eR: 0.1, aLx: 0.3, lL: -0.3 * reach, kR: 0.3 * reach }, F.meRun);
      show(pip, scene, { x: -56.6, z: 0.25, ry: lerp(-PI / 2, PI / 2 - 0.4, ss(53.5, 54.0, t)), aLx: lerp(-1.0, -1.3, reach), aLz: 0.1, aRx: -0.6, hx: 0.1 }, F.pipWide);
      if (reach > 0.85) pinHand(pip, 0, handW(me, 1));
      dogFree(scene, { x: -59.0, z: 0.0, ry: PI / 2, sit: 1, tail: 1, t, ears: 0.6, tongue: false }, { eyes: 'wide' });
      break;
    }
    case 'g': {   // Biscuit jumped into his arms
      s.clockMin = 60; s.bell = 1; s.shake = 0.35; s.crack = 1; s.dust = t - 56.3;
      cam = { p: I(lerp(-56.9, -56.5, k), 2.7, lerp(9.8, 9.2, k)), l: I(-56.5, 1.3, 0.8), fov: 50 };
      sync(cam);
      show(me, town.island, { x: -54.3, z: 0.75, ry: -PI / 2, lean: 0.15, aRx: -0.6, aRz: 0.1, eR: 0.1, aLx: 0.3, lL: -0.3, kR: 0.3, hy: 0.1 }, F.meRun);
      const turn = ss(54.8, 55.2, t);
      show(pip, town.island, { x: -55.75, z: 1.15, ry: lerp(-PI / 2 - 0.2, -PI / 2 + 0.3, turn), aRx: 0.75, aRz: 0.15, eR: 0.1, aLx: lerp(-0.6, -1.3, ss(55.2, 55.6, t)), eL: lerp(0.2, 1.3, ss(55.85, 56.1, t)), aLz: -0.2, hx: 0.1 }, t > 55.9 ? F.pipGrin : F.pipWide);
      const j0 = 55.3, j1 = 55.9;
      if (t < j1) {
        const x = lin(j0, j1, t), a = V3(-59.0, 0, 0.0); pip.root.updateMatrixWorld(true);
        const b = pip.torso.localToWorld(V3(0.05, -0.25, 1.15));
        const p = a.clone().lerp(b, x); p.y += 1.9 * 4 * x * (1 - x) * (x > 0 ? 1 : 0);
        dogFree(scene, { x: p.x, y: p.y, z: p.z, ry: PI / 2, rx: lerp(-0.5, 0.35, x), tuck: x > 0 && x < 1 ? 1 : 0, sit: t < j0 ? 1 - ss(j0 - 0.25, j0, t) : 0, tail: 1, t, ears: 0.8 * (x > 0 ? 1 : 0) }, { eyes: 'wide' });
      } else dogHeld({ tail: 1, ears: 0.2, tongue: true });
      break;
    }
    case 'h': {   // TWELVE
      s.clockMin = 60; s.bell = 1.8; s.shake = 0.6;
      const a = strikeAge(t), hit = a < 0.4 ? Math.exp(-a * 10) : 0;
      cam = { p: I(37, 26, 1).add(V3(noise1(t * 40, 4), noise1(t * 40, 5), 0).multiplyScalar(0.5 * hit)), l: I(32, 32.5, -11), fov: lerp(40, 37, k) };
      sync(cam); break;
    }
    case 'i': {   // the town tore loose from the ground
      s.lift = lift2(t); s.liftAt = lift2; s.shake = 0.6 * (1 - 0.5 * ss(58.6, 59.8, t)); s.crack = 1; s.dust = t - (TEAR - 0.2); s.rocks = t - TEAR; s.clockMin = 60.3; s.bell = 1;
      cam = { p: V3(lerp(-148, -142, k), 5, lerp(72, 68, k)).add(drift(t, 0.4, 9)), l: V3(-48, 5 + s.lift * 0.7, 2), fov: 34 };
      sync(cam);
      chain(t, isl(RIM.x, RIM.y, RIM.z), { sway: 0.15 });
      break;
    }
    case 'j': {   // hanging off the edge, over the clouds
      s.lift = lift2(t); s.liftAt = lift2; s.shake = 0.15; s.outside = false; s.clouds = true; s.cloudY = s.lift - 75; s.cloudX = (t - t0) * 6; s.hemi = 1.6; s.rocks = t - TEAR;
      cam = { p: I(lerp(-60.6, -60.0, k), 2.9, lerp(4.4, 3.8, k)), l: I(-54.6, -3.7, -1.2), fov: 44 };
      sync(cam);
      chain(t, isl(RIM.x, RIM.y, RIM.z), { sway: 0.1 });
      break;
    }
    case 'k': {   // wide: three small figures under the rim, above the clouds
      s.lift = lift2(t); s.liftAt = lift2; s.outside = false; s.clouds = true; s.hemi = 1.5; s.rocks = t - TEAR;
      cam = { p: V3(lerp(-292, -284, k), s.lift + lerp(16, 12, k), lerp(150, 146, k)), l: V3(-38, s.lift - 7, 2), fov: 26 };
      sync(cam);
      chain(t, isl(RIM.x, RIM.y, RIM.z), { sway: 0.1 });
      break;
    }
    case 'l': {   // my fingers were slipping
      s.lift = lift2(t); s.outside = false; s.clouds = true; s.cloudY = s.lift - 80; s.hemi = 1.6;
      const J = [64.1, 64.6, 65.0]; let slip = 0; J.forEach(j => { slip += 0.1 * ss(j, j + 0.08, t); });
      const hand = isl(RIM.x - slip, RIM.y - slip * 0.4, RIM.z);
      cam = { p: I(lerp(-56.7, -56.5, k), 1.0, lerp(2.0, 1.7, k)).add(V3(0, 0, 0)), l: I(-54.25, -0.35, 0.05), fov: 30 };
      sync(cam);
      chain(t, hand, { sway: 0.05 });
      crumbs.forEach((c, i) => { const j = J[i % 3] + hash(i) * 0.1, a = t - j; c.visible = a > 0 && a < 1.2; if (!c.visible) return;
        c.position.set(RIM.x - 0.15 - hash(i + 1) * 0.3 - a * 0.4, RIM.y - 4.9 * a * a, RIM.z + (hash(i + 2) - 0.5) * 0.8); c.rotation.set(a * 8, a * 5, 0); });
      break;
    }
    case 'm': {   // Pip was crying
      s.lift = lift2(t); s.outside = false; s.clouds = true; s.cloudY = s.lift - 80; s.hemi = 1.5;
      const hand = isl(RIM.x - 0.3, RIM.y - 0.12, RIM.z);
      sync({ p: I(-58, -3, -2), l: I(-54, -3, -2), fov: 34 });
      chain(t, hand, { sway: 0.05, pipFace: F.pipCry, pipKick: 0.4 });
      const hd = headW(pip), fd = faceDirW(pip);
      cam = { p: hd.clone().addScaledVector(fd, lerp(3.4, 2.9, k)).add(V3(0, 0.35, 0.5)), l: hd.clone().add(V3(0, -0.35, 0)), fov: 34 };
      sync(cam); chain(t, hand, { sway: 0.05, pipFace: F.pipCry, pipKick: 0.4 });
      break;
    }
    case 'n': case 'o': case 'p': {   // a hand grabbed my wrist / Hold on, kid / the chain
      s.lift = lift2(t); s.outside = false; s.clouds = true; s.cloudY = s.lift - 80; s.hemi = 1.5;
      const grab = code === 'n' ? ss(67.55, 67.8, t) : 1;
      const hob = { x: -50.9, y: 0.36, z: -1.05, ry: -PI / 2, rx: PI / 2, hx: code === 'n' ? -0.6 : -0.95, aRx: lerp(-1.1, -2.32, grab), eR: 0.1, aRz: 0.05, aLx: -1.45, aLz: 0.55, eL: 0.7, lL: 0.05, lR: -0.05 };
      const camN = { p: I(lerp(-58.0, -57.6, k), lerp(-1.4, -1.1, k), lerp(2.4, 2.0, k)), l: I(-54.1, 0.0, -0.5), fov: 40 };
      const camP = { p: I(lerp(-63.8, -63.0, k), lerp(2.6, 2.0, k), lerp(8.8, 8.0, k)), l: I(-54.0, -2.1, -0.9), fov: 40 };
      sync(code === 'n' ? camN : camP);
      show(hobb, town.island, hob, code === 'n' ? F.hobbGrit : F.hobbGrit);
      const drop = code === 'n' ? ss(67.5, 67.8, t) : 1;
      const lip = isl(RIM.x - 0.3, RIM.y - 0.12, RIM.z);
      const hh = handW(hobb, 1);
      const hand = grab > 0.98 ? hh : lip.clone().add(V3(-0.1, -0.35 * drop, 0));
      chain(t, hand, { sway: code === 'p' ? 0.09 : 0.04, myFace: F.meStrain, pipFace: code === 'p' ? F.pipWide : F.pipCry });
      if (code === 'o') {
        const hd = headW(hobb), fd = faceDirW(hobb);
        cam = { p: hd.clone().addScaledVector(fd, lerp(3.0, 2.6, k)).add(V3(0, -0.2, 0.6)), l: hd.clone().add(V3(0, -0.15, 0)), fov: 36 };
        sync(cam);
        show(hobb, town.island, hob, F.hobbGrit); chain(t, handW(hobb, 1), { sway: 0.04 });
      }
      break;
    }
    case 'q': {   // he pulled us up, all three of us
      s.lift = lift2(t); s.outside = false; s.clouds = true; s.cloudY = s.lift - 80; s.hemi = 1.5; s.shake = 0.05;
      cam = { p: I(lerp(-46.6, -47.4, k), lerp(4.6, 4.0, k), lerp(9.4, 8.6, k)), l: I(-53.2, 0.4, -0.9), fov: 44 };
      sync(cam);
      const up = ss(74.2, 75.0, t);
      const hob = { x: lerp(-50.9, -51.6, up), y: lerp(0.36, -0.37, up), z: -1.05, ry: -PI / 2, rx: lerp(PI / 2, 0.15, up), hx: lerp(-0.95, 0.1, up),
        aRx: lerp(-2.32, -1.15, up) + 0.12 * Math.sin(t * 20) * (1 - up) * ss(73.8, 74.1, t), eR: 0.1, aLx: lerp(-1.45, -0.9, up), aLz: 0.55, eL: lerp(0.7, 0.2, up), kL: lerp(0, 1.5, up), kR: lerp(0, 1.5, up), lean: 0.1 * up };
      show(hobb, town.island, hob, up > 0.85 ? F.hobbWarm : F.hobbGrit);
      const hold = handW(hobb, 1);
      chain(t, hold, { sway: 0.05 * (1 - up) });
      // once over the top, everybody's feet go on the grass
      const land = ss(74.85, 75.35, t);
      if (land > 0) {
        const mp = me.root.position.clone(); me.set({ x: lerp(mp.x, -52.2, land), y: lerp(mp.y, 0, land), z: lerp(mp.z, 0.4, land), ry: PI / 2 + land * 0.6, aRx: -0.3, aRz: 0.3, aLx: lerp(-2.95, -0.4, land) }); me.setFace(land > 0.7 ? F.meTired : F.meStrain);
        const pp = pip.root.position.clone(); pip.set({ x: lerp(pp.x, -52.6, land), y: lerp(pp.y, 0, land), z: lerp(pp.z, -1.4, land), ry: lerp(-PI / 2 + 0.25, PI / 2 - 0.3, land), aLx: -0.95, aLz: -0.3, eL: 1.35, aRx: lerp(-3.0, -0.3, land) }); pip.setFace(land > 0.7 ? F.pipWide : F.pipCry);
      }
      break;
    }
    case 'r': {   // we rode out the night on his porch
      s.lift = 205; s.outside = false; s.clouds = true; s.clockMin = 95; s.wisps = 0.35; s.wispY = 3.3; s.wispSpeed = 2.5;
      cam = { p: I(lerp(-27.5, -28.1, k), lerp(2.9, 2.7, k), lerp(7.6, 9.8, k)), l: I(-29.0, 2.5, 16.6), fov: 38 };
      sync(cam);
      const sy = 1.22, hz = 16.95;
      show(hobb, town.island, sitPose(hobb, -30.55, sy, hz, PI, { aRx: -0.95, eR: 1.3, aLx: -0.4, eL: 0.4, aLz: 0.15, hy: -0.25, hx: 0.05 }), F.hobbWarm);
      holdMug(hobb, mug);
      show(me, town.island, sitPose(me, -28.85, sy, hz, PI, { lean: -0.05, hz: 0.12, hy: 0.15, aLx: -0.5, aRx: -0.5, eL: 0.5, eR: 0.5 }), { eyes: Math.abs(t - 77.0) < 0.07 ? 'closed' : 'happy', mouth: 'smile', blush: 0.6 });
      show(pip, town.island, sitPose(pip, -27.55, sy, hz, PI, { tilt: 0.25, hz: 0.35, hx: 0.15, aLx: -0.7, aRx: -0.7, eL: 1.1, eR: 1.1 }), F.pipSleep);
      dogFree(pip.torso, { x: 0, y: -0.3, z: 1.5, ry: PI / 2, sit: 0, tail: 0.1 }, { eyes: 'closed' }); dog.root.scale.setScalar(DOGS / PIPS);
      put(blanket, town.island); blanket.position.set(-28.15, sy + 0.7, hz - 0.45); blanket.rotation.set(-PI / 2 + 0.06, 0, 0.03);
      put(drape, town.island); drape.position.set(-28.15, sy + 0.2, hz - 1.15); drape.rotation.set(0.12, 0, 0.02);
      break;
    }
    case 's': {   // at one o'clock
      s.lift = 205; s.outside = false; s.clouds = true; s.cloudX = -(t - t0) * 20; const click = 78.78;
      s.clockMin = t < click ? 119.3 + 0.7 * lin(t0, click, t) ** 3 : 120 + 0.25 * Math.exp(-(t - click) * 9) * Math.sin((t - click) * 40); s.bell = ss(click, click + 0.3, t) * 0.8;
      cam = { p: I(lerp(43.5, 42.5, k), lerp(24.5, 25.5, k), lerp(10.5, 9, k)), l: I(32, 29.4, -10.4), fov: 30 };
      sync(cam); break;
    }
    case 't': {   // the town came back down, soft as a feather
      const land = 80.95; s.lift = 34 * (1 - lin(t0 - 0.3, land, t)) ** 2.2; s.clockMin = 121; s.dust = t - (land - 0.35);
      s.shake = 0.08 * ss(land - 0.05, land + 0.05, t) * (1 - ss(land + 0.1, land + 0.6, t));
      cam = { p: V3(lerp(126, 121, k), lerp(5.5, 4.4, k), lerp(79, 84, k)), l: V3(2, 9 + s.lift * 0.7, 0), fov: 44 };
      sync(cam);
      if (t > 80.4) {
        put(feather, scene); const f = lin(80.4, 83.2, t), C = camera.position, dir = V3(2, 9, 0).sub(C).normalize();
        const side = V3(-dir.z, 0, dir.x).normalize();
        feather.position.copy(C).addScaledVector(dir, 6.5).addScaledVector(side, 0.6 * Math.sin(t * 2.2) - 0.4).add(V3(0, lerp(3.4, -3.2, f), 0));
        feather.lookAt(C); feather.rotateZ(0.5 * Math.sin(t * 2.2 + 0.6)); feather.rotateY(0.4 * Math.sin(t * 1.7));
      }
      break;
    }
    // ======== the next morning ========
    case 'u': case 'v': {
      s.hideTown = true; s.home = true; s.homeDay = true; s.day = 1; s.moon = 0; s.hemi = 0.6; s.fill = 0; s.wallMin = 25;
      const pout = sitPose(pip, -3.1, 1.23, -4.6, 0.15, { aLx: -1.15, aRx: -1.15, aLz: -0.55, aRz: -0.55, eL: 1.9, eR: 1.9, hx: 0.12, hy: -0.35 });
      if (code === 'u') {
        cam = { p: H(lerp(-5.4, -5.0, k), 2.6, lerp(2.3, 1.8, k)), l: H(-2.4, 2.4, -4.0), fov: 50 }; sync(cam);
        show(pip, home.living, pout, F.pipPout);
        const wag = Math.sin(t * 13) * 0.14;
        show(mom, home.living, { x: -1.2, z: -3.4, ry: heading(-1.9, -1.2), aRx: -1.75, aRz: 0.1 + wag, eR: 0.5, aLx: 0.1, aLz: 0.35, eL: 1.6, hx: 0.25, hz: wag * 0.4 }, F.cross);
      } else {
        cam = { p: H(lerp(3.0, 2.7, k), lerp(1.05, 1.2, k), lerp(5.8, 5.0, k)), l: H(2.3, 0.9, 1.3), fov: 36 }; sync(cam);
        show(pip, home.living, pout, F.pipPout);
        dogFree(home.living, { x: 2.3, z: 1.4, ry: 0.25, sit: 1, tail: 1, t, ears: 0.3 + 0.2 * Math.sin(t * 6), tongue: true, hx: -0.15 + 0.08 * Math.sin(t * 5), hz: 0.15 * Math.sin(t * 3) }, { eyes: 'happy' });
      }
      break;
    }
    case 'w': {   // and the next morning
      s.day = 1; s.clockMin = 7 * 60 - 11 * 60 + 12 * 60 + 25;
      cam = { p: I(lerp(-40, -37.5, k), lerp(7.2, 6.6, k), lerp(-4.8, -4.2, k)), l: I(-8, 5.0, 9), fov: 46 };
      sync(cam);
      BK.openShutters(1); put(loaves, town.bakery); loaves.position.set(UW.wx, BK.upper.sillY, BK.upper.sillZ - 0.2);
      show(folkA, town.island, travel(folkA, { x: -13, z: -7.2 }, { x: -21, z: -7.2 }, t0 - 1, t1 + 1, t, { stride: 2.6 }), F.smile);
      show(folkB, town.island, travel(folkB, { x: -30, z: 7.0 }, { x: -25.5, z: 7.0 }, t0 - 1, t1 + 1, t, { stride: 2.6 }), F.smile);
      break;
    }
    case 'x': case 'y': {   // something landed in Mr. Hobb's front yard — his bike
      s.day = 1; s.clockMin = 7 * 60 + 2 * 60 + 30;
      const IMP = 92.1;
      const look = ss(89.9, 90.4, t), sip = ss(88.4, 88.9, t) * (1 - ss(89.3, 89.7, t));
      const yd = town.hobbYard;
      if (code === 'x') cam = { p: I(lerp(-27.1, -27.6, k), 2.6, lerp(4.0, 5.4, k)), l: I(-29.6, lerp(3.1, 3.5, look), 12.2), fov: 36 };
      else { const hit = t > IMP ? Math.exp(-(t - IMP) * 7) * 0.25 : 0; cam = { p: I(lerp(-25.8, -26.5, k), 2.3, lerp(5.0, 6.6, k)).add(V3(noise1(t * 30, 1), noise1(t * 30, 2), 0).multiplyScalar(hit)), l: I(-29.0, 1.8, 11.8), fov: 40 }; }
      sync(cam);
      const jump = code === 'y' ? Math.sin(PI * lin(IMP, IMP + 0.35, t)) * 0.3 : 0;
      const grin = code === 'y' && t > 92.7;
      show(hobb, town.island, { x: -30.6, y: jump, z: 12.9, ry: code === 'y' ? lerp(PI - 0.25, 2.25, ss(92.1, 92.5, t)) : PI - 0.25, aRx: -0.6 - 1.3 * sip - (code === 'y' ? 0.4 : 0), eR: 1.0 + 1.0 * sip, aLx: code === 'y' ? lerp(0, -1.6, ss(92.0, 92.3, t)) : 0, aLz: code === 'y' ? 0.6 : 0.1,
        hx: code === 'y' ? lerp(-0.7, 0.25, ss(92.0, 92.4, t)) : lerp(0.05, -0.75, look) - 0.25 * sip, hy: 0 },
        code === 'x' ? (look > 0.5 ? F.hobbWow : sip > 0.3 ? { eyes: 'closed', mouth: 'smile', glasses: true } : F.hobbWarm) : grin ? F.hobbGrin : F.hobbWow);
      holdMug(hobb, mug);
      if (code === 'y') {
        put(bike, town.island);
        const fall = t < IMP ? (IMP - t) : 0, bounce = t > IMP ? Math.abs(Math.sin((t - IMP) * 9)) * 0.5 * Math.exp(-(t - IMP) * 5) : 0;
        bike.position.set(yd.x, 30 * fall + bounce, yd.z);
        bike.rotation.set(t < IMP ? 0.6 * fall : 0.08 * Math.exp(-(t - IMP) * 3) * Math.sin((t - IMP) * 14), 1.13, t < IMP ? -0.4 * fall : 0.18 * (1 - Math.exp(-(t - IMP) * 4)));
        const spin = t < IMP ? t * 2 : IMP * 2 + 9 * (1 - Math.exp(-(t - IMP) * 0.6)) / 0.6;
        bike.userData.wheels.forEach((w, i) => { w.rotation.x = i ? spin : spin * 0.3; });
        puff.forEach((p, i) => { const a = t - IMP; p.visible = a > 0 && a < 1.6; if (!p.visible) return; const ang = i / puff.length * PI * 2;
          p.position.set(yd.x + Math.cos(ang) * (0.6 + a * 2.2), 0.4 + a * 0.9 * hash(i), yd.z + Math.sin(ang) * (0.6 + a * 2.2)); p.scale.setScalar(1 + a * 2.4); p.material.opacity = 0.75 * (1 - a / 1.6); });
      }
      break;
    }
  }
  if (!cam) cam = { p: camera.position, l: V3(0, 0, 0), fov: camera.fov };

  st.composer.render();
  const dip = (c, w) => clamp(1 - Math.abs(t - c) / w);
  const fade = Math.max(1 - lin(0, 0.3, t), lin(DURATION - 0.6, DURATION, t), dip(31.45, 0.22), dip(82.95, 0.25));
  composite(st, t, { grain: 0.09, vig: 0.6, caption: captionAt(window.STORY.lines, t), fade, label: label ? `${t.toFixed(2)} ${name}` : null });
}

const wp = o => { o.updateMatrixWorld(true); const v = o.getWorldPosition(new THREE.Vector3()); return [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]; };
window.DBG = { me, pip, hobb, dog, camera, town, wp, handW, headW };
window.OPENER = { ready: false, DURATION, gpu: st.gpu, seekFrame: async t => frame(t) };
window.grab = q => st.out.toDataURL('image/jpeg', q);
await document.fonts.load('100px "Lilita One"');
for (const w of [0.5, 5, 7.5, 17, 33, 40, 60, 76, 84, 93]) frame(w);   // warm up every set-up's shaders
window.OPENER.ready = true;
console.log('[page] ready', st.gpu);
