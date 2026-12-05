// =========================================================
// MESIN MASKOT INTERAKTIF WEBBEL (STATE, AUDIO SINTETIS & UI AVATAR)
// =========================================================

const WEBBEL_EXPRESSIONS = ["wajah-idle", "wajah-hype", "wajah-senang", "wajah-pusing", "wajah-kesal"];

let webbelStateSaatIni = "idle";
let webbelIdleTimeline = null;
let webbelActiveTween = null;
let webbelResetTimer = null;
let webbelBellyHoldTimer = null;
let webbelBellySwipeDist = 0;
let webbelIsRubbingBelly = false;
let webbelLastPointer = null;
let webbelLastParticleAt = 0;
let webbelLastRubSoundDist = 0;

// =========================================================
// SYNTHESIZER SUARA IMUT & BERVARIASI (WEB AUDIO API - OFFLINE)
// =========================================================

function muatPreferensiSuaraWebbel() {
  try {
    const saved = localStorage.getItem("webbel_mascot_sound_v11");
    if (saved === "0" || saved === "false") return false;
  } catch {}
  return true;
}

let webbelSoundEnabled = muatPreferensiSuaraWebbel();
let webbelAudioCtx = null;
const webbelLastPresetIndex = { head: -1, belly: -1, tail: -1, greet: -1 };
let webbelRubScaleStep = 0;

function getWebbelAudioCtx() {
  if (!webbelSoundEnabled) return null;
  try {
    if (!webbelAudioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      webbelAudioCtx = new AC();
    }
    if (webbelAudioCtx.state === "suspended") {
      webbelAudioCtx.resume().catch(() => {});
    }
    return webbelAudioCtx;
  } catch {
    return null;
  }
}

function pilihVariasiTanpaUlang(kategori, jumlahPreset) {
  if (jumlahPreset <= 1) return 0;
  let idx = Math.floor(Math.random() * jumlahPreset);
  if (idx === webbelLastPresetIndex[kategori]) {
    idx = (idx + 1 + Math.floor(Math.random() * (jumlahPreset - 1))) % jumlahPreset;
  }
  webbelLastPresetIndex[kategori] = idx;
  return idx;
}

function nadaImut(ctx, opts) {
  const {
    t = ctx.currentTime,
    type = "sine",
    fStart = 520,
    fEnd = 780,
    dur = 0.14,
    vol = 0.11,
    slideCurve = "exp"
  } = opts;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const safeStart = Math.max(20, Number(fStart) || 440);
  const safeEnd = Math.max(20, Number(fEnd) || safeStart);
  const safeDur = Math.max(0.03, Number(dur) || 0.12);
  const safeVol = Math.max(0.001, Math.min(0.35, Number(vol) || 0.1));

  osc.type = type;
  osc.frequency.setValueAtTime(safeStart, t);
  if (slideCurve === "linear") {
    osc.frequency.linearRampToValueAtTime(safeEnd, t + safeDur);
  } else {
    osc.frequency.exponentialRampToValueAtTime(safeEnd, t + safeDur);
  }

  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(safeVol, t + Math.min(0.015, safeDur * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + safeDur);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + safeDur + 0.02);
}

