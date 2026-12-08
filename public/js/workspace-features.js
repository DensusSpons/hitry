// =========================================================
// INDIKATOR PROGRES LOADING OVERLAY (DIPANGGIL OLEH CORE-ENGINE)
// =========================================================
function setStepStatus(stepNum, state, text) {
  const el = document.getElementById(`step-${stepNum}`);
  if (!el) return;
  el.className = "step-item" + (state ? ` ${state}` : "");
  const cleanLabel = (typeof text === "string" && text.trim().length > 0)
    ? text.trim()
    : el.innerText.replace(/^[⏳✅⚪]\s*/, "").trim();
  const icon = state === "done" ? "✅" : state === "active" ? "⏳" : "⚪";
  el.innerText = `${icon} ${cleanLabel}`;
}

// =========================================================
// UTILITAS PARSER JSON TAHAN KARAKTER LATEX (ANTI BAD ESCAPE)
// =========================================================
function parseJSONAmanDenganLaTeX(rawTeks) {
  if (!rawTeks) return null;
  if (typeof rawTeks === "object") return rawTeks;

  let bersih = String(rawTeks)
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<\/?think>/gi, "")
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const idxObjStart = bersih.indexOf("{");
  const idxObjEnd = bersih.lastIndexOf("}");
  const idxArrStart = bersih.indexOf("[");
  const idxArrEnd = bersih.lastIndexOf("]");

  let kandidat = bersih;
  if (idxObjStart !== -1 && idxObjEnd > idxObjStart && (idxArrStart === -1 || idxObjStart < idxArrStart)) {
    kandidat = bersih.slice(idxObjStart, idxObjEnd + 1);
  } else if (idxArrStart !== -1 && idxArrEnd > idxArrStart) {
    kandidat = bersih.slice(idxArrStart, idxArrEnd + 1);
  }

  try {
    return JSON.parse(kandidat);
  } catch (_) {
    try {
      const dblPlaceholder = "@@WEBBEL_DBL_BS@@";
      let repaired = kandidat.replace(/\\\\/g, dblPlaceholder);
      // Lindungi perintah LaTeX yang diawali f, b, t, r, n agar tidak dianggap control char JSON
      repaired = repaired.replace(
        /\\(?=(?:frac|forall|fbox|flat|bar|beta|binom|bmatrix|big|bot|bullet|text|textbf|textit|textrm|theta|times|tan|tau|to|top|triangle|tilde|right|rho|rceil|rfloor|rangle|neq|nu|nabla|notin|natural)\b)/g,
        "\\\\"
      );
      // Gandakan sisa backslash tunggal yang bukan escape JSON valid
      repaired = repaired.replace(/\\(?!["\\/bfnrtu])/g, "\\\\");
      repaired = repaired.replace(new RegExp(dblPlaceholder, "g"), "\\\\");
      // Hapus koma menggantung sebelum } atau ]
      repaired = repaired.replace(/,\s*([}\]])/g, "$1");
      return JSON.parse(repaired);
    } catch (err2) {
      return null;
    }
  }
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
  const tipsLama = Array.isArray(dataMateri?.w_tips) && dataMateri.w_tips.length > 0
    ? dataMateri.w_tips
    : (dataMateri?.tips_trick || []);

  if (tipsLama.length === 0) {
    const judul = dataMateri?.judul || "Materi Ini";
    const babList = Array.isArray(dataMateri?.bab_materi) ? dataMateri.bab_materi : [];
    return [
      {
        id: "wtip-dyn-1",
        tag: "#KonsepInti",
        time_saved: "⚡ Paham Akar Konsep",
        hook_title: `Peta Utama Menguasai ${judul}`,
        explanation: dataMateri?.ringkasan_eksekutif
          ? String(dataMateri.ringkasan_eksekutif).slice(0, 220)
          : `Pahami hubungan antarvariabel dan prasyarat dasar pada ${judul} sebelum menghafal bentuk turunannya.`,
        l_way: "Menghafal rumus atau poin secara terpisah tanpa memahami alur sebab-akibatnya.",
        w_way: "Petakan konsep inti terlebih dahulu lalu hubungkan setiap sub-bab ke aplikasi soalnya.",
        mnemonic_story: "",
        mnemonic_breakdown: [],
        condition_note: `Berlaku untuk seluruh pembahasan pada ${judul}.`
      },
      {
        id: "wtip-dyn-2",
        tag: "#AntiJebakan",
        time_saved: "⚡ Anti-Salah Ujian",
        hook_title: `Cek Syarat Batas & Ketelitian pada ${judul}`,
        explanation: babList[0]
          ? `Perhatikan detail konsep pada bagian "${babList[0].subjudul}" yang sering menjadi titik pengecoh soal.`
          : `Selalu periksa satuan, tanda positif/negatif, dan syarat berlakunya konsep pada soal ${judul}.`,
        l_way: "Langsung memasukkan angka atau memilih opsi tanpa mengecek syarat kondisi soal.",
        w_way: "Verifikasi syarat awal soal terlebih dahulu sebelum mengeksekusi langkah penyelesaian.",
        mnemonic_story: "",
        mnemonic_breakdown: [],
        condition_note: `Wajib diterapkan saat mengerjakan soal analisis pada ${judul}.`
      }
    ];
  }

  return tipsLama.map((t, idx) => {
    const tag = fallbackTags[idx % fallbackTags.length];
    return normalisasiSatuWTip(
      {
        id: `wtip-fb-${idx + 1}`,
        tag,
        time_saved: idx % 2 === 0 ? "⚡ Hemat Waktu" : "⚡ Poin Ujian",
        hook_title: t.hook_title || t.title || t.judul_tip || `Strategi Penting ${idx + 1}`,
        explanation: t.explanation || t.content || t.isi_tip || "",
        l_way: t.l_way || "",
        w_way: t.w_way || "",
        mnemonic_story: tag === "#JembatanKeledai" ? (t.mnemonic_story || t.isi_tip || t.content || "") : "",
        condition_note: t.condition_note || `Berlaku pada penerapan konsep ${dataMateri?.judul || "materi ini"}.`
      },
      idx,
      dataMateri?.judul || "materi ini"
    );
  });
}

async function buatDataWTipsTerstruktur(dataMateri, konteksBersih) {
  const promptWTips = `Kamu adalah perancang strategi belajar taktis untuk siswa SMA/UTBK di Indonesia.
Berdasarkan materi "${dataMateri.judul}" (${dataMateri.bidang}) berikut:
"""
${konteksBersih.slice(0, 8500)}
"""
Buat 6 kartu "W Tips" (Cheat Code & Strategi Taktis) yang SANGAT PRAKTIS, TAJAM, dan 100% dalam Bahasa Indonesia (jika menggunakan LaTeX $...$ di dalam JSON, WAJIB tulis backslash ganda seperti \\\\frac atau \\\\sqrt agar JSON valid).
Masing-masing kartu mewakili satu kategori tag berikut:
1. "#Shortcut" (cara cepat / rumus praktis)
2. "#JembatanKeledai" (singkatan/cerita mnemonik hafalan + rincian huruf)
3. "#KonsepInti" (pemahaman akar konsep agar tidak sekadar hafal rumus)
4. "#AntiJebakan" (kesalahan klasik siswa saat ujian & cara menghindarinya)
5. "#Analogi" (perumpamaan kehidupan sehari-hari yang langsung nempel)
6. "#Mindset" (strategi pengerjaan soal / cara berpikir taktis saat ujian)

Keluarkan HANYA JSON Object valid dengan format persis:
{
  "w_tips": [
    {
      "tag": "#Shortcut",
      "time_saved": "⚡ Hemat 2 Menit",
      "hook_title": "Judul hook yang tajam dan memikat",
      "explanation": "Penjelasan singkat inti strategi (1-2 kalimat)",
      "l_way": "Cara biasa/lama yang panjang atau rawan salah (opsional jika relevan)",
      "w_way": "Cara taktis W Way yang cepat dan tepat (opsional jika relevan)",
      "mnemonic_story": "Kalimat cerita/singkatan hafalan (khusus untuk tag #JembatanKeledai)",
      "mnemonic_breakdown": [
        { "huruf": "Singkatan 1", "arti": "Makna rincian 1" }
      ],
      "condition_note": "Syarat atau batasan kapan trik ini berlaku"
    }
  ]
}`;

  try {
    const raw = await panggilLiteLLM("tier-menengah", [{ role: "user", content: promptWTips }], 0.25, false, 3500);
    let parsed = parseJSONAmanDenganLaTeX(raw);
    if (!parsed && typeof ekstrakJSONDenganAutoRepair === "function") {
      parsed = await ekstrakJSONDenganAutoRepair(raw);
    }
    if (parsed && Array.isArray(parsed.w_tips) && parsed.w_tips.length >= 2) {
      return normalisasiDaftarWTips(parsed.w_tips.slice(0, 8), dataMateri.judul);
    }
  } catch (e) {
    console.warn("Fallback ke konversi W Tips dari ringkasan:", e);
  }
  return konversiTipsLamaKeWTips(dataMateri);
}

function pilihFilterWTip(tag, btnEl) {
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

  wTipFilterTag = tag;
  document.querySelectorAll(".wtip-filter-btn").forEach(b => b.classList.remove("active"));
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

function renderKaTeXSafe(el) {
  if (el && window.renderMathInElement) {
    renderMathInElement(el, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false }
      ],
      throwOnError: false
    });
  }
}

function formatInlineMarkdownSafe(str) {
  const bersih = bersihkanKarakterRumusMentah(String(str || ""));
  const escaped = bersih
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return escaped
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`\n]+?)`/g, "<code>$1</code>")
    .replace(/\n/g, "<br>");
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
  let bag = [];
  while (hasil.length < total) {
    if (bag.length === 0) {
      bag = fisherYatesShuffle(JENIS_MINIGAME_LIST);
      if (hasil.length > 0 && bag.length > 1 && bag[0] === hasil[hasil.length - 1]) {
        [bag[0], bag[1]] = [bag[1], bag[0]];
      }
    }
    hasil.push(bag.shift());
  }
  return hasil;
}

