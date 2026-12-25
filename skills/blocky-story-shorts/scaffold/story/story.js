// STARTER STORY: a 3-shot template. Copy this pattern for every new story (one case per shot).
// Every frame is a pure function of t: no state carried between frames, so any frame can be rendered alone.
// Shot times come from the voice (vo/story.js -> window.STORY), never typed by hand.
import * as THREE from 'three';
import { makeStage, setCam, composite, captionAt, V3, ss, lin, lerp, sine, drift, clamp } from '../kit/core.js';
import { makeRig, gait } from '../kit/rig.js';
import { buildTown } from '../kit/town.js';
import { makeDog } from '../kit/props.js';

const STORY = window.STORY;
const DURATION = +(STORY.duration + 0.6).toFixed(2);
const line = id => STORY.lines.find(l => l.id === id);
const at = id => line(id).s;                                                     // a line's first word
const word = (id, w) => line(id).words.find(x => x.w.toLowerCase().startsWith(w)).s;   // one word's start
const PI = Math.PI;

const st = makeStage({ exposure: 1.12, bloom: [0.55, 0.45, 0.9], fov: 38 });
const { scene, camera } = st;
const town = buildTown(scene);
const label = new URLSearchParams(location.search).get('label');

// ---------- cast (scale: kid 0.62, small kid 0.44, adult 0.7) ----------
const me = makeRig({ shirt: '#E8742A', hoodie: true, pants: '#2F4A73', hair: '#5A3A22', skin: '#E3AE84', scale: 0.62 });
const dog = makeDog({ scale: 0.48 });
town.island.add(me.root, dog.root);

// ---------- shots: [start, 'CODE name'] ----------
const SHOTS = [[0, 'A tower'], [at('l02') - 0.12, 'B walk'], [at('l03') - 0.12, 'C face']];
const shotAt = t => { let i = 0; while (i + 1 < SHOTS.length && t >= SHOTS[i + 1][0]) i++; return [SHOTS[i][0], i + 1 < SHOTS.length ? SHOTS[i + 1][0] : DURATION, SHOTS[i][1]]; };

function frame(t) {
  const [t0, t1, name] = shotAt(t); const u = (t - t0) / (t1 - t0), k = sine(u);
  const s = { lift: 0, clockMin: 59.5, outside: true };   // world state for town.update (see reference/kit-api.md)
  me.root.visible = dog.root.visible = false;
  let cam;
  switch (name.split(' ')[0]) {
    case 'A': {   // the clock tower, pushing in
      s.clockMin = lerp(58.6, 59.6, u);
      cam = { p: V3(lerp(38, 35.5, k), lerp(12, 14.5, k), lerp(26, 19, k)), l: V3(31.2, 27.0, -10.4), fov: 30 };
      break;
    }
    case 'B': {   // me and the dog walk down the street (the camera keeps pace)
      const x = lerp(-13, -6.5, u);
      me.root.visible = dog.root.visible = true;
      me.set({ x, z: 0.6, ry: PI / 2, ...gait(x / 2.4, 1) }); me.setFace({ mouth: 'smile', blush: 0.5 });
      dog.set({ x: x + 0.6, z: 2.0, ry: PI / 2, run: t * 2.2, amt: 0.6, tail: 1, t }); dog.setFace({ eyes: 'happy' });
      cam = { p: V3(x + 7.5, 3.0, 6.2).add(drift(t, 0.08, 2)), l: V3(x + 0.5, 2.2, 0.8), fov: 40 };
      break;
    }
    case 'C': {   // close-up: the twist lands on the face
      const shock = ss(word('l03', 'thirteen'), word('l03', 'thirteen') + 0.25, t);
      me.root.visible = true;
      me.set({ x: -6.5, z: 0.6, ry: 0, hx: -0.15 * shock, hy: 0.1 });
      me.setFace(shock > 0.5 ? { eyes: 'wide', brow: 'up', mouth: 'o', blush: 0.6 } : { mouth: 'smile', blush: 0.5 });
      cam = { p: V3(-6.5, 3.1, lerp(5.4, 4.6, k)), l: V3(-6.5, 2.9, 0.6), fov: 34 };
      break;
    }
  }
  setCam(camera, cam.p, cam.l, cam.fov, cam.roll || 0);
  town.update(t, s, camera); scene.updateMatrixWorld();
  st.composer.render();
  const fade = Math.max(1 - lin(0, 0.3, t), lin(DURATION - 0.5, DURATION, t));
  composite(st, t, { grain: 0.09, vig: 0.6, caption: captionAt(STORY.lines, t), fade, label: label ? `${t.toFixed(2)} ${name}` : null });
}

window.OPENER = { ready: false, DURATION, gpu: st.gpu, seekFrame: async t => frame(t) };
window.grab = q => st.out.toDataURL('image/jpeg', q);
await document.fonts.load('100px "Lilita One"');
for (const w of SHOTS.map(x => x[0] + 0.1)) frame(w);   // warm up every shot's shaders
window.OPENER.ready = true;
console.log('[page] ready', st.gpu);
