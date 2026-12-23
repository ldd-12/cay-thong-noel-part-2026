// import { ChristmasScene } from './scene.js';
import { ChristmasScene } from './particleDrag.js';

// Hai dải cực quang được vẽ một lần, sau đó trôi chậm sau cây.
function createWeather(canvas) {
  const ctx = canvas.getContext('2d');

  const curtains = ['231,96,183', '158,137,243'].map((rgb, layer) => {
    const sheet = document.createElement('canvas');
    sheet.width = 960;
    sheet.height = 360;

    const g = sheet.getContext('2d');

    for (let x = 0; x < 960; x += 2) {
      const u = x / 960;
      const fold = Math.sin(7 * u + layer + .7 * Math.sin(11 * u));
      const y = 171 + 62 * fold + 29 * Math.sin(17 * u + layer);
      const height = 95 + 33 * Math.sin(12 * u);
      const alpha = (.26 + .16 * Math.cos(46 * u + 5 * fold) ** 2) *
        (.72 + .28 * Math.sin(x * .31));

      const gradient = g.createLinearGradient(0, y - height, 0, y + 18);

      for (const [stop, strength] of [
        [0, 0], [.52, .23], [.85, .75], [.94, 1], [1, 0]
      ]) {
        gradient.addColorStop(stop, 'rgba(' + rgb + ',' + alpha * strength + ')');
      }

      g.fillStyle = gradient;
      g.fillRect(x, y - height, 2, height + 18);
    }

    return sheet;
  });

  const flakes = Array.from({ length: 160 }, () => ({
    x: Math.random(),
    y: Math.random(),
    z: Math.random(),
    phase: Math.random() * 6.28
  }));

  return function weather(t, w, h) {
    ctx.save();

    // Đẩy cực quang ra phía sau cây và hạt pha lê.
    ctx.globalCompositeOperation = 'destination-over';

    curtains.forEach((sheet, i) => {
      ctx.globalAlpha = .84;
      ctx.drawImage(
        sheet,
        w * (-.14 + .065 * Math.sin(t * .12 + i * 2)),
        h * (-.13 + i * .15 + .024 * Math.cos(t * .18 + i)),
        w * 1.3,
        h * .88
      );
    });

    // Bông tuyết gần camera lớn hơn và rơi nhanh hơn.
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#fff3fa';

    const count = w < 650 ? 90 : 160;
    for (let i = 0; i < count; i++) {
      const p = flakes[i];
      const y = (p.y * (h + 16) + t * (20 + 58 * p.z)) % (h + 16) - 8;
      const x = (p.x * (w + 80) + t * 8 +
        10 * Math.sin(t * .65 + p.phase)) % (w + 80) - 30;
      const r = .7 + 2.15 * p.z ** 3;

      ctx.globalAlpha = .32 + .48 * p.z;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 1.22, -.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };
}

// Ngôi sao lao xuống đúng vị trí gốc cây.
function landingStar(scene, t) {
  const w = scene.w;
  const h = scene.h;
  const size = Math.min(w * 1.05, h * .805);
  const ground = h * (scene.portrait ? .47 : .48) + size * .5;
  const flight = 1.05;

  function point(age) {
    const u = Math.min(1, Math.max(0, age / flight));
    return [
      w * (.85 - .35 * u),
      -35 + (ground + 35) * u ** 1.48
    ];
  }

  const fade = Math.max(0, 1 - (t - flight) / .32);
  if (fade <= 0) return;

  const radius = Math.min(w, h) * .032;

  // Mỗi điểm trên đuôi là vị trí sao vừa đi qua.
  for (let i = 32; i >= 1; i--) {
    const [x, y] = point(t - i * .008);
    scene.glow(
      x, y,
      radius * (1 - i / 42),
      fade * (1 - i / 33) * .72
    );
  }

  const [x, y] = point(t);
  scene.glint(x, y, radius * 1.4, Math.min(1, fade));

  if (t >= flight) {
    const dt = t - flight;

    for (let i = 0; i < 28; i++) {
      const a = i * 2.4;
      const distance = dt * size * (.20 + (i % 5) * .065);

      scene.glow(
        x + Math.cos(a) * distance,
        y - Math.abs(Math.sin(a)) * distance,
        radius * .28,
        fade
      );
    }
  }
}

const openingTime = .92;
const littleGift = document.querySelector('#littleGift');
const music = document.querySelector('#music');
const gift = document.querySelector('#gift');
const star = document.querySelector('#star');
const hint = document.querySelector('#hint');
const wish = document.querySelector('#wish');
const sky = document.querySelector('#sky');

music.volume = .42;

let musicArmed = false;
let tryingMusic = false;

async function startMusic() {
  if (!musicArmed || tryingMusic) return;

  tryingMusic = true;

  try {
    await music.play();
    musicArmed = false;

    for (const name of ['pointerdown', 'keydown', 'click']) {
      window.removeEventListener(name, startMusic, true);
    }
  } catch {
    // Nếu trình duyệt yêu cầu tương tác, thử lại ở lần chạm hoặc nhấn phím sau.
  } finally {
    tryingMusic = false;
  }
}

for (const name of ['pointerdown', 'keydown', 'click']) {
  window.addEventListener(name, startMusic, true);
}

// Hộp và nắp nằm trên hai canvas riêng.
// Muốn dùng ảnh riêng, vẽ PNG trong suốt vào từng lớp bằng drawImage().
function paintGift() {
  let ctx;

  const pearl = ['#ae396d', '#fb90b4', '#fff1ed', '#f7a4be', '#cb527e', '#ffb9cb'];
  const silk = ['#832044', '#e24c7f', '#ffacc0', '#fff2ed', '#ff91b6', '#d9306b', '#8d173e'];
  const edge = '#ffe7eb';

  function layer(id) {
    ctx = document.getElementById(id).getContext('2d');
    ctx.scale(3, 3);
    ctx.lineJoin = 'round';
  }

  function gradient(colors, x, y, endX, endY) {
    const fill = ctx.createLinearGradient(x, y, endX, endY);
    colors.forEach((color, index) => {
      fill.addColorStop(index / (colors.length - 1), color);
    });
    return fill;
  }

  function shape(d, fill, stroke = null, width = 1) {
    const path = new Path2D(d);

    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }

    if (stroke) {
      ctx.lineWidth = width;
      ctx.strokeStyle = stroke;
      ctx.stroke(path);
    }
  }

  function sparkle(x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.shadowColor = '#ffdded';
    ctx.shadowBlur = 16;

    shape(
      'M0 -1 Q.05 -.07 .74 0 Q.05 .03 0 1 Q-.05 .03 -.74 0 Q-.05 -.07 0 -1',
      '#fffdf5'
    );

    ctx.restore();
  }

  layer('box');

  shape('M66 178 L196 131 L375 168 L246 226 Z',
    gradient(['#f96597', '#fff6fb'], 215, 140, 210, 216), edge);

  const front = 'M66 177 L247 216 L247 389 Q247 393 242 392 L72 347 Q66 345 66 340 Z';
  const side = 'M247 216 L375 168 L375 327 Q375 332 371 334 L247 392 Z';

  shape(front, gradient(['#f07b9f', '#ffb7cc', '#ffd8de', '#f895b8'], 67, 300, 247, 285), edge);
  shape(side, gradient(['#ca4a7f', '#a02b62', '#f37ea6'], 247, 280, 376, 287), '#ffabca');
  shape('M74 207 L74 339 L239 382 L239 245 M255 242 L255 379 L368 329 L368 203',
    null, '#ffe2ccbd', 1.3);

  for (const panel of [front, side]) {
    ctx.save();
    ctx.clip(new Path2D(panel));
    ctx.globalAlpha = .65;

    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 11; col++) {
        const x = 88 + 28 * col + (row % 2) * 14;
        const y = 214 + row * 25 +
          (x < 247 ? (x - 88) * .24 : 39 - (x - 247) * .43);
        sparkle(x, y, row % 2 ? 1.6 : 4);
      }
    }

    ctx.restore();
  }

  shape('M135 193 L177 202 L177 375 L135 364 Z', gradient(silk, 135, 300, 178, 298), '#ffcfda');
  shape('M298 194 L329 183 L329 353 L298 369 Z', gradient(silk, 296, 264, 335, 264), '#fe8aa3');
  shape('M66 188 L247 229 L375 180 L375 213 L247 267 L66 222 Z',
    gradient(['#560a31c9', '#7f173d00'], 224, 218, 216, 256));

  sparkle(247, 355, 10);
  sparkle(87, 257, 6);
  sparkle(330, 303, 7);

  layer('lid');

  shape('M55 152 L190 109 L385 141 L247 195 Z', gradient(pearl, 212, 105, 224, 195), edge, 2);
  shape('M55 152 L247 195 L247 239 L55 193 Z',
    gradient(['#fff0ec', '#ffbbcc', '#ff8ab4', '#ffd1dd'], 147, 172, 138, 214), edge, 1.6);
  shape('M247 195 L385 141 L385 184 L247 239 Z',
    gradient(['#fa93b2', '#ae2d60', '#f98daf'], 248, 198, 385, 182), '#ffcede', 1.5);
  shape('M55 188 L247 234 L385 179', null, '#fff0e2', 1.2);
  shape('M129 169 L268 122 L305 128 L175 179 Z', gradient(silk, 129, 165, 141, 195), edge);
  shape('M109 135 L150 122 L337 160 L302 174 Z', gradient(pearl, 215, 134, 206, 163), edge);
  shape('M129 169 L175 179 L175 222 L129 211 Z', gradient(silk, 129, 188, 175, 188), edge);
  shape('M302 174 L337 160 L337 203 L302 218 Z', gradient(silk, 298, 180, 342, 180), edge);

  ctx.save();
  ctx.translate(218, 140);

  for (const flip of [1, -1]) {
    ctx.save();
    ctx.scale(flip, 1);
    if (flip < 0) ctx.rotate(-.13);

    shape('M-3 -6 C-54 -6 -57 30 -103 23 Q-78 43 -92 64 L-62 52 L-49 69 C-56 28 -17 29 3 5 Z',
      gradient(silk, -92, 17, -50, 63), edge);
    shape('M1 -4 C-36 -65 -100 -116 -119 -65 C-144 -3 -84 12 -3 9 Z',
      gradient(['#f980a1', '#ffe5da', '#ff91b3', '#cc215e', '#780e40'], -66, -85, -98, 2), edge, 1.7);
    shape('M-4 4 C-45 -21 -111 -82 -119 -43 C-126 -11 -73 8 -4 4 Z',
      gradient(['#ff7297', '#ac174e', '#570d31', '#ec4273'], -62, -57, -76, 5), '#ffbacf', 1.8);
    shape('M-7 3 C-38 -1 -78 4 -112 -26 C-76 -8 -48 -32 -7 -7 Z',
      gradient(silk, -53, -29, -58, 8), '#ff96ac');
    shape('M-4 -4 Q-52 -75 -92 -79 M-104 -12 Q-83 8 -22 6',
      null, '#fff0e4', 1.35);

    ctx.restore();
  }

  shape('M-18 -12 Q-13 -26 14 -19 Q26 -7 17 13 Q8 21 -15 14 Q-24 4 -18 -12 Z',
    gradient(silk, -21, -2, 22, 6), edge, 1.4);

  ctx.restore();

  shape('M224 152 Q209 172 210 219 Q211 233 202 249', null, '#8c3f53', 2.8);
  shape('M224 152 Q209 172 210 219 Q211 233 202 249', null, '#fff0cb', 1.4);

  ctx.save();
  ctx.translate(202, 269);
  ctx.rotate(.16);
  ctx.shadowColor = '#821645a0';
  ctx.shadowOffsetY = 8;
  ctx.shadowBlur = 12;

  shape('M0 -24 L7 -8 L24 -7 L11 5 L15 22 L0 13 L-16 22 L-12 5 L-24 -7 L-7 -8 Z',
    gradient(['#f19976', '#ffedc8', '#fff9de', '#ef996d', '#ffd09d'], -18, -19, 14, 24),
    '#fff9e3', 1.6);

  ctx.restore();

  sparkle(112, 71, 12);
  sparkle(281, 77, 8);
  sparkle(247, 195, 14);
  sparkle(56, 154, 9);
  sparkle(384, 179, 7);
  sparkle(195, 260, 7);
}

