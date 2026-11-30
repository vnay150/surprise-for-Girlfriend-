const $ = (id) => document.getElementById(id);
const cv = $("sky");
let ctx = cv.getContext("2d");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
$("name").textContent = NAAM;
const rnd = (a, b) => a + Math.random() * (b - a);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

let W, H, U, B, SX;
function resize() {
  const d = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth;
  H = innerHeight;
  cv.width = W * d;
  cv.height = H * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
  U = Math.min(W * 0.5, H * 0.34);
  B = Math.max(W, H) * 0.6;
  SX = Math.min(Math.max(W / H, 1), 1.8);
}
addEventListener("resize", resize);
resize();

function glow(rgb) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d"),
    r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.18, `rgba(${rgb},.95)`);
  r.addColorStop(0.45, `rgba(${rgb},.22)`);
  r.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return c;
}
const ICE = glow("175,195,255"),
  GOLD = glow("255,205,120"),
  ROSE = glow("255,95,150"),
  PINK = glow("255,160,200");

/* peeche ke taare: ek gole ke andar 3D mein */
const far = Array.from({ length: 850 }, () => {
  const u = rnd(-1, 1),
    a = rnd(0, Math.PI * 2),
    s = Math.sqrt(1 - u * u),
    r = rnd(1.3, 2.7);
  return {
    x: r * s * Math.cos(a),
    y: r * u,
    z: r * s * Math.sin(a),
    size: rnd(2, 8),
    ph: rnd(0, 7),
    sp: rnd(0.6, 2.4),
    img: Math.random() < 0.12 ? GOLD : ICE,
  };
});

/* sandesh wale taare */
const SPOTS = [
  [-0.55, -0.52, 0.1],
  [0.42, -0.62, -0.3],
  [0.05, -0.22, 0.35],
  [-0.68, 0.14, -0.35],
  [0.66, 0.06, 0.2],
  [-0.3, 0.55, 0.25],
  [0.38, 0.5, -0.15],
];
const msgs = SANDESH.map((m, i) => {
  const [x, y, z] = SPOTS[i % SPOTS.length];
  const el = document.createElement("button");
  el.className = "star";
  el.hidden = true;
  el.setAttribute("aria-label", "Taara " + (i + 1));
  el.onclick = () => openStar(i);
  $("stars").appendChild(el);
  return { x, y, z, title: m[0], text: m[1], el, seen: false, sx: 0, sy: 0 };
});

/* 3D dil: (x² + 9/4·y² + z² − 1)³ − x²z³ − 9/80·y²z³ = 0 */
const heartF = (x, y, z) =>
  Math.pow(x * x + 2.25 * y * y + z * z - 1, 3) - x * x * z * z * z - 0.1125 * y * y * z * z * z;
const heart = Array.from({ length: 1500 }, (_, i) => {
  const u = rnd(-1, 1),
    a = rnd(0, Math.PI * 2),
    s = Math.sqrt(1 - u * u),
    d = [s * Math.cos(a), s * Math.sin(a), u];
  let lo = 0,
    hi = 2;
  for (let k = 0; k < 22; k++) {
    const m = (lo + hi) / 2;
    heartF(d[0] * m, d[1] * m, d[2] * m) < 0 ? (lo = m) : (hi = m);
  }
  const r = lo * (i % 6 ? 1 : rnd(0.5, 0.95));
  return {
    x: d[0] * r * 0.78,
    y: -d[2] * r * 0.78 + 0.06,
    z: d[1] * r * 0.78,
    fx: rnd(-1.7, 1.7),
    fy: rnd(-1.7, 1.7),
    fz: rnd(-1, 1.4),
    size: rnd(5, 11),
    img: i % 11 === 0 ? GOLD : i % 3 ? ROSE : PINK,
    lag: rnd(0, 0.35),
  };
});

let area = { u: 100, mid: 0, sx: 1 },
  finalY = 0,
  mode = "intro",
  yaw = 0,
  pitch = 0,
  vyaw = 0,
  dragYaw = 0,
  dragPitch = 0,
  drag = null;
let morph = 0,
  cx = 0,
  cy = 0,
  zoom = 1,
  focus = null,
  bursts = [],
  shoot = null,
  last = 0,
  nextBurst = 0;
const isHeart = () => mode === "heart" || mode === "ask" || mode === "yes";

cv.addEventListener("pointerdown", (e) => {
  drag = { x: e.clientX, y: e.clientY };
  vyaw = 0;
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const dx = (e.clientX - drag.x) / W,
    dy = (e.clientY - drag.y) / H;
  drag = { x: e.clientX, y: e.clientY };
  if (isHeart()) {
    dragYaw += dx * 5;
    vyaw = dx * 5;
  } else dragYaw = Math.max(-0.5, Math.min(0.5, dragYaw + dx * 1.8));
  dragPitch = Math.max(-0.4, Math.min(0.4, dragPitch + dy * 1.2));
});
["pointerup", "pointercancel"].forEach((n) => cv.addEventListener(n, () => (drag = null)));

function project(x, y, z, ry, rx, unit, stretch) {
  x *= stretch;
  const c = Math.cos(ry),
    s = Math.sin(ry),
    x1 = x * c - z * s,
    z1 = x * s + z * c;
  const c2 = Math.cos(rx),
    s2 = Math.sin(rx),
    y1 = y * c2 - z1 * s2,
    z2 = y * s2 + z1 * c2;
  const k = 3 / (3 + z2);
  return k <= 0 || k > 8
    ? null
    : { x: W / 2 + cx + x1 * unit * k * zoom, y: H / 2 + cy + y1 * unit * k * zoom, k, z: z2 };
}
function dot(img, x, y, size, alpha) {
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
}
function burst() {
  const x = rnd(-0.9, 0.9),
    y = rnd(-0.8, 0.5),
    z = rnd(-0.4, 0.6),
    img = [GOLD, ROSE, PINK, ICE][Math.floor(rnd(0, 4))];
  for (let i = 0; i < 80; i++) {
    const u = rnd(-1, 1),
      a = rnd(0, 7),
      s = Math.sqrt(1 - u * u),
      v = rnd(0.35, 0.75);
    bursts.push({ x, y, z, vx: s * Math.cos(a) * v, vy: u * v, vz: s * Math.sin(a) * v, life: 1, img });
  }
}

