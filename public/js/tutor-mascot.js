// =========================================================
// RENDERER MATEMATIKA KATEX & PEMBERSIH RUMUS
// =========================================================
function bersihkanTeksAmanTutor(teks) {
  if (typeof bersihkanNoiseDanTag === "function") {
    return bersihkanNoiseDanTag(teks);
  }
  return String(teks || "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<\/?think>/gi, "")
    .trim();
}

function formatLatexJadiTeksBersih(teks) {
  if (!teks) return "";
  let s = String(teks);
  s = s.replace(/\$\$/g, "").replace(/\$/g, "");
  s = s.replace(/\\text\{([^{}]+)\}/g, "$1");
  s = s.replace(/\\mathrm\{([^{}]+)\}/g, "$1");
  s = s.replace(/\\mathbf\{([^{}]+)\}/g, "$1");
  s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "($1 / $2)");
  s = s.replace(/\\sqrt\{([^{}]+)\}/g, "√($1)");
  s = s.replace(/\\cdot/g, "·");
  s = s.replace(/\\times/g, "×");
  s = s.replace(/\\div/g, "÷");
  s = s.replace(/\\pm/g, "±");
  s = s.replace(/\\leq?/g, "≤");
  s = s.replace(/\\geq?/g, "≥");
  s = s.replace(/\\neq/g, "≠");
  s = s.replace(/\\approx/g, "≈");
  s = s.replace(/\\(?:to|rightarrow)/g, "→");
  s = s.replace(/\\leftarrow/g, "←");
  s = s.replace(/\\alpha/g, "α");
  s = s.replace(/\\beta/g, "β");
  s = s.replace(/\\gamma/g, "γ");
  s = s.replace(/\\Delta/g, "Δ");
  s = s.replace(/\\delta/g, "δ");
  s = s.replace(/\\theta/g, "θ");
  s = s.replace(/\\lambda/g, "λ");
  s = s.replace(/\\mu/g, "μ");
  s = s.replace(/\\pi/g, "π");
  s = s.replace(/\\rho/g, "ρ");
  s = s.replace(/\\sigma/g, "σ");
  s = s.replace(/\\omega/g, "ω");
  s = s.replace(/\\sum/g, "Σ");
  s = s.replace(/\\int/g, "∫");
  s = s.replace(/\^\{2\}/g, "²").replace(/\^2\b/g, "²");
  s = s.replace(/\^\{3\}/g, "³").replace(/\^3\b/g, "³");
  s = s.replace(/\^\{([^{}]+)\}/g, "^($1)");
  s = s.replace(/_\{([^{}]+)\}/g, "_$1");
  s = s.replace(/\\left|\\right/g, "");
  return s;
}

function bersihkanKarakterRumusMentah(teks) {
  let s = bersihkanTeksAmanTutor(teks);
  // Hapus backtick yang membungkus rumus LaTeX seperti `$x^2$` atau `$$\frac{a}{b}$$`
  s = s.replace(/`+\s*(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)\s*`+/g, "$1");
  // Normalisasi delimiter \[...\] dan \(...\) ke $$...$$ dan $...$
  s = s.replace(/\\\[([\s\S]+?)\\\]/g, (_, isi) => `$$${isi.trim()}$$`);
  s = s.replace(/\\\(([\s\S]+?)\\\)/g, (_, isi) => `$${isi.trim()}$`);
  // Perbaiki double backslash pada perintah LaTeX umum (\\frac -> \frac)
  s = s.replace(/\\\\(?=(?:frac|sum|sqrt|bar|cdot|times|div|pm|leq?|geq?|neq|approx|left|right|alpha|beta|gamma|theta|lambda|mu|pi|rho|sigma|omega|Delta|int|lim|sin|cos|tan|log|ln|text|mathrm)\b)/g, "\\");
  // Hapus perintah tampilan yang tidak perlu
  s = s.replace(/\\displaystyle\s*/g, "");
  return s;
}

function formatInlineMathSafe(teks) {
  let s = bersihkanKarakterRumusMentah(teks);
  // Jika sudah mengandung $...$, biarkan KaTeX merendernya; jika mengandung perintah LaTeX tanpa $, bungkus dengan $...$
  if (!s.includes("$") && /\\(?:frac|sum|sqrt|bar|cdot|times|alpha|beta|gamma|theta|lambda|mu|pi|rho|sigma|omega|Delta)/.test(s)) {
    s = `$${s}$`;
  }
  return s;
}

