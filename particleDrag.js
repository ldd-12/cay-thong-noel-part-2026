import { ChristmasScene as BaseScene } from './scene.js';

// Rê hết chiều ngang màn hình tương ứng với khoảng 3/4 vòng quay.
const DRAG_TURN = Math.PI * 1.5;

// Giá trị nhỏ hơn thì quán tính kéo dài hơn sau khi thả chuột.
const FRICTION = 2.6;

export class ChristmasScene extends BaseScene {
  constructor(canvas, star) {
    super(canvas, star);

    this.dragPointer = null;
    this.lastPointerX = 0;
    this.lastPointerTime = 0;

    // Góc do người dùng xoay, cộng thêm vào góc tự quay của scene.js.
    this.handAngle = 0;
    this.angularVelocity = 0;
    this.lastFrameTime = null;

    const release = () => {
      if (this.dragPointer === null) return;

      // Nếu rê rồi giữ chuột đứng yên trước khi thả,
      // phần quán tính cũng giảm theo khoảng thời gian đứng yên.
      const idle = (performance.now() - this.lastPointerTime) / 1000;
      this.angularVelocity *= Math.exp(-12 * idle);
      this.dragPointer = null;
    };

    window.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      if (!(this.scatter > .35) || event.target.closest('button')) return;

      this.dragPointer = event.pointerId;
      this.lastPointerX = event.clientX;
      this.lastPointerTime = performance.now();
      this.angularVelocity = 0;
    });

    window.addEventListener('pointermove', event => {
      if (event.pointerId !== this.dragPointer) return;

      if (!(event.buttons & 1)) {
        release();
        return;
      }

      const now = performance.now();
      const dt = Math.max(.004, (now - this.lastPointerTime) / 1000);
      const dx = event.clientX - this.lastPointerX;

      // Trong phép chiếu của scene.js, góc dương đưa hạt ở phía
      // trước sang trái. Vì vậy rê sang trái (dx âm) lấy dấu trừ.
      const deltaAngle = -dx / Math.max(1, this.w) * DRAG_TURN;
      this.handAngle += deltaAngle;

      // Lấy vận tốc gần nhất để lúc buông tay vẫn quay đúng chiều.
      const sample = Math.max(-8, Math.min(8, deltaAngle / dt));
      const blend = 1 - Math.exp(-24 * dt);
      this.angularVelocity += (sample - this.angularVelocity) * blend;

      this.lastPointerX = event.clientX;
      this.lastPointerTime = now;
    });

    for (const type of ['pointerup', 'pointercancel']) {
      window.addEventListener(type, event => {
        if (event.pointerId === this.dragPointer) release();
      });
    }

    window.addEventListener('blur', release);
    document.addEventListener('pointerleave', release);
  }

  render(t, progress, ready, final) {
    const dt = this.lastFrameTime === null
      ? 0
      : Math.min(.08, Math.max(0, t - this.lastFrameTime));

    this.lastFrameTime = t;

    if (progress < .01) {
      // Cây đã tụ hoàn toàn, kết thúc lượt xoay bằng tay.
      this.dragPointer = null;
      this.angularVelocity = 0;
      this.handAngle = 0;
    } else if (this.dragPointer === null) {
      // Dùng ma sát theo thời gian để tốc độ giảm đều trên cả
      // màn hình 60 Hz lẫn 120 Hz. Góc không bật ngược về vị trí cũ.
      const decay = Math.exp(-FRICTION * dt);
      this.handAngle += this.angularVelocity * (1 - decay) / FRICTION;
      this.angularVelocity *= decay;

      if (Math.abs(this.angularVelocity) < .002) {
        this.angularVelocity = 0;
      }
    }

    return super.render(t, progress, ready, final);
  }

  branches() {
    // Scene gốc đã tính góc tự quay ở đầu mỗi khung hình.
    // Ghép thêm một phép quay quanh trục đứng cho toàn bộ đám hạt.
    // Cành, điểm sáng và pha lê sau đó đều dùng chung góc này.
    const extra = this.handAngle * this.scatter;
    const cosExtra = Math.cos(extra);
    const sinExtra = Math.sin(extra);

    const baseCos = this.c;
    const baseSin = this.s;

    this.c = baseCos * cosExtra - baseSin * sinExtra;
    this.s = baseSin * cosExtra + baseCos * sinExtra;

    super.branches();
  }
}