/* 3D chidiya: left se aati hai, gale mein photo latkaye, right se nikal jaati hai */
const rot = ([x, y, z]) => {
  const x1 = x * 0.921 + z * 0.389,
    z1 = -x * 0.389 + z * 0.921; /* thoda saamne ki taraf mudi hui */
  return [x1, y * 0.961 - z1 * 0.276, z1 * 0.961 + y * 0.276]; /* halka upar se nazara */
};
const LIGHT = [-0.3, -0.75, -0.59];
function ball(cx, cy, rx, ry, rz, rgb) {
  const out = [],
    N = 16,
    M = 10;
  const at = (i, j) => {
    const a = (i / N) * Math.PI * 2,
      b = (j / M) * Math.PI - Math.PI / 2;
    return [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)];
  };
  for (let i = 0; i < N; i++)
    for (let j = 0; j < M; j++) {
      const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)],
        m = at(i + 0.5, j + 0.5);
      const n = rot([m[0] / rx, m[1] / ry, m[2] / rz]),
        len = Math.hypot(...n);
      const lit = 0.62 + 0.38 * Math.max(0, (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / len);
      out.push({
        pts: q.map((v) => [cx + v[0] * rx, cy + v[1] * ry, v[2] * rz]),
        col: `rgb(${rgb.map((c) => Math.round(c * lit))})`,
      });
    }
  return out;
}
const BODY = [
  ...ball(0, 0, 0.64, 0.28, 0.26, [240, 242, 255]),
  ...ball(0.5, -0.16, 0.22, 0.2, 0.17, [244, 244, 255]),
  ...ball(0.74, -0.34, 0.21, 0.19, 0.18, [250, 248, 255]),
];
const tri = (a, b, c, col) => ({ pts: [a, b, c], col });
const TIP = [1.18, -0.29, 0];
BODY.push(
  tri([0.91, -0.42, 0], [0.91, -0.31, -0.08], TIP, "#ffc65c"),
  tri([0.91, -0.31, -0.08], [0.91, -0.26, 0], TIP, "#e8962f"),
  tri([0.91, -0.42, 0], [0.91, -0.31, 0.08], TIP, "#f0ab45"),
  tri([0.91, -0.31, 0.08], [0.91, -0.26, 0], TIP, "#d9852a"),
);
[-0.34, -0.17, 0, 0.17, 0.34].forEach((z, i) =>
  BODY.push(
    tri(
      [-0.5, -0.07, z * 0.2],
      [-0.5, 0.08, z * 0.2],
      [-1.22 + Math.abs(z) * 0.35, -0.12, z],
      i % 2 ? "#ffc4d8" : "#eef0ff",
    ),
  ),
);

