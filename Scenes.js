// ===== Không gian (đổi màu nền) + hiệu ứng canvas: mưa / sao / đom đóm =====

const SCENES = [
    { id: "meadow", name: "đồng cỏ",      bg: null,      fx: "none" },       // null = dùng ảnh background.jpg
  { id: "rain",   name: "mưa",      bg: "#3E4C59", fx: "rain" },
  { id: "stars",  name: "đêm sao",       bg: "#2B2A4C", fx: "stars" },
  { id: "forest", name: "rừng đom đóm",  bg: "#23402B", fx: "fireflies" }
];

const sceneButtons = document.getElementById("sceneButtons");
const canvas = document.getElementById("fxCanvas");
const ctx2d = canvas.getContext("2d");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let particles = [];
let currentFx = "none";
let frameId = null;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function setEffect(fx) {
  currentFx = fx;
  particles = [];
  cancelAnimationFrame(frameId);
  ctx2d.clearRect(0, 0, canvas.width, canvas.height);
  if (reduceMotion) return; // người dùng tắt chuyển động trong hệ điều hành

  if (fx === "rain") {
    for (let i = 0; i < 120; i++) {
      particles.push({
        x: Math.random() * canvas.width, y: Math.random() * canvas.height,
        len: Math.random() * 20 + 10, speed: Math.random() * 10 + 10
      });
    }
    drawRain();
  } else if (fx === "stars" || fx === "fireflies") {
    for (let i = 0; i < 80; i++) {
      particles.push({
        x: Math.random() * canvas.width, y: Math.random() * canvas.height,
        size: Math.random() * 2 + 1, alpha: Math.random(),
        speed: Math.random() * 0.02 + 0.005, dir: Math.random() > 0.5 ? 1 : -1
      });
    }
    drawDots();
  }
}

function drawRain() {
  ctx2d.clearRect(0, 0, canvas.width, canvas.height);
  ctx2d.strokeStyle = "rgba(255, 255, 255, 0.35)";  ctx2d.lineWidth = 1;
  ctx2d.beginPath();
  particles.forEach(p => {
    ctx2d.moveTo(p.x, p.y);
    ctx2d.lineTo(p.x, p.y + p.len);
    p.y += p.speed;
    if (p.y > canvas.height) { p.y = -p.len; p.x = Math.random() * canvas.width; }
  });
  ctx2d.stroke();
  frameId = requestAnimationFrame(drawRain);
}

function drawDots() {
  ctx2d.clearRect(0, 0, canvas.width, canvas.height);
  particles.forEach(p => {
    ctx2d.beginPath();
    ctx2d.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx2d.fillStyle = currentFx === "fireflies"
      ? `rgba(251, 191, 36, ${p.alpha})`
      : `rgba(255, 255, 255, ${p.alpha * 0.8})`;
    ctx2d.fill();
    p.alpha += p.speed * p.dir;
    if (p.alpha >= 0.8 || p.alpha <= 0.1) p.dir *= -1;
  });
  frameId = requestAnimationFrame(drawDots);
}

function setScene(scene) {
   const root = document.documentElement;
  if (scene.bg) {
    root.style.setProperty("--bg", scene.bg);
    root.style.setProperty("--bg-image", "none");   // không gian màu: tắt ảnh nền
  } else {
    root.style.removeProperty("--bg");
    root.style.removeProperty("--bg-image");        // không gian mặc định: dùng ảnh background.jpg
  }
  Array.from(sceneButtons.children).forEach(b => b.classList.toggle("is-active", b.dataset.id === scene.id));
  setEffect(scene.fx);
  try { localStorage.setItem("study-scene", scene.id); } catch (e) {}
}

SCENES.forEach(scene => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn btn-ghost scene-btn";
  btn.dataset.id = scene.id;
  btn.textContent = scene.name;
  btn.addEventListener("click", () => setScene(scene));
  sceneButtons.appendChild(btn);
});

let savedScene = null;
try { savedScene = localStorage.getItem("study-scene"); } catch (e) {}
setScene(SCENES.find(s => s.id === savedScene) || SCENES[0]);