function adaptBackendMinigameToFrontend(rawItem) {
  if (!rawItem || typeof rawItem !== "object") return rawItem;
  if (!rawItem.type || !rawItem.payload) return rawItem;

  const tipeMap = {
    tap_match: "tap_match",
    true_false_blitz: "bucket_sorter",
    order_sequence: "step_sequencer",
    fill_blank: "fill_blanks",
    spot_error: "spot_hoax",
    scenario_choice: "which_one",
    quick_calc: "which_one"
  };

  const mappedTipe = tipeMap[rawItem.type] || "which_one";
  const p = rawItem.payload || {};
  const titleInstruksi = String(rawItem.title || META_MINIGAME[mappedTipe]?.instruksiDefault || "").trim();

  if (rawItem.type === "tap_match" && Array.isArray(p.pairs)) {
    return {
      tipe_game: "tap_match",
      instruksi: titleInstruksi,
      pasangan: p.pairs.map(pr => ({ kiri: pr.left || pr.kiri || "", kanan: pr.right || pr.kanan || "" }))
    };
  }

  if (rawItem.type === "true_false_blitz" && Array.isArray(p.statements)) {
    return {
      tipe_game: "bucket_sorter",
      instruksi: titleInstruksi || "Pilah pernyataan berikut ke kategori BENAR atau SALAH!",
      kategori_a: "BENAR",
      kategori_b: "SALAH",
      kartu: p.statements.map(st => ({
        teks: st.statement || st.teks || "",
        kategori: st.is_true ? "A" : "B"
      }))
    };
  }

  if (rawItem.type === "order_sequence" && Array.isArray(p.items)) {
    return {
      tipe_game: "step_sequencer",
      instruksi: String(p.instruction || titleInstruksi),
      langkah: p.items
    };
  }

  if (rawItem.type === "fill_blank" && typeof p.sentence_template === "string") {
    const parts = p.sentence_template.split(/\{\{\s*blank\s*\}\}|_{2,}/i);
    if (parts.length >= 2) {
      const needed = parts.length - 1;
      const ansArr = Array.isArray(p.answer) ? p.answer : [String(p.answer || "Konsep")];
      while (ansArr.length < needed) ansArr.push(ansArr[0] || "Konsep");
      return {
        tipe_game: "fill_blanks",
        instruksi: titleInstruksi,
        segmen: parts,
        jawaban: ansArr.slice(0, needed),
        pengecoh: Array.isArray(p.distractors) && p.distractors.length > 0 ? p.distractors : ["Bukan pilihan", "Pengecoh"]
      };
    }
  }

  if (rawItem.type === "spot_error" && p.faulty_statement) {
    return {
      tipe_game: "spot_hoax",
      instruksi: titleInstruksi || "Temukan 1 pernyataan yang KELIRU pada sub-bab ini!",
      pernyataan: [
        { teks: String(p.correction || "Konsep sesuai aturan baku materi."), hoaks: false },
        { teks: String(p.faulty_statement), hoaks: true },
        { teks: String(p.reason || "Penerapan syarat batas harus diperhatikan."), hoaks: false }
      ],
      penjelasan_hoaks: String(p.reason || p.correction || "Pernyataan tersebut mengandung kekeliruan konsep.")
    };
  }

  if (rawItem.type === "scenario_choice" && Array.isArray(p.options) && p.options.length >= 2) {
    const correctIdx = typeof p.correct_index === "number" ? p.correct_index : 0;
    const wrongIdx = correctIdx === 0 ? 1 : 0;
    const putCorrectFirst = Math.random() < 0.5;
    return {
      tipe_game: "which_one",
      instruksi: titleInstruksi,
      pertanyaan: `${p.scenario ? p.scenario + " — " : ""}${p.question || "Manakah analisis yang tepat?"}`,
      opsi_a: putCorrectFirst ? p.options[correctIdx] : p.options[wrongIdx],
      opsi_b: putCorrectFirst ? p.options[wrongIdx] : p.options[correctIdx],
      jawaban_benar: putCorrectFirst ? "A" : "B",
      penjelasan: String(p.rationale || "Sesuai dengan analisis konsep pada sub-bab ini.")
    };
  }

  if (rawItem.type === "quick_calc") {
    const benarVal = `${p.correct_value || ""} ${p.unit || ""}`.trim();
    const distractor = (Array.isArray(p.options) ? p.options.find(o => String(o).trim() !== String(p.correct_value).trim()) : null) || "0";
    const putCorrectFirst = Math.random() < 0.5;
    return {
      tipe_game: "which_one",
      instruksi: titleInstruksi || "Hitung cepat hasil yang tepat!",
      pertanyaan: `${p.prompt || "Berapakah hasil perhitungannya?"}${p.formula_hint ? ` (${p.formula_hint})` : ""}`,
      opsi_a: putCorrectFirst ? benarVal : String(distractor),
      opsi_b: putCorrectFirst ? String(distractor) : benarVal,
      jawaban_benar: putCorrectFirst ? "A" : "B",
      penjelasan: `Hasil tepat adalah ${benarVal}.`
    };
  }

  return rawItem;
}

function buatFallbackItemMinigameTunggal(tipe, bab, idx, dataMateri) {
  const judulBab = String(bab?.subjudul || `Sub-Bab ${idx + 1}`).trim();
  const judulMateri = String(dataMateri?.judul || "Materi Belajar").trim();
  const defs = Array.isArray(dataMateri?.definisi_kunci) ? dataMateri.definisi_kunci : [];
  const d1 = defs[idx % Math.max(1, defs.length)] || { istilah: judulBab, definisi: `Konsep pokok pada ${judulBab}` };
  const d2 = defs[(idx + 1) % Math.max(1, defs.length)] || { istilah: judulMateri, definisi: `Ruang lingkup utama ${judulMateri}` };
  const d3 = defs[(idx + 2) % Math.max(1, defs.length)] || { istilah: "Syarat Konsep", definisi: "Aturan dasar penerapan materi" };

  if (tipe === "tap_match") {
    return {
      tipe_game: "tap_match",
      instruksi: META_MINIGAME.tap_match.instruksiDefault,
      pasangan: [
        { kiri: d1.istilah.slice(0, 36), kanan: d1.definisi.slice(0, 56) },
        { kiri: d2.istilah.slice(0, 36), kanan: d2.definisi.slice(0, 56) },
        { kiri: d3.istilah.slice(0, 36), kanan: d3.definisi.slice(0, 56) }
      ]
    };
  }

  if (tipe === "step_sequencer") {
    return {
      tipe_game: "step_sequencer",
      instruksi: META_MINIGAME.step_sequencer.instruksiDefault,
      langkah: [
        `Identifikasi konsep dasar pada ${judulBab}`,
        "Periksa syarat batas & variabel yang diketahui",
        "Terapkan prinsip atau rumus utama secara runtut",
        "Verifikasi kesesuaian hasil akhir dengan konsep"
      ]
    };
  }

  if (tipe === "bucket_sorter") {
    return {
      tipe_game: "bucket_sorter",
      instruksi: META_MINIGAME.bucket_sorter.instruksiDefault,
      kategori_a: "Prinsip Tepat",
      kategori_b: "Miskonsepsi",
      kartu: [
        { teks: `${judulBab} memerlukan pemahaman syarat konsep sebelum diterapkan.`, kategori: "A" },
        { teks: `Semua kasus pada ${judulMateri} dapat diselesaikan tanpa memperhatikan syarat batas.`, kategori: "B" },
        { teks: `Hubungan antarvariabel pada ${judulBab} bersifat konsisten sesuai aturan materi.`, kategori: "A" }
      ]
    };
  }

  if (tipe === "fill_blanks") {
    return {
      tipe_game: "fill_blanks",
      instruksi: META_MINIGAME.fill_blanks.instruksiDefault,
      segmen: ["Pembahasan pada ", " merupakan bagian penting dari ", "."],
      jawaban: [judulBab.slice(0, 32), judulMateri.slice(0, 32)],
      pengecoh: ["Bukan bagian materi", "Asumsi acak"]
    };
  }

  if (tipe === "spot_hoax") {
    return {
      tipe_game: "spot_hoax",
      instruksi: META_MINIGAME.spot_hoax.instruksiDefault,
      pernyataan: [
        { teks: `Pemahaman konsep dasar ${judulBab} membantu mencegah kesalahan analisis soal.`, hoaks: false },
        { teks: `Pada ${judulBab}, syarat dan ketentuan konsep boleh diabaikan sepenuhnya.`, hoaks: true },
        { teks: `${judulBab} berkaitan erat dengan kerangka besar ${judulMateri}.`, hoaks: false }
      ],
      penjelasan_hoaks: `Syarat dan ketentuan konsep pada ${judulBab} wajib diperhatikan agar tidak terjebak pengecoh soal.`
    };
  }

  if (tipe === "formula_builder") {
    return {
      tipe_game: "formula_builder",
      instruksi: META_MINIGAME.formula_builder.instruksiDefault,
      label_target: `Susun alur berpikir ${judulBab}:`,
      urutan_benar: ["Identifikasi Konsep", "→", "Cek Syarat", "→", "Eksekusi Solusi"],
      pengecoh: ["Tebak Acak", "Abaikan Satuan"]
    };
  }

  return {
    tipe_game: "which_one",
    instruksi: META_MINIGAME.which_one.instruksiDefault,
    pertanyaan: `Pendekatan manakah yang paling tepat saat mempelajari "${judulBab}"?`,
    opsi_a: "Memahami hubungan konsep & syarat batasnya terlebih dahulu",
    opsi_b: "Menghafal hasil akhir tanpa memahami alasan di baliknya",
    jawaban_benar: "A",
    penjelasan: `Memahami hubungan konsep dan syarat batas pada ${judulBab} membuatmu siap menghadapi variasi soal HOTS.`
  };
}

function validasiDanNormalisasiItemMinigame(rawItem, tipeDefault, bab, idx, dataMateri) {
  const adaptedRaw = adaptBackendMinigameToFrontend(rawItem);
  const tipe = JENIS_MINIGAME_LIST.includes(adaptedRaw?.tipe_game) ? adaptedRaw.tipe_game : tipeDefault;
  const meta = META_MINIGAME[tipe] || META_MINIGAME.which_one;
  const instruksi = String(adaptedRaw?.instruksi || meta.instruksiDefault).trim();

  if (tipe === "tap_match") {
    const pairs = Array.isArray(adaptedRaw?.pasangan)
      ? adaptedRaw.pasangan
          .filter(p => p && String(p.kiri || "").trim() && String(p.kanan || "").trim())
          .slice(0, 4)
          .map(p => ({ kiri: String(p.kiri).trim(), kanan: String(p.kanan).trim() }))
      : [];
    if (pairs.length >= 3) {
      return { tipe_game: "tap_match", instruksi, pasangan: pairs };
    }
  }

  if (tipe === "step_sequencer") {
    const steps = Array.isArray(adaptedRaw?.langkah)
      ? adaptedRaw.langkah.map(s => String(s || "").trim()).filter(Boolean).slice(0, 4)
      : [];
    if (steps.length >= 3) {
      return { tipe_game: "step_sequencer", instruksi, langkah: steps };
    }
  }

  if (tipe === "bucket_sorter") {
    const katA = String(adaptedRaw?.kategori_a || "").trim();
    const katB = String(adaptedRaw?.kategori_b || "").trim();
    const cards = Array.isArray(adaptedRaw?.kartu)
      ? adaptedRaw.kartu
          .filter(c => c && String(c.teks || "").trim())
          .slice(0, 5)
          .map(c => ({
            teks: String(c.teks).trim(),
            kategori: String(c.kategori || "A").toUpperCase().includes("B") ? "B" : "A"
          }))
      : [];
    if (katA && katB && cards.length >= 2) {
      return { tipe_game: "bucket_sorter", instruksi, kategori_a: katA, kategori_b: katB, kartu: cards };
    }
  }

  if (tipe === "fill_blanks") {
    let segmen = Array.isArray(adaptedRaw?.segmen) ? adaptedRaw.segmen.map(s => String(s ?? "")) : null;
    const jawaban = Array.isArray(adaptedRaw?.jawaban)
      ? adaptedRaw.jawaban.map(j => String(j || "").trim()).filter(Boolean).slice(0, 3)
      : [];
    const pengecoh = Array.isArray(adaptedRaw?.pengecoh)
      ? adaptedRaw.pengecoh.map(p => String(p || "").trim()).filter(Boolean).slice(0, 2)
      : [];

    if ((!segmen || segmen.length !== jawaban.length + 1) && typeof adaptedRaw?.kalimat === "string") {
      const splitTpl = adaptedRaw.kalimat.split(/\[\s*___\s*\]|_{2,}/);
      if (splitTpl.length === jawaban.length + 1) {
        segmen = splitTpl;
      }
    }

    if (segmen && segmen.length === jawaban.length + 1 && jawaban.length >= 2) {
      return {
        tipe_game: "fill_blanks",
        instruksi,
        segmen,
        jawaban,
        pengecoh: pengecoh.length > 0 ? pengecoh : ["Bukan pilihan", "Pengecualian"]
      };
    }
  }

  if (tipe === "spot_hoax") {
    const list = Array.isArray(adaptedRaw?.pernyataan)
      ? adaptedRaw.pernyataan
          .filter(p => p && String(p.teks || "").trim())
          .slice(0, 3)
          .map(p => ({ teks: String(p.teks).trim(), hoaks: Boolean(p.hoaks) }))
      : [];
    const jmlHoaks = list.filter(p => p.hoaks).length;
    if (list.length === 3 && jmlHoaks === 1) {
      return {
        tipe_game: "spot_hoax",
        instruksi,
        pernyataan: list,
        penjelasan_hoaks: String(adaptedRaw?.penjelasan_hoaks || "Pernyataan tersebut bertentangan dengan konsep utama pada sub-bab ini.").trim()
      };
    }
  }

  if (tipe === "formula_builder") {
    const urutan = Array.isArray(adaptedRaw?.urutan_benar)
      ? adaptedRaw.urutan_benar.map(u => String(u || "").trim()).filter(Boolean).slice(0, 6)
      : [];
    const pengecoh = Array.isArray(adaptedRaw?.pengecoh)
      ? adaptedRaw.pengecoh.map(p => String(p || "").trim()).filter(Boolean).slice(0, 2)
      : [];
    if (urutan.length >= 3) {
      return {
        tipe_game: "formula_builder",
        instruksi,
        label_target: String(adaptedRaw?.label_target || "Susun urutan yang tepat:").trim(),
        urutan_benar: urutan,
        pengecoh: pengecoh.length > 0 ? pengecoh : ["$\\neq$", "$0$"]
      };
    }
  }

  if (tipe === "which_one") {
    const pertanyaan = String(adaptedRaw?.pertanyaan || "").trim();
    const opsiA = String(adaptedRaw?.opsi_a || "").trim();
    const opsiB = String(adaptedRaw?.opsi_b || "").trim();
    const benar = String(adaptedRaw?.jawaban_benar || "A").toUpperCase().includes("B") ? "B" : "A";
    if (pertanyaan && opsiA && opsiB) {
      return {
        tipe_game: "which_one",
        instruksi,
        pertanyaan,
        opsi_a: opsiA,
        opsi_b: opsiB,
        jawaban_benar: benar,
        penjelasan: String(adaptedRaw?.penjelasan || "Jawaban sesuai konsep inti sub-bab ini.").trim()
      };
    }
  }

  return buatFallbackItemMinigameTunggal(tipeDefault, bab, idx, dataMateri);
}

