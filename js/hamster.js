import * as THREE from 'three';
import { shadowOnly, weave, pebbles, TABLE_Y } from './look.js';

// Paquito. His body is one closed surface traced from a few blended ellipsoids. The cheeks are
// deformed on the CPU every frame, and the fur is that same surface drawn many times (shells).

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- rest shape ----------
const PARTS = [
  // centre            radii               blend
  [0, -0.95, -0.12, 1.12, 1.05, 0.98, 0],
  [0, 0.45, 0.12, 0.9, 0.76, 0.8, 0.42],
  [-0.46, 0.14, 0.5, 0.42, 0.38, 0.4, 0.22],
  [0.46, 0.14, 0.5, 0.42, 0.38, 0.4, 0.22],
  [0, 0.2, 0.84, 0.3, 0.23, 0.26, 0.2],
];
function sdf(x, y, z) {
  let d = 1e9;
  for (const [cx, cy, cz, rx, ry, rz, k] of PARTS) {
    const px = x - cx, py = y - cy, pz = z - cz;
    const k0 = Math.hypot(px / rx, py / ry, pz / rz);
    const k1 = Math.hypot(px / (rx * rx), py / (ry * ry), pz / (rz * rz)) || 1e-6;
    const e = (k0 * (k0 - 1)) / k1;
    if (d > 1e8) { d = e; continue; }
    const h = Math.max(k - Math.abs(d - e), 0) / k;
    d = Math.min(d, e) - h * h * k * 0.25;
  }
  return d;
}
const ORIGIN = V(0, -0.1, 0.05);
export function surface(dx, dy, dz) {
  const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
  let t = 3.2;
  for (let i = 0; i < 90; i++) {
    const d = sdf(ORIGIN.x + dx * t, ORIGIN.y + dy * t, ORIGIN.z + dz * t);
    if (d < 0.0008) break;
    t -= d * 0.8;
    if (t < 0.05) break;
  }
  return V(ORIGIN.x + dx * t, ORIGIN.y + dy * t, ORIGIN.z + dz * t);
}

// He sits on the table: whatever would hang below the cloth is folded up into a wide, flat bottom.
const SEAT = TABLE_Y + 0.03, HIP = -0.6, LOWEST = -2.0;
function seated(y) {
  if (y >= HIP) return y;
  const t = Math.min(1, (HIP - y) / (HIP - LOWEST)), k = (HIP - LOWEST) / (HIP - SEAT);
  return HIP - (HIP - SEAT) * Math.min(1, k * t - (k - 1) * t * t);
}

// ---------- fur ----------
function strandTexture() {
  const S = 512, N = 74, data = new Uint8Array(S * S * 4), cell = S / N;
  const rnd = mulberry(7), px = [], py = [], ph = [], ps = [];
  for (let i = 0; i < N * N; i++) { px.push(rnd()); py.push(rnd()); ph.push(0.45 + 0.55 * Math.sqrt(rnd())); ps.push(rnd()); }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
    let best = 0, shade = 0.5;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const ix = (cx + i + N) % N, iy = (cy + j + N) % N, id = iy * N + ix;
      const ax = (cx + i + px[id]) * cell, ay = (cy + j + py[id]) * cell;
      const d = Math.hypot(x + 0.5 - ax, y + 0.5 - ay) / (cell * 0.78);
      const v = ph[id] * Math.max(0, 1 - d * d);
      if (v > best) { best = v; shade = ps[id]; }
    }
    const o = (y * S + x) * 4;
    data[o] = best * 255; data[o + 1] = shade * 255; data[o + 2] = 0; data[o + 3] = 255;
  }
  const t = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