function playCuteSoundWebbel(kategori) {
  const ctx = getWebbelAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Variasi micro-pitch halus agar setiap interaksi terasa organik
  const detune = 0.96 + Math.random() * 0.09;

  if (kategori === "head") {
    const preset = pilihVariasiTanpaUlang("head", 5);
    if (preset === 0) {
      // 1. Mochi Boing (turun lalu membal naik)
      nadaImut(ctx, { t: now, type: "sine", fStart: 640 * detune, fEnd: 300 * detune, dur: 0.08, vol: 0.12 });
      nadaImut(ctx, { t: now + 0.07, type: "triangle", fStart: 320 * detune, fEnd: 780 * detune, dur: 0.14, vol: 0.11 });
    } else if (preset === 1) {
      // 2. Double Spring "Boing-boing~"
      nadaImut(ctx, { t: now, type: "sine", fStart: 420 * detune, fEnd: 740 * detune, dur: 0.09, vol: 0.10 });
      nadaImut(ctx, { t: now + 0.095, type: "sine", fStart: 480 * detune, fEnd: 880 * detune, dur: 0.12, vol: 0.10 });
    } else if (preset === 2) {
      // 3. Dizzy Star Chirp (3 nada berputar lucu)
      [780, 620, 860].forEach((f, i) => {
        nadaImut(ctx, { t: now + i * 0.055, type: "triangle", fStart: f * detune, fEnd: f * 0.88 * detune, dur: 0.075, vol: 0.09 });
      });
    } else if (preset === 3) {
      // 4. Rubbery "Bop!"
      nadaImut(ctx, { t: now, type: "sine", fStart: 260 * detune, fEnd: 690 * detune, dur: 0.11, vol: 0.13 });
    } else {
      // 5. Playful Wobble "Poyon~"
      nadaImut(ctx, { t: now, type: "triangle", fStart: 540 * detune, fEnd: 820 * detune, dur: 0.08, vol: 0.10 });
      nadaImut(ctx, { t: now + 0.075, type: "sine", fStart: 760 * detune, fEnd: 410 * detune, dur: 0.12, vol: 0.10 });
    }
  } else if (kategori === "belly") {
    const preset = pilihVariasiTanpaUlang("belly", 5);
    const pentatonik = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    if (preset === 0) {
      // 1. Cekikikan imut "He-he~" (major third bounce)
      const base = pentatonik[webbelRubScaleStep % 4] * detune;
      webbelRubScaleStep++;
      nadaImut(ctx, { t: now, type: "sine", fStart: base, fEnd: base * 1.18, dur: 0.09, vol: 0.10 });
      nadaImut(ctx, { t: now + 0.095, type: "sine", fStart: base * 1.25, fEnd: base * 1.48, dur: 0.12, vol: 0.10 });
    } else if (preset === 1) {
      // 2. Warm Purr Trill (3 nada naik lembut)
      const idx = webbelRubScaleStep % 4;
      webbelRubScaleStep++;
      [pentatonik[idx], pentatonik[idx + 1], pentatonik[idx + 2]].forEach((f, i) => {
        nadaImut(ctx, { t: now + i * 0.06, type: "triangle", fStart: f * detune, fEnd: f * 1.06 * detune, dur: 0.09, vol: 0.085 });
      });
    } else if (preset === 2) {
      // 3. Sparkle Chime Arpeggio
      [659.25, 880.0, 1174.66].forEach((f, i) => {
        nadaImut(ctx, { t: now + i * 0.055, type: "sine", fStart: f * detune, fEnd: f * 1.03 * detune, dur: 0.13, vol: 0.085 });
      });
    } else if (preset === 3) {
      // 4. Bubbly Double-Pop
      nadaImut(ctx, { t: now, type: "sine", fStart: 440 * detune, fEnd: 740 * detune, dur: 0.08, vol: 0.10 });
      nadaImut(ctx, { t: now + 0.085, type: "sine", fStart: 587.33 * detune, fEnd: 987.77 * detune, dur: 0.10, vol: 0.10 });
    } else {
      // 5. Happy Squeak "Kyaa~"
      nadaImut(ctx, { t: now, type: "triangle", fStart: 620 * detune, fEnd: 1046.5 * detune, dur: 0.16, vol: 0.09 });
    }
  } else if (kategori === "tail") {
    const preset = pilihVariasiTanpaUlang("tail", 4);
    if (preset === 0) {
      // 1. Sassy "Hmph!" (naik tajam lalu turun tegas)
      nadaImut(ctx, { t: now, type: "triangle", fStart: 460 * detune, fEnd: 760 * detune, dur: 0.07, vol: 0.11 });
      nadaImut(ctx, { t: now + 0.075, type: "sawtooth", fStart: 620 * detune, fEnd: 270 * detune, dur: 0.14, vol: 0.075 });
    } else if (preset === 1) {
      // 2. Sharp "Bzz-zap!"
      nadaImut(ctx, { t: now, type: "square", fStart: 520 * detune, fEnd: 340 * detune, dur: 0.07, vol: 0.065 });
      nadaImut(ctx, { t: now + 0.08, type: "triangle", fStart: 680 * detune, fEnd: 290 * detune, dur: 0.12, vol: 0.09 });
    } else if (preset === 2) {
      // 3. Dramatic Downward Slide
      nadaImut(ctx, { t: now, type: "triangle", fStart: 820 * detune, fEnd: 250 * detune, dur: 0.19, vol: 0.10 });
    } else {
      // 4. Indignant Double-Chirp "Eh-eh!"
      nadaImut(ctx, { t: now, type: "triangle", fStart: 560 * detune, fEnd: 410 * detune, dur: 0.08, vol: 0.10 });
      nadaImut(ctx, { t: now + 0.09, type: "triangle", fStart: 640 * detune, fEnd: 350 * detune, dur: 0.11, vol: 0.10 });
    }
  } else if (kategori === "greet") {
    const preset = pilihVariasiTanpaUlang("greet", 2);
    const melodi =
      preset === 0
        ? [587.33, 739.99, 880.0, 1174.66]
        : [523.25, 783.99, 659.25, 1046.5];
    melodi.forEach((freq, i) => {
      nadaImut(ctx, {
        t: now + i * 0.075,
        type: i === melodi.length - 1 ? "triangle" : "sine",
        fStart: freq * detune,
        fEnd: freq * detune * 1.03,
        dur: i === melodi.length - 1 ? 0.22 : 0.11,
        vol: 0.09
      });
    });
  }
}

