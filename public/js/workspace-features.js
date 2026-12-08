// =========================================================
// ZONA AKTIF: WORKSPACE FEATURES (public/js/workspace-features.js)
// Mencakup: Status Step Loader, Sesi Lokal, W-Tips & Mode SKS,
// 7 Minigame Sub-Bab, Visualisasi Rumus & Kanvas, Kuis, & Export
// Catatan: Variabel state global (materiAktif, visualDataAktif, dll.)
// sudah dideklarasikan di public/js/core-engine.js (READ-ONLY).
// =========================================================

// =========================================================
// UTILITAS STATUS LOADER, PEMULIHAN SESI & HELPER RENDER AMAN
// =========================================================
function setStepStatus(stepNum, status, customText) {
  const el = document.getElementById(`step-${stepNum}`);
  if (!el) return;

  el.classList.remove("active", "done");
  if (status === "active") el.classList.add("active");
  if (status === "done") el.classList.add("done");

  const teksTanpaIkon = (customText || el.innerText || "")
    .replace(/^(⏳|✅|⚪)\s*/, "")
    .trim();
  const ikon = status === "done" ? "✅" : status === "active" ? "⏳" : "⚪";
  el.innerText = `${ikon} ${teksTanpaIkon}`;
}

const WEBBEL_DRAFT_STORAGE_KEY = "webbel_active_draft_v1";

function simpanDraftAktif(dataMateri) {
  if (!dataMateri || typeof dataMateri !== "object") return;
  try {
    localStorage.setItem(WEBBEL_DRAFT_STORAGE_KEY, JSON.stringify(dataMateri));
  } catch (e) {
    console.warn("Gagal menyimpan draft sesi aktif:", e);
  }
}

function hapusDraftAktif() {
  try {
    localStorage.removeItem(WEBBEL_DRAFT_STORAGE_KEY);
  } catch {}
}

function cekPemulihanSesiHP() {
  try {
    const raw = localStorage.getItem(WEBBEL_DRAFT_STORAGE_KEY);
    if (!raw) return;
    const draft = JSON.parse(raw);
    if (!draft || !draft.judul || !Array.isArray(draft.bab_materi)) return;

    const recentContainer = document.getElementById("recent-container");
    const recentChips = document.getElementById("recent-chips");
    if (!recentContainer || !recentChips) return;

    if (!recentChips.querySelector("[data-draft-restore='1']")) {
      recentContainer.classList.remove("hidden");
      const btnRestore = document.createElement("button");
      btnRestore.type = "button";
      btnRestore.className = "recent-chip";
      btnRestore.dataset.draftRestore = "1";
      btnRestore.style.borderColor = "var(--blue-border)";
      btnRestore.style.background = "var(--blue-soft)";
      btnRestore.style.color = "var(--blue-primary)";
      btnRestore.innerText = `🔄 Lanjutkan Sesi: ${String(draft.judul).slice(0, 32)}`;
      btnRestore.onclick = () => tampilkanRuangBelajar(draft);
      recentChips.prepend(btnRestore);
    }
  } catch {
    hapusDraftAktif();
  }
}

function bersihkanRumusAmanWS(str) {
  if (typeof bersihkanKarakterRumusMentah === "function") {
    return bersihkanKarakterRumusMentah(String(str || ""));
  }
  return String(str || "").trim();
}

function normalisasiLatexAmanWS(str) {
  if (typeof normalisasiLatexRumus === "function") {
    return normalisasiLatexRumus(String(str || ""));
  }
  return String(str || "")
    .replace(/^\$\$|\$\$$/g, "")
    .replace(/^\$|\$$/g, "")
    .trim();
}

function formatLatexTeksAmanWS(str) {
  if (typeof formatLatexJadiTeksBersih === "function") {
    return formatLatexJadiTeksBersih(String(str || ""));
  }
  return String(str || "").replace(/\$/g, "").trim();
}

function renderKaTeXSafe(el) {
  if (el && window.renderMathInElement) {
    try {
      renderMathInElement(el, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false }
        ],
        throwOnError: false
      });
    } catch (e) {
      console.warn("KaTeX safe fallback:", e);
    }
  }
}

function formatInlineMarkdownSafe(str) {
  const bersih = bersihkanRumusAmanWS(String(str || ""));
  const escaped = bersih
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return escaped
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`\n]+?)`/g, "<code>$1</code>")
    .replace(/\n/g, "<br>");
}

// =========================================================
// FITUR W TIPS: DATA DUMMY, GENERATOR AI & RENDERER KARTU
// =========================================================
const DUMMY_W_TIPS = [
  {
    id: "wtip-demo-1",
    tag: "#Shortcut",
    time_saved: "⚡ Hemat 2 Menit",
    hook_title: "Turunan Fungsi Pecahan Linear $\\frac{ax+b}{cx+d}$ Tanpa Rumus $\\frac{u'v - uv'}{v^2}$",
    l_way: "Jabarkan manual dengan aturan hasil bagi $f'(x) = \\frac{u'v - uv'}{v^2}$, kalikan satu per satu lalu sederhanakan pembilang.",
    w_way: "Gunakan determinan silang langsung: $f'(x) = \\frac{ad - bc}{(cx + d)^2}$. Cukup kali silang koefisiennya dalam 5 detik!",
    condition_note: "Hanya berlaku untuk bentuk pecahan linear derajat satu $\\frac{ax+b}{cx+d}$ dengan $cx + d \\neq 0$."
  },
  {
    id: "wtip-demo-2",
    tag: "#JembatanKeledai",
    time_saved: "⚡ Hafal 10 Detik",
    hook_title: "Anti-Tertukar Perbandingan Trigonometri Dasar & Tanda Kuadran",
    mnemonic_story: "Ingat mantra legendaris: \"SiDeMi — KoSaMi — TaDeSa\" untuk sisi segitiga, lalu \"Semua Sindikat Tangannya Kosong\" untuk tanda positif tiap kuadran!",
    mnemonic_breakdown: [
      { huruf: "SiDeMi", arti: "$\\sin\\alpha = \\frac{\\text{Depan}}{\\text{Miring}}$" },
      { huruf: "KoSaMi", arti: "$\\cos\\alpha = \\frac{\\text{Samping}}{\\text{Miring}}$" },
      { huruf: "TaDeSa", arti: "$\\tan\\alpha = \\frac{\\text{Depan}}{\\text{Samping}}$" },
      { huruf: "Kuadran I–IV", arti: "Semua (+) → Sin (+) → Tan (+) → Cos (+)" }
    ],
    condition_note: "Berlaku pada segitiga siku-siku dengan sudut acuan $\\alpha$ terhadap sumbu-X horizontal."
  },
  {
    id: "wtip-demo-3",
    tag: "#KonsepInti",
    time_saved: "⚡ Paham Akar Rumus",
    hook_title: "Diskriminan $D = b^2 - 4ac$ Adalah 'Radar' Jumlah Titik Potong Kurva",
    explanation: "Jangan cuma menghafal syarat akar persamaan kuadrat $ax^2 + bx + c = 0$. Bayangkan nilai $D$ sebagai ketinggian parabola terhadap sumbu-X: jika $D > 0$ parabola menembus sumbu-X di 2 titik, jika $D = 0$ ujungnya hanya menyentuh 1 titik, dan jika $D < 0$ kurva melayang tanpa menyentuh sumbu-X.",
    l_way: "Menghafal tabel syarat $D > 0, D = 0, D < 0$ terpisah antara bab persamaan kuadrat dan fungsi kuadrat.",
    w_way: "Satu peta visual: $D > 0 \\Rightarrow 2\\text{ akar real beda}$, $D = 0 \\Rightarrow 1\\text{ akar kembar}$, $D < 0 \\Rightarrow \\text{definit (tidak memotong sumbu-X)}$.",
    condition_note: "Pastikan persamaan sudah diubah ke bentuk baku $ax^2 + bx + c = 0$ dengan koefisien $a, b, c \\in \\mathbb{R}$ dan $a \\neq 0$."
  },
  {
    id: "wtip-demo-4",
    tag: "#AntiJebakan",
    time_saved: "⚡ Selamatkan +15 Poin",
    hook_title: "Jebakan Klasik Akar Kuadrat $\\sqrt{x^2}$ Bukan Sama Dengan $x$!",
    l_way: "Langsung mencoret akar dan kuadrat: $\\sqrt{(-5)^2} = -5$ atau $\\sqrt{(x-3)^2} = x - 3$.",
    w_way: "Wajib ubah ke nilai mutlak terlebih dahulu: $\\sqrt{x^2} = |x|$. Jadi $\\sqrt{(-5)^2} = |-5| = 5$!",
    condition_note: "Selalu berlaku saat menyederhanakan bentuk akar dengan variabel yang belum diketahui tanda positif/negatifnya."
  },
  {
    id: "wtip-demo-5",
    tag: "#Analogi",
    time_saved: "⚡ Instan Nempel",
    hook_title: "Pereaksi Pembatas (Stoikiometri) = Merakit Sepeda dari Stok Rangka & Roda",
    explanation: "Bayangkan kamu punya 10 rangka sepeda tetapi hanya punya 14 roda. Karena 1 sepeda butuh 2 roda, maksimal hanya jadi 7 sepeda dan tersisa 3 rangka nganggur. Di reaksi kimia, zat yang habis duluan itulah Pereaksi Pembatas yang menentukan jumlah produk!",
    l_way: "Membandingkan massa gram zat secara langsung untuk menebak zat mana yang habis duluan.",
    w_way: "Bagi $\\frac{\\text{mol mula-mula}}{\\text{koefisien reaksi}}$ untuk tiap reaktan; hasil bagi terkecil = Pereaksi Pembatas.",
    condition_note: "Persamaan reaksi kimia wajib sudah disetarakan koefisiennya terlebih dahulu sebelum membagi mol."
  },
  {
    id: "wtip-demo-6",
    tag: "#Mindset",
    time_saved: "⚡ Anti-Blank Ujian",
    hook_title: "Aturan 45 Detik UTBK: Eksekusi Pola, Skip Hitungan Buntu",
    explanation: "Saat bertemu soal cerita panjang, baca kalimat pertanyaan paling bawah terlebih dahulu sebelum membaca data di atasnya. Jika dalam 45 detik pertama alur penyelesaian belum terlihat jelas, tandai ragu-ragu dan amankan soal lain yang pasti bisa dijawab.",
    l_way: "Membaca soal dari kata pertama berulang-ulang dan keras kepala menghabiskan 5 menit di satu soal sulit.",
    w_way: "Baca target pertanyaan → ekstraksi variabel penting → hitung cepat atau lompat taktis demi skor maksimal.",
    condition_note: "Terapkan pada ujian berbasis waktu ketat (UTBK-SNBT, TKA, dan tryout berdurasi terbatas)."
  }
];

let wTipsAktifList = [];
let wTipFilterTag = "#Semua";
let wTipModeSKS = false;
let wTipSavedIds = new Set(JSON.parse(localStorage.getItem("webbel_wtips_saved_v11") || "[]"));

function normalisasiTagWTip(rawTag) {
  const t = String(rawTag || "").toLowerCase().replace(/[^a-z]/g, "");
  if (t.includes("shortcut") || t.includes("cepat") || t.includes("rumus")) return "#Shortcut";
  if (t.includes("jembatan") || t.includes("keledai") || t.includes("mnemonic") || t.includes("hafal")) return "#JembatanKeledai";
  if (t.includes("jebakan") || t.includes("trap") || t.includes("salah") || t.includes("awas")) return "#AntiJebakan";
  if (t.includes("analogi") || t.includes("umpama")) return "#Analogi";
  if (t.includes("mindset") || t.includes("strategi") || t.includes("taktis")) return "#Mindset";
  return "#KonsepInti";
}

function normalisasiSatuWTip(item, idx, judulMateri = "materi ini") {
  const fallbackTags = ["#Shortcut", "#JembatanKeledai", "#KonsepInti", "#AntiJebakan", "#Analogi", "#Mindset"];
  const rawTag = item?.tag || item?.badge || item?.category || fallbackTags[idx % fallbackTags.length];
  const tag = normalisasiTagWTip(rawTag);

  const hookTitle = String(
    item?.hook_title || item?.title || item?.judul_tip || `Strategi Taktis #${idx + 1}`
  ).trim();

  const explanation = String(
    item?.explanation || item?.content || item?.isi_tip || item?.description || ""
  ).trim();

  const lWay = String(item?.l_way || item?.cara_biasa || "").trim();
  const wWay = String(item?.w_way || item?.cara_cepat || "").trim();
  const mnemonicStory = String(
    item?.mnemonic_story || (tag === "#JembatanKeledai" && !lWay && !wWay ? explanation : "")
  ).trim();

  const mnemonicBreakdown = Array.isArray(item?.mnemonic_breakdown)
    ? item.mnemonic_breakdown
        .filter(m => m && (m.huruf || m.arti))
        .map(m => ({ huruf: String(m.huruf || "").trim(), arti: String(m.arti || "").trim() }))
    : [];

  const timeSavedMap = {
    "#Shortcut": "⚡ Hemat 2 Menit",
    "#JembatanKeledai": "⚡ Hafal 10 Detik",
    "#KonsepInti": "⚡ Paham Akar Konsep",
    "#AntiJebakan": "⚡ Anti-Salah Ujian",
    "#Analogi": "⚡ Instan Nempel",
    "#Mindset": "⚡ Taktis UTBK"
  };

  const safeIdBase = hookTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);

  return {
    id: String(item?.id || `wtip-${idx + 1}-${safeIdBase || "card"}`),
    tag,
    time_saved: String(item?.time_saved || timeSavedMap[tag] || "⚡ Taktis").trim(),
    hook_title: hookTitle,
    explanation,
    l_way: lWay,
    w_way: wWay,
    mnemonic_story: mnemonicStory,
    mnemonic_breakdown: mnemonicBreakdown,
    condition_note: String(
      item?.condition_note || `Berlaku pada penerapan konsep ${judulMateri || "materi ini"}.`
    ).trim()
  };
}

function normalisasiDaftarWTips(rawList, judulMateri = "materi ini") {
  if (!Array.isArray(rawList) || rawList.length === 0) return [];
  return rawList
    .filter(item => item && (item.hook_title || item.title || item.judul_tip || item.content || item.explanation))
    .map((item, idx) => normalisasiSatuWTip(item, idx, judulMateri));
}