function bangunFallbackMinigameSubbab(dataMateri, daftarTipe) {
  const babList = Array.isArray(dataMateri?.bab_materi) ? dataMateri.bab_materi : [];
  return babList.map((bab, idx) =>
    buatFallbackItemMinigameTunggal(daftarTipe[idx] || "which_one", bab, idx, dataMateri)
  );
}

async function buatDataMinigameSubbab(dataMateri, konteksBersih) {
  const babList = Array.isArray(dataMateri?.bab_materi) ? dataMateri.bab_materi : [];
  if (babList.length === 0) return [];

  const daftarTipe = bagiTipeMinigameShuffleBag(babList.length);
  const daftarTargetSubbab = babList
    .map((b, i) => `Sub-bab ${i + 1} [tipe_game="${daftarTipe[i]}"]: ${b.subjudul}\nRingkasan: ${String(b.penjelasan || "").slice(0, 500)}`)
    .join("\n\n");

  const promptMinigame = `Buat 1 minigame interaktif singkat untuk MASING-MASING sub-bab materi "${dataMateri.judul}" (${dataMateri.bidang}) sesuai "tipe_game" yang ditugaskan. Gunakan 100% Bahasa Indonesia (jika memakai LaTeX $...$, WAJIB tulis backslash ganda seperti \\\\frac agar JSON valid).

SKEMA TIPE GAME:
- Jika "tap_match": { "tipe_game": "tap_match", "instruksi": "...", "pasangan": [ { "kiri": "...", "kanan": "..." } ] } (3 pasang)
- Jika "step_sequencer": { "tipe_game": "step_sequencer", "instruksi": "...", "langkah": ["Langkah 1", "Langkah 2", "Langkah 3", "Langkah 4"] }
- Jika "bucket_sorter": { "tipe_game": "bucket_sorter", "instruksi": "...", "kategori_a": "Nama A", "kategori_b": "Nama B", "kartu": [ { "teks": "...", "kategori": "A" atau "B" } ] } (4 kartu)
- Jika "fill_blanks": { "tipe_game": "fill_blanks", "instruksi": "...", "segmen": ["Teks awal ", " teks tengah ", " akhir."], "jawaban": ["isi1", "isi2"], "pengecoh": ["salah1", "salah2"] }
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
    let parsed = parseJSONAmanDenganLaTeX(raw);
    if (!parsed && typeof ekstrakJSONDenganAutoRepair === "function") {
      parsed = await ekstrakJSONDenganAutoRepair(raw);
    }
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
        ...mg.urutan_benar.map((txt, i) => ({ tokenId: `tok-${i}`, text: txt })),
        ...mg.pengecoh.map((txt, i) => ({ tokenId: `dec-${i}`, text: txt }))
      ]);
      return {
        completed: false,
        bank,
        assembled: [],
        trayWrong: false
      };
    }
    default: {
      return {
        completed: false,
        chosen: null,
        wrongChoice: null
      };
    }
  }
}

function formatTeksMinigameAman(str) {
  return formatInlineMarkdownSafe(str);
}

function ulangMinigameSubbab(idx) {
  const mg = minigameSubbabList[idx];
  if (!mg) return;
  minigameTuntasSet.delete(idx);
  minigameStateMap[idx] = buatStateAwalMinigame(mg);
  const box = document.getElementById(`minigame-box-${idx}`);
  if (box) box.classList.remove("mg-completed");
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
    ? `<div class="mg-success-banner">🎉 Tantangan Sub-Bab Tuntas! Konsep bagian ini sudah terkunci.</div>`
    : "";

  let bodyHtml = "";

  if (mg.tipe_game === "tap_match") {
    const leftHtml = st.leftItems.map((item, pos) => {
      const matched = st.matchedPairs.has(item.pairId);
      const selected = st.selectedLeft === pos;
      const wrong = st.wrongLeft === pos;
      const cls = ["mg-match-item", matched ? "matched" : "", selected ? "selected" : "", wrong ? "mg-shake-wrong" : ""].filter(Boolean).join(" ");
      return `<button type="button" class="${cls}" ${matched || st.completed ? "disabled" : ""} onclick="aksiTapMatch(${idx}, 'left', ${pos})">${formatTeksMinigameAman(item.text)}</button>`;
    }).join("");

    const rightHtml = st.rightItems.map((item, pos) => {
      const matched = st.matchedPairs.has(item.pairId);
      const selected = st.selectedRight === pos;
      const wrong = st.wrongRight === pos;
      const cls = ["mg-match-item", matched ? "matched" : "", selected ? "selected" : "", wrong ? "mg-shake-wrong" : ""].filter(Boolean).join(" ");
      return `<button type="button" class="${cls}" ${matched || st.completed ? "disabled" : ""} onclick="aksiTapMatch(${idx}, 'right', ${pos})">${formatTeksMinigameAman(item.text)}</button>`;
    }).join("");

    bodyHtml = `
      <div class="mg-match-grid">
        <div class="mg-match-col">${leftHtml}</div>
        <div class="mg-match-col">${rightHtml}</div>
      </div>
    `;
  } else if (mg.tipe_game === "step_sequencer") {
    const cardsHtml = st.cards.map((card, pos) => {
      const done = card.stepIdx < st.nextStep;
      const wrong = st.wrongCardPos === pos;
      const cls = ["mg-seq-card", done ? "done" : "", wrong ? "mg-shake-wrong" : ""].filter(Boolean).join(" ");
      const badgeNum = done ? `${card.stepIdx + 1}` : "?";
      return `
        <button type="button" class="${cls}" ${done || st.completed ? "disabled" : ""} onclick="aksiStepSequencer(${idx}, ${pos})">
          <span class="mg-seq-num">${badgeNum}</span>
          <span>${formatTeksMinigameAman(card.text)}</span>
        </button>
      `;
    }).join("");

    bodyHtml = `<div class="mg-seq-list">${cardsHtml}</div>`;
  } else if (mg.tipe_game === "bucket_sorter") {
    const activeCard = st.deck[st.cursor];
    const cardCls = [
      "mg-sorter-card",
      st.cardStatus === "ok" ? "sort-ok" : "",
      st.cardStatus === "wrong" ? "mg-shake-wrong" : ""
    ].filter(Boolean).join(" ");

    const cardContent = activeCard
      ? `<div class="mg-sorter-counter">Kartu ${st.cursor + 1} dari ${st.deck.length}</div><div>${formatTeksMinigameAman(activeCard.teks)}</div>`
      : `<div>Semua ${st.deck.length} kartu berhasil dipilah dengan tepat!</div>`;

    const btnACls = ["mg-bucket-btn", st.wrongBtn === "A" ? "mg-shake-wrong" : ""].filter(Boolean).join(" ");
    const btnBCls = ["mg-bucket-btn", st.wrongBtn === "B" ? "mg-shake-wrong" : ""].filter(Boolean).join(" ");

    bodyHtml = `
      <div class="${cardCls}">${cardContent}</div>
      <div class="mg-bucket-actions">
        <button type="button" class="${btnACls}" ${st.completed ? "disabled" : ""} onclick="aksiBucketSorter(${idx}, 'A')">⬅ ${formatTeksMinigameAman(mg.kategori_a)}</button>
        <button type="button" class="${btnBCls}" ${st.completed ? "disabled" : ""} onclick="aksiBucketSorter(${idx}, 'B')">${formatTeksMinigameAman(mg.kategori_b)} ➡</button>
      </div>
    `;
  } else if (mg.tipe_game === "fill_blanks") {
    let sentenceHtml = "";
    mg.segmen.forEach((seg, sIdx) => {
      sentenceHtml += formatTeksMinigameAman(seg);
      if (sIdx < mg.jawaban.length) {
        const filled = st.slots[sIdx];
        const isWrong = st.wrongSlots.has(sIdx);
        const slotCls = [
          "mg-blank-slot",
          filled ? "filled" : "",
          st.completed ? "slot-ok" : "",
          isWrong ? "mg-shake-wrong" : ""
        ].filter(Boolean).join(" ");
        const label = filled ? formatTeksMinigameAman(filled.text) : `___ (${sIdx + 1})`;
        sentenceHtml += `<button type="button" class="${slotCls}" ${!filled || st.completed ? "disabled" : ""} onclick="aksiKosongkanSlotBlanks(${idx}, ${sIdx})">${label}</button>`;
      }
    });

    const usedChipIds = new Set(st.slots.filter(Boolean).map(s => s.chipId));
    const poolHtml = st.pool.map(chip => {
      const isUsed = usedChipIds.has(chip.chipId);
      const cls = ["mg-word-chip", isUsed ? "used" : ""].filter(Boolean).join(" ");
      return `<button type="button" class="${cls}" ${isUsed || st.completed ? "disabled" : ""} onclick="aksiFillBlanks(${idx}, '${chip.chipId}')">${formatTeksMinigameAman(chip.text)}</button>`;
    }).join("");

    bodyHtml = `
      <div class="mg-blank-sentence">${sentenceHtml}</div>
      <div class="mg-chips-pool">${poolHtml}</div>
    `;
  } else if (mg.tipe_game === "spot_hoax") {
    const itemsHtml = st.items.map(it => {
      const isHoaxRevealed = st.completed && it.hoaks;
      const isTrueRevealed = st.completed && !it.hoaks;
      const isWrongClick = st.wrongItemId === it.id;
      const cls = [
        "mg-hoax-item",
        isHoaxRevealed ? "hoax-found" : "",
        isTrueRevealed ? "truth-verified" : "",
        isWrongClick ? "mg-shake-wrong" : ""
      ].filter(Boolean).join(" ");
      return `<button type="button" class="${cls}" ${st.completed ? "disabled" : ""} onclick="aksiSpotHoax(${idx}, ${it.id})">${formatTeksMinigameAman(it.teks)}</button>`;
    }).join("");

    const expHtml = st.completed && mg.penjelasan_hoaks
      ? `<div class="mg-feedback-note">💡 ${formatTeksMinigameAman(mg.penjelasan_hoaks)}</div>`
      : "";

    bodyHtml = `<div class="mg-hoax-list">${itemsHtml}</div>${expHtml}`;
  } else if (mg.tipe_game === "formula_builder") {
    const assembledHtml = st.assembled.length > 0
      ? st.assembled.map((tok, pos) =>
          `<button type="button" class="mg-built-token" ${st.completed ? "disabled" : ""} onclick="aksiHapusBlokBuilder(${idx}, ${pos})">${formatTeksMinigameAman(tok.text)}</button>`
        ).join("")
      : `<span style="font-size:12.5px;color:var(--text-muted);font-weight:600;">Ketuk blok di bawah untuk menyusun...</span>`;

    const usedTokenIds = new Set(st.assembled.map(t => t.tokenId));
    const bankHtml = st.bank.map(tok => {
      const isUsed = usedTokenIds.has(tok.tokenId);
      const cls = ["mg-word-chip", isUsed ? "used" : ""].filter(Boolean).join(" ");
      return `<button type="button" class="${cls}" ${isUsed || st.completed ? "disabled" : ""} onclick="aksiFormulaBuilder(${idx}, '${tok.tokenId}')">${formatTeksMinigameAman(tok.text)}</button>`;
    }).join("");

    const trayCls = [
      "mg-builder-tray",
      st.completed ? "tray-ok" : "",
      st.trayWrong ? "mg-shake-wrong" : ""
    ].filter(Boolean).join(" ");

    bodyHtml = `
      <div style="font-size:12.5px;font-weight:800;color:var(--text-main);margin-bottom:6px;">${formatTeksMinigameAman(mg.label_target || "Susun urutan yang tepat:")}</div>
      <div class="${trayCls}">${assembledHtml}</div>
      <div class="mg-chips-pool">${bankHtml}</div>
    `;
  } else {
    const clsA = [
      "mg-which-btn",
      st.completed && mg.jawaban_benar === "A" ? "which-correct" : "",
      st.wrongChoice === "A" ? "mg-shake-wrong" : ""
    ].filter(Boolean).join(" ");
    const clsB = [
      "mg-which-btn",
      st.completed && mg.jawaban_benar === "B" ? "which-correct" : "",
      st.wrongChoice === "B" ? "mg-shake-wrong" : ""
    ].filter(Boolean).join(" ");

    const expWhichHtml = st.completed && mg.penjelasan
      ? `<div class="mg-feedback-note">${formatTeksMinigameAman(mg.penjelasan)}</div>`
      : "";

    bodyHtml = `
      <div class="mg-which-q">${formatTeksMinigameAman(mg.pertanyaan)}</div>
      <div class="mg-which-grid">
        <button type="button" class="${clsA}" ${st.completed ? "disabled" : ""} onclick="aksiWhichOne(${idx}, 'A')">${formatTeksMinigameAman(mg.opsi_a)}</button>
        <button type="button" class="${clsB}" ${st.completed ? "disabled" : ""} onclick="aksiWhichOne(${idx}, 'B')">${formatTeksMinigameAman(mg.opsi_b)}</button>
      </div>
      ${expWhichHtml}
    `;
  }

  box.innerHTML = `
    <div class="mg-header-row">
      <span class="mg-type-badge">${meta.ikon} ${meta.judul}</span>
      <button type="button" class="mg-reset-btn" onclick="ulangMinigameSubbab(${idx})">↻ Ulang</button>
    </div>
    <p class="mg-instruction">${formatTeksMinigameAman(mg.instruksi)}</p>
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
        penjelasan: "Ketuk tab **⚡ W Tips** di bagian atas untuk melihat 6 kartu taktis yang mewakili seluruh kategori tag (`#Shortcut`, `#JembatanKeledai`, `#KonsepInti`, `#AntiJebakan`, `#Analogi`, `#Mindset`). Coba juga tombol **Mode SKS (Pra-Ujian)** untuk menyaring kartu hafalan cepat!"
      }
    ],
    w_tips: DUMMY_W_TIPS,
    referensi_youtube: [
      {
        judul_topik: "Strategi Cepat Matematika & Penalaran Kuantitatif UTBK",
        fokus_belajar: "Penerapan trik eliminasi opsi dan shortcut rumus pecahan linear.",
        kata_kunci_youtube: "trik cepat penalaran kuantitatif utbk snbt"
      }
    ],
    kuis: [
      {
        tingkat: "MUDAH",
        pertanyaan: "Berapakah nilai dari $\\sqrt{(-7)^2}$ berdasarkan prinsip nilai mutlak pada W Tips #AntiJebakan?",
        opsi: ["7", "-7", "49", "-49", "0"],
        jawaban_benar: 0,
        pembahasan: "Karena $\\sqrt{x^2} = |x|$, maka $\\sqrt{(-7)^2} = |-7| = 7$."
      }
    ]
  };
  sudahDidownload = true;
  tampilkanRuangBelajar(demoMateri);
  const tabWTipsBtn = document.querySelectorAll(".ws-tab-btn")[1];
  bukaTab("tab-wtips", tabWTipsBtn);
}

