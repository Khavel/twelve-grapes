import * as THREE from 'three';
import { mulberry, furry } from './hamster.js';
import { surface as finish, contactShade } from '../vendor/realistic/kit.mjs';
import { linen, reflecting, shadowOnly, TABLE_Y, TRAY_Y } from './look.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

// ---------- backdrop: a clock-tower square on New Year's Eve, painted then thrown out of focus ----------
function paintSquare() {
  const W = 2048, H = 1024, [c, x] = canvas(W, H), r = mulberry(11), CX = 1025;
  const grad = (y0, y1, ...s) => { const g = x.createLinearGradient(0, y0, 0, y1); s.forEach((v, i) => g.addColorStop(i / (s.length - 1), v)); return g; };
  const rect = (f, a, b, w, h) => { x.fillStyle = f; x.fillRect(a, b, w, h); };
  const glow = (k, gx, gy, gr, col) => { const g = k.createRadialGradient(gx, gy, 0, gx, gy, gr); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = g; k.fillRect(gx - gr, gy - gr, gr * 2, gr * 2); };
  rect(grad(0, 760, '#050817', '#0c1231', '#27264f', '#5a3a49'), 0, 0, W, H);
  glow(x, CX, 760, 900, 'rgba(255,150,70,.30)');
  // red render between pale stone, every storey lit from below
  const STONE = ['#6f6257', '#a8927b', '#e0bd92'], windowAt = (wx, wy, w, h, lit) => {
    rect('rgba(236,214,184,.85)', wx - 7, wy - 9, w + 14, h + 13); rect('rgba(60,34,28,.55)', wx - 7, wy + h + 4, w + 14, 3);
    if (r() < lit) { rect(grad(wy, wy + h, '#ffe6b0', r() < 0.5 ? '#ffc56a' : '#f3a650'), wx, wy, w, h); rect('rgba(150,80,30,.45)', wx, wy, w * 0.24, h); rect('rgba(150,80,30,.45)', wx + w * 0.76, wy, w * 0.24, h); if (r() < 0.22) rect('rgba(40,18,14,.8)', wx + w * (0.3 + r() * 0.25), wy + h * 0.42, w * 0.22, h * 0.58); }
    else rect(grad(wy, wy + h, '#1c2140', '#33273a'), wx, wy, w, h);
    rect('rgba(70,38,24,.7)', wx + w / 2 - 1.5, wy, 3, h); rect('rgba(70,38,24,.6)', wx, wy + h * 0.32, w, 2.5);
    rect('rgba(18,12,16,.85)', wx - 9, wy + h - 13, w + 18, 2.5); for (let i = -8; i < w + 9; i += 5) rect('rgba(18,12,16,.7)', wx + i, wy + h - 13, 1.6, 15);
  };
  const wing = (x0, x1, top, base, bays, wall) => {
    const w = (x1 - x0) / bays; rect(grad(top, base, ...wall), x0, top, x1 - x0, base - top);
    for (let i = 0; i < 700; i++) rect(`rgba(${r() < 0.5 ? '40,10,6' : '255,190,140'},${r() * 0.09})`, x0 + r() * (x1 - x0), top + r() * (base - top), 14 + r() * 30, 3);
    for (let i = 0; i <= bays; i++) { rect(grad(top, base, ...STONE), x0 + i * w - 9, top, 18, base - top); glow(x, x0 + i * w, base - 8, 90, 'rgba(255,196,120,.20)'); }
    for (let j = 0; j < 2; j++) { const y = top + 20 + j * (base - top) / 2; for (let i = 0; i < bays; i++) windowAt(x0 + (i + 0.5) * w - w * 0.2, y, w * 0.4, (base - top) / 2 - 42, 0.66); }
    rect(grad(top - 26, top + 6, '#b49c82', '#7d6b5c'), x0 - 6, top - 14, x1 - x0 + 12, 18); rect('rgba(255,226,186,.7)', x0 - 6, top - 14, x1 - x0 + 12, 3); rect('rgba(30,14,16,.5)', x0, top + 4, x1 - x0, 8);
    rect(grad(top - 40, top - 14, '#8c7a69', '#c0a585'), x0, (top + base) / 2 - 7, x1 - x0, 9);
    for (let i = x0; i < x1; i += 9) rect('rgba(190,166,138,.8)', i, top - 32, 4, 18); rect('#a89078', x0, top - 36, x1 - x0, 5);
  };
  wing(-30, 250, 500, 800, 5, ['#3a2a38', '#5d3f41', '#7e5445']); wing(1800, 2080, 480, 800, 5, ['#33283c', '#553c46', '#7a5046']);
  wing(290, 1770, 536, 800, 20, ['#632821', '#94402b', '#c0633a']);
  // the middle block and the tower, floodlit white like the real one
  const PALE = ['#c2a988', '#e8cda6', '#ffe2b4'], pale = (a, y, w, h) => { rect(grad(y, y + h, ...PALE), a, y, w, h); for (let i = 0; i < w * h / 90; i++) rect(`rgba(${r() < 0.6 ? '90,60,44' : '255,255,240'},${r() * 0.10})`, a + r() * w, y + r() * h, 10 + r() * 22, 2); };
  const ledge = (y, half, h = 11) => { rect('rgba(50,28,26,.55)', CX - half + 4, y + h, half * 2 - 8, 7); rect(grad(y, y + h, '#fff3da', '#a08b74'), CX - half, y, half * 2, h); };
  pale(CX - 178, 520, 356, 280); for (let i = 0; i < 3; i++) windowAt(CX - 128 + i * 98, 590, 58, 104, 1);
  for (const px of [-172, -76, 58, 154]) { rect('rgba(255,248,226,.5)', CX + px, 560, 6, 240); rect('rgba(70,44,36,.4)', CX + px + 14, 560, 5, 240); }
  x.fillStyle = grad(455, 540, '#fff1d6', '#bba487'); x.beginPath(); x.moveTo(CX - 196, 540); x.lineTo(CX, 462); x.lineTo(CX + 196, 540); x.fill();
  x.fillStyle = grad(480, 536, '#8b7362', '#d2b792'); x.beginPath(); x.moveTo(CX - 150, 532); x.lineTo(CX, 474); x.lineTo(CX + 150, 532); x.fill(); ledge(536, 200, 12);
  pale(CX - 112, 268, 224, 236); ledge(262, 128, 14); for (const px of [-108, 90]) { rect('rgba(255,250,232,.55)', CX + px, 280, 18, 222); rect('rgba(70,44,36,.35)', CX + px + 18, 280, 5, 222); }
  ledge(480, 122, 9);
  pale(CX - 58, 176, 116, 88); for (const px of [-34, 8]) { rect(grad(190, 262, '#5b3a2e', '#ffca7c'), CX + px, 192, 26, 70); } ledge(170, 72, 9);
  x.fillStyle = grad(110, 172, '#3b3f4c', '#8b8274'); x.beginPath(); x.moveTo(CX - 54, 170); x.quadraticCurveTo(CX - 48, 108, CX, 102); x.quadraticCurveTo(CX + 48, 108, CX + 54, 170); x.fill();
  x.strokeStyle = '#c9ad84'; x.lineWidth = 4; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(CX + s * 15, 104); x.lineTo(CX, 22); x.stroke(); } x.beginPath(); x.moveTo(CX, 6); x.lineTo(CX, 104); x.stroke();
  glow(x, CX, 560, 330, 'rgba(255,214,150,.22)');
  { const g = x.createRadialGradient(CX, 398, 74, CX, 402, 118); g.addColorStop(0, 'rgba(52,26,18,.85)'); g.addColorStop(0.45, 'rgba(52,26,18,.42)'); g.addColorStop(1, 'rgba(52,26,18,0)'); x.fillStyle = g; x.fillRect(CX - 112, 280, 224, 224); }
  // rooftop neon, because every square has one
  x.font = '800 74px Anybody, Georgia, serif'; x.textAlign = 'center'; x.fillStyle = '#ff5a48'; x.shadowColor = '#ff2a20'; x.shadowBlur = 34; x.fillText('UVAS', 1545, 478); x.fillText('UVAS', 1545, 478); x.shadowBlur = 0; x.fillStyle = '#ffd0bd'; x.fillText('UVAS', 1545, 478); rect('rgba(20,14,24,.9)', 1470, 482, 4, 24); rect('rgba(20,14,24,.9)', 1616, 482, 4, 24);
  // everybody you know
  for (let row = 0; row < 5; row++) for (let i = 0; i < 130; i++) {
    const px = r() * W, py = 700 + row * 17 + r() * 13, s = 8 + row * 2.2, warm = r() < 0.35;
    x.fillStyle = `hsl(${warm ? 18 + r() * 20 : 235 + r() * 90},${20 + r() * 28}%,${15 + r() * 15 - row * 1.6}%)`; x.beginPath(); x.arc(px, py, s, 0, 7); x.fill(); x.beginPath(); x.ellipse(px, py + s * 2.7, s * 1.9, s * 2, 0, 0, 7); x.fill();
    x.strokeStyle = 'rgba(255,196,128,.5)'; x.lineWidth = 1.6; x.beginPath(); x.arc(px, py, s - 0.6, 3.6, 5.4); x.stroke();
    if (r() < 0.16) rect(r() < 0.6 ? '#fff0c8' : '#cfe6ff', px + s * 0.7, py - s * 2.1, 6, 10);
    if (r() < 0.10) { x.fillStyle = ['#d8344a', '#e6b03c', '#5aa3e8'][r() * 3 | 0]; x.beginPath(); x.moveTo(px - s * 0.7, py - s * 0.6); x.lineTo(px, py - s * 2.9); x.lineTo(px + s * 0.7, py - s * 0.6); x.fill(); }
  }
  const [b, y] = canvas(W, H); y.filter = 'blur(3.2px)'; y.drawImage(c, 0, 0); y.filter = 'none'; y.globalCompositeOperation = 'lighter';
  // street lamps
  for (const [lx, ly] of [[560, 560], [700, 600], [1330, 585], [1500, 555]]) { glow(y, lx, ly, 120, 'rgba(255,150,60,.34)'); for (const d of [-15, 15]) { glow(y, lx + d, ly, 26, 'rgba(255,214,150,.95)'); } }
  // bulbs hang from wires between the tower and the roofs around it
  for (const [ex, ey, sag] of [[150, 300, 80], [560, 170, 60], [1470, 150, 60], [1960, 330, 60]]) {
    const sx = CX + Math.sign(ex - CX) * 112, sy = 292, at = (t) => [sx + (ex - sx) * t, sy + (ey - sy) * t + Math.sin(t * Math.PI) * sag];
    y.globalCompositeOperation = 'source-over'; y.strokeStyle = 'rgba(10,8,18,.55)'; y.lineWidth = 2; y.beginPath(); for (let i = 0; i <= 30; i++) y.lineTo(...at(i / 30)); y.stroke(); y.globalCompositeOperation = 'lighter';
    const n = Math.round(Math.abs(ex - sx) / 34); for (let i = 1; i < n; i++) { const [px, py] = at(i / n), s = 5.5 + r() * 3; glow(y, px, py + 4, s * 2.6, 'rgba(255,170,80,.16)'); const g = y.createRadialGradient(px, py + 4, 0, px, py + 4, s); g.addColorStop(0, 'rgba(255,214,146,.9)'); g.addColorStop(0.62, 'rgba(255,180,92,.6)'); g.addColorStop(1, 'rgba(255,170,80,0)'); y.fillStyle = g; y.fillRect(px - s, py + 4 - s, s * 2, s * 2); }
  }
  // lights too close to focus on
  for (let i = 0; i < 46; i++) {
    const px = r() * W, py = 600 + r() * 150, s = 9 + r() * 17, a = 0.05 + r() * 0.13, h = [38, 32, 28, 210, 350][r() * 5 | 0];
    const g = y.createRadialGradient(px, py, s * 0.6, px, py, s); g.addColorStop(0, `hsla(${h},90%,66%,${a})`); g.addColorStop(0.86, `hsla(${h},92%,74%,${a * 1.4})`); g.addColorStop(1, `hsla(${h},90%,70%,0)`); y.fillStyle = g; y.beginPath(); y.arc(px, py, s, 0, 7); y.fill();
  }
  return tex(b);
}

