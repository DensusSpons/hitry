// =========================================================
// MESIN PEMBERSIH & RENDERER RUMUS MATEMATIKA (ANTI-SIMBOL MENTAH)
// =========================================================

function escapeHtmlTutor(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function bersihkanTeksAmanTutor(teks) {
  if (typeof bersihkanNoiseDanTag === "function") {
    return bersihkanNoiseDanTag(teks || "");
  }
  return String(teks || "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .trim();
}

function formatLatexJadiTeksBersih(latex) {
  let s = String(latex || "")
    .replace(/\$\$/g, "")
    .replace(/\$/g, "")
    .replace(/\\left\s*([(\[{|])/g, "$1")
    .replace(/\\right\s*([)\]}|])/g, "$1")
    .replace(/\\cdot/g, " · ")
    .replace(/\\times/g, " × ")
    .replace(/\\div/g, " ÷ ")
    .replace(/\\pm/g, " ± ")
    .replace(/\\leq/g, " ≤ ")
    .replace(/\\geq/g, " ≥ ")
    .replace(/\\neq/g, " ≠ ")
    .replace(/\\approx/g, " ≈ ")
    .replace(/\\sum/g, "∑")
    .replace(/\\int/g, "∫")
    .replace(/\\infty/g, "∞")
    .replace(/\\alpha/g, "α")
    .replace(/\\beta/g, "β")
    .replace(/\\gamma/g, "γ")
    .replace(/\\delta/g, "δ")
    .replace(/\\Delta/g, "Δ")
    .replace(/\\theta/g, "θ")
    .replace(/\\lambda/g, "λ")
    .replace(/\\mu/g, "μ")
    .replace(/\\pi/g, "π")
    .replace(/\\rho/g, "ρ")
    .replace(/\\sigma/g, "σ")
    .replace(/\\omega/g, "ω")
    .replace(/\\bar\{([^}]+)\}/g, "$1̄")
    .replace(/\\sqrt\{([^}]+)\}/g, "√($1)")
    .replace(/\\text\{([^}]+)\}/g, "$1");

  for (let i = 0; i < 3; i++) {
    s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "($1) / ($2)");
  }

  s = s
    .replace(/\^2\b/g, "²")
    .replace(/\^3\b/g, "³")
    .replace(/_\{([^{}]+)\}/g, "_$1")
    .replace(/[{}]/g, "")
    .replace(/\\([a-zA-Z]+)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();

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
  s = s.replace(
    /\\\\(?=(?:frac|sum|sqrt|bar|cdot|times|left|right|alpha|beta|gamma|theta|pi|sigma|Delta|int|lim|sin|cos|tan|log|ln|text)\b)/g,
    "\\"
  );

  // Hapus perintah tampilan yang tidak perlu
  s = s.replace(/\\displaystyle\s*/g, "");

  return s;
}

function formatInlineMathSafe(teks) {
  let s = bersihkanKarakterRumusMentah(teks);

  // Jika mengandung perintah LaTeX tanpa pembatas $, bungkus otomatis dengan $...$
  if (!s.includes("$") && /\\(?:frac|sum|sqrt|bar|cdot|times|alpha|beta|theta|pi|sigma|Delta)/.test(s)) {
    s = `$${s}$`;
  }

  // Escape karakter HTML mentah (&, <, >) agar simbol pertidaksamaan tidak merusak DOM sebelum dirender KaTeX
  return escapeHtmlTutor(s);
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
  let htmlOut = window.marked
    ? marked.parse(bersih)
    : escapeHtmlTutor(bersih).replace(/\n/g, "<br>");

  // 5. Kembalikan inline math (dengan escaping karakter < > agar tag HTML tidak rusak)
  htmlOut = htmlOut.replace(/@@MATHINL_(\d+)@@/g, (_, idxStr) => {
    const expr = inlineBlocks[Number(idxStr)] || "";
    return `$${escapeHtmlTutor(expr)}$`;
  });

  // 6. Kembalikan display math dalam kotak eye-catchy
  const boxClass = isTutor ? "tutor-formula-box" : "formula-inline-banner";
  htmlOut = htmlOut.replace(/(?:<p>\s*)?@@MATHDISP_(\d+)@@(?:\s*<\/p>)?/g, (_, idxStr) => {
    const expr = displayBlocks[Number(idxStr)] || "";
    return `<div class="${boxClass}">$$${escapeHtmlTutor(expr)}$$</div>`;
  });

  targetEl.innerHTML = htmlOut;

  // 7. Render seluruh rumus menggunakan KaTeX
  if (window.renderMathInElement) {
    renderMathInElement(targetEl, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false }
      ],
      throwOnError: false
    });
  }

  // 8. Pembersihan akhir jika masih ada tanda $ atau perintah LaTeX mentah di luar elemen KaTeX
  const walker = document.createTreeWalker(targetEl, NodeFilter.SHOW_TEXT, null);
  const textNodes = [];
  let node;
  while ((node = walker.nextNode())) {
    if (node.parentElement && node.parentElement.closest(".katex")) continue;
    if (
      node.nodeValue &&
      (node.nodeValue.includes("$") || /\\(?:frac|sum|sqrt|bar|cdot|left|right)/.test(node.nodeValue))
    ) {
      textNodes.push(node);
    }
  }
  textNodes.forEach(tn => {
    tn.nodeValue = formatLatexJadiTeksBersih(tn.nodeValue);
  });
}

