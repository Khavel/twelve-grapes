// All sound goes through here. Voices pass through a filter that closes as the mouth fills up.
const FILES = ['bell', 'quarter', 'slurp', 'munch', 'bonk', 'cork', 'cheer', 'boom', 'meow', 'splat', 'crowd', 'stretch', 'band',
  'p-hello', 'p-1', 'p-2', 'p-3', 'p-4', 'p-5', 'p-6', 'p-7', 'p-8', 'p-9', 'p-10', 'p-11', 'p-12', 'p-try', 'p-happy', 'p-ow', 'p-one', 'p-raisin',
  'g-quarters', 'g-now', 'g-chew', 'g-grape', 'g-cat', 'g-happy'];

export function createSound() {
  let ctx = null, master, voiceBus, analyser, wave, muted = false; const buf = {}; let voice = null, granny = null, raw = null;
  const fetchAll = () => { raw ||= Promise.all(FILES.map((f) => fetch(`audio/${f}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => [f, b]).catch(() => [f, null]))); return raw; };
  const api = {
    level: 0,
    preload: fetchAll,
    async start() {
      if (ctx) { await ctx.resume(); return; }
      ctx = new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume();
      const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.connect(ctx.destination);
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(comp);
      voiceBus = ctx.createGain(); voiceBus.gain.value = 1.25; analyser = ctx.createAnalyser(); analyser.fftSize = 512; wave = new Float32Array(512); voiceBus.connect(analyser); voiceBus.connect(master);
      const all = await fetchAll();
      await Promise.all(all.map(async ([f, b]) => { if (b) try { buf[f] = await ctx.decodeAudioData(b.slice(0)); } catch { /* a missing sound must not stop the show */ } }));
    },
    play(name, { gain = 1, rate = 1, pan = 0, loop = false, delay = 0, out = null } = {}) {
      if (!ctx || !buf[name]) return null;
      const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = buf[name]; s.playbackRate.value = rate; s.loop = loop; g.gain.value = gain; p.pan.value = pan;
      s.connect(g); g.connect(p); p.connect(out || master); s.start(ctx.currentTime + delay);
      return { s, g, dur: buf[name].duration / rate, stop(f = 0.08) { try { g.gain.setTargetAtTime(0, ctx.currentTime, f); s.stop(ctx.currentTime + f * 5); } catch { /* already stopped */ } } };
    },
    // Paquito. `full` 0..1 muffles him.
    say(name, full = 0, rate = 1.14) {
      if (!ctx || !buf[name]) return 0;
      voice?.stop(0.03);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9000 * Math.pow(0.17, full); lp.Q.value = 0.7 + full * 2.2;
      const boom = ctx.createBiquadFilter(); boom.type = 'peaking'; boom.frequency.value = 420; boom.gain.value = full * 8; boom.Q.value = 1.1;
      lp.connect(boom); boom.connect(voiceBus); voice = api.play(name, { rate, gain: 1 + full * 0.5, out: lp }); return voice.dur;
    },
    granny(name) { if (!ctx || !buf[name]) return 0; granny?.stop(0.03); granny = api.play(name, { pan: 0.55, gain: 1.05 }); return granny.dur; },
    tick() { if (!analyser) { api.level = 0; return; } analyser.getFloatTimeDomainData(wave); let s = 0; for (let i = 0; i < 512; i++) s += wave[i] * wave[i]; api.level = Math.min(1, Math.sqrt(s / 512) * 5.5); },
    mute(v) { muted = v; if (master) master.gain.setTargetAtTime(v ? 0 : 0.9, ctx.currentTime, 0.02); },
    get muted() { return muted; }, has: (n) => !!buf[n],
    hush(t = 0.2) { voice?.stop(t); granny?.stop(t); },
  };
  return api;
}
