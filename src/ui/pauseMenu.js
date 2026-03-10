export class PauseMenu {
  constructor(overlay, titleEl, textEl, primaryBtn, secondaryBtn) {
    this.overlay = overlay;
    this.titleEl = titleEl;
    this.textEl = textEl;
    this.primaryBtn = primaryBtn;
    this.secondaryBtn = secondaryBtn;

    this.onPrimary = null;
    this.onSecondary = null;

    this.primaryBtn.addEventListener("click", () => {
      if (this.onPrimary) {
        this.onPrimary();
      }
    });

    this.secondaryBtn.addEventListener("click", () => {
      if (this.onSecondary) {
        this.onSecondary();
      }
    });
  }

  show({ title, text, primaryLabel, secondaryLabel, onPrimary, onSecondary, hideSecondary = false }) {
    this.titleEl.textContent = title;
    this.textEl.textContent = text;
    this.primaryBtn.textContent = primaryLabel;
    this.secondaryBtn.textContent = secondaryLabel || "";
    this.secondaryBtn.style.display = hideSecondary ? "none" : "inline-block";
    this.onPrimary = onPrimary;
    this.onSecondary = onSecondary;
    this.overlay.classList.remove("hidden");
  }

  hide() {
    this.overlay.classList.add("hidden");
  }
}
