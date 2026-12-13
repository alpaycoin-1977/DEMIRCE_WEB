/**
 * ÇİZGİLER — ana sayfa siluetinin açılış kurgusu (WebGL, tek tuval).
 *
 *   1. İnce, akışkan çizgiler belirir; yer yer eş yükselti eğrileri gibi bir
 *      topoğrafya oluşturur.
 *   2. Çizgiler bir yerde toplanıp bir kat planına dönüşür, sonra yeniden
 *      akışa karışır.
 *   3. Çizgiler bina kolajının dış hatlarına yönelir; her bina önce çizgi
 *      olarak belirir, sonra görselin kendisi gelir. Sonunda siluetin tamamı
 *      görünür.
 *   4. Bundan sonra çizgiler ara ara, binaların arkasından hafifçe geçer.
 *
 * Çizgiler sayfanın mürekkep renginde ama düşük karşıtlıkta çizilir (LINE).
 *
 * Sayfayı yormaması için: asıl <img> yerinde durur (arama motorları ve
 * JavaScript'siz ziyaretçiler onu görür); tuval yalnızca süs katmanıdır.
 * Kurgu bitince tuval siluet çizmeyi bırakır, <img> geri gelir ve çizim
 * yalnızca çizgiler geçerken çalışır. Ekran dışında ve gizli sekmede durur.
 * "Hareketi azalt" ayarında hiç başlamaz.
 *
 * Siluet haritası tools/make-line-assets.mjs ile üretilir.
 */
import cityUrl from '~/assets/fx/city.webp?url';

/* ---- Kurgu süreleri (saniye) — ritmi buradan ayarlayın ---- */
const T = {
  enter: 1.6, // çizgiler belirir
  topo: 3.6, // topoğrafya akar
  planForm: 2.6, // çizgiler plana toplanır
  planHold: 2.6, // plan durur
  planFade: 2.0, // plan akışa karışır
  build: 9.0, // binalar tek tek belirir
  settle: 2.0, // kalan çizgiler çekilir
};
/** Kurgu bittikten sonra iki çizgi geçişi arasındaki bekleme (sn) ve geçiş süresi */
const PASS_GAP: [number, number] = [8, 15];
const PASS_LEN = 13;
/** Çizgilerin karşıtlığı: 0 görünmez, 1 tam mürekkep */
const LINE = 0.2;
/** Planın yeri (tuvalin oranı olarak x, y) ve ölçeği */
const PLAN_BOX: [number, number, number] = [0.5, 0.66, 0.56];

/**
 * Kat planı: bir konut bloğunun tip katı. Doğru parçaları [x1, y1, x2, y2];
 * x 0–510 (çift sayı), y 0–255 arası bir ızgarada.
 */
function plan() {
  const S: number[] = [];
  const L = (x1: number, y1: number, x2: number, y2: number) => S.push(x1, y1, x2, y2);
  const R = (x1: number, y1: number, x2: number, y2: number) => (L(x1, y1, x2, y1), L(x2, y1, x2, y2), L(x2, y2, x1, y2), L(x1, y2, x1, y1));
  R(36, 47, 474, 207); // dış duvar
  R(42, 53, 468, 201); // iç yüz
  for (const y of [118, 136]) (L(42, y, 216, y), L(294, y, 468, y)); // koridor
  R(216, 92, 294, 162); // çekirdek
  R(222, 96, 250, 158); // merdiven
  for (let y = 102; y <= 152; y += 6) L(222, y, 250, y);
  for (const y of [98, 132]) (R(260, y, 288, y + 24), L(260, y, 288, y + 24), L(288, y, 260, y + 24)); // asansörler
  for (const x of [112, 184, 326, 398]) (L(x, 53, x, 118), L(x, 136, x, 201)); // daire ayrımları
  (L(254, 53, 254, 92), L(254, 162, 254, 201));
  // Daire içi bölmeler ve kapılar
  [[42, 112, 84], [112, 184, 156], [184, 254, 206], [254, 326, 304], [326, 398, 354], [398, 468, 426]].forEach(([a, b, tx], i) => {
    const left = i < 3;
    const s = left ? 1 : -1;
    const hx = tx + s * 6;
    (L(left ? a : tx, 88, left ? tx : b, 88), L(tx, 88, tx, 118));
    (L(left ? a : tx, 166, left ? tx : b, 166), L(tx, 136, tx, 166));
    (L(hx, 118, hx, 104), L(hx, 104, hx + s * 10, 108), L(hx + s * 10, 108, hx + s * 14, 118));
    (L(hx, 136, hx, 150), L(hx, 150, hx + s * 10, 146), L(hx + s * 10, 146, hx + s * 14, 136));
  });
  for (const [a, b] of [[60, 160], [350, 450]]) {
    (L(a, 47, a, 37), L(a, 37, b, 37), L(b, 37, b, 47)); // balkonlar
    (L(a, 207, a, 217), L(a, 217, b, 217), L(b, 217, b, 207));
  }
  return S;
}