function paintDial() {
  const S = 1024, [c, x] = canvas(S, S), m = S / 2;
  const g = x.createRadialGradient(m, m, 60, m, m, m); g.addColorStop(0, '#fffaf0'); g.addColorStop(0.75, '#ffeccb'); g.addColorStop(1, '#f0c98a');
  x.fillStyle = g; x.beginPath(); x.arc(m, m, m - 4, 0, 7); x.fill();
  x.strokeStyle = '#2a1712'; x.lineWidth = 9; x.beginPath(); x.arc(m, m, m - 40, 0, 7); x.stroke(); x.lineWidth = 4; x.beginPath(); x.arc(m, m, m - 74, 0, 7); x.stroke();
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2; x.lineWidth = i % 5 ? 4 : 13; x.beginPath(); x.moveTo(m + Math.sin(a) * (m - 72), m - Math.cos(a) * (m - 72)); x.lineTo(m + Math.sin(a) * (m - 42), m - Math.cos(a) * (m - 42)); x.stroke(); }
  x.fillStyle = '#2a1712'; x.font = '700 92px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  ROMAN.forEach((n, i) => { const a = i / 12 * Math.PI * 2; x.save(); x.translate(m + Math.sin(a) * (m - 134), m - Math.cos(a) * (m - 134)); x.rotate(i > 3 && i < 9 ? a + Math.PI : a); x.scale(0.78, 1); x.fillText(n, 0, 4); x.restore(); });
  // a century of weather, and the shadow of the case on the glass
  const rnd = mulberry(4); for (let i = 0; i < 500; i++) { const a = rnd() * 6.283, d = m * Math.sqrt(0.35 + rnd() * 0.62); x.fillStyle = `rgba(120,84,46,${rnd() * 0.05})`; x.beginPath(); x.ellipse(m + Math.cos(a) * d, m + Math.sin(a) * d, 4 + rnd() * 26, 3 + rnd() * 9, a, 0, 7); x.fill(); }
  const e = x.createRadialGradient(m, m - 14, m * 0.8, m, m, m); e.addColorStop(0, 'rgba(70,36,14,0)'); e.addColorStop(0.72, 'rgba(70,36,14,.10)'); e.addColorStop(1, 'rgba(50,22,8,.62)'); x.fillStyle = e; x.beginPath(); x.arc(m, m, m - 4, 0, 7); x.fill();
  return tex(c);
}

