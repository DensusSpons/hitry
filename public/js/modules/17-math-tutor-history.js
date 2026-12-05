// =========================================================
// MESIN PEMBERSIH & RENDERER RUMUS MATEMATIKA (ANTI-SIMBOL MENTAH)
// =========================================================

function formatLatexJadiTeksBersih(latex) {
<<<<<<< HEAD
  let s = String(latex || "")
=======
  let s = String(latex ?? "")
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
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
<<<<<<< HEAD
  let s = bersihkanNoiseDanTag(teks);
=======
  let s =
    typeof bersihkanNoiseDanTag === "function"
      ? bersihkanNoiseDanTag(teks)
      : String(teks ?? "");
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)

  // Hapus backtick yang membungkus rumus LaTeX seperti `$x^2$` atau `$$\frac{a}{b}$$`
  s = s.replace(/`+\s*(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)\s*`+/g, "$1");

  // Normalisasi delimiter \[...\] dan \(...\) ke $$...$$ dan $...$
  s = s.replace(/\\\[([\s\S]+?)\\\]/g, (_, isi) => `$$${isi.trim()}$$`);
  s = s.replace(/\\\(([\s\S]+?)\\\)/g, (_, isi) => `$${isi.trim()}$`);

  // Perbaiki double backslash pada perintah LaTeX umum (\\frac -> \frac)
  s = s.replace(
<<<<<<< HEAD
    /\\\\(?=(?:frac|sum|sqrt|bar|cdot|times|left|right|alpha|beta|gamma|theta|pi|sigma|Delta|int|lim|sin|cos|tan|log|ln|text)\b)/g,
=======
    /\\\\(?=(?:frac|dfrac|tfrac|sum|sqrt|bar|cdot|times|left|right|alpha|beta|gamma|theta|pi|sigma|Delta|int|lim|sin|cos|tan|log|ln|text|mathrm)\b)/g,
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
    "\\"
  );

  // Hapus perintah tampilan yang tidak perlu
  s = s.replace(/\\displaystyle\s*/g, "");

  return s;
}

