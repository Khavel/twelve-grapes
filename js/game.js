import { YEAR, encodeYear, decodeYear, garble } from './year.js';

const $ = (s) => document.querySelector(s);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - (1 - t) ** 3;
const easeIO = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

const BELL = 3.5; // seconds between chimes. The real ones leave three; Paquito asked for mercy.
const SHOVES = [1, 1, 1, 1, 1, 1, 1, 2, 2, 3, 3, 4];

const GRANNY = {
  'g-quarters': 'No, love! Those are only the quarters!',
  'g-now': 'Now! Now!',
  'g-chew': 'Chew, darling, chew!',
  'g-grape': 'The grape! You’re dropping the grape!',
  'g-cat': 'Oh no, the CAT!',
  'g-happy': 'Happy New Year, sweetheart.',
};
const TICKER = [
  'Grape shares close the year up 1,200%', 'Cat denies everything', 'Grandmother warns nation: one at a time',
  'Developer who started nothing in May “still very proud”', 'Traffic: none, everybody is holding a grape',
  'Experts: the first four chimes do not count', 'Hamster hired as witness, paid in fruit',
  'Sewer simulation praised for its realism by nobody who has seen a sewer', 'Raisins file complaint',
  'Weather tonight: confetti, later grapes', 'Ocean still scary, say residents',
];
const LUCK = [
  [12, 'Twelve out of twelve. 2027 is legally obliged to be good to you.'],
  [10, 'Nearly a full year of luck. Be careful around the raisins.'],
  [7, 'Mostly lucky. Do not sign anything in the missing months.'],
  [4, 'Some luck. Carry an umbrella.'],
  [1, 'Technically, you did eat a grape.'],
  [0, 'Zero grapes. Paquito respects the protest.'],
];