function clock() {
  const g = new THREE.Group();
  const dialMat = new THREE.MeshBasicMaterial({ map: paintDial(), color: new THREE.Color(1, 1, 1) });
  // out of focus with its tower during the show, sharp when the camera goes to read it
  const soft = { value: 0.5 }; dialMat.onBeforeCompile = (s) => { s.uniforms.uSoft = soft; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSoft;').replace('#include <map_fragment>', 'diffuseColor *= texture2D(map, vMapUv, uSoft);'); };
  const dial = new THREE.Mesh(new THREE.CircleGeometry(1, 72), dialMat); g.add(dial);
  const rimMat = finish(THREE, { kind: 'brass', color: 0xc99a52, tile: [18, 1], roughness: 0.3, wear: 0.5, bump: 1.2, seed: 3 });
  const ring = (r, t, m, z) => { const o = new THREE.Mesh(new THREE.TorusGeometry(r, t, 18, 96), m); o.position.z = z; g.add(o); return o; };
  ring(1.03, 0.055, rimMat, 0.02); ring(1.115, 0.025, rimMat, 0);
  ring(1.2, 0.085, finish(THREE, { kind: 'stone', color: 0xe9dcc6, tile: [9, 1], bump: 0.8, seed: 9 }), -0.06);
  const hm = new THREE.MeshStandardMaterial({ color: 0x140a08, roughness: 0.5 });
  const hand = (l, w) => { const s = new THREE.Shape(); s.moveTo(-w * 0.5, -0.16); s.lineTo(w * 0.5, -0.16); s.lineTo(w, l * 0.62); s.lineTo(0, l); s.lineTo(-w, l * 0.62); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: false }), hm); m.position.z = 0.02; const f = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: 0x4a2c14, transparent: true, opacity: 0.22, depthWrite: false })); f.position.set(0.012, -0.018, -0.008); m.add(f); g.add(m); return m; };
  const hour = hand(0.5, 0.055), minute = hand(0.76, 0.036); minute.position.z = 0.045;
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 16), rimMat); boss.position.z = 0.05; g.add(boss);
  const [hc, hx] = canvas(256, 256); const gr = hx.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, 'rgba(255,205,120,.75)'); gr.addColorStop(0.36, 'rgba(255,170,80,.26)'); gr.addColorStop(0.6, 'rgba(255,160,70,.07)'); gr.addColorStop(1, 'rgba(255,150,60,0)'); hx.fillStyle = gr; hx.fillRect(0, 0, 256, 256);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map: tex(hc), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); halo.position.z = -0.1; g.add(halo);
  return { g, dialMat, hour, minute, halo, soft };
}