function renderKontenDenganMath(rawTeks, targetEl, isTutor = false) {
  if (!targetEl) return;
  let bersih = bersihkanKarakterRumusMentah(rawTeks);

  const displayBlocks = [];
  const inlineBlocks = [];

  // 1. Lindungi blok display math $$...$$ sebelum diproses Markdown
  bersih = bersih.replace(/\$\$([\s\S]+?)\$\$/g, (_, mathBody) => {
    const idx = displayBlocks.length;
    displayBlocks.push(mathBody.trim());
    return `\n\n@@MATHDISP_${idx}@@\n\n`;
  });

  // 2. Lindungi inline math $...$ sebelum diproses Markdown (agar _i, _1, * tidak dimakan Markdown)
  bersih = bersih.replace(/\$([^$\n]+?)\$/g, (_, mathBody) => {
    const idx = inlineBlocks.length;
    inlineBlocks.push(mathBody.trim());
    return `@@MATHINL_${idx}@@`;
  });

  // 3. Bersihkan sisa karakter $ yatim yang tidak berpasangan
  bersih = bersih.replace(/\$/g, "");

  // 4. Parse Markdown menjadi HTML rapi
  let htmlOut = window.marked ? marked.parse(bersih) : bersih.replace(/\n/g, "<br>");

  // 5. Kembalikan inline math
  htmlOut = htmlOut.replace(/@@MATHINL_(\d+)@@/g, (_, idxStr) => {
    const expr = inlineBlocks[Number(idxStr)] || "";
    return `$${expr}$`;
  });

  // 6. Kembalikan display math dalam kotak eye-catchy
  const boxClass = isTutor ? "tutor-formula-box" : "formula-inline-banner";
  htmlOut = htmlOut.replace(/(?:<p>\s*)?@@MATHDISP_(\d+)@@(?:\s*<\/p>)?/g, (_, idxStr) => {
    const expr = displayBlocks[Number(idxStr)] || "";
    return `<div class="${boxClass}">$$${expr}$$</div>`;
  });

  targetEl.innerHTML = htmlOut;

  // 7. Render seluruh rumus menggunakan KaTeX
  if (window.renderMathInElement) {
    try {
      renderMathInElement(targetEl, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false }
        ],
        throwOnError: false
      });
    } catch (e) {
      console.warn("KaTeX auto-render fallback:", e);
    }
  }

  // 8. Pembersihan akhir jika masih ada tanda $ atau perintah LaTeX mentah yang gagal ter-render KaTeX
  const walker = document.createTreeWalker(targetEl, NodeFilter.SHOW_TEXT, null);
  const textNodes = [];
  let node;
  while ((node = walker.nextNode())) {
    if (node.parentElement && node.parentElement.closest(".katex")) continue;
    if (node.nodeValue && (node.nodeValue.includes("$") || /\\(?:frac|sum|sqrt|bar|cdot|times|left|right|alpha|beta|Delta)/.test(node.nodeValue))) {
      textNodes.push(node);
    }
  }
  textNodes.forEach(tn => {
    tn.nodeValue = formatLatexJadiTeksBersih(tn.nodeValue);
  });
}

// =========================================================
// MINI TUTOR AI (TERHUBUNG KE /api/tutor TIER-2 + FALLBACK)
// =========================================================
let tutorSedangDiperbesar = false;
let sedangKirimTutor = false;

function toggleExpandTutor(forceState = null) {
  const card = document.getElementById("tutor-card");
  const btn = document.getElementById("tutor-expand-btn");
  const backdrop = document.getElementById("tutor-expand-backdrop");
  if (!card || !btn || !backdrop) return;

  tutorSedangDiperbesar = typeof forceState === "boolean" ? forceState : !tutorSedangDiperbesar;

  card.classList.toggle("tutor-expanded", tutorSedangDiperbesar);
  backdrop.classList.toggle("hidden", !tutorSedangDiperbesar);
  document.body.classList.toggle("tutor-is-expanded", tutorSedangDiperbesar);

  if (tutorSedangDiperbesar) {
    btn.innerText = "✕ Perkecil";
    btn.title = "Kembalikan ukuran tampilan chat tutor";
    const inputEl = document.getElementById("tutor-input");
    if (inputEl) setTimeout(() => inputEl.focus(), 60);
  } else {
    btn.innerText = "⛶ Perbesar";
    btn.title = "Perbesar layar chat tutor agar penjelasan lebih lega";
  }
}

function tanyaCepatTutor(teksPertanyaan) {
  const input = document.getElementById("tutor-input");
  if (!input) return;
  input.value = teksPertanyaan;
  kirimPertanyaanTutor();
}

function susunKonteksTutorBersih() {
  if (!materiAktif) return "";
  if (typeof susunKonteksAkademikBersih === "function") {
    return susunKonteksAkademikBersih(materiAktif).slice(0, 10000);
  }
  const bagian = [];
  if (materiAktif.judul) bagian.push(`JUDUL: ${materiAktif.judul} (${materiAktif.bidang || "Umum"})`);
  if (materiAktif.ringkasan_eksekutif) bagian.push(`RINGKASAN:\n${bersihkanTeksAmanTutor(materiAktif.ringkasan_eksekutif)}`);
  if (Array.isArray(materiAktif.bab_materi)) {
    const babTeks = materiAktif.bab_materi
      .map((b, i) => `${i + 1}. ${b.subjudul}: ${bersihkanTeksAmanTutor(b.penjelasan || "").slice(0, 1200)}`)
      .join("\n\n");
    bagian.push(`MATERI:\n${babTeks}`);
  }
  return bagian.join("\n\n").slice(0, 10000);
}

async function panggilWebbelTutorEndpoint(pertanyaan) {
  const base = (typeof LITELLM_BASE === "string" && LITELLM_BASE)
    ? LITELLM_BASE.replace(/\/$/, "")
    : window.location.origin;

  const riwayatSingkat = Array.isArray(riwayatChatTutor)
    ? riwayatChatTutor
        .filter(m => m && (m.role === "user" || m.role === "assistant"))
        .slice(-6)
    : [];

  const res = await fetch(`${base}/api/tutor`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${typeof LITELLM_KEY === "string" ? LITELLM_KEY : "webbel-rahasia-2026"}`
    },
    body: JSON.stringify({
      question: pertanyaan,
      context: susunKonteksTutorBersih(),
      history: riwayatSingkat
    })
  });

  if (!res.ok) {
    const err = new Error(`HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }

  const data = await res.json();
  if (!data || data.ok === false || !data.reply) {
    throw new Error(data?.error || "Respons /api/tutor kosong");
  }
  return String(data.reply);
}