// =========================================================
// DUAL-ARCHITECTURE PAYLOAD ADAPTER (v4.0 -> FRONTEND)
// =========================================================
function renderCleanMatrixTable(matrix) {
  if (!matrix || !Array.isArray(matrix.headers) || !Array.isArray(matrix.rows) || matrix.rows.length === 0) {
    return "";
  }
  const ths = matrix.headers
    .map(h => `<th style="padding:8px 10px;background:#e2e8f0;text-align:left;border:1px solid #cbd5e1;">${h}</th>`)
    .join("");
  const trs = matrix.rows
    .map(
      row =>
        `<tr>${row
          .map(cell => `<td style="padding:8px 10px;border:1px solid #cbd5e1;">${window.marked ? marked.parseInline(String(cell ?? "")) : String(cell ?? "")}</td>`)
          .join("")}</tr>`
    )
    .join("");

  return `
    <div style="overflow-x:auto;margin:12px 0;">
      ${matrix.title ? `<div style="font-weight:700;font-size:0.9rem;margin-bottom:6px;">📊 ${matrix.title}</div>` : ""}
      <table style="width:100%;border-collapse:collapse;font-size:0.9rem;background:#fff;">
        <thead><tr>${ths}</tr></thead>
        <tbody>${trs}</tbody>
      </table>
    </div>`;
}

function buildRichUnitHTML(unit) {
  let html = "";

  if (unit.webbel_narrative_hook?.story_text) {
    html += `
      <div class="webbel-hook-box" style="background:linear-gradient(135deg,#fff7ed,#ffedd5);border:1px solid #fdba74;border-radius:12px;padding:12px 16px;margin-bottom:16px;">
        <div style="font-weight:700;color:#c2410c;margin-bottom:4px;">🦊 Analogi Webbel: ${unit.webbel_narrative_hook.analogy_title || "Konsep Dasar"}</div>
        <div style="color:#431407;font-size:0.94rem;">${unit.webbel_narrative_hook.story_text}</div>
      </div>`;
  }

  if (unit.concept_explanation) {
    const highlighted = String(unit.concept_explanation).replace(
      /\[KOREKSI\]/g,
      `<span style="background:#dc2626;color:#fff;font-weight:700;font-size:0.75rem;padding:2px 7px;border-radius:6px;vertical-align:middle;">KOREKSI</span>`
    );
    html += `<div class="unit-concept-body" style="margin-bottom:16px;line-height:1.7;">${window.marked ? marked.parse(highlighted) : highlighted}</div>`;
  }

  if (Array.isArray(unit.mid_chapter_tables) && unit.mid_chapter_tables.length > 0) {
    unit.mid_chapter_tables.forEach(tbl => {
      html += renderCleanMatrixTable(tbl);
    });
  }

  if (unit.micronote_callout) {
    html += `
      <div class="micronote-box" style="background:#eff6ff;border-left:4px solid #2563eb;padding:10px 14px;border-radius:8px;margin-bottom:16px;">
        <strong>💡 MicroNote Kritis:</strong> ${window.marked ? marked.parseInline(unit.micronote_callout) : unit.micronote_callout}
      </div>`;
  }

  if (Array.isArray(unit.zero_skip_worked_examples) && unit.zero_skip_worked_examples.length > 0) {
    unit.zero_skip_worked_examples.forEach((ex, i) => {
      const stepsHtml = (ex.step_by_step_derivation || [])
        .map(st => `<li style="margin-bottom:6px;">${window.marked ? marked.parseInline(st) : st}</li>`)
        .join("");

      const mbsHtml = renderCleanMatrixTable(ex.mbs_table);

      html += `
        <div class="worked-example-card" style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:14px 16px;margin-bottom:16px;">
          <div style="font-weight:700;color:#0f172a;margin-bottom:8px;">📐 Contoh Terpandu Zero-Skip #${i + 1}</div>
          <div style="margin-bottom:10px;">${window.marked ? marked.parse(ex.problem_statement || "") : (ex.problem_statement || "")}</div>
          <ol style="padding-left:20px;margin-bottom:10px;">${stepsHtml}</ol>
          ${mbsHtml}
          <div style="background:#ecfdf5;border:1px solid #6ee7b7;color:#065f46;padding:8px 12px;border-radius:8px;font-weight:600;">
            ✅ Hasil Akhir: ${window.marked ? marked.parseInline(ex.final_answer || "") : (ex.final_answer || "")}
          </div>
        </div>`;
    });
  }

  if (Array.isArray(unit.deep_mechanisms) && unit.deep_mechanisms.length > 0) {
    unit.deep_mechanisms.forEach(mech => {
      const steps = (mech.causal_steps || [])
        .map(s => `<li style="margin-bottom:6px;">${window.marked ? marked.parseInline(s) : s}</li>`)
        .join("");
      html += `
        <div class="causal-chain-card" style="background:#f0fdf4;border:1px solid #86efac;border-radius:12px;padding:14px 16px;margin-bottom:16px;">
          <div style="font-weight:700;color:#166534;margin-bottom:8px;">🔗 Rantai Kausal: ${mech.mechanism_title}</div>
          <ul style="padding-left:18px;margin:0;">${steps}</ul>
        </div>`;
    });
  }

  if (unit.comparison_matrix?.headers?.length && unit.comparison_matrix?.rows?.length) {
    html += renderCleanMatrixTable(unit.comparison_matrix);
  }

  if (Array.isArray(unit.verbatim_source_anchors) && unit.verbatim_source_anchors.length > 0) {
    const anchorsHtml = unit.verbatim_source_anchors
      .map(a => `<li><strong>${a.reference}:</strong> “${a.exact_content}”</li>`)
      .join("");
    html += `
      <div class="verbatim-anchors-box" style="background:#faf5ff;border-left:4px solid #9333ea;padding:10px 14px;border-radius:8px;margin-bottom:16px;">
        <div style="font-weight:700;color:#6b21a8;margin-bottom:4px;">📌 Jangkar Referensi & Pasal Eksak</div>
        <ul style="padding-left:18px;margin:0;font-size:0.92rem;">${anchorsHtml}</ul>
      </div>`;
  }

  if (Array.isArray(unit.cognitive_traps) && unit.cognitive_traps.length > 0) {
    unit.cognitive_traps.forEach(trap => {
      html += `
        <div class="cognitive-trap-card" style="background:#fffbeb;border:1px solid #fcd34d;border-radius:12px;padding:14px 16px;margin-bottom:16px;">
          <div style="font-weight:700;color:#b45309;margin-bottom:6px;">⚠️ Jebakan Kognitif: ${trap.trap_title}</div>
          <p style="margin:0 0 6px;"><strong>Titik Buta Siswa:</strong> ${window.marked ? marked.parseInline(trap.why_students_fail || "") : (trap.why_students_fail || "")}</p>
          <p style="margin:0 0 8px;"><strong>Aturan Anti-Jebakan:</strong> ${window.marked ? marked.parseInline(trap.resolution_rule || "") : (trap.resolution_rule || "")}</p>
          ${
            trap.mini_case_example
              ? `<div style="background:#fff;border:1px dashed #f59e0b;padding:10px;border-radius:8px;font-size:0.92rem;">
                  <div><strong>Studi Kasus Mini:</strong> ${window.marked ? marked.parseInline(trap.mini_case_example.case_prompt || "") : (trap.mini_case_example.case_prompt || "")}</div>
                  <div style="margin-top:4px;color:#065f46;"><strong>Solusi Tepat:</strong> ${window.marked ? marked.parseInline(trap.mini_case_example.case_solution || "") : (trap.mini_case_example.case_solution || "")}</div>
                </div>`
              : ""
          }
        </div>`;
    });
  }

  if (unit.unit_core_anchor) {
    html += `
      <div class="unit-core-anchor-box" style="background:#f1f5f9;border-left:4px solid #0f172a;padding:10px 14px;border-radius:8px;margin-top:12px;font-size:0.93rem;">
        ${window.marked ? marked.parseInline(unit.unit_core_anchor) : unit.unit_core_anchor}
      </div>`;
  }

  return html;
}

function buildQuizExplanationHTML(q) {
  let html = `<div>${window.marked ? marked.parse(q.step_by_step_solution || "") : (q.step_by_step_solution || "")}</div>`;
  if (q.misconception_map && typeof q.misconception_map === "object") {
    const labels = ["A", "B", "C", "D", "E"];
    const items = Object.entries(q.misconception_map)
      .map(([idx, reason]) => `<li><strong>Opsi ${labels[Number(idx)] || idx}:</strong> ${window.marked ? marked.parseInline(String(reason)) : String(reason)}</li>`)
      .join("");
    html += `
      <div style="margin-top:10px;padding:10px 12px;background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;">
        <div style="font-weight:700;margin-bottom:4px;">🧭 Peta Miskonsepsi Opsi:</div>
        <ul style="padding-left:18px;margin:0;font-size:0.9rem;">${items}</ul>
      </div>`;
  }
  return html;
}