// ---------- grapes ----------
function grapeGeometry(low) {
  const g = new THREE.SphereGeometry(0.165, low ? 30 : 48, low ? 22 : 36), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.018 * Math.sin(Math.atan2(z, x) * 3 + 1) * (1 - Math.abs(y) / 0.17), top = Math.max(0, y / 0.165 - 0.86); p.setXYZ(i, x * k, y * 1.12 - top * 0.12, z * k); }
  g.computeVertexNormals(); return g;
}
// the bit of stalk that stays on: a woody collar, then a thin bend that somebody snapped
function stalkGeometry() {
  const g = new THREE.LatheGeometry([[0, -0.012], [0.024, -0.01], [0.028, 0.003], [0.018, 0.014], [0.0095, 0.03], [0.0085, 0.085], [0.0115, 0.095], [0, 0.098]].map((p) => new THREE.Vector2(...p)), 12), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = Math.max(0, y) / 0.1, w = 1 + 0.12 * Math.sin(Math.atan2(p.getZ(i), p.getX(i)) * 5); p.setXYZ(i, p.getX(i) * w + t * t * 0.028, y, p.getZ(i) * w); }
  g.computeVertexNormals(); return g;
}
function raisinGeometry() {
  const g = new THREE.SphereGeometry(0.165, 72, 54), p = g.attributes.position, v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const w = Math.sin(v.x * 9 + Math.sin(v.y * 7) * 2.2) * Math.cos(v.y * 8 + Math.sin(v.z * 9) * 2) + 0.5 * Math.sin(v.z * 17 + v.x * 11);
    v.multiplyScalar(0.108 + 0.016 * w); p.setXYZ(i, v.x * 1.1, v.y * 0.8, v.z);
  }
  g.computeVertexNormals(); return g;
}
const NOISE = /* glsl */`
  float gh(vec3 p) { p = fract(p * 0.3183 + vec3(0.11, 0.17, 0.13)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float gn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(gh(i), gh(i + vec3(1,0,0)), f.x), mix(gh(i + vec3(0,1,0)), gh(i + vec3(1,1,0)), f.x), f.y), mix(mix(gh(i + vec3(0,0,1)), gh(i + vec3(1,0,1)), f.x), mix(gh(i + vec3(0,1,1)), gh(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
// A white grape: thin waxy skin, veins and freckles on it, and flesh clear enough to show the pips.
export function grapeMaterial(seed = 0, colour = 0xa3b03a) {
  const m = new THREE.MeshPhysicalMaterial({ color: colour, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.13 });
  m.customProgramCacheKey = () => 'grape';
  m.onBeforeCompile = (s) => {
    s.uniforms.uSeed = { value: seed };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO, vE;').replace('#include <project_vertex>', '#include <project_vertex>\nvO = position / 0.165; vE = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz / 0.165;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSeed; varying vec3 vO, vE;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 gp = vO + uSeed * 7.3; float blotch = gn(gp * 1.5), fine = gn(gp * 9.0), wax = smoothstep(0.42, 0.78, gn(gp * 2.3 + 4.0) * 0.7 + fine * 0.3);
        float lon = atan(vO.z, vO.x), vein = pow(0.5 + 0.5 * cos(lon * 11.0 + gn(gp * 3.0) * 5.0), 14.0) * (1.0 - smoothstep(0.75, 1.05, abs(vO.y)));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.32, 1.0, 0.62), smoothstep(0.45, 0.85, blotch) * 0.75);
        diffuseColor.rgb *= 1.0 + vein * 0.16; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.66, 0.42), wax * 0.24);
        float freckle = smoothstep(0.80, 0.90, gn(gp * 21.0)) * (0.35 + 0.65 * blotch); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.17, 0.05), freckle * 0.42);
        float navel = smoothstep(0.17, 0.05, length(vO.xz) + 0.03 * fine) * step(vO.y, 0.0), collar = smoothstep(0.42, 0.16, length(vO.xz)) * step(0.0, vO.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.12, 0.07, 0.03), navel * 0.85); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.40, 0.12), collar * 0.5);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.62, wax * 0.75);')
      .replace('#include <clearcoat_pars_fragment>', '#include <clearcoat_pars_fragment>')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // light travelling through the flesh, stopped by two pips; it comes from the lamps behind
        vec3 gd = normalize(vO - vE); float pip = 0.0;
        for (int k = 0; k < 2; k++) { float sgn = float(k) * 2.0 - 1.0; vec3 c = vec3(0.17 * sgn, 0.02, 0.10 * sgn), q = vO - c; q.y *= 0.5; vec3 dd = gd; dd.y *= 0.5; float tt = clamp(-dot(q, dd) / dot(dd, dd), 0.0, 3.0); pip = max(pip, smoothstep(0.24, 0.07, length(q + dd * tt))); }
        float gnv = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0); vec3 back = normalize((viewMatrix * vec4(-0.62, 0.42, -0.62, 0.0)).xyz);
        float thru = 0.45 + 0.55 * clamp(dot(normalize(vNormal), -back) * 0.5 + 0.5, 0.0, 1.0), side = pow(1.0 - gnv, 1.6);
        totalEmissiveRadiance += (vec3(0.50, 0.50, 0.075) * side * 0.5 + vec3(0.36, 0.37, 0.045) * thru * (0.25 + 0.75 * gnv) * (1.0 - 0.42 * pip) * 0.36) * (0.8 + 0.4 * blotch) * (1.0 - 0.8 * navel) * (1.0 - 0.3 * wax);`);
  };
  return m;
}

