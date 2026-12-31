import * as THREE from 'three';

// What makes the table look like a table: the light the square throws on things, a tray that
// reflects what sits on it, woven linen and the shadow of whatever is standing in the way.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const TABLE_Y = -1.32, TRAY_Y = TABLE_Y + 0.04;

// ---------- the square, as seen by anything shiny ----------
// Metal, glass, grape skin and hamster eyes show their surroundings, so give them the real ones:
// lit stone behind, a row of street lamps, studio softboxes where the television crew would be.
export function squareLight(renderer) {
  const s = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1), ball = new THREE.SphereGeometry(1, 16, 12), made = [box, ball];
  const glow = (r, g, b, k) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(r * k, g * k, b * k), side: THREE.DoubleSide }); made.push(m); return m; };
  const put = (geo, m, p, k) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.scale.set(...k); s.add(o); };
  put(ball, glow(0.03, 0.04, 0.10, 1), [0, 0, 0], [40, 40, 40]);
  put(box, glow(0.5, 0.42, 0.34, 0.55), [0, -1.4, 4], [40, 0.1, 13]);          // tablecloth
  put(box, glow(0.62, 0.27, 0.15, 0.7), [0, 1.6, -14], [44, 6.4, 0.2]);        // brick
  const pane = glow(1, 0.76, 0.42, 5), stone = glow(1, 0.86, 0.7, 1.5);
  for (let i = -8; i <= 8; i++) for (let j = 0; j < 2; j++) put(box, pane, [i * 2.4, 0.1 + j * 2.3, -13.8], [0.75, 1.2, 0.1]);
  put(box, stone, [-4.4, 5.6, -13.6], [4.4, 7, 0.2]); put(ball, glow(1, 0.92, 0.76, 7), [-4.4, 5, -13.2], [1.5, 1.5, 0.1]);
  const lamp = glow(1, 0.62, 0.26, 46), bulb = glow(1, 0.75, 0.42, 26);
  for (const x of [-13, 5.5, 14]) put(ball, lamp, [x, 3.2, -10], [0.42, 0.42, 0.42]);
  for (let i = 0; i < 26; i++) { const a = i / 25 * Math.PI; put(ball, bulb, [Math.cos(a) * 15, 7.5 - Math.sin(a * 3) * 0.9, -Math.sin(a) * 10], [0.14, 0.14, 0.14]); }
  put(box, glow(1, 0.89, 0.74, 9), [7, 8, 10], [5.5, 3.6, 0.1]);               // key softbox
  put(box, glow(0.62, 0.74, 1, 2.2), [-11, 4, 8], [0.1, 5, 4]);                // cool fill
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.012, 0.1, 100).texture;
  pm.dispose(); made.forEach((o) => o.dispose()); return t;
}

// ---------- shadows ----------
export function castShadows(renderer, light, size, radius, reach) {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  light.castShadow = true; const s = light.shadow; s.mapSize.set(size, size); s.radius = radius; s.bias = -0.0006; s.normalBias = 0.012;
  Object.assign(s.camera, { left: -reach, right: reach, top: reach * 0.8, bottom: -reach * 0.8, near: 1, far: 18 }); s.camera.updateProjectionMatrix();
}
// Fur is drawn as shells and cannot cast a shadow of its own; its skin does it instead.
export function shadowOnly(geo) {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); m.castShadow = true; m.frustumCulled = false; return m;
}

// ---------- the tray's reflection: the scene again, from under the table ----------
export function trayMirror(renderer, scene, w = 640, h = 360) {
  const target = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const cam = new THREE.PerspectiveCamera(), matrix = new THREE.Matrix4(), look = V(0, 0, 0), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(), up = V(0, 1, 0), at = V(0, TRAY_Y, 0);
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  return {
    texture: target.texture, matrix,
    render(camera, hidden) {
      camera.updateMatrixWorld(); camera.getWorldDirection(look).add(camera.position);
      cam.position.copy(camera.position); cam.position.y = 2 * TRAY_Y - camera.position.y; look.y = 2 * TRAY_Y - look.y;
      cam.up.set(0, -1, 0); cam.lookAt(look); cam.far = camera.far; cam.updateMatrixWorld(); cam.projectionMatrix.copy(camera.projectionMatrix);
      matrix.multiplyMatrices(bias, cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      // move the near plane onto the tray, so nothing below it shows (Lengyel's oblique clipping)
      plane.setFromNormalAndCoplanarPoint(up, at).applyMatrix4(cam.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const e = cam.projectionMatrix.elements; q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q));
      e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w;
      const was = hidden.map((o) => o.visible), bg = scene.background, old = renderer.getRenderTarget(), auto = renderer.shadowMap.autoUpdate, a = renderer.getClearAlpha();
      hidden.forEach((o) => { o.visible = false; }); scene.background = null; renderer.shadowMap.autoUpdate = false; renderer.setClearAlpha(0);
      renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, cam);
      renderer.setRenderTarget(old); renderer.setClearAlpha(a); renderer.shadowMap.autoUpdate = auto; scene.background = bg; hidden.forEach((o, i) => { o.visible = was[i]; });
    },
  };
}
export function reflecting(material, mirror) {
  material.onBeforeCompile = (s) => {
    s.uniforms.tMirror = { value: mirror.texture }; s.uniforms.uMirror = { value: mirror.matrix };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uMirror; varying vec4 vMir; varying float vFlat;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 mw = modelMatrix * vec4(transformed, 1.0); vMir = uMirror * mw; vFlat = normalize(mat3(modelMatrix) * objectNormal).y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tMirror; varying vec4 vMir; varying float vFlat;')
      .replace('#include <opaque_fragment>', `
        vec2 mu = vMir.xy / vMir.w + (normal.xy - normalize(vNormal).xy) * 0.05; vec4 mr = vec4(0.0);
        for (int i = 0; i < 6; i++) { float k = float(i) / 5.0 - 0.5; mr += texture2D(tMirror, mu + vec2(k * 0.004, k * 0.022), 0.8); } mr /= 6.0;
        float face = smoothstep(0.9, 0.99, vFlat);
        outgoingLight = mix(outgoingLight, outgoingLight * (1.0 - mr.a) + mr.rgb * diffuseColor.rgb * 0.92, face);
        #include <opaque_fragment>`);
  };
  return material;
}

