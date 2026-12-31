import * as THREE from 'three';
import { mulberry, furry } from './hamster.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

// ---------- backdrop: a clock-tower square on New Year's Eve, painted then thrown out of focus ----------
function paintSquare() {
  const W = 2048, H = 1024, [c, x] = canvas(W, H), r = mulberry(11);
  const sky = x.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#070b26'); sky.addColorStop(0.5, '#1a1f4e'); sky.addColorStop(0.8, '#4a2f56'); sky.addColorStop(1, '#6b3b3d');
  x.fillStyle = sky; x.fillRect(0, 0, W, H);
  const glow = (gx, gy, gr, col) => { const g = x.createRadialGradient(gx, gy, 0, gx, gy, gr); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(gx - gr, gy - gr, gr * 2, gr * 2); };
  glow(W / 2, 700, 900, 'rgba(255,150,60,.42)');
  const facade = (fx, fy, fw, fh, a, b, cols, rows, lit) => {
    const g = x.createLinearGradient(0, fy, 0, fy + fh); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(fx, fy, fw, fh);
    x.fillStyle = 'rgba(255,226,180,.5)'; x.fillRect(fx - 8, fy - 12, fw + 16, 14);
    for (let j = 0; j < rows; j++) {
      x.fillStyle = 'rgba(255,214,160,.2)'; x.fillRect(fx, fy + (j + 1) * fh / rows - 5, fw, 5);
      for (let i = 0; i < cols; i++) {
        const w = fw / cols * 0.42, h = fh / rows * 0.56, wx = fx + (i + 0.5) * fw / cols - w / 2, wy = fy + (j + 0.24) * fh / rows, on = r() < lit;
        x.fillStyle = 'rgba(255,230,190,.28)'; x.fillRect(wx - 5, wy - 6, w + 10, h + 9);
        x.fillStyle = on ? (r() < 0.75 ? '#ffd68a' : '#ffefc9') : '#1b1730'; x.fillRect(wx, wy, w, h);
        x.fillStyle = 'rgba(30,12,8,.6)'; x.fillRect(wx + w / 2 - 1.5, wy, 3, h);
      }
    }
  };
  facade(-20, 470, 420, 420, '#5f3a3c', '#93533e', 7, 4, 0.45); facade(1650, 440, 430, 450, '#54354a', '#8a4d43', 7, 4, 0.5);
  facade(400, 560, 1250, 330, '#8d4a3a', '#c9774a', 17, 3, 0.62);
  facade(880, 330, 290, 240, '#a4603f', '#cf8450', 3, 1, 0);
  x.fillStyle = '#b87146'; x.beginPath(); x.moveTo(870, 330); x.lineTo(1025, 205); x.lineTo(1180, 330); x.fill();
  x.fillStyle = '#7e4a3c'; x.fillRect(972, 120, 106, 100); x.strokeStyle = '#e8bd7c'; x.lineWidth = 5;
  x.beginPath(); x.moveTo(985, 122); x.lineTo(1025, 40); x.lineTo(1065, 122); x.stroke(); x.beginPath(); x.moveTo(1025, 10); x.lineTo(1025, 120); x.stroke();
  // crowd
  for (let row = 0; row < 4; row++) for (let i = 0; i < 120; i++) {
    const px = r() * W, py = 865 + row * 42 + r() * 14, s = 15 + row * 5;
    x.fillStyle = `hsl(${250 + r() * 90},${25 + r() * 25}%,${12 + r() * 13 - row * 2}%)`;
    x.beginPath(); x.arc(px, py, s, 0, 7); x.fill(); x.fillRect(px - s * 1.4, py + s * 0.7, s * 2.8, 90);
    if (r() < 0.3) { x.fillStyle = r() < 0.6 ? '#ffe3a0' : '#bfe0ff'; x.fillRect(px + s * 0.8, py - s * 1.8, 8, 14); }
    if (r() < 0.12) { x.fillStyle = ['#e8364f', '#f2c14b', '#66b7ff'][r() * 3 | 0]; x.beginPath(); x.moveTo(px - 9, py - s); x.lineTo(px, py - s - 32); x.lineTo(px + 9, py - s); x.fill(); }
  }
  const [b, y] = canvas(W, H); y.filter = 'blur(6px)'; y.drawImage(c, 0, 0); y.filter = 'none';
  // out-of-focus lights
  y.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 150; i++) {
    const px = r() * W, py = 500 + Math.pow(r(), 0.8) * 480, s = 8 + r() * 24, a = 0.06 + r() * 0.22, h = [38, 32, 45, 210, 350, 28][r() * 6 | 0];
    const g = y.createRadialGradient(px, py, s * 0.55, px, py, s); g.addColorStop(0, `hsla(${h},95%,66%,${a})`); g.addColorStop(0.85, `hsla(${h},95%,74%,${a * 1.35})`); g.addColorStop(1, `hsla(${h},95%,70%,0)`);
    y.fillStyle = g; y.beginPath(); y.arc(px, py, s, 0, 7); y.fill();
  }
  // strings of bulbs
  for (let k = 0; k < 5; k++) for (let i = 0; i <= 40; i++) {
    const t = i / 40, px = t * W, py = 300 + k * 46 + Math.sin(t * Math.PI * (2 + k % 2)) * 60 + Math.sin(k * 9) * 40;
    if (px > 840 && px < 1210) continue;
    const g = y.createRadialGradient(px, py, 0, px, py, 11); g.addColorStop(0, 'rgba(255,214,140,.75)'); g.addColorStop(1, 'rgba(255,170,70,0)'); y.fillStyle = g; y.fillRect(px - 11, py - 11, 22, 22);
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
  return tex(c);
}