// =========================================================
// MINI TUTOR AI (EXPAND / FULLSCREEN & PERKECIL + TIER-2 ENGINE)
// =========================================================

let tutorSedangDiperbesar = false;
let tutorSedangMemproses = false;

function toggleExpandTutor(forceState = null) {
  const card = document.getElementById("tutor-card");
  const backdrop = document.getElementById("tutor-expand-backdrop");
  const btn = document.getElementById("btn-expand-tutor");
  const chatBox = document.getElementById("tutor-chat-box");
  if (!card || !btn) return;

  tutorSedangDiperbesar = typeof forceState === "boolean" ? forceState : !tutorSedangDiperbesar;

  card.classList.toggle("tutor-expanded", tutorSedangDiperbesar);
  document.body.classList.toggle("tutor-is-expanded", tutorSedangDiperbesar);

  if (backdrop) {
    backdrop.classList.toggle("hidden", !tutorSedangDiperbesar);
  }
  btn.innerHTML = tutorSedangDiperbesar ? "⤡ Perkecil" : "⤢ Perbesar";
  btn.title = tutorSedangDiperbesar ? "Kembalikan ke ukuran semula" : "Perbesar memenuhi layar";

  if (chatBox) {
    setTimeout(() => {
      chatBox.scrollTop = chatBox.scrollHeight;
    }, 60);
  }
}

document.addEventListener("keydown", e => {
  if (e.key === "Escape" && tutorSedangDiperbesar) {
    toggleExpandTutor(false);
  }
});

/**
 * Mengambil maksimal 6 pesan terakhir dialog siswa-tutor (tanpa system prompt & pertanyaan aktif).
 */
function ambilRiwayatDialogTutorTerakhir(maksPesan = 6) {
  const daftar = Array.isArray(riwayatChatTutor) ? riwayatChatTutor : [];
  return daftar
    .filter(m => m && (m.role === "user" || m.role === "assistant"))
    .slice(0, -1)
    .slice(-maksPesan)
    .map(m => ({
      role: m.role,
      content: String(m.content || "").slice(0, 800)
    }));
}

/**
 * Menyusun konteks akademik bersih + ringkasan percakapan sebelumnya
 * untuk dikirim ke endpoint POST /api/tutor (Tier-2 Anti-Halusinasi).
 */
function susunKonteksTutorWebbel() {
  const bagian = [];

  if (typeof materiAktif !== "undefined" && materiAktif) {
    if (typeof susunKonteksAkademikBersih === "function") {
      bagian.push(susunKonteksAkademikBersih(materiAktif).slice(0, 7500));
    } else {
      bagian.push(`JUDUL MATERI: ${materiAktif.judul || "Materi"} (${materiAktif.bidang || "Umum"})`);
      if (materiAktif.ringkasan_eksekutif) {
        bagian.push(`RINGKASAN:\n${materiAktif.ringkasan_eksekutif}`);
      }
    }
  }

  const historiDialog = ambilRiwayatDialogTutorTerakhir(6);
  if (historiDialog.length > 0) {
    const dialogStr = historiDialog
      .map(m => `${m.role === "user" ? "Siswa" : "Webbel"}: ${m.content.slice(0, 600)}`)
      .join("\n");
    bagian.push(`RIWAYAT PERCAKAPAN SEBELUMNYA:\n${dialogStr}`);
  }

  return bagian.join("\n\n").slice(0, 10000);
}

/**
 * Memanggil endpoint khusus Webbel Tutor v4.0 (POST /api/tutor -> Tier 2).
 */
