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

// --- Radio lofi ---
const lofiBtn = document.getElementById("lofiBtn");
const lofiMsg = document.getElementById("lofiMsg");
let lofiAudio = null;

lofiBtn.addEventListener("click", () => {
  if (!lofiAudio) {
    lofiAudio = new Audio(LOFI_STREAM_URL);
    lofiAudio.addEventListener("error", () => {
      lofiMsg.textContent = "Không phát được radio, đường dẫn có thể đã hỏng.";
      lofiBtn.textContent = "▶ phát";
    });
  }
  if (lofiAudio.paused) {
    lofiMsg.textContent = "";
    lofiAudio.play()
      .then(() => { lofiBtn.textContent = "❚❚ dừng"; })
      .catch(() => { lofiMsg.textContent = "Không phát được radio."; });
  } else {
    lofiAudio.pause();
    lofiBtn.textContent = "▶ phát";
  }
});