function clock() {
  const g = new THREE.Group();
  const dialMat = new THREE.MeshBasicMaterial({ map: paintDial(), color: new THREE.Color(1, 1, 1) });
  const dial = new THREE.Mesh(new THREE.CircleGeometry(1, 72), dialMat); g.add(dial);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xb08a4a, metalness: 0.85, roughness: 0.32 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.03, 0.07, 18, 90), rimMat); g.add(rim);
  const hm = new THREE.MeshStandardMaterial({ color: 0x140a08, roughness: 0.5 });
  const hand = (l, w) => { const s = new THREE.Shape(); s.moveTo(-w * 0.5, -0.16); s.lineTo(w * 0.5, -0.16); s.lineTo(w, l * 0.62); s.lineTo(0, l); s.lineTo(-w, l * 0.62); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: false }), hm); m.position.z = 0.02; g.add(m); return m; };
  const hour = hand(0.5, 0.055), minute = hand(0.76, 0.036); minute.position.z = 0.045;
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 16), rimMat); boss.position.z = 0.05; g.add(boss);
  const [hc, hx] = canvas(256, 256); const gr = hx.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, 'rgba(255,205,120,.75)'); gr.addColorStop(0.45, 'rgba(255,170,80,.24)'); gr.addColorStop(1, 'rgba(255,150,60,0)'); hx.fillStyle = gr; hx.fillRect(0, 0, 256, 256);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map: tex(hc), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); halo.position.z = -0.1; g.add(halo);
  return { g, dialMat, hour, minute, halo };
}

