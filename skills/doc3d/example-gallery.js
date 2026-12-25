// Style test: the Salon Carre, Monday 21 August 1911. ~8 s, one continuous camera move.
import * as THREE from 'three';
import { setup, LOOK, clay, box, figure, shaft, dust, screenPos, composite, typed, label, expose, ap, sine, lerp, clamp } from './kit.js';

const K = setup(); const { scene, camera, composer } = K;
const DURATION = 8.5;

// ---- light ----
scene.add(new THREE.HemisphereLight(0xb8c6dc, 0x0b0b0e, 0.22));
const key = new THREE.DirectionalLight(0xf4f1ea, 3.0);
key.position.set(-3, 14, 4); key.target.position.set(0, 0, -3);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 }); key.shadow.bias = -0.0004; key.shadow.radius = 4;
scene.add(key, key.target);

// ---- the room: a cutaway diorama floating in the void ----
const room = new THREE.Group(); scene.add(room);
const C = clay(), CD = clay(LOOK.clayDark), CF = clay(0xb9b8b3);
box(14, 0.3, 12, CF, 0, -0.15, 0, room);                    // floor slab
box(14, 6.2, 0.35, C, 0, 3.1, -6, room);                    // back wall
box(0.35, 6.2, 12, C, -7, 3.1, 0, room);                    // left wall
box(14, 0.25, 0.6, C, 0, 6.3, -5.85, room);                 // cornice
for (let i = -6; i <= 6; i += 1.5) box(0.025, 0.004, 12, clay(0x8d8c88), i, 0.002, 0, room);     // floor joints
box(13.2, 0.02, 2.2, clay(0x55524d, 0.95), 0, 0.012, -2.9, room);   // runner carpet
// picture frames on the back wall (grey clay, like a scale model)
const frame = (w, h, x, y, z = -5.8, wall = room) => {
  const g = new THREE.Group(); g.position.set(x, y, z); wall.add(g);
  box(w, h, 0.12, CD, 0, 0, 0, g); box(w - 0.3, h - 0.3, 0.14, C, 0, 0, 0.02, g); return g;
};
frame(3.2, 2.4, -4.6, 2.6); frame(3.0, 2.2, 4.6, 2.7); frame(2.0, 1.4, -4.6, 4.8); frame(2.2, 1.5, 4.6, 4.9);
frame(1.6, 2.2, -2.15, 2.4); frame(1.6, 2.2, 2.15, 2.4);
for (const z of [-3.6, -0.4, 3]) { const g = new THREE.Group(); g.rotation.y = Math.PI / 2; g.position.set(-6.8, 0, 0); room.add(g); frame(2.6, 2, z, 2.6, 0, g); }
// the painting: small, in its glass case, on four iron pegs, glowing red
const red = new THREE.MeshStandardMaterial({ color: LOOK.red, emissive: LOOK.red, emissiveIntensity: 1.1, roughness: 0.5 });
const mona = new THREE.Group(); mona.position.set(0, 2.25, -5.72); room.add(mona);
box(0.95, 1.3, 0.14, red, 0, 0, 0, mona);
{ const c = document.createElement('canvas'); c.width = 140; c.height = 204; const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 204); sky.addColorStop(0, '#5d6a5a'); sky.addColorStop(0.45, '#7a7556'); sky.addColorStop(1, '#2a1a10');
  g.fillStyle = sky; g.fillRect(0, 0, 140, 204);
  g.fillStyle = '#4b5a4f'; g.beginPath(); g.moveTo(0, 96); g.quadraticCurveTo(30, 70, 52, 92); g.lineTo(0, 120); g.fill();       // far hills
  g.beginPath(); g.moveTo(140, 88); g.quadraticCurveTo(112, 66, 92, 90); g.lineTo(140, 116); g.fill();
  g.fillStyle = '#1e140e'; g.beginPath(); g.ellipse(70, 66, 30, 38, 0, 0, 7); g.fill();          // hair
  g.fillStyle = '#8a6a44'; g.beginPath(); g.ellipse(70, 70, 21, 28, 0, 0, 7); g.fill();          // face
  g.fillStyle = '#2a1c12'; g.beginPath(); g.moveTo(14, 204); g.quadraticCurveTo(24, 112, 70, 102); g.quadraticCurveTo(116, 112, 126, 204); g.fill(); // dress
  g.fillStyle = '#7d5f3e'; g.beginPath(); g.moveTo(50, 104); g.quadraticCurveTo(70, 132, 90, 104); g.fill(); // neckline
  g.fillStyle = '#8a6a44'; g.beginPath(); g.ellipse(64, 176, 26, 9, -0.15, 0, 7); g.fill();                // hands
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.02), (() => { const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.7 }); })());
  face.position.z = 0.081; mona.add(face); }
