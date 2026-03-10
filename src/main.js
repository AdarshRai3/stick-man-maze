import { Game } from "./game.js";
import { CONFIG } from "./config.js";

const canvas = document.getElementById("game-canvas");
canvas.width = CONFIG.canvas.width;
canvas.height = CONFIG.canvas.height;

const ui = {
  levelLabel: document.getElementById("level-label"),
  enemiesLabel: document.getElementById("enemies-label"),
  hpLabel: document.getElementById("hp-label"),
  ammoLabel: document.getElementById("ammo-label"),
  explosiveLabel: document.getElementById("explosive-label"),
  kdLabel: document.getElementById("kd-label"),
  scoreLabel: document.getElementById("score-label"),
  timerLabel: document.getElementById("timer-label"),
  statusLabel: document.getElementById("status-label"),
  overlay: document.getElementById("overlay"),
  overlayTitle: document.getElementById("overlay-title"),
  overlayText: document.getElementById("overlay-text"),
  primaryBtn: document.getElementById("primary-btn"),
  secondaryBtn: document.getElementById("secondary-btn"),
  mobileControls: document.getElementById("mobile-controls"),
};

const game = new Game(canvas, ui);
game.start();

const helpToggle = document.getElementById("help-toggle");
const helpPanel = document.getElementById("help-panel");

if (helpToggle && helpPanel) {
  helpToggle.addEventListener("click", () => {
    const opening = helpPanel.classList.contains("is-hidden");
    helpPanel.classList.toggle("is-hidden", !opening);
    helpToggle.setAttribute("aria-expanded", String(opening));
  });
}

const desktopTab = document.getElementById("help-tab-desktop");
const mobileTab = document.getElementById("help-tab-mobile");
const desktopHelp = document.getElementById("help-desktop");
const mobileHelp = document.getElementById("help-mobile");

if (desktopTab && mobileTab && desktopHelp && mobileHelp) {
  const setHelpMode = (mode) => {
    const desktop = mode === "desktop";
    desktopTab.classList.toggle("active", desktop);
    mobileTab.classList.toggle("active", !desktop);
    desktopHelp.classList.toggle("active", desktop);
    mobileHelp.classList.toggle("active", !desktop);
  };

  desktopTab.addEventListener("click", () => setHelpMode("desktop"));
  mobileTab.addEventListener("click", () => setHelpMode("mobile"));
}