function normalizeWebbelPayload(raw) {
  if (!raw || typeof raw !== "object") return {};
  const meta = raw.architecture_meta || {};
  const diag = raw.diagnostic_manifest || {};

  const alertBanner = diag.errata_summary_alert?.has_source_errors
    ? `<div class="errata-alert-banner" style="background:#fef2f2;border-left:4px solid #ef4444;padding:12px 16px;border-radius:10px;margin-bottom:14px;color:#991b1b;font-size:0.92rem;">
        <strong>⚠️ Audit Otomatis Webbel:</strong> ${diag.errata_summary_alert.banner_message}
       </div>`
    : "";

  return {
    subject: meta.subject || raw.subject || "Materi Belajar",
    title: meta.title || raw.title || "Ruang Belajar Webbel",
    domainMode: meta.domain_mode || "NARRATIVE_DESCRIPTIVE",
    summary: alertBanner + (diag.executive_summary || raw.summary || ""),
    prerequisites: diag.prerequisites || [],
    learningTargets: diag.learning_targets || [],
    macroConceptMap: diag.macro_concept_map || [],
    linearLearningPath: diag.linear_learning_path || "",
    learningPath: diag.recommended_learning_path || [],
    tripleClosing: diag.triple_closing || null,
    examMemorizationTable: diag.exam_memorization_table || null,
    commonMistakesAudit: diag.common_mistakes_audit || [],
    formulaCheatSheetLine: diag.formula_cheat_sheet_line || null,
    sourceDisclaimer: diag.source_disclaimer || "",
    errataLog: raw.errata_audit_log || [],

    formulas: (raw.formulas || []).map(f => ({
      name: f.name,
      formula: f.latex || f.formula || "",
      description: f.description || "",
      variables: f.variables || []
    })),
    definitions: raw.definitions || [],

    chapters: (raw.learning_units || raw.chapters || []).map((u, idx) => ({
      id: u.unit_id || `UNIT-${idx + 1}`,
      index: u.chapter_index || idx + 1,
      title: u.title,
      contentHTML: buildRichUnitHTML(u, meta.domain_mode),
      minigame: u.subbab_minigame || null
    })),

    tips: raw.w_tips || raw.tips || [],
    visuals: raw.visual_steps || raw.visuals || [],
    videos: raw.videos || [],
    quiz: (raw.quizzes || raw.quiz || []).map(q => ({
      question: q.question_text || q.question,
      options: q.options || [],
      answer: typeof q.correct_index === "number" ? q.correct_index : q.answer,
      bloom: q.bloom_level || "C4",
      explanation: buildQuizExplanationHTML(q)
    }))
  };
}

function adaptDualArchitecturePayload(raw) {
  if (!raw || typeof raw !== "object") return raw;
  const isDualArchitecture = !!(
    raw.architecture_meta ||
    raw.diagnostic_manifest ||
    Array.isArray(raw.learning_units)
  );
  if (!isDualArchitecture) return raw;

  const normalized = normalizeWebbelPayload(raw);
  const toText = value => (value == null ? "" : String(value));

  const formulas = (normalized.formulas || []).map(f => ({
    nama: toText(f.name || "Rumus"),
    rumus_latex: normalisasiLatexRumus(toText(f.formula)),
    turunan: toText(f.turunan || ""),
    simbol: (f.variables || []).map(v => {
      if (typeof v === "string") return { simbol: "", arti: v };
      const unitSuffix = v.unit ? ` (${v.unit})` : "";
      return {
        simbol: toText(v.symbol || v.simbol || v.name || ""),
        arti: toText(v.meaning || v.arti || v.description || v.value || "") + unitSuffix
      };
    }),
    kapan_dipakai: toText(f.description || "Gunakan sesuai variabel yang diketahui pada soal.")
  }));

  const definitions = (normalized.definitions || []).map(d => ({
    istilah: toText(d.term || d.istilah || d.name || d.title || ""),
    definisi: toText(d.definition || d.definisi || d.description || d.meaning || "")
  }));

  const quizzes = (normalized.quiz || []).map(q => {
    let answer = q.answer;
    if (typeof answer === "string") {
      const letter = answer.trim().toUpperCase().match(/[A-E]/);
      if (letter) answer = { A: 0, B: 1, C: 2, D: 3, E: 4 }[letter[0]];
      else if (/^\d+$/.test(answer.trim())) answer = Number(answer);
    }
    return {
      tingkat: toText(q.bloom || "C4").toUpperCase(),
      pertanyaan: toText(q.question),
      opsi: Array.isArray(q.options) ? q.options : [],
      jawaban_benar: Number.isInteger(answer) ? answer : 0,
      pembahasan: toText(q.explanation)
    };
  });

  const videos = (normalized.videos || []).map(v => {
    const channelPrefix = v.channel_suggestion ? `[Kanal: ${v.channel_suggestion}] ` : "";
    return {
      judul_topik: toText(v.title || v.judul_topik || v.topic || "Video pendukung"),
      fokus_belajar: channelPrefix + toText(v.why_watch || v.focus || v.fokus_belajar || v.description || "Video penjelasan konsep terkait."),
      kata_kunci_youtube: toText(v.youtube_query || v.keyword || v.kata_kunci_youtube || v.title || ""),
      url_langsung: toText(v.search_url || "")
    };
  });

  const visualSteps = (normalized.visuals || []).map((v, i) => ({
    label_pendek: toText(v.label_pendek || v.formula_or_key_label || v.label || v.title || `Tahap ${i + 1}`).slice(0, 24),
    judul: toText(v.title || v.judul || v.label || `Tahap ${i + 1}`),
    penjelasan: toText(v.explanation || v.penjelasan || v.description || ""),
    contoh: toText(v.example || v.contoh || v.formula_or_key_label || "")
  }));

  const judulMateri = toText(normalized.title || raw.title || "Materi Belajar");
  const babMateri = (normalized.chapters || []).map((chapter, i) => ({
    subjudul: toText(chapter.title || `Sub-Bab ${i + 1}`),
    penjelasan: toText(chapter.contentHTML || "")
  }));

  // Tambahkan sub-bab penutup diagnostik v4.0 jika tersedia
  let closingHtml = "";
  if (normalized.formulaCheatSheetLine?.formulas_compact) {
    closingHtml += `
      <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:14px;margin-bottom:14px;">
        <div style="font-weight:800;color:#1d4ed8;margin-bottom:6px;">⚡ Lembar Contekan Rumus & Alur Strategi</div>
        <div style="margin-bottom:6px;">${window.marked ? marked.parse(normalized.formulaCheatSheetLine.formulas_compact) : normalized.formulaCheatSheetLine.formulas_compact}</div>
        ${normalized.formulaCheatSheetLine.strategy_chain ? `<div style="font-size:0.92rem;color:#1e3a8a;">${window.marked ? marked.parseInline(normalized.formulaCheatSheetLine.strategy_chain) : normalized.formulaCheatSheetLine.strategy_chain}</div>` : ""}
      </div>`;
  }
  if (Array.isArray(normalized.commonMistakesAudit) && normalized.commonMistakesAudit.length > 0) {
    const items = normalized.commonMistakesAudit
      .map(m => `<li style="margin-bottom:5px;">${window.marked ? marked.parseInline(String(m)) : String(m)}</li>`)
      .join("");
    closingHtml += `
      <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:12px;padding:14px;margin-bottom:14px;">
        <div style="font-weight:800;color:#b91c1c;margin-bottom:6px;">🚨 Audit Kesalahan Klasik Ujian</div>
        <ul style="padding-left:18px;margin:0;color:#7f1d1d;">${items}</ul>
      </div>`;
  }
  if (normalized.examMemorizationTable?.headers?.length && normalized.examMemorizationTable?.rows?.length) {
    closingHtml += renderCleanMatrixTable(normalized.examMemorizationTable);
  }
  if (normalized.tripleClosing) {
    const tc = normalized.tripleClosing;
    const pillars = Array.isArray(tc.core_pillars)
      ? tc.core_pillars.map(p => `<li style="margin-bottom:4px;">${window.marked ? marked.parseInline(String(p)) : String(p)}</li>`).join("")
      : "";
    closingHtml += `
      <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:14px;margin-bottom:14px;">
        <div style="font-weight:800;color:#166534;margin-bottom:6px;">🎯 Pilar Inti & Strategi Penguasaan</div>
        ${pillars ? `<ul style="padding-left:18px;margin-bottom:8px;">${pillars}</ul>` : ""}
        ${tc.study_methodology ? `<p style="margin:0 0 6px;">${window.marked ? marked.parseInline(tc.study_methodology) : tc.study_methodology}</p>` : ""}
        ${tc.next_step_hook ? `<p style="margin:0;font-weight:700;color:#15803d;">👉 ${window.marked ? marked.parseInline(tc.next_step_hook) : tc.next_step_hook}</p>` : ""}
      </div>`;
  }

  if (closingHtml) {
    babMateri.push({
      subjudul: "Rangkuman Strategis & Audit Kesiapan Ujian",
      penjelasan: closingHtml
    });
  }

  const rawMinigames = (normalized.chapters || []).map(chapter => chapter.minigame);
  if (closingHtml) {
    rawMinigames.push(null);
  }

  return {
    ...raw,
    bidang: toText(normalized.subject || raw.subject || "Umum"),
    judul: judulMateri,
    ringkasan_eksekutif: toText(normalized.summary),
    teks_sumber: toText(raw.source_text || raw.teks_sumber || ""),
    rumus_utama: formulas,
    definisi_kunci: definitions,
    bab_materi: babMateri,
    minigame_subbab: rawMinigames,
    kuis: quizzes,
    w_tips: normalisasiDaftarWTips(normalized.tips || [], judulMateri),
    visual_interaktif: {
      judul_visual: toText(raw.visual_title || raw.visual_interaktif?.judul_visual || `Peta Konsep: ${judulMateri}`),
      subjudul_visual: toText(raw.visual_subtitle || raw.visual_interaktif?.subjudul_visual || "Ketuk bagian pada kanvas atau gunakan tombol navigasi untuk mengamati setiap rumus & konsep."),
      tahapan: visualSteps
    },
    referensi_youtube: videos
  };
}

