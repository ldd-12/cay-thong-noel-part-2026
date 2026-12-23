// Hệ tọa độ 3D: ngọn cây ở y = 0, chân cây ở y = 1, trục z hướng về camera.
const TAU = Math.PI * 2;
const { sin, cos, pow, abs, random, min, max } = Math;
const clamp = n => min(1, max(0, n));
const mix = (a, b, amount) => a + (b - a) * amount;
function smooth(a, b, n) {
  const u = clamp((n - a) / (b - a));
  return u * u * (3 - 2 * u);
}

// Dùng chung ba gradient chuẩn hóa, chỉ thay đổi tỷ lệ khi vẽ từng đốm sáng.
function bloom(rgb) {
  const ctx = document.createElement('canvas').getContext('2d');
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const [offset, alpha] of [[0,1],[.06,.9],[.14,.48],[.33,.16],[.62,.04],[1,0]]) {
    light.addColorStop(offset, 'rgba(' + rgb + ',' + alpha + ')');
  }
  return light;
}
const rose = bloom('255,106,171');
const pearl = bloom('255,219,236');
const berry = bloom('212,65,133');
const needleColors = ['#a93467','#db5590','#f48bb5','#ffb6cd','#ffe3ee'];

function makeDust(count) {
  return Array.from({ length: count }, () => ({
    x: random(), y: random(), depth: random(), phase: random() * TAU
  }));
}

// Tạo các tầng cành, mỗi cành mang nhiều cụm lá. Tính hình học một lần.
function makeBranches(compact) {
  const groups = needleColors.map(() => []);
  const lights = [];
  const layers = 21;
  for (let level = 1; level <= layers; level++) {
    const v = level / layers;
    const count = Math.round(9 + 23 * v);
    for (let j = 0; j < count; j++) {
      const angle = j * TAU / count + level * 2.4 + (random() - .5) * .12;
      const reach = (.025 + .33 * pow(v, .9)) * (.83 + random() * .2);
      const base = v * .96 + (random() - .5) * .043;
      const bend = (random() - .5) * .6;
      for (let k = 0; k < (compact ? 20 : 32); k++) {
        const f = pow(random(), .52);
        const a = angle + bend * f + (random() - .5) * .23;
        const length = (.008 + random() * .03) * (.55 + v * .45);
        const radius = reach * (.04 + .96 * f);
        const x = radius * cos(a);
        const z = radius * sin(a);
        const y = base - .095 * (1 - f) - .056 * f ** 5 + random() * .032;
        if (y < .038) continue;
        const tip = a + (random() - .5) * 2.3;
        const tone = Math.floor(random() ** 2 * 5);
        const point = {
          x, y, z, dx: cos(tip) * length, dz: sin(tip) * length,
          dy: length * (.74 - f * 1.05 - random() * .72),
          sx: (random() - .5) * 2.65, sy: random() * 1.72 - .36,
          sz: random() * 2.8 - 1.25, phase: random() * TAU
        };
        groups[tone].push(point);
        if (random() < (compact ? .077 : .059)) lights.push(point);
      }
    }
  }
  return { groups, lights };
}

// Tách tọa độ đích của các mảnh pha lê để tua ngược đúng quỹ đạo cũ.
function makeShards() {
  return Array.from({ length: 145 }, () => {
    const y = random();
    const a = random() * TAU;
    return {
      x: cos(a) * y * .31, z: sin(a) * y * .31, y,
      sx: (random() - .5) * 2.45, sy: random() * 1.5 - .25,
      sz: random() * 2.7 - 1.15, phase: TAU * random(), size: .009 + random() ** 3 * .047
    };
  });
}

