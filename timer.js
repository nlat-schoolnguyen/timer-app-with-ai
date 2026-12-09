// ===== Logic bộ đếm ngược =====
 
const timeInput = document.getElementById("timeInput"); // Ô 1
const startBtn  = document.getElementById("startBtn");  // Ô 2
const pauseBtn  = document.getElementById("pauseBtn");  // nút dừng / tiếp tục
const resetBtn  = document.getElementById("resetBtn");  // THÊM: nút reset
const display   = document.getElementById("display");   // nơi print
const msg       = document.getElementById("msg");
const presetBtns = document.querySelectorAll(".preset-btn"); // THÊM
 
const BASE_TITLE = document.title;                      // THÊM
 
let intervalId = null;
let endAt = null;       // mốc thời điểm kết thúc (khi đang chạy)
let remaining = 0;      // số giây còn lại (khi đang dừng)
let isPaused = false;
 
function format(total) {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map(n => String(n).padStart(2, "0")).join(":");
}
 
function parse(text) {
  const parts = text.trim().split(":").map(Number);
  if (parts.length > 3 || parts.some(n => !Number.isInteger(n) || n < 0)) return null;
  while (parts.length < 3) parts.unshift(0);
  return parts[0] * 3600 + parts[1] * 60 + parts[2];
}
 
// THÊM: hiện số đếm ngược trên tiêu đề tab trình duyệt
function setTitle(text) {
  document.title = text ? text + " - " + BASE_TITLE : BASE_TITLE;
}
 
// THÊM: dừng hẳn bộ đếm (dùng cho Start, Reset, chọn nhanh)
function stopTimer() {
  clearInterval(intervalId);
  intervalId = null;
  isPaused = false;
  pauseBtn.disabled = true;
  pauseBtn.textContent = "Dừng";
  setTitle("");
   msg.classList.remove("is-done");
}
 
function tick() {
  const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
  display.textContent = format(left);            // <-- PRINT mỗi giây
  setTitle(format(left));
  if (left <= 0) {
    stopTimer();
        msg.textContent = "Hết giờ!";
    msg.classList.add("is-done");
    if (typeof playAlarm === "function") playAlarm();   // THÊM: chuông báo
  }
}
 
startBtn.addEventListener("click", () => {
   msg.classList.remove("is-done");
  const total = parse(timeInput.value);
  if (!total) { msg.textContent = "Nhập theo dạng hh:mm:ss, ví dụ 00:25:00."; return; }
  msg.textContent = "";
  if (typeof unlockAudio === "function") unlockAudio();  // THÊM: mở khóa âm thanh bằng thao tác bấm
 
  stopTimer();                                   // bấm start lại thì chạy lại từ đầu
  pauseBtn.disabled = false;
  endAt = Date.now() + total * 1000;
 
  display.textContent = format(total);          // <-- PRINT lần đầu
  setTitle(format(total));
  intervalId = setInterval(tick, 250);
});
 
pauseBtn.addEventListener("click", () => {
  if (!isPaused) {
    remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
    clearInterval(intervalId);
    intervalId = null;
    isPaused = true;
    pauseBtn.textContent = "Tiếp tục";
  } else {
    endAt = Date.now() + remaining * 1000;
    isPaused = false;
    pauseBtn.textContent = "Dừng";
    intervalId = setInterval(tick, 250);
  }
});
 
// THÊM: nút Reset, đưa đồng hồ về đúng số đang nhập
resetBtn.addEventListener("click", () => {
  stopTimer();
  display.textContent = format(parse(timeInput.value) || 0);
  msg.textContent = "";
});
 
// THÊM: chọn nhanh học 25 / nghỉ 5 / nghỉ 15
presetBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    const text = format(Number(btn.dataset.minutes) * 60);
    stopTimer();
    timeInput.value = text;
    display.textContent = text;
    msg.textContent = "";
    presetBtns.forEach(b => b.classList.toggle("is-active", b === btn));
  });
});
 