const pegMat = clay(0x3a3a3a, 0.5);
for (const [px, py] of [[-0.56, 0.45], [0.56, 0.45], [-0.56, -0.45], [0.56, -0.45]]) box(0.07, 0.07, 0.22, pegMat, px, py, -0.02, mona);
const redGlow = new THREE.PointLight(LOOK.red, 3.0, 4.5, 2); redGlow.position.set(0, 2.2, -4.9); scene.add(redGlow);
// skylight shafts
shaft(scene, -1.2, -3.6, 9.5, 2.2, 10, 0.32, 0.16); shaft(scene, 2.6, -2.2, 9.5, 1.6, 10, 0.32, 0.10);
dust(scene, 0.4, -3.2, 5, 4, 6.5);
// a doorway to the service stairs (left wall)
box(0.4, 3.2, 1.6, clay(0x0c0c0e), -6.95, 1.6, -4.6, room);
// benches
box(2.4, 0.45, 0.7, C, 0, 0.22, -1.2, room); box(2.4, 0.45, 0.7, C, -4, 0.22, 1.5, room);

// ---- the man ----
const man = figure(LOOK.blue); scene.add(man);
const P0 = new THREE.Vector3(-5.2, 0, 1.8), P1 = new THREE.Vector3(-0.95, 0, -4.45);
const motes = scene.children.find(o => o.isPoints);

function renderAt(t) {
  // camera: one continuous move, high and wide -> low and close
  const k = sine(t / DURATION);
  camera.position.set(lerp(-7.5, 1.6, k), lerp(8.2, 2.7, k), lerp(11.5, 3.4, k));
  camera.lookAt(lerp(-0.6, -0.35, k), lerp(1.4, 1.85, k), lerp(-3.2, -5.2, k));
  camera.fov = lerp(34, 30, k); camera.updateProjectionMatrix();
  // walk
  const w = sine(ap(t, 0.8, 5.6)), walking = t > 0.8 && t < 6.4 ? 1 : 0;
  man.position.lerpVectors(P0, P1, w);
  man.rotation.y = Math.atan2(P1.x - P0.x, P1.z - P0.z) * (1 - ap(t, 6.0, 0.8)) + Math.PI * ap(t, 6.0, 0.8) * 0;
  man.pose({ walk: walking * (1 - ap(t, 5.9, 0.5)), phase: t * 7.2, reach: sine(ap(t, 6.6, 0.9)) });
  motes.at(t); redGlow.intensity = 3.0 + Math.sin(t * 2.0) * 0.25;
  composer.render();
  composite(K, t, Math.round(t * 30));
  const ctx = K.ctx;
  typed(ctx, t, 0.4, 'PARIS', 96, 118, { size: 40, cursorUntil: 0.9 });
  typed(ctx, t, 0.9, 'MONDAY, 21 AUGUST 1911', 96, 168, { size: 40 });
  const [mx, my] = screenPos(new THREE.Vector3(0, 2.95, -5.7), camera);
  const [fx, fy] = screenPos(man.position.clone().setY(2.0), camera);
  label(ctx, t, 4.6, 'THE PAINTING', mx, my, { color: '#e8322f', dx: 300, dy: -110 });
  label(ctx, t, 5.3, 'HE HELPED BUILD ITS CASE', fx, fy, { color: '#2b8cff', dx: -330, dy: -60, size: 34 });
}
expose(K, DURATION, renderAt);
