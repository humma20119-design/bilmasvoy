// «Men kimman?» sahnasi: haqiqiy suratdagi jonivorlar WebGL'da jonlantiriladi (nafas, dum, bosh, qadam),
// o'yinchi esa tumanli soya bo'lib yuradi. WebGL bo'lmasa — oddiy rasm chiziladi. (SVU)

const IMG = 'img/men/';
// size — rasm o'lchami; w — sahna kengligiga nisbatan; tail — holatlar bo'yicha dum asosi [x, y, pastki chegara, kuch]; neck — bo'yin
const ART = {
  it: { size: [535, 459], w: 0.33, tail: [[56, 172, 290, 0.35], [112, 132, 190, 0.4], [84, 120, 180, 1]], neck: [300, 172, 270, 388, 290] },
  qoy: { size: [479, 378], w: 0.33, neck: [343, 124, 320, 410, 220] },
  tovuq: { size: [502, 510], w: 0.23, neck: [312, 169, 285, 375, 260] },
  sichqon: { size: [628, 389], w: 0.27, neck: [253, 213, 240, 330, 330], dx: [0, -130, 0] },
};
// Joylar: [markaz x, oyoq y, tomon] — 0 chapda (o'ngga qaraydi), 1 o'ngda
export const SLOT = { it: [0.8, 0.66, 1], qoy: [0.2, 0.64, 0], tovuq: [0.17, 0.95, 0], sichqon: [0.84, 0.94, 1] };
const HOMES = { 1: [[0.5, 0.9]], 2: [[0.4, 0.92], [0.6, 0.92]], 3: [[0.36, 0.94], [0.5, 0.86], [0.64, 0.94]] };
const TINT = ['236,240,244', '255,206,120', '150,196,255'];

const VS = `attribute vec2 a;uniform vec2 view,pos,size;uniform float flip,rot,lift;varying vec2 v;
void main(){vec2 q=a*1.16-.08;v=q;vec2 p=vec2((q.x-.5)*flip,(q.y-1.))*size;float s=sin(rot),c=cos(rot);vec2 m=vec2(0.,-size.y*.4);p-=m;p=vec2(c*p.x-s*p.y,s*p.x+c*p.y)+m;
p+=pos-vec2(0.,lift);gl_Position=vec4(p.x/view.x*2.-1.,1.-p.y/view.y*2.,0,1);}`;
const FS = `precision highp float;varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform vec4 tl;uniform float nx,ny,n0,n1,nl;uniform float tail,br,head,lunge,al,far;
vec2 R(vec2 p,vec2 c,float a){p-=c;float s=sin(a),k=cos(a);return vec2(k*p.x-s*p.y,s*p.x+k*p.y)+c;}
void main(){vec2 p=v*px;float up=1.-smoothstep(px.y*.45,px.y*.88,p.y);p.x-=lunge*up;p.y+=br*up;
float hw=smoothstep(n0,n1,p.x)*(1.-smoothstep(nl*.65,nl,p.y));p=R(p,vec2(nx,ny),head*hw);
if(tl.w>0.){float tw=(1.-smoothstep(tl.x-34.,tl.x+9.,p.x))*(1.-smoothstep(tl.z-25.,tl.z,p.y));p=R(p,tl.xy,tail*tl.w*tw);}
vec2 u=p/px;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)discard;vec4 c=texture2D(t,u);
float g=.965+.02*sin(u.x*190.)+.014*sin(u.x*83.+1.);c*=1.-smoothstep(g-.02,g+.012,u.y);
vec3 tone=mix(vec3(1.06,1.,.9),vec3(.7,.75,.56),smoothstep(.3,1.,u.y));vec3 k=mix(c.rgb*tone,vec3(.72,.74,.66)*c.a,far);gl_FragColor=vec4(k,c.a)*al;}`;

const load = (src) =>
  new Promise((ok) => {
    const m = new Image();
    m.onload = () => ok(m);
    m.onerror = () => ok(null);
    m.src = src;
  });
const ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));