export class ChristmasScene {
  constructor(canvas, star) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.star = star;
    this.dust = makeDust(480);
    this.shards = makeShards();
    this.tree = makeBranches(innerWidth < 720);
    this.pulseStart = -100;
    this.time = 0;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.w = innerWidth;
    this.h = innerHeight;
    this.portrait = this.w <= this.h;
    const ratio = min(devicePixelRatio || 1, 2, Math.sqrt(3000000 / (this.w * this.h)));
    this.ratio = ratio;
    this.canvas.width = Math.round(this.w * ratio);
    this.canvas.height = Math.round(this.h * ratio);
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.unit = min(this.w, this.h);
  }

  glow(x, y, radius, opacity, sprite = pearl) {
    if (radius <= 0 || opacity <= 0) return;
    this.ctx.globalAlpha = clamp(opacity);
    const scale = this.ratio * radius;
    this.ctx.setTransform(scale, 0, 0, scale, x * this.ratio, y * this.ratio);
    this.ctx.fillStyle = sprite;
    this.ctx.fillRect(-1, -1, 2, 2);
    this.ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
  }

  glint(x, y, radius, opacity) {
    const ctx = this.ctx;
    this.glow(x, y, radius * 2.6, opacity * .8);
    ctx.globalAlpha = clamp(opacity);
    ctx.fillStyle = '#fff5fa';
    ctx.beginPath();
    ctx.moveTo(x, y - radius);
    ctx.quadraticCurveTo(x + .065 * radius, y, x + radius * .72, y);
    ctx.quadraticCurveTo(x, y + .04 * radius, x, y + radius);
    ctx.quadraticCurveTo(x - .06 * radius, y, x - radius * .72, y);
    ctx.quadraticCurveTo(x, y - .055 * radius, x, y - radius);
    ctx.fill();
  }

  background(t, opacity) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.globalCompositeOperation = 'lighter';
    if (opacity <= 0) return;
    for (const p of this.dust) {
      const x = (p.x * (this.w + 40) + 16 * sin(t * .18 + p.phase)) - 20;
      const y = (p.y * (this.h + 20) + t * (4 + p.depth ** 3 * 28)) % (this.h + 20) - 10;
      const size = .65 + p.depth ** 6 * 2.5;
      const alpha = (.41 + .27 * sin(t * 1.4 + p.phase)) * opacity;
      if (p.depth > .965) this.glow(x, y, size * 3.5, alpha * .65);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#ffd6eb';
      ctx.fillRect(x, y, size * .86, size);
    }
  }

  intro(t, phase, title) {
    const ctx = this.ctx;
    const x = this.w / 2;
    const y = this.h / 2;
    const size = this.unit;
    const opening = t < .92;
    this.background(t, smooth(.42, 1.55, t));
    const burst = opening ? clamp((t - .15) / .82) : phase;
    if (opening && burst === 0) return;
    const alpha = sin(Math.PI * burst) ** .65;
    this.glow(x, y - (opening ? .025 * size : 0), size * .58, alpha * .82, rose);
    this.glow(x, y, size * .39, alpha * (opening ? 1 : .36));
    ctx.strokeStyle = '#ffd3e5';
    for (const p of this.dust) {
      const a = p.phase + t * .07;
      const d = (opening ? 0 : title ? .17 : .1) + (.24 + p.depth * .94) * (1 - (1 - burst) ** 2);
      const r = d * size * (.4 + p.x * .82);
      const px = x + cos(a) * r;
      const py = y + sin(a) * r;
      ctx.globalAlpha = alpha * (.1 + p.depth * .75);
      if (p.y > .72) {
        const tail = size * (.004 + p.x * (1 - burst) * .14);
        ctx.lineWidth = .4 + p.depth;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px - cos(a) * tail, py - sin(a) * tail);
        ctx.stroke();
      } else this.glow(px, py, 2 + 10 * p.y, alpha * .95);
    }
    if (opening) return;
    // Hai vòng sao chổi nghiêng ngược chiều.
    for (const side of [-1, 1]) {
      const tilt = side * (.22 + .14 * sin(t));
      const radius = size * (title ? .59 : .32) * (.83 + .32 * burst);
      for (let i = 0; i < 220; i++) {
        const a = t * 4.2 + side * 1.57 - i * .013;
        const strength = (1 - i / 220) * alpha;
        const dx = radius * cos(a);
        const dy = radius * .56 * sin(a);
        this.glow(x + dx * cos(tilt) - dy * sin(tilt), y + dx * sin(tilt) + dy * cos(tilt),
          i === 0 ? 31 : 5, strength * .64, i < 25 ? pearl : rose);
      }
    }
  }

  // Chiếu phối cảnh sau khi xoay quanh trục đứng.
  project(p) {
    const x = mix(p.x, p.sx, this.scatter);
    const z = mix(p.z, p.sz, this.scatter);
    const depth = x * this.s + z * this.c;
    const scale = this.size / (1 - depth * .41);
    this.px = this.cx + (x * this.c - z * this.s) * scale;
    this.py = this.cy + (mix(p.y, p.sy, this.scatter) - .5) * scale;
    this.scale = scale;
    this.depth = depth;
  }

  branches() {
    const ctx = this.ctx;
    const scatter = this.scatter;
    for (let i = 0; i < this.tree.groups.length; i++) {
      const group = this.tree.groups[i];
      ctx.fillStyle = ctx.strokeStyle = needleColors[i];
      ctx.globalAlpha = (.48 + .08 * i) * (1 - scatter * .25);
      ctx.lineWidth = max(.65, this.size * (.001 + .00012 * i));
      ctx.beginPath();
      for (let j = 0; j < group.length; j++) {
        const p = group[j];
        if (p.y < 1 - this.growth) continue;
        this.project(p);
        if (j % 3 === 0) {
          const length = this.scale * (1 - .95 * scatter);
          const dx = (p.dx * this.c - p.dz * this.s) * length;
          ctx.moveTo(this.px, this.py);
          ctx.lineTo(this.px + dx, this.py + p.dy * length);
        } else {
          const dot = max(.84, this.scale * (.0017 + .00023 * p.phase));
          ctx.fillRect(this.px, this.py, dot, dot);
        }
      }
      ctx.stroke();
    }
    for (const p of this.tree.lights) {
      if (p.y < 1 - this.growth) continue;
      this.project(p);
      const twinkle = .54 + .44 * sin(this.time * 2.9 + p.phase * 8);
      const sweep = max(0, 1 - abs(this.wave - p.y) * 9);
      const front = clamp(.58 + this.depth * 2.8);
      const intensity = (.22 + .75 * twinkle) * front + sweep * .47;
      const radius = this.scale * (.009 + .019 * twinkle + .012 * sweep);
      if (p.phase < .43 && this.scatter < .6) {
        this.glint(this.px, this.py, radius * .65, intensity);
      } else {
        this.glow(this.px, this.py, radius, intensity, p.phase > 3 ? pearl : rose);
      }
    }
  }

  crystals() {
    const ctx = this.ctx;
    for (const p of this.shards) {
      if (p.y < 1 - this.growth) continue;
      this.project(p);
      const angle = p.phase + this.time * .56;
      const size = this.scale * p.size * (.23 + this.scatter);
      const width = size * (.16 + .24 * abs(sin(angle)));
      const light = (.32 + .65 * pow(abs(cos(angle * 1.9)), 7)) * clamp(.72 + this.depth * 2);
      this.glow(this.px, this.py, size * 2.9, light * .69, rose);
      ctx.save();
      ctx.translate(this.px, this.py);
      ctx.rotate(angle);
      ctx.globalAlpha = light;
      for (const sign of [-1, 1]) {
        ctx.fillStyle = sign === 1 ? '#ffdfeb' : '#cf5687';
        ctx.beginPath();
        ctx.moveTo(0, -size);
        ctx.lineTo(width * sign, -size * .28);
        ctx.lineTo(width * .72 * sign, size * .58);
        ctx.lineTo(0, size);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  ribbon(strength, back) {
    const start = this.wave;
    if (strength === 0 && (start < -.14 || start > 1.18)) return;
    const count = 780;
    for (let i = 0; i <= count; i++) {
      const v = i / count;
      if (this.time < 4.6 && 1 - v > smooth(3, 4.6, this.time)) continue;
      const a = v * TAU * 3.65 + this.time * .36;
      const r = .031 + .37 * v;
      const z = sin(a) * r;
      if ((z < 0) !== back) continue;
      const pulse = max(0, 1 - abs(v - start) * 10);
      const intensity = strength * .52 + pulse;
      if (intensity <= .001) continue;
      const scale = this.size / (1 - z * .41);
      const x = this.cx + r * cos(a) * scale;
      const y = this.cy + (v * .92 - .477) * scale;
      const alpha = intensity * (back ? .14 : .66);
      this.glow(x, y, scale * (.035 + .025 * pulse), alpha * .48, rose);
      this.glow(x, y, scale * .012, alpha * .98);
      this.glow(x + scale * .009 * sin(i * 17), y + scale * .014 * cos(i * 13), scale * .006, alpha);
      if (i % 55 === 0) this.glint(x, y, .017 * scale, intensity * .9);
    }
  }

  topStar(x, y, radius, heart) {
    const ctx = this.ctx;
    const flash = max(0, 1 - this.pulseAge / 1.25);
    this.glow(x, y, radius * 4.3, .74 + flash * .24, rose);
    this.glow(x, y, radius * 2.1, .68 + flash);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(.085 * sin(this.time * 1.7));
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 - Math.PI / 2;
      const b = a + Math.PI / 5;
      const outer = radius * (1 - heart * .48);
      const r1 = i % 2 ? outer * .46 : outer;
      const r2 = i % 2 ? outer : outer * .46;
      ctx.globalAlpha = 1;
      ctx.fillStyle = i % 2 ? '#ffe5e9' : '#ff89b7';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r1 * cos(a), r1 * sin(a));
      ctx.lineTo(r2 * cos(b), r2 * sin(b));
      ctx.fill();
    }
    ctx.restore();
    this.glint(x, y, radius * (.83 + .28 * sin(this.time * 3.5)), .9);
    if (flash > 0) {
      for (let i = 0; i < 140; i++) {
        const a = this.pulseAge * 13 - i * .022;
        const r = radius * (1.1 + this.pulseAge * 1.6);
        this.glow(x + r * cos(a), y + r * sin(a), radius * .38, flash * (1 - i / 140));
      }
    }
    if (heart <= 0) return;
    for (let i = 0; i <= 210 * heart; i++) {
      const a = i * TAU / 210;
      const hx = 16 * sin(a) ** 3;
      const hy = 13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a);
      const scale = radius * .082;
      this.glow(x + hx * scale, y - hy * scale, radius * (.26 + .18 * sin(i * 14)), .58);
    }
  }

  ignite() {
    if (this.pulseAge > .12) this.pulseStart = this.time;
  }

  render(t, progress, ready, final) {
    this.time = t;
    this.scatter = smooth(0, 1, progress);
    this.growth = smooth(.48, 3.25, t);
    const ribbon = smooth(3, 4.6, t) * (1 - this.scatter);
    const angle = t * .19 + progress * 1.8;
    this.c = cos(angle);
    this.s = sin(angle);
    const size = min(this.w * 1.05, this.h * .805);
    this.size = this.portrait ? mix(size, min(this.w * .95, this.h * .456), final) : size;
    this.cx = this.w * (.5 - (this.portrait ? 0 : .17) * final);
    this.cy = this.h * (this.portrait ? .47 - .155 * final : .48);
    this.pulseAge = t - this.pulseStart;
    this.wave = this.pulseAge < 3.2 ? (this.pulseAge - .43) / 2.37 : -2;
    this.background(t, 1);
    this.glow(this.cx, this.cy + .16 * this.size, this.size * .75, .32, berry);
    for (let i = 1; i <= 8; i++) {
      const v = i / 8;
      this.glow(this.cx, this.cy + (v * .86 - .445) * this.size,
        this.size * (.13 + v * .42), .29 * (1 - this.scatter), berry);
    }
    this.ribbon(ribbon, true);
    if (t < 3.5) {
      const height = this.size * smooth(0, .85, t);
      const foot = this.cy + .5 * this.size;
      const ctx = this.ctx;
      ctx.globalAlpha = 1 - smooth(1.1, 3.5, t);
      ctx.strokeStyle = '#ffb7d6';
      ctx.lineWidth = Math.max(1, this.size * .004);
      ctx.beginPath();
      ctx.moveTo(this.cx, foot);
      ctx.lineTo(this.cx, foot - height);
      ctx.stroke();
      this.glow(this.cx, foot - height, .06 * this.size, .7 * (1 - smooth(.85, 1.5, t)));
    }
    this.branches();
    this.crystals();
    this.ribbon(ribbon, false);
    const x = this.cx;
    const y = this.cy - .495 * this.size;
    const radius = this.size * .044;
    this.star.hidden = !ready || this.scatter > .05;
    if (this.scatter < .13 && t > 4.25) {
      this.topStar(x, y, radius * (1 - this.scatter / .13) * smooth(4.25, 4.6, t), final);
      const hitSize = max(64, radius * 3.55);
      this.star.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + hitSize + 'px;height:' + hitSize + 'px';
    }
    return smooth(.35, 1, final);
  }
}
