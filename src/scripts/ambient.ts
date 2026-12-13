/**
 * ORTAM MÜZİĞİ — çizgi kurgusuna eşlik eden, tarayıcıda üretilen sakin bir
 * ses dokusu (Web Audio). Ses dosyası yoktur: sayfaya yük bindirmez, telif
 * sorunu doğurmaz ve kendini tekrar etmeden sürer. Yalnızca ziyaretçi "Ses"
 * düğmesine basınca yüklenir ve çalar (tarayıcılar kendiliğinden ses
 * çalınmasına izin vermez).
 *
 * Doku: yavaşça değişen dört akor (Re majör çevresi), üstünde seyrek çan
 * notaları, altta bir pes ses ve çok hafif bir "hava" hışırtısı; hepsi uzun
 * bir yankının içinde.
 */
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** Akorlar (MIDI): Dmaj9 · Bm11 · Gmaj7 · A6/9 — her biri CHORD saniye */
const CHORDS = [
  [50, 57, 64, 66, 69],
  [47, 54, 62, 64, 69],
  [43, 50, 59, 66, 69],
  [45, 52, 59, 61, 66],
];
const CHORD = 13;
/** Çan notaları: Re majör pentatonik */
const BELLS = [74, 76, 78, 81, 83, 86, 88];
const LEVEL = 0.5;

export function createAmbient() {
  const AC: typeof AudioContext = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AC();
  const master = ctx.createGain();
  master.gain.value = 0;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.ratio.value = 3;
  master.connect(comp).connect(ctx.destination);

  /* Yankı: üretilmiş, yumuşak sönümlü bir dürtü yanıtı */
  const len = Math.floor(ctx.sampleRate * 4.5);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      lp += (Math.random() * 2 - 1 - lp) * (0.5 - 0.42 * t); // geç yankı giderek koyulaşır
      d[i] = lp * (1 - t) ** 2.6;
    }
  }
  const verb = ctx.createConvolver();
  verb.buffer = ir;
  const wet = ctx.createGain();
  wet.gain.value = 0.9;
  verb.connect(wet).connect(master);
  const bus = ctx.createGain(); // kuru + yankıya giden ortak yol
  bus.connect(master);
  bus.connect(verb);

  /* Ped: her nota iki hafif akortsuz osilatör, yavaş açılıp kapanır */
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 900;
  tone.Q.value = 0.4;
  tone.connect(bus);
  const sweep = ctx.createOscillator(); // filtre çok yavaş nefes alır
  const sweepAmt = ctx.createGain();
  sweep.frequency.value = 0.04;
  sweepAmt.gain.value = 320;
  sweep.connect(sweepAmt).connect(tone.frequency);
  sweep.start();

  const pad = (midi: number, at: number, dur: number, gain: number) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + dur * 0.38);
    g.gain.setValueAtTime(gain, at + dur * 0.62);
    g.gain.linearRampToValueAtTime(0, at + dur * 1.35);
    g.connect(tone);
    for (const [type, cents] of [['sine', -6], ['triangle', 7]] as const) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = hz(midi);
      o.detune.value = cents;
      o.connect(g);
      o.start(at);
      o.stop(at + dur * 1.4);
    }
  };

  /* Çan: temiz bir sinüs, uzun kuyruk, gecikmeyle tekrar */
  const echo = ctx.createDelay(1);
  echo.delayTime.value = 0.46;
  const fb = ctx.createGain();
  fb.gain.value = 0.36;
  echo.connect(fb).connect(echo);
  echo.connect(bus);
  const bell = (midi: number, at: number) => {
    const g = ctx.createGain();
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.4 - 0.7;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(0.05, at + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0004, at + 5);
    g.connect(pan);
    pan.connect(bus);
    pan.connect(echo);
    for (const [mul, lvl] of [[1, 1], [2.01, 0.18]] as const) {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.frequency.value = hz(midi) * mul;
      og.gain.value = lvl;
      o.connect(og).connect(g);
      o.start(at);
      o.stop(at + 5.2);
    }
  };

  /* Hava: süzülmüş gürültü, neredeyse duyulmaz */
  const nb = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const air = ctx.createBufferSource();
  air.buffer = nb;
  air.loop = true;
  const airF = ctx.createBiquadFilter();
  airF.type = 'bandpass';
  airF.frequency.value = 1700;
  airF.Q.value = 0.5;
  const airG = ctx.createGain();
  airG.gain.value = 0.012;
  air.connect(airF).connect(airG).connect(bus);
  air.start();

  /* Zamanlayıcı: birkaç saniye ileriye nota yazar */
  let nextChord = 0;
  let nextBell = 0;
  let chord = 0;
  let timer = 0;
  let on = false;
  const plan = () => {
    const now = ctx.currentTime;
    while (nextChord < now + 3) {
      const notes = CHORDS[chord % CHORDS.length];
      notes.forEach((m, i) => pad(m, nextChord + i * 0.35, CHORD, i === 0 ? 0.085 : 0.05));
      pad(notes[0] - 12, nextChord, CHORD, 0.06); // pes
      chord++;
      nextChord += CHORD;
    }
    while (nextBell < now + 3) {
      bell(BELLS[Math.floor(Math.random() * BELLS.length)], nextBell);
      if (Math.random() < 0.3) bell(BELLS[Math.floor(Math.random() * BELLS.length)], nextBell + 0.23);
      nextBell += 2.6 + Math.random() * 5;
    }
  };

  const hidden = () => {
    if (!on) return;
    if (document.hidden) void ctx.suspend();
    else void ctx.resume();
  };
  document.addEventListener('visibilitychange', hidden);

  return {
    ctx,
    out: comp,
    async start() {
      on = true;
      await ctx.resume();
      const now = ctx.currentTime;
      if (nextChord < now) nextChord = now + 0.1;
      if (nextBell < now) nextBell = now + 4;
      plan();
      clearInterval(timer);
      timer = window.setInterval(plan, 1000);
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(LEVEL, now + 3);
    },
    stop() {
      on = false;
      clearInterval(timer);
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(0, now + 1.2);
      window.setTimeout(() => !on && void ctx.suspend(), 1400);
    },
  };
}