function perbaruiTampilanTombolSuaraWebbel() {
  const btn = document.getElementById("webbel-sound-btn");
  if (!btn) return;
  btn.textContent = webbelSoundEnabled ? "🔊" : "🔇";
  btn.title = webbelSoundEnabled ? "Suara Aktif (Ketuk untuk Bisu)" : "Suara Bisu (Ketuk untuk Aktifkan)";
}

function toggleSoundWebbel() {
  webbelSoundEnabled = !webbelSoundEnabled;
  try {
    localStorage.setItem("webbel_mascot_sound_v11", webbelSoundEnabled ? "1" : "0");
  } catch {}
  perbaruiTampilanTombolSuaraWebbel();
  if (webbelSoundEnabled) {
    playCuteSoundWebbel("belly");
  }
}

function spawnParticleWebbel(clientX, clientY, emojiList) {
  const now = performance.now();
  if (now - webbelLastParticleAt < 140) return;
  webbelLastParticleAt = now;

  const layer = document.getElementById("webbel-sb-particles");
  if (!layer || !Array.isArray(emojiList) || emojiList.length === 0) return;

  const rect = layer.getBoundingClientRect();
  const relX = rect.width > 0 ? clientX - rect.left : clientX;
  const relY = rect.height > 0 ? clientY - rect.top : clientY;
  const x = relX + (Math.random() * 26 - 13);
  const y = relY + (Math.random() * 16 - 8);

  const el = document.createElement("span");
  el.className = "webbel-sb-particle";
  el.textContent = emojiList[Math.floor(Math.random() * emojiList.length)];
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  layer.appendChild(el);

  const bersihkan = () => {
    if (el.parentNode) el.remove();
  };
  el.addEventListener("animationend", bersihkan, { once: true });
  setTimeout(bersihkan, 1100);
}

function buatMiniAvatarWebbelSVG() {
  return `
    <svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="60" cy="62" r="54" fill="#FFF7ED"/>
      <!-- Telinga Kiri & Kanan -->
      <path d="M28 50 L18 16 L46 36 Z" fill="#dc6329" stroke="#34100c" stroke-width="4" stroke-linejoin="round"/>
      <path d="M92 50 L102 16 L74 36 Z" fill="#dc6329" stroke="#34100c" stroke-width="4" stroke-linejoin="round"/>
      <path d="M30 44 L23 23 L41 37 Z" fill="#e9ad49"/>
      <path d="M90 44 L97 23 L79 37 Z" fill="#e9ad49"/>
      <!-- Kepala -->
      <ellipse cx="60" cy="66" rx="40" ry="35" fill="#dc6329" stroke="#34100c" stroke-width="4"/>
      <!-- Pipi Putih -->
      <path d="M22 68 Q34 62 46 72 Q60 80 74 72 Q86 62 98 68 Q94 96 60 99 Q26 96 22 68 Z" fill="#f6f4f0"/>
      <!-- Garis Kumis Pipi -->
      <path d="M31 68 C29 78 33 88 40 93" stroke="#843216" stroke-width="5" stroke-linecap="round" fill="none"/>
      <path d="M89 68 C91 78 87 88 80 93" stroke="#843216" stroke-width="5" stroke-linecap="round" fill="none"/>
      <!-- Mata Ceria -->
      <circle cx="42" cy="64" r="8.5" fill="#34100c"/>
      <circle cx="39.5" cy="61.5" r="3" fill="#f6f4f0"/>
      <circle cx="78" cy="64" r="8.5" fill="#34100c"/>
      <circle cx="75.5" cy="61.5" r="3" fill="#f6f4f0"/>
      <!-- Hidung & Senyum -->
      <ellipse cx="60" cy="73" rx="5.5" ry="3.8" fill="#34100c"/>
      <path d="M51 81 Q60 89 69 81" stroke="#34100c" stroke-width="3.6" stroke-linecap="round" fill="none"/>
      <!-- Syal Biru Mini -->
      <path d="M34 103 Q60 112 86 103 L82 114 Q60 120 38 114 Z" fill="#1D63DC" stroke="#34100c" stroke-width="3.5" stroke-linejoin="round"/>
      <circle cx="60" cy="112" r="6" fill="#FACC15" stroke="#34100c" stroke-width="3"/>
    </svg>
  `;
}