// =========================================================
// RENDER RUANG BELAJAR UTAMA
// =========================================================
function tampilkanRuangBelajar(data) {
  data = adaptDualArchitecturePayload(data);
  materiAktif = data;
  daftarSoal = data.kuis || [];
  indexSoalAktif = 0;
  jawabanUser = {};
  riwayatChatTutor = [
    {
      role: "system",
      content: `Kamu adalah Tutor AI Webbel yang ramah dan jelas. Jawab pertanyaan siswa secara terstruktur dan 100% dalam Bahasa Indonesia (tanpa menampilkan proses berpikir) berdasarkan materi berikut.\nATURAN PENULISAN RUMUS: Gunakan sintaks LaTeX standar ($...$ untuk simbol/rumus di dalam kalimat, dan $$...$$ pada baris tersendiri untuk rumus utama). DILARANG membungkus rumus dengan tanda backtick (\`) dan hindari simbol markdown berlebihan.\nJudul: ${data.judul}\nRingkasan: ${data.ringkasan_eksekutif}\nSumber: ${(data.teks_sumber || "").slice(0, 12000)}`
    }
  ];

  document.getElementById("ws-subject").innerText = bersihkanNoiseDanTag(data.bidang || "Umum");
  document.getElementById("ws-title").innerText = bersihkanNoiseDanTag(data.judul || "Ruang Belajar");
  document.getElementById("quiz-count-badge").innerText = daftarSoal.length;

  // 1. Ringkasan Utama
  const summaryEl = document.getElementById("exec-summary-content");
  const rawSummary = String(data.ringkasan_eksekutif || "");
  if (/<div\b/i.test(rawSummary)) {
    summaryEl.innerHTML = rawSummary;
    renderKaTeXSafe(summaryEl);
  } else {
    renderKontenDenganMath(rawSummary, summaryEl, false);
  }

  // 2. Papan Rumus Utama
  const formulasWrapper = document.getElementById("formulas-showcase-wrapper");
  const listRumus = Array.isArray(data.rumus_utama) ? data.rumus_utama : [];
  if (listRumus.length > 0) {
    const cardsHtml = listRumus.map((r, idx) => {
      const cleanLatex = normalisasiLatexRumus(r.rumus_latex || "");
      const simbolTags = (r.simbol || [])
        .map(s => `<span class="symbol-tag">${formatInlineMathSafe(s.simbol)}: ${formatInlineMathSafe(s.arti)}</span>`)
        .join("");

      return `
        <div class="formula-card">
          <div class="formula-card-top">
            <span class="formula-name">${idx + 1}. ${r.nama}</span>
            <button type="button" class="btn-visual-formula" onclick="bukaVisualisasiRumusTertentu(${idx})">
              🎬 Visualisasikan
            </button>
          </div>
          <div class="formula-math-display">$$${cleanLatex}$$</div>
          ${r.turunan ? `<div class="formula-derivation"><strong>Bentuk Turunan / Variasi:</strong> ${formatInlineMathSafe(r.turunan)}</div>` : ""}
          ${simbolTags ? `<div class="formula-symbols">${simbolTags}</div>` : ""}
          ${r.kapan_dipakai ? `<div class="formula-usage">💡 <strong>Kapan dipakai:</strong> ${formatInlineMathSafe(r.kapan_dipakai)}</div>` : ""}
        </div>
      `;
    }).join("");

    formulasWrapper.innerHTML = `
      <div class="formulas-section">
        <div class="section-heading-clean" style="color:var(--blue-primary);">📐 Papan Rumus Utama (${listRumus.length} Rumus)</div>
        <div class="formulas-grid">${cardsHtml}</div>
      </div>
    `;
    renderKaTeXSafe(formulasWrapper);
  } else {
    formulasWrapper.innerHTML = "";
  }

  // 3. Istilah & Konsep Penting
  const defWrapper = document.getElementById("definitions-wrapper");
  const listDef = Array.isArray(data.definisi_kunci) ? data.definisi_kunci : [];
  if (listDef.length > 0) {
    const defCards = listDef.map(d => `
      <div class="def-card">
        <strong>${d.istilah}</strong>
        <span>${d.definisi}</span>
      </div>
    `).join("");
    defWrapper.innerHTML = `
      <div class="definitions-section">
        <div class="section-heading-clean">📌 Istilah & Konsep Penting</div>
        <div class="def-grid">${defCards}</div>
      </div>
    `;
    renderKaTeXSafe(defWrapper);
  } else {
    defWrapper.innerHTML = "";
  }

  // 4. Laci Sub-Bab & Minigame Sub-Bab
  const toolbarWrapper = document.getElementById("chapters-toolbar-wrapper");
  const chaptersEl = document.getElementById("chapters-container");
  chaptersEl.innerHTML = "";

  const daftarBab = Array.isArray(data.bab_materi) && data.bab_materi.length > 0
    ? data.bab_materi
    : [{ subjudul: data.judul || "Materi Utama", penjelasan: data.ringkasan_eksekutif || "" }];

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
    const teksBersihBab = bersihkanNoiseDanTag(bab.penjelasan || "");
    card.innerHTML = `
      <button type="button" class="chapter-header-btn" aria-expanded="true" onclick="toggleLaciSubbab(${idx})">
        <div class="chapter-header-left">
          <span class="chapter-num">${idx + 1}</span>
          <div class="chapter-title-wrap">
            <span class="chapter-title-text">${bersihkanNoiseDanTag(bab.subjudul)}</span>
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
    const bodyTarget = card.querySelector(".chapter-body");
    if (/<div\b/i.test(teksBersihBab)) {
      bodyTarget.innerHTML = teksBersihBab;
      renderKaTeXSafe(bodyTarget);
    } else {
      renderKontenDenganMath(teksBersihBab, bodyTarget, false);
    }
    chaptersEl.appendChild(card);
    renderMinigameSubbab(idx);
  });
  updateProgresMinigameToolbar();

  // 5. Visual & Animasi Interaktif
  const visualObj = (data.visual_interaktif && Array.isArray(data.visual_interaktif.tahapan) && data.visual_interaktif.tahapan.length > 0)
    ? data.visual_interaktif
    : bangunFallbackVisualDariMateri(data);
  data.visual_interaktif = visualObj;
  mulaiMesinVisual(visualObj, listRumus);

  // 6. Referensi Video YouTube (Auto-generate jika kosong)
  const vidContainer = document.getElementById("video-list-container");
  vidContainer.innerHTML = "";
  const daftarVideo = (Array.isArray(data.referensi_youtube) && data.referensi_youtube.length > 0)
    ? data.referensi_youtube
    : [
        {
          judul_topik: `Konsep Dasar: ${data.judul}`,
          fokus_belajar: `Penjelasan inti dan kerangka dasar materi ${data.judul} (${data.bidang || "Umum"}).`,
          kata_kunci_youtube: `${data.judul} ${data.bidang || ""} konsep dasar`.trim()
        },
        {
          judul_topik: `Pembahasan Contoh Soal: ${data.judul}`,
          fokus_belajar: `Latihan soal bertahap dan trik menyelesaikan soal ${data.judul}.`,
          kata_kunci_youtube: `${data.judul} pembahasan contoh soal utbk`.trim()
        },
        {
          judul_topik: `Pendalaman Sub-Bab: ${daftarBab[0]?.subjudul || data.judul}`,
          fokus_belajar: `Simak penjelasan visual dan studi kasus mendalam untuk memperkuat pemahaman.`,
          kata_kunci_youtube: `${daftarBab[0]?.subjudul || data.judul} materi pembelajaran`.trim()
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
        <h4>${bersihkanNoiseDanTag(vid.judul_topik)}</h4>
        <p>${bersihkanNoiseDanTag(vid.fokus_belajar || "Klik tombol di samping untuk mencari video penjelasan di YouTube.")}</p>
      </div>
      <a href="${queryUrl}" target="_blank" rel="noopener noreferrer" class="btn-yt-watch">
        ▶ Tonton di YouTube
      </a>
    `;
    vidContainer.appendChild(card);
  });

  // 7. W Tips (Tab Utama + Panel Samping)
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

  // 8. Mini Tutor AI & Arena Kuis
  document.getElementById("tutor-chat-box").innerHTML = `
    <div class="tutor-msg ai">
      Halo! Materi <strong>${bersihkanNoiseDanTag(data.judul)}</strong> sudah siap. Ada bagian yang ingin ditanyakan atau dijelaskan lebih sederhana?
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
  renderRiwayatTerakhir();
  window.scrollTo(0, 0);
}

// =========================================================
// GENERATOR VISUAL INTERAKTIF TERVALIDASI (100% ANTI-BLANK)
// =========================================================
function bangunFallbackVisualDariMateri(dataMateri) {
  const tahapan = [];
  (dataMateri.bab_materi || []).slice(0, 6).forEach((bab, idx) => {
    const teksBersih = bersihkanNoiseDanTag(bab.penjelasan || "").replace(/[#>*`]/g, "");
    const kalimat = teksBersih.split(/\n+/).map(s => s.trim()).filter(Boolean);
    const deskripsi = kalimat.slice(0, 2).join(" ").slice(0, 260) || `Penjelasan konsep ${bab.subjudul}.`;
    const contohLine = kalimat.find(k => /contoh|tuladha|misal|rumus/i.test(k)) || kalimat[2] || `Penerapan konsep ${bab.subjudul} dalam konteks materi ${dataMateri.judul}.`;

    tahapan.push({
      label_pendek: bab.subjudul.split(/[:\-–(]/)[0].trim().slice(0, 22) || `Tahap ${idx + 1}`,
      judul: bab.subjudul,
      penjelasan: deskripsi,
      contoh: contohLine.slice(0, 220)
    });
  });

  if (tahapan.length === 0) {
    tahapan.push({
      label_pendek: (dataMateri.judul || "Konsep").slice(0, 22),
      judul: dataMateri.judul || "Konsep Inti",
      penjelasan: dataMateri.ringkasan_eksekutif || "Konsep inti pembelajaran.",
      contoh: "Pelajari setiap sub-bab untuk memahami penerapannya."
    });
  }

  return {
    judul_visual: `Peta Konsep: ${dataMateri.judul}`,
    subjudul_visual: "Ketuk setiap simpul konsep pada kanvas untuk melihat hubungan dan contohnya.",
    tahapan
  };
}