export function meadow(scene, seers, { souls: nSouls = 1, back = false } = {}) {
  scene.insertAdjacentHTML('afterbegin', `<img class="mk-bg" src="${IMG}otloq.webp" alt=""><canvas class="mk-gl"></canvas><canvas class="mk-fog"></canvas>`);
  const cg = scene.querySelector('.mk-gl');
  const cf = scene.querySelector('.mk-fog');
  const f2 = cf.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1;
  let gl = cg.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true });
  let U = null;
  if (gl) {
    const sh = (t, s) => {
      const o = gl.createShader(t);
      gl.shaderSource(o, s);
      gl.compileShader(o);
      return o;
    };
    const P = gl.createProgram();
    gl.attachShader(P, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(P);
    if (gl.getProgramParameter(P, gl.LINK_STATUS)) {
      gl.useProgram(P);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(P, 'a');
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const cache = {};
      U = (n) => (cache[n] ??= gl.getUniformLocation(P, n));
    } else gl = null;
  }
  const c2 = gl ? null : cg.getContext('2d');

  const beasts = seers.map((id, i) => ({ id, i, tex: [], res: null, d: null, t0: 0, x: 0, gone: false, alpha: 1 }));
  beasts.forEach((b) =>
    [0, 1, 2].forEach(async (n) => {
      const m = await load(`${IMG}${b.id}${n}.webp`);
      if (!m) return;
      if (!gl) return void (b.tex[n] = m);
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      b.tex[n] = t;
    }),
  );

  let W = 0;
  let H = 0;
  function size() {
    const r = Math.min(2, devicePixelRatio || 1);
    if (scene.clientWidth === W && scene.clientHeight === H) return;
    W = scene.clientWidth;
    H = scene.clientHeight;
    for (const c of [cg, cf]) {
      c.width = W * r;
      c.height = H * r;
    }
    f2.setTransform(r, 0, 0, r, 0, 0);
    if (gl) gl.viewport(0, 0, cg.width, cg.height);
    else c2.setTransform(r, 0, 0, r, 0, 0);
  }

  // back: qochgan jonivor qaytib keladi va munosabat tugagach holat tozalanadi (4–10-bo'limlar)
  const souls = HOMES[nSouls].map((home, i) => ({ home, tint: TINT[i], x: home[0], y: home[1], tx: home[0], ty: home[1], who: null, t0: 0, veil: 1 }));
  let demo = false; // kuzatish payti: faqat birinchi soya ko'rinadi

  function drawBeast(b, t) {
    const A = ART[b.id];
    const [sx, sy, side] = SLOT[b.id];
    const e = b.res ? t - b.t0 : 0;
    let pose = 0;
    let flip = side ? -1 : 1;
    let lift = 0;
    let rot = 0;
    let bark = 0;
    let wag = Math.sin(t * 1.7 + b.i) * 0.14;
    let head = Math.sin(t * 0.8 + b.i * 2) * 0.03;
    let br = Math.sin(t * 2.1 + b.i) * 1.8;
    const step = Math.floor(e * 9) % 2;
    b.x = 0;
    if (back && b.res === 'A' && e > 2.5) b.res = null;
    if (back && b.res === 'P' && e > 2.5) b.res = null;
    if (b.res === 'A' && e > 0) {
      if (e < 3.6) {
        pose = 1;
        const q = (e % 1.2) / 0.3;
        bark = q < 1 ? Math.sin(q * Math.PI) : q < 2 ? Math.sin((q - 1) * Math.PI) * 0.8 : 0;
        head += bark * 0.09;
        wag = Math.sin(t * 9) * 0.12;
      }
    } else if (b.res === 'Y' && e > 0) {
      const mv = ease(e / 1.1) * (back ? 1 - ease((e - 1.9) / 0.8) : 1);
      if (back && e > 2.8) b.res = null;
      b.x = mv * (b.id === 'it' ? 0.05 : 0.09) * (side ? -1 : 1);
      if (b.id === 'it') {
        pose = e < 6 ? 2 : 0;
        wag = Math.sin(t * 15) * 0.34;
      } else if (e < 1.1) {
        pose = b.id === 'sichqon' ? 1 : step ? 2 : 0;
        lift = Math.abs(Math.sin(e * 14)) * 2;
      } else pose = b.id === 'sichqon' ? 2 : 0;
      br *= 1.2;
    } else if (b.res === 'Q' && e > 0) {
      if (e < 0.28) lift = Math.sin((e / 0.28) * Math.PI) * H * 0.03;
      else if (back && e > 1.45) {
        const q = ease((e - 1.45) / 1.1);
        pose = b.id === 'sichqon' ? 1 : step ? 2 : 0;
        b.x = (side ? 1 : -1) * 0.5 * (1 - q);
        if (e > 2.6) b.res = null;
      } else {
        const q = e - 0.28;
        flip = -flip;
        pose = b.id === 'sichqon' ? 1 : step ? 1 : 2;
        b.x = (side ? 1 : -1) * (q * 0.25 + q * q * 0.5);
        lift = Math.abs(Math.sin(q * 15)) * H * 0.016;
        rot = Math.sin(q * 15) * 0.045;
        if (!back && q > 1.5) b.gone = true;
      }
    } else if (b.res === 'P' && e > 0) head += Math.sin(Math.min(1, e / 2.4) * Math.PI) * (b.id === 'it' ? -0.1 : 0.16);
    if (b.gone) return;
    const tex = b.tex[pose] || b.tex[0];
    if (!tex) return;
    const w = A.w * W * (sy < 0.7 ? 1 : 1.0);
    const h = (w * A.size[1]) / A.size[0];
    const x = (sx + b.x) * W + ((A.dx?.[pose] || 0) * (w / A.size[0]) * flip);
    const y = sy * H;
    // soya
    f2.save();
    f2.translate((sx + b.x) * W, y - h * 0.035);
    f2.scale(1, 0.17);
    const g = f2.createRadialGradient(0, 0, 0, 0, 0, w * 0.46);
    const da = lift > 3 ? 0.36 : 0.55;
    g.addColorStop(0, `rgba(14,24,8,${da})`);
    g.addColorStop(0.55, `rgba(14,24,8,${da * 0.6})`);
    g.addColorStop(1, 'rgba(14,24,8,0)');
    f2.fillStyle = g;
    f2.fillRect(-w * 0.5, -w * 0.5, w, w);
    f2.restore();
    if (!gl) {
      c2.save();
      c2.translate(x, y - lift);
      c2.scale(flip, 1);
      c2.drawImage(tex, -w / 2, -h, w, h);
      return c2.restore();
    }
    const s1 = (n, v) => gl.uniform1f(U(n), v);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform2f(U('view'), W, H);
    gl.uniform2f(U('pos'), x, y);
    gl.uniform2f(U('size'), w, h);
    gl.uniform2f(U('px'), A.size[0], A.size[1]);
    const T = A.tail?.[pose] || [0, 0, 0, 0];
    gl.uniform4f(U('tl'), T[0], T[1], T[2], T[3]);
    ['nx', 'ny', 'n0', 'n1', 'nl'].forEach((n, i) => s1(n, A.neck[i]));
    s1('flip', flip);
    s1('rot', calm * rot * flip);
    s1('lift', calm * lift);
    s1('tail', calm * wag);
    s1('br', calm * br);
    s1('head', calm * head);
    s1('lunge', calm * bark * 13);
    s1('al', 1);
    s1('far', sy < 0.7 ? 0.07 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function drawVeil(b, t) {
    const [sx, sy] = SLOT[b.id];
    b.vy = (b.vy || 0) + ((b.veil ? 1 : 0) - (b.vy || 0)) * 0.09;
    if (b.vy < 0.02) return;
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4 + t * 0.4;
      const r = W * 0.1;
      const x = sx * W + Math.cos(a) * W * 0.1 * (0.3 + (i % 5) / 5);
      const y = sy * H - H * 0.1 + Math.sin(a * 1.3) * H * 0.07;
      const g = f2.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(226,232,236,${0.85 * b.vy})`);
      g.addColorStop(1, 'rgba(226,232,236,0)');
      f2.fillStyle = g;
      f2.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  }

  function drawSoul(soul, t) {
    const rev = soul.who ? ease((t - soul.t0) / 1.6) : 0;
    const cx = soul.x * W;
    const by = soul.y * H;
    const h = H * 0.34;
    if (soul.img) {
      const z = nSouls > 1 && !demo ? 0.66 : 1;
      const k = Math.min((H * 0.42 * z) / soul.img.height, (W * 0.44 * z) / soul.img.width);
      const w = soul.img.width * k;
      const hh = soul.img.height * k;
      f2.save();
      f2.globalAlpha = ease((t - soul.t0 - 0.35) / 1.3);
      f2.filter = 'none';
      f2.save();
      f2.translate(cx, by - 4);
      f2.scale(1, 0.16);
      const g = f2.createRadialGradient(0, 0, 0, 0, 0, w * 0.55);
      g.addColorStop(0, 'rgba(12,20,8,.6)');
      g.addColorStop(1, 'rgba(12,20,8,0)');
      f2.fillStyle = g;
      f2.fillRect(-w, -w, 2 * w, 2 * w);
      f2.restore();
      f2.drawImage(soul.img, cx - w / 2, by - hh, w, hh);
      f2.restore();
    }
    const fade = Math.max(1 - rev, soul.haze || 0);
    if (fade <= 0.01) return;
    for (let i = 0; i < 30; i++) {
      const v = i / 30;
      const a = i * 2.4 + t * 0.35 * (i % 2 ? 1 : -1);
      const q = W * 0.075 * (1.15 - Math.abs(v - 0.55) * 0.9) * (1 + rev * 2.2);
      const x = cx + Math.cos(a) * q * (0.5 + rev);
      const y = by - v * h * (1 + rev * 0.4) - 6 + Math.sin(a * 1.3) * 5;
      const r = q * (1.1 + 0.22 * Math.sin(t * 1.1 + i));
      const g = f2.createRadialGradient(x, y, 0, x, y, r);
      const dark = i % 3 === 0;
      g.addColorStop(0, dark ? `rgba(58,66,80,${0.46 * fade})` : `rgba(${soul.tint},${0.33 * fade})`);
      g.addColorStop(1, dark ? 'rgba(58,66,80,0)' : `rgba(${soul.tint},0)`);
      f2.fillStyle = g;
      f2.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  }

  let last = 0;
  const now = () => performance.now() / 1000;
  function frame() {
    if (!scene.isConnected) return gl?.getExtension('WEBGL_lose_context')?.loseContext();
    size();
    const t = now();
    const dt = Math.min(0.05, t - last);
    last = t;
    for (const s of souls) {
      s.x += (s.tx - s.x) * Math.min(1, dt * 3.2);
      s.y += (s.ty - s.y) * Math.min(1, dt * 3.2);
    }
    f2.clearRect(0, 0, W, H);
    if (gl) {
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    } else c2.clearRect(0, 0, W, H);
    [...beasts].sort((a, b) => SLOT[a.id][1] - SLOT[b.id][1]).forEach((b) => drawBeast(b, t));
    (demo ? souls.slice(0, 1) : [...souls].sort((a, b) => a.y - b.y)).forEach((s) => drawSoul(s, t));
    if (back) beasts.forEach((b) => drawVeil(b, t));
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return {
    /** Soya jonivorga yaqinlashadi (d: 'n' yaqin, 'f' uzoq), jonivor 1 soniyadan keyin munosabat bildiradi. */
    meet(id, d, res, u = 0) {
      const soul = souls[u];
      const [sx, sy, side] = SLOT[id];
      const near = d === 'n';
      soul.tx = near ? sx + (side ? -0.25 : 0.25) : 0.5 + (sx - 0.5) * -0.25;
      soul.ty = near ? sy + 0.01 : 0.84;
      const b = beasts.find((x) => x.id === id);
      b.res = res;
      b.t0 = now() + 0.95;
      setTimeout(() => ([soul.tx, soul.ty] = soul.home), back ? 2600 : 3000);
    },
    /** Jonivor soya qimirlamasdan munosabat bildiradi (kuzatish va guvohlar uchun) */
    act(id, res, delay = 0) {
      const b = beasts.find((x) => x.id === id);
      b.res = res;
      b.t0 = now() + delay;
    },
    veil(id) {
      beasts.forEach((b) => (b.veil = b.id === id));
    },
    /** Kuzatish: birinchi soya o'rnida tanlangan qiyofa turadi (null — kuzatish tugadi) */
    async show(who, haze = 0) {
      const m = who && (await load(`${IMG}${ART[who] ? `${who}0` : who}.webp`));
      demo = Boolean(who);
      Object.assign(souls[0], { who, img: m || null, t0: now() - 1, haze, x: 0.5, y: 0.93, tx: 0.5, ty: 0.93 });
      if (!who) [souls[0].tx, souls[0].ty] = souls[0].home;
    },
    reset() {
      beasts.forEach((b) => Object.assign(b, { res: null, gone: false }));
      demo = false;
      beasts.forEach((b) => (b.veil = false));
      souls.forEach((s) => Object.assign(s, { tx: s.home[0], ty: s.home[1], who: null, img: null, haze: 0 }));
    },
    async reveal(who, u = 0) {
      const m = await load(`${IMG}${ART[who] ? `${who}0` : who}.webp`);
      Object.assign(souls[u], { who, img: m, t0: now(), haze: 0, tx: nSouls > 1 ? (nSouls === 2 ? [0.36, 0.64] : [0.33, 0.52, 0.69])[u] : 0.5, ty: 0.95 });
    },
  };
}