export function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const FUR_VERT = /* glsl */`
  attribute float aShell; attribute vec3 aCol; attribute float aLen;
  uniform sampler2D uStrands; uniform vec2 uRepeat;
  uniform vec3 uGravity; uniform float uTime; uniform float uLenScale; uniform float uRuffle; uniform float uTable;
  varying float vH; varying vec3 vN; varying vec3 vView; varying vec3 vCol; varying vec2 vUv2; varying vec3 vW;
  void main() {
    float h = aShell; vH = h; vCol = aCol; vUv2 = uv;
    vec3 n = normalize(normal);
    vec4 cl = texture2D(uStrands, uv * uRepeat * 0.11);
    float len = aLen * uLenScale * (0.72 + 0.62 * cl.r);
    float sway = sin(uTime * 2.3 + position.y * 5.0 + position.x * 3.0) * 0.05
               + sin(uTime * 19.0 + position.y * 17.0 + position.x * 23.0) * uRuffle;
    vec3 comb = uGravity + vec3(sway + (cl.g - 0.5) * 1.1, 0.0, (cl.r - 0.4) * 0.5);
    comb -= n * dot(comb, n);
    vec3 p = position + n * len * h * (1.0 - 0.25 * h) + comb * len * h * h;
    vec4 w = modelMatrix * vec4(p, 1.0);
    w.y = max(w.y, uTable + 0.012 * h); // hair lies down on the cloth instead of growing through it
    vW = w.xyz;
    vN = normalize(mat3(modelMatrix) * n);
    vView = normalize(cameraPosition - w.xyz);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const FUR_FRAG = /* glsl */`
  precision highp float;
  uniform sampler2D uStrands; uniform vec2 uRepeat;
  uniform vec3 uKeyDir, uKeyCol, uRimDirA, uRimColA, uRimDirB, uRimColB, uAmb, uFlash;
  varying float vH; varying vec3 vN; varying vec3 vView; varying vec3 vCol; varying vec2 vUv2; varying vec3 vW;
  void main() {
    vec4 s = texture2D(uStrands, vUv2 * uRepeat);
    float cut = s.r - (vH * 0.96 + 0.02), cover = vH > 0.0 ? clamp(cut / max(fwidth(s.r), 0.02) + 0.5, 0.0, 1.0) : 1.0;
    if (cover < 0.06) discard;
    vec3 N = normalize(vN), Vv = normalize(vView);
    float nv = clamp(dot(N, Vv), 0.0, 1.0);
    float ao = mix(0.16, 1.1, pow(vH, 0.75));
    vec3 base = vCol * mix(0.68, 1.2, s.g);
    base = mix(base * vec3(0.86, 0.66, 0.56), base, smoothstep(0.0, 0.45, vH));
    float key = clamp((dot(N, uKeyDir) + 0.35) / 1.35, 0.0, 1.0);
    float edge = pow(1.0 - nv, 2.2);
    float ra = clamp(dot(N, uRimDirA) + 0.45, 0.0, 1.0), rb = clamp(dot(N, uRimDirB) + 0.45, 0.0, 1.0);
    vec3 H = normalize(uKeyDir + Vv);
    float spec = pow(clamp(dot(N, H), 0.0, 1.0), 18.0) * 0.10 * vH;
    vec3 sky = uAmb * (0.65 + 0.35 * N.y);
    vec3 c = base * ao * (uKeyCol * key + sky + uFlash * (0.5 + 0.5 * N.y));
    c += (uRimColA * ra + uRimColB * rb + uFlash * 0.8) * edge * (0.25 + 0.75 * vH) * mix(vec3(1.0), base, 0.45);
    c += spec * uKeyCol;
    gl_FragColor = vec4(c, cover);
  }`;

export function makeFurUniforms() {
  return {
    uStrands: { value: strandTexture() }, uRepeat: { value: new THREE.Vector2(8.5, 5) },
    uGravity: { value: V(0, -0.75, -0.25) }, uTime: { value: 0 }, uLenScale: { value: 1 }, uRuffle: { value: 0 }, uTable: { value: TABLE_Y + 0.006 },
    uKeyDir: { value: V(0.45, 0.55, 0.75).normalize() }, uKeyCol: { value: new THREE.Color(0.92, 0.8, 0.66) },
    uRimDirA: { value: V(-0.75, 0.45, -0.5).normalize() }, uRimColA: { value: new THREE.Color(1.5, 0.8, 0.28) },
    uRimDirB: { value: V(0.8, 0.3, -0.5).normalize() }, uRimColB: { value: new THREE.Color(0.22, 0.36, 1.0) },
    uAmb: { value: new THREE.Color(0.13, 0.14, 0.23) }, uFlash: { value: new THREE.Color(0, 0, 0) },
  };
}
function furMaterial(shared, repeat, gravity) {
  const uniforms = { ...shared };
  if (repeat) uniforms.uRepeat = { value: repeat };
  if (gravity) uniforms.uGravity = { value: gravity };
  return new THREE.ShaderMaterial({ vertexShader: FUR_VERT, fragmentShader: FUR_FRAG, uniforms, alphaToCoverage: true });
}
function toShells(geo, count) {
  const g = new THREE.InstancedBufferGeometry();
  g.index = geo.index;
  for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]);
  const h = new Float32Array(count);
  for (let i = 0; i < count; i++) h[i] = i / (count - 1);
  g.setAttribute('aShell', new THREE.InstancedBufferAttribute(h, 1));
  g.instanceCount = count;
  return g;
}

const GOLD = [0.8, 0.34, 0.085], CREAM = [0.93, 0.8, 0.64], DARK = [0.3, 0.14, 0.06], PINK = [0.95, 0.6, 0.55];
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function coat(p) {
  const ax = Math.abs(p.x);
  const w = p.z * 0.78 - (p.y - 0.12) * 0.95 - 0.06;
  let c = mix3(GOLD, CREAM, smooth(-0.02, 0.26, w));
  const stripe = smooth(0.1, 0.0, Math.abs(w + 0.03)) * smooth(0.55, 0.8, ax) * smooth(-0.45, -0.1, p.y) * smooth(0.75, 0.45, p.y);
  c = mix3(c, DARK, stripe * 0.75);
  c = mix3(c, DARK, smooth(0.34, 0.1, ax) * smooth(0.75, 1.15, p.y) * 0.4);
  const mouth = Math.hypot(p.x / 0.2, (p.y - 0.12) / 0.17, (p.z - 1.08) / 0.2);
  return mix3(c, PINK, smooth(1.2, 0.5, mouth) * 0.55);
}

// ---------- build ----------
// Any geometry can wear the same coat (the cat borrows it).
export function furry(geo, fur, { shells, colour, length, repeat, gravity }) {
  const p = geo.attributes.position, c = new Float32Array(p.count * 3), l = new Float32Array(p.count), v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(colour(v), i * 3); l[i] = length(v); }
  geo.setAttribute('aCol', new THREE.BufferAttribute(c, 3)); geo.setAttribute('aLen', new THREE.BufferAttribute(l, 1));
  const m = new THREE.Mesh(toShells(geo, shells), furMaterial(fur, repeat, gravity)); m.frustumCulled = false; return m;
}

export function createHamster(quality) {
  const seg = quality.low ? [104, 78] : [168, 124];
  const shells = quality.low ? 15 : 28;
  const fur = makeFurUniforms();
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const head = new THREE.Group(); body.add(head);
  const PIVOT = V(0, -0.35, 0); head.position.copy(PIVOT);
  const onHead = (o, p) => { o.position.copy(p).sub(PIVOT); head.add(o); return o; };

  // body surface
  const geo = new THREE.SphereGeometry(1, seg[0], seg[1]);
  const pos = geo.attributes.position, nor = geo.attributes.normal, n = pos.count;
  const rest = new Float32Array(n * 3), headW = new Float32Array(n), col = new Float32Array(n * 3), len = new Float32Array(n);
  const eyeL = surface(-0.5, 0.74, 0.98), eyeR = surface(0.5, 0.74, 0.98), nose = surface(0, 0.36, 1);
  for (let i = 0; i < n; i++) {
    const p = surface(pos.getX(i), pos.getY(i), pos.getZ(i));
    rest.set([p.x, seated(p.y), p.z], i * 3);
    headW[i] = smooth(-0.75, 0.15, p.y);
    col.set(coat(p), i * 3);
    let l = 0.23;
    l *= lerp(0.25, 1, smooth(0.12, 0.42, p.distanceTo(nose)));
    l *= lerp(0.3, 1, smooth(0.1, 0.32, Math.min(p.distanceTo(eyeL), p.distanceTo(eyeR))));
    l *= lerp(1.25, 1, smooth(-0.6, 0.1, p.y));
    len[i] = l;
  }
  // the sphere's back seam has duplicated vertices: average their normals
  const [W, H] = seg;
  geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aLen', new THREE.BufferAttribute(len, 1));
  pos.setUsage(THREE.DynamicDrawUsage); nor.setUsage(THREE.DynamicDrawUsage);
  const mesh = new THREE.Mesh(toShells(geo, shells), furMaterial(fur));
  mesh.frustumCulled = false; body.add(mesh, shadowOnly(geo));

  // ---------- face ----------
  const std = (o) => new THREE.MeshPhysicalMaterial(o);
  const black = std({ color: 0x0b0403, roughness: 0.05, clearcoat: 0.5, clearcoatRoughness: 0.02, envMapIntensity: 0.9 });
  const skin = pebbles(mulberry(8)); skin.repeat.set(3, 2);
  const ivory = std({ color: 0xfff0d4, roughness: 0.3, clearcoat: 0.5, emissive: 0x2c2215 });
  const white = std({ color: 0xfff6ea, roughness: 0.25, clearcoat: 0.6 });
  const pink = std({ color: 0xe98a84, roughness: 0.48, bumpMap: skin, bumpScale: 1.1, sheen: 0.5, sheenColor: new THREE.Color(0xffc9bd) });
  const glint = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.9, 2.7) });
  const eyes = [eyeL, eyeR].map((p, k) => {
    const g = onHead(new THREE.Group(), p);
    const out = V(k ? 0.36 : -0.36, 0.1, 1).normalize();
    g.quaternion.setFromUnitVectors(V(0, 0, 1), out);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 36, 28), white);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.176, 36, 28), black);
    const hi = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), glint); hi.position.set(0.06, 0.075, 0.15);
    const hi2 = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), glint); hi2.position.set(-0.055, -0.05, 0.165);
    const lidMat = std({ color: 0xb8662b, roughness: 0.95 });
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.192, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lidMat);
    const low = new THREE.Mesh(lid.geometry, std({ color: 0xe9c8a0, roughness: 0.95 }));
    g.add(ball, iris, hi, hi2, lid, low);
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.03, 12, 28, Math.PI), black); smile.position.set(0, -0.05, 0.13); smile.visible = false; g.add(smile);
    return { g, smile, open: [ball, iris, hi, hi2], ball, iris, lid, low, base: g.position.clone(), hi, hi2, k };
  });
  const browMat = std({ color: 0x4a220d, roughness: 1 });
  const brows = [-1, 1].map((s) => {
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.17, 6, 12), browMat);
    const p = surface(s * 0.47, 1.08, 0.9); p.z += 0.13; p.y += 0.03;
    onHead(m, p); m.userData = { s, base: m.position.clone() };
    return m;
  });
  const noseM = onHead(new THREE.Mesh(new THREE.SphereGeometry(0.085, 28, 20), pink), nose.clone().add(V(0, 0.0, 0.035)));
  noseM.scale.set(1.15, 0.78, 0.8);
  const lips = surface(0, 0.2, 1);
  const mouth = onHead(new THREE.Group(), lips.clone().add(V(0, -0.03, 0.0)));
  const hole = new THREE.Mesh(new THREE.SphereGeometry(0.15, 30, 22), std({ color: 0x3a0710, roughness: 0.55 }));
  hole.scale.set(1, 0.1, 0.45);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.095, 24, 16), std({ color: 0xd9525e, roughness: 0.35, clearcoat: 0.5 }));
  tongue.scale.set(1, 0.42, 0.6);
  const lipMat = std({ color: 0xc46a62, roughness: 0.7 });
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 10, 36), lipMat);
  const teeth = new THREE.Group();
  for (const s of [-1, 1]) {
    const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.075, 6, 14), ivory);
    t.scale.set(1, 1, 0.55); t.position.set(s * 0.034, -0.045, 0.075); teeth.add(t);
  }
  mouth.add(hole, tongue, lip, teeth);

  // whiskers
  const whiskers = [];
  const wm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 0.88, 0.8), transparent: true, opacity: 0.75 });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const a = (i - 2) * 0.17, L = 0.85 + (i % 2) * 0.15;
    const curve = new THREE.QuadraticBezierCurve3(V(0, 0, 0), V(s * L * 0.5, a * 0.5 + 0.06, 0.16), V(s * L, a * 1.15 - 0.06, -0.02));
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.0055, 5), wm);
    onHead(m, V(s * 0.17, 0.2 + a * 0.16, nose.z - 0.1)); m.userData = { s, i }; whiskers.push(m);
  }

  // ears
  const earGeo = new THREE.SphereGeometry(1, 40, 28);
  {
    const p = earGeo.attributes.position, c = new Float32Array(p.count * 3), l = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), front = smooth(-0.1, 0.5, z), inner = smooth(0.85, 0.45, Math.hypot(x, y));
      p.setXYZ(i, x * 0.3, y * 0.33 + (y < 0 ? 0.03 : 0), z * 0.09 - front * inner * 0.13 + 0.05 * x * x);
      c.set(mix3([0.72, 0.33, 0.1], PINK, front * inner), i * 3);
      l[i] = lerp(0.075, 0.018, front * inner);
    }
    earGeo.computeVertexNormals();
    earGeo.setAttribute('aCol', new THREE.BufferAttribute(c, 3)); earGeo.setAttribute('aLen', new THREE.BufferAttribute(l, 1));
  }
  const earMat = furMaterial(fur, new THREE.Vector2(6, 3), V(0, 0.4, 0));
  const ears = [-1, 1].map((s) => {
    const m = new THREE.Mesh(toShells(earGeo, quality.low ? 8 : 14), earMat); m.frustumCulled = false;
    onHead(m, V(s * 0.66, 1.1, -0.02)); m.userData.s = s; return m;
  });

  // arms and hands
  const armGeo = new THREE.SphereGeometry(1, 36, 28);
  {
    const p = armGeo.attributes.position, c = new Float32Array(p.count * 3), l = new Float32Array(p.count).fill(0.09);
    for (let i = 0; i < p.count; i++) c.set(mix3(GOLD, CREAM, smooth(-0.4, 0.6, p.getY(i) * 0.3 + p.getZ(i) * 0.7)), i * 3);
    armGeo.setAttribute('aCol', new THREE.BufferAttribute(c, 3)); armGeo.setAttribute('aLen', new THREE.BufferAttribute(l, 1));
  }
  const armMat = furMaterial(fur, new THREE.Vector2(6, 4), V(0, 0.5, 0));
  const arms = [-1, 1].map((s) => {
    const arm = new THREE.Mesh(toShells(armGeo, quality.low ? 9 : 16), armMat); arm.frustumCulled = false;
    const hand = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 16), pink); palm.scale.set(1.05, 0.7, 0.95); hand.add(palm);
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.085, 5, 10), pink), a = (i - 1.5) * 0.42;
      f.position.set(Math.sin(a) * 0.12, -0.01, Math.cos(a) * 0.115); f.rotation.set(Math.PI / 2, 0, -a, 'YXZ'); f.rotation.y = a; hand.add(f);
    }
    body.add(arm, hand); arm.add(shadowOnly(armGeo)); hand.traverse((o) => { o.castShadow = o.receiveShadow = true; });
    const home = V(s * 0.4, -0.93, 1.13); // paws rest on the belly
    return { s, arm, hand, home, target: home.clone(), at: home.clone(), shoulder: V(s * 0.82, -0.62, 0.45) };
  });

  // bow tie
  const threads = weave(mulberry(12)); threads.repeat.set(5, 3);
  const satin = std({ color: 0x960c20, roughness: 0.42, bumpMap: threads, bumpScale: 0.5, sheen: 0.35, sheenColor: new THREE.Color(0xff6a70), sheenRoughness: 0.4 });
  const bow = new THREE.Group(); bow.position.set(0, -0.44, 1.02); body.add(bow);
  for (const s of [-1, 1]) {
    const g = new THREE.SphereGeometry(1, 64, 56), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), t = (x * s + 1) / 2, y = p.getY(i), z = p.getZ(i), f = lerp(0.3, 1, Math.pow(t, 0.75));
      p.setXYZ(i, s * t * 0.4, y * 0.2 * f + Math.sin(t * 7) * 0.006, z * 0.09 * f + Math.sin(y * 9) * 0.012 * t + (Math.sin(y * 15 + s) * 0.6 + Math.sin(y * 27 + 2) * 0.4) * 0.045 * Math.pow(1 - t, 1.2) * Math.min(1, t * 6));
    }
    g.computeVertexNormals(); bow.add(new THREE.Mesh(g, satin));
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 24, 18), satin); knot.scale.set(0.85, 1.1, 0.95); knot.position.z = 0.03; bow.add(knot);

  // party hat
  const hat = new THREE.Group(); onHead(hat, V(0.1, 1.2, 0.02)); hat.rotation.set(-0.06, 0, -0.16);
  {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#c8961e'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#8c1230';
    for (let i = -8; i < 16; i++) { x.beginPath(); x.moveTo(i * 64, 256); x.lineTo(i * 64 + 32, 256); x.lineTo(i * 64 + 192, 0); x.lineTo(i * 64 + 160, 0); x.fill(); }
    const r = mulberry(3); for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(255,${200 + r() * 55 | 0},${120 + r() * 120 | 0},${r() * 0.6})`; x.fillRect(r() * 512, r() * 256, 1.6, 1.6); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.86, 48, 1, true), std({ map: t, roughness: 0.3, metalness: 0.55, side: THREE.DoubleSide, clearcoat: 0.5 }));
    cone.position.y = 0.38; hat.add(cone);
    const pg = new THREE.SphereGeometry(0.075, 24, 18), k = pg.attributes.position.count;
    const pc = new Float32Array(k * 3), pl = new Float32Array(k).fill(0.1);
    for (let i = 0; i < k; i++) pc.set([1, 0.93, 0.8], i * 3);
    pg.setAttribute('aCol', new THREE.BufferAttribute(pc, 3)); pg.setAttribute('aLen', new THREE.BufferAttribute(pl, 1));
    const pom = new THREE.Mesh(toShells(pg, 14), furMaterial(fur, new THREE.Vector2(3, 2), V(0, -0.2, 0)));
    pom.position.y = 0.84; hat.add(pom);
  }

  // ---------- state ----------
  const rnd = mulberry(21);
  const slots = Array.from({ length: 12 }, (_, i) => {
    const s = i % 2 ? 1 : -1, a = rnd() * 6.283, r = 0.25 + rnd() * 0.5;
    return { s, dir: V(s * 0.78, Math.sin(a) * r, 0.42 + Math.cos(a) * r * 0.8).normalize(), a: 0, v: 0, goal: 0 };
  });
  const S = {
    slots, extra: 0, extraGoal: 0, extraV: 0, sag: 0, open: 0, openGoal: 0, talk: 0, panic: 0, joy: 0, blinkT: 2, blink: 0,
    yaw: 0, pitch: 0, roll: 0, yawG: 0, pitchG: 0, rollG: 0, hop: 0, hopV: 0, squash: 0, squashV: 0, shake: 0, look: V(0, 0, 1), ears: 0, browG: null, full: 0, dizzy: 0,
  };
  const CH = [-1, 1].map((s) => ({ s, c: V(s * 0.46, 0.12, 0.46), out: V(s * 0.93, -0.2, 0.34).normalize(), R: 0.4, vel: 0, off: V(0, 0, 0), offV: V(0, 0, 0) }));
  const P = pos.array, N = nor.array, idx = geo.index.array;
  const lumpP = slots.map(() => V(0, 0, 0));
  const rot = new THREE.Matrix4(), eul = new THREE.Euler();
  let lastYaw = 0, lastHop = 0;

  function deform() {
    eul.set(S.pitch, S.yaw, S.roll, 'YXZ'); rot.makeRotationFromEuler(eul); const m = rot.elements;
    const live = CH.map((c) => {
      const grow = Math.max(0, c.R - 0.4);
      return { s: c.s, cx: c.c.x, cy: c.c.y, cz: c.c.z, tx: c.c.x + c.out.x * grow * 0.86 + c.off.x, ty: c.c.y + c.out.y * grow - S.sag * 0.16 + c.off.y, tz: c.c.z + c.out.z * grow * 0.75 + c.off.z, R: c.R, r: 0.62 + grow * 0.34, on: grow > 0.004 || S.sag > 0.01 };
    });
    slots.forEach((sl, i) => { const L = live[sl.s < 0 ? 0 : 1]; lumpP[i].set(L.tx + sl.dir.x * L.R, L.ty + sl.dir.y * L.R, L.tz + sl.dir.z * L.R); });
    for (let i = 0, j = 0; i < n; i++, j += 3) {
      let x = rest[j], y = rest[j + 1], z = rest[j + 2];
      const L = live[x < 0 ? 0 : 1];
      if (L.on) {
        const dx = x - L.cx, dy = y - L.cy, dz = z - L.cz, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-5;
        let w = 1 - d / L.r;
        if (w > 0) {
          w = w / 0.42; w = w > 1 ? 1 : w; w = w * w * (3 - 2 * w);
          // keep the muzzle where it is, or the mouth would slide away
          const mz = Math.min(1, Math.max(0, (Math.abs(x) - 0.1) / 0.24)); w *= mz * mz * (3 - 2 * mz);
          const k = L.R / d;
          x += (L.tx + dx * k - x) * w; y += (L.ty + dy * k * (1 - S.sag * 0.12) - y) * w; z += (L.tz + dz * k - z) * w;
          for (let q = L.s < 0 ? 0 : 1; q < 12; q += 2) {
            const a = slots[q].a; if (a < 0.01) continue;
            const g = lumpP[q], ex = x - g.x, ey = y - g.y, ez = z - g.z, e2 = (ex * ex + ey * ey + ez * ez) / 0.052;
            if (e2 < 6) { const f = Math.exp(-e2) * 0.17 * a * w, dir = slots[q].dir; x += dir.x * f; y += dir.y * f; z += dir.z * f; }
          }
        }
      }
      const h = headW[i];
      if (h > 0.001) {
        const rx = x, ry = y + 0.35, rz = z;
        x += (m[0] * rx + m[4] * ry + m[8] * rz - rx) * h; y += (m[1] * rx + m[5] * ry + m[9] * rz - ry) * h; z += (m[2] * rx + m[6] * ry + m[10] * rz - rz) * h;
      }
      P[j] = x; P[j + 1] = y > SEAT ? y : SEAT; P[j + 2] = z; // heavy cheeks rest on the table too
    }
    N.fill(0);
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      N[a] += nx; N[a + 1] += ny; N[a + 2] += nz; N[b] += nx; N[b + 1] += ny; N[b + 2] += nz; N[c] += nx; N[c + 1] += ny; N[c + 2] += nz;
    }
    for (let r = 0; r <= H; r++) {
      const a = r * (W + 1) * 3, b = a + W * 3;
      for (let k = 0; k < 3; k++) { const s = N[a + k] + N[b + k]; N[a + k] = N[b + k] = s; }
    }
    pos.needsUpdate = true; nor.needsUpdate = true;
  }

  const up = V(0, 1, 0), tmp = V(0, 0, 0), q1 = new THREE.Quaternion();
  function update(dt, t) {
    dt = Math.min(dt, 0.05);
    const count = slots.reduce((a, s) => a + s.goal, 0); S.full = lerp(S.full, count / 12, 1 - Math.exp(-dt * 6));
    for (const s of slots) { s.v += ((s.goal - s.a) * 210 - s.v * 15) * dt; s.a = Math.max(0, s.a + s.v * dt); }
    S.extraV += ((S.extraGoal - S.extra) * 60 - S.extraV * 7) * dt; S.extra += S.extraV * dt;
    // head
    const e = 1 - Math.exp(-dt * 9);
    S.yaw = lerp(S.yaw, S.yawG, e); S.pitch = lerp(S.pitch, S.pitchG, e); S.roll = lerp(S.roll, S.rollG, e);
    S.hopV += (-S.hop * 190 - S.hopV * 11) * dt; S.hop += S.hopV * dt;
    S.squashV += (-S.squash * 170 - S.squashV * 9) * dt; S.squash += S.squashV * dt;
    const yawVel = (S.yaw - lastYaw) / Math.max(dt, 1e-3), hopVel = (S.hop - lastHop) / Math.max(dt, 1e-3); lastYaw = S.yaw; lastHop = S.hop;
    // cheeks: volume adds up, so the radius grows with the cube root of the grapes inside
    for (const c of CH) {
      let vol = 0; for (const s of slots) if (s.s === c.s) vol += s.a;
      const goal = 0.4 + (Math.cbrt(1 + vol * 2.05) - 1) * 0.42 + S.extra;
      c.vel += ((goal - c.R) * 160 - c.vel * 9) * dt; c.R += c.vel * dt;
      const m = c.R - 0.4;
      const sh = S.shake * m * 0.16;
      c.offV.x += (-c.off.x * 130 - c.offV.x * 5.5 - yawVel * m * 7) * dt;
      c.offV.y += (-c.off.y * 130 - c.offV.y * 5.5 - hopVel * m * 9 + S.talk * m * Math.sin(t * 31 + c.s) * 10) * dt;
      c.offV.z += (-c.off.z * 130 - c.offV.z * 5.5) * dt;
      c.off.addScaledVector(c.offV, dt);
      c.off.x += (Math.random() - 0.5) * sh; c.off.y += (Math.random() - 0.5) * sh;
    }
    const puff = (CH[0].R + CH[1].R) / 2 - 0.4;
    deform();
    head.rotation.set(S.pitch, S.yaw, S.roll, 'YXZ');
    // whole body
    const br = Math.sin(t * 2.6) * 0.008, sx = S.squash * 0.18;
    // he squashes against the table, so the seat stays put; landing hard flattens him instead of sinking him
    const tall = 1 - sx + br + Math.min(0, S.hop) * 0.12;
    body.position.set((Math.random() - 0.5) * S.shake * 0.035, Math.max(0, S.hop) * 0.3 + TABLE_Y * (1 - tall), 0);
    body.scale.set(1 + sx - br * 0.5, tall, 1 + sx);
    // eyes
    S.blinkT -= dt; if (S.blinkT < 0) { S.blinkT = 1.6 + Math.random() * 3.4; S.blink = 1; }
    S.blink = Math.max(0, S.blink - dt * 7.5);
    const wide = clamp01(S.panic), blink = Math.sin(Math.min(1, S.blink) * Math.PI);
    for (const y of eyes) {
      const s = y.k ? 1 : -1;
      y.g.position.copy(y.base); y.g.position.y += puff * 0.3 + wide * 0.02; y.g.position.x -= s * puff * 0.2; y.g.position.z += puff * 0.3 + wide * 0.05;
      const sc = 1 + wide * 0.24; y.g.scale.setScalar(sc);
      y.iris.scale.setScalar(lerp(1, 0.8, wide)); y.iris.position.set(S.look.x * 0.05 * wide, S.look.y * 0.05 * wide, lerp(0, 0.042, wide));
      const jx = wide * (Math.random() - 0.5) * 0.012; y.iris.position.x += jx;
      const shut = Math.max(blink, S.joy);
      y.lid.rotation.x = lerp(-1.25 - wide * 0.5, 0.62, blink * (1 - S.joy)) + S.joy * 1.35; y.lid.visible = shut > 0.03 || wide < 0.2;
      y.low.rotation.x = Math.PI + lerp(1.3, 0.35, clamp01(S.joy * 1.05 + puff * 0.35 * (1 - wide))); y.low.visible = puff > 0.25;
      const glad = S.joy > 0.5; y.smile.visible = glad; for (const m of y.open) m.visible = !glad; if (glad) y.lid.visible = y.low.visible = false;
    }
    brows.forEach((b) => {
      const s = b.userData.s, b0 = b.userData.base; b.position.copy(b0); b.position.y += wide * 0.13 + puff * 0.27 + S.joy * 0.05; b.position.x -= s * puff * 0.16; b.position.z += puff * 0.24;
      b.rotation.set(0, 0, Math.PI / 2 + s * lerp(-0.1, -0.5, wide) + s * (S.browG || 0));
    });
    // mouth
    const talk = clamp01(S.talk); S.open = lerp(S.open, Math.max(S.openGoal, talk * 0.85), 1 - Math.exp(-dt * 26));
    const o = S.open; hole.scale.set(lerp(0.62, 1.02, o) + S.joy * 0.15, lerp(0.1, 1.12, o), 0.5); hole.position.y = -o * 0.09;
    lip.scale.set(hole.scale.x * 1.02, hole.scale.y * 1.02, 1); lip.position.set(0, hole.position.y, 0.035);
    tongue.position.set(0, -o * 0.19, 0.03); tongue.visible = o > 0.22; teeth.position.y = lerp(0.0, 0.03, o); teeth.scale.setScalar(1.05);
    noseM.position.y = nose.y - PIVOT.y + Math.sin(t * 13) * 0.006 * (Math.sin(t * 1.7) > 0 ? 1 : 0.2);
    whiskers.forEach((w) => { const u = w.userData; w.rotation.y = -u.s * puff * 0.42 + Math.sin(t * 13 + u.i) * 0.02; w.rotation.z = u.s * (S.talk * 0.1 * Math.sin(t * 27 + u.i) + (u.i - 2) * puff * 0.12); });
    S.ears = Math.max(0, S.ears - dt * 2.5);
    ears.forEach((m) => { const s = m.userData.s; m.rotation.set(-0.12 - S.ears * 0.25, s * 0.42, -s * (0.5 + wide * 0.28 - S.ears * 0.25 * Math.sin(t * 38)), 'ZYX'); m.position.x = s * (0.66 + puff * 0.03); });
    bow.rotation.z = Math.sin(t * 3) * 0.02 + S.shake * (Math.random() - 0.5) * 0.12; bow.position.z = 1.05 + puff * 0.2; bow.position.y = -0.44 - puff * 0.12;
    // arms
    for (const a of arms) {
      a.at.lerp(a.target, 1 - Math.exp(-dt * 20)); a.hand.position.copy(a.at);
      a.hand.rotation.set(a.at.y > -0.7 ? -0.9 : 0.12, -a.s * 0.25, 0);
      tmp.copy(a.at).sub(a.shoulder); const L = tmp.length(); a.arm.position.copy(a.shoulder).addScaledVector(tmp, 0.46);
      q1.setFromUnitVectors(up, tmp.normalize()); a.arm.quaternion.copy(q1); a.arm.scale.set(0.19, L * 0.56, 0.19);
    }
    fur.uTime.value = t; fur.uRuffle.value = S.shake * 0.12;
  }

  const mouthWorld = (v) => { mouth.getWorldPosition(v); return v; };
  return {
    root, setShells(k) { for (const o of [mesh, ...ears, ...arms.map((a) => a.arm)]) { const h = o.geometry.attributes.aShell; const c = Math.min(h.count, k); for (let i = 0; i < c; i++) h.setX(i, i / (c - 1)); h.needsUpdate = true; o.geometry.instanceCount = c; } }, state: S, fur, arms, update, mouthWorld, cheeks: CH,
    // how far his right cheek sticks out, fur included
    reach: () => (CH[1].c.x + CH[1].out.x * Math.max(0, CH[1].R - 0.4) * 0.86 + CH[1].off.x + CH[1].R + 0.3) * body.scale.x,
    eat(i) { slots[i].goal = 1; S.squashV += 2.2; S.hopV -= 2; S.blink = 0.8; },
    empty() { slots.forEach((s) => { s.goal = 0; s.a *= 0.3; s.v = -5; }); S.extraGoal = 0; },
  };
}
