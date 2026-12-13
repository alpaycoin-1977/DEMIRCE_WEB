/**
 * DUMAN — ana sayfa siluetinin açılış kurgusu (WebGL, tek tuval).
 *
 *   1. Duman belirir, yoğunlaşıp oturan bir kediye dönüşür; kedi kalkar,
 *      birkaç adım yürür ve yeniden dumana karışır.
 *   2. Aynı duman bir ağaca dönüşür, sonra o da dağılır.
 *   3. Duman binaları soldan sağa tek tek, zeminden çatıya doğru kurar;
 *      sonunda siluetin tamamı görünür.
 *   4. Bundan sonra ara ara ince bir duman binaların arasından geçer.
 *
 * Sayfayı yormaması için: asıl <img> yerinde durur (arama motorları ve
 * JavaScript'siz ziyaretçiler onu görür); tuval yalnızca süs katmanıdır.
 * Kurgu bitince tuval siluet çizmeyi bırakır, <img> geri gelir ve çizim
 * yalnızca duman geçerken, düşük çözünürlükte çalışır. Ekran dışında ve
 * gizli sekmede durur. "Hareketi azalt" ayarında hiç başlamaz.
 *
 * Dokular tools/make-smoke-assets.mjs ile üretilir.
 */
import shapesUrl from '~/assets/fx/shapes.png?url';
import revealUrl from '~/assets/fx/reveal.png?url';

/* ---- Kurgu süreleri (saniye) — ritmi buradan ayarlayın ---- */
const T = {
  enter: 1.6, // duman gelir
  catForm: 2.2, // kediye yoğunlaşır
  catSit: 1.5, // oturur
  catRise: 1.0, // kalkar
  catWalk: 3.0, // yürür
  catFade: 1.8, // dumana karışır
  treeForm: 2.4, // ağaca yoğunlaşır
  treeHold: 2.4, // ağaç durur
  treeFade: 1.8, // dağılır
  build: 10.0, // binalar tek tek kurulur
  settle: 1.4, // son duman çekilir
};
/** Kurgu bittikten sonra iki duman geçişi arasındaki bekleme (sn) ve geçiş süresi */
const WISP_GAP: [number, number] = [9, 17];
const WISP_LEN = 11;

const VERT = `attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}`;