async function kirimPertanyaanTutor() {
  if (sedangKirimTutor) return;

  const input = document.getElementById("tutor-input");
  const btn = document.getElementById("tutor-send-btn");
  const box = document.getElementById("tutor-chat-box");
  if (!input || !box) return;

  const teks = input.value.trim();
  if (!teks) return;

  sedangKirimTutor = true;
  input.value = "";
  input.disabled = true;
  if (btn) btn.disabled = true;

  const userDiv = document.createElement("div");
  userDiv.className = "tutor-msg user";
  userDiv.innerText = teks;
  box.appendChild(userDiv);

  const loadingDiv = document.createElement("div");
  loadingDiv.className = "tutor-msg ai";
  loadingDiv.innerText = "Sedang menyusun penjelasan...";
  box.appendChild(loadingDiv);
  box.scrollTop = box.scrollHeight;

  if (!Array.isArray(riwayatChatTutor) || riwayatChatTutor.length === 0) {
    riwayatChatTutor = [
      {
        role: "system",
        content: `Kamu adalah Tutor AI Webbel yang ramah, presisi, dan jelas. Jawab pertanyaan siswa 100% dalam Bahasa Indonesia menggunakan Markdown dan LaTeX ($...$ / $$...$$) berdasarkan konteks materi berikut:\n${susunKonteksTutorBersih()}`
      }
    ];
  }

  riwayatChatTutor.push({ role: "user", content: teks });

  try {
    let jawaban = "";
    try {
      jawaban = await panggilWebbelTutorEndpoint(teks);
    } catch (errApi) {
      if (typeof panggilLiteLLM === "function") {
        jawaban = await panggilLiteLLM("tier-ringan", riwayatChatTutor, 0.25, false, 2000);
      } else {
        throw errApi;
      }
    }

    const jawabanBersih = bersihkanTeksAmanTutor(jawaban);
    riwayatChatTutor.push({ role: "assistant", content: jawabanBersih });
    renderKontenDenganMath(jawabanBersih, loadingDiv, true);
  } catch (err) {
    loadingDiv.innerText = "Maaf, tutor sedang mengalami gangguan koneksi (" + err.message + "). Silakan coba kirim ulang.";
  } finally {
    sedangKirimTutor = false;
    input.disabled = false;
    if (btn) btn.disabled = false;
    input.focus();
    box.scrollTop = box.scrollHeight;
  }
}

// =========================================================
// RIWAYAT LOKAL DI BERANDA (AMAN DARI QUOTA LOCALSTORAGE)
// =========================================================
function simpanKeRiwayat(dataMateri) {
  if (!dataMateri || !dataMateri.judul) return;
  try {
    const key = "webbel_history_v1";
    const lama = JSON.parse(localStorage.getItem(key) || "[]");
    const judulBersih = bersihkanTeksAmanTutor(dataMateri.judul).slice(0, 120);
    const ringkasItem = {
      ...dataMateri,
      judul: judulBersih,
      teks_sumber: String(dataMateri.teks_sumber || "").slice(0, 3500)
    };
    const baru = [
      ringkasItem,
      ...lama.filter(x => x && x.judul !== judulBersih)
    ].slice(0, 5);

    try {
      localStorage.setItem(key, JSON.stringify(baru));
    } catch {
      // Fallback jika memori penyimpanan hampir penuh: simpan 2 sesi terbaru tanpa teks_sumber panjang
      const hemat = baru.slice(0, 2).map(item => ({ ...item, teks_sumber: "" }));
      localStorage.setItem(key, JSON.stringify(hemat));
    }
  } catch (e) {
    console.warn("Gagal menyimpan riwayat lokal:", e);
  }
}

function renderRiwayatTerakhir() {
  const container = document.getElementById("recent-container");
  const chipsEl = document.getElementById("recent-chips");
  if (!container || !chipsEl) return;

  try {
    const list = JSON.parse(localStorage.getItem("webbel_history_v1") || "[]");
    const validList = Array.isArray(list)
      ? list.filter(item => item && typeof item.judul === "string" && item.judul.trim().length > 0)
      : [];

    if (validList.length === 0) {
      container.classList.add("hidden");
      return;
    }

    container.classList.remove("hidden");
    chipsEl.innerHTML = "";
    validList.forEach(item => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "history-chip";
      btn.innerText = bersihkanTeksAmanTutor(item.judul);
      btn.onclick = () => {
        if (typeof tampilkanRuangBelajar === "function") {
          tampilkanRuangBelajar(item);
        }
      };
      chipsEl.appendChild(btn);
    });
  } catch {
    container.classList.add("hidden");
  }
}

// =========================================================
// MESIN MASKOT INTERAKTIF WEBBEL (GSAP 60FPS + CUTE SOUND FX)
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
let webbelSoundEnabled = true;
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
      webbelAudioCtx.resume();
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
  osc.type = type;

  const f0 = Math.max(40, fStart);
  const f1 = Math.max(40, fEnd);
  osc.frequency.setValueAtTime(f0, t);
  if (slideCurve === "linear") {
    osc.frequency.linearRampToValueAtTime(f1, t + dur);
  } else {
    osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
  }

  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(vol, t + Math.min(0.018, dur * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.015);
}