async function panggilWebbelTutorV4(pertanyaan, konteks, history = []) {
  const baseUrl = (typeof LITELLM_BASE !== "undefined" ? LITELLM_BASE : window.location.origin).replace(/\/$/, "");
  const authKey = typeof LITELLM_KEY !== "undefined" ? LITELLM_KEY : "webbel-rahasia-2026";

  const res = await fetch(`${baseUrl}/api/tutor`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${authKey}`
    },
    body: JSON.stringify({
      question: pertanyaan,
      context: konteks,
      history
    })
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.message || `HTTP ${res.status}`);
  }

  const data = await res.json();
  const jawaban = data?.answer || data?.reply || "";
  if (!jawaban || !String(jawaban).trim()) {
    throw new Error("Respons Tutor v4.0 kosong");
  }
  return String(jawaban);
}

function kirimPertanyaanCepatTutor(pertanyaanTeks) {
  if (tutorSedangMemproses) return;
  const inputEl = document.getElementById("tutor-question-input");
  if (!inputEl) return;
  inputEl.value = pertanyaanTeks;
  kirimPertanyaanTutor(new Event("submit"));
}

async function kirimPertanyaanTutor(e) {
  if (e) e.preventDefault();
  if (tutorSedangMemproses) return;

  const inputEl = document.getElementById("tutor-question-input");
  const chatBox = document.getElementById("tutor-chat-box");
  if (!inputEl || !chatBox) return;

  const teks = inputEl.value.trim();
  if (!teks) return;

  const submitBtn = document.querySelector("#tutor-form button[type='submit'], #btn-send-tutor");
  tutorSedangMemproses = true;
  if (submitBtn) submitBtn.disabled = true;

  const userDiv = document.createElement("div");
  userDiv.className = "tutor-msg user";
  userDiv.textContent = teks;
  chatBox.appendChild(userDiv);

  inputEl.value = "";
  chatBox.scrollTop = chatBox.scrollHeight;

  const loadingDiv = document.createElement("div");
  loadingDiv.className = "tutor-msg ai";
  loadingDiv.textContent = "Webbel sedang menganalisis materi...";
  chatBox.appendChild(loadingDiv);
  chatBox.scrollTop = chatBox.scrollHeight;

  if (!Array.isArray(riwayatChatTutor)) {
    riwayatChatTutor = [];
  }
  riwayatChatTutor.push({ role: "user", content: teks });

  try {
    let rawBalasan = "";
    try {
      // Jalur Utama: Endpoint Tier-2 Webbel Tutor (/api/tutor)
      const konteksTutor = susunKonteksTutorWebbel();
      const historyTutor = ambilRiwayatDialogTutorTerakhir(6);
      rawBalasan = await panggilWebbelTutorV4(teks, konteksTutor, historyTutor);
    } catch (errTutorV4) {
      // Fallback Otomatis: Jalur Gateway OpenAI-Compatible (/v1/chat/completions)
      console.warn("Endpoint /api/tutor tidak tersedia, beralih ke fallback gateway:", errTutorV4.message);
      if (typeof panggilLiteLLM === "function") {
        rawBalasan = await panggilLiteLLM("tier-ringan", riwayatChatTutor, 0.25, false, 2500);
      } else {
        throw errTutorV4;
      }
    }

    const balasanBersih = bersihkanKarakterRumusMentah(rawBalasan);
    riwayatChatTutor.push({ role: "assistant", content: balasanBersih });
    renderKontenDenganMath(balasanBersih, loadingDiv, true);
  } catch {
    loadingDiv.textContent = "Maaf, gagal terhubung ke server Webbel. Pastikan koneksi atau gateway masih aktif.";
  } finally {
    tutorSedangMemproses = false;
    if (submitBtn) submitBtn.disabled = false;
    chatBox.scrollTop = chatBox.scrollHeight;
  }
}

// =========================================================
// PENYIMPANAN RIWAYAT BELAJAR LOKAL
// =========================================================

function simpanKeRiwayat(dataMateri) {
  try {
    if (!dataMateri || typeof dataMateri !== "object" || !dataMateri.judul) return;

    const itemTersanitasi = {
      ...dataMateri,
      teks_sumber: String(dataMateri.teks_sumber || "").slice(0, 6000)
    };

    const rawLama = JSON.parse(localStorage.getItem("webbel_history_v11") || "[]");
    const riwayatLama = Array.isArray(rawLama)
      ? rawLama.filter(item => item && typeof item === "object" && item.judul)
      : [];

    const baru = [itemTersanitasi, ...riwayatLama.filter(item => item.judul !== itemTersanitasi.judul)].slice(0, 4);

    try {
      localStorage.setItem("webbel_history_v11", JSON.stringify(baru));
    } catch {
      // Fallback jika kuota localStorage penuh di perangkat mobile
      const ringkas = baru.slice(0, 3).map(item => ({
        ...item,
        teks_sumber: String(item.teks_sumber || "").slice(0, 2000)
      }));
      localStorage.setItem("webbel_history_v11", JSON.stringify(ringkas));
    }
  } catch {}
}

function renderRiwayatTerakhir() {
  try {
    const rawData = JSON.parse(localStorage.getItem("webbel_history_v11") || "[]");
    const riwayat = Array.isArray(rawData)
      ? rawData.filter(item => item && typeof item === "object" && typeof item.judul === "string" && item.judul.trim())
      : [];

    const container = document.getElementById("recent-container");
    const chipsEl = document.getElementById("recent-chips");
    if (!container || !chipsEl) return;

    if (riwayat.length === 0) {
      container.classList.add("hidden");
      return;
    }

    container.classList.remove("hidden");
    chipsEl.innerHTML = "";
    riwayat.forEach(item => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "recent-chip";
      btn.textContent = item.judul;
      btn.onclick = () => {
        if (typeof tampilkanRuangBelajar === "function") {
          tampilkanRuangBelajar(item);
        }
      };
      chipsEl.appendChild(btn);
    });
  } catch {}
}