export function createGame({ THREE, camera, hamster, stage, sound, rig, pointer, calm, params }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const H = hamster.state, G = stage.grapes, el = {};
  for (const id of ['gate', 'start', 'strap', 'month', 'line', 'granny', 'grannyLine', 'hint', 'ticker', 'time', 'mute', 'off', 'offLine', 'big', 'splats', 'archive', 'dots', 'card', 'cardMonth', 'cardSaid', 'cardTitle', 'cardStory', 'cardProof', 'cardEat', 'score', 'luck', 'again', 'yours', 'share', 'form', 'formRows', 'formName', 'formGo', 'formClose', 'formNote', 'gateTitle', 'gateText', 'bug', 'flash', 'live']) el[id] = document.getElementById(id);

  const custom = decodeYear(location.hash);
  const year = custom ? custom.year : YEAR;
  if (custom) { el.gateTitle.textContent = `${custom.name}’s twelve grapes`; el.gateText.textContent = `At midnight, Spain eats one grape on each of the twelve chimes. This hamster watched ${custom.name}’s whole year. Feed him a grape on every bell and he will tell you everything, as best he can.`; }

  // ---------- timeline ----------
  let now = 0, tasks = [], tweens = [];
  const after = (s, fn) => { const k = { at: now + s, fn }; tasks.push(k); return k; };
  const tween = (d, fn, done) => { const w = { t0: now, d, fn, done }; tweens.push(w); return w; };
  const drop = () => { tasks = []; tweens = []; };

  // ---------- the show ----------
  const st = { phase: 'gate', bell: -1, eaten: Array(12).fill(false), shoves: 0, busy: false, fedThisBell: false, early: 0, bellAt: 0, scolded: 0, count: 0, pop: false, dialled: false, blast: false, fw: 0, seconds: 0, talkUntil: 0 };
  let band = null, crowd = null, fakeTalk = 0, open = -1, mouthV = V(0, 0, 0);
  const tallNow = () => innerWidth / innerHeight < 1.05;
  const home = () => ({ pos: V(0, 0.1, 11), look: V(0, tallNow() ? -0.35 : 0.02, 0) });
  const shot = (pos, look, speed = 3) => { rig.pos.copy(pos); rig.look.copy(look); rig.speed = speed; };

  function layout() {
    const tall = innerWidth / innerHeight < 1.05;
    stage.back.position.x = stage.ck.g.position.x = stage.ball.position.x = tall ? 0 : -4.4;
    G.forEach((g, i) => {
      if (tall) { const c = i % 6, r = Math.floor(i / 6); g.home.set((c - 2.5) * 0.46, -1.12, 1.85 + r * 0.46); } else { const u = (i - 5.5) / 5.5; g.home.set(u * 2.02, -1.12, 2.1 + (1 - u * u) * 0.12); }
      if (g.state === 'plate') g.g.position.copy(g.home);
    });
    stage.tray.scale.set(tall ? 0.78 : 1.16, 1, tall ? 0.3 : 0.26); stage.glass.position.x = tall ? 1.72 : 2.35; stage.glass.position.z = tall ? 0.2 : 0.75;
    if (st.phase === 'archive') dialShot();
  }
  addEventListener('resize', layout); layout();

  function strap(month, text, full = 0, hold = 0) {
    el.strap.classList.add('on'); el.month.textContent = month; el.month.hidden = !month;
    el.line.textContent = '';
    // every word gets a little fatter than the last: his mouth is filling as he speaks
    text.split(' ').forEach((w, i) => { const s = document.createElement('span'); s.textContent = w; s.style.setProperty('--i', i); el.line.append(s, ' '); });
    el.strap.style.setProperty('--full', full.toFixed(3)); el.strap.classList.toggle('stuffed', full > 0.6);
    if (st.strapT) st.strapT.fn = () => {}; if (hold) st.strapT = after(hold, () => el.strap.classList.remove('on'));
  }
  function say(name, month, text, full = H.full, hold) {
    let d = sound.say(name, full); if (!d) { d = 0.9 + text.length * 0.045; fakeTalk = now + d; }
    strap(month, text, full, hold ?? d + 0.9); return d;
  }
  function speakCustom(text, full) { // your own words, in the browser's own voice, very high and very full
    const d = 0.9 + text.length * 0.055; fakeTalk = now + d;
    if ('speechSynthesis' in window && !sound.muted) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; u.pitch = 2; u.rate = 1.25; u.volume = lerp(1, 0.75, full); speechSynthesis.speak(u); }
    return d;
  }
  function granny(name) {
    const d = sound.granny(name) || 2; el.grannyLine.textContent = GRANNY[name]; el.granny.classList.add('on');
    if (st.grT) st.grT.fn = () => {}; st.grT = after(d + 0.5, () => el.granny.classList.remove('on'));
    H.ears = 1; H.look.set(1, 0.3, 1); H.yawG = 0.22; after(d * 0.7, () => { H.yawG = 0; H.look.set(0, 0, 1); });
  }
  const hint = (t) => { el.hint.textContent = t; el.hint.classList.toggle('on', !!t); };
  const arms = (l, r) => { hamster.arms[0].target.copy(l || hamster.arms[0].home); hamster.arms[1].target.copy(r || hamster.arms[1].home); };
  const lips = () => hamster.mouthWorld(mouthV);

  function reset() {
    drop(); Object.assign(st, { bell: -1, eaten: Array(12).fill(false), shoves: 0, busy: false, fedThisBell: false, early: 0, scolded: 0, count: 0, pop: false, blast: false, phase: 'hello', fw: 0 });
    hamster.empty(); Object.assign(H, { panic: 0, joy: 0, shake: 0, sag: 0, openGoal: 0, yawG: 0, pitchG: 0, rollG: 0, extraGoal: 0, browG: null }); H.look.set(0, 0, 1);
    hamster.root.position.set(0, 0, 0); hamster.root.scale.setScalar(1); hamster.root.rotation.set(0, 0, 0); arms();
    G.forEach((g) => { stage.setRaisin(g, false); g.state = 'plate'; g.g.visible = true; g.g.scale.setScalar(1); g.g.position.copy(g.home); g.g.rotation.copy(g.rot); });
    stage.conf.visible = false; stage.table.visible = true; stage.cat.position.set(9, -0.9, 1.9); el.splats.textContent = ''; el.big.classList.remove('on'); el.archive.classList.remove('on'); el.archive.inert = true; el.strap.classList.remove('on'); el.off.classList.remove('on'); document.body.dataset.phase = 'show';
    closeCard(); rig.time = rig.drift = 1; const h = home(); shot(h.pos, h.look, 2.5); st.seconds = 31;
  }

  async function begin() {
    if (st.phase !== 'gate' && st.phase !== 'archive') return;
    band?.stop(0.4); band = null; el.gate.classList.add('gone'); el.gate.inert = true; reset();
    el.start.textContent = 'One moment…'; await sound.start(); el.start.textContent = 'Start the broadcast';
    crowd ||= sound.play('crowd', { gain: 0.28, loop: true });
    after(0.5, () => { shot(V(0, 0.2, 9.2), V(0, tallNow() ? -0.2 : 0.02, 0), 1.6); });
    after(1.0, () => { const d = say('p-hello', custom ? 'Witness' : 'Paquito', 'Good evening! I am Paquito. I saw everything.', 0); H.pitchG = 0.08; after(d * 0.5, () => { H.pitchG = -0.03; H.look.set(0, 0, 1); }); after(d + 0.7, quarters); });
  }

  function quarters() {
    st.phase = 'quarters'; st.seconds = 45; const h = home(); shot(h.pos, h.look, 1.8); hint('The clock is starting…');
    // Every year, somebody eats a grape here. Every single year.
    for (let i = 0; i < 4; i++) after(0.5 + i * 1.45, () => { sound.play('quarter', { gain: 0.8, rate: 1 - i * 0.02 }); stage.pulse(); if (!st.early) { H.look.set(0, 1, 1); } G[0].hop = 1; });
    after(0.5 + 4 * 1.45 + 0.9, () => {
      H.look.set(0, 0, 1);
      if (!st.early) { strap('Paquito', 'You waited. A professional.', 0, 2.1); H.joy = 0; tween(0.9, (k) => { H.pitchG = Math.sin(k * Math.PI * 2) * 0.14; }); } else strap('Paquito', 'We don’t talk about that.', 0, 2.1);
      hint('Now it counts: one grape on every bell'); after(2.2, () => { st.phase = 'bells'; ring(0); });
    });
  }

  function ring(i) {
    if (i > 0) closeBell(i - 1);
    if (i === 12) { after(0.2, hold); return; }
    Object.assign(st, { bell: i, shoves: 0, busy: false, fedThisBell: false, bellAt: now }); st.seconds = null;
    sound.play('bell', { gain: 0.95, rate: 0.98 + (i % 2) * 0.012 }); stage.pulse(); rig.shake = Math.min(0.5, 0.18 + i * 0.03); G[i].hop = 1; H.squashV += 1;
    el.time.textContent = `Bell ${i + 1} of 12`;
    if (i === 0) { hint(matchMedia('(pointer: coarse)').matches ? 'Tap anywhere to feed him' : 'Click, tap or press space to feed him'); after(1.5, () => { if (!st.fedThisBell && st.bell === 0) granny('g-now'); }); }
    if (i === 1) hint('');
    if (i === 7) { hint('It doesn’t fit. Push!'); after(3, () => hint('')); }
    if (i === 8) after(0.15, () => { if (st.phase === 'bells') granny('g-chew'); });
    const f = i / 12; const h = home(); h.pos.z = lerp(11, tallNow() ? 10.6 : 9.9, f); h.look.y -= f * 0.06; shot(h.pos, h.look, 1.2);
    if (i === 11) cat();
    after(i === 11 ? BELL + 1.6 : BELL, () => ring(i + 1));
  }

  function closeBell(i) {
    if (st.eaten[i]) return;
    const g = G[i]; st.busy = false;
    if (g.state !== 'gone') { if (g.state === 'lips') { tween(0.5, (k) => { g.g.position.lerpVectors(lips(), g.home, easeOut(k)); g.g.position.y += Math.sin(k * Math.PI) * 0.4; }, () => { g.state = 'plate'; }); } after(0.25, () => { stage.setRaisin(g, true); }); }
    arms(); H.openGoal = 0; H.panic = Math.max(H.panic, 0.4); after(1, () => { H.panic = i / 14; });
    if (!st.raisins) { st.raisins = 1; if (i < 11) say('p-raisin', year[i].month, 'It is a raisin now.', H.full * 0.6); } else strap(year[i].month, 'Raisin.', H.full, 1.5);
  }

  function cat() {
    const c = stage.cat, g = G[11]; H.panic = 1; H.look.set(1, -0.4, 1);
    after(0.1, () => { sound.play('meow', { pan: 0.7, gain: 0.9 }); });
    after(0.55, () => granny('g-cat'));
    const grab = () => (g.state === 'plate' ? g.home : null);
    tween(1.0, (k) => { c.position.set(lerp(7, g.home.x + 0.62, easeOut(k)), lerp(-0.4, -0.88, k), g.home.z - 0.05); }, () => {
      // like every cat: it looks at you, and it pushes
      tween(BELL + 1.4 - 1.1, (k) => { const push = Math.floor(k * 5) / 5 + Math.min(1, (k * 5) % 1 * 3) / 5; const p = grab(); c.position.x = g.home.x + 0.62 - push * 0.5; c.position.y = -0.88 + Math.sin(k * 31) * 0.02; if (p) { g.g.position.x = g.home.x - push * 0.45; g.g.rotation.z += 0.03; } }, () => {
        if (!st.eaten[11] && g.state === 'plate') { g.state = 'gone'; tween(0.6, (k) => { g.g.position.y = g.home.y - k * k * 4; g.g.position.z = g.home.z + k * 1.8; }, () => { g.g.visible = false; }); }
        tween(0.7, (k) => { c.position.x = lerp(c.position.x, 8, k * k); });
      });
    });
  }

  // ---------- feeding ----------
  function feed() {
    if (st.phase === 'quarters') return tooEarly();
    if (st.phase !== 'bells') return;
    const i = st.bell, g = G[i];
    if (st.fedThisBell) { if (now - st.scolded > 2.4 && now - st.fedAt > 0.7) { st.scolded = now; if (now > st.talkUntil) say('p-one', '', 'One at a time!', H.full * 0.5, 1.4); H.browG = 0.45; after(0.9, () => { H.browG = null; }); H.yawG = 0.12; after(0.12, () => { H.yawG = -0.12; }); after(0.26, () => { H.yawG = 0; }); } return; }
    if (st.busy || g.state === 'gone') return;
    if (g.state === 'plate') {
      st.busy = true; const from = g.g.position.clone(), need = SHOVES[i]; H.openGoal = 1; H.pitchG = 0.05; g.state = 'fly';
      tween(0.26, (k) => { const m = lips(); g.g.position.lerpVectors(from, m, k); g.g.position.y += Math.sin(k * Math.PI) * 0.55; g.g.position.z += Math.sin(k * Math.PI) * 0.35 + 0.08; g.g.rotation.x += 0.2; g.g.scale.setScalar(lerp(1, 0.92, k)); }, () => {
        st.busy = false; if (st.bell !== i) return; if (need > 1) { g.state = 'lips'; st.shoves = 1; push(i, g); } else swallow(i, g);
      });
    } else if (g.state === 'lips') { st.shoves++; push(i, g); if (st.shoves >= SHOVES[i]) swallow(i, g); }
  }
  function push(i, g) {
    const m = lips(), l = m.clone().add(V(-0.17, -0.08, 0.2)), r = m.clone().add(V(0.17, -0.08, 0.2)); arms(l, r);
    H.squashV += 2.4; H.panic = Math.min(1, 0.4 + i / 14); H.shake = 0.7; after(0.2, () => { if (st.phase === 'bells') H.shake = 0; }); rig.shake = 0.3; sound.play('bonk', { gain: 0.35, rate: 1.5 + Math.random() * 0.3 }); sound.play('stretch', { gain: 0.4, rate: 1.7 })?.stop(0.12);
    g.pushed = st.shoves / SHOVES[i];
  }
  function swallow(i, g) {
    g.state = 'gone'; st.eaten[i] = true; st.fedThisBell = true; st.fedAt = now; st.count++; const s = g.g.scale.x, p = g.g.position.clone();
    tween(0.09, (k) => { g.g.position.lerpVectors(p, lips(), k); g.g.scale.setScalar(lerp(s, 0.4, k)); }, () => { g.g.visible = false; });
    sound.play('slurp', { gain: 0.8, rate: 1.05 - i * 0.02 }); after(0.05, () => { hamster.eat(i); H.openGoal = 0; H.pitchG = 0; if (i > 5) rig.shake = 0.35; });
    after(0.12, () => sound.play('munch', { gain: 0.28, rate: 1.15 })?.stop(0.16)); after(0.4, () => arms());
    H.panic = i < 5 ? 0 : clamp01((i - 3) / 8); const y = year[i];
    after(0.42, () => { const f = st.count / 12; let d; if (y.custom) { d = speakCustom(y.said, f); strap(y.month, y.said, f, d + 0.8); } else d = say(`p-${i + 1}`, y.month, y.said, f); st.talkUntil = now + d; if (i % 3 === 2) { H.rollG = 0.09; after(1, () => { H.rollG = 0; }); } });
  }
  function tooEarly() {
    if (st.busy) return; st.busy = true; st.early++; const g = G[0], from = g.home.clone();
    tween(0.24, (k) => { const m = lips(); m.y += 0.72; m.z += 0.12; g.g.position.lerpVectors(from, m, k); g.g.position.y += Math.sin(k * Math.PI) * 0.4; }, () => {
      const hit = g.g.position.clone(); sound.play('bonk', { gain: 0.9 }); H.blink = 1; H.squashV += 3; H.pitchG = -0.22; H.browG = 0.5; rig.shake = 0.4; after(0.35, () => { H.pitchG = 0; }); after(1.6, () => { H.browG = null; });
      if (st.early === 1) after(0.12, () => granny('g-quarters')); else say('p-ow', 'Paquito', 'Ow!', 0, 1);
      tween(0.6, (k) => { g.g.position.lerpVectors(hit, g.home, k); g.g.position.y += Math.sin(k * Math.PI) * 0.9; g.g.rotation.x += 0.25; }, () => { g.g.position.copy(g.home); st.busy = false; });
    });
  }

  // ---------- the cat restarts the computer, exactly as it did on 1 December ----------
  function hold() {
    st.phase = 'hold'; hint(''); sound.hush(0.05); el.granny.classList.remove('on'); el.strap.classList.remove('on'); arms();
    if (st.count === 0) { strap('Paquito', 'Not one grape. I came here for nothing.', 0, 3.2); H.browG = 0.4; after(3.4, () => { H.browG = null; celebrate(); }); return; }
    crowd?.g.gain.setTargetAtTime(0, crowd.s.context.currentTime, 0.02); el.off.classList.add('on'); el.offLine.textContent = 'The cat has restarted the broadcast.';
    after(1.5, () => { el.offLine.textContent = 'Finding out where we were…'; }); after(2.8, () => { el.offLine.textContent = 'Ah. Yes. The hamster.'; });
    after(3.7, () => {
      el.off.classList.remove('on'); st.phase = 'strain'; st.seconds = null; el.time.textContent = 'Midnight'; H.panic = 1; H.look.set(0, 0, 1); H.blinkT = 9; cameraIn();
      after(1.0, () => { const n = st.count, d = Math.max(3.4, say('p-try', 'Paquito', 'Hhhhab… bbbeee… nnnyooo… mmmmMMMM', n / 12, 9)); sound.play('stretch', { gain: 0.75 }); arms(V(-1.25, -0.1, 1.25), V(1.25, -0.1, 1.25)); tween(d, (k) => { H.shake = k * k * 1.6; H.extraGoal = k * k * 0.3 * (0.4 + n / 20); rig.shake = Math.max(rig.shake, k * 0.45); }, () => { H.shake = 0; after(0.45, pop); }); });
    });
  }
  function cameraIn() { shot(V(0, 0.5, innerWidth < innerHeight ? 8.2 : 6.5), V(0, 0.36, 0), 0.9); }

  function pop() {
    sound.hush(0.01); sound.play('cork', { gain: 1.2 }); sound.play('splat', { delay: 0.35, gain: 0.8 }); sound.play('splat', { delay: 0.6, gain: 0.7, rate: 0.85 });
    el.flash.classList.remove('go'); void el.flash.offsetWidth; el.flash.classList.add('go'); rig.shake = 1.5; if (!calm) { rig.time = 0.2; after(0.17, () => { rig.time = 1; }); } const m = lips().clone(); let shown = 0; const lens = [];
    G.forEach((g, i) => {
      if (!st.eaten[i]) return; stage.setRaisin(g, false); g.g.visible = true; g.g.scale.setScalar(1); g.g.position.copy(m); g.state = 'blast'; const a = (shown++ / Math.max(1, st.count)) * 6.283 + 0.4, hit = shown % 3 === 1 && lens.length < 4; if (hit) lens.push(g);
      g.vel.set(Math.cos(a) * (hit ? 0.7 : 3.6), Math.sin(a) * (hit ? 0.35 : 3) + (hit ? 0.5 : 2.2), hit ? 15 : 3 + Math.random() * 3); g.lens = hit;
    });
    st.pop = true; hamster.empty(); H.sag = 1; H.openGoal = 1; H.panic = 1; H.squashV -= 6; H.hopV = 7; partyShot(); el.strap.classList.remove('on');
    after(0.5, celebrate);
  }

  function partyShot() { const z = tallNow() ? 12 : 11.4, y = tallNow() ? 1.0 : 1.5; shot(V(0, 0.9, z), V(0, y, 0), 5); }
  const lensSpots = [[0.17, 0.36], [0.8, 0.5], [0.66, 0.2], [0.34, 0.66]]; let lensN = 0;
  function celebrate() {
    partyShot(); st.seconds = null;
    st.phase = 'party'; st.blast = true; st.fw = now; stage.conf.visible = true; sound.play('cheer', { gain: 0.8 }); band = sound.play('band', { gain: 0.5 }); el.time.textContent = '00:00'; el.big.classList.add('on'); after(0.4, () => { H.openGoal = 0; });
    after(1.4, () => { H.panic = 0; arms(V(-1.15, 0.6, 0.9), V(1.15, 0.6, 0.9)); H.joy = 1; tween(5, (k) => { if (Math.sin(k * 60) > 0.97) H.hopV = 3.4; H.rollG = Math.sin(k * 26) * 0.12; }, () => { H.rollG = 0; }); });
    after(2.4, () => { say('p-happy', 'Paquito', 'Happy New Year.', 0, 2.6); H.joy = 0; H.openGoal = 0; after(1.6, () => { H.joy = 1; }); }); after(5.4, () => granny('g-happy')); after(7.2, () => { el.big.classList.remove('on'); archive(); });
  }

  // ---------- the archive: the clock keeps the twelve grapes ----------
  const C = stage.ck.g.position, R = 1.55;
  const hour = (i) => { const a = ((i + 1) % 12) / 12 * Math.PI * 2; return V(C.x + Math.sin(a) * R * 1.3, C.y + Math.cos(a) * R * 1.3, C.z + 0.75); };
  function dialShot() {
    const a = innerWidth / innerHeight;
    if (a < 1.05) shot(V(C.x, C.y - 1.5, C.z + 14.4), V(C.x, C.y - 1.75, C.z), 2); else shot(V(C.x + 1.75, C.y - 0.35, C.z + 10.2), V(C.x + 1.75, C.y - 0.35, C.z), 2);
    hamster.root.position.set(C.x + (a < 1.05 ? -1.45 : 1.8), C.y + (a < 1.05 ? -2.35 : -2.2), C.z + 2.2); hamster.root.scale.setScalar(0.42); hamster.root.rotation.y = a < 1.05 ? 0.2 : -0.22;
  }
  function archive() {
    rig.drift = 0; st.phase = 'archive'; document.body.dataset.phase = 'archive'; stage.table.visible = false; stage.conf.visible = false; arms(); H.joy = 0; H.openGoal = 0; el.splats.classList.add('fade'); after(1, () => { el.splats.textContent = ''; el.splats.classList.remove('fade'); });
    dialShot(); band?.g.gain.setTargetAtTime(0.16, band.s.context.currentTime, 1.2);
    G.forEach((g, i) => { g.state = 'dial'; g.g.visible = true; stage.setRaisin(g, !st.eaten[i]); const to = hour(i), from = V(C.x + (Math.random() - 0.5) * 9, C.y - 5, C.z + 3); g.g.scale.setScalar(1.35); after(0.5 + i * 0.11, () => { sound.play('slurp', { gain: 0.25, rate: 0.9 + i * 0.07 }); }); g.g.position.copy(from); after(0.35 + i * 0.11, () => tween(0.75, (k) => { g.g.position.lerpVectors(from, to, easeIO(k)); }, () => { g.g.position.copy(to); })); });
    const w = hour(0), tw = calm ? 0.1 : 2.2; void w; after(tw, () => { el.granny.classList.remove('on'); el.archive.classList.add('on'); el.archive.inert = false; showScore(); });
  }
  function showScore() {
    const n = st.eaten.filter(Boolean).length; el.score.textContent = n === 12 ? 'All twelve, chewed and on the record' : `${n} of 12 grapes on the record`; el.luck.textContent = LUCK.find(([k]) => n >= k)[1];
  }
  const dots = year.map((y, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'dot'; b.innerHTML = '<span></span>'; b.firstChild.textContent = y.month; b.addEventListener('click', (e) => { e.stopPropagation(); openCard(i); }); el.dots.append(b); return b; });
  function openCard(i) {
    open = i; const y = year[i], ok = st.eaten[i]; dots.forEach((d, k) => d.setAttribute('aria-pressed', k === i)); el.card.dataset.open = '1'; el.card.classList.toggle('raisin', !ok);
    el.cardMonth.textContent = y.month; el.cardEat.hidden = ok; el.cardSaid.hidden = !ok; el.cardProof.hidden = !ok || !y.proof;
    if (ok) { el.cardSaid.textContent = `“${y.said}”`; el.cardTitle.textContent = y.title; el.cardStory.textContent = y.story; el.cardProof.textContent = y.proof; if (y.custom) speakCustom(y.title, 0); else sound.say(`p-${i + 1}`, 0.1); } else { el.cardTitle.textContent = 'This month is a raisin.'; el.cardStory.textContent = 'Nobody fed it to him in time, so it dried up and he never told the story. It is still perfectly edible.'; }
    H.hopV = 2.5; H.look.set(-1, 0.6, 1); el.card.scrollTop = 0;
  }
  function closeCard() { open = -1; delete el.card.dataset.open; el.card.classList.remove('raisin'); dots.forEach((d) => d.setAttribute('aria-pressed', false)); }
  el.cardEat.addEventListener('click', () => { const i = open, g = G[i]; if (i < 0 || st.eaten[i]) return; const p = g.g.position.clone(); el.cardEat.disabled = true; H.openGoal = 1; tween(0.5, (k) => { const m = lips(); g.g.position.lerpVectors(p, m, easeIO(k)); g.g.scale.setScalar(lerp(1.35, 0.6, k)); }, () => { sound.play('munch', { gain: 0.8 }); H.openGoal = 0; H.squashV += 3; st.eaten[i] = true; stage.setRaisin(g, false); g.g.position.copy(hour(i)); g.g.scale.setScalar(1.35); el.cardEat.disabled = false; openCard(i); showScore(); }); });

  // ---------- your own year ----------
  const starters = ['I said I would run a marathon', 'I ran for a bus', 'I bought a plant', 'The plant died', 'I learned one song on the ukulele', 'My neighbours moved out', 'I went to the beach with a laptop', 'I called my mother', 'I fixed the printer', 'The printer broke me', 'I adopted a dog', 'The dog adopted the sofa'];
  YEAR.forEach((y, i) => { const l = document.createElement('label'), s = document.createElement('span'), n = document.createElement('input'); s.textContent = y.month; n.maxLength = 90; n.placeholder = starters[i]; n.name = `m${i}`; n.value = custom ? custom.year[i].title : ''; l.append(s, n); el.formRows.append(l); });
  if (custom) el.formName.value = custom.name;
  const link = () => { const lines = [...el.formRows.querySelectorAll('input')].map((n, i) => n.value.trim() || starters[i]); return `${location.origin}${location.pathname}#year=${encodeYear(el.formName.value.trim() || 'Somebody', lines)}`; };
  el.yours.addEventListener('click', () => { el.form.showModal(); });
  el.formClose.addEventListener('click', () => el.form.close());
  el.formGo.addEventListener('click', async () => { const u = link(); try { await navigator.clipboard.writeText(u); } catch { /* the link is still opened below */ } history.replaceState(null, '', u); location.reload(); });
  el.share.addEventListener('click', async () => { const n = st.eaten.filter(Boolean).length; const text = `I fed ${n} of 12 grapes to a hamster who watched ${custom ? `${custom.name}’s` : 'somebody’s'} whole year. ${n === 12 ? 'He exploded.' : 'He had notes.'} ${location.href}`; try { await navigator.clipboard.writeText(text); el.share.textContent = 'Copied'; } catch { el.share.textContent = 'Could not copy'; } setTimeout(() => { el.share.textContent = 'Copy my result'; }, 1800); });
  el.again.addEventListener('click', () => { st.dialled = false; begin(); });
  el.start.addEventListener('click', (e) => { e.stopPropagation(); begin(); });
  el.mute.addEventListener('click', (e) => { e.stopPropagation(); sound.mute(!sound.muted); el.mute.textContent = sound.muted ? 'Sound off' : 'Sound on'; el.mute.setAttribute('aria-pressed', sound.muted); if (sound.muted) window.speechSynthesis?.cancel(); });
  addEventListener('pointerdown', (e) => { if (e.target.closest('button, dialog, a, input, .card')) return; feed(); });
  addEventListener('keydown', (e) => { if (e.repeat || el.form.open) return; if (e.code === 'Space' || e.code === 'Enter') { if (e.target.closest?.('button, input, a')) return; e.preventDefault(); if (st.phase === 'gate') begin(); else feed(); } if (e.code === 'Escape' && open >= 0) closeCard(); if (st.phase === 'archive' && open >= 0 && (e.code === 'ArrowRight' || e.code === 'ArrowLeft')) { const n = (open + (e.code === 'ArrowRight' ? 1 : 11)) % 12; openCard(n); dots[n].focus(); } });

  [...TICKER, ...TICKER].forEach((t) => { const s = document.createElement('span'); s.textContent = t; el.ticker.append(s); });

  // ---------- juice on the lens ----------
  function splat(x, y) {
    const s = Math.min(210, Math.max(innerWidth, innerHeight) * 0.085) * (0.6 + Math.random() * 0.7), n = 22, pts = []; for (let i = 0; i < n; i++) { const a = (i + Math.random() * 0.4) / n * 6.283, r = i % 2 ? 42 + Math.random() * 8 : 54 + Math.random() ** 2 * 44; pts.push([100 + Math.cos(a) * r, 100 + Math.sin(a) * r]); }
    let d = ''; for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; d += i ? `Q${p[0]} ${p[1]} ${mx} ${my}` : `M${(pts[n - 1][0] + p[0]) / 2} ${(pts[n - 1][1] + p[1]) / 2}Q${p[0]} ${p[1]} ${mx} ${my}`; }
    let drops = ''; for (let i = 0; i < 7; i++) { const a = Math.random() * 6.283, r = 74 + Math.random() * 22; drops += `<circle cx="${100 + Math.cos(a) * r}" cy="${100 + Math.sin(a) * r}" r="${2 + Math.random() * 6}"/>`; }
    const e = document.createElement('div'); e.className = 'splat'; e.style.cssText = `left:${x}px;top:${y}px;width:${s * 2}px;height:${s * 2}px;--slide:${60 + Math.random() * 160}px`;
    e.innerHTML = `<svg viewBox="0 0 200 200"><g fill="url(#juice)">${`<path d="${d}Z"/>`}${drops}</g><ellipse cx="${84}" cy="${80}" rx="15" ry="8" fill="#fff" opacity=".55" transform="rotate(-35 84 80)"/></svg>`; el.splats.append(e);
  }

  // ---------- every frame ----------
  const pv = V(0, 0, 0), cols = [0xffc65a, 0xff4d6a, 0xa8e04a, 0x6fb7ff, 0xffffff, 0xff8a3c];
  function update(dt, t) {
    now = t;
    for (let i = 0; i < tasks.length; i++) if (tasks[i].at <= t) { const k = tasks.splice(i--, 1)[0]; k.fn(); }
    for (let i = 0; i < tweens.length; i++) { const w = tweens[i], k = clamp01((t - w.t0) / w.d); w.fn(k); if (k >= 1) { const j = tweens.indexOf(w); if (j >= 0) tweens.splice(j, 1); i = Math.min(i, j) - 1; w.done?.(); if (i < -1) i = -1; } }
    H.talk = Math.max(sound.level, t < fakeTalk ? 0.35 + 0.4 * Math.abs(Math.sin(t * 17)) * (0.6 + 0.4 * Math.sin(t * 7)) : 0); if (st.phase === 'strain') H.talk *= 0.12;
    if (st.phase === 'gate') { H.yawG = pointer.x * 0.3; H.pitchG = pointer.y * 0.14; }
    // clock hands: a minute to midnight, then midnight
    const mid = ['bells', 'hold', 'strain', 'party', 'archive'].includes(st.phase); const mh = mid ? 0 : 0.105; stage.ck.minute.rotation.z = lerp(stage.ck.minute.rotation.z, mh, 1 - Math.exp(-dt * 3)); stage.ck.hour.rotation.z = lerp(stage.ck.hour.rotation.z, mid ? 0 : 0.009, 0.1);
    stage.ball.position.y = st.phase === 'quarters' ? Math.max(7.9, stage.ball.position.y - dt * 0.6) : st.phase === 'gate' || st.phase === 'hello' ? 11.4 : stage.ball.position.y;
    if (st.seconds != null) { st.seconds = Math.min(59, st.seconds + dt); el.time.textContent = `23:59:${String(Math.floor(st.seconds)).padStart(2, '0')}`; }
    // grapes
    G.forEach((g, i) => {
      g.hop = Math.max(0, (g.hop || 0) - dt * 1.7);
      if (g.state === 'plate' && !st.busy && !(i === 11 && st.bell === 11)) { const act = st.phase === 'bells' && i === st.bell && !st.fedThisBell; g.g.position.copy(g.home); g.g.position.y += Math.abs(Math.sin(g.hop * Math.PI * 2)) * g.hop * 0.4 + (act ? 0.06 + Math.abs(Math.sin(t * 6)) * 0.1 : 0); g.g.scale.setScalar(act ? 1.14 : 1); }
      if (g.state === 'lips') { const m = lips(); g.g.position.set(m.x + (Math.random() - 0.5) * 0.01, m.y - 0.02, m.z + 0.2 - (g.pushed || 0) * 0.14); g.g.scale.setScalar(0.92); }
      if (g.state === 'blast') { g.vel.y -= 7 * dt; g.g.position.addScaledVector(g.vel, dt); g.g.rotation.x += dt * 9; g.g.rotation.z += dt * 6; if (g.lens && g.g.position.z > camera.position.z - 0.9) { const [x, y] = lensSpots[lensN++ % 4]; splat(x * innerWidth, y * innerHeight); rig.shake = 0.5; g.g.visible = false; g.state = 'gone'; } else if (g.g.position.y < -6) { g.g.visible = false; g.state = 'gone'; } }
      if (g.state === 'dial') { g.g.rotation.y += dt * 0.5; const s = open === i ? 1.75 : 1.35; g.g.scale.setScalar(lerp(g.g.scale.x, s, 1 - Math.exp(-dt * 10))); pv.copy(g.g.position).project(camera); const b = dots[i]; b.style.transform = `translate(${Math.round((pv.x * 0.5 + 0.5) * innerWidth)}px, ${Math.round((-pv.y * 0.5 + 0.5) * innerHeight)}px) translate(-50%, -50%)`; }
    });
    if (H.sag > 0 && st.phase !== 'strain') H.sag = Math.max(st.phase === 'archive' ? 0 : 0.25, H.sag - dt * 0.12);
    // fireworks
    if (st.blast && t > st.fw) { const party = st.phase === 'party'; st.fw = t + (party ? 0.1 + Math.random() * 0.26 : 1.3 + Math.random() * 1.8) * (calm ? 3 : 1); const wide = Math.min(1, innerWidth / innerHeight / 1.6); const k = Math.random(); const at = party ? V((Math.random() - 0.5) * 13 * wide, 2.2 + Math.random() * 3.4, -9.5) : V(C.x + 1 + (Math.random() - 0.5) * 11 * wide, C.y - 1 + Math.random() * 3.6, C.z + 0.2); stage.fw.burst(at, cols[Math.random() * cols.length | 0], t, party ? 0.75 + Math.random() * 0.7 : 0.6, k < 0.16 ? 'grapes' : k < 0.34 ? 'ring' : 'ball'); if (Math.random() < 0.5) sound.play('boom', { gain: party ? 0.3 : 0.1, rate: 0.85 + Math.random() * 0.4, pan: Math.max(-1, Math.min(1, at.x / 9)) }); if (party && !calm) hamster.fur.uFlash.value.setHSL(Math.random(), 0.6, 0.5); }
    hamster.fur.uFlash.value.multiplyScalar(Math.exp(-dt * 5));
  }

  sound.preload(); reset(); st.phase = 'gate'; document.body.dataset.phase = 'gate'; { const x = tallNow() ? 0 : -1.75, y = tallNow() ? -1.0 : 0.3; shot(V(x, 0.3, tallNow() ? 11 : 9.9), V(x, y, 0), 3); }
  return { st, jump(phase) { reset(); hint(''); el.granny.classList.remove('on'); sound.hush(0); st.phase = phase; }, update, feed, begin, ring, hold, pop, celebrate, archive, openCard, quarters, garble, splat, stuff(n) { for (let i = 0; i < n; i++) { hamster.eat(i); st.eaten[i] = true; G[i].g.visible = false; G[i].state = 'gone'; } st.count = n; } };
}