function wing(side, a, b) {
  const P = (x, r, s) => [
    x,
    -0.1 - Math.sin(a) * Math.min(r, 0.7) - Math.sin(b) * s,
    side * (0.2 + Math.cos(a) * Math.min(r, 0.7) + Math.cos(b) * s),
  ];
  const z = side;
  const inner = {
    pts: [P(0.38, 0, 0), P(0.34, 0.7, 0), P(-0.42, 0.7, 0), P(-0.38, 0, 0)],
    col: z < 0 ? "#f7f6ff" : "#c9cbee",
    edge: true,
  };
  const outer = {
    pts: [
      P(0.34, 0.7, 0),
      P(0.2, 0.7, 0.45),
      P(-0.2, 0.7, 0.95),
      P(-0.34, 0.7, 0.68),
      P(-0.46, 0.7, 0.72),
      P(-0.46, 0.7, 0.42),
      P(-0.6, 0.7, 0.42),
      P(-0.52, 0.7, 0.18),
      P(-0.42, 0.7, 0),
    ],
    col: z < 0 ? "#ffcadd" : "#d3a6cf",
    edge: true,
  };
  return [inner, outer];
}
const photo = $("introPhoto");
let bird = { p: 0, wait: 0.8, flights: 0 };
function drawBird(t, dt) {
  if (!$("lock").hidden || mode !== "intro" || bird.flights >= 2) return;
  if (bird.wait > 0) {
    bird.wait -= dt;
    return;
  }
  bird.p += dt / (calm ? 10 : 6.5);
  if (bird.p >= 1) {
    bird.p = 0;
    bird.wait = 1.5;
    bird.flights++;
    return;
  }
  const base = Math.max(48, Math.min(W, H) * 0.125);
  const S = base * (0.85 + 0.3 * Math.sin(bird.p * Math.PI));
  const x = -base * 2.2 + (W + base * 4.4) * bird.p;
  const flap = t * (calm ? 4 : 7.5);
  const y =
    Math.max(H * 0.12, base * 1.05) + Math.sin(bird.p * Math.PI * 3) * H * 0.035 + Math.sin(flap) * S * 0.07;
  const to2 = (v) => {
    const r = rot(v),
      k = 6 / (6 + r[2]);
    return [x + r[0] * S * k, y + r[1] * S * k, r[2]];
  };

  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 18; i++)
    dot(
      i % 3 ? PINK : GOLD,
      x - S * (1.2 + i * 0.13),
      y + Math.sin(t * 5 - i * 0.8) * S * 0.12,
      S * (0.17 - i * 0.007),
      0.9 - i / 20,
    );
  ctx.globalCompositeOperation = "source-over";
  ctx.globalAlpha = 1;
  ctx.lineJoin = "round";

  const a = Math.sin(flap) * 0.8,
    b = Math.sin(flap - 0.8) * 1.0;
  const faces = [...BODY, ...wing(-1, a, b), ...wing(1, a, b)]
    .map((f) => {
      const q = f.pts.map(to2);
      return { q, col: f.col, edge: f.edge, z: q.reduce((s, v) => s + v[2], 0) / q.length };
    })
    .sort((m, n) => n.z - m.z);
  for (const f of faces) {
    ctx.beginPath();
    f.q.forEach((v, i) => (i ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1])));
    ctx.closePath();
    ctx.fillStyle = f.col;
    ctx.fill();
    ctx.strokeStyle = f.edge ? "rgba(150,120,190,.55)" : f.col;
    ctx.lineWidth = f.edge ? 1 : 0.8;
    ctx.stroke();
  }
  const eye = to2([0.82, -0.39, -0.18]);
  ctx.fillStyle = "#1b1438";
  ctx.beginPath();
  ctx.arc(eye[0], eye[1], S * 0.042, 0, 7);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(eye[0] + S * 0.012, eye[1] - S * 0.012, S * 0.014, 0, 7);
  ctx.fill();

  /* gale ka haar aur jhoolti photo */
  const n1 = to2([0.5, -0.33, -0.15]),
    n2 = to2([0.68, -0.18, -0.17]);
  const swing = 0.08 + Math.sin(t * 2.8) * 0.17,
    len = S * 0.55;
  const hx = (n1[0] + n2[0]) / 2 - Math.sin(swing) * len,
    hy = (n1[1] + n2[1]) / 2 + Math.cos(swing) * len;
  ctx.strokeStyle = "#ffd68a";
  ctx.lineWidth = Math.max(1.5, S * 0.022);
  ctx.beginPath();
  ctx.moveTo(n1[0], n1[1]);
  ctx.quadraticCurveTo(n1[0] - S * 0.04, n2[1] + S * 0.1, hx, hy);
  ctx.lineTo(n2[0], n2[1]);
  ctx.quadraticCurveTo((n1[0] + n2[0]) / 2, n2[1] - S * 0.02, n1[0], n1[1]);
  ctx.stroke();

  const w = S * 1.05,
    h = w / 1.2,
    r = w * 0.14,
    e = Math.max(3, w * 0.05);
  const box = (px, py, bw, bh, rad) => {
    ctx.beginPath();
    ctx.moveTo(px + rad, py);
    ctx.arcTo(px + bw, py, px + bw, py + bh, rad);
    ctx.arcTo(px + bw, py + bh, px, py + bh, rad);
    ctx.arcTo(px, py + bh, px, py, rad);
    ctx.arcTo(px, py, px + bw, py, rad);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(swing);
  ctx.transform(0.9 + 0.1 * Math.cos(t * 1.9), 0, 0, 1, 0, 0);
  ctx.shadowColor = "rgba(255,111,159,.9)";
  ctx.shadowBlur = 22;
  box(-w / 2 - e, -e, w + 2 * e, h + 2 * e, r + e);
  ctx.fillStyle = "#fff4df";
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#ffc65c";
  ctx.lineWidth = 2;
  ctx.stroke();
  box(-w / 2, 0, w, h, r);
  ctx.clip();
  if (photo.complete && photo.naturalWidth) {
    const sw = Math.min(photo.naturalWidth, photo.naturalHeight * 1.2),
      sh = sw / 1.2;
    ctx.drawImage(
      photo,
      (photo.naturalWidth - sw) / 2,
      (photo.naturalHeight - sh) / 2,
      sw,
      sh,
      -w / 2,
      0,
      w,
      h,
    );
  }
  ctx.restore();
  ctx.fillStyle = "#ffd68a";
  ctx.beginPath();
  ctx.arc(hx, hy - e, Math.max(3, S * 0.045), 0, 7);
  ctx.fill();
}

/* ====== 3D dharti aur chaand: location ka safar ====== */
const gv = $("globe"),
  fxc = $("fx"),
  fx = fxc.getContext("2d"),
  pinEl = $("pin");
const gl = gv.getContext("webgl");
let GD = 1,
  uni = {},
  E = null;
function sizeLayers() {
  const d = Math.min(devicePixelRatio || 1, 2);
  fxc.width = W * d;
  fxc.height = H * d;
  fx.setTransform(d, 0, 0, d, 0, 0);
  GD = Math.min(devicePixelRatio || 1, 1.5);
  gv.width = W * GD;
  gv.height = H * GD;
  if (gl) gl.viewport(0, 0, gv.width, gv.height);
}
addEventListener("resize", sizeLayers);
sizeLayers();

