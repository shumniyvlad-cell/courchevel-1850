(() => {
'use strict';
/* Куда уходит анкета. Заполнить одно поле: telegram (ник без @) или whatsapp (номер цифрами).
   Пока оба пустые, кнопка копирует текст и открывает Threads Аны. */
const CONTACT = { telegram: '', whatsapp: '', threads: 'https://www.threads.com/@anasile___' };

const $ = id => document.getElementById(id);
const motion = document.documentElement.classList.contains('motion');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p, a, b) => clamp((p - a) / (b - a));
const q = new URLSearchParams(location.search);
const clean = s => (s || '').replace(/[^\p{L}\p{M} '’.,&-]/gu, '').trim().slice(0, 60);
const who = clean(q.get('dlya')), from = clean(q.get('ot'));

/* личное приглашение */
if (who) {
  $('invite').textContent = `${who}, это приглашение для вас`;
  $('invite').hidden = false;
  $('names').value = who;
}

/* цифры 1850 растягиваются ровно на ширину экрана */
const num = $('num');
function fitNum() {
  let lo = 75, hi = 150;
  const goal = innerWidth * (innerWidth < 700 ? .9 : .86);
  for (let i = 0; i < 9; i++) {
    const m = (lo + hi) / 2;
    num.style.setProperty('--w', m);
    num.offsetWidth > goal ? hi = m : lo = m;
  }
  num.style.setProperty('--w', lo);
  num.style.fontSize = '';
  const w = num.offsetWidth;
  if (w > goal) num.style.fontSize = parseFloat(getComputedStyle(num).fontSize) * goal / w + 'px';
}

/* лента высотомера */
const tape = $('tape'), PX = 1.1;
{
  const marks = [2738, 2008, 1850];
  let h = '';
  for (let a = 2900; a >= 1700; a -= 50) {
    h += `<b style="top:${(2738 - a) * PX}px"></b>`;
    if (!marks.some(m => Math.abs(m - a) < 40)) h += `<span style="top:${(2738 - a) * PX}px">${a}</span>`;
  }
  marks.forEach(m => h += `<span class="big" style="top:${(2738 - m) * PX}px">${m}</span>`);
  tape.innerHTML = h;
}

/* сцена со столом */
const table = $('table'), cv = $('tracks'), ctx = cv.getContext('2d');
const seatsBox = $('seats'), stages = [...document.querySelectorAll('.stage')];
let W = 0, H = 0, cx = 0, cy = 0, R = 0, lines = [], seats = [], lastP = -1;

function layout() {
  fitNum();
  if (!motion) return;
  W = cv.clientWidth; H = cv.clientHeight;
  const d = Math.min(devicePixelRatio || 1, 2);
  cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  const phone = W < 800;
  R = phone ? Math.min(W * .45, H * .3) : Math.min(W * .37, H * .58);
  cx = W / 2; cy = phone ? H - Math.max(H * .3, 210) : H - H * .12;
  const a = $('arch').style;
  a.left = cx - R + 'px'; a.width = R * 2 + 'px'; a.top = cy - R + 'px'; a.height = H - cy + R + 20 + 'px';
  const s = $('stages').style, inner = R * (phone ? .9 : .84);
  s.left = cx - inner + 'px'; s.width = inner * 2 + 'px';
  s.top = cy - R * (phone ? .42 : .5) + 'px';
  s.height = (H - cy) + R * (phone ? .42 : .5) - (phone ? 70 : 110) + 'px';

  const gap = phone ? 5 : 8, spread = (phone ? 13 : 17) / R;
  seatsBox.style.setProperty('--s', phone ? '15px' : '22px');
  lines = []; seats = []; seatsBox.innerHTML = '';
  for (let i = 0; i < 6; i++) {
    const mid = Math.PI * (1.12 + .76 * (i + .5) / 6);
    const x0 = W * (.05 + .9 * i / 5), amp = Math.min(W * .034, 46) * (i % 2 ? 1 : -1);
    const ex0 = cx + Math.cos(mid) * (R + (phone ? 50 : 74)), ey0 = cy + Math.sin(mid) * (R + (phone ? 50 : 74));
    const waves = Math.max(1.5, Math.round((ey0 + 40) / (phone ? 190 : 210) * 2) / 2);
    const mids = [];
    for (let k = 0; k <= 160; k++) {
      const t = k / 160, e = t * t * (3 - 2 * t), fade = Math.min(1, (1 - t) * 3.2);
      mids.push([x0 + (ex0 - x0) * e + Math.sin(t * Math.PI * 2 * waves) * amp * fade, -40 + (ey0 + 40) * t]);
    }
    for (const side of [-1, 1]) {
      const ang = mid + side * spread;
      const ex = cx + Math.cos(ang) * (R + 22), ey = cy + Math.sin(ang) * (R + 22);
      /* две лыжни всегда параллельны: сдвиг по нормали, у стола расходятся к своим местам */
      const pts = mids.map(([x, y], k) => {
        const [xa, ya] = mids[Math.max(0, k - 1)], [xb, yb] = mids[Math.min(160, k + 1)];
        const l = Math.hypot(xb - xa, yb - ya) || 1, nx = -(yb - ya) / l, ny = (xb - xa) / l;
        const t = k / 160, g = seg(t, .8, 1), px = x - nx * side * gap, py = y - ny * side * gap;
        return [px + (ex - px) * g * g, py + (ey - py) * g * g];
      });
      lines.push({ pts, delay: i * .03 });
      const el = document.createElement('div');
      el.className = 'seat'; el.innerHTML = '<i></i>';
      el.style.setProperty('--d', -((i * 2 + (side > 0)) * .17) + 's');
      seatsBox.append(el);
      seats.push({ el, ang });
    }
  }
  lastP = -1;
}

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
function drawTable(p) {
  if (Math.abs(p - lastP) < .0004) return;
  lastP = p;
  const night = seg(p, .62, .72), dance = p > .74;
  $('night').style.opacity = night;
  $('archRose').style.opacity = night;
  ctx.clearRect(0, 0, W, H);
  ctx.lineCap = ctx.lineJoin = 'round';
  const groove = mix([126, 158, 186], [255, 179, 190], night).join();
  lines.forEach(({ pts, delay }) => {
    const n = seg(p, delay, .36 + delay) * 160;
    if (n <= 0) return;
    const path = dx => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0] + dx, pts[0][1]);
      for (let k = 1; k <= Math.floor(n); k++) ctx.lineTo(pts[k][0] + dx, pts[k][1]);
      ctx.stroke();
    };
    if (night < 1) { ctx.strokeStyle = `rgba(255,255,255,${1 - night})`; ctx.lineWidth = W < 800 ? 4 : 6; path(2.5); }
    ctx.strokeStyle = `rgb(${groove})`; ctx.lineWidth = W < 800 ? 3 : 5; path(0);
  });
  const hop = seg(p, .7, .8), r = R + 22 - hop * (W < 800 ? 46 : 62);
  seats.forEach(({ el, ang }, i) => {
    el.style.transform = `translate(${cx + Math.cos(ang) * r}px,${cy + Math.sin(ang) * r}px)`;
    el.classList.toggle('in', p > .35 + Math.floor(i / 2) * .03);
  });
  seatsBox.classList.toggle('dance', dance);
  const vis = [1 - seg(p, .41, .45), seg(p, .46, .5) - seg(p, .61, .65), seg(p, .69, .74)];
  stages.forEach((s, i) => { s.style.opacity = vis[i]; });
  $('meters').textContent = (1850 + .75 * seg(p, .74, .88)).toFixed(2).replace('.', ',');
}