function formatInlineMathSafe(teks) {
  let s = bersihkanKarakterRumusMentah(teks);
<<<<<<< HEAD
  // Jika sudah mengandung $...$, biarkan KaTeX merendernya; jika mengandung perintah LaTeX tanpa $, bungkus dengan $...$
  if (!s.includes("$") && /\\(?:frac|sum|sqrt|bar|cdot|times|alpha|beta|theta|pi|sigma|Delta)/.test(s)) {
    s = `$${s}$`;
  }
  return s;
=======

  // Jika sudah mengandung $...$, biarkan KaTeX merendernya; jika mengandung perintah LaTeX tanpa $, bungkus dengan $...$
  if (
    !s.includes("$") &&
    /\\(?:frac|dfrac|tfrac|sum|sqrt|bar|cdot|times|alpha|beta|theta|pi|sigma|Delta)/.test(s)
  ) {
    s = `$${s}$`;
  }

  // Escape karakter HTML mentah agar tanda < atau > di rumus tidak dianggap tag HTML
  return s
    .replace(/&(?!(?:amp|lt|gt|quot|#39|#\d+);)/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
}

function renderKontenDenganMath(rawTeks, targetEl, isTutor = false) {
  if (!targetEl) return;
<<<<<<< HEAD

=======
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
  let bersih = bersihkanKarakterRumusMentah(rawTeks);
  const displayBlocks = [];
  const inlineBlocks = [];

  // 1. Lindungi blok display math $$...$$ sebelum diproses Markdown
  bersih = bersih.replace(/\$\$([\s\S]+?)\$\$/g, (_, mathBody) => {
    const idx = displayBlocks.length;
    displayBlocks.push(mathBody.trim());
    return `\n\n@@MATHDISP_${idx}@@\n\n`;
  });
<<<<<<< HEAD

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

  // 7. Render seluruh rumus menggunakan KaTeX; jika KaTeX belum siap/offline, konversi ke simbol Unicode rapi tanpa tanda $ atau backslash
  if (window.renderMathInElement) {
    renderMathInElement(targetEl, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false }
      ],
      throwOnError: false
=======

  // 2. Lindungi inline math $...$ sebelum diproses Markdown (agar _i, _1, * tidak dimakan Markdown)
  bersih = bersih.replace(/\$([^$\n]+?)\$/g, (_, mathBody) => {
    const idx = inlineBlocks.length;
    inlineBlocks.push(mathBody.trim());
    return `@@MATHINL_${idx}@@`;
  });

  // 3. Bersihkan sisa karakter $ yatim yang tidak berpasangan
  bersih = bersih.replace(/\$/g, "");

  // 4. Parse Markdown menjadi HTML rapi
  let htmlOut =
    typeof window !== "undefined" && window.marked && typeof window.marked.parse === "function"
      ? window.marked.parse(bersih)
      : bersih
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/\n/g, "<br>");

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
  if (typeof window !== "undefined" && typeof window.renderMathInElement === "function") {
    try {
      window.renderMathInElement(targetEl, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false }
        ],
        throwOnError: false
      });
    } catch (err) {
      console.warn("KaTeX tutor render warning:", err);
    }
  }

  // 8. Pembersihan akhir jika masih ada tanda $ atau perintah LaTeX mentah yang gagal ter-render KaTeX
  const walker = document.createTreeWalker(targetEl, NodeFilter.SHOW_TEXT, null);
  const textNodes = [];
  let node;
  while ((node = walker.nextNode())) {
    if (node.parentElement && node.parentElement.closest(".katex")) continue;
    if (
      node.nodeValue &&
      (node.nodeValue.includes("$") ||
        /\\(?:frac|dfrac|tfrac|sum|sqrt|bar|cdot|left|right)/.test(node.nodeValue))
    ) {
      textNodes.push(node);
    }
  }
  textNodes.forEach((tn) => {
    tn.nodeValue = formatLatexJadiTeksBersih(tn.nodeValue);
  });
}

// =========================================================
// MINI TUTOR AI (EXPAND / FULLSCREEN & KONEKSI /api/tutor)
// =========================================================

let tutorSedangDiperbesar = false;
let sedangMemprosesTutor = false;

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

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && tutorSedangDiperbesar) {
    toggleExpandTutor(false);
  }
});

function susunKonteksMateriUntukTutor() {
  if (!materiAktif || typeof materiAktif !== "object") return "";
  const bagian = [];
  if (materiAktif.judul) bagian.push(`Judul Materi: ${materiAktif.judul}`);
  if (materiAktif.bidang) bagian.push(`Mata Pelajaran: ${materiAktif.bidang}`);
  if (materiAktif.ringkasan_eksekutif) {
    const ringkasBersih = String(materiAktif.ringkasan_eksekutif)
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    bagian.push(`Ringkasan: ${ringkasBersih}`);
  }
  if (Array.isArray(materiAktif.rumus_utama) && materiAktif.rumus_utama.length > 0) {
    const daftarRumus = materiAktif.rumus_utama
      .slice(0, 8)
      .map((r) => `- ${r.nama || "Rumus"}: $${r.rumus_latex || ""}$ (${r.kapan_dipakai || ""})`)
      .join("\n");
    bagian.push(`Rumus Utama:\n${daftarRumus}`);
  }
  if (materiAktif.teks_sumber) {
    bagian.push(`Teks Sumber:\n${String(materiAktif.teks_sumber).slice(0, 9000)}`);
  } else if (Array.isArray(materiAktif.bab_materi) && materiAktif.bab_materi.length > 0) {
    const isiBab = materiAktif.bab_materi
      .map((b, i) => `${i + 1}. ${b.subjudul || ""}: ${String(b.penjelasan || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}`)
      .join("\n");
    bagian.push(`Isi Sub-Bab:\n${isiBab.slice(0, 9000)}`);
  }
  return bagian.join("\n\n").slice(0, 12000);
}