function pasangAvatarTutorWebbel() {
  perbaruiTampilanTombolSuaraWebbel();

  const fabSlot = document.getElementById("webbel-fab-avatar");
  if (fabSlot) fabSlot.innerHTML = buatMiniAvatarWebbelSVG();

  const tutorHeaderBrand = document.querySelector("#tutor-card .companion-header.tutor-hdr span");
  if (tutorHeaderBrand && !tutorHeaderBrand.dataset.webbelAvatarReady) {
    tutorHeaderBrand.dataset.webbelAvatarReady = "1";
    tutorHeaderBrand.className = "tutor-hdr-brand";
    tutorHeaderBrand.innerHTML = `<span class="webbel-mini-avatar">${buatMiniAvatarWebbelSVG()}</span><span>Tanya Tutor Materi Ini</span>`;
  }

  const chatBox = document.getElementById("tutor-chat-box");
  if (!chatBox) return;

  const bungkusPesanAI = (msgEl) => {
    if (!msgEl || !msgEl.parentNode || msgEl.parentElement?.classList.contains("tutor-msg-ai-row")) return;
    const row = document.createElement("div");
    row.className = "tutor-msg-ai-row";
    row.innerHTML = `<span class="webbel-mini-avatar" title="Tutor Webbel">${buatMiniAvatarWebbelSVG()}</span>`;
    msgEl.parentNode.insertBefore(row, msgEl);
    row.appendChild(msgEl);
  };

  chatBox.querySelectorAll(".tutor-msg.ai").forEach(bungkusPesanAI);

  if (!chatBox.dataset.webbelObserverReady) {
    chatBox.dataset.webbelObserverReady = "1";
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((m) => {
        m.addedNodes.forEach((node) => {
          if (node.nodeType === 1 && node.classList?.contains("tutor-msg") && node.classList.contains("ai")) {
            bungkusPesanAI(node);
          }
        });
      });
    });
    observer.observe(chatBox, { childList: true });
  }
}

function siapkanInlineSVGWebbel() {
  const mount = document.getElementById("webbel-mascot-stage-mount");
  const tpl = document.getElementById("webbel-inline-svg-template");
  if (!mount || !tpl) return null;

  mount.innerHTML = "";
  mount.appendChild(tpl.content.cloneNode(true));
  const svg = mount.querySelector("svg");
  if (!svg) return null;

  setEkspresiWebbel("wajah-idle");
  if (typeof aturRiggingWebbel === "function") aturRiggingWebbel();
  if (typeof pasangInteraksiWebbel === "function") pasangInteraksiWebbel(svg);
  return svg;
}

function setEkspresiWebbel(namaEkspresi) {
  const rootSvg = document.getElementById("webbel-mascot-svg");
  WEBBEL_EXPRESSIONS.forEach((id) => {
    const el = rootSvg ? rootSvg.querySelector(`#${id}`) : document.getElementById(id);
    if (el) {
      el.style.display = id === namaEkspresi ? "inline" : "none";
    }
  });
}

function setMoodBadgeWebbel(teks) {
  const badge = document.getElementById("webbel-mood-badge");
  if (!badge) return;
  badge.textContent = teks;
  badge.classList.remove("sb-pop");
  void badge.offsetWidth;
  badge.classList.add("sb-pop");
}