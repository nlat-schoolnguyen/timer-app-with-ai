// ===== Âm thanh: chuông báo hết giờ, bộ trộn âm môi trường, radio lofi =====

// Danh sách radio: thử lần lượt, radio nào không có tiếng sau 8 giây thì tự chuyển sang radio kế tiếp
const LOFI_STREAMS = [
  "https://stream.zeno.fm/f3wvbbqmdg8uv",
  "https://stream.laut.fm/lofi",
  "https://ice1.somafm.com/groovesalad-128-mp3",
  "https://ice2.somafm.com/groovesalad-128-mp3"
];

// Dùng chung 1 AudioContext cho cả chuông và bộ trộn
let audioCtx = null;
function getAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}
// Trình duyệt chỉ cho phát tiếng sau khi người dùng bấm, timer.js gọi hàm này khi bấm Start
function unlockAudio() { getAudioCtx(); }

// --- Chuông báo hết giờ: tiếng chuông ngân, rung 3 lần ---
function playAlarm() {
  const ctx = getAudioCtx();
  const BELL_PARTIALS = [            // [tỉ lệ tần số, độ to] -> tạo âm sắc "kim loại" của chuông
    [1, 1], [2.76, 0.5], [5.4, 0.25], [8.93, 0.12]
  ];
  const BASE_FREQ = 880;             // cao độ chuông (Hz), tăng lên = chuông the thé hơn
  const RINGS = 3;                   // số lần rung chuông
  const GAP = 1.4;                   // giây giữa 2 lần rung
  const DECAY = 2.2;                 // giây chuông ngân
  const VOLUME = 0.5;                // âm lượng (0 -> 1)

  for (let r = 0; r < RINGS; r++) {
    const t0 = ctx.currentTime + r * GAP;
    BELL_PARTIALS.forEach(([ratio, level]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = BASE_FREQ * ratio;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(VOLUME * level, t0 + 0.01);            // gõ chuông
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + DECAY / Math.sqrt(ratio)); // ngân dần
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + DECAY + 0.1);
    });
  }
}
}

// --- Bộ trộn âm thanh môi trường (tạo bằng tiếng ồn trắng + bộ lọc) ---
const FILTERS = {
  rain:  { type: "lowpass",  freq: 1000 },
  waves: { type: "bandpass", freq: 400 },
  fire:  { type: "bandpass", freq: 1200 },
  night: { type: "highpass", freq: 3000 }
};
const soundGains = {};
let noiseBuffer = null;

function ensureSound(type) {
  if (soundGains[type]) return soundGains[type];
  const ctx = getAudioCtx();
  if (!noiseBuffer) {
    const size = ctx.sampleRate * 2;
    noiseBuffer = ctx.createBuffer(1, size, ctx.sampleRate);
    const out = noiseBuffer.getChannelData(0);
    for (let i = 0; i < size; i++) out[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = FILTERS[type].type;
  filter.frequency.value = FILTERS[type].freq;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start();
  soundGains[type] = gain;
  return gain;
}

document.querySelectorAll("#ambientMixer input").forEach(input => {
  input.addEventListener("input", () => {
    ensureSound(input.dataset.sound).gain.value = parseFloat(input.value) * 0.3;
  });
});

// --- Radio lofi (có radio dự phòng) ---
const lofiBtn = document.getElementById("lofiBtn");
const lofiMsg = document.getElementById("lofiMsg");
let lofiAudio = null;
let lofiIndex = 0;        // đang thử radio thứ mấy trong LOFI_STREAMS
let lofiOk = 0;           // radio phát được lần trước (lần sau thử radio này trước)
let lofiTimer = null;     // hẹn giờ: quá 8 giây chưa có tiếng thì thử radio khác
let lofiWanted = false;   // người dùng đang muốn nghe

function stopLofi() {
  lofiWanted = false;
  clearTimeout(lofiTimer);
  if (lofiAudio) {
    lofiAudio.pause();
    lofiAudio.removeAttribute("src");
    lofiAudio.load();
    lofiAudio = null;
  }
  lofiBtn.textContent = "▶ phát";
}

function tryLofi() {
  if (!lofiWanted) return;
  if (lofiIndex >= LOFI_STREAMS.length) {
    stopLofi();
    lofiMsg.textContent = "Không radio nào phát được. Kiểm tra mạng, hoặc đổi link trong sound.js.";
    return;
  }
  lofiMsg.textContent = lofiIndex === lofiOk ? "Đang kết nối..." : "Đang thử radio dự phòng...";
  const audio = new Audio();
  lofiAudio = audio;

  const next = () => {                       // radio này hỏng -> thử radio kế tiếp
    if (lofiAudio !== audio) return;
    clearTimeout(lofiTimer);
    audio.pause();
    lofiIndex++;
    tryLofi();
  };
  audio.addEventListener("playing", () => {  // đã có tiếng
    clearTimeout(lofiTimer);
    lofiOk = lofiIndex;
    lofiMsg.textContent = "";
  });
  audio.addEventListener("error", next);
  lofiTimer = setTimeout(next, 8000);

  audio.src = LOFI_STREAMS[lofiIndex];
  audio.play().catch(next);
}

lofiBtn.addEventListener("click", () => {
  if (lofiWanted) { stopLofi(); lofiMsg.textContent = ""; return; }
  lofiWanted = true;
  lofiIndex = lofiOk;
  lofiBtn.textContent = "❚❚ dừng";
  tryLofi();
});