const FRAG = `
precision highp float;
varying vec2 v;
uniform sampler2D uSky,uMap,uShapes;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uInk;
uniform vec4 uW;      // ağırlıklar: duman öbeği, oturan kedi, yürüyüş 1, yürüyüş 2
uniform float uTree;  // ağaç ağırlığı
uniform vec3 uPos;    // x (0-1), zemin y (0-1), kutu boyu (tuval yüksekliği = 1)
uniform vec2 uBlob;   // öbeğin yarıçapları (kutu birimi)
uniform float uForm;  // 0 serbest duman, 1 tam siluet
uniform float uAmt;   // şekil dumanının görünürlüğü
uniform float uReveal;// binaların belirme ilerlemesi
uniform float uSky1;  // 1: silueti tuval çizer
uniform float uFront; // belirme cephesindeki dumanın gücü
uniform vec3 uWisp;   // geçen duman: x, y, güç

float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}

const float RANGE=.12;
float field(vec2 b,float tile,vec3 pick){
  vec2 c=clamp(b,vec2(.004),vec2(.996));
  vec3 t=texture2D(uShapes,vec2((c.x+tile)*.5,c.y)).rgb;
  return (dot(t,pick)-.5)*2.*RANGE-length(b-c);
}
// Şeklin işaretli uzaklığı (içeride artı); q: kutu merkezli, zemin hizalı
float shape(vec2 q){
  vec2 b=vec2(q.x+.5,q.y+.918);
  float s=0.;
  if(uW.x>.001){s+=uW.x*(1.-length(vec2(q.x,q.y+.3)/uBlob))*min(uBlob.x,uBlob.y);}
  if(uW.y+uW.z+uW.w>.001){s+=field(b,0.,uW.yzw);}
  if(uTree>.001){s+=uTree*field(b,1.,vec3(1.,0.,0.));}
  return s;
}

void main(){
  float asp=uRes.x/uRes.y;
  vec2 p=vec2(v.x*asp,v.y);
  float t=uTime;

  // Akış: gürültü alanı yavaşça kıvrılır ve yükselir
  vec2 fl=vec2(t*.03,t*.055);
  vec2 w=vec2(fbm(p*1.5+fl+3.1),fbm(p*1.5-fl.yx+7.7))-.47;
  float n1=fbm(p*2.4+w*1.5+vec2(0.,t*.09))-.47;
  float n2=fbm(p*6.5+w*2.2+vec2(t*.04,t*.16))-.47;
  float n3=fbm(p*15.+w*3.+vec2(-t*.05,t*.22))-.47;

  // ---- Şekil dumanı ----
  vec2 q=vec2((p.x-uPos.x*asp)/uPos.z,(v.y-uPos.y)/uPos.z);
  q.x+=sin(t*1.1+q.y*3.4)*.008*(-q.y)*uForm; // tepeye doğru hafif salınım
  float s=shape(q+w*.05*(1.-uForm*.6));
  float amp=mix(.34,.03,uForm);
  float d=s+n1*amp+n2*amp*.55+n3*.012-mix(.07,0.,uForm);
  // Serbest duman: ortası yoğun, kenarı dağınık
  float loose=smoothstep(-.03,.3,d)*smoothstep(.12,.8,n1+.47+.5*(n2+.47))*.8;
  // Yoğunlaşmış siluet: kenarı tüten, içi dalgalı
  float solid=smoothstep(-.016,.014,d)*(.6+.22*smoothstep(0.,.07,d)+.55*n1+.3*n2);
  float smoke=mix(loose,clamp(solid,0.,.94),uForm);
  // Şekilden yükselen duman: aynı siluetin yukarı sürüklenmiş, dağılmış yankıları
  if(uForm>.02){
    float up1=shape(q+vec2(n1*.16,.05+.1*(n2+.47)));
    float up2=shape(q+vec2(n2*.2-n1*.1,.13+.16*(n1+.47)));
    float tr=smoothstep(-.05,.03,up1+n2*.08)*.26+smoothstep(-.07,.02,up2+n1*.14)*.15;
    smoke=max(smoke,tr*smoothstep(.22,.85,n2+.47+.5*(n1+.47))*uForm);
  }
  smoke*=uAmt;

  // ---- Siluet: duman binaları zeminden yukarı kurar ----
  vec4 mp=texture2D(uMap,v);
  vec4 sky=texture2D(uSky,v); // ön-çarpılmış alfa
  float still=fbm(p*3.1+11.)-.47; // zamanla değişmez: kenarlar titremez
  float edge=uReveal-mp.r+still*.17+n2*.035;
  float shown=smoothstep(0.,.045,edge)*uSky1;
  float born=smoothstep(.02,.16,edge); // yapı önce duman rengindedir, sonra ayrıntısı gelir
  // Duman, sırası gelen yapının yerinde önceden toplanır, yapı belirince çekilir
  float fe=uReveal-mp.b+still*.1+n1*.07;
  float band=smoothstep(-.2,-.03,fe)*(1.-smoothstep(.02,.12,min(fe,edge)))*smoothstep(.12,.42,mp.g)*uFront;
  float puff=(.16+.84*smoothstep(.42,1.12,n1+.47+.6*(n2+.47)+.25*(n3+.47)))*.7;
  float thick=smoothstep(-.15,0.,edge)*(1.-smoothstep(.03,.14,edge)); // belirmeden hemen önce duman koyulaşır
  smoke+=band*mix(puff,.9,thick*.8);

  // ---- Binaların arasından geçen duman ----
  if(uWisp.z>.001){
    vec2 wq=vec2((p.x-uWisp.x*asp)/1.05,(v.y-uWisp.y)/.2);
    float wd=(1.-length(wq))*.34+n1*.55+n2*.22;
    float wisp=smoothstep(.02,.34,wd)*smoothstep(.1,.8,n1+.47+.5*(n2+.47))*uWisp.z;
    wisp*=1.-sky.a*smoothstep(.62,.85,mp.g); // öndeki binaların arkasında kalır
    smoke+=wisp;
  }

  smoke=clamp(smoke,0.,1.)*.9;
  smoke*=smoothstep(0.,.05,v.x)*smoothstep(1.,.95,v.x)*smoothstep(0.,.07,v.y);
  vec3 col=mix(uInk*sky.a*.8,sky.rgb,born)*shown;
  float al=sky.a*shown;
  gl_FragColor=vec4(col*(1.-smoke)+uInk*smoke,al*(1.-smoke)+smoke);
}`;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = url;
  });
}

