import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createHamster } from './hamster.js';
import { createStage } from './stage.js';
import { squareLight, castShadows, trayMirror } from './look.js';
import { createSound } from './sound.js';
import { createGame } from './game.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const params = new URLSearchParams(location.search);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const quality = { low: params.get('q') === 'low' || (params.get('q') !== 'high' && (Math.min(innerWidth, innerHeight) < 500 || navigator.hardwareConcurrency <= 4)) };

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1030);
scene.environment = squareLight(renderer); scene.environmentIntensity = 0.55;
const key = new THREE.DirectionalLight(0xffe6c4, 1.25); key.position.set(3, 4, 6); scene.add(key);
const warm = new THREE.DirectionalLight(0xffb878, 1.9); warm.position.set(-5.4, 6.2, -5.2); scene.add(warm);
const cool = new THREE.DirectionalLight(0x6f94ff, 1.1); cool.position.set(5, 2, -4); scene.add(cool);
warm.target.position.set(0, -1.2, 1.4); scene.add(warm.target);
// moving shadows cost a phone a third of its frame; there, the contact shadows do the work alone
if (!quality.low) { castShadows(renderer, warm, 2048, 4, 4.6); key.target.position.set(0, -1, 1); scene.add(key.target); castShadows(renderer, key, 1024, 6, 4.6); }

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
const hamster = createHamster(quality); scene.add(hamster.root);
const mirror = trayMirror(renderer, scene, quality.low ? 384 : 768, quality.low ? 384 : 432);
const stage = createStage(scene, quality, hamster.fur, mirror);
// a strong machine reflects the whole hamster in the tray; phones, and anything that struggles, only the grapes
let lean = quality.low; const grapesOnly = [...stage.unseen, hamster.root, stage.cat];

const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: quality.low ? 4 : 8 });
const composer = new EffectComposer(renderer, target);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.55, 1.0); composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------- camera: `rig` is where the show wants the camera, everything else is seasoning ----------
const rig = { pos: V(0, 0.1, 11), look: V(0, 0.02, 0), zoom: 1, speed: 3, shake: 0, time: 1, drift: 1 };
const cam = { pos: rig.pos.clone(), look: rig.look.clone() };
const pointer = { x: 0, y: 0 };
addEventListener('pointermove', (e) => { pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1; });

let pr = 1;
function resize() {
  const w = innerWidth, h = innerHeight; pr = Math.min(devicePixelRatio || 1, quality.low ? 1.5 : 1.75) * scale;
  renderer.setPixelRatio(pr); renderer.setSize(w, h, false); composer.setPixelRatio(pr); composer.setSize(w, h);
  camera.aspect = w / h; camera.fov = w / h < 1 ? 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(16)) / Math.max(0.62, w / h * 0.98)) * 57.2958 : 32;
  camera.updateProjectionMatrix(); stage.fw.m.uniforms.uPx.value = h * pr / 900;
}
let scale = 1; addEventListener('resize', resize); resize();

const sound = createSound();
const game = createGame({ THREE, scene, camera, hamster, stage, sound, rig, pointer, calm, params });

// ---------- loop ----------
const clock = { last: performance.now(), t: 0 }; let slow = 0, frames = 0;
const stats = { ms: 16, scale: 1 };
function frame(now) {
  const real = (now - clock.last) / 1000; clock.last = now; const dt = Math.min(real, 0.05) * rig.time; clock.t += dt; const t = clock.t;
  sound.tick(); game.update(dt, t); hamster.update(dt, t); stage.update(dt, t);
  if (stage.table.visible) stage.glass.position.x = Math.max(stage.glassHome, hamster.reach() + 0.24); // full cheeks push the glass along
  const k = 1 - Math.exp(-dt * rig.speed); cam.pos.lerp(rig.pos, k); cam.look.lerp(rig.look, k);
  const drift = calm ? 0 : rig.drift; rig.shake = Math.max(0, rig.shake - dt * 1.6); const sh = rig.shake * rig.shake * drift * 0.22;
  camera.position.set(cam.pos.x + (Math.sin(t * 0.37) * 0.09 + pointer.x * 0.28) * drift + (Math.random() - 0.5) * sh, cam.pos.y + (Math.sin(t * 0.53) * 0.05 - pointer.y * 0.1) * drift + (Math.random() - 0.5) * sh, cam.pos.z);
  camera.lookAt(cam.look.x, cam.look.y + (Math.random() - 0.5) * sh * 0.5, cam.look.z);
  if (lean && !quality.low) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = frames % 3 === 1; }
  if (stage.table.visible && !(lean && frames % 4)) mirror.render(camera, lean ? grapesOnly : stage.unseen); // a reflection three frames late is invisible, a slow frame is not
  composer.render(dt);
  // if this machine struggles, give up reflections first, then resolution, never the fun
  stats.ms = stats.ms * 0.95 + real * 1000 * 0.05; frames++;
  if (frames > 90 && document.visibilityState === 'visible') { slow = stats.ms > 27 ? slow + 1 : 0; if (slow > 60 && !lean) { lean = true; slow = frames = 0; stats.lean = true; } else if (slow > 60 && scale > 0.5) { scale *= 0.8; hamster.setShells(scale > 0.7 ? 18 : 13); slow = 0; frames = 0; stats.scale = scale; resize(); } }
  requestAnimationFrame(frame);
}
requestAnimationFrame((n) => { clock.last = n; document.documentElement.classList.add('ready'); requestAnimationFrame(frame); });

if (params.has('debug')) window.show = { hamster, stage, sound, rig, cam, game, stats, clock, scene, camera, renderer };
