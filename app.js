(() => {
'use strict';
/* Куда уходит анкета. Заполнить одно поле: telegram (ник без @) или whatsapp (номер цифрами).
   Пока оба пустые, кнопка копирует текст и открывает Threads Аны. */
const CONTACT = { telegram: '', whatsapp: '', threads: 'https://www.threads.com/@anasile___' };

const $ = id => document.getElementById(id);
const root = document.documentElement;
const motion = root.classList.contains('motion');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const q = new URLSearchParams(location.search);
const clean = s => (s || '').replace(/[^\p{L}\p{M} '’.,&-]/gu, '').trim().slice(0, 60);
const who = clean(q.get('dlya')), from = clean(q.get('ot'));

/* личное приглашение */
if (who) {
  $('invite').textContent = `${who}, это приглашение для вас`;
  $('invite').hidden = false;
  $('names').value = who;
}

/* у человека в системе выключено движение: даём включить его здесь */
if (!motion) {
  $('motionOn').hidden = false;
  $('motionOn').addEventListener('click', () => {
    try { localStorage.setItem('motion', '1'); } catch (e) { /* хранилище закрыто */ }
    const u = new URL(location.href);
    u.searchParams.set('motion', '1'); u.hash = '';
    location.replace(u);
  });
}

/* видео: грузим заранее, играем только то, что на экране */
const small = matchMedia('(max-width:800px)').matches;
const vids = {};
document.querySelectorAll('video[data-v]').forEach(v => { vids[v.dataset.v] = v; });
function load(n) {
  const v = vids[n];
  if (!v.src) { v.src = `video/${n}-${small ? 960 : 1600}.mp4`; v.load(); }
}
function play(n, on) {
  const v = vids[n];
  if (on) { load(n); if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause();
}

/* сцена */
const film = $('start'), stage = $('stage');
const dg = $('digits'), dc = dg.getContext('2d');
const cv = $('tracks'), ctx = cv.getContext('2d');
let air = '#4d84cc';
let W = 0, H = 0, D = null, path = null, k0 = 1, ox = 0, oy = 0;
let cx = 0, cy = 0, R = 0, lines = [], seats = [], phone = false;

function sizeCanvas(c, x) {
  const d = Math.min(devicePixelRatio || 1, 2);
  c.width = Math.round(W * d); c.height = Math.round(H * d);
  x.setTransform(d, 0, 0, d, 0, 0);
  return d;
}
let dpr = 1;
function layout() {
  W = stage.clientWidth;
  H = motion ? stage.clientHeight : $('sky').clientHeight;
  phone = W <= 800;
  dpr = sizeCanvas(dg, dc);

  /* берём самое широкое начертание, которое помещается по ширине и высоте */
  const iw = Math.max(W, H * 1.334, 800), goal = W * (phone ? .9 : .86), cap = iw * (phone ? .15 : .18);
  let best = null;
  for (const key of ['wide', 'mid', 'slim']) {
    const g = DIGITS[key], k = Math.min(goal / g.w, cap / g.h), area = g.h * k;
    if (!best || area > best.area * 1.04) best = { g, k, area };
  }
  D = best.g; k0 = best.k; path = new Path2D(D.d);
  ox = (W - D.w * k0) / 2; oy = iw * (phone ? .25 : .268);
  air = dc.createLinearGradient(0, 0, 0, Math.max(H, iw * .31));
  [[0, '#356ebb'], [iw * .1, '#3f78c3'], [iw * .2, '#4d84cc'], [iw * .3, '#6092d3']]
    .forEach(([y, c]) => air.addColorStop(y / Math.max(H, iw * .31), c));
  air.addColorStop(1, '#a9cbea');
  if (!motion) drawDigits(k0, ox, oy, 1);
  if (!motion) return;

  sizeCanvas(cv, ctx);
  R = phone ? Math.min(W * .45, H * .3) : Math.min(W * .37, H * .58);
  cx = W / 2; cy = phone ? H - Math.max(H * .3, 210) : H - H * .12;
  const s = $('archText').style, inner = R * (phone ? .86 : .8);
  s.left = cx - inner + 'px'; s.width = inner * 2 + 'px';
  s.top = cy - R * .5 + 'px'; s.height = H - cy + R * .5 - (phone ? 50 : 40) + 'px';
  const gap = phone ? 5 : 8, spread = (phone ? 13 : 17) / R, off = phone ? 50 : 74;
  $('seats').style.setProperty('--s', phone ? '15px' : '22px');
  $('seats').innerHTML = ''; lines = []; seats = [];
  for (let i = 0; i < 6; i++) {
    const mid = Math.PI * (1.12 + .76 * (i + .5) / 6);
    const x0 = W * (.05 + .9 * i / 5), amp = Math.min(W * .034, 46) * (i % 2 ? 1 : -1);
    const ex0 = cx + Math.cos(mid) * (R + off), ey0 = cy + Math.sin(mid) * (R + off);
    const waves = Math.max(1.5, Math.round((ey0 + 40) / (phone ? 190 : 210) * 2) / 2);
    const mids = [];
    for (let k = 0; k <= 160; k++) {
      const t = k / 160, e = t * t * (3 - 2 * t), fade = Math.min(1, (1 - t) * 3.2);
      mids.push([x0 + (ex0 - x0) * e + Math.sin(t * Math.PI * 2 * waves) * amp * fade, -40 + (ey0 + 40) * t]);
    }
    for (const side of [-1, 1]) {
      const ang = mid + side * spread;
      const ex = cx + Math.cos(ang) * (R + 22), ey = cy + Math.sin(ang) * (R + 22);
      /* лыжни идут параллельно, у стола расходятся к своим местам */
      const pts = mids.map(([x, y], k) => {
        const [xa, ya] = mids[Math.max(0, k - 1)], [xb, yb] = mids[Math.min(160, k + 1)];
        const l = Math.hypot(xb - xa, yb - ya) || 1, nx = -(yb - ya) / l, ny = (xb - xa) / l;
        const g = seg(k / 160, .8, 1), px = x - nx * side * gap, py = y - ny * side * gap;
        return [px + (ex - px) * g * g, py + (ey - py) * g * g];
      });
      lines.push({ pts, delay: i * .05 });
      const el = document.createElement('div');
      el.className = 'seat'; el.innerHTML = '<i></i>';
      el.style.transform = `translate(${ex}px,${ey}px)`;
      $('seats').append(el); seats.push(el);
    }
  }
  lastTr = -1;
}

/* небо с отверстием под нулём и цифры поверх: видео вертолёта лежит под холстом целиком */
function drawDigits(k, x, y, alpha, hole) {
  dc.setTransform(dpr, 0, 0, dpr, 0, 0);
  dc.globalAlpha = 1;
  dc.clearRect(0, 0, W, H);
  if (alpha <= 0) return;
  dc.globalAlpha = alpha;
  if (hole && hole.rx < Math.hypot(W, H)) {
    dc.fillStyle = air; dc.beginPath();
    dc.rect(0, 0, W, H); dc.ellipse(hole.x, hole.y, hole.rx, hole.ry, 0, 0, 6.2832);
    dc.fill('evenodd');
  }
  dc.translate(x, y); dc.scale(k, k);
  dc.fillStyle = '#fff'; dc.fill(path);
  dc.globalAlpha = 1;
}

let lastTr = -1;
function drawTracks(p) {
  if (Math.abs(p - lastTr) < .0006) return;
  lastTr = p;
  ctx.clearRect(0, 0, W, H);
  ctx.lineCap = ctx.lineJoin = 'round';
  const w = phone ? 3 : 5;
  for (const { pts, delay } of lines) {
    const n = Math.floor(seg(p, delay, .72 + delay) * 160);
    if (n < 1) continue;
    const stroke = (dx, color) => {
      ctx.strokeStyle = color; ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(pts[0][0] + dx, pts[0][1]);
      for (let k = 1; k <= n; k++) ctx.lineTo(pts[k][0] + dx, pts[k][1]);
      ctx.stroke();
    };
    stroke(w * .55, '#ffffff'); stroke(0, '#a9b3bf');
  }
  seats.forEach((el, i) => el.classList.toggle('in', p > .71 + Math.floor(i / 2) * .05));
}

/* снег и конфетти */
class Fx {
  constructor(canvas) {
    this.c = canvas; this.x = canvas.getContext('2d'); this.mode = ''; this.parts = []; this.running = false; this.wind = 0;
  }
  size() {
    const d = 1;
    this.w = this.c.clientWidth; this.h = this.c.clientHeight;
    this.c.width = this.w * d; this.c.height = this.h * d; this.x.setTransform(d, 0, 0, d, 0, 0);
  }
  set(mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    if (!mode) { this.x.clearRect(0, 0, this.w, this.h); return; }
    const conf = mode === 'confetti', n = Math.round((this.w < 800 ? 46 : 110) * (conf ? .8 : 1));
    this.parts = Array.from({ length: n }, () => {
      const z = .3 + Math.random() * .7;
      return { x: Math.random() * this.w, y: conf ? (Math.random() * 1.5 - 1) * this.h : Math.random() * this.h, z,
        a: Math.random() * 6.3, s: (conf ? 1.5 : .5) + Math.random(), c: ['#ffb3be', '#ffffff', '#c2355a'][Math.floor(Math.random() * 3)] };
    });
    this.run();
  }
  run() {
    if (this.running || !this.mode) return;
    this.running = true; let t0 = performance.now();
    const step = t => {
      if (!this.mode || document.hidden) { this.running = false; return; }
      const dt = Math.min(40, t - t0) / 16.7; t0 = t;
      this.draw(dt); this.wind *= .93;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  draw(dt) {
    const { x, w, h } = this, conf = this.mode === 'confetti';
    x.clearRect(0, 0, w, h);
    for (const p of this.parts) {
      p.a += .03 * p.s * dt;
      p.y += (p.s * p.z * (conf ? 1.5 : 1.1) - this.wind * p.z) * dt;
      p.x += (Math.sin(p.a) * .5 + .25) * p.z * dt;
      if (p.y > h + 14) { p.y = -14; p.x = Math.random() * w; }
      if (p.y < -h) p.y = h;
      if (p.x > w + 14) p.x = -14;
      if (conf) {
        x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.scale(1, Math.cos(p.a * 2.3));
        x.fillStyle = p.c; x.fillRect(-5 * p.z, -8 * p.z, 10 * p.z, 16 * p.z); x.restore();
      } else {
        x.globalAlpha = .35 + p.z * .6; x.fillStyle = '#fff';
        x.beginPath(); x.arc(p.x, p.y, p.z * 2.5, 0, 6.3); x.fill();
      }
    }
    x.globalAlpha = 1;
  }
}
const fx = new Fx($('fx')), fx2 = new Fx($('fx2'));
document.addEventListener('visibilitychange', () => { if (!document.hidden) { fx.run(); fx2.run(); } });

/* раскадровка, единица = один экран прокрутки */
const T = {
  fly: [.12, 1.5], heli: [1.45, 2.35],
  terrace: [2.35, 3.05], terraceT: [2.85, 3.75],
  ski: [3.75, 4.4], skiT: [4.2, 5.05],
  snow: [5.05, 5.4], tracks: [5.2, 6.75], rise: [5.3, 5.95],
  open: [6.95, 7.75], dinnerT: [7.65, 8.6],
  dance: [8.6, 9.2], danceT: [8.95, 99], count: [9.05, 9.7]
};
const show = (el, on) => { const v = on ? 'visible' : 'hidden'; if (el.style.visibility !== v) el.style.visibility = v; };
const within = (t, [a, b]) => t >= a && t < b;
let mx = 0, my = 0, tx = 0, ty = 0;

function drawFilm(t) {
  const z = D.z, S = Math.max(W / (z.iw * k0), H / (z.ih * k0)) * 1.5;

  /* полёт сквозь ноль */
  const f = seg(t, ...T.fly), hero = t < T.fly[1] + .02;
  show($('sky'), false); show(dg, hero); show($('peak'), hero && f < .62); show($('heroText'), f < .3);
  if (hero) {
    const s = Math.pow(S, Math.pow(f, 1.35));
    const rx = (z.iw + z.ow) / 4 * k0 * s, ry = (z.ih + z.oh) / 4 * k0 * s;
    const s0 = Math.max(2 * rx / s / W, 2 * ry / s / H) * 1.3;
    const sv = Math.min(1, s0 * s);
    const u = io(clamp(Math.log(s) / Math.log(1 / s0)));
    const still = 1 - clamp(f * 5);
    const zx = ox + z.cx * k0 + mx * 9 * still, zy = oy + z.cy * k0 + my * 6 * still;
    const px = lerp(zx, W / 2, u), py = lerp(zy, H / 2, u);
    /* пока ноль маленький, в нём видно окно с горами */
    const shift = phone ? 0 : -.1 * W * sv * (1 - u);
    drawDigits(k0 * s, px - z.cx * k0 * s, py - z.cy * k0 * s, 1 - seg(f, .9, 1), { x: px, y: py, rx, ry });
    vids.heli.style.transform = sv >= 1 ? 'none' : `translate(${px - W / 2 + shift}px,${py - H / 2}px) scale(${sv})`;
    const down = io(seg(f, 0, .6));
    $('peak').style.transform = `translate(${-mx * 14}px,${down * H * .95 - my * 8}px) scale(${1.02 + down * .25})`;
    const tf = seg(f, .04, .26);
    $('heroText').style.opacity = 1 - tf;
    $('heroText').style.transform = `translateY(${-tf * 50}px)`;
  } else { vids.heli.style.transform = `scale(${1 + seg(t, 1.5, 3) * .07})`; }

  const heli = $('heli'), ter = $('terrace'), ski = $('ski'), snow = $('snow'), din = $('dinner'), dan = $('dance');
  show(heli, t < T.terrace[1]);
  heli.classList.toggle('on', within(t, T.heli));

  /* терраса открывается кругом, как солнце */
  const a = io(seg(t, ...T.terrace)), diag = Math.hypot(W, H);
  show(ter, t > T.terrace[0] && t < T.ski[1]);
  ter.style.clipPath = a >= 1 ? 'none' : `circle(${a * diag * 1.05}px at 78% 8%)`;
  vids.terrace.style.transform = `scale(${1.14 - seg(t, 2.35, 4.2) * .14})`;
  ter.classList.toggle('on', within(t, T.terraceT));

  /* склон поднимается аркой */
  const b = io(seg(t, ...T.ski));
  show(ski, t > T.ski[0] && t < T.snow[1]);
  ski.style.clipPath = b >= 1 ? 'none' : `inset(${(1 - b) * 100}% ${(1 - b) * 26}% 0 round ${(1 - b) * W * .4 + 1}px ${(1 - b) * W * .4 + 1}px 0 0)`;
  ski.classList.toggle('on', within(t, T.skiT));

  /* следы шести пар и стол */
  const sn = t > T.snow[0] && t < T.open[1];
  show(snow, sn); show($('seats'), sn && t > T.tracks[0] && t < T.open[0] + .35);
  snow.style.opacity = seg(t, ...T.snow);
  if (sn) drawTracks(seg(t, ...T.tracks));
  $('seats').style.opacity = 1 - seg(t, T.open[0], T.open[0] + .25);

  const rise = 1 - Math.pow(1 - seg(t, ...T.rise), 3), op = io(seg(t, ...T.open));
  show(din, t > T.rise[0] && t < T.dance[1]);
  const top = lerp(lerp(H, cy - R, rise), 0, op), side = lerp(cx - R, 0, op), rad = lerp(R, 0, op);
  din.style.clipPath = op >= 1 ? 'none' : `inset(${top}px ${side}px 0 ${side}px round ${rad}px ${rad}px 0 0)`;
  $('cover').style.opacity = 1 - seg(t, T.open[0] - .05, T.open[0] + .5);
  $('archText').style.opacity = seg(t, 5.85, 6.1) - seg(t, T.open[0] - .1, T.open[0] + .12);
  vids.dinner.style.transform = `scale(${1.12 - io(seg(t, T.open[0], 8.4)) * .12})`;
  din.classList.toggle('on', within(t, T.dinnerT));

  /* танцы */
  const d = io(seg(t, ...T.dance));
  show(dan, t > T.dance[0]);
  dan.style.clipPath = d >= 1 ? 'none' : `circle(${d * diag}px at ${phone ? 50 : 72}% 60%)`;
  dan.classList.toggle('on', within(t, T.danceT));
  $('meters').textContent = (1850 + .75 * seg(t, ...T.count)).toFixed(2).replace('.', ',');

  const live = t < film.offsetHeight / H + .1;
  play('heli', live && t < T.terrace[1]);
  play('terrace', t > T.terrace[0] && t < T.ski[1]);
  play('ski', t > T.ski[0] && t < T.snow[1]);
  play('dinner', t > T.open[0] - .3 && t < T.dance[1]);
  play('dance', live && t > T.dance[0]);
  if (t > .2) load('terrace');
  if (t > 1.6) load('ski');
  if (t > 3) load('dinner');
  if (t > 5) load('dance');
  fx.set(!live ? '' : t < 1.1 ? 'snow' : t > T.dance[0] + .25 ? 'confetti' : '');
}

/* слова цитаты загораются по очереди */
const words = [];
if (motion) {
  const quote = $('quote'), parts = quote.textContent.trim().split(/([ \n]+)/);
  quote.textContent = '';
  parts.forEach(w => {
    if (/^[ \n]+$/.test(w)) { quote.append(' '); return; }
    const i = document.createElement('i'); i.textContent = w; quote.append(i); words.push(i);
  });
}

const place = $('place'), rail = $('rail'), railImgs = [...rail.querySelectorAll('img')];
let railW = 0, queued = false, lastY = scrollY;
function frame() {
  queued = false;
  if (!motion) return;
  const y = scrollY, vh = innerHeight;
  fx.wind = fx2.wind = clamp(fx.wind + (y - lastY) * .012, -7, 7);
  lastY = y;

  const t = (y - film.offsetTop) / H;
  if (t < film.offsetHeight / H + .4) drawFilm(Math.max(0, t));

  const pr = place.getBoundingClientRect();
  if (pr.top < vh && pr.bottom > 0) {
    const p = clamp(-pr.top / (pr.height - vh));
    rail.style.transform = `translateX(${-p * (railW - W)}px)`;
    railImgs.forEach((im, i) => { im.style.transform = `translateX(${clamp((p * 2 - i) * 7 - 7, -15, 0)}%)`; });
    const alt = p < .5 ? lerp(2738, 2008, p * 2) : lerp(2008, 1850, p * 2 - 1);
    $('altNum').textContent = Math.round(alt);
  }
  const qr = $('quote').getBoundingClientRect();
  if (qr.top < vh && qr.bottom > 0) {
    const n = seg(qr.top, vh * .85, vh * .42) * words.length;
    words.forEach((w, i) => w.classList.toggle('lit', i < n));
  } else if (qr.bottom <= 0) words.forEach(w => w.classList.add('lit'));

  const ar = $('anaImg').parentElement.getBoundingClientRect();
  if (ar.top < vh && ar.bottom > 0) $('anaImg').style.transform = `scale(${1.16 - seg(ar.top, vh, -ar.height * .3) * .16})`;

  const cr = $('price').getBoundingClientRect(), inView = cr.top < vh && cr.bottom > 0;
  if (inView) $('duskImg').style.transform = `translateY(${(cr.top / vh) * -5}%)`;
  fx2.set(inView ? 'snow' : '');
}
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };

/* лёгкая глубина первого экрана за курсором */
if (motion && matchMedia('(hover:hover) and (pointer:fine)').matches) {
  let on = false;
  const ease = () => {
    mx += (tx - mx) * .07; my += (ty - my) * .07; ask();
    if (Math.abs(tx - mx) + Math.abs(ty - my) > .004 && scrollY < H) requestAnimationFrame(ease); else on = false;
  };
  addEventListener('pointermove', e => {
    if (scrollY > H * .6) return;
    tx = e.clientX / W * 2 - 1; ty = e.clientY / H * 2 - 1;
    if (!on) { on = true; requestAnimationFrame(ease); }
  }, { passive: true });
}

let lastW = 0;
function reset() {
  layout();
  if (motion) {
    railW = rail.scrollWidth;
    for (const f of [fx, fx2]) { f.size(); const m = f.mode; f.mode = ''; f.set(m); }
  }
  ask(); lastW = innerWidth;
}
addEventListener('scroll', ask, { passive: true });
/* на телефоне адресная строка меняет только высоту, сцену заново не строим */
addEventListener('resize', () => { if (innerWidth !== lastW || innerWidth > 800) reset(); });
addEventListener('load', reset);
document.fonts.ready.then(reset);
reset();

/* анкета */
const form = $('form'), ready = $('ready');
const rules = { names: 'Напишите, как вас зовут', city: 'Напишите город или страну' };
function check(id) {
  const ok = $(id).value.trim() !== '';
  $(id).setAttribute('aria-invalid', String(!ok));
  $(id + '-err').textContent = ok ? '' : rules[id];
  return ok;
}
Object.keys(rules).forEach(id => $(id).addEventListener('input', () => {
  if ($(id).getAttribute('aria-invalid') === 'true') check(id);
}));
form.addEventListener('submit', e => {
  e.preventDefault();
  const bad = Object.keys(rules).filter(id => !check(id));
  if (bad.length) { $(bad[0]).focus(); return; }
  const f = new FormData(form), v = k => String(f.get(k) || '').trim();
  const rows = [`Нас зовут: ${v('names')}`, `Полетим из: ${v('city')}`, `Лыжи: ${v('ski')}`];
  if (v('about')) rows.push(`О нас: ${v('about')}`);
  if (from) rows.push(`Нас позвали: ${from}`);
  const text = 'Ана, здравствуйте! Хотим с вами в Куршевель 18–24 января.\n\n' + rows.join('\n');
  $('msg').value = text;
  const enc = encodeURIComponent(text), a = $('send');
  if (CONTACT.telegram) { a.href = `https://t.me/${CONTACT.telegram}?text=${enc}`; a.textContent = 'Отправить в Telegram'; }
  else if (CONTACT.whatsapp) { a.href = `https://wa.me/${CONTACT.whatsapp}?text=${enc}`; a.textContent = 'Отправить в WhatsApp'; }
  else { a.href = CONTACT.threads; a.textContent = 'Скопировать и открыть Threads'; $('hint').textContent = 'Откроется мой профиль. Нажмите «Сообщение» и вставьте текст.'; }
  form.hidden = true; ready.hidden = false; ready.focus({ preventScroll: true });
  $('anketa').scrollIntoView({ block: 'start' });
});
$('send').addEventListener('click', () => {
  if (CONTACT.telegram || CONTACT.whatsapp) return;
  const m = $('msg');
  const fail = () => { m.focus(); m.select(); $('hint').textContent = 'Текст не скопировался сам. Он выделен выше, скопируйте его вручную и вставьте в сообщение.'; };
  navigator.clipboard ? navigator.clipboard.writeText(m.value).then(() => { $('hint').textContent = 'Текст скопирован. В Threads нажмите «Сообщение» и вставьте его.'; }, fail) : fail();
});
$('back').addEventListener('click', () => { ready.hidden = true; form.hidden = false; $('names').focus(); });
})();
