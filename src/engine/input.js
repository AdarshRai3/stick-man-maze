const MOVE_KEYS = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"]);

export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pointer = { x: canvas.width / 2, y: canvas.height / 2, inside: false };
    this.mouseDown = false;
    this.pauseQueued = false;
    this.plantBombQueued = false;
    this.armBombQueued = false;
    this.mobileMove = { x: 0, y: 0 };
    this.mobileAim = { x: 1, y: 0 };
    this.mobileFire = false;
    this.hasTouchAim = false;
    this.bound = [];

    this.bindEvents();
  }

  bindEvents() {
    const onKeyDown = (e) => {
      this.keys.add(e.code);
      if (e.code === "Escape") {
        this.pauseQueued = true;
      }
      if (e.code === "KeyR" && !e.repeat) {
        this.plantBombQueued = true;
      }
      if (e.code === "KeyE" && !e.repeat) {
        this.armBombQueued = true;
      }
      if (MOVE_KEYS.has(e.code) || e.code === "Space") {
        e.preventDefault();
      }
    };
    const onKeyUp = (e) => {
      this.keys.delete(e.code);
    };

    const onMouseDown = (e) => {
      if (e.button !== 0) {
        return;
      }
      this.mouseDown = true;
      this.updatePointer(e);
    };
    const onMouseUp = (e) => {
      if (e.button !== 0) {
        return;
      }
      this.mouseDown = false;
    };

    const onMouseMove = (e) => {
      this.updatePointer(e);
      this.pointer.inside = true;
    };
    const onMouseLeave = () => {
      this.pointer.inside = false;
      this.mouseDown = false;
    };

    window.addEventListener("keydown", onKeyDown, { passive: false });
    window.addEventListener("keyup", onKeyUp);
    this.canvas.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    this.canvas.addEventListener("mousemove", onMouseMove);
    this.canvas.addEventListener("mouseleave", onMouseLeave);

    this.bound.push(
      [window, "keydown", onKeyDown],
      [window, "keyup", onKeyUp],
      [this.canvas, "mousedown", onMouseDown],
      [window, "mouseup", onMouseUp],
      [this.canvas, "mousemove", onMouseMove],
      [this.canvas, "mouseleave", onMouseLeave],
    );
  }

  destroy() {
    for (const [target, event, fn] of this.bound) {
      target.removeEventListener(event, fn);
    }
  }

  updatePointer(e) {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return;
    }
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    this.pointer.x = (e.clientX - rect.left) * scaleX;
    this.pointer.y = (e.clientY - rect.top) * scaleY;
  }

  setMobileMove(x, y) {
    this.mobileMove.x = x;
    this.mobileMove.y = y;
  }

  setMobileAim(x, y) {
    this.mobileAim.x = x;
    this.mobileAim.y = y;
    this.hasTouchAim = Math.hypot(x, y) > 0.05;
  }

  setMobileFire(active) {
    this.mobileFire = active;
  }

  consumePauseToggle() {
    const val = this.pauseQueued;
    this.pauseQueued = false;
    return val;
  }

  consumePlantBomb() {
    const val = this.plantBombQueued;
    this.plantBombQueued = false;
    return val;
  }

  consumeArmBomb() {
    const val = this.armBombQueued;
    this.armBombQueued = false;
    return val;
  }

  getMoveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) {
      x -= 1;
    }
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) {
      x += 1;
    }
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) {
      y -= 1;
    }
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) {
      y += 1;
    }

    const keyboardLen = Math.hypot(x, y);
    if (keyboardLen > 0) {
      x /= keyboardLen;
      y /= keyboardLen;
    }

    const mx = this.mobileMove.x;
    const my = this.mobileMove.y;
    const mobileLen = Math.hypot(mx, my);

    if (mobileLen > 0.1 && keyboardLen === 0) {
      return { x: mx, y: my };
    }
    if (mobileLen > 0.1 && keyboardLen > 0) {
      const blendX = x + mx;
      const blendY = y + my;
      const blendLen = Math.hypot(blendX, blendY);
      if (blendLen > 0.01) {
        return { x: blendX / blendLen, y: blendY / blendLen };
      }
    }
    return { x, y };
  }

  getAimData(
    playerX,
    playerY,
    cameraX = 0,
    cameraY = 0,
    canvasWidth = 0,
    canvasHeight = 0,
    viewOffsetX = 0,
    viewOffsetY = 0,
  ) {
    if (this.hasTouchAim) {
      return {
        dx: this.mobileAim.x,
        dy: this.mobileAim.y,
        hasAim: true,
        crosshairX: playerX + this.mobileAim.x * 80 - cameraX + viewOffsetX,
        crosshairY: playerY + this.mobileAim.y * 80 - cameraY + viewOffsetY,
      };
    }

    const pointerX = Math.max(0, Math.min(canvasWidth || this.canvas.width, this.pointer.x));
    const pointerY = Math.max(0, Math.min(canvasHeight || this.canvas.height, this.pointer.y));
    const worldX = pointerX - viewOffsetX + cameraX;
    const worldY = pointerY - viewOffsetY + cameraY;
    const dx = worldX - playerX;
    const dy = worldY - playerY;
    const len = Math.hypot(dx, dy);

    if (len > 0.001) {
      return {
        dx: dx / len,
        dy: dy / len,
        hasAim: true,
        crosshairX: pointerX,
        crosshairY: pointerY,
      };
    }

    return { dx: 1, dy: 0, hasAim: false, crosshairX: pointerX, crosshairY: pointerY };
  }

  isFiring() {
    return this.mouseDown || this.mobileFire || this.keys.has("Space");
  }

  isSprinting() {
    return this.keys.has("ShiftLeft") || this.keys.has("ShiftRight");
  }
}