function konversiTipsLamaKeWTips(dataMateri) {
  const fallbackTags = ["#Shortcut", "#JembatanKeledai", "#KonsepInti", "#AntiJebakan", "#Analogi", "#Mindset"];
  const sumberTips = Array.isArray(dataMateri?.tips_cepat) && dataMateri.tips_cepat.length > 0
    ? dataMateri.tips_cepat
    : [
        { judul_tip: `Peta Konsep Inti ${dataMateri?.judul || "Materi"}`, isi_tip: dataMateri?.ringkasan_eksekutif || "Pahami hubungan antar konsep utama sebelum menghafal detail." },
        { judul_tip: "Cek Syarat Batas & Satuan", isi_tip: "Selalu pastikan satuan dan syarat berlaku rumus sudah terpenuhi sebelum menghitung." },
        { judul_tip: "Eliminasi Opsi Ekstrem", isi_tip: "Pada soal pilihan ganda, singkirkan opsi yang bertentangan langsung dengan prinsip dasar." }
      ];

  return sumberTips.map((t, idx) =>
    normalisasiSatuWTip(
      {
        tag: fallbackTags[idx % fallbackTags.length],
        hook_title: t.judul_tip || `Strategi Cepat #${idx + 1}`,
        explanation: t.isi_tip || ""
      },
      idx,
      dataMateri?.judul || "materi ini"
    )
  );
}

async function buatDataWTipsTerstruktur(dataMateri, konteksAkademik) {
  const promptWTips = `Kamu adalah mentor UTBK-SNBT & OSN ahli yang menyusun kartu "W Tips" (strategi taktis, shortcut, jembatan keledai, anti-jebakan, analogi, dan mindset ujian) untuk materi "${dataMateri.judul}" (${dataMateri.bidang || "Umum"}).

Berdasarkan uraian materi berikut:
"""
${String(konteksAkademik || "").slice(0, 10000)}
"""

Buat tepat 6 kartu W Tips yang beragam (1 untuk masing-masing tag: #Shortcut, #JembatanKeledai, #KonsepInti, #AntiJebakan, #Analogi, #Mindset).
Gunakan sintaks LaTeX ($...$) untuk rumus/simbol.
Keluarkan HANYA JSON Object valid tanpa teks pembuka/penutup:
{
  "w_tips": [
    {
      "tag": "#Shortcut",
      "time_saved": "⚡ Hemat 2 Menit",
      "hook_title": "Judul singkat menarik",
      "explanation": "Penjelasan ringkas dan tajam",
      "l_way": "Cara biasa yang lebih panjang",
      "w_way": "Cara cepat / pola langsung",
      "mnemonic_story": "",
      "mnemonic_breakdown": [],
      "condition_note": "Syarat atau kondisi berlakunya tip ini"
    }
  ]
}`;

  try {
    const raw = await panggilLiteLLM("tier-menengah", [{ role: "user", content: promptWTips }], 0.25, false, 4096);
    const parsed = await ekstrakJSONDenganAutoRepair(raw);
    const list = Array.isArray(parsed?.w_tips) ? parsed.w_tips : (Array.isArray(parsed) ? parsed : []);
    const normalized = normalisasiDaftarWTips(list, dataMateri.judul);
    if (normalized.length > 0) return normalized;
  } catch (err) {
    console.warn("Fallback generator W Tips aktif:", err);
  }

  return konversiTipsLamaKeWTips(dataMateri);
}

function pilihFilterWTip(tag, btnEl) {
  wTipFilterTag = tag;
  if (wTipModeSKS) {
    wTipModeSKS = false;
    const sksBtn = document.getElementById("btn-toggle-sks");
    if (sksBtn) {
      sksBtn.classList.remove("active");
      sksBtn.setAttribute("aria-pressed", "false");
    }
    const sksBanner = document.getElementById("sks-active-banner");
    if (sksBanner) sksBanner.classList.add("hidden");
  }

  document.querySelectorAll(".wtip-filter-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.tag === tag);
  });
  if (btnEl) btnEl.classList.add("active");

  renderWTipsWorkspace();
}

function toggleModeSKS() {
  wTipModeSKS = !wTipModeSKS;
  const btn = document.getElementById("btn-toggle-sks");
  const banner = document.getElementById("sks-active-banner");

  if (btn) {
    btn.classList.toggle("active", wTipModeSKS);
    btn.setAttribute("aria-pressed", String(wTipModeSKS));
  }
  if (banner) {
    banner.classList.toggle("hidden", !wTipModeSKS);
  }

  if (wTipModeSKS) {
    document.querySelectorAll(".wtip-filter-btn").forEach(b => b.classList.remove("active"));
  } else {
    wTipFilterTag = "#Semua";
    const allBtn = document.querySelector('.wtip-filter-btn[data-tag="#Semua"]');
    if (allBtn) allBtn.classList.add("active");
  }

  renderWTipsWorkspace();
}

function toggleBookmarkWTip(id) {
  if (!id) return;
  if (wTipSavedIds.has(id)) {
    wTipSavedIds.delete(id);
  } else {
    wTipSavedIds.add(id);
  }
  try {
    localStorage.setItem("webbel_wtips_saved_v11", JSON.stringify(Array.from(wTipSavedIds)));
  } catch {}
  renderWTipsWorkspace();
}

