function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export class MobileControls {
  constructor(input, root, onPause) {
    this.input = input;
    this.root = root;
    this.onPause = onPause;

    this.leftPad = root.querySelector("#left-pad");
    this.rightPad = root.querySelector("#right-pad");
    this.leftThumb = this.leftPad.querySelector(".thumb");
    this.rightThumb = this.rightPad.querySelector(".thumb");
    this.fireBtn = root.querySelector("#fire-btn");
    this.pauseBtn = root.querySelector("#pause-btn");

    this.leftPointerId = null;
    this.rightPointerId = null;

    this.bind();
  }

  bind() {
    const bindPad = (pad, side) => {
      pad.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (side === "left") {
          this.leftPointerId = e.pointerId;
          pad.setPointerCapture(e.pointerId);
          this.updatePad(side, e);
        } else {
          this.rightPointerId = e.pointerId;
          pad.setPointerCapture(e.pointerId);
          this.updatePad(side, e);
        }
      });

      pad.addEventListener("pointermove", (e) => {
        if ((side === "left" && e.pointerId !== this.leftPointerId) || (side === "right" && e.pointerId !== this.rightPointerId)) {
          return;
        }
        this.updatePad(side, e);
      });

      const end = (e) => {
        if (side === "left" && e.pointerId === this.leftPointerId) {
          this.leftPointerId = null;
          this.leftThumb.style.transform = "translate(-50%, -50%)";
          this.input.setMobileMove(0, 0);
        }
        if (side === "right" && e.pointerId === this.rightPointerId) {
          this.rightPointerId = null;
          this.rightThumb.style.transform = "translate(-50%, -50%)";
          this.input.setMobileAim(0, 0);
        }
      };

      pad.addEventListener("pointerup", end);
      pad.addEventListener("pointercancel", end);
    };

    bindPad(this.leftPad, "left");
    bindPad(this.rightPad, "right");

    this.fireBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.input.setMobileFire(true);
    });
    this.fireBtn.addEventListener("pointerup", () => this.input.setMobileFire(false));
    this.fireBtn.addEventListener("pointercancel", () => this.input.setMobileFire(false));
    this.fireBtn.addEventListener("pointerleave", () => this.input.setMobileFire(false));

    this.pauseBtn.addEventListener("click", () => {
      if (this.onPause) {
        this.onPause();
      }
    });
  }

  updatePad(side, e) {
    const pad = side === "left" ? this.leftPad : this.rightPad;
    const thumb = side === "left" ? this.leftThumb : this.rightThumb;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const radius = rect.width / 2 - 8;

    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(radius, dist);
    const nx = dist > 0.0001 ? dx / dist : 0;
    const ny = dist > 0.0001 ? dy / dist : 0;

    const mx = nx * clampedDist;
    const my = ny * clampedDist;
    thumb.style.transform = `translate(calc(-50% + ${mx}px), calc(-50% + ${my}px))`;

    const outX = clamp(dx / radius, -1, 1);
    const outY = clamp(dy / radius, -1, 1);
    if (side === "left") {
      this.input.setMobileMove(outX, outY);
    } else {
      this.input.setMobileAim(outX, outY);
    }
  }
}