const VERT = `attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}`;

const FRAG = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec2 v;
uniform sampler2D uSky,uMap,uPlanL,uPlanD;
uniform vec2 uRes;
uniform float uPx;     // bir CSS pikseli kaç tuval pikseli
uniform float uTime;
uniform vec3 uInk;
uniform float uLine;   // çizgi karşıtlığı
uniform float uTopo;   // serbest çizgilerin görünürlüğü
uniform float uPlan;   // çizgiler plana ne kadar toplandı
uniform vec3 uBox;     // plan: merkez x, y ve ölçek
uniform float uCity;   // çizgiler siluete ne kadar yönelir
uniform float uReveal; // binaların belirme ilerlemesi
uniform float uSky1;   // 1: silueti tuval çizer

float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){return .58*noise(p)+.28*noise(p*2.03+vec2(17.1,9.2))+.14*noise(p*4.1+vec2(3.7,31.4));}
float lum(vec4 c){return dot(c.rgb,vec3(.3333));}

void main(){
  float asp=uRes.x/uRes.y;
  vec2 p=vec2(v.x*asp,v.y);
  float t=uTime;

  // ---- Topoğrafya: yavaşça akan bir yükseklik alanının eş yükselti eğrileri ----
  vec2 w=vec2(fbm(p*.9+vec2(t*.021,4.)),fbm(p*.9+vec2(7.,-t*.017)))-.5;
  float h=fbm(p*1.15+w*.9+vec2(t*.011,-t*.007));
  float f=h*17.+t*.17;
  float echo=1.;
  float direct=0.;

  // ---- Plan: çizgiler duvarlara doğru daralıp üstlerine oturur ----
  if(uPlan>.001){
    vec2 q=vec2(p.x-uBox.x*asp,v.y-uBox.y)/uBox.z;
    float d=.7; // duvarlara uzaklık (önceden hesaplanmış, kaba doku)
    vec2 dq=vec2(q.x/3.5+.5,q.y/2.3+.5);
    if(dq.x>0.&&dq.x<1.&&dq.y>0.&&dq.y<1.)d=texture2D(uPlanD,dq).r*.7;
    float near=1.-smoothstep(.12,.6,d);
    float a=uPlan*near;
    f=mix(f,d*24.+(1.-uPlan)*5.,smoothstep(0.,.75,a));
    echo*=1.-smoothstep(.72,1.,uPlan)*near;
    vec2 lq=vec2(q.x/2.2+.5,q.y/1.1+.5); // planın kendisi (ekran çözünürlüğünde çizilmiş doku)
    if(lq.x>0.&&lq.x<1.&&lq.y>0.&&lq.y<1.)direct=texture2D(uPlanL,lq).a*smoothstep(.66,1.,uPlan)*1.9;
  }

  // ---- Siluet: çizgiler sırası gelen binanın dış hattına yönelir ----
  vec4 mp=texture2D(uMap,v);
  vec4 sky=texture2D(uSky,v); // ön-çarpılmış alfa
  float dS=mp.g*.4-.06; // dış hatta uzaklık (dışarıda artı)
  float still=fbm(p*3.1+11.)-.5; // zamanla değişmez: kenarlar titremez
  float edge=uReveal-mp.r+still*.09;
  if(uCity>.001){
    float nearC=1.-smoothstep(.03,.32,dS);
    float a=uCity*smoothstep(-.34,-.02,uReveal-(.06+.86*v.x))*nearC; // binalar soldan sağa belirir
    f=mix(f,dS*30.+(h-.5)*3.+(1.-a)*4.-t*.12,smoothstep(0.,.75,a));
  }

  // ---- Çizgi: alanın tam sayı düzeylerinde, sabit kalınlıkta ----
  float g=fwidth(f);
  float dl=abs(fract(f-.5)-.5)/max(g,1e-4);
  float ln=(1.-smoothstep(.45*uPx,1.25*uPx,dl))*(1.-smoothstep(.2,.5,g));
  float major=1.+.55*step(mod(floor(f+.5),5.),.5); // her beşinci eğri biraz belirgin
  float patch=mix(.28,1.,smoothstep(.36,.6,fbm(p*.55+vec2(t*.02,3.)))); // yer yer
  float A=max(ln*major*patch*echo*uTopo,direct)*uLine;

  // ---- Bina: önce çizgi olarak belirir, sonra görselin kendisi gelir ----
  float shown=smoothstep(0.,.05,edge);
  float born=smoothstep(.07,.24,edge);
  A*=1.-sky.a*born; // çizgiler biten binanın arkasında kalır
  if(uSky1>.5&&shown>.001&&born<.999){
    vec2 o=1.1*uPx/uRes;
    vec4 l=texture2D(uSky,v-vec2(o.x,0.)),r=texture2D(uSky,v+vec2(o.x,0.));
    vec4 u=texture2D(uSky,v-vec2(0.,o.y)),b=texture2D(uSky,v+vec2(0.,o.y));
    float e=length(vec2(lum(r)-lum(l),lum(b)-lum(u)))*2.4+length(vec2(r.a-l.a,b.a-u.a))*1.6;
    A=max(A,smoothstep(.05,.55,e)*shown*(1.-born)*min(1.,uLine*2.2));
  }

  A*=smoothstep(0.,.04,v.x)*smoothstep(1.,.96,v.x)*smoothstep(0.,.05,v.y)*smoothstep(1.,.985,v.y);
  float k=born*uSky1;
  gl_FragColor=vec4(sky.rgb*k*(1.-A)+uInk*A,sky.a*k*(1.-A)+A);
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

export interface LinesOptions {
  canvas: HTMLCanvasElement;
  img: HTMLImageElement;
  /** Açılış kurgusu oynasın mı (yoksa doğrudan son hâl + ara ara çizgiler) */
  intro: boolean;
  /** Kurgu durumu değişince: 'intro' oynuyor, 'idle' bitti */
  onState?: (s: 'intro' | 'idle') => void;
}

export async function startLines({ canvas, img, intro, onState }: LinesOptions) {
  const root = document.documentElement;
  const ctx = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!ctx) throw new Error('webgl');
  const gl: WebGLRenderingContext = ctx;
  if (!gl.getExtension('OES_standard_derivatives')) throw new Error('derivatives');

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
    res: U('uRes'), px: U('uPx'), time: U('uTime'), ink: U('uInk'), line: U('uLine'), topo: U('uTopo'),
    plan: U('uPlan'), box: U('uBox'), city: U('uCity'), reveal: U('uReveal'), sky1: U('uSky1'),
  };

  const tex = (unit: number, name: string, filter: number, fill: (t: number) => void) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    fill(gl.TEXTURE_2D);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.uniform1i(U(name), unit);
  };
  const fromImage = (src: TexImageSource, premultiply: boolean) => (t: number) => {
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply);
    gl.texImage2D(t, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  };
  const fromBytes = (w: number, bytes: Uint8Array) => (t: number) => {
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(t, 0, gl.RGBA, w, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
  };

  /* Plan iki dokudur: duvarlara uzaklık (kaba; çizgileri çeker) ve planın
     kendisi (ekran çözünürlüğünde, ince çizgi). İkisi de bir kez hesaplanır;
     böylece kare başına maliyet tek doku okumasıdır. */
  const segs = plan();
  const UNIT = 1.1 / 255; // ızgara birimi → plan birimi
  {
    const W = 256;
    const H = 168;
    const out = new Uint8Array(W * H * 4);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const qx = ((x + 0.5) / W - 0.5) * 3.5;
        const qy = ((y + 0.5) / H - 0.5) * 2.3;
        let d = 9;
        for (let i = 0; i < segs.length; i += 4) {
          const ax = segs[i] * UNIT - 1.1;
          const ay = segs[i + 1] * UNIT - 0.55;
          const bx = segs[i + 2] * UNIT - 1.1 - ax;
          const by = segs[i + 3] * UNIT - 0.55 - ay;
          const k = clamp01(((qx - ax) * bx + (qy - ay) * by) / (bx * bx + by * by));
          d = Math.min(d, Math.hypot(qx - ax - bx * k, qy - ay - by * k));
        }
        out[(y * W + x) * 4] = Math.round(clamp01(d / 0.7) * 255);
      }
    tex(3, 'uPlanD', gl.LINEAR, (t) => {
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(t, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, out);
    });
  }
  tex(2, 'uPlanL', gl.LINEAR, fromBytes(1, new Uint8Array(4)));
  let planW = 0;
  const drawPlan = (canvasH: number, k: number) => {
    const w = Math.min(2048, Math.max(64, Math.round(2.2 * PLAN_BOX[2] * canvasH)));
    if (w === planW) return;
    planW = w;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = Math.round(w / 2);
    const g = c.getContext('2d')!;
    g.strokeStyle = '#fff';
    g.lineWidth = Math.max(1, k);
    g.lineCap = 'square';
    g.beginPath();
    for (let i = 0; i < segs.length; i += 4) {
      // Yarım piksele oturt: yatay ve düşey çizgiler bulanmasın
      const X = (v: number) => Math.round((v / 510) * w) + 0.5;
      const Y = (v: number) => Math.round((v / 255) * c.height) + 0.5;
      g.moveTo(X(segs[i]), Y(segs[i + 1]));
      g.lineTo(X(segs[i + 2]), Y(segs[i + 3]));
    }
    g.stroke();
    gl.activeTexture(gl.TEXTURE2);
    fromImage(c, true)(gl.TEXTURE_2D);
  };
  gl.uniform3f(u.box, ...PLAN_BOX);
  gl.uniform1f(u.line, LINE);

  tex(1, 'uMap', gl.LINEAR, fromImage(await loadImage(cityUrl), false));
  tex(0, 'uSky', gl.LINEAR, fromBytes(1, new Uint8Array(4)));

  /* Siluet dokusu: <img> yüklenince, tuvalle aynı çözünürlükte (bire bir
     örnekleme: küçültme kırıklığı olmaz, çizgi çizimi temiz çıkar) */
  let skyReady = false;
  let skyW = 0;
  const drawSky = () => {
    if (!img.naturalWidth) return;
    const w = Math.min(canvas.width, img.naturalWidth, gl.getParameter(gl.MAX_TEXTURE_SIZE));
    if (w === skyW) return;
    skyW = w;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = Math.max(1, Math.round((w * canvas.height) / canvas.width));
    const g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, c.width, c.height);
    gl.activeTexture(gl.TEXTURE0);
    fromImage(c, true)(gl.TEXTURE_2D);
    skyReady = true;
  };
  const loadSky = async () => {
    if (!img.complete || !img.naturalWidth) await new Promise((r) => img.addEventListener('load', r, { once: true }));
    try {
      await img.decode();
    } catch {
      /* yine de dene */
    }
    drawSky();
  };
  const skyP = loadSky();

  /* Çizgiler sayfanın mürekkep rengindedir (açık temada koyu, koyu temada açık) */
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

  /* ---- Boyut: ince çizgi için ekranın gerçek çözünürlüğünde (üst sınırla) ---- */
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    const k = Math.min(Math.min(devicePixelRatio || 1, 2), Math.sqrt(2_600_000 / Math.max(1, r.width * r.height)));
    const w = Math.max(2, Math.round(r.width * k));
    const h = Math.max(2, Math.round(r.height * k));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    gl.uniform2f(u.res, w, h);
    gl.uniform1f(u.px, Math.max(1, k));
    drawPlan(h, k);
    if (skyReady) drawSky();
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
  let clock = Math.random() * 40; // yalnızca çizerken ilerler; her ziyarette başka bir arazi
  let introT = 0;
  let passAt = clock + 3 + Math.random() * 4; // boşta: bir sonraki geçiş ne zaman
  let passT = -1;
  let held = false;

  const setMode = (m: 'intro' | 'idle') => {
    mode = m;
    root.classList.toggle('fx-intro', m === 'intro');
    onState?.(m);
  };

  function frame(dt: number) {
    clock += dt;
    gl.uniform1f(u.time, clock);
    let topo = 0;
    let planK = 0;
    let city = 0;
    let reveal = -0.2;
    let sky1 = 0;

    if (mode === 'intro') {
      if (!held) introT += dt;
      const t = introT;
      topo = ease(seg('enter', t)) * (1 - ease(seg('settle', t)));
      if (t >= cuts.planForm && t < cuts.build) {
        planK = t < cuts.planHold ? ease(seg('planForm', t)) : t < cuts.planFade ? 1 : 1 - ease(seg('planFade', t));
      }
      if (t >= cuts.build) {
        city = 1;
        reveal = mix(-0.1, 1.14, clamp01(seg('build', t)));
        sky1 = 1;
      }
      if (t >= END && skyReady) setMode('idle');
      // Siluet henüz inmediyse binalara geçmeden önce bekle
      if (t >= cuts.build && !skyReady) introT = cuts.build;
    } else {
      // Boşta: çizgiler ara ara, binaların arkasından geçer
      reveal = 2;
      city = 0.55;
      if (passT < 0 && clock >= passAt) passT = 0;
      if (passT >= 0) {
        passT += dt;
        const k = passT / PASS_LEN;
        topo = Math.sin(Math.PI * clamp01(k)) ** 2 * 0.8;
        if (k >= 1) {
          passT = -1;
          passAt = clock + PASS_GAP[0] + Math.random() * (PASS_GAP[1] - PASS_GAP[0]);
        }
      }
    }
    gl.uniform1f(u.topo, topo);
    gl.uniform1f(u.plan, planK);
    gl.uniform1f(u.city, city);
    gl.uniform1f(u.reveal, reveal);
    gl.uniform1f(u.sky1, sky1);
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
    if (mode === 'idle' && passT < 0) {
      // Çizgi yokken çizim tamamen durur; sıradaki geçişe kadar uyur
      const wait = Math.max(0, passAt - clock) * 1000;
      frame(0);
      timer = window.setTimeout(() => {
        timer = 0;
        clock = Math.max(clock, passAt);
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
      passT = -1;
      setMode('intro');
      wake();
    },
    /** Kurguyu atlayıp son hâle geçer */
    skip() {
      if (mode !== 'intro') return;
      void skyP.then(() => {
        passAt = clock + 4;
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