function moonTexture() {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#b9b8c0";
  g.fillRect(0, 0, 1024, 512);
  const spot = (x, y, r, stops) =>
    [-1024, 0, 1024].forEach((o) => {
      const q = g.createRadialGradient(x + o, y, 0, x + o, y, r);
      stops.forEach((s) => q.addColorStop(...s));
      g.fillStyle = q;
      g.beginPath();
      g.arc(x + o, y, r, 0, 7);
      g.fill();
    });
  for (let i = 0; i < 22; i++)
    spot(rnd(0, 1024), rnd(110, 400), rnd(40, 110), [
      [0, "rgba(90,88,105,.65)"],
      [0.7, "rgba(100,98,115,.4)"],
      [1, "rgba(100,98,115,0)"],
    ]);
  for (let i = 0; i < 480; i++) {
    const r = Math.pow(Math.random(), 3) * 34 + 2;
    spot(rnd(0, 1024), rnd(0, 512), r, [
      [0, "rgba(95,94,105,.5)"],
      [0.65, "rgba(120,119,130,.35)"],
      [0.82, "rgba(240,238,235,.65)"],
      [1, "rgba(200,200,205,0)"],
    ]);
  }
  return c;
}
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 res; uniform vec3 eb, mb; uniform vec2 er; uniform float spin, time;
uniform sampler2D et, mt;
const float PI = 3.14159265;
const vec3 L = vec3(-.50,.42,.76);
float hash(vec3 p){ p = fract(p*.3183099 + .1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x), mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x), mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
vec2 uv(vec3 w, float lon){ return vec2(fract((atan(w.x,w.z)+lon)/(2.*PI)+.5), .5-asin(clamp(w.y,-1.,1.))/PI); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y);
  vec4 o = vec4(0.);
  vec2 d = (p - eb.xy)/eb.z; float r = length(d);
  if (r < 1.){
    vec3 n = vec3(d.x, -d.y, sqrt(1.-r*r));
    float c = cos(er.x), s = sin(er.x);
    vec3 w = vec3(n.x, n.y*c + n.z*s, -n.y*s + n.z*c);
    vec3 col = texture2D(et, uv(w, er.y)).rgb;
    float a = er.y + time*.025, ca = cos(a), sa = sin(a);
    vec3 q = vec3(w.x*ca + w.z*sa, w.y, -w.x*sa + w.z*ca);
    float cl = noise(q*3.5)*.55 + noise(q*8.)*.3 + noise(q*19.)*.15;
    col = mix(col, vec3(1.), smoothstep(.54,.78,cl)*.75);
    col *= .34 + .88*max(dot(n,L),0.);
    col += vec3(.3,.6,1.)*pow(1.-n.z,2.4)*.85;
    o = vec4(col, smoothstep(1., 1.-1.5/eb.z, r));
  }
  if (r >= 1.-1.5/eb.z && r < 1.22){
    float g = pow(clamp((1.22-r)/.22, 0., 1.), 2.4)*.75;
    o = vec4(mix(vec3(.35,.65,1.), o.rgb, o.a), max(o.a, g));
  }
  o.rgb *= o.a;
  vec2 m = (p - mb.xy)/mb.z; float k = length(m);
  if (k < 1.){
    vec3 n = vec3(m.x, -m.y, sqrt(1.-k*k));
    vec3 col = texture2D(mt, uv(n, spin)).rgb * (.3 + .85*max(dot(n,L),0.));
    float a = smoothstep(1., 1.-1.5/mb.z, k);
    o = vec4(col*a, a) + o*(1.-a);
  } else if (k < 1.18){
    float g = pow((1.18-k)/.18, 2.)*.3;
    o += vec4(vec3(.9,.9,1.)*g, g)*(1.-o.a);
  }
  gl_FragColor = o;
}`;
if (gl) {
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    return s;
  };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }"));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(pr);
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(pr, "a");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  ["res", "eb", "mb", "er", "spin", "time", "et", "mt"].forEach(
    (n) => (uni[n] = gl.getUniformLocation(pr, n)),
  );
  const tex = (unit, src) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  };
  const img = new Image();
  img.onload = () => tex(0, img);
  img.src = EARTH_IMG;
  tex(1, moonTexture());
  gl.uniform1i(uni.et, 0);
  gl.uniform1i(uni.mt, 1);
}

const RAD = Math.PI / 180;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const mix = (a, b, t) => a + (b - a) * t;
const blend = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), r: mix(a.r, b.r, t) });
function places() {
  const top = $("eSub").getBoundingClientRect().bottom + 8,
    bot = H - (H < 520 ? 62 : 140);
  const mid = (top + bot) / 2,
    r = Math.max(50, Math.min(W * 0.37, (bot - top) * 0.46));
  return {
    r,
    home: { x: W / 2, y: mid, r },
    sky: { x: Math.min(W - r * 0.45, W / 2 + r * 1.9), y: top + r * 0.22, r: r * 0.17 },
    small: { x: Math.max(r * 0.55, W / 2 - r * 1.9), y: bot - r * 0.34, r: r * 0.34 },
    moonBig: { x: W / 2, y: mid, r: r * 0.78 },
  };
}
/* location ka screen par sthan */
function spotOnEarth(b) {
  const la = LOC[0] * RAD,
    dl = LOC[1] * RAD - E.lon,
    x = Math.cos(la) * Math.sin(dl),
    y = Math.sin(la),
    z = Math.cos(la) * Math.cos(dl);
  const ny = y * Math.cos(E.lat) - z * Math.sin(E.lat),
    nz = y * Math.sin(E.lat) + z * Math.cos(E.lat);
  return { x: b.x + x * b.r, y: b.y - ny * b.r, seen: nz > 0.12 };
}
function say(title, sub, button) {
  $("eTitle").textContent = title;
  $("eSub").textContent = sub;
  $("eGo").hidden = !button;
  if (button) $("eGo").textContent = button;
}
function stage(name) {
  E.name = name;
  E.t0 = performance.now() / 1000;
  if (name === "find") say("Madam ji ki location 📍", "Dharti ghumao aur pin ko chhuo.");
  if (name === "dive") say("Pakad liya! 🎯", "Seedha location ke andar chalte hain...");
  if (name === "core") say("Dharti ke andar 🌋", "Wheee! Kas ke pakadna, madam ji!");
  if (name === "toMoon") say("Arre! 😲", "Location toh udkar chaand par pahunch gayi 🌙");
  if (name === "back") say("Peecha karo! 🚀", "Chaand se wapas dharti par...");
  if (name === "retry")
    say("Oho! Haath se nikal gayi 😅", "Bas ek aakhri koshish.", "Ek baar aur try karo 🔁");
  if (name === "scan") say("Dhoondh rahe hain... 🛰️", "Is baar pakki baat.");
  if (name === "confirm") say("Location mil gayi! ✅", "Dekhne ke liye confirm karo.", "Confirm karo 💘");
  chime();
}
function startEarth() {
  mode = "earth";
  bursts = [];
  show(["earthUI"]);
  gv.hidden = false;
  E = { lat: 20 * RAD, lon: (LOC[1] - 170) * RAD, free: false };
  stage("find");
}
function stopEarth() {
  E = null;
  gv.hidden = true;
  pinEl.hidden = true;
  fx.clearRect(0, 0, W, H);
}
$("eGo").onclick = () => {
  if (E.name === "retry") return stage("scan");
  stopEarth();
  mode = "yes";
  morph = 0;
  dragYaw = 0;
  nextBurst = 0;
  show(["heartText", "done", "memory"]);
  $("heartTitle").textContent = FINAL[0];
  $("heartSub").textContent = FINAL[1];
  $("toEarth").hidden = true;
  $("again").hidden = false;
  fitPhoto();
  chime();
};
pinEl.onclick = () => {
  if (E && E.name === "find") {
    E.from = { lat: E.lat, lon: E.lon };
    stage("dive");
  }
};
let spinDrag = null;
gv.addEventListener("pointerdown", (e) => {
  spinDrag = { x: e.clientX, y: e.clientY };
  gv.setPointerCapture(e.pointerId);
});
gv.addEventListener("pointermove", (e) => {
  if (!spinDrag || !E || E.name !== "find") return;
  const r = places().r;
  E.lon -= (e.clientX - spinDrag.x) / r;
  E.lat = Math.max(-1, Math.min(1, E.lat + (e.clientY - spinDrag.y) / r));
  E.free = true;
  spinDrag = { x: e.clientX, y: e.clientY };
});
["pointerup", "pointercancel"].forEach((n) => gv.addEventListener(n, () => (spinDrag = null)));

function emoji(ch, x, y, size, turn) {
  fx.save();
  fx.translate(x, y);
  fx.rotate(turn || 0);
  fx.font = size + "px sans-serif";
  fx.textAlign = "center";
  fx.textBaseline = "middle";
  fx.fillStyle = "#fff";
  fx.fillText(ch, 0, 0);
  fx.restore();
}
function tunnel(s, len) {
  const cx0 = W / 2,
    cy0 = H / 2,
    R = Math.hypot(W, H) * 0.62;
  fx.save();
  fx.globalAlpha = Math.min(1, s / 0.3, (len - s) / 0.45 + 0.0001);
  fx.fillStyle = "#1a0406";
  fx.fillRect(0, 0, W, H);
  const cols = ["#5a2d17", "#8c3b16", "#c4501a", "#ee7b22", "#ffb23a", "#ffe27a"];
  const move = s * (calm ? 0.25 : 0.85);
  const rings = Array.from({ length: 18 }, (_, i) => (i / 18 + move) % 1)
    .map((q, i) => ({ q, i }))
    .sort((a, b) => b.q - a.q);
  for (const { q, i } of rings) {
    const rr = R * Math.pow(q, 2.1) + 6,
      ox = Math.sin(s * 2.2 + q * 5) * W * 0.1 * (1 - q),
      oy = Math.cos(s * 1.7 + q * 4) * H * 0.07 * (1 - q);
    fx.strokeStyle = cols[i % cols.length];
    fx.lineWidth = rr * 0.2 + 2;
    fx.beginPath();
    for (let k = 0; k <= 40; k++) {
      const a = (k / 40) * Math.PI * 2,
        w = 1 + 0.07 * Math.sin(a * 7 + i + s * 4);
      const px = cx0 + ox + Math.cos(a) * rr * w,
        py = cy0 + oy + Math.sin(a) * rr * w;
      k ? fx.lineTo(px, py) : fx.moveTo(px, py);
    }
    fx.stroke();
  }
  const things = ["💎", "🦖", "💖", "🪨", "🌋", "🍫", "💌", "🦴"];
  things.forEach((ch, i) => {
    const q = (i / things.length + move * 0.7) % 1,
      a = i * 2.4 + s * 1.5;
    emoji(ch, cx0 + Math.cos(a) * q * W * 0.6, cy0 + Math.sin(a) * q * H * 0.45, 12 + q * q * 70, s * 3 + i);
  });
  emoji("📍", cx0 + Math.sin(s * 5) * 18, cy0 + Math.cos(s * 4) * 14, 66, Math.sin(s * 9) * 0.4);
  fx.restore();
}
function drawEarth(t) {
  const now = performance.now() / 1000,
    s = now - E.t0,
    P = places(),
    target = { lat: LOC[0] * RAD * 0.75, lon: LOC[1] * RAD };
  let earth = { ...P.home },
    moon = { ...P.sky },
    flyer = null,
    pin = null;
  if (E.name === "find") {
    const q = ease(clamp01(s / 2.4));
    if (!E.free) {
      E.lon = mix((LOC[1] - 170) * RAD, target.lon, q);
      E.lat = mix(20 * RAD, target.lat, q);
    }
    if (s > 1.2) pin = "tap";
  } else if (E.name === "dive") {
    const q = clamp01(s / 2.2),
      z = q * q * q;
    const turn = ease(clamp01(s / 0.8)),
      d = Math.atan2(Math.sin(target.lon - E.from.lon), Math.cos(target.lon - E.from.lon));
    E.lon = E.from.lon + d * turn;
    E.lat = mix(E.from.lat, LOC[0] * RAD, turn);
    earth = { x: W / 2, y: mix(P.home.y, H / 2, turn), r: P.r * (1 + z * 16) };
    moon.x += z * W;
    if (s >= 2.2) stage("core");
  } else if (E.name === "core") {
    earth = { x: W / 2, y: H / 2, r: P.r * 17 };
    if (s >= 4) stage("toMoon");
  } else if (E.name === "toMoon") {
    const q = ease(clamp01(s / 1.6));
    earth = blend({ x: W / 2, y: H / 2, r: P.r * 3 }, P.small, q);
    moon = blend(P.sky, P.moonBig, q);
    const f = ease(clamp01((s - 1.5) / 1.8));
    E.lat = target.lat;
    E.lon = target.lon;
    flyer = { a: spotOnEarth(earth), b: { x: moon.x, y: moon.y - moon.r * 0.15 }, f };
    if (s >= 5.2) stage("back");
  } else if (E.name === "back") {
    const q = ease(clamp01(s / 1.8));
    earth = blend(P.small, P.home, q);
    moon = blend(P.moonBig, P.sky, q);
    flyer = {
      a: { x: moon.x, y: moon.y - moon.r * 0.15 },
      b: spotOnEarth(earth),
      f: ease(clamp01((s - 0.3) / 2.4)),
    };
    if (s >= 3.1) stage("retry");
  } else {
    E.lat = mix(E.lat, target.lat, 0.1);
    E.lon = target.lon;
    pin = "show";
    if (E.name === "scan" && s >= 2.8) stage("confirm");
  }
  if (gl) {
    gl.uniform2f(uni.res, gv.width, gv.height);
    gl.uniform3f(uni.eb, earth.x * GD, earth.y * GD, earth.r * GD);
    gl.uniform3f(uni.mb, moon.x * GD, moon.y * GD, moon.r * GD);
    gl.uniform2f(uni.er, E.lat, E.lon);
    gl.uniform1f(uni.spin, t * 0.08);
    gl.uniform1f(uni.time, t % 600);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const at = spotOnEarth(earth);
  pinEl.hidden = !(pin && at.seen && E.name !== "dive");
  if (!pinEl.hidden) {
    pinEl.style.transform = `translate(${at.x}px,${at.y}px)`;
    pinEl.disabled = E.name !== "find";
  }
  if (E.name === "scan")
    for (let i = 0; i < 3; i++) {
      const q = (s * 0.8 + i / 3) % 1;
      fx.strokeStyle = `rgba(140,255,190,${1 - q})`;
      fx.lineWidth = 3;
      fx.beginPath();
      fx.arc(at.x, at.y, q * earth.r * 0.9, 0, 7);
      fx.stroke();
    }
  if (flyer) {
    const { a, b, f } = flyer,
      mx = (a.x + b.x) / 2 - W * 0.22,
      my = Math.min(a.y, b.y) - H * 0.13;
    const bez = (q) => ({
      x: (1 - q) * (1 - q) * a.x + 2 * (1 - q) * q * mx + q * q * b.x,
      y: (1 - q) * (1 - q) * a.y + 2 * (1 - q) * q * my + q * q * b.y,
    });
    fx.fillStyle = "#ffd68a";
    for (let q = 0; q < f; q += 0.035) {
      const v = bez(q);
      fx.beginPath();
      fx.arc(v.x, v.y, 1.5 + (2 * q) / (f + 0.01), 0, 7);
      fx.fill();
    }
    const v = bez(f);
    emoji("📍", v.x, v.y - 20, 42, Math.sin(t * 8) * (f > 0 && f < 1 ? 0.35 : 0.05));
  }
  if (E.name === "core") tunnel(s, 4);
}

function frame(ms) {
  const t = ms / 1000,
    dt = Math.min(0.05, t - last || 0.016);
  last = t;
  const k = 1 - Math.pow(0.002, dt);
  if (isHeart()) {
    if (!drag) {
      dragYaw += vyaw * dt * 6;
      vyaw *= 0.92;
    }
    yaw = dragYaw + (calm ? 0 : Math.sin(t * 0.7) * 0.65);
    morph = Math.min(1, morph + dt / (calm ? 0.6 : 3.2));
  } else yaw += (dragYaw + (calm ? 0 : Math.sin(t * 0.25) * 0.12) - yaw) * k;
  pitch += (dragPitch - pitch) * k;

  const tz = focus ? 1.35 : mode === "ask" ? 0.72 : 1;
  zoom += (tz - zoom) * k;
  cx += ((focus ? -(focus.sx - W / 2 - cx) * 0.45 : 0) - cx) * k;
  cy +=
    ((mode === "ask"
      ? -H * 0.09
      : mode === "yes"
        ? finalY
        : focus
          ? -(focus.sy - H / 2 - cy) * 0.45
          : isHeart()
            ? H * 0.07
            : H * 0.04) -
      cy) *
    k;

  ctx.globalCompositeOperation = "source-over";
  ctx.clearRect(0, 0, W, H);
  ctx.globalCompositeOperation = "lighter";

  const bgYaw = yaw * 0.55 + (calm ? 0 : t * 0.018);
  for (const s of far) {
    const p = project(s.x, s.y, s.z, bgYaw, pitch * 0.5, B, 1);
    if (p)
      dot(
        s.img,
        p.x,
        p.y,
        s.size * Math.min(p.k, 2.2),
        (0.4 + 0.45 * Math.sin(t * s.sp + s.ph)) * Math.min(1, p.k),
      );
  }

  if (!shoot && !calm && Math.random() < dt * 0.25)
    shoot = { x: rnd(0, W * 0.7), y: rnd(0, H * 0.35), life: 1 };
  if (shoot) {
    shoot.life -= dt * 1.2;
    shoot.x += W * 0.6 * dt;
    shoot.y += H * 0.22 * dt;
    for (let i = 0; i < 24; i++)
      dot(ICE, shoot.x - i * W * 0.006, shoot.y - i * H * 0.0022, 12 - i * 0.4, shoot.life * (1 - i / 24));
    if (shoot.life <= 0) shoot = null;
  }

  if (mode === "intro" || mode === "sky") {
    const head = mode === "sky" ? $("count").getBoundingClientRect().bottom : H * 0.2;
    const top = head + 26,
      bot = H - (H < 520 ? 44 : 80),
      u = Math.max(50, Math.min(W * 0.5, (bot - top) / 1.5));
    area = {
      u,
      mid: (top + bot) / 2,
      sx: Math.max(0.9, Math.min(H < 520 ? 2.4 : 1.7, (W / 2 - 36) / (0.8 * u))),
    };
    const pts = msgs.map((m) => {
      const p = project(m.x, m.y + 0.035, m.z, yaw, pitch, area.u, area.sx);
      p.x -= cx;
      p.y -= cy;
      if (focus) {
        p.x = W / 2 + cx + (p.x - W / 2) * 1;
        p.y = H / 2 + cy + (p.y - H / 2);
      }
      p.y += area.mid - H / 2;
      m.sx = p.x;
      m.sy = p.y;
      return p;
    });
    if (mode === "sky") {
      ctx.globalAlpha = 0.45;
      ctx.strokeStyle = "#ffb6cf";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      msgs.filter((m) => m.seen).forEach((m, i) => (i ? ctx.lineTo(m.sx, m.sy) : ctx.moveTo(m.sx, m.sy)));
      ctx.stroke();
      msgs.forEach((m, i) => {
        const p = pts[i],
          pulse = 1 + 0.16 * Math.sin(t * 2.6 + i),
          s = (m.seen ? 46 : 72) * p.k * zoom * pulse;
        dot(m.seen ? ROSE : GOLD, p.x, p.y, s, 1);
        if (!m.seen) {
          ctx.globalAlpha = 0.85;
          ctx.strokeStyle = "#fff2cf";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          const r = s * 0.42;
          ctx.moveTo(p.x - r, p.y);
          ctx.lineTo(p.x + r, p.y);
          ctx.moveTo(p.x, p.y - r);
          ctx.lineTo(p.x, p.y + r);
          ctx.stroke();
        }
        m.el.style.transform = `translate(${p.x}px,${p.y}px)`;
      });
    }
  } else if (isHeart()) {
    const beat = 1 + (calm ? 0 : 0.055 * Math.pow(Math.max(0, Math.sin(t * 4.2)), 6));
    for (const h of heart) {
      const m = ease(Math.max(0, Math.min(1, (morph - h.lag) / 0.65)));
      const x = h.fx + (h.x * beat * 0.95 - h.fx) * m,
        y = h.fy + (h.y * beat * 0.95 - h.fy) * m,
        z = h.fz + (h.z * beat * 0.95 - h.fz) * m;
      const p = project(x, y, z, yaw * m, pitch, U, 1);
      if (p) dot(h.img, p.x, p.y, h.size * p.k * zoom * Math.max(0.7, U / 200), 0.62 - p.z * 0.38);
    }
  }

  if (mode === "yes" && !calm && t > nextBurst) {
    burst();
    nextBurst = t + rnd(0.35, 0.8);
  }
  bursts = bursts.filter((b) => (b.life -= dt * 0.65) > 0);
  for (const b of bursts) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    b.vy += 0.28 * dt;
    const p = project(b.x, b.y, b.z, 0, 0, U, SX);
    if (p) dot(b.img, p.x, p.y, 15 * p.k * b.life + 2, b.life);
  }
  fx.clearRect(0, 0, W, H);
  if (mode === "intro") {
    const sky = ctx;
    ctx = fx;
    drawBird(t, dt);
    ctx = sky;
  }
  if (mode === "earth") drawEarth(t);
  ctx.globalAlpha = 1;
  requestAnimationFrame(frame);
}

/* aakhri screen par photo ko text aur button ke beech fit karo */
function fitPhoto() {
  if ($("memory").hidden) return;
  const top = $("heartSub").getBoundingClientRect().bottom + 14;
  const btn = [$("toEarth"), $("again")].find((b) => !b.hidden);
  const bot = btn.getBoundingClientRect().top - 18,
    h = Math.max(70, Math.min(U * 0.95, bot - top - 12));
  $("endPhoto").style.height = Math.round(h) + "px";
  $("memory").style.top = (top + bot) / 2 + "px";
  finalY = (top + bot) / 2 - H / 2;
}
addEventListener("resize", () => setTimeout(fitPhoto, 60));
function show(ids) {
  ["intro", "skyText", "heartText", "toQuestion", "question", "done", "memory", "earthUI"].forEach(
    (id) => ($(id).hidden = !ids.includes(id)),
  );
}
function updateCount() {
  $("count").textContent = `${msgs.filter((m) => m.seen).length} / ${msgs.length} taare khule`;
}
function openStar(i) {
  const m = msgs[i];
  focus = m;
  m.seen = true;
  updateCount();
  m.el.setAttribute("aria-label", "Taara " + (i + 1) + " (khul chuka)");
  $("cardTitle").textContent = m.title;
  $("cardText").textContent = m.text;
  $("close").textContent = msgs.every((x) => x.seen) ? "Ab dekho jaadu 💫" : "Agla taara ✨";
  $("veil").hidden = false;
  $("close").focus();
  chime();
}
$("close").onclick = () => {
  $("veil").hidden = true;
  focus = null;
  if (msgs.every((m) => m.seen)) {
    mode = "heart";
    morph = 0;
    dragYaw = 0;
    yaw = 0;
    msgs.forEach((m) => (m.el.hidden = true));
    show(["heartText"]);
    setTimeout(
      () => {
        if (mode === "heart") show(["heartText", "toQuestion"]);
      },
      calm ? 600 : 3600,
    );
  }
};
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !$("veil").hidden) $("close").click();
});
$("start").onclick = () => {
  mode = "sky";
  show(["skyText"]);
  msgs.forEach((m) => (m.el.hidden = false));
  updateCount();
  setMusic(true);
};
$("ask").onclick = () => {
  mode = "ask";
  show(["question"]);
};

/* "Nahi" button pakad mein nahi aata */
const no = $("no"),
  yes = $("yes"),
  LINES = ["Pakka? 🥺", "Soch lo", "Pakad ke dikhao", "Aise nahi", "Haan dabao na", "Phir se socho"];
let tries = 0;
function dodge(e) {
  e.preventDefault();
  if (!no.classList.contains("away")) {
    document.body.appendChild(no);
    no.classList.add("away");
  }
  no.textContent = LINES[tries++ % LINES.length];
  const q = document.querySelector("#question h2").getBoundingClientRect(),
    w = no.offsetWidth,
    h = no.offsetHeight;
  const x = rnd(16, Math.max(16, W - w - 16)),
    top = rnd(8, Math.max(8, q.top - h - 14));
  no.style.left = x + "px";
  no.style.top = top + "px";
  yes.style.scale = Math.min(1.45, 1 + tries * 0.07);
}
["pointerenter", "pointerdown", "click", "focus"].forEach((n) => no.addEventListener(n, dodge));

yes.onclick = () => {
  mode = "yes";
  no.hidden = true;
  nextBurst = 0;
  show(["heartText", "done", "memory"]);
  $("toEarth").hidden = false;
  $("again").hidden = true;
  $("heartTitle").textContent = AAKHRI[0];
  $("heartSub").textContent = AAKHRI[1];
  fitPhoto();
  for (let i = 0; i < (calm ? 1 : 4); i++) burst();
  chime();
};
$("toEarth").onclick = () => startEarth();
$("again").onclick = () => {
  mode = "sky";
  bursts = [];
  dragYaw = 0;
  tries = 0;
  yes.style.scale = 1;
  no.hidden = false;
  no.classList.remove("away");
  no.removeAttribute("style");
  no.textContent = "Nahi";
  $("answers").appendChild(no);
  $("heartTitle").textContent = "Saare taare mil gaye";
  $("heartSub").textContent = "Dekho, inse kya bana. Ise ghuma kar bhi dekho.";
  msgs.forEach((m) => {
    m.seen = false;
    m.el.hidden = false;
  });
  updateCount();
  show(["skyText"]);
};

/* halka music, browser mein hi banta hai */
let ac,
  master,
  timer,
  step = 0,
  nextAt = 0,
  playing = false;
const CHORDS = [
    [60, 64, 67, 72],
    [55, 59, 62, 67],
    [57, 60, 64, 69],
    [53, 57, 60, 65],
  ],
  ORDER = [0, 1, 2, 3, 2, 1, 2, 1];
function note(midi, at, len, vol, type) {
  const o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.03);
  g.gain.exponentialRampToValueAtTime(0.001, at + len);
  o.connect(g);
  g.connect(master);
  o.start(at);
  o.stop(at + len + 0.05);
}
function schedule() {
  if (nextAt < ac.currentTime) nextAt = ac.currentTime + 0.05;
  while (nextAt < ac.currentTime + 0.3) {
    const c = CHORDS[Math.floor(step / 8) % 4];
    if (step % 8 === 0) {
      note(c[0] - 12, nextAt, 3.2, 0.16, "sine");
      note(c[2] - 12, nextAt, 3.2, 0.07, "sine");
    }
    note(c[ORDER[step % 8]] + 12, nextAt, 1.3, 0.09, "triangle");
    nextAt += 0.38;
    step++;
  }
}
function setMusic(on) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ac) {
    ac = new AC();
    master = ac.createGain();
    master.connect(ac.destination);
  }
  playing = on;
  clearInterval(timer);
  if (on) {
    ac.resume();
    master.gain.value = 0.8;
    schedule();
    timer = setInterval(schedule, 100);
  } else master.gain.value = 0;
  $("sound").textContent = "♪ Music: " + (on ? "On" : "Off");
  $("sound").setAttribute("aria-pressed", on);
}
function chime() {
  if (playing) [84, 88, 91].forEach((n, i) => note(n, ac.currentTime + i * 0.09, 1, 0.1, "sine"));
}
$("sound").onclick = () => setMusic(!playing);
document.addEventListener("visibilitychange", () => {
  if (ac) document.hidden ? ac.suspend() : playing && ac.resume();
});

/* PIN lock */
let typed = "";
const dots = [...document.querySelectorAll("#dots i")];
const paint = () => dots.forEach((d, i) => d.classList.toggle("on", i < typed.length));
function press(k) {
  if ($("lock").hidden || (typed.length >= 4 && k !== "⌫")) return;
  $("msg").textContent = "";
  if (k === "⌫") typed = typed.slice(0, -1);
  else typed += k;
  paint();
  if (typed.length === 4)
    setTimeout(() => {
      if (typed === PIN) {
        $("lock").hidden = true;
        show(["intro"]);
        $("start").focus();
        return;
      }
      typed = "";
      paint();
      $("msg").textContent = "Galat PIN, dobara try karo 🥺";
      $("dots").classList.remove("shake");
      void $("dots").offsetWidth;
      $("dots").classList.add("shake");
    }, 250);
}
["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].forEach((k) => {
  const b = document.createElement(k ? "button" : "span");
  if (k) {
    b.textContent = k;
    b.onclick = () => press(k);
    if (k === "⌫") b.setAttribute("aria-label", "Mitao");
  }
  $("pad").appendChild(b);
});
addEventListener("keydown", (e) => {
  if (/^[0-9]$/.test(e.key)) press(e.key);
  else if (e.key === "Backspace") press("⌫");
});
$("endPhoto").src = $("introPhoto").src;

requestAnimationFrame(frame);