async function buatDataVisualInteraktif(dataMateri, konteksBersih) {
  const promptVisual = `Buat skenario peta alur konsep interaktif dalam Bahasa Indonesia 100% untuk materi "${dataMateri.judul}" (${dataMateri.bidang}).
Berdasarkan materi berikut:
"""
${konteksBersih.slice(0, 7500)}
"""
ATURAN PENTING:
- Keluarkan HANYA JSON Object valid tanpa teks tambahan.
- Jika menulis rumus atau simbol LaTeX di dalam string JSON, WAJIB gunakan backslash ganda (contoh: "\\\\frac{a}{b}", "\\\\sqrt{x}", "\\\\alpha") agar JSON valid 100%.

Format JSON:
{
  "judul_visual": "Judul singkat peta konsep",
  "subjudul_visual": "Satu kalimat petunjuk interaksi untuk siswa",
  "tahapan": [
    {
      "label_pendek": "Label maks 3 kata",
      "judul": "Judul lengkap tahap/konsep ke-1",
      "penjelasan": "Penjelasan jelas 2 kalimat dalam Bahasa Indonesia",
      "contoh": "Contoh konkret atau rumus singkat sesuai materi"
    }
  ]
}
Buat 4 sampai 6 tahapan yang runtut sesuai alur materi.`;

  try {
    const raw = await panggilLiteLLM("tier-ringan", [{ role: "user", content: promptVisual }], 0.2, false, 2500);
    let parsed = parseJSONAmanDenganLaTeX(raw);
    if (!parsed && typeof ekstrakJSONDenganAutoRepair === "function") {
      parsed = await ekstrakJSONDenganAutoRepair(raw);
    }
    if (parsed && Array.isArray(parsed.tahapan) && parsed.tahapan.length >= 2) {
      const tahapanValid = parsed.tahapan
        .filter(t => t && (t.judul || t.label_pendek))
        .slice(0, 6)
        .map((t, idx) => ({
          label_pendek: String(t.label_pendek || t.judul || `Konsep ${idx + 1}`).slice(0, 24),
          judul: String(t.judul || t.label_pendek || `Konsep ${idx + 1}`),
          penjelasan: String(t.penjelasan || ""),
          contoh: String(t.contoh || "")
        }));
      if (tahapanValid.length >= 2) {
        return {
          judul_visual: String(parsed.judul_visual || `Peta Konsep: ${dataMateri.judul}`),
          subjudul_visual: String(parsed.subjudul_visual || "Ketuk bagian pada kanvas atau gunakan tombol navigasi."),
          tahapan: tahapanValid
        };
      }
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

function bukaVisualisasiRumusTertentu(idxRumus) {
  const tabAnimBtn = document.querySelectorAll(".ws-tab-btn")[2];
  bukaTab("tab-animasi", tabAnimBtn);
  if (visualRumusList.length > 0) {
    visualModeAktif = "rumus";
    visualIndexAktif = Math.max(0, Math.min(idxRumus, visualRumusList.length - 1));
    document.querySelectorAll(".visual-mode-btn").forEach(b => {
      b.classList.toggle("active", b.dataset.vmode === "rumus");
    });
    renderPanelDetailVisual();
    resetTimerAutoplayVisual();
  }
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
  const descEl = document.getElementById("visual-detail-desc");
  const exEl = document.getElementById("visual-detail-example");
  const pillsEl = document.getElementById("visual-step-pills");

  if (visualModeAktif === "rumus" && visualRumusList.length > 0) {
    const r = visualRumusList[visualIndexAktif];
    document.getElementById("visual-step-counter").innerText = `Rumus ${visualIndexAktif + 1} / ${list.length}`;
    document.getElementById("visual-detail-badge").innerText = `📐 RUMUS ${visualIndexAktif + 1} DARI ${list.length}`;
    document.getElementById("visual-detail-title").innerText = r.nama;

    if (spotlightBox && spotlightMath && spotlightLabel) {
      const cleanLatex = normalisasiLatexRumus(r.rumus_latex || "");
      spotlightBox.classList.remove("hidden");
      spotlightLabel.innerText = `📐 VISUALISASI RUMUS • ${r.nama.toUpperCase()}`;
      spotlightMath.innerHTML = `$$${cleanLatex}$$`;
      renderKaTeXSafe(spotlightBox);
    }

    const simbolDesc = (r.simbol && r.simbol.length > 0)
      ? r.simbol.map(s => (s.simbol ? `${formatInlineMathSafe(s.simbol)} = ${formatInlineMathSafe(s.arti)}` : formatInlineMathSafe(s.arti))).join(" • ")
      : (r.kapan_dipakai || "Pahami hubungan antarvariabel pada rumus utama ini.");

    if (descEl) {
      descEl.innerHTML = simbolDesc;
      renderKaTeXSafe(descEl);
    }

    if (exEl) {
      exEl.innerHTML = `💡 <strong>Penerapan:</strong> ${formatInlineMathSafe(r.kapan_dipakai || r.turunan || "Gunakan sesuai data yang diketahui.")}`;
      renderKaTeXSafe(exEl);
    }

    if (pillsEl) {
      pillsEl.innerHTML = list.map((item, idx) =>
        `<button type="button" class="visual-pill ${idx === visualIndexAktif ? "active" : ""}" onclick="pilihTahapVisual(${idx})">${idx + 1}. ${item.nama}</button>`
      ).join("");
    }
    return;
  }

  // Mode Peta Konsep
  if (spotlightBox) spotlightBox.classList.add("hidden");
  const item = list[visualIndexAktif];
  document.getElementById("visual-step-counter").innerText = `Tahap ${visualIndexAktif + 1} / ${list.length}`;
  document.getElementById("visual-detail-badge").innerText = `KONSEP ${visualIndexAktif + 1} DARI ${list.length}`;
  document.getElementById("visual-detail-title").innerText = item.judul || item.label_pendek || `Tahap ${visualIndexAktif + 1}`;

  if (descEl) {
    descEl.innerHTML = formatInlineMarkdownSafe(item.penjelasan || "");
    renderKaTeXSafe(descEl);
  }
  if (exEl) {
    if (item.contoh) {
      exEl.classList.remove("hidden");
      exEl.innerHTML = `📌 <strong>Contoh / Kunci:</strong> ${formatInlineMarkdownSafe(item.contoh)}`;
      renderKaTeXSafe(exEl);
    } else {
      exEl.classList.add("hidden");
    }
  }
  if (pillsEl) {
    pillsEl.innerHTML = list.map((t, idx) =>
      `<button type="button" class="visual-pill ${idx === visualIndexAktif ? "active" : ""}" onclick="pilihTahapVisual(${idx})">${idx + 1}. ${t.label_pendek || t.judul}</button>`
    ).join("");
  }
}

function setupCanvasInteraction() {
  const canvas = document.getElementById("visual-concept-canvas");
  if (!canvas || canvas.dataset.boundClick) return;
  canvas.dataset.boundClick = "1";

  canvas.addEventListener("click", (e) => {
    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    for (let i = 0; i < visualNodeCoords.length; i++) {
      const pt = visualNodeCoords[i];
      if (pt.type === "rect") {
        if (clickX >= pt.x && clickX <= pt.x + pt.w && clickY >= pt.y && clickY <= pt.y + pt.h) {
          pilihTahapVisual(i);
          return;
        }
      } else {
        const dist = Math.hypot(clickX - pt.x, clickY - pt.y);
        if (dist <= (pt.r || 30) + 12) {
          pilihTahapVisual(i);
          return;
        }
      }
    }
  });
}

function mulaiMesinVisual(visualObj, rumusList = []) {
  hentikanMesinVisual();
  visualDataAktif = visualObj;
  visualRumusList = Array.isArray(rumusList) ? rumusList : [];
  visualIndexAktif = 0;
  visualAutoplay = true;

  const titleEl = document.getElementById("visual-stage-title");
  const subEl = document.getElementById("visual-stage-subtitle");
  const switcher = document.getElementById("visual-mode-switcher");

  if (titleEl) titleEl.innerText = visualObj?.judul_visual || "Visualisasi Rumus & Peta Konsep";
  if (subEl) subEl.innerText = visualObj?.subjudul_visual || "Ketuk bagian pada kanvas atau gunakan tombol navigasi.";

  if (visualRumusList.length > 0) {
    visualModeAktif = "rumus";
    if (switcher) {
      switcher.classList.remove("hidden");
      switcher.querySelectorAll(".visual-mode-btn").forEach(b => {
        b.classList.toggle("active", b.dataset.vmode === "rumus");
      });
    }
  } else {
    visualModeAktif = "konsep";
    if (switcher) switcher.classList.add("hidden");
  }

  const autoBtn = document.getElementById("btn-visual-autoplay");
  if (autoBtn) autoBtn.innerText = "⏸ Jeda Otomatis";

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
        const rumusHuman = formatLatexJadiTeksBersih(rAktif.rumus_latex);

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
        ctx.fillText(`📐 RUMUS ${visualIndexAktif + 1}/${visualRumusList.length}: ${rAktif.nama.slice(0, 24)}`, boxPadX + 22, boxY + 21);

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

          const symText = formatLatexJadiTeksBersih(sim.simbol || `#${idx + 1}`).slice(0, 12);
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

          const artiBersih = formatLatexJadiTeksBersih(sim.arti || "");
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
// GENERATOR SOAL TERARAH 5 OPSI (A–E) & PENGACAK KUNCI OTOMATIS
// =========================================================
function acakOpsiDanKunci(opsiList, idxBenarAsli, prevIdxBenar = -1) {
  const bersih = opsiList.slice(0, 5).map(op =>
    String(op || "")
      .replace(/^[A-E][.)\]]\s*/i, "")
      .replace(/\s+/g, " ")
      .trim()
  );
  const validIdx = (idxBenarAsli >= 0 && idxBenarAsli < bersih.length) ? idxBenarAsli : 0;
  const teksBenar = bersih[validIdx];

  let kandidat = [...bersih];
  let hasilIdx = validIdx;

  for (let percobaan = 0; percobaan < 6; percobaan++) {
    kandidat = [...bersih];
    for (let i = kandidat.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [kandidat[i], kandidat[j]] = [kandidat[j], kandidat[i]];
    }
    hasilIdx = kandidat.indexOf(teksBenar);
    if (hasilIdx !== prevIdxBenar) break;
  }

  return {
    opsi: kandidat,
    jawaban_benar: hasilIdx >= 0 ? hasilIdx : 0
  };
}

function ekstrakBagianSoal(blok, tag, daftarTagBerikut) {
  const penanda = `===${tag}===`;
  const idxMulai = blok.indexOf(penanda);
  if (idxMulai === -1) return "";
  const awal = idxMulai + penanda.length;
  let akhir = blok.length;
  for (const nextTag of daftarTagBerikut) {
    const pos = blok.indexOf(`===${nextTag}===`, awal);
    if (pos !== -1 && pos < akhir) {
      akhir = pos;
    }
  }
  return blok.slice(awal, akhir).trim();
}

function parseBlokSoalTerstruktur(rawTeks, tingkatDefault, prevIdxBenarStart = -1) {
  let teks = (typeof rawTeks === "string" ? rawTeks : String(rawTeks || ""))
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/```[a-zA-Z]*\n?/g, "")
    .replace(/```/g, "")
    .trim();

  const hasil = [];
  let prevIdx = prevIdxBenarStart;
  const polaMetaTerlarang = /catatan pengguna|instruksi tambahan|file pdf|perintah pengguna/i;

  if (teks.includes("===SOAL_BARU===")) {
    const blokList = teks.split("===SOAL_BARU===").map(b => b.trim()).filter(Boolean);
    const urutanTag = ["PERTANYAAN", "OPSI_A", "OPSI_B", "OPSI_C", "OPSI_D", "OPSI_E", "KUNCI", "PEMBAHASAN"];

    for (const blok of blokList) {
      const pertanyaan = ekstrakBagianSoal(blok, "PERTANYAAN", urutanTag.slice(1))
        .replace(/^\d+[.)]\s*/, "")
        .trim();
      const opsiA = ekstrakBagianSoal(blok, "OPSI_A", urutanTag.slice(2));
      const opsiB = ekstrakBagianSoal(blok, "OPSI_B", urutanTag.slice(3));
      const opsiC = ekstrakBagianSoal(blok, "OPSI_C", urutanTag.slice(4));
      const opsiD = ekstrakBagianSoal(blok, "OPSI_D", urutanTag.slice(5));
      const opsiE = ekstrakBagianSoal(blok, "OPSI_E", urutanTag.slice(6));
      const kunciRaw = ekstrakBagianSoal(blok, "KUNCI", urutanTag.slice(7)).toUpperCase();
      const pembahasan = ekstrakBagianSoal(blok, "PEMBAHASAN", []) || "Jawaban sesuai dengan konsep pada materi pelajaran.";

      const opsiMentah = [opsiA, opsiB, opsiC, opsiD, opsiE].filter(Boolean);
      if (!pertanyaan || opsiMentah.length < 5) continue;
      if (polaMetaTerlarang.test(pertanyaan) || opsiMentah.some(o => polaMetaTerlarang.test(o))) continue;

      const hurufMatch = kunciRaw.match(/[A-E]/);
      const mapHuruf = { A: 0, B: 1, C: 2, D: 3, E: 4 };
      const idxBenarAsli = hurufMatch ? mapHuruf[hurufMatch[0]] : 0;

      const teracak = acakOpsiDanKunci(opsiMentah, idxBenarAsli, prevIdx);
      prevIdx = teracak.jawaban_benar;

      hasil.push({
        tingkat: tingkatDefault.toUpperCase(),
        pertanyaan,
        opsi: teracak.opsi,
        jawaban_benar: teracak.jawaban_benar,
        pembahasan: pembahasan.trim()
      });
    }
  }

  if (hasil.length === 0) {
    const parsed = parseJSONAmanDenganLaTeX(teks);
    const arr = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.soal) ? parsed.soal : []);
    for (const item of arr) {
      if (!item || typeof item.pertanyaan !== "string" || !Array.isArray(item.opsi) || item.opsi.length < 5) continue;
      if (polaMetaTerlarang.test(item.pertanyaan)) continue;
      let idxAsli = Number(item.jawaban_benar);
      if (Number.isNaN(idxAsli)) {
        const m = String(item.jawaban_benar || "A").toUpperCase().match(/[A-E]/);
        idxAsli = m ? { A: 0, B: 1, C: 2, D: 3, E: 4 }[m[0]] : 0;
      }
      const teracak = acakOpsiDanKunci(item.opsi, idxAsli, prevIdx);
      prevIdx = teracak.jawaban_benar;
      hasil.push({
        tingkat: tingkatDefault.toUpperCase(),
        pertanyaan: item.pertanyaan.trim(),
        opsi: teracak.opsi,
        jawaban_benar: teracak.jawaban_benar,
        pembahasan: String(item.pembahasan || "Jawaban sesuai konsep pada materi pelajaran.").trim()
      });
    }
  }

  return hasil;
}