// ---------- grapes ----------
function grapeGeometry() { const g = new THREE.SphereGeometry(0.165, 40, 30); g.scale(1, 1.12, 1); return g; }
function raisinGeometry() {
  const g = new THREE.SphereGeometry(0.165, 72, 54), p = g.attributes.position, v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const w = Math.sin(v.x * 9 + Math.sin(v.y * 7) * 2.2) * Math.cos(v.y * 8 + Math.sin(v.z * 9) * 2) + 0.5 * Math.sin(v.z * 17 + v.x * 11);
    v.multiplyScalar(0.108 + 0.016 * w); p.setXYZ(i, v.x * 1.1, v.y * 0.8, v.z);
  }
  g.computeVertexNormals(); return g;
}
export function grapeMaterial() {
  const m = new THREE.MeshPhysicalMaterial({ color: 0x9dbb35, roughness: 0.2, clearcoat: 0.7, clearcoatRoughness: 0.12, envMapIntensity: 0.9 });
  m.onBeforeCompile = (s) => {
    // light travelling through the flesh: bright, yellow edges and a paler core
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float gnv = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0);
      totalEmissiveRadiance += vec3(0.50, 0.62, 0.10) * pow(1.0 - gnv, 1.7) * 0.85 + vec3(0.22, 0.27, 0.04) * pow(gnv, 3.0) * 0.55;`);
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

export function createStage(scene, quality, fur) {
  // backdrop
  const back = new THREE.Mesh(new THREE.PlaneGeometry(46, 23), new THREE.MeshBasicMaterial({ map: paintSquare(), color: 0xb4b4c4 }));
  back.position.set(0, 2.1, -14); scene.add(back);
  const ck = clock(); ck.g.position.set(0.02, 4.95, -13.5); ck.g.scale.setScalar(1.55); scene.add(ck.g);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.36, 36, 26), new THREE.MeshStandardMaterial({ color: 0xffc044, metalness: 0.9, roughness: 0.22, emissive: 0x8a4e08 })); ball.position.set(0.02, 11.4, -13.6); scene.add(ball);

  // table
  const table = new THREE.Group(); table.position.y = -1.32; scene.add(table);
  const [tc, tx] = canvas(1024, 1024); tx.fillStyle = '#efe6da'; tx.fillRect(0, 0, 1024, 1024);
  { const r = mulberry(5); tx.globalAlpha = 0.05; for (let i = 0; i < 1024; i += 3) { tx.fillStyle = r() < 0.5 ? '#8a7864' : '#fff'; tx.fillRect(i, 0, 1.5, 1024); tx.fillRect(0, i, 1024, 1.5); } tx.globalAlpha = 1;
    for (let i = 0; i < 7; i++) { const g = tx.createLinearGradient(i * 150, 0, i * 150 + 90, 40); g.addColorStop(0, 'rgba(90,60,40,0)'); g.addColorStop(0.5, 'rgba(90,60,40,.08)'); g.addColorStop(1, 'rgba(90,60,40,0)'); tx.fillStyle = g; tx.fillRect(0, 0, 1024, 1024); } }
  const cloth = new THREE.MeshStandardMaterial({ map: tex(tc), roughness: 0.92 });
  const top = new THREE.Mesh(new THREE.PlaneGeometry(22, 12), cloth); top.rotation.x = -Math.PI / 2; top.position.set(0, 0, 3.9); table.add(top);
  const shadowTex = (() => { const [c, x] = canvas(256, 256); const g = x.createRadialGradient(128, 128, 10, 128, 128, 126); g.addColorStop(0, 'rgba(30,12,18,.85)'); g.addColorStop(0.55, 'rgba(30,12,18,.42)'); g.addColorStop(1, 'rgba(30,12,18,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return tex(c); })();
  const shade = (x, z, w, d, o = 1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: o, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.006 + Math.random() * 0.004, z); table.add(m); return m; };
  shade(0, 0.25, 4.6, 3.2);
  // tray
  const silver = new THREE.MeshPhysicalMaterial({ color: 0xd9dbe2, metalness: 1, roughness: 0.24 });
  const profile = [[0, 0.03], [1.9, 0.03], [2.02, 0.045], [2.12, 0.1], [2.17, 0.1], [2.15, 0.06], [2.04, 0.0], [0, 0.0]].map((p) => new THREE.Vector2(p[0], p[1]));
  const tray = new THREE.Mesh(new THREE.LatheGeometry(profile, 90), silver); tray.scale.set(1.16, 1, 0.26); tray.position.set(0, 0.01, 2.02); table.add(tray); shade(0, 2.05, 6, 1.7, 0.8);
  // glass of cava
  const glass = new THREE.Group(); glass.position.set(2.15, 0, 0.75); glass.scale.setScalar(1.15); table.add(glass);
  const gm = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, roughness: 0.03, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 2 });
  glass.add(new THREE.Mesh(new THREE.LatheGeometry([[0.3, 0], [0.29, 0.02], [0.04, 0.05], [0.028, 0.1], [0.028, 0.55], [0.06, 0.62], [0.17, 0.85], [0.2, 1.2], [0.17, 1.62]].map((p) => new THREE.Vector2(...p)), 48), gm));
  const wine = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.63], [0.055, 0.64], [0.155, 0.86], [0.183, 1.2], [0.176, 1.36], [0, 1.36]].map((p) => new THREE.Vector2(...p)), 40), new THREE.MeshPhysicalMaterial({ color: 0xf6c65a, transparent: true, opacity: 0.62, roughness: 0.1, emissive: 0x7a4b05, emissiveIntensity: 0.7 })); glass.add(wine); shade(2.15, 0.8, 1, 0.8, 0.7);
  const bub = new THREE.InstancedMesh(new THREE.SphereGeometry(0.009, 6, 5), new THREE.MeshBasicMaterial({ color: 0xfff3c4 }), 34); glass.add(bub);
  const bubs = Array.from({ length: 34 }, () => ({ a: Math.random() * 6.3, r: Math.random() * 0.11, y: Math.random(), s: 0.25 + Math.random() * 0.4 }));

  // grapes
  const gg = grapeGeometry(), rg = raisinGeometry(), gm1 = grapeMaterial(), rm = new THREE.MeshStandardMaterial({ color: 0x3b1a1c, roughness: 0.62 });
  const stem = new THREE.CylinderGeometry(0.013, 0.02, 0.07, 8), stemM = new THREE.MeshStandardMaterial({ color: 0x6d5a26, roughness: 0.9 });
  const grapes = Array.from({ length: 12 }, (_, i) => {
    const u = (i - 5.5) / 5.5, home = V(u * 2.02, -1.12, 2.1 + (1 - u * u) * 0.12), g = new THREE.Group(), m = new THREE.Mesh(gg, gm1), s = new THREE.Mesh(stem, stemM);
    s.position.y = 0.2; g.add(m, s); g.position.copy(home); g.rotation.set((i * 1.7) % 0.5 - 0.25, i, (i * 2.3) % 0.6 - 0.3); scene.add(g);
    return { i, g, m, s, home, rot: g.rotation.clone(), state: 'plate', t: 0, raisin: false, vel: V(0, 0, 0) };
  });
  const setRaisin = (q, on) => { q.raisin = on; q.m.geometry = on ? rg : gg; q.m.material = on ? rm : gm1; q.s.visible = !on; };

  const fw = fireworks(); scene.add(fw.pts);
  const cat = catArm(fur, quality.low); scene.add(cat);

  // confetti
  const CN = quality.low ? 160 : 380, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 0.045), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.35, metalness: 0.3 }), CN);
  const cs = Array.from({ length: CN }, () => ({ p: V((Math.random() - 0.5) * 11, 4 + Math.random() * 8, (Math.random() - 0.5) * 6 + 0.5), r: Math.random() * 6, s: 0.5 + Math.random(), f: Math.random() * 6 }));
  const pal = [0xffc845, 0xe3344e, 0x9dbb35, 0xfff3dc, 0x5aa8ff].map((h) => new THREE.Color(h)); cs.forEach((_, i) => conf.setColorAt(i, pal[i % 5])); conf.visible = false; conf.frustumCulled = false; scene.add(conf);

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), one = V(1, 1, 1), tv = V(0, 0, 0);
  let pulse = 0;
  return {
    back, ck, ball, grapes, setRaisin, fw, cat, conf, table, tray, glass,
    pulse() { pulse = 1; },
    update(dt, t) {
      pulse = Math.max(0, pulse - dt * 1.1);
      ck.dialMat.color.setScalar(0.92 + pulse * 0.65); ck.halo.material.opacity = 0.55 + pulse * 0.45; ck.halo.scale.setScalar(1 + pulse * 0.35);
      fw.m.uniforms.uT.value = t;
      bubs.forEach((b, i) => { b.y += b.s * dt; if (b.y > 1) b.y = 0; tv.set(Math.cos(b.a) * b.r * (0.4 + b.y), 0.66 + b.y * 0.7, Math.sin(b.a) * b.r * (0.4 + b.y)); M.makeTranslation(tv.x, tv.y, tv.z); bub.setMatrixAt(i, M); }); bub.instanceMatrix.needsUpdate = true;
      if (conf.visible) { cs.forEach((c, i) => { c.p.y -= dt * (0.55 + c.s * 0.35); c.p.x += Math.sin(t * 1.3 + c.f) * dt * 0.35; if (c.p.y < -1.3) c.p.y += 8.5; E.set(t * 2.2 * c.s + c.r, t * 1.6 + c.f, c.r); Q.setFromEuler(E); M.compose(c.p, Q, one); conf.setMatrixAt(i, M); }); conf.instanceMatrix.needsUpdate = true; }
    },
  };
}