function playCuteSoundWebbel(kategori) {
  const ctx = getWebbelAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const detune = 0.96 + Math.random() * 0.09;

  if (kategori === "head") {
    const preset = pilihVariasiTanpaUlang("head", 5);
    if (preset === 0) {
      nadaImut(ctx, { t: now, type: "sine", fStart: 500 * detune, fEnd: 245 * detune, dur: 0.11, vol: 0.12 });
      nadaImut(ctx, { t: now + 0.09, type: "sine", fStart: 270 * detune, fEnd: 480 * detune, dur: 0.13, vol: 0.10 });
      nadaImut(ctx, { t: now + 0.14, type: "triangle", fStart: 1320 * detune, fEnd: 1380 * detune, dur: 0.18, vol: 0.045 });
    } else if (preset === 1) {
      nadaImut(ctx, { t: now, type: "sine", fStart: 360 * detune, fEnd: 640 * detune, dur: 0.09, vol: 0.12 });
      nadaImut(ctx, { t: now + 0.09, type: "sine", fStart: 480 * detune, fEnd: 880 * detune, dur: 0.11, vol: 0.11 });
    } else if (preset === 2) {
      nadaImut(ctx, { t: now, type: "triangle", fStart: 780 * detune, fEnd: 310 * detune, dur: 0.13, vol: 0.11 });
      nadaImut(ctx, { t: now + 0.11, type: "sine", fStart: 420 * detune, fEnd: 590 * detune, dur: 0.11, vol: 0.09 });
    } else if (preset === 3) {
      [660, 740, 880, 990].forEach((freq, i) => {
        nadaImut(ctx, { t: now + i * 0.048, type: "sine", fStart: freq * detune, fEnd: freq * detune * 1.04, dur: 0.08, vol: 0.08 });
      });
    } else {
      nadaImut(ctx, { t: now, type: "sine", fStart: 620 * detune, fEnd: 380 * detune, dur: 0.08, vol: 0.11 });
      nadaImut(ctx, { t: now + 0.08, type: "sine", fStart: 410 * detune, fEnd: 740 * detune, dur: 0.14, vol: 0.10 });
    }
  } else if (kategori === "belly") {
    const preset = pilihVariasiTanpaUlang("belly", 5);
    const tanggaNada = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const baseNote = tanggaNada[webbelRubScaleStep % tanggaNada.length] * detune;
    webbelRubScaleStep++;

    if (preset === 0) {
      nadaImut(ctx, { t: now, type: "sine", fStart: baseNote, fEnd: baseNote * 1.18, dur: 0.075, vol: 0.10 });
      nadaImut(ctx, { t: now + 0.065, type: "sine", fStart: baseNote * 1.18, fEnd: baseNote * 1.42, dur: 0.09, vol: 0.10 });
      nadaImut(ctx, { t: now + 0.13, type: "triangle", fStart: baseNote * 1.35, fEnd: baseNote * 1.65, dur: 0.11, vol: 0.09 });
    } else if (preset === 1) {
      nadaImut(ctx, { t: now, type: "sine", fStart: baseNote * 0.9, fEnd: baseNote * 1.35, dur: 0.08, vol: 0.10 });
      nadaImut(ctx, { t: now + 0.07, type: "triangle", fStart: baseNote * 1.25, fEnd: baseNote * 1.75, dur: 0.12, vol: 0.09 });
    } else if (preset === 2) {
      [1, 1.25, 1.5, 2].forEach((mult, i) => {
        nadaImut(ctx, { t: now + i * 0.045, type: "sine", fStart: baseNote * mult, fEnd: baseNote * mult * 1.03, dur: 0.09, vol: 0.085 });
      });
    } else if (preset === 3) {
      nadaImut(ctx, { t: now, type: "sine", fStart: baseNote * 0.85, fEnd: baseNote * 1.55, dur: 0.15, vol: 0.11 });
      nadaImut(ctx, { t: now + 0.11, type: "sine", fStart: baseNote * 1.45, fEnd: baseNote * 1.85, dur: 0.10, vol: 0.08 });
    } else {
      nadaImut(ctx, { t: now, type: "triangle", fStart: baseNote * 1.1, fEnd: baseNote * 1.4, dur: 0.07, vol: 0.10 });
      nadaImut(ctx, { t: now + 0.06, type: "sine", fStart: baseNote * 1.5, fEnd: baseNote * 1.9, dur: 0.11, vol: 0.09 });
    }
  } else if (kategori === "tail") {
    const preset = pilihVariasiTanpaUlang("tail", 4);
    if (preset === 0) {
      nadaImut(ctx, { t: now, type: "triangle", fStart: 690 * detune, fEnd: 430 * detune, dur: 0.09, vol: 0.11 });
      nadaImut(ctx, { t: now + 0.09, type: "triangle", fStart: 620 * detune, fEnd: 330 * detune, dur: 0.14, vol: 0.11 });
    } else if (preset === 1) {
      nadaImut(ctx, { t: now, type: "sine", fStart: 430 * detune, fEnd: 820 * detune, dur: 0.09, vol: 0.11 });
      nadaImut(ctx, { t: now + 0.08, type: "triangle", fStart: 640 * detune, fEnd: 470 * detune, dur: 0.11, vol: 0.09 });
    } else if (preset === 2) {
      nadaImut(ctx, { t: now, type: "triangle", fStart: 490 * detune, fEnd: 390 * detune, dur: 0.09, vol: 0.11 });
      nadaImut(ctx, { t: now + 0.10, type: "triangle", fStart: 410 * detune, fEnd: 320 * detune, dur: 0.12, vol: 0.10 });
    } else {
      nadaImut(ctx, { t: now, type: "sine", fStart: 520 * detune, fEnd: 660 * detune, dur: 0.07, vol: 0.10 });
      nadaImut(ctx, { t: now + 0.07, type: "triangle", fStart: 580 * detune, fEnd: 340 * detune, dur: 0.15, vol: 0.10 });
    }
  } else if (kategori === "greet") {
    const preset = pilihVariasiTanpaUlang("greet", 3);
    const melodi = preset === 0
      ? [523.25, 659.25, 783.99, 1046.5]
      : preset === 1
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

function toggleSoundWebbel() {
  webbelSoundEnabled = !webbelSoundEnabled;
  const btn = document.getElementById("webbel-sound-btn");
  if (btn) {
    btn.textContent = webbelSoundEnabled ? "🔊" : "🔇";
    btn.title = webbelSoundEnabled ? "Suara Aktif (Ketuk untuk Bisu)" : "Suara Bisu (Ketuk untuk Aktifkan)";
  }
  if (webbelSoundEnabled) {
    playCuteSoundWebbel("belly");
  }
}

function spawnParticleWebbel(clientX, clientY, emojiList) {
  const now = performance.now();
  if (now - webbelLastParticleAt < 140) return;
  webbelLastParticleAt = now;

  const stage = document.getElementById("webbel-sb-stage");
  const layer = document.getElementById("webbel-sb-particles");
  if (!stage || !layer) return;

  const rect = stage.getBoundingClientRect();
  const x = (typeof clientX === "number" ? clientX - rect.left : rect.width * 0.5) + (Math.random() * 24 - 12);
  const y = (typeof clientY === "number" ? clientY - rect.top : rect.height * 0.45) + (Math.random() * 14 - 7);

  const el = document.createElement("span");
  el.className = "webbel-sb-particle";
  el.textContent = emojiList[Math.floor(Math.random() * emojiList.length)];
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  layer.appendChild(el);
  el.addEventListener("animationend", () => el.remove(), { once: true });
}

function buatMiniAvatarWebbelSVG() {
  return `
    <svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="60" cy="62" r="54" fill="#FFF7ED"/>
      <!-- Telinga -->
      <path d="M16 44 L14 14 L44 26 Z" fill="#34100c" stroke="#34100c" stroke-width="4" stroke-linejoin="round"/>
      <path d="M21 38 L20 20 L38 28 Z" fill="#f6f4f0"/>
      <path d="M104 44 L106 14 L76 26 Z" fill="#34100c" stroke="#34100c" stroke-width="4" stroke-linejoin="round"/>
      <path d="M99 38 L100 20 L82 28 Z" fill="#f6f4f0"/>
      <!-- Kepala Oranye Red Panda -->
      <path d="M14 66 C12 40 32 22 60 22 C88 22 108 40 106 66 C112 72 108 82 100 84 C94 100 78 106 60 106 C42 106 26 100 20 84 C12 82 8 72 14 66 Z" fill="#f7660b" stroke="#34100c" stroke-width="4.5" stroke-linejoin="round"/>
      <!-- Alis Putih -->
      <ellipse cx="42" cy="44" rx="10" ry="5.5" transform="rotate(-14 42 44)" fill="#f6f4f0"/>
      <ellipse cx="78" cy="44" rx="10" ry="5.5" transform="rotate(14 78 44)" fill="#f6f4f0"/>
      <!-- Pipi & Moncong Putih -->
      <path d="M24 72 C24 60 36 58 44 66 C48 60 72 60 76 66 C84 58 96 60 96 72 C96 90 80 101 60 101 C40 101 24 90 24 72 Z" fill="#f6f4f0"/>
      <!-- Garis Pipi Oranye -->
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
    if (!msgEl || msgEl.parentElement?.classList.contains("tutor-msg-ai-row")) return;
    const row = document.createElement("div");
    row.className = "tutor-msg-ai-row";
    row.innerHTML = `<span class="webbel-mini-avatar" title="Tutor Webbel">${buatMiniAvatarWebbelSVG()}</span>`;
    msgEl.parentNode.insertBefore(row, msgEl);
    row.appendChild(msgEl);
  };

  chatBox.querySelectorAll(".tutor-msg.ai").forEach(bungkusPesanAI);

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

function siapkanInlineSVGWebbel() {
  const mount = document.getElementById("webbel-mascot-stage-mount");
  const tpl = document.getElementById("webbel-inline-svg-template");
  if (!mount || !tpl) return null;

  mount.innerHTML = "";
  mount.appendChild(tpl.content.cloneNode(true));
  const svg = mount.querySelector("svg");
  if (!svg) return null;

  setEkspresiWebbel("wajah-idle");
  aturRiggingWebbel();
  pasangInteraksiWebbel(svg);
  return svg;
}

function setEkspresiWebbel(namaEkspresi) {
  WEBBEL_EXPRESSIONS.forEach((id) => {
    const el = document.getElementById(id);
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

// =========================================================
// SISTEM RIGGING DETERMINISTIK BERBASIS TRANSFORM SVG MURNI
// =========================================================
const WEBBEL_RIG_DEF = {
  ekor: { selector: "#webbel-ekor", cx: 194, cy: 326 },
  lenganKiri: { selector: "#webbel-lengan-kiri", cx: 76, cy: 224 },
  lenganKanan: { selector: "#webbel-lengan-kanan", cx: 186, cy: 226 },
  lonceng: { selector: "#webbel-lonceng", cx: 130, cy: 206 },
  tas: { selector: "#webbel-tas", cx: 80, cy: 216 },
  kepala: { selector: "#webbel-kepala-group", cx: 134, cy: 198 },
  badan: { selector: "#webbel-badan", cx: 126, cy: 398 },
  syal: { selector: "#webbel-syal", cx: 130, cy: 208 }
};

const webbelPose = {
  ekor: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
  lenganKiri: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
  lenganKanan: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
  lonceng: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
  tas: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
  kepala: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
  badan: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
  syal: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 }
};

let webbelGlobalPointerBound = false;

function renderWebbelRig() {
  const svg = document.getElementById("webbel-mascot-svg");
  if (!svg) return;
  for (const key in WEBBEL_RIG_DEF) {
    const def = WEBBEL_RIG_DEF[key];
    const p = webbelPose[key];
    const el = svg.querySelector(def.selector);
    if (!el || !p) continue;
    const tx = (def.cx + p.x).toFixed(3);
    const ty = (def.cy + p.y).toFixed(3);
    const rot = p.rot.toFixed(3);
    const sx = p.sx.toFixed(4);
    const sy = p.sy.toFixed(4);
    el.setAttribute(
      "transform",
      `translate(${tx} ${ty}) rotate(${rot}) scale(${sx} ${sy}) translate(${-def.cx} ${-def.cy})`
    );
  }
}

function aturRiggingWebbel() {
  for (const key in webbelPose) {
    const p = webbelPose[key];
    p.x = 0;
    p.y = 0;
    p.rot = 0;
    p.sx = 1;
    p.sy = 1;
    const def = WEBBEL_RIG_DEF[key];
    const el = document.querySelector(def.selector);
    if (el) {
      el.style.transform = "";
    }
  }
  renderWebbelRig();
}

function hentikanAnimasiWebbel() {
  clearTimeout(webbelResetTimer);
  clearTimeout(webbelBellyHoldTimer);
  if (webbelIdleTimeline) {
    webbelIdleTimeline.kill();
    webbelIdleTimeline = null;
  }
  if (webbelActiveTween) {
    webbelActiveTween.kill();
    webbelActiveTween = null;
  }
  if (window.gsap) {
    gsap.killTweensOf(Object.values(webbelPose));
  }
}

// STATE 1B: LOOP IDLE SANTAI
function jalankanIdleWebbel() {
  hentikanAnimasiWebbel();
  webbelStateSaatIni = "idle";
  setEkspresiWebbel("wajah-idle");
  setMoodBadgeWebbel("🐾 Santai • Siap menemani belajarmu");

  if (!window.gsap) {
    aturRiggingWebbel();
    return;
  }

  gsap.to(Object.values(webbelPose), {
    x: 0,
    y: 0,
    rot: 0,
    sx: 1,
    sy: 1,
    duration: 0.3,
    ease: "power2.out",
    onUpdate: renderWebbelRig
  });

  webbelIdleTimeline = gsap.timeline({
    repeat: -1,
    yoyo: true,
    delay: 0.12,
    onUpdate: renderWebbelRig
  });
  webbelIdleTimeline
    .to(webbelPose.badan, { sy: 1.022, sx: 0.99, duration: 1.6, ease: "sine.inOut" }, 0)
    .to(webbelPose.kepala, { y: -3.5, rot: 2.2, duration: 1.6, ease: "sine.inOut" }, 0)
    .to(webbelPose.syal, { y: -2.2, duration: 1.6, ease: "sine.inOut" }, 0)
    .to(webbelPose.lonceng, { y: -2.2, rot: -5, duration: 1.6, ease: "sine.inOut" }, 0)
    .to(webbelPose.lenganKiri, { rot: 4.5, duration: 1.6, ease: "sine.inOut" }, 0)
    .to(webbelPose.lenganKanan, { rot: -4.5, duration: 1.6, ease: "sine.inOut" }, 0)
    .to(webbelPose.tas, { rot: 2, y: -1.8, duration: 1.6, ease: "sine.inOut" }, 0)
    .to(webbelPose.ekor, { rot: 6, duration: 1.8, ease: "sine.inOut" }, 0);
}

// STATE 1A: ALUR SAPAAN AWAL KE IDLE (Tangan kiri melambai dari bahu)
function jalankanSapaanAwalWebbel() {
  hentikanAnimasiWebbel();
  aturRiggingWebbel();
  webbelStateSaatIni = "hype";
  setEkspresiWebbel("wajah-hype");
  setMoodBadgeWebbel("✨ Yeay! Halo, semangat belajar ya!");
  playCuteSoundWebbel("greet");

  if (!window.gsap) {
    webbelResetTimer = setTimeout(() => jalankanIdleWebbel(), 1600);
    return;
  }

  webbelActiveTween = gsap.timeline({
    onUpdate: renderWebbelRig,
    onComplete: () => jalankanIdleWebbel()
  });

  webbelActiveTween
    .to(webbelPose.kepala, { y: -5, rot: -3.5, duration: 0.25, ease: "power2.out" }, 0)
    .to(webbelPose.badan, { sx: 0.985, sy: 1.02, duration: 0.25, ease: "power2.out" }, 0)
    .to(webbelPose.ekor, { rot: 12, duration: 0.25, ease: "sine.inOut" }, 0)
    .to(webbelPose.lenganKiri, { rot: 128, duration: 0.34, ease: "back.out(1.6)" }, 0)
    .to(webbelPose.lenganKiri, { rot: 102, duration: 0.17, ease: "sine.inOut" }, 0.36)
    .to(webbelPose.lenganKiri, { rot: 132, duration: 0.17, ease: "sine.inOut" }, 0.53)
    .to(webbelPose.lenganKiri, { rot: 102, duration: 0.17, ease: "sine.inOut" }, 0.70)
    .to(webbelPose.lenganKiri, { rot: 132, duration: 0.17, ease: "sine.inOut" }, 0.87)
    .to(webbelPose.lenganKiri, { rot: 108, duration: 0.17, ease: "sine.inOut" }, 1.04)
    .to(webbelPose.ekor, { rot: 0, duration: 0.34, ease: "power2.inOut" }, 1.25)
    .to(webbelPose.badan, { sx: 1, sy: 1, duration: 0.34, ease: "power2.inOut" }, 1.25)
    .to(webbelPose.lenganKiri, { rot: 0, duration: 0.34, ease: "power2.inOut" }, 1.42)
    .to(webbelPose.kepala, { y: 0, rot: 0, duration: 0.3, ease: "power2.out" }, 1.42);
}

// STATE 2: KETUK / TINJU KEPALA (SQUASH & ELASTIC BOUNCE — ANTI TENGGELAM SAAT SPAM TAP)
function picuBonkKepalaWebbel(clientX, clientY) {
  hentikanAnimasiWebbel();
  webbelStateSaatIni = "pusing";
  setEkspresiWebbel("wajah-pusing");
  setMoodBadgeWebbel("💫 Aduh! Kepalaku membal kayak mochi~");
  playCuteSoundWebbel("head");
  spawnParticleWebbel(clientX, clientY, ["💫", "⭐", "🌀", "✨"]);
  if (navigator.vibrate) navigator.vibrate(30);

  if (window.gsap) {
    const arahMiring = Math.random() > 0.5 ? 6.5 : -6.5;

    webbelActiveTween = gsap.timeline({
      onUpdate: renderWebbelRig
    });

    webbelActiveTween
      .to(webbelPose.lenganKiri, { rot: 16, duration: 0.14, yoyo: true, repeat: 1, ease: "power2.out" }, 0)
      .to(webbelPose.lenganKanan, { rot: -16, duration: 0.14, yoyo: true, repeat: 1, ease: "power2.out" }, 0)
      .to(
        webbelPose.kepala,
        {
          x: 0,
          y: 11,
          rot: arahMiring,
          sx: 1.09,
          sy: 0.89,
          duration: 0.10,
          ease: "power3.out"
        },
        0
      )
      .to(
        webbelPose.syal,
        {
          x: 0,
          y: 4,
          rot: arahMiring * 0.35,
          duration: 0.10,
          ease: "power3.out"
        },
        0
      )
      .to(
        webbelPose.badan,
        {
          sx: 1.028,
          sy: 0.974,
          duration: 0.10,
          ease: "power3.out"
        },
        0
      )
      .to(
        webbelPose.kepala,
        {
          x: 0,
          y: 0,
          rot: 0,
          sx: 1,
          sy: 1,
          duration: 0.82,
          ease: "elastic.out(1.25, 0.34)"
        },
        0.10
      )
      .to(
        webbelPose.syal,
        {
          x: 0,
          y: 0,
          rot: 0,
          duration: 0.72,
          ease: "elastic.out(1.15, 0.38)"
        },
        0.10
      )
      .to(
        webbelPose.badan,
        {
          sx: 1,
          sy: 1,
          duration: 0.72,
          ease: "elastic.out(1.15, 0.4)"
        },
        0.10
      )
      .to(
        webbelPose.lonceng,
        {
          rot: 15,
          duration: 0.11,
          yoyo: true,
          repeat: 5,
          ease: "sine.inOut"
        },
        0.08
      )
      .to(
        webbelPose.lonceng,
        {
          y: 0,
          rot: 0,
          duration: 0.2,
          ease: "power2.out"
        },
        0.80
      )
      .to(
        webbelPose.tas,
        {
          rot: -6,
          duration: 0.15,
          yoyo: true,
          repeat: 4,
          ease: "sine.inOut"
        },
        0.08
      )
      .to(
        webbelPose.tas,
        {
          rot: 0,
          duration: 0.2,
          ease: "power2.out"
        },
        0.83
      );
  }

  webbelResetTimer = setTimeout(() => {
    jalankanIdleWebbel();
  }, 1600);
}

// STATE 3: USAP MEMUTAR DI PERUT
function mulaiUsapPerutWebbel(clientX, clientY) {
  if (webbelIsRubbingBelly) return;
  hentikanAnimasiWebbel();
  webbelIsRubbingBelly = true;
  webbelStateSaatIni = "senang";
  setEkspresiWebbel("wajah-senang");
  setMoodBadgeWebbel("🥰 Hehe geli~ Enak banget diusap perutnya!");
  playCuteSoundWebbel("belly");
  spawnParticleWebbel(clientX, clientY, ["💛", "💖", "✨", "🥰"]);
  if (navigator.vibrate) navigator.vibrate(20);

  if (!window.gsap) return;
  gsap.to(webbelPose.kepala, { x: 0, y: 2.5, sx: 1, sy: 1, duration: 0.22, ease: "power2.out", onUpdate: renderWebbelRig });
  gsap.to(webbelPose.syal, { x: 0, y: 0, rot: 0, duration: 0.22, ease: "power2.out", onUpdate: renderWebbelRig });
  gsap.to(webbelPose.lenganKiri, { rot: 118, duration: 0.26, ease: "back.out(1.5)", onUpdate: renderWebbelRig });
  gsap.to(webbelPose.lenganKanan, { rot: -118, duration: 0.26, ease: "back.out(1.5)", onUpdate: renderWebbelRig });

  webbelActiveTween = gsap.timeline({
    repeat: -1,
    yoyo: true,
    onUpdate: renderWebbelRig
  });
  webbelActiveTween
    .to(webbelPose.badan, { sx: 1.045, sy: 0.965, duration: 0.24, ease: "sine.inOut" }, 0)
    .to(webbelPose.kepala, { rot: 4, y: 2.5, duration: 0.24, ease: "sine.inOut" }, 0)
    .to(webbelPose.lonceng, { rot: 14, duration: 0.18, ease: "sine.inOut" }, 0)
    .to(webbelPose.tas, { rot: 5, duration: 0.22, ease: "sine.inOut" }, 0)
    .to(webbelPose.ekor, { rot: 14, duration: 0.22, ease: "sine.inOut" }, 0);
}

function akhiriUsapPerutWebbel() {
  clearTimeout(webbelBellyHoldTimer);
  webbelBellySwipeDist = 0;
  webbelLastRubSoundDist = 0;
  webbelLastPointer = null;
  if (!webbelIsRubbingBelly) return;
  webbelIsRubbingBelly = false;
  jalankanIdleWebbel();
}

// STATE 4: SENTUH EKOR
function picuSentuhEkorWebbel(clientX, clientY) {
  hentikanAnimasiWebbel();
  webbelStateSaatIni = "kesal";
  setEkspresiWebbel("wajah-kesal");
  setMoodBadgeWebbel("😤 Hmph! Jangan pegang-pegang ekorku!");
  playCuteSoundWebbel("tail");
  spawnParticleWebbel(clientX, clientY, ["💢", "😤", "⚡"]);
  if (navigator.vibrate) navigator.vibrate([45, 25, 45]);

  if (window.gsap) {
    webbelPose.lenganKiri.rot = 0;
    webbelPose.lenganKiri.x = 0;
    webbelPose.lenganKiri.y = 0;
    webbelPose.lenganKanan.rot = 0;
    webbelPose.lenganKanan.x = 0;
    webbelPose.lenganKanan.y = 0;
    renderWebbelRig();

    webbelActiveTween = gsap.timeline({
      onUpdate: renderWebbelRig
    });
    webbelActiveTween
      .to(webbelPose.kepala, { x: 0, sx: 1, sy: 1, rot: -6, y: 2, duration: 0.22, ease: "power2.out" }, 0)
      .to(webbelPose.ekor, { rot: -14, duration: 0.11, ease: "power2.out" }, 0)
      .to(webbelPose.ekor, { rot: 16, duration: 0.13, yoyo: true, repeat: 6, ease: "sine.inOut" }, 0.11)
      .to(webbelPose.ekor, { rot: 0, duration: 0.22, ease: "power2.out" }, 0.92)
      .to(webbelPose.kepala, { rot: 0, y: 0, duration: 0.28, ease: "power2.out" }, 1.0);
  }

  webbelResetTimer = setTimeout(() => {
    jalankanIdleWebbel();
  }, 1500);
}

function pasangInteraksiWebbel(svg) {
  if (!svg || svg.dataset.webbelInteractReady === "1") return;
  svg.dataset.webbelInteractReady = "1";

  const kepala = svg.querySelector("#webbel-kepala-group");
  const badan = svg.querySelector("#webbel-badan");
  const tas = svg.querySelector("#webbel-tas");
  const ekor = svg.querySelector("#webbel-ekor");
  const hitPerut = svg.querySelector("#webbel-hit-perut");

  if (kepala) {
    kepala.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      akhiriUsapPerutWebbel();
      picuBonkKepalaWebbel(e.clientX, e.clientY);
    });
  }

  if (ekor) {
    ekor.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      akhiriUsapPerutWebbel();
      picuSentuhEkorWebbel(e.clientX, e.clientY);
    });
  }

  const areaPerut = [hitPerut, badan, tas].filter(Boolean);
  areaPerut.forEach((el) => {
    el.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      try {
        el.setPointerCapture(e.pointerId);
      } catch {}
      webbelBellySwipeDist = 0;
      webbelLastRubSoundDist = 0;
      webbelLastPointer = { x: e.clientX, y: e.clientY };

      clearTimeout(webbelBellyHoldTimer);
      webbelBellyHoldTimer = setTimeout(() => {
        if (webbelLastPointer && !webbelIsRubbingBelly) {
          mulaiUsapPerutWebbel(webbelLastPointer.x, webbelLastPointer.y);
        }
      }, 170);
    });

    el.addEventListener("pointermove", (e) => {
      if (!webbelLastPointer) return;
      const dx = e.clientX - webbelLastPointer.x;
      const dy = e.clientY - webbelLastPointer.y;
      const stepDist = Math.hypot(dx, dy);

      webbelBellySwipeDist += stepDist;
      webbelLastRubSoundDist += stepDist;
      webbelLastPointer = { x: e.clientX, y: e.clientY };

      if (webbelBellySwipeDist >= 14 && !webbelIsRubbingBelly) {
        clearTimeout(webbelBellyHoldTimer);
        mulaiUsapPerutWebbel(e.clientX, e.clientY);
      } else if (webbelIsRubbingBelly && stepDist > 2.5) {
        spawnParticleWebbel(e.clientX, e.clientY, ["💛", "💖", "✨", "🐾"]);
        if (webbelLastRubSoundDist >= 155) {
          webbelLastRubSoundDist = 0;
          playCuteSoundWebbel("belly");
        }
      }
    });

    el.addEventListener("pointerup", akhiriUsapPerutWebbel);
    el.addEventListener("pointercancel", akhiriUsapPerutWebbel);
    el.addEventListener("lostpointercapture", akhiriUsapPerutWebbel);
  });

  if (!webbelGlobalPointerBound) {
    webbelGlobalPointerBound = true;
    window.addEventListener("pointerup", akhiriUsapPerutWebbel);
    window.addEventListener("pointercancel", akhiriUsapPerutWebbel);
  }
}

function bukaStressBallWebbel() {
  const overlay = document.getElementById("webbel-stressball-overlay");
  if (!overlay) return;

  if (!document.getElementById("webbel-mascot-svg")) {
    siapkanInlineSVGWebbel();
  }

  overlay.classList.remove("hidden");

  requestAnimationFrame(() => {
    aturRiggingWebbel();
    jalankanSapaanAwalWebbel();
  });
}

function tutupStressBallWebbel() {
  const overlay = document.getElementById("webbel-stressball-overlay");
  if (!overlay) return;

  akhiriUsapPerutWebbel();
  hentikanAnimasiWebbel();
  overlay.classList.add("hidden");
}

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;

  const sbOverlay = document.getElementById("webbel-stressball-overlay");
  if (sbOverlay && !sbOverlay.classList.contains("hidden")) {
    tutupStressBallWebbel();
    return;
  }

  if (tutorSedangDiperbesar) {
    toggleExpandTutor(false);
  }
});

window.addEventListener("DOMContentLoaded", () => {
  pasangAvatarTutorWebbel();
  siapkanInlineSVGWebbel();
});