// ---------- fireworks ----------
function fireworks() {
  const BURSTS = 24, SPARKS = 150, TRAIL = 6, PER = SPARKS * TRAIL, n = BURSTS * PER;
  const g = new THREE.BufferGeometry();
  const o = new Float32Array(n * 3), v = new Float32Array(n * 3), c = new Float32Array(n * 3), b = new Float32Array(n * 2).fill(-99), lag = new Float32Array(n); for (let i = 0; i < n; i++) lag[i] = i % TRAIL; g.setAttribute('aL', new THREE.BufferAttribute(lag, 1));
  g.setAttribute('position', new THREE.BufferAttribute(o, 3)); g.setAttribute('aV', new THREE.BufferAttribute(v, 3)); g.setAttribute('aC', new THREE.BufferAttribute(c, 3)); g.setAttribute('aB', new THREE.BufferAttribute(b, 2));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uPx: { value: 1 } },
    vertexShader: `attribute vec3 aV, aC; attribute vec2 aB; attribute float aL; uniform float uT, uPx; varying vec3 vC; varying float vA;
      void main(){ float t = uT - aB.x - aL * 0.045, life = aB.y; float k = clamp(t / life, 0.0, 1.0);
        float d = (1.0 - exp(-2.1 * t)) / 2.1; vec3 p = position + aV * d + vec3(0.0, -0.42, 0.0) * t * t;
        float tw = 0.65 + 0.35 * sin(t * 34.0 + position.x * 91.0 + aV.x * 40.0);
        vA = (t < 0.0 || t > life) ? 0.0 : pow(1.0 - k, 1.4) * mix(1.0, tw, smoothstep(0.35, 0.7, k)) * (1.0 - aL / 7.0);
        vC = mix(aC * 2.2 + vec3(0.8), aC * 1.7, smoothstep(0.0, 0.18, k));
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = vA <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
        gl_PointSize = uPx * (1.0 + 1.5 * (1.0 - k)) * (1.0 - aL * 0.09) * 105.0 / -mv.z; }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 1.8); gl_FragColor = vec4(vC * a * vA, 1.0); }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; let next = 0;
  return {
    pts, m,
    burst(p, color, t, size = 1, shape = 'ball') {
      const k = next; next = (next + 1) % BURSTS; const c2 = new THREE.Color(color), w = new THREE.Color(0xffe6b0);
      for (let i = 0; i < SPARKS; i++) {
        const a = Math.random() * 6.283, z = Math.random() * 2 - 1, r = Math.sqrt(1 - z * z); let sp = size * (4.1 + Math.random() * 0.8);
        let x = r * Math.cos(a), y = z, zz = r * Math.sin(a);
        if (shape === 'ring') { x = Math.cos(a); y = Math.sin(a) * 0.95; zz = Math.sin(a) * 0.25; }
        if (shape === 'grapes') { const u = i % 10, row = u < 4 ? 0 : u < 7 ? 1 : u < 9 ? 2 : 3, inr = u - [0, 4, 7, 9][row], cnt = 4 - row; x = (inr - (cnt - 1) / 2) * 0.46 + x * 0.2; y = 0.6 - row * 0.42 + y * 0.2; zz *= 0.2; sp = size * 3.4; }
        if (i % 9 === 0) sp *= 0.45;
        const life = 1.7 + Math.random() * 1.1, col = i % 4 === 0 ? w : c2;
        for (let j = 0; j < TRAIL; j++) { const q = k * PER + i * TRAIL + j; o.set([p.x, p.y, p.z], q * 3); v.set([x * sp, y * sp, zz * sp], q * 3); c.set([col.r, col.g, col.b], q * 3); b.set([t, life], q * 2); }
      }
      for (const a of ['position', 'aV', 'aC', 'aB']) g.attributes[a].needsUpdate = true;
    },
  };
}

// ---------- the cat ----------
function catArm(fur, low) {
  const g = new THREE.Group();
  const black = [0.035, 0.032, 0.045], white = [0.93, 0.86, 0.76], shells = low ? 10 : 22, down = V(0, -0.5, 0);
  const coat = (o) => ({ shells, length: () => 0.13, repeat: new THREE.Vector2(6, 4), gravity: down, ...o });
  const arm = furry(new THREE.CapsuleGeometry(0.29, 6, 14, 40, 24), fur, coat({ colour: (v) => (v.y > 2.35 + Math.sin(v.x * 14 + v.z * 9) * 0.1 ? white : black), repeat: new THREE.Vector2(5, 14) })); arm.rotation.z = Math.PI / 2; arm.position.x = 3.1; g.add(arm);
  const paw = furry(new THREE.SphereGeometry(0.36, 34, 26).scale(1.2, 0.82, 1), fur, coat({ colour: () => white })); g.add(paw);
  for (let i = 0; i < 4; i++) { const t = furry(new THREE.SphereGeometry(0.14, 22, 18).scale(1.15, 0.95, 0.9), fur, coat({ colour: () => white, length: () => 0.07, repeat: new THREE.Vector2(3, 2) })), a = (i - 1.5) * 0.42; t.position.set(-0.32 * Math.cos(a) - 0.05, -0.04, Math.sin(a) * 0.4); g.add(t); }
  g.position.set(9, -0.9, 1.9);
  return g;
}

export function createStage(scene, quality, fur, mirror) {
  // backdrop
  const back = new THREE.Mesh(new THREE.PlaneGeometry(46, 23), new THREE.MeshBasicMaterial({ map: paintSquare(), color: 0xb4b4c4 }));
  back.position.set(0, 2.1, -14); scene.add(back);
  const ck = clock(); ck.g.position.set(0.02, 4.95, -13.5); ck.g.scale.setScalar(1.55); scene.add(ck.g);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.36, 36, 26), new THREE.MeshStandardMaterial({ color: 0xffc044, metalness: 0.9, roughness: 0.22, emissive: 0x8a4e08 })); ball.position.set(0.02, 11.4, -13.6); scene.add(ball);

  // table
  const table = new THREE.Group(); table.position.y = TABLE_Y; scene.add(table);
  const top = linen(mulberry(5), quality.low); top.rotation.x = -Math.PI / 2; top.position.set(0, 0, 3.9); top.receiveShadow = true; table.add(top);
  const shade = (x, z, a, b, spread, opacity, parent = table, y = 0.004) => { const m = contactShade(THREE, { point: [x, y, z], radii: [a, b], spread, opacity }); m.material.color.set(0x1c0d10); parent.add(m); return m; };
  shade(0, -0.08, 0.98, 0.88, 0.7, 0.85);
  // tray
  const silver = reflecting(finish(THREE, { kind: 'metal', color: 0xe4e2dd, tile: [5, 1], roughness: 0.2, wear: 0.45, bump: 0.7, size: quality.low ? 256 : 512, seed: 6 }), mirror);
  const profile = [[0.001, 0.03], [1.0, 0.03], [1.86, 0.03], [1.95, 0.036], [2.04, 0.062], [2.1, 0.098], [2.125, 0.108], [2.15, 0.112], [2.175, 0.106], [2.18, 0.094], [2.165, 0.084], [2.12, 0.07], [2.03, 0.02], [1.9, 0.0], [0.001, 0.0]].reverse().map((p) => new THREE.Vector2(p[0], p[1]));
  const tray = new THREE.Mesh(new THREE.LatheGeometry(profile, 128), silver); tray.scale.set(1.16, 1, 0.26); tray.position.set(0, 0.01, 2.02); tray.castShadow = tray.receiveShadow = true; table.add(tray);
  const trayShade = shade(0, 0, 1.9, 1.7, 0.42, 0.8, tray, -0.005);
  // glass of cava
  const curve = (pts, n) => new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))).getPoints(n);
  const glass = new THREE.Group(); glass.position.set(2.15, 0, 0.75); glass.scale.setScalar(1.15); table.add(glass);
  const gm = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, roughness: 0.03, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false });
  gm.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float gf = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.4); diffuseColor.a = mix(0.07, 0.8, gf); outgoingLight *= mix(1.6, 1.0, gf);\n#include <opaque_fragment>'); };
  glass.add(new THREE.Mesh(new THREE.LatheGeometry(curve([[0.3, 0], [0.295, 0.012], [0.16, 0.03], [0.05, 0.06], [0.027, 0.13], [0.024, 0.34], [0.028, 0.52], [0.062, 0.63], [0.13, 0.78], [0.178, 0.98], [0.194, 1.2], [0.186, 1.42], [0.168, 1.62], [0.163, 1.628], [0.158, 1.62]], 72), 64), gm));
  const wine = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0, 0.62), ...curve([[0.03, 0.625], [0.055, 0.645], [0.12, 0.79], [0.167, 0.98], [0.183, 1.2], [0.178, 1.36]], 30), new THREE.Vector2(0, 1.36)], 48), new THREE.MeshPhysicalMaterial({ color: 0xf6c65a, transparent: true, opacity: 0.62, roughness: 0.1, emissive: 0x7a4b05, emissiveIntensity: 0.7 }));
  wine.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float wf = 1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))); outgoingLight *= mix(1.15, 0.42, smoothstep(0.35, 0.95, wf)); diffuseColor.a = mix(0.5, 0.9, wf);\n#include <opaque_fragment>'); }; glass.add(wine);
  const foam = new THREE.Mesh(new THREE.TorusGeometry(0.166, 0.009, 8, 40), new THREE.MeshStandardMaterial({ color: 0xfff0cf, roughness: 0.6, transparent: true, opacity: 0.8 })); foam.rotation.x = Math.PI / 2; foam.position.y = 1.36; glass.add(foam); shade(0, 0, 0.27, 0.27, 0.16, 0.62, glass);
  const dark = shadowOnly(new THREE.LatheGeometry([[0.29, 0.01], [0.04, 0.05], [0.032, 0.55], [0.12, 0.78], [0.17, 1.0], [0.18, 1.36], [0, 1.36]].map((p) => new THREE.Vector2(...p)), 20)); glass.add(dark);
  const bub = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0065, 6, 5), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }), 34); glass.add(bub);
  const bubs = Array.from({ length: 34 }, (_, i) => ({ a: (i % 5) * 1.33 + (Math.random() - 0.5) * 0.12, r: 0.03 + (i % 5) * 0.022, y: Math.random(), s: 0.3 + (i % 5) * 0.06 }));

  // grapes
  const gg = grapeGeometry(quality.low), rg = raisinGeometry(), rm = new THREE.MeshPhysicalMaterial({ color: 0x3b1a1c, roughness: 0.58, sheen: 0.5, sheenColor: new THREE.Color(0x8a6a70), sheenRoughness: 0.6 });
  const skins = [0xa3b03a, 0xadb142, 0x97ab37, 0xb3ad45, 0x9eb340, 0xa9aa3b].map((c, i) => grapeMaterial(i + 1, c));
  const stem = stalkGeometry(), stemM = new THREE.MeshStandardMaterial({ color: 0x8c8240, roughness: 0.9 }), rnd = mulberry(29);
  const grapes = Array.from({ length: 12 }, (_, i) => {
    const u = (i - 5.5) / 5.5, g = new THREE.Group(), m = new THREE.Mesh(gg, skins[i % 6]), s = new THREE.Mesh(stem, stemM), lean = (rnd() - 0.5) * 1.5, nod = (rnd() - 0.5) * 0.7, k = 0.9 + rnd() * 0.17;
    // how high the middle sits when it leans over and still touches the tray
    const c = Math.cos(Math.hypot(lean, nod)), rest = TRAY_Y + k * 0.165 * Math.sqrt(1 + (1.12 * 1.12 - 1) * c * c) - 0.002, home = V(u * 2.02, rest, 1.97 + (1 - u * u) * 0.1);
    m.scale.setScalar(k); s.position.y = 0.176 * k; s.scale.setScalar(0.85 + rnd() * 0.4); m.castShadow = m.receiveShadow = s.castShadow = true; g.add(m, s); g.position.copy(home); g.rotation.set(nod, i * 1.3, lean, 'ZXY'); scene.add(g);
    const foot = shade(0, 0, 0.06, 0.055, 0.13, 0.95, scene, 0);
    return { i, g, m, s, home, rest, foot, skin: skins[i % 6], rot: g.rotation.clone(), state: 'plate', t: 0, raisin: false, vel: V(0, 0, 0) };
  });
  const setRaisin = (q, on) => { q.raisin = on; q.m.geometry = on ? rg : gg; q.m.material = on ? rm : q.skin; q.s.visible = !on; };

  const fw = fireworks(); scene.add(fw.pts);
  const cat = catArm(fur, quality.low); scene.add(cat);

  // confetti
  const CN = quality.low ? 160 : 380, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 0.045), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.35, metalness: 0.3 }), CN);
  const cs = Array.from({ length: CN }, () => ({ p: V((Math.random() - 0.5) * 11, 4 + Math.random() * 8, (Math.random() - 0.5) * 6 + 0.5), r: Math.random() * 6, s: 0.5 + Math.random(), f: Math.random() * 6 }));
  const pal = [0xffc845, 0xe3344e, 0x9dbb35, 0xfff3dc, 0x5aa8ff].map((h) => new THREE.Color(h)); cs.forEach((_, i) => conf.setColorAt(i, pal[i % 5])); conf.visible = false; conf.frustumCulled = false; scene.add(conf);

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), one = V(1, 1, 1), tv = V(0, 0, 0);
  let pulse = 0;
  return {
    back, ck, ball, grapes, setRaisin, fw, cat, conf, table, tray, glass, unseen: [back, ck.g, ball, table, ...grapes.map((q) => q.foot)],
    pulse() { pulse = 1; },
    update(dt, t) {
      pulse = Math.max(0, pulse - dt * 1.1);
      ck.dialMat.color.setScalar(0.92 + pulse * 0.65); ck.halo.material.opacity = 0.55 + pulse * 0.45; ck.halo.scale.setScalar(1 + pulse * 0.35);
      fw.m.uniforms.uT.value = t; ck.soft.value += ((table.visible ? 0.5 : 0) - ck.soft.value) * Math.min(1, dt * 3);
      for (const q of grapes) { const up = q.g.position.y - q.rest; q.foot.visible = table.visible && q.g.visible && up < 0.3 && up > -0.05 && Math.abs(q.g.position.z - q.home.z) < 0.4; q.foot.position.set(q.g.position.x, TRAY_Y + 0.004, q.g.position.z); q.foot.material.opacity = 0.95 * Math.max(0, 1 - up * 4); }
      bubs.forEach((b, i) => { b.y += b.s * dt; if (b.y > 1) b.y = 0; tv.set(Math.cos(b.a) * b.r * (0.4 + b.y), 0.66 + b.y * 0.7, Math.sin(b.a) * b.r * (0.4 + b.y)); M.makeTranslation(tv.x, tv.y, tv.z); bub.setMatrixAt(i, M); }); bub.instanceMatrix.needsUpdate = true;
      if (conf.visible) { cs.forEach((c, i) => { c.p.y -= dt * (0.55 + c.s * 0.35); c.p.x += Math.sin(t * 1.3 + c.f) * dt * 0.35; if (c.p.y < -1.3) c.p.y += 8.5; E.set(t * 2.2 * c.s + c.r, t * 1.6 + c.f, c.r); Q.setFromEuler(E); M.compose(c.p, Q, one); conf.setMatrixAt(i, M); }); conf.instanceMatrix.needsUpdate = true; }
    },
  };
}