/* высота по прокрутке */
let stops = [], landedAt = 1e9;
const docTop = el => { let y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };
function measure() {
  const vh = innerHeight, d = document.querySelector('.descent'), top = docTop(d), step = d.offsetHeight / 3;
  stops = [[0, 2738], [top, 2738], [top + step, 2008], [top + step * 2, 1850]];
  const t = docTop(table), th = table.offsetHeight;
  /* та же шкала, что у сцены со столом */
  const at = p => motion ? t - vh * .6 + p * (th - vh * .4) : t + (p - .7) * th;
  stops.push([at(.74), 1850], [at(.88), 1850.75]);
  landedAt = t + th - vh * .5;
}
function altAt(y) {
  if (y <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [y1, a1] = stops[i], [y0, a0] = stops[i - 1];
    if (y <= y1) return a0 + (a1 - a0) * (y - y0) / Math.max(1, y1 - y0);
  }
  return stops.at(-1)[1];
}

const scenes = [...document.querySelectorAll('.scene .bg img')];
let queued = false;
function frame() {
  queued = false;
  const y = scrollY, vh = innerHeight, a = altAt(y);
  $('altNum').textContent = a > 1850.005 && a < 1851 ? a.toFixed(2).replace('.', ',') : Math.round(a);
  tape.style.transform = `translateY(${(a - 2738) * PX}px)`;
  document.documentElement.classList.toggle('landed', y > landedAt);
  if (!motion) return;
  if (y < vh * 1.2) $('numWrap').style.transform = `translateY(${y * .42}px)`;
  const d0 = stops[1][0], step = stops[2][0] - d0;
  scenes.forEach((im, i) => {
    const k = clamp((y - d0 - step * i) / step, -1, 1);
    im.style.transform = `translateY(${k * -4}%)`;
  });
  const r = table.getBoundingClientRect();
  if (r.top < vh && r.bottom > 0) drawTable(clamp((-r.top + vh * .6) / (r.height - vh * .4)));
}
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
let lastW = 0;
function reset() { layout(); measure(); ask(); lastW = innerWidth; }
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