// ---------- cloth ----------
const pattern = (size, f) => {
  const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const v = f(x, y), k = (y * size + x) * 4; d[k] = d[k + 1] = d[k + 2] = Math.max(0, Math.min(255, v * 255)); d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
};
// plain weave: threads go over and under each other, and no two are equally thick
export function weave(rnd, threads = 32, size = 256) {
  const c = size / threads, a = Array.from({ length: threads }, () => 0.72 + rnd() * 0.28), b = Array.from({ length: threads }, () => 0.72 + rnd() * 0.28);
  return pattern(size, (x, y) => {
    const i = Math.floor(x / c), j = Math.floor(y / c), u = Math.sin((x / c - i) * Math.PI), v = Math.sin((y / c - j) * Math.PI), over = (i + j) % 2;
    return 0.12 + 0.88 * Math.max((over ? 1 : 0.42) * Math.sqrt(u) * a[i] * (0.7 + 0.3 * v), (over ? 0.42 : 1) * Math.sqrt(v) * b[j] * (0.7 + 0.3 * u));
  });
}
// leathery pebbles for a nose and four small hands
export function pebbles(rnd, n = 14, size = 128) {
  const p = Array.from({ length: n * n }, () => [rnd(), rnd()]), c = size / n;
  return pattern(size, (x, y) => {
    const i = Math.floor(x / c), j = Math.floor(y / c); let m = 9;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = p[((j + b + n) % n) * n + (i + a + n) % n]; m = Math.min(m, Math.hypot(x / c - i - a - q[0], y / c - j - b - q[1])); }
    return 1 - m * 0.8;
  });
}
// A pressed tablecloth: two ironed creases and slack that only gathers away from the plates.
export function linen(rnd, low) {
  const g = new THREE.PlaneGeometry(22, 12, low ? 110 : 260, low ? 70 : 180), p = g.attributes.position, smooth = THREE.MathUtils.smoothstep, tone = new Float32Array(p.count * 3);
  const crease = (d) => -Math.exp(-Math.abs(d) * 14) * 0.045 + Math.exp(-Math.abs(d) * 4) * 0.026;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = 3.9 - p.getY(i), away = Math.max(smooth(Math.abs(x), 2.9, 4.6), smooth(z, 2.7, 3.7), smooth(-z, 1.0, 1.8)) * (1 - 0.75 * smooth(-z, -1.5, 1.2));
    const slack = 0.03 * Math.sin(x * 1.15 + Math.sin(z * 0.9) * 1.4) + 0.02 * Math.sin(z * 1.9 - x * 0.7 + 1.2) + 0.012 * Math.sin(x * 3.1 + z * 2.3);
    // broad folds where the cloth is pulled towards the edge nearest the camera
    const near = smooth(z, 2.9, 4.4), ridge = Math.sin(x * 1.9 + z * 0.55 + Math.sin(z * 1.3) * 0.5), fold = near * 0.085 * (Math.pow(0.5 + 0.5 * ridge, 3) - 0.3);
    p.setZ(i, away * (slack * 1.7 - 0.06 + crease(x - 3.35) + crease(x + 3.35) + crease(z - 3.55)) + fold);
    // it falls out of the light towards the lens and at the sides
    const l = 1 - 0.5 * smooth(z, 3.2, 6.4) - 0.22 * smooth(Math.abs(x), 3, 8) - near * 0.07 * (1 - ridge); tone.set([l, l * 0.985, l * 0.97], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(tone, 3)); g.computeVertexNormals();
  const bump = weave(rnd); bump.repeat.set(88, 48);
  return new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0xf0ede4, vertexColors: true, roughness: 0.95, bumpMap: bump, bumpScale: 1.1 }));
}