paintGift();

const miniature = littleGift.querySelector('canvas').getContext('2d');
for (const id of ['box', 'lid']) {
  miniature.drawImage(document.getElementById(id), 0, 0, 190, 190);
}

const scene = new ChristmasScene(sky, star);
const weather = createWeather(sky);

let wishOpened = false;
let wishProgress = 0;
let target = 0;
let position = 0;
let ready = false;
let startedAt;
let lastTime;
let touchY;

littleGift.addEventListener('click', () => {
  wishOpened = true;
  target = 0;
  littleGift.hidden = true;
  hint.hidden = true;
});

// Trạng thái tan/tụ độc lập với trạng thái đang đọc lời chúc.
function step(direction) {
  if (!ready) return;
  target = direction > 0 ? 1 : 0;
}

window.addEventListener('wheel', event => {
  if (event.ctrlKey) return;
  event.preventDefault();
  if (event.deltaY) step(Math.sign(event.deltaY));
}, { passive: false });

window.addEventListener('keydown', event => {
  if (event.repeat) return;
  if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(event.key)) step(1);
  if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(event.key)) step(-1);
});

window.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'mouse' && event.isPrimary) {
    touchY = event.clientY;
  }
});

window.addEventListener('pointerup', event => {
  if (touchY == null || !event.isPrimary || event.pointerType === 'mouse') return;

  const delta = touchY - event.clientY;
  touchY = null;

  if (Math.abs(delta) > 38) step(Math.sign(delta));
});