async function buatPaketSoalTerarah(tierAwal, tingkat, jumlahTarget, judulMateri, mapel, konteksMateriBersih, onProgress = null) {
  const panduanTingkat = {
    "MUDAH": `TINGKAT MUDAH (Pemahaman Konsep & Fakta Dasar):
- Uji pengertian konsep pokok, arti istilah kunci, atau ciri utama secara langsung dan jelas.
- Pertanyaan harus lugas dan spesifik terhadap istilah/konsep dalam materi "${judulMateri}".`,
    "SEDANG": `TINGKAT SEDANG (Penerapan Konsep & Analisis Hubungan):
- Uji kemampuan mengidentifikasi struktur/unsur, membedakan jenis/klasifikasi, atau menerapkan aturan materi pada contoh peristiwa/kalimat konkret.
- Sertakan potongan contoh kalimat, bagian teks, atau situasi singkat agar siswa menganalisis konsep yang bekerja di dalamnya.`,
    "SULIT": `TINGKAT SULIT (Analisis Kasus & Penalaran Tingkat Tinggi / HOTS):
- WAJIB diawali dengan ilustrasi kasus, kutipan peristiwa/dialog, atau studi masalah nyata sepanjang 2–4 kalimat yang relevan dengan materi "${judulMateri}".
- Minta siswa mengevaluasi dampak/penyebab, membandingkan dua konsep secara mendalam, atau menentukan analisis paling tepat berdasarkan kasus tersebut.
- DILARANG membuat soal hafalan mentah atau soal yang pertanyaannya kabur.`
  };

  let terkumpul = [];
  const urutanTierPercobaan = [tierAwal, "tier-kompleks", "tier-menengah", "tier-ringan"];

  for (let attempt = 0; attempt < 3 && terkumpul.length < jumlahTarget; attempt++) {
    const sisa = jumlahTarget - terkumpul.length;
    const tierPakai = urutanTierPercobaan[Math.min(attempt, urutanTierPercobaan.length - 1)];

    const daftarSudahAda = terkumpul.length > 0
      ? `\nHindari membuat soal yang sama dengan pertanyaan berikut:\n${terkumpul.map((s, i) => `${i + 1}. ${s.pertanyaan.slice(0, 90)}`).join("\n")}\n`
      : "";

    const promptSoal = `Kamu adalah pembuat soal UTBK/SMA profesional untuk mata pelajaran ${mapel} pada topik "${judulMateri}".
Buat TEPAT ${sisa} soal pilihan ganda berkualitas tinggi dengan 5 opsi (A, B, C, D, E) berdasarkan materi berikut:
"""
${konteksMateriBersih.slice(0, 11000)}
"""

ATURAN WAJIB:
1. ${panduanTingkat[tingkat] || panduanTingkat["SEDANG"]}
2. Bahasa soal, opsi A–E, dan pembahasan WAJIB 100% Bahasa Indonesia yang baku dan jelas (kecuali istilah khusus mata pelajaran bahasa asing).
3. DILARANG menyebutkan kata "Catatan Pengguna", "File PDF", atau "instruksi" di dalam soal.
4. Setiap soal WAJIB memiliki 5 opsi jawaban (OPSI_A sampai OPSI_E) yang masuk akal dan hanya 1 jawaban benar.
5. Gunakan sintaks LaTeX standar ($...$) jika ada rumus/simbol matematika/kimia/fisika.
6. DILARANG menampilkan proses berpikir (<think>). Langsung tulis soal dengan format pemisah berikut:
${daftarSudahAda}
===SOAL_BARU===
===PERTANYAAN===
Tulis pertanyaan (dan ilustrasi kasus jika tingkat SULIT) di sini.
===OPSI_A===
Teks opsi A
===OPSI_B===
Teks opsi B
===OPSI_C===
Teks opsi C
===OPSI_D===
Teks opsi D
===OPSI_E===
Teks opsi E
===KUNCI===
Huruf jawaban benar (A/B/C/D/E)
===PEMBAHASAN===
Penjelasan singkat dan jelas mengapa jawaban tersebut benar.`;

    try {
      const raw = await panggilLiteLLM(tierPakai, [{ role: "user", content: promptSoal }], 0.3, false, 6500);
      const prevIdx = terkumpul.length > 0 ? terkumpul[terkumpul.length - 1].jawaban_benar : -1;
      const soalBaru = parseBlokSoalTerstruktur(raw, tingkat, prevIdx);

      for (const s of soalBaru) {
        if (terkumpul.length >= jumlahTarget) break;
        const duplikat = terkumpul.some(existing => hitungKemiripanTeks(existing.pertanyaan, s.pertanyaan) >= 0.72);
        if (!duplikat) {
          terkumpul.push(s);
          if (typeof onProgress === "function") {
            onProgress(terkumpul.length);
          }
        }
      }
    } catch (err) {
      console.warn(`Percobaan ${attempt + 1} soal tingkat ${tingkat} (${tierPakai}) gagal:`, err.message);
    }
  }

  return terkumpul.slice(0, jumlahTarget);
}

// =========================================================
// FITUR SIMPAN / DOWNLOAD HTML, CETAK PDF & PEMULIHAN SESI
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

function downloadHasilHTML() {
  if (!materiAktif) return;
  const d = materiAktif;
  const namaFileAman = (d.judul || "Materi-Webbel").replace(/[^a-zA-Z0-9-_\s]/g, "").trim().replace(/\s+/g, "_") + ".html";

  const rumusHtml = (d.rumus_utama || []).map((r, idx) => `
    <div style="background:#EFF6FF;border:1px solid #BFDBFE;border-radius:12px;padding:14px;margin-bottom:10px;">
      <div style="font-weight:800;color:#1D4ED8;margin-bottom:6px;">${idx + 1}. ${r.nama}</div>
      <div style="background:#FFFFFF;padding:10px;border-radius:8px;text-align:center;font-weight:700;">$$${normalisasiLatexRumus(r.rumus_latex || "")}$$</div>
      ${r.kapan_dipakai ? `<p style="margin:8px 0 0;font-size:13px;color:#334155;"><strong>Kapan dipakai:</strong> ${r.kapan_dipakai}</p>` : ""}
    </div>
  `).join("");

  const definisiHtml = (d.definisi_kunci || []).map(item => `
    <div style="background:#F8FAFC;border:1px solid #BFDBFE;border-radius:10px;padding:12px;margin-bottom:8px;">
      <strong style="color:#2563EB;">${item.istilah}</strong>
      <p style="margin:4px 0 0;color:#1E293B;font-size:14px;">${item.definisi}</p>
    </div>
  `).join("");

  const babHtml = (d.bab_materi || []).map((bab, i) => {
    const kontenBab = /<div\b/i.test(bab.penjelasan || "")
      ? bab.penjelasan
      : (window.marked ? marked.parse(bab.penjelasan || "") : (bab.penjelasan || ""));
    return `
      <details open style="background:#FFFFFF;border:1px solid #E6E0D6;border-radius:14px;padding:14px 18px;margin-bottom:12px;">
        <summary style="font-weight:800;font-size:16px;color:#1E293B;cursor:pointer;list-style:none;">
          <span style="display:inline-block;background:#FFF7ED;color:#F97316;padding:2px 8px;border-radius:6px;margin-right:8px;font-size:13px;">${i + 1}</span>
          ${bab.subjudul}
        </summary>
        <div style="line-height:1.68;color:#1E293B;margin-top:12px;padding-top:10px;border-top:1px solid #F3EFEA;">${kontenBab}</div>
      </details>
    `;
  }).join("");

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

  const fileOfflineHTML = `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${d.judul} — Webbel</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css">
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"><\/script>
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js" onload="renderMathInElement(document.body,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}],throwOnError:false});"><\/script>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; background: #FAF8F5; color: #1E293B; max-width: 820px; margin: 0 auto; padding: 18px 14px 44px; line-height: 1.65; }
  .header { background: linear-gradient(135deg, #2563EB, #1E40AF); color: white; padding: 20px; border-radius: 16px; margin-bottom: 20px; }
  .badge { display: inline-block; background: #F97316; color: white; padding: 3px 10px; border-radius: 99px; font-size: 12px; font-weight: 700; margin-bottom: 8px; }
  h1 { margin: 0 0 8px; font-size: 21px; }
  h2 { color: #2563EB; border-bottom: 2px solid #BFDBFE; padding-bottom: 6px; margin-top: 26px; font-size: 17px; }
  blockquote { margin: 10px 0; padding: 10px 14px; background: #FFFDF9; border-left: 3.5px solid #F97316; border-radius: 0 8px 8px 0; }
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

  const blob = new Blob([fileOfflineHTML], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = namaFileAman;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);

  sudahDidownload = true;
  document.getElementById("download-modal").classList.add("hidden");
  if (aksiSetelahModal) {
    eksekusiAksiKeluar();
  }
}

function cetakAtauSimpanPDF() {
  sudahDidownload = true;
  const modalEl = document.getElementById("download-modal");
  if (modalEl) modalEl.classList.add("hidden");

  // Buka sementara seluruh laci sub-bab yang tertutup agar materi tercetak utuh
  const collapsedCards = Array.from(document.querySelectorAll(".chapter-card.collapsed"));
  collapsedCards.forEach(card => card.classList.remove("collapsed"));

  const pulihkanSetelahPrint = () => {
    collapsedCards.forEach(card => card.classList.add("collapsed"));
    window.removeEventListener("afterprint", pulihkanSetelahPrint);
    if (aksiSetelahModal) {
      eksekusiAksiKeluar();
    }
  };
  window.addEventListener("afterprint", pulihkanSetelahPrint);

  setTimeout(() => {
    window.print();
  }, 180);
}

function simpanDraftAktif(dataMateri) {
  if (!dataMateri || typeof dataMateri !== "object") return;
  try {
    localStorage.setItem("webbel_draft_aktif_v1", JSON.stringify(dataMateri));
  } catch {
    try {
      const ringan = { ...dataMateri, teks_sumber: "" };
      localStorage.setItem("webbel_draft_aktif_v1", JSON.stringify(ringan));
    } catch {}
  }
}

function hapusDraftAktif() {
  try {
    localStorage.removeItem("webbel_draft_aktif_v1");
  } catch {}
}

function cekPemulihanSesiHP() {
  try {
    const rawDraft = localStorage.getItem("webbel_draft_aktif_v1");
    if (!rawDraft) return;
    const draft = JSON.parse(rawDraft);
    if (draft && typeof draft.judul === "string" && draft.judul.trim()) {
      sudahDidownload = true;
      tampilkanRuangBelajar(draft);
    }
  } catch {
    hapusDraftAktif();
  }
}

// =========================================================
// ARENA KUIS INTERAKTIF
// =========================================================
function renderKuis() {
  const pillsEl = document.getElementById("quiz-pills-container");
  const optionsEl = document.getElementById("q-options-container");
  const textEl = document.getElementById("q-text");
  const badgeEl = document.getElementById("q-diff-badge");
  const expBox = document.getElementById("q-explanation");
  const prevBtn = document.getElementById("btn-q-prev");
  const nextBtn = document.getElementById("btn-q-next");

  if (!pillsEl || !optionsEl || !textEl) return;

  if (!Array.isArray(daftarSoal) || daftarSoal.length === 0) {
    pillsEl.innerHTML = "";
    optionsEl.innerHTML = "";
    textEl.innerText = "Belum ada soal latihan untuk sesi ini.";
    if (expBox) expBox.classList.add("hidden");
    updateSkorKuis();
    return;
  }

  if (indexSoalAktif < 0) indexSoalAktif = 0;
  if (indexSoalAktif >= daftarSoal.length) indexSoalAktif = daftarSoal.length - 1;

  pillsEl.innerHTML = "";
  daftarSoal.forEach((_, i) => {
    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = "q-pill";
    if (i === indexSoalAktif) pill.classList.add("active");
    if (jawabanUser[i]) {
      pill.classList.add(jawabanUser[i].benar ? "answered-correct" : "answered-wrong");
    }
    pill.innerText = String(i + 1);
    pill.onclick = () => {
      indexSoalAktif = i;
      renderKuis();
    };
    pillsEl.appendChild(pill);
  });

  const soal = daftarSoal[indexSoalAktif];
  const tingkat = String(soal.tingkat || "SEDANG").toUpperCase();
  if (badgeEl) {
    badgeEl.innerText = tingkat;
    badgeEl.className = "diff-badge " + (
      tingkat === "MUDAH" ? "diff-mudah" :
      (tingkat === "SULIT" || tingkat === "C5" || tingkat === "C6") ? "diff-sulit" : "diff-sedang"
    );
  }

  textEl.innerHTML = formatInlineMarkdownSafe(soal.pertanyaan || "");

  if (prevBtn) prevBtn.disabled = indexSoalAktif === 0;
  if (nextBtn) nextBtn.disabled = indexSoalAktif >= daftarSoal.length - 1;

  const sudahDijawab = Boolean(jawabanUser[indexSoalAktif]);
  const huruf = ["A", "B", "C", "D", "E"];
  optionsEl.innerHTML = "";

  (soal.opsi || []).forEach((opsiTeks, optIdx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option-btn";
    btn.disabled = sudahDijawab;

    if (sudahDijawab) {
      if (optIdx === soal.jawaban_benar) {
        btn.classList.add("correct");
      } else if (optIdx === jawabanUser[indexSoalAktif].dipilih) {
        btn.classList.add("wrong");
      }
    }

    btn.innerHTML = `
      <span class="opt-letter">${huruf[optIdx] || optIdx + 1}</span>
      <span>${formatInlineMarkdownSafe(opsiTeks)}</span>
    `;
    btn.onclick = () => pilihJawabanKuis(optIdx);
    optionsEl.appendChild(btn);
  });

  if (expBox) {
    if (sudahDijawab) {
      expBox.classList.remove("hidden");
      const rawPembahasan = String(soal.pembahasan || "");
      expBox.innerHTML = /<div\b/i.test(rawPembahasan)
        ? `<strong>Pembahasan:</strong>${rawPembahasan}`
        : `<strong>Pembahasan:</strong> ${formatInlineMarkdownSafe(rawPembahasan)}`;
    } else {
      expBox.classList.add("hidden");
    }
  }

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