export interface SmokeOptions {
  canvas: HTMLCanvasElement;
  img: HTMLImageElement;
  /** Açılış kurgusu oynasın mı (yoksa doğrudan son hâl + ara ara duman) */
  intro: boolean;
  /** Kurgu durumu değişince: 'intro' oynuyor, 'idle' bitti */
  onState?: (s: 'intro' | 'idle') => void;
}

export async function startSmoke({ canvas, img, intro, onState }: SmokeOptions) {
  const root = document.documentElement;
  const ctx = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!ctx) throw new Error('webgl');
  const gl: WebGLRenderingContext = ctx;

  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n: string) => gl.getUniformLocation(prog, n);
  const u = {
    res: U('uRes'), time: U('uTime'), ink: U('uInk'), w: U('uW'), tree: U('uTree'), pos: U('uPos'), blob: U('uBlob'),
    form: U('uForm'), amt: U('uAmt'), reveal: U('uReveal'), sky1: U('uSky1'), front: U('uFront'), wisp: U('uWisp'),
  };

  const tex = (unit: number, name: string, src: TexImageSource | null, premultiply = false) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.uniform1i(U(name), unit);
  };

  const [shapes, map] = await Promise.all([loadImage(shapesUrl), loadImage(revealUrl)]);
  tex(1, 'uMap', map);
  tex(2, 'uShapes', shapes);
  tex(0, 'uSky', null);

  /* Siluet dokusu: <img> yüklenince, tuvalin ihtiyacı kadar küçültülerek */
  let skyReady = false;
  const loadSky = async () => {
    if (!img.complete || !img.naturalWidth) await new Promise((r) => img.addEventListener('load', r, { once: true }));
    try {
      await img.decode();
    } catch {
      /* yine de dene */
    }
    const max = Math.min(img.naturalWidth, 2048, gl.getParameter(gl.MAX_TEXTURE_SIZE));
    let src: TexImageSource = img;
    if (img.naturalWidth > max) {
      const c = document.createElement('canvas');
      c.width = max;
      c.height = Math.round((max * img.naturalHeight) / img.naturalWidth);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      src = c;
    }
    tex(0, 'uSky', src, true);
    skyReady = true;
  };
  const skyP = loadSky();

  /* Duman, sayfanın mürekkep rengindedir (açık temada koyu, koyu temada açık) */
  const ink = () => {
    const probe = document.createElement('i');
    probe.style.color = 'var(--ink)';
    canvas.parentElement!.appendChild(probe);
    const m = getComputedStyle(probe).color.match(/[\d.]+/g) || ['20', '20', '20'];
    probe.remove();
    gl.uniform3f(u.ink, +m[0] / 255, +m[1] / 255, +m[2] / 255);
  };
  ink();
  new MutationObserver(() => (ink(), draw())).observe(root, { attributes: true, attributeFilter: ['data-theme', 'class'] });

  /* ---- Boyut ---- */
  let scale = 1;
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2) * scale;
    const cap = Math.sqrt(2_400_000 / Math.max(1, r.width * r.height));
    const k = Math.min(dpr, cap);
    const w = Math.max(2, Math.round(r.width * k));
    const h = Math.max(2, Math.round(r.height * k));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    gl.uniform2f(u.res, w, h);
  };
  new ResizeObserver(() => (resize(), draw())).observe(canvas);

  /* ---- Kurgu ---- */
  const cuts: Record<string, number> = {};
  let acc = 0;
  for (const [k, d] of Object.entries(T)) {
    cuts[k] = acc;
    acc += d;
  }
  const END = acc;
  const seg = (k: keyof typeof T, t: number) => (t - cuts[k]) / T[k];

  let mode: 'intro' | 'idle' = intro ? 'intro' : 'idle';
  let clock = 0; // yalnızca çizerken ilerler
  let introT = 0;
  let wispAt = 3 + Math.random() * 4; // boşta: bir sonraki duman ne zaman
  let wispT = -1;
  let wispY = 0.6;
  let wispDir = 1;
  let held = false;

  const setMode = (m: 'intro' | 'idle') => {
    mode = m;
    scale = m === 'intro' ? 1 : 0.5;
    root.classList.toggle('fx-intro', m === 'intro');
    resize();
    onState?.(m);
  };

  function frame(dt: number) {
    clock += dt;
    gl.uniform1f(u.time, clock);
    let W = [0, 0, 0, 0];
    let tree = 0;
    let x = 0.5;
    let form = 0;
    let amt = 0;
    let blob: [number, number] = [0.5, 0.3];
    let reveal = -0.2;
    let front = 0;
    let sky1 = 0;
    let wisp: [number, number, number] = [0, 0, 0];

    if (mode === 'intro') {
      if (!held) introT += dt;
      const t = introT;
      const X0 = 0.4; // kedinin oturduğu yer
      const X1 = 0.53; // yürüyüp vardığı yer
      const XT = 0.5; // ağacın yeri
      if (t < cuts.catForm) {
        const k = ease(seg('enter', t));
        W = [1, 0, 0, 0];
        x = mix(0.16, X0, k);
        amt = k;
        blob = [0.55, 0.34];
      } else if (t < cuts.catSit) {
        const k = ease(seg('catForm', t));
        W = [1 - k, k, 0, 0];
        x = X0;
        form = k;
        amt = 1;
      } else if (t < cuts.catRise) {
        W = [0, 1, 0, 0];
        x = X0;
        form = 1;
        amt = 1;
      } else if (t < cuts.catWalk) {
        const k = ease(seg('catRise', t));
        W = [0, 1 - k, k, 0];
        x = X0;
        form = 1 - 0.72 * Math.sin(Math.PI * k); // dumana karışıp ayağa kalkmış olarak toplanır
        amt = 1;
      } else if (t < cuts.catFade) {
        const k = seg('catWalk', t);
        const step = 0.5 - 0.5 * Math.cos(k * Math.PI * 2 * 3); // altı adım; ilk duruşa dönerek biter
        W = [0, 0, 1 - step, step];
        x = mix(X0, X1, k);
        form = 1;
        amt = 1;
      } else if (t < cuts.treeForm) {
        const k = ease(seg('catFade', t));
        W = [k, 0, 1 - k, 0];
        x = mix(X1, XT + 0.02, k);
        form = 1 - k;
        amt = 1 - 0.25 * k;
        blob = [0.5, 0.4];
      } else if (t < cuts.treeHold) {
        const k = ease(seg('treeForm', t));
        W = [1 - k, 0, 0, 0];
        tree = k;
        x = mix(XT + 0.02, XT, k);
        form = k;
        amt = mix(0.75, 1, k);
        blob = [0.5, 0.4];
      } else if (t < cuts.treeFade) {
        tree = 1;
        x = XT;
        form = 1;
        amt = 1;
      } else if (t < cuts.build) {
        const k = ease(seg('treeFade', t));
        W = [k, 0, 0, 0];
        tree = 1 - k;
        x = XT;
        form = 1 - k;
        amt = 1 - k * 0.55;
        blob = [mix(0.5, 1.5, k), mix(0.4, 0.3, k)];
      } else {
        // Binalar kurulurken şekil dumanı yere yayılıp çekilir
        const k = clamp01(seg('build', t));
        W = [1, 0, 0, 0];
        x = XT;
        blob = [1.5 + k, 0.3];
        amt = 0.45 * (1 - ease(k * 3.5));
      }
      if (t >= cuts.build) {
        const k = clamp01(seg('build', t));
        reveal = mix(-0.08, 1.12, k);
        front = Math.min(1, k * 8) * (1 - ease(seg('settle', t)));
        sky1 = 1;
      }
      gl.uniform3f(u.pos, x, 0.965, 0.6);
      if (t >= END && skyReady) setMode('idle');
      // Siluet henüz inmediyse binalara geçmeden önce bekle
      if (t >= cuts.build && !skyReady) introT = cuts.build;
    } else {
      // Boşta: ara ara ince bir duman binaların arasından geçer
      if (wispT < 0 && clock >= wispAt) {
        wispT = 0;
        wispY = 0.5 + Math.random() * 0.3;
        wispDir = Math.random() < 0.5 ? 1 : -1;
      }
      if (wispT >= 0) {
        wispT += dt;
        const k = wispT / WISP_LEN;
        const along = mix(-0.35, 1.35, k);
        wisp = [wispDir > 0 ? along : 1 - along, wispY - 0.05 * k, Math.sin(Math.PI * clamp01(k)) * 0.62];
        if (k >= 1) {
          wispT = -1;
          wispAt = clock + WISP_GAP[0] + Math.random() * (WISP_GAP[1] - WISP_GAP[0]);
        }
      }
    }
    gl.uniform4f(u.w, W[0], W[1], W[2], W[3]);
    gl.uniform1f(u.tree, tree);
    gl.uniform2f(u.blob, blob[0], blob[1]);
    gl.uniform1f(u.form, form);
    gl.uniform1f(u.amt, amt);
    gl.uniform1f(u.reveal, reveal);
    gl.uniform1f(u.front, front);
    gl.uniform1f(u.sky1, sky1);
    gl.uniform3f(u.wisp, wisp[0], wisp[1], wisp[2]);
    draw();
  }
  function draw() {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /* ---- Döngü: yalnızca görünürken ve gerekirken çalışır ---- */
  let visible = true;
  let raf = 0;
  let timer = 0;
  let last = 0;
  let skip = false;
  const tick = (now: number) => {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    // Boşta saniyede ~30 kare yeter
    skip = mode === 'idle' && !skip;
    if (!skip) frame(mode === 'idle' ? dt * 2 : dt);
    schedule();
  };
  function schedule() {
    if (raf || timer) return;
    if (!visible || document.hidden) return;
    if (mode === 'idle' && wispT < 0) {
      // Duman yokken çizim tamamen durur; sıradaki geçişe kadar uyur
      const wait = Math.max(0, wispAt - clock) * 1000;
      frame(0);
      timer = window.setTimeout(() => {
        timer = 0;
        clock = wispAt;
        last = 0;
        raf = requestAnimationFrame(tick);
      }, wait);
      return;
    }
    raf = requestAnimationFrame(tick);
  }
  const halt = () => {
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    raf = timer = 0;
    last = 0;
  };
  const wake = () => (halt(), schedule());
  new IntersectionObserver(([e]) => ((visible = e.isIntersecting), wake()), { threshold: 0.05 }).observe(canvas);
  document.addEventListener('visibilitychange', wake);

  gl.uniform3f(u.pos, 0.5, 0.965, 0.6);
  setMode(mode);
  resize();
  root.classList.add('fx-run');
  if (mode === 'idle') await skyP;
  wake();

  return {
    /** Kurguyu baştan oynatır */
    replay() {
      introT = 0;
      held = false;
      wispT = -1;
      setMode('intro');
      wake();
    },
    /** Kurguyu atlayıp son hâle geçer */
    skip() {
      if (mode !== 'intro') return;
      void skyP.then(() => {
        wispAt = clock + 4;
        setMode('idle');
        wake();
      });
    },
    get mode() {
      return mode;
    },
    /** Sınama için: kurguyu verilen saniyeye sarar; hold ile orada bekletir */
    seek(t: number, hold = false) {
      introT = t;
      held = hold;
    },
    cuts,
    end: END,
  };
}