function renderWTipsWorkspace() {
  const grid = document.getElementById("wtips-grid");
  const counterPill = document.getElementById("wtips-counter-pill");
  const badgeTab = document.getElementById("wtips-count-badge");
  if (!grid) return;

  if (badgeTab) badgeTab.innerText = wTipsAktifList.length;

  const daftarTampil = wTipsAktifList.filter(item => {
    if (wTipModeSKS) {
      return item.tag === "#JembatanKeledai" || item.tag === "#AntiJebakan";
    }
    if (wTipFilterTag === "#Semua") return true;
    if (wTipFilterTag === "#Tersimpan") return wTipSavedIds.has(item.id);
    return item.tag === wTipFilterTag;
  });

  if (counterPill) {
    counterPill.innerText = `⚡ Menampilkan ${daftarTampil.length} dari ${wTipsAktifList.length} W Tips`;
  }

  if (daftarTampil.length === 0) {
    grid.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;background:var(--bg-card);border:1.5px dashed var(--border-warm);border-radius:16px;padding:30px 16px;color:var(--text-muted);">
        <p style="font-size:14.5px;font-weight:800;color:var(--text-main);margin-bottom:4px;">Belum ada kartu pada kategori ini</p>
        <p style="font-size:12.5px;">Pilih kategori tag lain atau ketuk ikon bookmark pada kartu untuk menyimpannya.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = daftarTampil.map(tip => {
    const isSaved = wTipSavedIds.has(tip.id);
    const safeIdAttr = String(tip.id || "").replace(/'/g, "\\'");

    const lwBlock = (tip.l_way && tip.w_way) ? `
      <div class="lw-compare-grid">
        <div class="lw-box l-way">
          <span class="lw-label">✕ Cara Biasa (L)</span>
          <div class="lw-content">${formatInlineMarkdownSafe(tip.l_way)}</div>
        </div>
        <div class="lw-box w-way">
          <span class="lw-label">⚡ W Way</span>
          <div class="lw-content">${formatInlineMarkdownSafe(tip.w_way)}</div>
        </div>
      </div>
    ` : "";

    const mnemonicBlock = (tip.tag === "#JembatanKeledai" && tip.mnemonic_story) ? `
      <div class="mnemonic-story-box">
        🧠 ${formatInlineMarkdownSafe(tip.mnemonic_story)}
      </div>
      ${Array.isArray(tip.mnemonic_breakdown) && tip.mnemonic_breakdown.length > 0 ? `
        <div class="mnemonic-pills-list">
          ${tip.mnemonic_breakdown.map(m => `
            <div class="mnemonic-pill">
              <span class="mnemonic-key">${formatInlineMarkdownSafe(m.huruf)}</span>
              <span>${formatInlineMarkdownSafe(m.arti)}</span>
            </div>
          `).join("")}
        </div>
      ` : ""}
    ` : "";

    const shouldShowExplanation = tip.explanation && !(tip.tag === "#JembatanKeledai" && tip.mnemonic_story === tip.explanation);
    const explanationBlock = shouldShowExplanation
      ? `<p class="wtip-desc-text">${formatInlineMarkdownSafe(tip.explanation)}</p>`
      : "";

    return `
      <article class="wtip-card" data-tag="${tip.tag}">
        <svg class="wtip-w-watermark" viewBox="0 0 110 85" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M8 12L28 72L55 26L82 72L102 12" stroke="currentColor" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>

        <div style="display:flex;flex-direction:column;gap:10px;">
          <div class="wtip-card-top">
            <div class="wtip-badges-wrap">
              <span class="wtip-brand-pill"><span>W</span> TIPS</span>
              <span class="wtip-tag-badge">${tip.tag}</span>
              <span class="wtip-time-pill">${tip.time_saved}</span>
            </div>
            <button type="button" class="btn-bookmark-wtip ${isSaved ? "saved" : ""}" title="${isSaved ? "Hapus simpanan" : "Simpan W Tip"}" onclick="toggleBookmarkWTip('${safeIdAttr}')">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="${isSaved ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
              </svg>
            </button>
          </div>

          <h4 class="wtip-hook-title">${formatInlineMarkdownSafe(tip.hook_title)}</h4>

          <div class="wtip-body">
            ${explanationBlock}
            ${mnemonicBlock}
            ${lwBlock}
          </div>
        </div>

        <div class="wtip-footer-condition">
          ⚠️ <strong>Berlaku jika:</strong> ${formatInlineMarkdownSafe(tip.condition_note)}
        </div>
      </article>
    `;
  }).join("");

  renderKaTeXSafe(grid);
}

// =========================================================
// MESIN MINIGAME INTERAKTIF PER SUB-BAB (SHUFFLE-BAG + 7 GAME)
// =========================================================
const JENIS_MINIGAME_LIST = [
  "tap_match",
  "step_sequencer",
  "bucket_sorter",
  "fill_blanks",
  "spot_hoax",
  "formula_builder",
  "which_one"
];

const META_MINIGAME = {
  tap_match: {
    ikon: "🧩",
    judul: "Jodohkan Pasangan",
    instruksiDefault: "Ketuk kartu di kiri lalu ketuk pasangannya yang sesuai di kanan."
  },
  step_sequencer: {
    ikon: "🔢",
    judul: "Urutkan Alur",
    instruksiDefault: "Ketuk kartu tahapan secara berurutan dari langkah ke-1 hingga terakhir."
  },
  bucket_sorter: {
    ikon: "🗂️",
    judul: "Pilah Cepat",
    instruksiDefault: "Ketuk kategori yang tepat untuk memilah setiap kartu pernyataan."
  },
  fill_blanks: {
    ikon: "✍️",
    judul: "Isi Bagian Rumpang",
    instruksiDefault: "Ketuk pilihan kata/simbol di bawah untuk melengkapi bagian kosong."
  },
  spot_hoax: {
    ikon: "🕵️",
    judul: "Detektif Jebakan",
    instruksiDefault: "Temukan dan ketuk 1 pernyataan yang SALAH / mengandung miskonsepsi!"
  },
  formula_builder: {
    ikon: "🧱",
    judul: "Rakit Potongan",
    instruksiDefault: "Ketuk potongan blok di bawah secara berurutan untuk merakit susunan yang benar."
  },
  which_one: {
    ikon: "⚡",
    judul: "Adu Cepat Dua Kubu",
    instruksiDefault: "Ketuk satu kubu yang paling tepat menjawab pertanyaan pembanding ini!"
  }
};

let minigameSubbabList = [];
let minigameTuntasSet = new Set();
let minigameStateMap = {};

function fisherYatesShuffle(arr) {
  const copy = Array.isArray(arr) ? arr.slice() : [];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function acakTidakIdentik(arr) {
  if (!Array.isArray(arr) || arr.length <= 1) return arr ? arr.slice() : [];
  let kandidat = fisherYatesShuffle(arr);
  let percobaan = 0;
  while (percobaan < 6 && kandidat.every((v, idx) => v === arr[idx])) {
    kandidat = fisherYatesShuffle(arr);
    percobaan++;
  }
  return kandidat;
}

function bagiTipeMinigameShuffleBag(jumlahSubbab) {
  const total = Math.max(0, Number(jumlahSubbab) || 0);
  const hasil = [];
  while (hasil.length < total) {
    const bag = fisherYatesShuffle(JENIS_MINIGAME_LIST);
    if (hasil.length > 0 && bag[0] === hasil[hasil.length - 1] && bag.length > 1) {
      [bag[0], bag[1]] = [bag[1], bag[0]];
    }
    hasil.push(...bag);
  }
  return hasil.slice(0, total);
}

function formatTeksMinigameAman(str) {
  return formatInlineMarkdownSafe(str);
}

function validasiDanNormalisasiItemMinigame(rawItem, tipeDefault, bab, idx, dataMateri) {
  const tipe = JENIS_MINIGAME_LIST.includes(rawItem?.tipe_game) ? rawItem.tipe_game : tipeDefault;
  const subjudul = String(bab?.subjudul || `Sub-Bab ${idx + 1}`).trim();
  const ringkasBab = String(bab?.penjelasan || dataMateri?.ringkasan_eksekutif || subjudul)
    .replace(/[#>*_`]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const potonganKalimat = ringkasBab.split(/[.!?]/).map(s => s.trim()).filter(s => s.length >= 12);
  const meta = META_MINIGAME[tipe] || META_MINIGAME.which_one;

  if (tipe === "tap_match") {
    const pasanganRaw = Array.isArray(rawItem?.pasangan) ? rawItem.pasangan : [];
    const pasangan = pasanganRaw
      .filter(p => p && p.kiri && p.kanan)
      .slice(0, 4)
      .map(p => ({ kiri: String(p.kiri).trim(), kanan: String(p.kanan).trim() }));

    if (pasangan.length >= 3) {
      return {
        tipe_game: "tap_match",
        instruksi: String(rawItem?.instruksi || meta.instruksiDefault).trim(),
        pasangan
      };
    }
    return {
      tipe_game: "tap_match",
      instruksi: meta.instruksiDefault,
      pasangan: [
        { kiri: `Fokus Utama Bab ${idx + 1}`, kanan: subjudul.slice(0, 48) },
        { kiri: "Prinsip Kerja", kanan: (potonganKalimat[0] || "Menerapkan konsep secara sistematis").slice(0, 52) },
        { kiri: "Kunci Ketelitian", kanan: "Verifikasi syarat & langkah penyelesaian" }
      ]
    };
  }

  if (tipe === "step_sequencer") {
    const langkahRaw = Array.isArray(rawItem?.langkah) ? rawItem.langkah.map(s => String(s || "").trim()).filter(Boolean) : [];
    if (langkahRaw.length >= 3) {
      return {
        tipe_game: "step_sequencer",
        instruksi: String(rawItem?.instruksi || meta.instruksiDefault).trim(),
        langkah: langkahRaw.slice(0, 5)
      };
    }
    return {
      tipe_game: "step_sequencer",
      instruksi: meta.instruksiDefault,
      langkah: [
        `Identifikasi konsep dasar pada "${subjudul.slice(0, 36)}"`,
        "Petakan variabel atau komponen yang diketahui",
        "Terapkan aturan/mekanisme utama secara runtut",
        "Periksa kembali kesesuaian hasil akhir"
      ]
    };
  }

  if (tipe === "bucket_sorter") {
    const katA = String(rawItem?.kategori_a || "Tepat / Sesuai Konsep").trim();
    const katB = String(rawItem?.kategori_b || "Keliru / Perlu Koreksi").trim();
    const kartuRaw = Array.isArray(rawItem?.kartu) ? rawItem.kartu : [];
    const kartu = kartuRaw
      .filter(c => c && c.teks && (c.kategori === "A" || c.kategori === "B"))
      .slice(0, 5)
      .map(c => ({ teks: String(c.teks).trim(), kategori: c.kategori }));

    if (kartu.length >= 3) {
      return {
        tipe_game: "bucket_sorter",
        instruksi: String(rawItem?.instruksi || meta.instruksiDefault).trim(),
        kategori_a: katA,
        kategori_b: katB,
        kartu
      };
    }
    return {
      tipe_game: "bucket_sorter",
      instruksi: meta.instruksiDefault,
      kategori_a: katA,
      kategori_b: katB,
      kartu: [
        { teks: `Memahami kerangka dasar "${subjudul.slice(0, 40)}"`, kategori: "A" },
        { teks: "Mengabaikan syarat batas & konteks permasalahan", kategori: "B" },
        { teks: "Menghubungkan sebab-akibat secara logis", kategori: "A" }
      ]
    };
  }

  if (tipe === "fill_blanks") {
    const template = String(rawItem?.kalimat_template || "").trim();
    const jawaban = Array.isArray(rawItem?.jawaban) ? rawItem.jawaban.map(s => String(s || "").trim()).filter(Boolean) : [];
    const pengecoh = Array.isArray(rawItem?.pengecoh) ? rawItem.pengecoh.map(s => String(s || "").trim()).filter(Boolean) : [];
    const slotCount = (template.match(/___/g) || []).length;

    if (slotCount >= 1 && jawaban.length === slotCount) {
      return {
        tipe_game: "fill_blanks",
        instruksi: String(rawItem?.instruksi || meta.instruksiDefault).trim(),
        kalimat_template: template,
        jawaban,
        pengecoh: pengecoh.length > 0 ? pengecoh.slice(0, 3) : ["Asumsi Acak", "Tanpa Syarat"]
      };
    }
    return {
      tipe_game: "fill_blanks",
      instruksi: meta.instruksiDefault,
      kalimat_template: `Dalam mempelajari ___ , langkah pertama yang wajib dilakukan adalah memahami ___ secara runtut.`,
      jawaban: [subjudul.slice(0, 32), "konsep dasar"],
      pengecoh: ["tebakan acak", "hafalan buta"]
    };
  }

  if (tipe === "spot_hoax") {
    const pernyataanRaw = Array.isArray(rawItem?.pernyataan) ? rawItem.pernyataan : [];
    const pernyataan = pernyataanRaw
      .filter(p => p && p.teks)
      .slice(0, 4)
      .map(p => ({ teks: String(p.teks).trim(), hoaks: Boolean(p.hoaks) }));

    if (pernyataan.length >= 3 && pernyataan.filter(p => p.hoaks).length === 1) {
      return {
        tipe_game: "spot_hoax",
        instruksi: String(rawItem?.instruksi || meta.instruksiDefault).trim(),
        pernyataan,
        penjelasan_hoaks: String(rawItem?.penjelasan_hoaks || "Pernyataan tersebut bertentangan dengan prinsip utama pada sub-bab ini.").trim()
      };
    }
    return {
      tipe_game: "spot_hoax",
      instruksi: meta.instruksiDefault,
      pernyataan: [
        { teks: `Pemahaman konsep "${subjudul.slice(0, 36)}" membantu mencegah kesalahan analisis.`, hoaks: false },
        { teks: "Dalam menyelesaikan soal, syarat batas boleh diabaikan sepenuhnya agar lebih cepat.", hoaks: true },
        { teks: "Setiap langkah penyelesaian perlu berlandaskan hubungan kausal atau aturan yang sah.", hoaks: false }
      ],
      penjelasan_hoaks: "Mengabaikan syarat batas adalah penyebab utama kesalahan konsep dan hitung."
    };
  }

  if (tipe === "formula_builder") {
    const urutan = Array.isArray(rawItem?.urutan_benar) ? rawItem.urutan_benar.map(s => String(s || "").trim()).filter(Boolean) : [];
    const pengecoh = Array.isArray(rawItem?.pengecoh) ? rawItem.pengecoh.map(s => String(s || "").trim()).filter(Boolean) : [];
    if (urutan.length >= 3) {
      return {
        tipe_game: "formula_builder",
        instruksi: String(rawItem?.instruksi || meta.instruksiDefault).trim(),
        label_target: String(rawItem?.label_target || `Rakit Alur: ${subjudul}`).trim(),
        urutan_benar: urutan.slice(0, 6),
        pengecoh: pengecoh.length > 0 ? pengecoh.slice(0, 2) : ["Langkah Lompat"]
      };
    }
    return {
      tipe_game: "formula_builder",
      instruksi: meta.instruksiDefault,
      label_target: `Rakit Urutan Pemahaman: ${subjudul.slice(0, 36)}`,
      urutan_benar: ["Baca Konsep", "Cek Syarat", "Analisis Pola", "Tarik Simpulan"],
      pengecoh: ["Tebak Langsung"]
    };
  }

  const jawab = rawItem?.jawaban_benar === "B" ? "B" : "A";
  return {
    tipe_game: "which_one",
    instruksi: String(rawItem?.instruksi || meta.instruksiDefault).trim(),
    pertanyaan: String(rawItem?.pertanyaan || `Manakah pendekatan paling tepat dalam menguasai "${subjudul}"?`).trim(),
    opsi_a: String(rawItem?.opsi_a || "Memahami prinsip dasar, syarat batas, serta penerapannya secara runtut").trim(),
    opsi_b: String(rawItem?.opsi_b || "Menghafal hasil akhir tanpa memahami alasan maupun kondisi berlakunya").trim(),
    jawaban_benar: jawab,
    penjelasan: String(rawItem?.penjelasan || "Memahami mekanisme dan syarat batas membuat konsep bertahan lama dan tahan variasi soal.").trim()
  };
}

function bangunFallbackMinigameSubbab(dataMateri, daftarTipe) {
  const babList = Array.isArray(dataMateri?.bab_materi) ? dataMateri.bab_materi : [];
  return babList.map((bab, idx) =>
    validasiDanNormalisasiItemMinigame(null, daftarTipe[idx] || "which_one", bab, idx, dataMateri)
  );
}

async function buatDataMinigameSubbab(dataMateri, konteksAkademik) {
  const babList = Array.isArray(dataMateri?.bab_materi) ? dataMateri.bab_materi : [];
  if (babList.length === 0) return [];

  const daftarTipe = bagiTipeMinigameShuffleBag(babList.length);
  const daftarTargetSubbab = babList
    .map((b, i) => `Sub-Bab ${i + 1} [tipe_game="${daftarTipe[i]}"]: ${b.subjudul}\nRingkasan: ${String(b.penjelasan || "").slice(0, 600)}`)
    .join("\n\n");

  const promptMinigame = `Kamu adalah perancang micro-learning game interaktif untuk Webbel AI.
Berdasarkan materi "${dataMateri.judul}" (${dataMateri.bidang || "Umum"}), buat 1 minigame singkat untuk setiap sub-bab sesuai "tipe_game" yang ditugaskan:

Skema tiap tipe_game:
- Jika "tap_match": { "tipe_game": "tap_match", "instruksi": "...", "pasangan": [ { "kiri": "...", "kanan": "..." } ] } (3-4 pasang)
- Jika "step_sequencer": { "tipe_game": "step_sequencer", "instruksi": "...", "langkah": ["Langkah 1", "Langkah 2", "Langkah 3", "Langkah 4"] }
- Jika "bucket_sorter": { "tipe_game": "bucket_sorter", "instruksi": "...", "kategori_a": "...", "kategori_b": "...", "kartu": [ { "teks": "...", "kategori": "A" atau "B" } ] } (3-4 kartu)
- Jika "fill_blanks": { "tipe_game": "fill_blanks", "instruksi": "...", "kalimat_template": "Kalimat dengan ___ dan ___", "jawaban": ["kata1", "kata2"], "pengecoh": ["salah1", "salah2"] }
- Jika "spot_hoax": { "tipe_game": "spot_hoax", "instruksi": "...", "pernyataan": [ { "teks": "...", "hoaks": false }, { "teks": "...", "hoaks": true }, { "teks": "...", "hoaks": false } ], "penjelasan_hoaks": "..." } (tepat 3 pernyataan: 2 false, 1 true)
- Jika "formula_builder": { "tipe_game": "formula_builder", "instruksi": "...", "label_target": "...", "urutan_benar": ["blok1", "blok2", "blok3", "blok4"], "pengecoh": ["pengecoh1", "pengecoh2"] } (total 5-7 blok)
- Jika "which_one": { "tipe_game": "which_one", "instruksi": "...", "pertanyaan": "...", "opsi_a": "...", "opsi_b": "...", "jawaban_benar": "A" atau "B", "penjelasan": "..." }

DAFTAR SUB-BAB & TIPE GAME DITUGASKAN:
"""
${daftarTargetSubbab.slice(0, 11000)}
"""

Keluarkan HANYA JSON Object valid tanpa teks tambahan:
{
  "minigames": [ ... ]
}`;

  try {
    const raw = await panggilLiteLLM("tier-menengah", [{ role: "user", content: promptMinigame }], 0.25, false, 4096);
    const parsed = await ekstrakJSONDenganAutoRepair(raw);
    const arr = Array.isArray(parsed?.minigames) ? parsed.minigames : (Array.isArray(parsed) ? parsed : null);
    if (arr && arr.length > 0) {
      return babList.map((bab, idx) =>
        validasiDanNormalisasiItemMinigame(arr[idx], daftarTipe[idx], bab, idx, dataMateri)
      );
    }
  } catch (err) {
    console.warn("Fallback minigame sub-bab aktif:", err);
  }

  return bangunFallbackMinigameSubbab(dataMateri, daftarTipe);
}

function updateProgresMinigameToolbar() {
  const pill = document.getElementById("minigame-progress-pill");
  if (!pill) return;
  const total = minigameSubbabList.length;
  const tuntas = minigameTuntasSet.size;
  pill.textContent = `🎮 Tantangan: ${tuntas} / ${total} Tuntas`;
  pill.classList.toggle("all-done", total > 0 && tuntas >= total);
}

function tandaiMinigameTuntas(idx) {
  minigameTuntasSet.add(idx);
  const box = document.getElementById(`minigame-box-${idx}`);
  if (box) {
    box.classList.add("mg-completed");
  }
  const card = document.getElementById(`chapter-card-${idx}`);
  if (card) {
    const hintEl = card.querySelector(".chapter-collapsed-hint");
    if (hintEl) {
      hintEl.textContent = "🏆 Tantangan Tuntas • Ketuk untuk membuka kembali";
      hintEl.style.color = "var(--green-text)";
    }
  }
  updateProgresMinigameToolbar();
}

function buatStateAwalMinigame(mg) {
  if (!mg) return { completed: false };
  switch (mg.tipe_game) {
    case "tap_match": {
      const leftItems = acakTidakIdentik(mg.pasangan.map((p, i) => ({ pairId: i, text: p.kiri })));
      const rightItems = acakTidakIdentik(mg.pasangan.map((p, i) => ({ pairId: i, text: p.kanan })));
      return {
        completed: false,
        leftItems,
        rightItems,
        selectedLeft: null,
        selectedRight: null,
        matchedPairs: new Set(),
        wrongLeft: null,
        wrongRight: null
      };
    }
    case "step_sequencer": {
      const cards = acakTidakIdentik(mg.langkah.map((txt, i) => ({ stepIdx: i, text: txt })));
      return {
        completed: false,
        cards,
        nextStep: 0,
        wrongCardPos: null
      };
    }
    case "bucket_sorter": {
      const deck = fisherYatesShuffle(mg.kartu.map((c, i) => ({ id: i, teks: c.teks, kategori: c.kategori })));
      return {
        completed: false,
        deck,
        cursor: 0,
        cardStatus: "idle",
        wrongBtn: null
      };
    }
    case "fill_blanks": {
      const pool = fisherYatesShuffle([
        ...mg.jawaban.map((txt, i) => ({ chipId: `ans-${i}`, text: txt })),
        ...mg.pengecoh.map((txt, i) => ({ chipId: `dec-${i}`, text: txt }))
      ]);
      return {
        completed: false,
        slots: new Array(mg.jawaban.length).fill(null),
        pool,
        wrongSlots: new Set()
      };
    }
    case "spot_hoax": {
      const items = fisherYatesShuffle(mg.pernyataan.map((p, i) => ({ id: i, teks: p.teks, hoaks: p.hoaks })));
      return {
        completed: false,
        items,
        wrongItemId: null
      };
    }
    case "formula_builder": {
      const bank = fisherYatesShuffle([
        ...mg.urutan_benar.map((txt, i) => ({ tokenId: `ok-${i}`, text: txt })),
        ...mg.pengecoh.map((txt, i) => ({ tokenId: `no-${i}`, text: txt }))
      ]);
      return {
        completed: false,
        assembled: [],
        bank,
        trayWrong: false
      };
    }
    default:
      return {
        completed: false,
        chosen: null,
        wrongChoice: null
      };
  }
}

function ulangMinigameSubbab(idx) {
  const mg = minigameSubbabList[idx];
  if (!mg) return;
  minigameTuntasSet.delete(idx);
  const box = document.getElementById(`minigame-box-${idx}`);
  if (box) box.classList.remove("mg-completed");
  minigameStateMap[idx] = buatStateAwalMinigame(mg);
  updateProgresMinigameToolbar();
  renderMinigameSubbab(idx);
}

function renderMinigameSubbab(idx) {
  const box = document.getElementById(`minigame-box-${idx}`);
  const mg = minigameSubbabList[idx];
  if (!box || !mg) return;

  if (!minigameStateMap[idx]) {
    minigameStateMap[idx] = buatStateAwalMinigame(mg);
  }
  const st = minigameStateMap[idx];
  const meta = META_MINIGAME[mg.tipe_game] || META_MINIGAME.which_one;

  const successBannerHtml = st.completed
    ? `<div class="mg-success-banner"><span>🎉 Mantap! Tantangan sub-bab ini tuntas!</span><span>+100 XP</span></div>`
    : "";

  let bodyHtml = "";

  if (mg.tipe_game === "tap_match") {
    const leftHtml = st.leftItems.map((it, pos) => {
      const isMatched = st.matchedPairs.has(it.pairId);
      const isSelected = st.selectedLeft === pos;
      const isWrong = st.wrongLeft === pos;
      const cls = ["mg-match-card", isMatched ? "matched" : "", isSelected ? "selected" : "", isWrong ? "mg-shake-wrong" : ""].filter(Boolean).join(" ");
      return `<button type="button" class="${cls}" ${isMatched ? "disabled" : ""} onclick="aksiTapMatch(${idx}, 'left', ${pos})"><span>${formatTeksMinigameAman(it.text)}</span>${isMatched ? "<span>✓</span>" : ""}</button>`;
    }).join("");

    const rightHtml = st.rightItems.map((it, pos) => {
      const isMatched = st.matchedPairs.has(it.pairId);
      const isSelected = st.selectedRight === pos;
      const isWrong = st.wrongRight === pos;
      const cls = ["mg-match-card", isMatched ? "matched" : "", isSelected ? "selected" : "", isWrong ? "mg-shake-wrong" : ""].filter(Boolean).join(" ");
      return `<button type="button" class="${cls}" ${isMatched ? "disabled" : ""} onclick="aksiTapMatch(${idx}, 'right', ${pos})"><span>${formatTeksMinigameAman(it.text)}</span>${isMatched ? "<span>✓</span>" : ""}</button>`;
    }).join("");

    bodyHtml = `
      <div class="mg-match-grid">
        <div class="mg-match-col">${leftHtml}</div>
        <div class="mg-match-col">${rightHtml}</div>
      </div>
    `;
  } else if (mg.tipe_game === "step_sequencer") {
    const listHtml = st.cards.map((c, pos) => {
      const isDone = c.stepIdx < st.nextStep;
      const isWrong = st.wrongCardPos === pos;
      const cls = ["mg-seq-card", isDone ? "done" : "", isWrong ? "mg-shake-wrong" : ""].filter(Boolean).join(" ");
      return `<button type="button" class="${cls}" ${isDone ? "disabled" : ""} onclick="aksiStepSequencer(${idx}, ${pos})"><span class="mg-seq-num">${isDone ? c.stepIdx + 1 : "?"}</span><span>${formatTeksMinigameAman(c.text)}</span></button>`;
    }).join("");

    bodyHtml = `<div class="mg-seq-list">${listHtml}</div>`;
  } else if (mg.tipe_game === "bucket_sorter") {
    const total = st.deck.length;
    const currentCard = st.deck[st.cursor];
    const cardText = st.completed
      ? "Semua kartu berhasil dipilah dengan tepat!"
      : formatTeksMinigameAman(currentCard?.teks || "");
    const cardCls = ["mg-bucket-card", st.cardStatus === "ok" || st.completed ? "card-ok" : "", st.cardStatus === "wrong" ? "mg-shake-wrong" : ""].filter(Boolean).join(" ");
    const btnACls = ["mg-bucket-btn cat-a", st.wrongBtn === "A" ? "mg-shake-wrong" : ""].filter(Boolean).join(" ");
    const btnBCls = ["mg-bucket-btn cat-b", st.wrongBtn === "B" ? "mg-shake-wrong" : ""].filter(Boolean).join(" ");

    bodyHtml = `
      <div class="mg-bucket-wrap">
        <div class="mg-bucket-meta">
          <span>Kartu ${Math.min(st.cursor + 1, total)} dari ${total}</span>
          <span>${st.cursor} / ${total} Terpilah</span>
        </div>
        <div class="${cardCls}">${cardText}</div>
        <div class="mg-bucket-btns">
          <button type="button" class="${btnACls}" ${st.completed ? "disabled" : ""} onclick="aksiBucketSorter(${idx}, 'A')">📥 ${formatTeksMinigameAman(mg.kategori_a)}</button>
          <button type="button" class="${btnBCls}" ${st.completed ? "disabled" : ""} onclick="aksiBucketSorter(${idx}, 'B')">📤 ${formatTeksMinigameAman(mg.kategori_b)}</button>
        </div>
      </div>
    `;
  } else if (mg.tipe_game === "fill_blanks") {
    let slotCounter = 0;
    const sentenceHtml = formatTeksMinigameAman(mg.kalimat_template).replace(/___/g, () => {
      const sIdx = slotCounter++;
      const filled = st.slots[sIdx];
      const isWrong = st.wrongSlots.has(sIdx);
      const cls = [
        "mg-blank-slot",
        filled ? "filled" : "",
        st.completed ? "slot-correct" : "",
        isWrong ? "mg-shake-wrong" : ""
      ].filter(Boolean).join(" ");
      const label = filled ? formatTeksMinigameAman(filled.text) : `Slot ${sIdx + 1}`;
      return `<button type="button" class="${cls}" ${st.completed ? "disabled" : ""} onclick="aksiKosongkanSlotBlanks(${idx}, ${sIdx})">${label}</button>`;
    });

    const usedChipIds = new Set(st.slots.filter(Boolean).map(s => s.chipId));
    const chipsHtml = st.pool.map(ch => {
      const isUsed = usedChipIds.has(ch.chipId);
      const cls = ["mg-word-chip", isUsed ? "used" : ""].filter(Boolean).join(" ");
      return `<button type="button" class="${cls}" ${isUsed || st.completed ? "disabled" : ""} onclick="aksiFillBlanks(${idx}, '${ch.chipId}')">${formatTeksMinigameAman(ch.text)}</button>`;
    }).join("");

    bodyHtml = `
      <div class="mg-blanks-sentence">${sentenceHtml}</div>
      <div class="mg-chips-pool">${chipsHtml}</div>
    `;
  } else if (mg.tipe_game === "spot_hoax") {
    const itemsHtml = st.items.map(it => {
      const isHoaxFound = st.completed && it.hoaks;
      const isWrong = st.wrongItemId === it.id;
      const cls = [
        "mg-seq-card",
        isHoaxFound ? "mg-shake-wrong" : "",
        isWrong ? "done" : ""
      ].filter(Boolean).join(" ");
      return `<button type="button" class="${cls}" ${st.completed ? "disabled" : ""} onclick="aksiSpotHoax(${idx}, ${it.id})"><span>${isHoaxFound ? "🚨" : "🔍"}</span><span>${formatTeksMinigameAman(it.teks)}</span></button>`;
    }).join("");

    const expHtml = st.completed && mg.penjelasan_hoaks
      ? `<div style="margin-top:8px;padding:9px 12px;border-radius:9px;background:var(--blue-soft);border:1px solid var(--blue-border);font-size:12.5px;color:var(--text-main);"><strong>Fakta Sebenarnya:</strong> ${formatTeksMinigameAman(mg.penjelasan_hoaks)}</div>`
      : "";

    bodyHtml = `<div class="mg-seq-list">${itemsHtml}</div>${expHtml}`;
  } else if (mg.tipe_game === "formula_builder") {
    const assembledHtml = st.assembled.length > 0
      ? st.assembled.map((tok, pos) =>
          `<button type="button" class="mg-word-chip" style="border-color:var(--blue-primary);background:var(--blue-soft);color:var(--blue-primary);" ${st.completed ? "disabled" : ""} onclick="aksiHapusBlokBuilder(${idx}, ${pos})">${formatTeksMinigameAman(tok.text)}</button>`
        ).join("")
      : `<span style="font-size:12.5px;color:var(--text-muted);font-weight:600;">Ketuk blok di bawah untuk menyusun...</span>`;

    const usedTokenIds = new Set(st.assembled.map(t => t.tokenId));
    const bankHtml = st.bank.map(tok => {
      const isUsed = usedTokenIds.has(tok.tokenId);
      const cls = ["mg-word-chip", isUsed ? "used" : ""].filter(Boolean).join(" ");
      return `<button type="button" class="${cls}" ${isUsed || st.completed ? "disabled" : ""} onclick="aksiFormulaBuilder(${idx}, '${tok.tokenId}')">${formatTeksMinigameAman(tok.text)}</button>`;
    }).join("");

    const trayStyle = st.completed
      ? "min-height:46px;padding:10px;border-radius:11px;border:1.5px solid var(--green-text);background:var(--green-soft);display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;"
      : "min-height:46px;padding:10px;border-radius:11px;border:1.5px dashed var(--blue-border);background:var(--bg-card);display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;";

    bodyHtml = `
      <div style="font-size:12.5px;font-weight:800;color:var(--text-main);margin-bottom:6px;">${formatTeksMinigameAman(mg.label_target || "Susun urutan yang tepat:")}</div>
      <div class="${st.trayWrong ? "mg-shake-wrong" : ""}" style="${trayStyle}">${assembledHtml}</div>
      <div class="mg-chips-pool">${bankHtml}</div>
    `;
  } else {
    const clsA = [
      "mg-seq-card",
      st.completed && mg.jawaban_benar === "A" ? "done" : "",
      st.wrongChoice === "A" ? "mg-shake-wrong" : ""
    ].filter(Boolean).join(" ");
    const clsB = [
      "mg-seq-card",
      st.completed && mg.jawaban_benar === "B" ? "done" : "",
      st.wrongChoice === "B" ? "mg-shake-wrong" : ""
    ].filter(Boolean).join(" ");

    const expWhichHtml = st.completed && mg.penjelasan
      ? `<div style="margin-top:8px;padding:9px 12px;border-radius:9px;background:var(--blue-soft);border:1px solid var(--blue-border);font-size:12.5px;color:var(--text-main);">${formatTeksMinigameAman(mg.penjelasan)}</div>`
      : "";

    bodyHtml = `
      <div style="font-size:13.5px;font-weight:800;color:var(--text-main);margin-bottom:8px;">${formatTeksMinigameAman(mg.pertanyaan)}</div>
      <div style="display:grid;grid-template-columns:1fr;gap:8px;">
        <button type="button" class="${clsA}" ${st.completed ? "disabled" : ""} onclick="aksiWhichOne(${idx}, 'A')"><span class="mg-seq-num">A</span><span>${formatTeksMinigameAman(mg.opsi_a)}</span></button>
        <button type="button" class="${clsB}" ${st.completed ? "disabled" : ""} onclick="aksiWhichOne(${idx}, 'B')"><span class="mg-seq-num">B</span><span>${formatTeksMinigameAman(mg.opsi_b)}</span></button>
      </div>
      ${expWhichHtml}
    `;
  }

  box.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
      <span style="font-size:12px;font-weight:800;color:var(--blue-primary);">${meta.ikon} ${meta.judul}</span>
      <button type="button" class="mg-btn-reset" onclick="ulangMinigameSubbab(${idx})">↻ Ulang</button>
    </div>
    <p style="font-size:12.5px;color:var(--text-muted);margin-bottom:10px;">${formatTeksMinigameAman(mg.instruksi)}</p>
    ${successBannerHtml}
    ${bodyHtml}
  `;

  renderKaTeXSafe(box);
}

function aksiTapMatch(idx, side, pos) {
  const mg = minigameSubbabList[idx];
  const st = minigameStateMap[idx];
  if (!mg || !st || st.completed || st.wrongLeft !== null || st.wrongRight !== null) return;

  if (side === "left") {
    const item = st.leftItems[pos];
    if (!item || st.matchedPairs.has(item.pairId)) return;
    st.selectedLeft = (st.selectedLeft === pos) ? null : pos;
  } else {
    const item = st.rightItems[pos];
    if (!item || st.matchedPairs.has(item.pairId)) return;
    st.selectedRight = (st.selectedRight === pos) ? null : pos;
  }

  if (st.selectedLeft !== null && st.selectedRight !== null) {
    const lItem = st.leftItems[st.selectedLeft];
    const rItem = st.rightItems[st.selectedRight];
    if (lItem && rItem && lItem.pairId === rItem.pairId) {
      st.matchedPairs.add(lItem.pairId);
      st.selectedLeft = null;
      st.selectedRight = null;
      if (st.matchedPairs.size >= mg.pasangan.length) {
        st.completed = true;
        tandaiMinigameTuntas(idx);
      }
      renderMinigameSubbab(idx);
    } else {
      st.wrongLeft = st.selectedLeft;
      st.wrongRight = st.selectedRight;
      st.selectedLeft = null;
      st.selectedRight = null;
      renderMinigameSubbab(idx);
      setTimeout(() => {
        st.wrongLeft = null;
        st.wrongRight = null;
        renderMinigameSubbab(idx);
      }, 450);
    }
    return;
  }

  renderMinigameSubbab(idx);
}

function aksiStepSequencer(idx, pos) {
  const mg = minigameSubbabList[idx];
  const st = minigameStateMap[idx];
  if (!mg || !st || st.completed || st.wrongCardPos !== null) return;

  const card = st.cards[pos];
  if (!card || card.stepIdx < st.nextStep) return;

  if (card.stepIdx === st.nextStep) {
    st.nextStep += 1;
    if (st.nextStep >= mg.langkah.length) {
      st.completed = true;
      tandaiMinigameTuntas(idx);
    }
    renderMinigameSubbab(idx);
  } else {
    st.wrongCardPos = pos;
    renderMinigameSubbab(idx);
    setTimeout(() => {
      st.wrongCardPos = null;
      renderMinigameSubbab(idx);
    }, 450);
  }
}

function aksiBucketSorter(idx, kategoriDipilih) {
  const mg = minigameSubbabList[idx];
  const st = minigameStateMap[idx];
  if (!mg || !st || st.completed || st.wrongBtn !== null) return;

  const activeCard = st.deck[st.cursor];
  if (!activeCard) return;

  if (activeCard.kategori === kategoriDipilih) {
    st.cursor += 1;
    st.cardStatus = "ok";
    if (st.cursor >= st.deck.length) {
      st.completed = true;
      tandaiMinigameTuntas(idx);
      renderMinigameSubbab(idx);
    } else {
      renderMinigameSubbab(idx);
      setTimeout(() => {
        st.cardStatus = "idle";
        renderMinigameSubbab(idx);
      }, 280);
    }
  } else {
    st.cardStatus = "wrong";
    st.wrongBtn = kategoriDipilih;
    renderMinigameSubbab(idx);
    setTimeout(() => {
      st.cardStatus = "idle";
      st.wrongBtn = null;
      renderMinigameSubbab(idx);
    }, 450);
  }
}

function aksiFillBlanks(idx, chipId) {
  const mg = minigameSubbabList[idx];
  const st = minigameStateMap[idx];
  if (!mg || !st || st.completed) return;

  const chip = st.pool.find(c => c.chipId === chipId);
  if (!chip) return;
  if (st.slots.some(s => s && s.chipId === chipId)) return;

  const emptySlotIdx = st.slots.findIndex(s => s === null);
  if (emptySlotIdx === -1) return;

  st.slots[emptySlotIdx] = chip;
  st.wrongSlots.delete(emptySlotIdx);

  if (st.slots.every(s => s !== null)) {
    const salahIdxList = [];
    st.slots.forEach((s, sIdx) => {
      if (s.text !== mg.jawaban[sIdx]) {
        salahIdxList.push(sIdx);
      }
    });

    if (salahIdxList.length === 0) {
      st.completed = true;
      tandaiMinigameTuntas(idx);
      renderMinigameSubbab(idx);
    } else {
      st.wrongSlots = new Set(salahIdxList);
      renderMinigameSubbab(idx);
      setTimeout(() => {
        salahIdxList.forEach(sIdx => {
          st.slots[sIdx] = null;
        });
        st.wrongSlots.clear();
        renderMinigameSubbab(idx);
      }, 520);
    }
    return;
  }

  renderMinigameSubbab(idx);
}

function aksiKosongkanSlotBlanks(idx, slotIdx) {
  const st = minigameStateMap[idx];
  if (!st || st.completed) return;
  if (slotIdx >= 0 && slotIdx < st.slots.length) {
    st.slots[slotIdx] = null;
    st.wrongSlots.delete(slotIdx);
    renderMinigameSubbab(idx);
  }
}

function aksiSpotHoax(idx, itemId) {
  const mg = minigameSubbabList[idx];
  const st = minigameStateMap[idx];
  if (!mg || !st || st.completed || st.wrongItemId !== null) return;

  const item = st.items.find(it => it.id === itemId);
  if (!item) return;

  if (item.hoaks) {
    st.completed = true;
    tandaiMinigameTuntas(idx);
    renderMinigameSubbab(idx);
  } else {
    st.wrongItemId = itemId;
    renderMinigameSubbab(idx);
    setTimeout(() => {
      st.wrongItemId = null;
      renderMinigameSubbab(idx);
    }, 450);
  }
}

function aksiFormulaBuilder(idx, tokenId) {
  const mg = minigameSubbabList[idx];
  const st = minigameStateMap[idx];
  if (!mg || !st || st.completed || st.trayWrong) return;

  const token = st.bank.find(t => t.tokenId === tokenId);
  if (!token) return;
  if (st.assembled.some(t => t.tokenId === tokenId)) return;

  st.assembled.push(token);

  if (st.assembled.length >= mg.urutan_benar.length) {
    const benarSemua = st.assembled.every((t, i) => t.text === mg.urutan_benar[i]);
    if (benarSemua) {
      st.completed = true;
      tandaiMinigameTuntas(idx);
      renderMinigameSubbab(idx);
    } else {
      st.trayWrong = true;
      renderMinigameSubbab(idx);
      setTimeout(() => {
        st.assembled = st.assembled.filter((t, i) => t.text === mg.urutan_benar[i]);
        st.trayWrong = false;
        renderMinigameSubbab(idx);
      }, 520);
    }
    return;
  }

  renderMinigameSubbab(idx);
}

function aksiHapusBlokBuilder(idx, pos) {
  const st = minigameStateMap[idx];
  if (!st || st.completed || st.trayWrong) return;
  if (pos >= 0 && pos < st.assembled.length) {
    st.assembled.splice(pos, 1);
    renderMinigameSubbab(idx);
  }
}

function aksiWhichOne(idx, pilihan) {
  const mg = minigameSubbabList[idx];
  const st = minigameStateMap[idx];
  if (!mg || !st || st.completed || st.wrongChoice !== null) return;

  if (pilihan === mg.jawaban_benar) {
    st.chosen = pilihan;
    st.completed = true;
    tandaiMinigameTuntas(idx);
    renderMinigameSubbab(idx);
  } else {
    st.wrongChoice = pilihan;
    renderMinigameSubbab(idx);
    setTimeout(() => {
      st.wrongChoice = null;
      renderMinigameSubbab(idx);
    }, 450);
  }
}

// =========================================================
// DEMO FITUR W TIPS & RENDER RUANG BELAJAR UTAMA
// =========================================================
function bukaDemoWTips() {
  const demoMateri = {
    judul: "Strategi Taktis Matematika & IPA UTBK (Demo W Tips)",
    bidang: "Demo W Tips",
    ringkasan_eksekutif: "Halaman demo interaktif untuk menguji komponen W Tips: filter kategori tag, toggle Mode SKS Pra-Ujian, perbandingan Cara Biasa (L) vs W Way, Jembatan Keledai, dan rendering rumus matematika LaTeX.",
    rumus_utama: [
      {
        nama: "Rata-Rata (Mean) Data Berkelompok",
        rumus_latex: "\\bar{x} = \\frac{\\sum (f_i \\cdot x_i)}{\\sum f_i}",
        turunan: "Data Tunggal: $\\bar{x} = \\frac{\\sum x_i}{n}$  |  Rata-rata Sementara: $\\bar{x} = \\bar{x}_s + \\frac{\\sum f_i d_i}{\\sum f_i}$",
        simbol: [
          { simbol: "$\\bar{x}$", arti: "Nilai rata-rata (mean)" },
          { simbol: "$f_i$", arti: "Frekuensi kelas ke-$i$" },
          { simbol: "$x_i$", arti: "Nilai tengah kelas ke-$i$" }
        ],
        kapan_dipakai: "Gunakan untuk menghitung pusat distribusi data dalam tabel distribusi frekuensi."
      },
      {
        nama: "Modus Data Berkelompok",
        rumus_latex: "Mo = T_b + \\left(\\frac{d_1}{d_1 + d_2}\\right) \\cdot p",
        turunan: "Tepi Bawah: $T_b = \\text{Batas Bawah} - 0{,}5$",
        simbol: [
          { simbol: "$T_b$", arti: "Tepi bawah kelas modus" },
          { simbol: "$d_1$", arti: "Selisih frekuensi kelas modus dengan kelas sebelumnya" },
          { simbol: "$d_2$", arti: "Selisih frekuensi kelas modus dengan kelas sesudahnya" },
          { simbol: "$p$", arti: "Panjang interval kelas" }
        ],
        kapan_dipakai: "Gunakan saat mencari nilai yang paling sering muncul pada data berkelompok."
      },
      {
        nama: "Varians & Simpangan Baku Data Kelompok",
        rumus_latex: "s^2 = \\frac{\\sum f_i (x_i - \\bar{x})^2}{\\sum f_i}",
        turunan: "Simpangan Baku: $s = \\sqrt{s^2} = \\sqrt{\\frac{\\sum f_i (x_i - \\bar{x})^2}{\\sum f_i}}$",
        simbol: [
          { simbol: "$s^2$", arti: "Varians (ragam)" },
          { simbol: "$s$", arti: "Simpangan baku (standar deviasi)" },
          { simbol: "$x_i - \\bar{x}$", arti: "Simpangan tiap nilai tengah terhadap mean" }
        ],
        kapan_dipakai: "Gunakan untuk mengukur seberapa jauh penyebaran data terhadap nilai rata-ratanya."
      }
    ],
    definisi_kunci: [
      { istilah: "W Way", definisi: "Pendekatan penyelesaian soal berbasis pola, intuisi visual, dan efisiensi waktu." },
      { istilah: "Mode SKS", definisi: "Filter kilat pra-ujian yang hanya menampilkan #JembatanKeledai dan #AntiJebakan." }
    ],
    bab_materi: [
      {
        subjudul: "Panduan Penggunaan Fitur W Tips & Minigame",
        penjelasan: "Ketuk tab **⚡ W Tips** di bagian atas untuk melihat 6 kartu taktis yang mewakili seluruh kategori tag (`#Shortcut`, `#JembatanKeledai`, `#KonsepInti`, `#AntiJebakan`, `#Analogi`, `#Mindset`).\n\nAktifkan **⚡ Mode SKS (Pra-Ujian)** untuk menyaring kartu hafalan kilat dan jebakan ujian secara instan."
      }
    ],
    w_tips: DUMMY_W_TIPS,
    kuis: [
      {
        tingkat: "MUDAH",
        pertanyaan: "Fungsi utama fitur Mode SKS pada tab W Tips adalah...",
        opsi: [
          "Menyaring kartu kilat #JembatanKeledai dan #AntiJebakan untuk persiapan cepat sebelum ujian",
          "Menghapus seluruh materi lengkap dan soal latihan",
          "Mengubah seluruh rumus matematika menjadi bahasa Inggris",
          "Menutup panel Mini Tutor AI secara permanen",
          "Mengganti jumlah soal latihan menjadi 100 butir"
        ],
        jawaban_benar: 0,
        pembahasan: "Mode SKS dirancang untuk sistem kebut semalam / review cepat pra-ujian dengan menyorot #JembatanKeledai dan #AntiJebakan."
      }
    ]
  };

  sudahDidownload = true;
  tampilkanRuangBelajar(demoMateri);
}

function tampilkanRuangBelajar(rawMateri) {
  if (!rawMateri || typeof rawMateri !== "object") return;
  const data = typeof adaptDualArchitecturePayload === "function"
    ? adaptDualArchitecturePayload(rawMateri)
    : rawMateri;

  materiAktif = data;
  daftarSoal = Array.isArray(data.kuis) ? data.kuis : [];
  indexSoalAktif = 0;
  jawabanUser = {};
  riwayatChatTutor = [];

  // 1. Header & Ringkasan Utama
  const subjEl = document.getElementById("ws-subject");
  const titleEl = document.getElementById("ws-title");
  const sumEl = document.getElementById("exec-summary-content");
  if (subjEl) subjEl.innerText = data.bidang || "Mata Pelajaran";
  if (titleEl) titleEl.innerText = data.judul || "Materi Belajar";
  if (sumEl) {
    renderKontenDenganMath(data.ringkasan_eksekutif || "", sumEl, false);
  }

  // 2. Papan Rumus Utama & Definisi Kunci
  const formulasWrapper = document.getElementById("formulas-showcase-wrapper");
  const listRumus = Array.isArray(data.rumus_utama) ? data.rumus_utama.filter(r => r && (r.nama || r.rumus_latex)) : [];
  if (formulasWrapper) {
    if (listRumus.length > 0) {
      formulasWrapper.innerHTML = `
        <div class="formulas-showcase">
          <div class="formulas-showcase-header">
            <span>📐 Papan Rumus Utama (${listRumus.length})</span>
            <span style="font-size:11.5px;color:var(--text-muted);font-weight:600;">Notasi LaTeX Terverifikasi</span>
          </div>
          ${listRumus.map((r, i) => {
            const cleanLatex = normalisasiLatexAmanWS(r.rumus_latex || "");
            const simbolHtml = Array.isArray(r.simbol) && r.simbol.length > 0
              ? `<div class="formula-symbols-list">${r.simbol.map(s => `<span class="symbol-pill"><strong>${formatInlineMarkdownSafe(s.simbol || "")}</strong>: ${formatInlineMarkdownSafe(s.arti || "")}</span>`).join("")}</div>`
              : "";
            return `
              <div class="formula-card">
                <div class="formula-card-title">${i + 1}. ${formatInlineMarkdownSafe(r.nama || "Rumus")}</div>
                <div class="formula-math-display">$$${cleanLatex}$$</div>
                ${r.turunan ? `<div style="font-size:12.5px;color:#334155;margin-bottom:6px;">${formatInlineMarkdownSafe(r.turunan)}</div>` : ""}
                ${simbolHtml}
                ${r.kapan_dipakai ? `<div class="formula-usage-note">💡 <strong>Kapan dipakai:</strong> ${formatInlineMarkdownSafe(r.kapan_dipakai)}</div>` : ""}
              </div>
            `;
          }).join("")}
        </div>
      `;
      renderKaTeXSafe(formulasWrapper);
    } else {
      formulasWrapper.innerHTML = "";
    }
  }

  const defWrapper = document.getElementById("definitions-wrapper");
  const listDef = Array.isArray(data.definisi_kunci) ? data.definisi_kunci.filter(d => d && (d.istilah || d.definisi)) : [];
  if (defWrapper) {
    if (listDef.length > 0) {
      defWrapper.innerHTML = `
        <div class="definitions-grid">
          ${listDef.map(d => `
            <div class="def-card">
              <div class="def-term">📌 ${formatInlineMarkdownSafe(d.istilah || "")}</div>
              <div class="def-desc">${formatInlineMarkdownSafe(d.definisi || "")}</div>
            </div>
          `).join("")}
        </div>
      `;
      renderKaTeXSafe(defWrapper);
    } else {
      defWrapper.innerHTML = "";
    }
  }

  // 3. Laci Sub-Bab & Minigame Interaktif
  const toolbarWrapper = document.getElementById("chapters-toolbar-wrapper");
  const chaptersEl = document.getElementById("chapters-container");
  chaptersEl.innerHTML = "";

  const daftarBab = Array.isArray(data.bab_materi) ? data.bab_materi : [];
  const rawMinigames = Array.isArray(data.minigame_subbab) ? data.minigame_subbab : [];
  const tipeShuffleBag = bagiTipeMinigameShuffleBag(daftarBab.length);

  minigameSubbabList = daftarBab.map((bab, idx) =>
    validasiDanNormalisasiItemMinigame(rawMinigames[idx], tipeShuffleBag[idx] || "which_one", bab, idx, data)
  );
  data.minigame_subbab = minigameSubbabList;
  minigameTuntasSet = new Set();
  minigameStateMap = {};

  if (daftarBab.length >= 1) {
    const bulkBtnsHtml = daftarBab.length >= 2
      ? `<button type="button" class="btn-drawer-bulk" onclick="aturSemuaLaciSubbab(false)">Buka Semua</button>
         <button type="button" class="btn-drawer-bulk" onclick="aturSemuaLaciSubbab(true)">Tutup Semua</button>`
      : "";
    toolbarWrapper.innerHTML = `
      <div class="chapters-toolbar">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span class="chapters-toolbar-label">📑 Daftar Sub-Bab (${daftarBab.length} bagian)</span>
          <span id="minigame-progress-pill" class="minigame-progress-pill">🎮 Tantangan: 0 / ${daftarBab.length} Tuntas</span>
        </div>
        ${bulkBtnsHtml ? `<div class="chapters-toolbar-actions">${bulkBtnsHtml}</div>` : ""}
      </div>
    `;
  } else {
    toolbarWrapper.innerHTML = "";
  }

  daftarBab.forEach((bab, idx) => {
    const card = document.createElement("div");
    card.className = "chapter-card";
    card.id = `chapter-card-${idx}`;
    const teksBersihBab = typeof bersihkanNoiseDanTag === "function"
      ? bersihkanNoiseDanTag(bab.penjelasan || "")
      : (bab.penjelasan || "");

    card.innerHTML = `
      <button type="button" class="chapter-header-btn" aria-expanded="true" onclick="toggleLaciSubbab(${idx})">
        <div class="chapter-header-left">
          <span class="chapter-num">${idx + 1}</span>
          <div class="chapter-title-wrap">
            <span class="chapter-title-text">${bab.subjudul}</span>
            <span class="chapter-collapsed-hint">✓ Selesai dibaca • Ketuk untuk membuka kembali</span>
          </div>
        </div>
        <span class="chapter-chevron" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </span>
      </button>
      <div class="chapter-drawer-body">
        <div class="chapter-drawer-inner">
          <div class="chapter-drawer-content">
            <div class="chapter-body"></div>
            <div class="subbab-minigame-box" id="minigame-box-${idx}"></div>
            <div class="chapter-drawer-footer">
              <button type="button" class="btn-close-drawer" onclick="tutupLaciDariBawah(${idx})">
                ↑ Selesai & Tutup Sub-Bab Ini
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
    renderKontenDenganMath(teksBersihBab, card.querySelector(".chapter-body"), false);
    chaptersEl.appendChild(card);
    renderMinigameSubbab(idx);
  });
  updateProgresMinigameToolbar();

  // 4. Visual & Animasi Interaktif
  const visualObj = (data.visual_interaktif && Array.isArray(data.visual_interaktif.tahapan) && data.visual_interaktif.tahapan.length > 0)
    ? data.visual_interaktif
    : bangunFallbackVisualDariMateri(data);
  data.visual_interaktif = visualObj;
  mulaiMesinVisual(visualObj, listRumus);

  // 5. Referensi Video YouTube
  const vidContainer = document.getElementById("video-list-container");
  vidContainer.innerHTML = "";
  const daftarVideo = (Array.isArray(data.referensi_youtube) && data.referensi_youtube.length > 0)
    ? data.referensi_youtube
    : [
        {
          judul_topik: `Pembahasan Lengkap: ${data.judul}`,
          fokus_belajar: `Penjelasan konsep dasar, contoh soal, dan latihan UTBK untuk ${data.judul}.`,
          kata_kunci_youtube: `${data.judul} ${data.bidang || ""} pembahasan materi`.trim()
        }
      ];

  daftarVideo.forEach(vid => {
    const queryUrl = vid.url_langsung && /^https?:\/\//i.test(vid.url_langsung)
      ? vid.url_langsung
      : `https://www.youtube.com/results?search_query=${encodeURIComponent(vid.kata_kunci_youtube || vid.judul_topik)}`;
    const card = document.createElement("div");
    card.className = "video-card";
    card.innerHTML = `
      <div class="video-info">
        <h4>${vid.judul_topik}</h4>
        <p>${vid.fokus_belajar || "Klik tombol di samping untuk mencari video penjelasan di YouTube."}</p>
      </div>
      <a href="${queryUrl}" target="_blank" rel="noopener noreferrer" class="btn-yt-watch">
        ▶ Tonton di YouTube
      </a>
    `;
    vidContainer.appendChild(card);
  });

  // 6. W Tips (Tab Utama + Panel Samping)
  const normalizedWTips = normalisasiDaftarWTips(data.w_tips, data.judul);
  wTipsAktifList = normalizedWTips.length > 0
    ? normalizedWTips
    : konversiTipsLamaKeWTips(data);
  data.w_tips = wTipsAktifList;

  wTipFilterTag = "#Semua";
  wTipModeSKS = false;
  const sksBtnReset = document.getElementById("btn-toggle-sks");
  if (sksBtnReset) {
    sksBtnReset.classList.remove("active");
    sksBtnReset.setAttribute("aria-pressed", "false");
  }
  const sksBannerReset = document.getElementById("sks-active-banner");
  if (sksBannerReset) sksBannerReset.classList.add("hidden");
  document.querySelectorAll(".wtip-filter-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.tag === "#Semua");
  });
  renderWTipsWorkspace();

  const tipsEl = document.getElementById("tips-container");
  tipsEl.innerHTML = "";
  wTipsAktifList.forEach(wt => {
    const item = document.createElement("div");
    item.className = "tip-item";
    const ringkas = wt.w_way || wt.mnemonic_story || wt.explanation || "";
    item.innerHTML = `<strong>${wt.tag} • ${formatInlineMarkdownSafe(wt.hook_title)}</strong><span>${formatInlineMarkdownSafe(ringkas)}</span>`;
    tipsEl.appendChild(item);
  });
  renderKaTeXSafe(tipsEl);
  renderKaTeXSafe(chaptersEl);

  // 7. Mini Tutor AI & Arena Kuis
  document.getElementById("tutor-chat-box").innerHTML = `
    <div class="tutor-msg ai">
      Halo! Materi <strong>${data.judul}</strong> sudah siap. Ada bagian yang ingin ditanyakan atau dijelaskan lebih sederhana?
    </div>
  `;

  renderKuis();

  document.getElementById("landing-view").classList.add("hidden");
  document.getElementById("workspace-view").classList.remove("hidden");
  bukaTab("tab-intisari", document.querySelector(".ws-tab-btn"));
  window.scrollTo(0, 0);
}

// =========================================================
// NAVIGASI TAB & LACI SUB-BAB
// =========================================================
function bukaTab(tabId, btnEl) {
  document.querySelectorAll(".tab-pane").forEach(p => p.classList.add("hidden"));
  document.querySelectorAll(".ws-tab-btn").forEach(b => b.classList.remove("active"));
  const targetPane = document.getElementById(tabId);
  if (targetPane) targetPane.classList.remove("hidden");
  if (btnEl) btnEl.classList.add("active");

  if (tabId === "tab-wtips") {
    renderWTipsWorkspace();
  }
  if (tabId === "tab-animasi" && visualDataAktif) {
    renderPanelDetailVisual();
  }
}

function toggleLaciSubbab(idx) {
  const card = document.getElementById(`chapter-card-${idx}`);
  if (!card) return;
  const akanDitutup = !card.classList.contains("collapsed");
  card.classList.toggle("collapsed", akanDitutup);
  const btn = card.querySelector(".chapter-header-btn");
  if (btn) btn.setAttribute("aria-expanded", String(!akanDitutup));
}

function tutupLaciDariBawah(idx) {
  const card = document.getElementById(`chapter-card-${idx}`);
  if (!card) return;
  card.classList.add("collapsed");
  const btn = card.querySelector(".chapter-header-btn");
  if (btn) btn.setAttribute("aria-expanded", "false");
  setTimeout(() => {
    card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, 120);
}

function aturSemuaLaciSubbab(tutupSemua) {
  document.querySelectorAll(".chapter-card").forEach(card => {
    card.classList.toggle("collapsed", tutupSemua);
    const btn = card.querySelector(".chapter-header-btn");
    if (btn) btn.setAttribute("aria-expanded", String(!tutupSemua));
  });
}

function kembaliKeBeranda() {
  hentikanMesinVisual();
  hapusDraftAktif();
  materiAktif = null;
  document.getElementById("workspace-view").classList.add("hidden");
  document.getElementById("landing-view").classList.remove("hidden");
  if (typeof renderRiwayatTerakhir === "function") {
    renderRiwayatTerakhir();
  }
  window.scrollTo(0, 0);
}

// =========================================================
// FITUR SIMPAN / DOWNLOAD HASIL BELAJAR (HTML & PDF PRINT)
// =========================================================
function konfirmasiKeluarMateri(tujuan) {
  aksiSetelahModal = tujuan;
  if (sudahDidownload || !materiAktif) {
    eksekusiAksiKeluar();
    return;
  }
  bukaModalDownload(true);
}

function bukaModalDownload(sedangKeluar) {
  const titleEl = document.getElementById("modal-title-text");
  const descEl = document.getElementById("modal-desc-text");
  const skipBtn = document.getElementById("modal-btn-skip");

  if (sedangKeluar) {
    titleEl.innerText = "💾 Simpan Hasil Belajar?";
    descEl.innerText = "Unduh ringkasan materi dan soal latihan sesi ini agar tetap bisa dibuka kapan saja tanpa internet.";
    skipBtn.classList.remove("hidden");
  } else {
    aksiSetelahModal = null;
    titleEl.innerText = "💾 Unduh Hasil Belajar";
    descEl.innerText = "Pilih format penyimpanan hasil belajar di bawah ini.";
    skipBtn.classList.add("hidden");
  }
  document.getElementById("download-modal").classList.remove("hidden");
}

function tutupModalDownload() {
  document.getElementById("download-modal").classList.add("hidden");
  aksiSetelahModal = null;
}

function lanjutKeluarTanpaSimpan() {
  sudahDidownload = true;
  document.getElementById("download-modal").classList.add("hidden");
  eksekusiAksiKeluar();
}

function eksekusiAksiKeluar() {
  const tujuan = aksiSetelahModal;
  aksiSetelahModal = null;
  if (tujuan === "beranda") {
    kembaliKeBeranda();
  } else if (tujuan === "tutup") {
    hentikanMesinVisual();
    hapusDraftAktif();
    materiAktif = null;
    window.close();
    kembaliKeBeranda();
  }
}

function bangunDokumenOfflineHTML(d, autoPrint = false) {
  const rumusHtml = (d.rumus_utama || []).map((r, idx) => `
    <div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:12px;padding:14px;margin-bottom:10px;">
      <div style="font-weight:800;color:#1D4ED8;margin-bottom:6px;">${idx + 1}. ${r.nama}</div>
      <div style="background:#FFFFFF;padding:10px;border-radius:8px;text-align:center;font-weight:700;">$$${normalisasiLatexAmanWS(r.rumus_latex || "")}$$</div>
      ${r.kapan_dipakai ? `<p style="margin:8px 0 0;font-size:13px;color:#334155;"><strong>Kapan dipakai:</strong> ${r.kapan_dipakai}</p>` : ""}
    </div>
  `).join("");

  const definisiHtml = (d.definisi_kunci || []).map(item => `
    <div style="background:#F8FAFC;border:1px solid #BFDBFE;border-radius:10px;padding:12px;margin-bottom:8px;">
      <strong style="color:#2563EB;">${item.istilah}</strong>
      <p style="margin:4px 0 0;color:#1E293B;font-size:14px;">${item.definisi}</p>
    </div>
  `).join("");

  const babHtml = (d.bab_materi || []).map((bab, i) => `
    <details open style="background:#FFFFFF;border:1px solid #E6E0D6;border-radius:14px;padding:14px 18px;margin-bottom:12px;">
      <summary style="font-weight:800;font-size:16px;color:#1E293B;cursor:pointer;list-style:none;">
        <span style="display:inline-block;background:#FFF7ED;color:#F97316;padding:2px 8px;border-radius:6px;margin-right:8px;font-size:13px;">${i + 1}</span>
        ${bab.subjudul}
      </summary>
      <div style="line-height:1.68;color:#1E293B;margin-top:12px;padding-top:10px;border-top:1px solid #F3EFEA;">${window.marked ? marked.parse(bab.penjelasan || "") : (bab.penjelasan || "")}</div>
    </details>
  `).join("");

  const wTipsListExport = (wTipsAktifList && wTipsAktifList.length > 0) ? wTipsAktifList : (d.w_tips || []);
  const tipsHtml = wTipsListExport.map(wt => `
    <div style="background:#FFFFFF;border:1px solid #FED7AA;border-radius:12px;padding:12px 14px;margin-bottom:10px;">
      <div style="font-size:11.5px;font-weight:800;color:#EA580C;margin-bottom:4px;">${wt.tag || "#WTips"} • ${wt.time_saved || ""}</div>
      <div style="font-weight:800;color:#1E293B;margin-bottom:6px;">${wt.hook_title || wt.judul_tip || ""}</div>
      ${wt.explanation ? `<p style="margin:0 0 6px;font-size:13.5px;">${wt.explanation}</p>` : ""}
      ${wt.l_way && wt.w_way ? `<div style="font-size:13px;background:#FFF7ED;padding:8px 10px;border-radius:8px;"><div><strong>✕ Cara Biasa:</strong> ${wt.l_way}</div><div style="margin-top:4px;color:#065F46;"><strong>⚡ W Way:</strong> ${wt.w_way}</div></div>` : ""}
    </div>
  `).join("");

  const kuisHtml = (d.kuis || []).map((q, idx) => {
    const huruf = ["A", "B", "C", "D", "E"];
    const opsiStr = (q.opsi || []).map((op, oIdx) =>
      `<div style="padding:4px 0;${oIdx === q.jawaban_benar ? "color:#059669;font-weight:700;" : ""}">${huruf[oIdx] || oIdx + 1}. ${op} ${oIdx === q.jawaban_benar ? "✅" : ""}</div>`
    ).join("");
    return `
      <div style="background:#FFFFFF;border:1px solid #E6E0D6;border-radius:12px;padding:14px;margin-bottom:10px;">
        <div style="font-size:11px;font-weight:700;color:#2563EB;margin-bottom:4px;">SOAL ${idx + 1} • ${q.tingkat || "UMUM"}</div>
        <div style="font-weight:700;margin-bottom:8px;">${q.pertanyaan}</div>
        ${opsiStr}
        <div style="margin-top:8px;background:#EFF6FF;padding:8px 12px;border-radius:8px;font-size:13px;"><strong>Pembahasan:</strong> ${q.pembahasan || ""}</div>
      </div>
    `;
  }).join("");

  const autoPrintScript = autoPrint
    ? `setTimeout(function(){ window.print(); }, 650);`
    : "";

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${d.judul} — Webbel</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css">
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"><\/script>
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js" onload="renderMathInElement(document.body,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}],throwOnError:false});${autoPrintScript}"><\/script>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; background: #FAF8F5; color: #1E293B; max-width: 820px; margin: 0 auto; padding: 18px 14px 44px; line-height: 1.65; }
  .header { background: linear-gradient(135deg, #2563EB, #1E40AF); color: white; padding: 20px; border-radius: 16px; margin-bottom: 20px; }
  .badge { display: inline-block; background: #F97316; color: white; padding: 3px 10px; border-radius: 99px; font-size: 12px; font-weight: 700; margin-bottom: 8px; }
  h1 { margin: 0 0 8px; font-size: 21px; }
  h2 { color: #2563EB; border-bottom: 2px solid #BFDBFE; padding-bottom: 6px; margin-top: 26px; font-size: 17px; }
  blockquote { margin: 10px 0; padding: 10px 14px; background: #FFFDF9; border-left: 3.5px solid #F97316; border-radius: 0 8px 8px 0; }
  @media print { body { background: #FFFFFF; max-width: 100%; } }
</style>
</head>
<body>
  <div class="header">
    <span class="badge">${d.bidang || "Materi Belajar"} • Webbel</span>
    <h1>${d.judul}</h1>
    <div style="margin:0;opacity:0.95;font-size:14px;">${d.ringkasan_eksekutif || ""}</div>
  </div>
  ${rumusHtml ? `<h2>📐 Papan Rumus Utama</h2>${rumusHtml}` : ""}
  ${definisiHtml ? `<h2>📌 Istilah & Konsep Penting</h2>${definisiHtml}` : ""}
  <h2>📖 Materi Lengkap</h2>
  ${babHtml}
  ${tipsHtml ? `<h2>⚡ W Tips & Strategi Taktis</h2>${tipsHtml}` : ""}
  ${kuisHtml ? `<h2>🎯 Latihan Soal & Pembahasan (${(d.kuis || []).length} Soal)</h2>${kuisHtml}` : ""}
</body>
</html>`;
}

function downloadHasilHTML() {
  if (!materiAktif) return;
  const d = materiAktif;
  const namaFileAman = (d.judul || "Materi-Webbel").replace(/[^a-zA-Z0-9-_\s]/g, "").trim().replace(/\s+/g, "_") + ".html";
  const fileOfflineHTML = bangunDokumenOfflineHTML(d, false);

  const blob = new Blob([fileOfflineHTML], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = namaFileAman;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  sudahDidownload = true;
  document.getElementById("download-modal").classList.add("hidden");
  if (aksiSetelahModal) eksekusiAksiKeluar();
}

function downloadHasilPDF() {
  if (!materiAktif) return;
  const filePrintHTML = bangunDokumenOfflineHTML(materiAktif, true);
  const winPrint = window.open("", "_blank");
  if (winPrint) {
    winPrint.document.open();
    winPrint.document.write(filePrintHTML);
    winPrint.document.close();
  } else {
    window.print();
  }

  sudahDidownload = true;
  document.getElementById("download-modal").classList.add("hidden");
  if (aksiSetelahModal) eksekusiAksiKeluar();
}

// =========================================================
// VISUALISASI RUMUS & PETA KONSEP INTERAKTIF (CANVAS 2D)
// =========================================================
function setupCanvasInteraction() {
  const canvas = document.getElementById("visual-concept-canvas");
  if (!canvas || canvas.dataset.interactReady === "1") return;
  canvas.dataset.interactReady = "1";
  canvas.style.cursor = "pointer";

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    if (visualModeAktif === "konsep") {
      for (let i = 0; i < visualNodeCoords.length; i++) {
        const pt = visualNodeCoords[i];
        const dist = Math.hypot(clickX - pt.x, clickY - pt.y);
        if (dist <= pt.r + 12) {
          pilihTahapVisual(i);
          return;
        }
      }
    } else if (visualModeAktif === "rumus" && visualRumusList.length > 1) {
      geserTahapVisual(1);
    }
  });
}

function bangunFallbackVisualDariMateri(dataMateri) {
  const babList = Array.isArray(dataMateri?.bab_materi) ? dataMateri.bab_materi : [];
  const tahapan = babList.length > 0
    ? babList.slice(0, 6).map((b, i) => ({
        label_pendek: String(b.subjudul || `Tahap ${i + 1}`).slice(0, 18),
        judul: b.subjudul || `Tahap ${i + 1}`,
        penjelasan: String(b.penjelasan || "").split("\n").filter(Boolean)[0] || `Pembahasan inti pada ${b.subjudul}.`,
        contoh: ""
      }))
    : [
        {
          label_pendek: "Konsep Inti",
          judul: dataMateri?.judul || "Konsep Utama",
          penjelasan: dataMateri?.ringkasan_eksekutif || "Memahami konsep dasar secara bertahap.",
          contoh: ""
        }
      ];

  return {
    judul_visual: `Alur Konsep: ${dataMateri?.judul || "Materi Pelajaran"}`,
    subjudul_visual: "Ketuk titik tahapan pada kanvas atau gunakan tombol navigasi untuk mempelajari alurnya.",
    tahapan
  };
}

async function buatDataVisualInteraktif(dataMateri, konteksAkademik) {
  const promptVisual = `Susun alur visualisasi konsep interaktif (4 hingga 6 tahapan berurutan) untuk materi "${dataMateri.judul}" (${dataMateri.bidang || "Umum"}).

Konteks Materi:
"""
${String(konteksAkademik || "").slice(0, 9000)}
"""

Keluarkan HANYA JSON Object valid tanpa teks lain:
{
  "judul_visual": "Judul Peta Konsep",
  "subjudul_visual": "Deskripsi singkat 1 kalimat",
  "tahapan": [
    {
      "label_pendek": "Label 1-2 kata",
      "judul": "Judul Tahapan Lengkap",
      "penjelasan": "Penjelasan ringkas 1-2 kalimat",
      "contoh": "Contoh konkret atau rumus singkat (opsional)"
    }
  ]
}`;

  try {
    const raw = await panggilLiteLLM("tier-menengah", [{ role: "user", content: promptVisual }], 0.25, false, 3072);
    const parsed = await ekstrakJSONDenganAutoRepair(raw);
    if (parsed && Array.isArray(parsed.tahapan) && parsed.tahapan.length > 0) {
      return parsed;
    }
  } catch (e) {
    console.warn("Fallback peta konsep dari sub-bab materi:", e);
  }
  return bangunFallbackVisualDariMateri(dataMateri);
}

function getDaftarItemVisualAktif() {
  if (visualModeAktif === "rumus" && visualRumusList.length > 0) {
    return visualRumusList;
  }
  return visualDataAktif?.tahapan || [];
}

function ubahModeVisual(mode, btnEl) {
  if (mode === "rumus" && visualRumusList.length === 0) return;
  visualModeAktif = mode;
  visualIndexAktif = 0;

  document.querySelectorAll(".visual-mode-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.vmode === mode);
  });
  if (btnEl) btnEl.classList.add("active");

  renderPanelDetailVisual();
  resetTimerAutoplayVisual();
}

function hentikanMesinVisual() {
  if (visualAnimFrameId) {
    cancelAnimationFrame(visualAnimFrameId);
    visualAnimFrameId = null;
  }
  if (visualAutoTimerId) {
    clearInterval(visualAutoTimerId);
    visualAutoTimerId = null;
  }
}

function resetTimerAutoplayVisual() {
  if (visualAutoTimerId) clearInterval(visualAutoTimerId);
  const list = getDaftarItemVisualAktif();
  if (!visualAutoplay || list.length <= 1) return;
  visualAutoTimerId = setInterval(() => {
    const tabAnimasi = document.getElementById("tab-animasi");
    if (!visualAutoplay || !tabAnimasi || tabAnimasi.classList.contains("hidden")) return;
    const currList = getDaftarItemVisualAktif();
    if (currList.length === 0) return;
    visualIndexAktif = (visualIndexAktif + 1) % currList.length;
    renderPanelDetailVisual();
  }, 4800);
}

function toggleAutoplayVisual() {
  visualAutoplay = !visualAutoplay;
  const btn = document.getElementById("btn-visual-autoplay");
  if (btn) {
    btn.innerText = visualAutoplay ? "⏸ Jeda Otomatis" : "▶ Putar Otomatis";
  }
  if (visualAutoplay) {
    resetTimerAutoplayVisual();
  } else if (visualAutoTimerId) {
    clearInterval(visualAutoTimerId);
  }
}

function geserTahapVisual(arah) {
  const list = getDaftarItemVisualAktif();
  if (list.length === 0) return;
  visualIndexAktif = (visualIndexAktif + arah + list.length) % list.length;
  renderPanelDetailVisual();
  resetTimerAutoplayVisual();
}

function pilihTahapVisual(idx) {
  visualIndexAktif = idx;
  renderPanelDetailVisual();
  resetTimerAutoplayVisual();
}

function gambarRoundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function renderPanelDetailVisual() {
  const list = getDaftarItemVisualAktif();
  if (list.length === 0) return;
  if (visualIndexAktif >= list.length) visualIndexAktif = 0;

  const spotlightBox = document.getElementById("visual-formula-spotlight");
  const spotlightLabel = document.getElementById("visual-formula-spotlight-label");
  const spotlightMath = document.getElementById("visual-formula-spotlight-math");
  const exEl = document.getElementById("visual-detail-example");
  const pillsEl = document.getElementById("visual-step-pills");

  if (visualModeAktif === "rumus" && visualRumusList.length > 0) {
    const r = visualRumusList[visualIndexAktif];
    document.getElementById("visual-step-counter").innerText = `Rumus ${visualIndexAktif + 1} / ${list.length}`;
    document.getElementById("visual-detail-badge").innerText = `📐 RUMUS ${visualIndexAktif + 1} DARI ${list.length}`;
    document.getElementById("visual-detail-title").innerText = r.nama;

    if (spotlightBox && spotlightMath && spotlightLabel) {
      const cleanLatex = normalisasiLatexAmanWS(r.rumus_latex || "");
      spotlightBox.classList.remove("hidden");
      spotlightLabel.innerText = `📐 VISUALISASI RUMUS • ${String(r.nama || "").toUpperCase()}`;
      spotlightMath.innerHTML = `$$${cleanLatex}$$`;
      renderKaTeXSafe(spotlightBox);
    }

    const simbolDesc = (r.simbol && r.simbol.length > 0)
      ? r.simbol.map(s => s.simbol ? `${s.simbol}: ${s.arti}` : s.arti).join(" • ")
      : r.kapan_dipakai;
    renderKontenDenganMath(simbolDesc || r.kapan_dipakai || "", document.getElementById("visual-detail-desc"), false);

    if (r.turunan || r.kapan_dipakai) {
      exEl.classList.remove("hidden");
      const isiEx = r.turunan
        ? `<strong>Variasi / Turunan:</strong> ${r.turunan}<br><strong>Kapan Dipakai:</strong> ${r.kapan_dipakai}`
        : `<strong>Kapan Dipakai:</strong> ${r.kapan_dipakai}`;
      renderKontenDenganMath(isiEx, exEl, false);
    } else {
      exEl.classList.add("hidden");
    }

    pillsEl.innerHTML = "";
    list.forEach((itemR, idx) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "v-step-pill" + (idx === visualIndexAktif ? " active" : "");
      b.innerText = `${idx + 1}. ${String(itemR.nama || "").slice(0, 22)}`;
      b.onclick = () => pilihTahapVisual(idx);
      pillsEl.appendChild(b);
    });
    return;
  }

  if (spotlightBox) spotlightBox.classList.add("hidden");

  const item = list[visualIndexAktif];
  document.getElementById("visual-step-counter").innerText = `Tahap ${visualIndexAktif + 1} / ${list.length}`;
  document.getElementById("visual-detail-badge").innerText = `🗺️ KONSEP ${visualIndexAktif + 1} DARI ${list.length}`;
  document.getElementById("visual-detail-title").innerText = item.judul || item.label_pendek || `Tahap ${visualIndexAktif + 1}`;
  renderKontenDenganMath(item.penjelasan || "", document.getElementById("visual-detail-desc"), false);

  if (item.contoh) {
    exEl.classList.remove("hidden");
    renderKontenDenganMath(`<strong>Contoh / Rumus Terkait:</strong> ${item.contoh}`, exEl, false);
  } else {
    exEl.classList.add("hidden");
  }

  pillsEl.innerHTML = "";
  list.forEach((stepItem, idx) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "v-step-pill" + (idx === visualIndexAktif ? " active" : "");
    b.innerText = `${idx + 1}. ${(stepItem.label_pendek || stepItem.judul || `Tahap ${idx + 1}`).slice(0, 22)}`;
    b.onclick = () => pilihTahapVisual(idx);
    pillsEl.appendChild(b);
  });
}

function mulaiMesinVisual(visualData, rumusList = []) {
  hentikanMesinVisual();
  setupCanvasInteraction();

  visualDataAktif = visualData;
  visualRumusList = Array.isArray(rumusList) ? rumusList.filter(r => r && r.rumus_latex) : [];
  visualModeAktif = visualRumusList.length > 0 ? "rumus" : "konsep";
  visualIndexAktif = 0;

  const titleEl = document.getElementById("visual-stage-title");
  const subEl = document.getElementById("visual-stage-subtitle");
  const switcherEl = document.getElementById("visual-mode-switcher");

  if (titleEl) {
    titleEl.innerText = visualData.judul_visual || "Visualisasi Rumus & Peta Konsep";
  }
  if (subEl) {
    subEl.innerText = visualData.subjudul_visual || "Ketuk bagian pada kanvas atau gunakan tombol navigasi untuk mengamati setiap rumus & konsep.";
  }
  if (switcherEl) {
    switcherEl.classList.toggle("hidden", visualRumusList.length === 0);
    switcherEl.querySelectorAll(".visual-mode-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.vmode === visualModeAktif);
    });
  }

  renderPanelDetailVisual();
  resetTimerAutoplayVisual();

  const canvas = document.getElementById("visual-concept-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");

  function renderFrame() {
    const tabAnimasi = document.getElementById("tab-animasi");
    if (tabAnimasi && !tabAnimasi.classList.contains("hidden")) {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(280, rect.width || 620);
      const h = Math.max(240, rect.height || 310);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Latar titik blueprint lembut
      ctx.fillStyle = "#E2E8F0";
      for (let gx = 18; gx < w; gx += 26) {
        for (let gy = 18; gy < h; gy += 26) {
          ctx.beginPath();
          ctx.arc(gx, gy, 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      visualPulsePhase = (visualPulsePhase + 0.008) % 1;

      // MODE 1: VISUALISASI RUMUS BESAR & KOMPONEN VARIABEL
      if (visualModeAktif === "rumus" && visualRumusList.length > 0) {
        const rAktif = visualRumusList[visualIndexAktif] || visualRumusList[0];
        const rumusHuman = formatLatexTeksAmanWS(rAktif.rumus_latex);

        const boxPadX = w < 460 ? 16 : 32;
        const boxW = w - boxPadX * 2;
        const boxH = w < 460 ? 108 : 120;
        const boxY = 16;

        ctx.save();
        ctx.shadowColor = "rgba(37, 99, 235, 0.16)";
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 6;
        gambarRoundRect(ctx, boxPadX, boxY, boxW, boxH, 16);
        ctx.fillStyle = "#FFFFFF";
        ctx.fill();
        ctx.restore();

        gambarRoundRect(ctx, boxPadX, boxY, boxW, boxH, 16);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "#2563EB";
        ctx.stroke();

        gambarRoundRect(ctx, boxPadX + 12, boxY + 10, Math.min(boxW - 24, 250), 22, 99);
        ctx.fillStyle = "#EFF6FF";
        ctx.fill();
        ctx.fillStyle = "#1D4ED8";
        ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(`📐 RUMUS ${visualIndexAktif + 1}/${visualRumusList.length}: ${String(rAktif.nama || "").slice(0, 24)}`, boxPadX + 22, boxY + 21);

        ctx.fillStyle = "#0F172A";
        const fontSizeFormula = rumusHuman.length > 34 ? (w < 460 ? 14 : 18) : (w < 460 ? 17 : 22);
        ctx.font = `700 ${fontSizeFormula}px "JetBrains Mono", "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(rumusHuman.slice(0, 46), w / 2, boxY + boxH * 0.62);

        const simbolList = (rAktif.simbol && rAktif.simbol.length > 0)
          ? rAktif.simbol.slice(0, 4)
          : visualRumusList.slice(0, 4).map((rm, i) => ({ simbol: `R${i + 1}`, arti: rm.nama }));

        const cardCount = simbolList.length;
        const gap = w < 460 ? 8 : 14;
        const totalRowW = boxW;
        const cardW = (totalRowW - gap * (cardCount - 1)) / cardCount;
        const cardH = w < 460 ? 102 : 114;
        const cardY = boxY + boxH + 30;

        visualNodeCoords = [];
        simbolList.forEach((sim, idx) => {
          const cx = boxPadX + idx * (cardW + gap);
          const centerX = cx + cardW / 2;

          ctx.beginPath();
          ctx.moveTo(centerX, boxY + boxH);
          ctx.lineTo(centerX, cardY);
          ctx.strokeStyle = "#93C5FD";
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
          ctx.setLineDash([]);

          const dotY = boxY + boxH + (cardY - (boxY + boxH)) * ((visualPulsePhase + idx * 0.22) % 1);
          ctx.beginPath();
          ctx.arc(centerX, dotY, 4, 0, Math.PI * 2);
          ctx.fillStyle = "#F97316";
          ctx.fill();

          gambarRoundRect(ctx, cx, cardY, cardW, cardH, 12);
          ctx.fillStyle = idx % 2 === 0 ? "#FFFFFF" : "#FFFDF9";
          ctx.fill();
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = idx % 2 === 0 ? "#93C5FD" : "#FDBA74";
          ctx.stroke();

          const symText = formatLatexTeksAmanWS(sim.simbol || `#${idx + 1}`).slice(0, 12);
          ctx.fillStyle = idx % 2 === 0 ? "#2563EB" : "#EA580C";
          ctx.font = `800 ${w < 460 ? 13 : 15}px "JetBrains Mono", sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(symText, centerX, cardY + 24);

          ctx.beginPath();
          ctx.moveTo(cx + 10, cardY + 42);
          ctx.lineTo(cx + cardW - 10, cardY + 42);
          ctx.strokeStyle = "#E2E8F0";
          ctx.lineWidth = 1;
          ctx.stroke();

          const artiBersih = formatLatexTeksAmanWS(sim.arti || "");
          const kata = artiBersih.split(" ");
          let baris1 = "";
          let baris2 = "";
          kata.forEach(k => {
            if ((baris1 + " " + k).trim().length <= (w < 460 ? 13 : 18)) {
              baris1 = (baris1 + " " + k).trim();
            } else if ((baris2 + " " + k).trim().length <= (w < 460 ? 13 : 18)) {
              baris2 = (baris2 + " " + k).trim();
            }
          });

          ctx.fillStyle = "#334155";
          ctx.font = `600 ${w < 460 ? 10 : 11.5}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillText(baris1, centerX, cardY + 62);
          if (baris2) {
            ctx.fillText(baris2, centerX, cardY + 80);
          }
        });

        ctx.restore();
        visualAnimFrameId = requestAnimationFrame(renderFrame);
        return;
      }

      // MODE 2: PETA ALUR KONSEP INTERAKTIF
      const nodes = visualDataAktif?.tahapan || [];
      const count = nodes.length;
      visualNodeCoords = [];

      const padX = Math.max(44, w * 0.11);
      const usableW = w - padX * 2;
      const baseR = w < 460 ? 24 : 30;

      for (let i = 0; i < count; i++) {
        const ratio = count === 1 ? 0.5 : i / (count - 1);
        const nx = padX + ratio * usableW;
        const waveOffset = count <= 2 ? 0 : (i % 2 === 0 ? -28 : 28);
        const ny = h * 0.46 + waveOffset;
        visualNodeCoords.push({ x: nx, y: ny, r: baseR, type: "circle" });
      }

      for (let i = 0; i < visualNodeCoords.length - 1; i++) {
        const a = visualNodeCoords[i];
        const b = visualNodeCoords[i + 1];
        const isSegmentActive = (i === visualIndexAktif || i + 1 === visualIndexAktif);

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = isSegmentActive ? "#2563EB" : "#CBD5E1";
        ctx.lineWidth = isSegmentActive ? 3.5 : 2.2;
        ctx.stroke();

        const px = a.x + (b.x - a.x) * visualPulsePhase;
        const py = a.y + (b.y - a.y) * visualPulsePhase;
        ctx.beginPath();
        ctx.arc(px, py, isSegmentActive ? 5 : 3.5, 0, Math.PI * 2);
        ctx.fillStyle = isSegmentActive ? "#F97316" : "#60A5FA";
        ctx.fill();
      }

      visualNodeCoords.forEach((pt, idx) => {
        const aktif = idx === visualIndexAktif;
        const r = aktif ? pt.r + 4 : pt.r;

        if (aktif) {
          const pulseR = r + 8 + Math.sin(visualPulsePhase * Math.PI * 2) * 3;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pulseR, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(37, 99, 235, 0.15)";
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fillStyle = aktif ? "#2563EB" : "#FFFFFF";
        ctx.fill();
        ctx.lineWidth = aktif ? 3.2 : 2.2;
        ctx.strokeStyle = aktif ? "#F97316" : "#93C5FD";
        ctx.stroke();

        ctx.fillStyle = aktif ? "#FFFFFF" : "#1E293B";
        ctx.font = `800 ${aktif ? 16 : 14}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(idx + 1), pt.x, pt.y);

        const label = (nodes[idx].label_pendek || "").slice(0, 16);
        ctx.fillStyle = aktif ? "#1D4ED8" : "#475569";
        ctx.font = `${aktif ? "700" : "600"} ${w < 460 ? 11 : 12}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(label, pt.x, pt.y + r + 16);
      });

      ctx.restore();
    }

    visualAnimFrameId = requestAnimationFrame(renderFrame);
  }

  visualAnimFrameId = requestAnimationFrame(renderFrame);
}

async function buatUlangVisual() {
  if (!materiAktif) return;
  const btn = document.querySelector("#tab-animasi .anim-header button");
  if (btn) btn.innerText = "⏳ Menyusun...";
  const konteksBersih = susunKonteksAkademikBersih(materiAktif);
  const visualBaru = await buatDataVisualInteraktif(materiAktif, konteksBersih);
  materiAktif.visual_interaktif = visualBaru;
  mulaiMesinVisual(visualBaru, materiAktif.rumus_utama || []);
  simpanDraftAktif(materiAktif);
  if (btn) btn.innerText = "🔄 Susun Ulang";
}

// =========================================================
// ARENA KUIS INTERAKTIF (5 OPSI A–E + PEMBAHASAN)
// =========================================================
function renderKuis() {
  const pillsEl = document.getElementById("quiz-pills-container");
  const countBadge = document.getElementById("quiz-count-badge");
  const diffBadge = document.getElementById("q-diff-badge");
  const qTextEl = document.getElementById("q-text");
  const optionsEl = document.getElementById("q-options");
  const expBox = document.getElementById("q-explanation");
  const prevBtn = document.getElementById("btn-prev-q");
  const nextBtn = document.getElementById("btn-next-q");

  if (countBadge) countBadge.innerText = daftarSoal.length;

  if (!Array.isArray(daftarSoal) || daftarSoal.length === 0) {
    if (pillsEl) pillsEl.innerHTML = "";
    if (qTextEl) qTextEl.innerText = "Belum ada soal latihan pada sesi ini.";
    if (optionsEl) optionsEl.innerHTML = "";
    if (expBox) expBox.classList.add("hidden");
    updateSkorKuis();
    return;
  }

  if (indexSoalAktif < 0) indexSoalAktif = 0;
  if (indexSoalAktif >= daftarSoal.length) indexSoalAktif = daftarSoal.length - 1;

  if (pillsEl) {
    pillsEl.innerHTML = "";
    daftarSoal.forEach((_, idx) => {
      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = "q-pill";
      if (idx === indexSoalAktif) pill.classList.add("current");
      if (jawabanUser[idx]) {
        pill.classList.add(jawabanUser[idx].benar ? "answered-correct" : "answered-wrong");
      }
      pill.innerText = String(idx + 1);
      pill.onclick = () => {
        indexSoalAktif = idx;
        renderKuis();
      };
      pillsEl.appendChild(pill);
    });
  }

  const soal = daftarSoal[indexSoalAktif];
  const tingkat = String(soal.tingkat || "MUDAH").toUpperCase();

  if (diffBadge) {
    diffBadge.className = "diff-badge " + (
      tingkat.includes("SULIT") ? "diff-sulit" :
      tingkat.includes("SEDANG") ? "diff-sedang" : "diff-mudah"
    );
    diffBadge.innerText = tingkat;
  }

  if (qTextEl) {
    qTextEl.innerHTML = `${indexSoalAktif + 1}. ${formatInlineMarkdownSafe(soal.pertanyaan || "")}`;
  }

  const sudahDijawab = Boolean(jawabanUser[indexSoalAktif]);
  const hurufOpsi = ["A", "B", "C", "D", "E"];

  if (optionsEl) {
    optionsEl.innerHTML = "";
    (soal.opsi || []).forEach((teksOpsi, optIdx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-option-btn";
      btn.innerHTML = `<strong>${hurufOpsi[optIdx] || optIdx + 1}.</strong> ${formatInlineMarkdownSafe(teksOpsi)}`;
      btn.disabled = sudahDijawab;

      if (sudahDijawab) {
        if (optIdx === soal.jawaban_benar) {
          btn.classList.add("correct");
        } else if (optIdx === jawabanUser[indexSoalAktif].dipilih) {
          btn.classList.add("wrong");
        }
      }

      btn.onclick = () => pilihJawabanKuis(optIdx);
      optionsEl.appendChild(btn);
    });
  }

  if (expBox) {
    if (sudahDijawab) {
      expBox.classList.remove("hidden");
      expBox.innerHTML = `<strong>Pembahasan:</strong> ${formatInlineMarkdownSafe(soal.pembahasan || "")}`;
    } else {
      expBox.classList.add("hidden");
    }
  }

  if (prevBtn) prevBtn.disabled = indexSoalAktif === 0;
  if (nextBtn) nextBtn.disabled = indexSoalAktif >= daftarSoal.length - 1;

  updateSkorKuis();
  renderKaTeXSafe(document.getElementById("quiz-active-card"));
}

function pilihJawabanKuis(optIdx) {
  const soal = daftarSoal[indexSoalAktif];
  if (!soal) return;
  const benar = optIdx === soal.jawaban_benar;
  jawabanUser[indexSoalAktif] = { dipilih: optIdx, benar: benar };
  renderKuis();
}

function navigasiSoal(arah) {
  const baru = indexSoalAktif + arah;
  if (baru >= 0 && baru < daftarSoal.length) {
    indexSoalAktif = baru;
    renderKuis();
  }
}

function updateSkorKuis() {
  const totalDijawab = Object.keys(jawabanUser).length;
  const totalBenar = Object.values(jawabanUser).filter(j => j.benar).length;
  const scoreEl = document.getElementById("quiz-score-display");
  if (scoreEl) {
    scoreEl.innerText = `Skor: ${totalBenar} / ${totalDijawab}`;
  }
}