window.addEventListener('pointercancel', () => {
  touchY = null;
});

star.addEventListener('click', () => {
  if (ready && !star.hidden) scene.ignite();
});

function frame(now) {
  const elapsed = (now - startedAt) / 1000;
  const dt = Math.min(.08, (now - lastTime) / 1000);
  lastTime = now;

  if (elapsed >= openingTime && !gift.hidden) {
    gift.hidden = true;
    document.querySelector('main').classList.add('open');
  }

  if (elapsed < openingTime) {
    scene.intro(elapsed, 0, false);
  } else {
    const flightAge = elapsed - openingTime;
    const age = Math.max(0, flightAge - 1.05);

    if (flightAge < 1.05) {
      scene.background(flightAge, 1);
      weather(flightAge, scene.w, scene.h);
      landingStar(scene, flightAge);
      requestAnimationFrame(frame);
      return;
    }

    ready = age >= 4.6;
    hint.hidden = !ready || wishOpened;

    position += (target - position) * (1 - Math.exp(-4.1 * dt));
    if (Math.abs(target - position) < .001) position = target;

    wishProgress += ((wishOpened ? 1 : 0) - wishProgress) *
      (1 - Math.exp(-3.4 * dt));

    const reveal = scene.render(age, position, ready, wishProgress);

    weather(flightAge, scene.w, scene.h);
    landingStar(scene, flightAge);

    littleGift.hidden = !ready || wishOpened || position > .12;

    if (!littleGift.hidden) {
      const size = Math.max(58, Math.min(106, scene.size * .16));
      littleGift.style.width = size + 'px';
      littleGift.style.left = scene.cx + 'px';
      littleGift.style.top =
        Math.min(innerHeight - size / 2 - 37, scene.cy + scene.size * .49) + 'px';
    }

    wish.style.opacity = reveal;
    if (wishOpened) window.updateChristmasLetter?.(position, reveal);
    wish.classList.toggle('visible', reveal > .4);
    wish.style.transform = 'translateY(' + (-50 + 12 * (1 - reveal)) + '%)';
    wish.setAttribute('aria-hidden', String(reveal < .5));
  }

  requestAnimationFrame(frame);
}

gift.addEventListener('click', () => {
  musicArmed = true;
  

  gift.classList.add('opening');
  gift.disabled = true;
  startedAt = lastTime = performance.now();

  requestAnimationFrame(frame);
}, { once: true });