async function panggilEndpointTutorV4(pertanyaan, konteksMateri, riwayatTanpaSystem) {
  const endpointUrl =
    typeof getTutorApiUrl === "function"
      ? getTutorApiUrl()
      : `${String(typeof LITELLM_BASE !== "undefined" ? LITELLM_BASE : "").replace(/\/+$/, "")}/api/tutor`;
  const apiKey = typeof LITELLM_KEY !== "undefined" ? LITELLM_KEY : "webbel-rahasia-2026";

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45000);

  try {
    const res = await fetch(endpointUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        question: pertanyaan,
        context: konteksMateri,
        history: riwayatTanpaSystem.slice(-6)
      }),
      signal: controller.signal
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
    });
  }

<<<<<<< HEAD
  // 8. Pembersihan akhir jika masih ada tanda $ atau perintah LaTeX mentah yang gagal ter-render KaTeX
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
=======
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
    }
  }
  textNodes.forEach(tn => {
    tn.nodeValue = formatLatexJadiTeksBersih(tn.nodeValue);
  });
}

<<<<<<< HEAD
// =========================================================
// MINI TUTOR AI (EXPAND / FULLSCREEN & PERKECIL + TIER-2 ENGINE)
// =========================================================

let tutorSedangDiperbesar = false;

function toggleExpandTutor(forceState = null) {
  const card = document.getElementById("tutor-card");
  const backdrop = document.getElementById("tutor-expand-backdrop");
  const btn = document.getElementById("btn-expand-tutor");
  const chatBox = document.getElementById("tutor-chat-box");
  if (!card || !btn) return;

  tutorSedangDiperbesar = typeof forceState === "boolean" ? forceState : !tutorSedangDiperbesar;

  card.classList.toggle("tutor-expanded", tutorSedangDiperbesar);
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
 * Menyusun konteks akademik bersih + riwayat tanya-jawab terakhir
 * untuk dikirim ke endpoint POST /api/tutor (Tier-2 Anti-Halusinasi).
 */
function susunKonteksTutorWebbel() {
  const bagian = [];

  if (materiAktif) {
    if (typeof susunKonteksAkademikBersih === "function") {
      bagian.push(susunKonteksAkademikBersih(materiAktif).slice(0, 7500));
    } else {
      bagian.push(`JUDUL MATERI: ${materiAktif.judul || "Materi"} (${materiAktif.bidang || "Umum"})`);
      if (materiAktif.ringkasan_eksekutif) {
        bagian.push(`RINGKASAN:\n${materiAktif.ringkasan_eksekutif}`);
      }
    }
  }

  // Sertakan hingga 4 giliran percakapan terakhir (tanpa system prompt & pertanyaan terbaru)
  const historiDialog = (riwayatChatTutor || [])
    .filter(m => m && (m.role === "user" || m.role === "assistant"))
    .slice(0, -1)
    .slice(-4);

  if (historiDialog.length > 0) {
    const dialogStr = historiDialog
      .map(m => `${m.role === "user" ? "Siswa" : "Webbel"}: ${String(m.content || "").slice(0, 600)}`)
      .join("\n");
    bagian.push(`RIWAYAT PERCAKAPAN SEBELUMNYA:\n${dialogStr}`);
  }

  return bagian.join("\n\n").slice(0, 10000);
}

/**
 * Memanggil endpoint khusus Webbel Tutor v4.0 (POST /api/tutor -> Tier 2).
 */
async function panggilWebbelTutorV4(pertanyaan, konteks) {
  const baseUrl = LITELLM_BASE.replace(/\/$/, "");
  const res = await fetch(`${baseUrl}/api/tutor`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${LITELLM_KEY}`
    },
    body: JSON.stringify({
      question: pertanyaan,
      context: konteks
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
  const inputEl = document.getElementById("tutor-question-input");
  if (!inputEl) return;
  inputEl.value = pertanyaanTeks;
  kirimPertanyaanTutor(new Event("submit"));
}

async function kirimPertanyaanTutor(e) {
  if (e) e.preventDefault();
  const inputEl = document.getElementById("tutor-question-input");
  const teks = inputEl.value.trim();
  if (!teks) return;

  const chatBox = document.getElementById("tutor-chat-box");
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

  riwayatChatTutor.push({ role: "user", content: teks });

  try {
    let rawBalasan = "";
    try {
      // Jalur Utama: Endpoint Tier-2 Webbel Tutor (/api/tutor)
      const konteksTutor = susunKonteksTutorWebbel();
      rawBalasan = await panggilWebbelTutorV4(teks, konteksTutor);
    } catch (errTutorV4) {
      // Fallback Otomatis: Jalur Gateway OpenAI-Compatible (/v1/chat/completions)
      console.warn("Endpoint /api/tutor tidak tersedia, beralih ke fallback gateway:", errTutorV4.message);
      rawBalasan = await panggilLiteLLM("tier-menengah", riwayatChatTutor, 0.25, false, 2500);
=======
    const data = await res.json();
    const jawaban = String(data?.reply || data?.answer || "").trim();
    if (!jawaban) {
      throw new Error("Respons /api/tutor kosong.");
    }
    return jawaban;
  } finally {
    clearTimeout(timeoutId);
  }
}

function kirimPertanyaanCepatTutor(pertanyaanTeks) {
  const inputEl = document.getElementById("tutor-question-input");
  if (!inputEl) return;
  inputEl.value = pertanyaanTeks;
  kirimPertanyaanTutor(new Event("submit"));
}

async function kirimPertanyaanTutor(e) {
  if (e) e.preventDefault();
  if (sedangMemprosesTutor) return;

  const inputEl = document.getElementById("tutor-question-input");
  const chatBox = document.getElementById("tutor-chat-box");
  if (!inputEl || !chatBox) return;

  const teks = inputEl.value.trim();
  if (!teks) return;

  const submitBtn = inputEl.form ? inputEl.form.querySelector('button[type="submit"]') : null;
  sedangMemprosesTutor = true;
  if (submitBtn) submitBtn.disabled = true;

  const userDiv = document.createElement("div");
  userDiv.className = "tutor-msg user";
  userDiv.textContent = teks;
  chatBox.appendChild(userDiv);

  inputEl.value = "";
  chatBox.scrollTop = chatBox.scrollHeight;

  const loadingDiv = document.createElement("div");
  loadingDiv.className = "tutor-msg ai";
  loadingDiv.textContent = "Sedang menyusun jawaban...";
  chatBox.appendChild(loadingDiv);
  chatBox.scrollTop = chatBox.scrollHeight;

  if (!Array.isArray(riwayatChatTutor)) {
    riwayatChatTutor = [];
  }

  const riwayatSebelumnya = riwayatChatTutor.filter(
    (m) => m && (m.role === "user" || m.role === "assistant")
  );
  riwayatChatTutor.push({ role: "user", content: teks });

  try {
    let rawBalasan = "";
    const konteksMateri = susunKonteksMateriUntukTutor();

    // 1. Jalur Utama: Endpoint Worker POST /api/tutor
    try {
      rawBalasan = await panggilEndpointTutorV4(teks, konteksMateri, riwayatSebelumnya);
    } catch {
      // 2. Fallback Otomatis: Gateway /v1/chat/completions
      if (typeof panggilLiteLLM === "function") {
        rawBalasan = await panggilLiteLLM("tier-ringan", riwayatChatTutor, 0.3, false, 2500);
      } else {
        throw new Error("Jalur AI Tutor tidak tersedia.");
      }
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
    }

    const balasanBersih = bersihkanKarakterRumusMentah(rawBalasan);
    riwayatChatTutor.push({ role: "assistant", content: balasanBersih });
    renderKontenDenganMath(balasanBersih, loadingDiv, true);
  } catch {
<<<<<<< HEAD
    loadingDiv.textContent = "Maaf, gagal terhubung ke server Webbel. Pastikan koneksi atau gateway masih aktif.";
  }

  chatBox.scrollTop = chatBox.scrollHeight;
=======
    // Hapus pesan user terakhir dari memori percakapan jika gagal terkirim agar tidak menggantung
    if (riwayatChatTutor.length > 0 && riwayatChatTutor[riwayatChatTutor.length - 1].role === "user") {
      riwayatChatTutor.pop();
    }
    loadingDiv.textContent = "Maaf, gagal terhubung ke Tutor AI. Periksa koneksi gateway dan coba lagi.";
  } finally {
    sedangMemprosesTutor = false;
    if (submitBtn) submitBtn.disabled = false;
    chatBox.scrollTop = chatBox.scrollHeight;
  }
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
}

// =========================================================
// PENYIMPANAN RIWAYAT BELAJAR LOKAL
// =========================================================

function simpanKeRiwayat(dataMateri) {
<<<<<<< HEAD
  try {
    const riwayat = JSON.parse(localStorage.getItem("webbel_history_v11") || "[]");
    const baru = [dataMateri, ...riwayat.filter(item => item.judul !== dataMateri.judul)].slice(0, 4);
    try {
      localStorage.setItem("webbel_history_v11", JSON.stringify(baru));
    } catch {
      // Jika kuota localStorage penuh akibat payload Dual-Architecture kaya fitur, pangkas teks_sumber mentah
      const ringkas = baru.map(item => ({
        ...item,
        teks_sumber: String(item.teks_sumber || "").slice(0, 4000)
      }));
      localStorage.setItem("webbel_history_v11", JSON.stringify(ringkas));
    }
  } catch {}
=======
  if (!dataMateri || typeof dataMateri !== "object" || !dataMateri.judul) return;
  const itemRingkas = {
    ...dataMateri,
    teks_sumber: String(dataMateri.teks_sumber || "").slice(0, 6000)
  };
  try {
    const riwayat = JSON.parse(localStorage.getItem("webbel_history_v11") || "[]");
    const validLama = Array.isArray(riwayat)
      ? riwayat.filter((item) => item && item.judul && item.judul !== itemRingkas.judul)
      : [];
    const baru = [itemRingkas, ...validLama].slice(0, 4);
    localStorage.setItem("webbel_history_v11", JSON.stringify(baru));
  } catch {
    // Fallback hemat kuota penyimpanan HP: simpan maksimal 2 materi terakhir
    try {
      localStorage.setItem("webbel_history_v11", JSON.stringify([itemRingkas]));
    } catch {}
  }
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
}

function renderRiwayatTerakhir() {
  try {
<<<<<<< HEAD
    const riwayat = JSON.parse(localStorage.getItem("webbel_history_v11") || "[]");
    const container = document.getElementById("recent-container");
    const chipsEl = document.getElementById("recent-chips");
=======
    const raw = JSON.parse(localStorage.getItem("webbel_history_v11") || "[]");
    const riwayat = Array.isArray(raw) ? raw.filter((item) => item && item.judul) : [];
    const container = document.getElementById("recent-container");
    const chipsEl = document.getElementById("recent-chips");
    if (!container || !chipsEl) return;
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)

    if (riwayat.length === 0) {
      container.classList.add("hidden");
      return;
    }

    container.classList.remove("hidden");
    chipsEl.innerHTML = "";
<<<<<<< HEAD
    riwayat.forEach(item => {
      const btn = document.createElement("button");
      btn.className = "recent-chip";
      btn.innerText = item.judul;
      btn.onclick = () => tampilkanRuangBelajar(item);
      chipsEl.appendChild(btn);
    });
  } catch {}
}
=======
    riwayat.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "recent-chip";
      btn.innerText = item.judul;
      btn.onclick = () => {
        if (typeof tampilkanRuangBelajar === "function") {
          tampilkanRuangBelajar(item);
        }
      };
      chipsEl.appendChild(btn);
    });
  } catch {}
}
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
