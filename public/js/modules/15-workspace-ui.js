// =========================================================
// TAMPILAN RUANG BELAJAR, TAB & LACI SUB-BAB
// =========================================================

<<<<<<< HEAD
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

  document.getElementById("ws-subject").innerText = data.bidang || "Umum";
  document.getElementById("ws-title").innerText = data.judul || "Materi Belajar";
  document.getElementById("quiz-count-badge").innerText = daftarSoal.length;

  const execSummaryEl = document.getElementById("exec-summary-content");
  if (execSummaryEl) {
    execSummaryEl.innerHTML = data.ringkasan_eksekutif || "";
    renderKaTeXSafe(execSummaryEl);
  }

  const formulaWrapper = document.getElementById("formulas-showcase-wrapper");
  const listRumus = (data.rumus_utama && data.rumus_utama.length > 0)
    ? data.rumus_utama
    : ekstrakRumusCadanganDariBab(data.bab_materi);
  data.rumus_utama = listRumus;

  if (listRumus.length > 0) {
    const cardsRumusHtml = listRumus.map((r, rIdx) => {
      const cleanLatex = String(r.rumus_latex || "").replace(/^\$+|\$+$/g, "").trim();
      const simbolChips = (r.simbol && r.simbol.length > 0)
        ? `<div class="formula-symbols-grid">
            ${r.simbol.map(s => `
              <div class="formula-symbol-chip">
                ${s.simbol ? `<span class="formula-symbol-key">${formatInlineMathSafe(s.simbol)}</span>` : ""}
                <span>${formatInlineMathSafe(s.arti)}</span>
              </div>
            `).join("")}
          </div>`
        : "";

      const turunanBlock = r.turunan
        ? `<div class="formula-variants-box">
            <strong>🔄 Variasi & Rumus Turunan</strong>
            <div>${formatInlineMathSafe(r.turunan)}</div>
          </div>`
        : "";

      const asalRumusBlock = r.asal_rumus
        ? `<div style="background:#f0f9ff;border-left:3.5px solid #0284c7;padding:8px 12px;border-radius:8px;margin-top:8px;font-size:12.5px;color:#0c4a6e;line-height:1.5;">
            <strong>🔍 Asal-Usul Rumus:</strong> ${formatInlineMathSafe(r.asal_rumus)}
          </div>`
        : "";

      return `
        <div class="formula-hero-card">
          <div class="formula-hero-ribbon">
            <div class="formula-hero-title-group">
              <span class="formula-hero-num">RUMUS #${rIdx + 1}</span>
              <span class="formula-hero-name">${r.nama}</span>
            </div>
            <button type="button" class="btn-formula-visualize" onclick="bukaVisualisasiRumusTertentu(${rIdx})">
              🎬 Lihat Visualisasi
            </button>
          </div>
          <div class="formula-hero-stage">
            <div class="formula-hero-math">$$${cleanLatex}$$</div>
          </div>
          <div class="formula-hero-body">
            ${simbolChips}
            ${turunanBlock}
            ${asalRumusBlock}
            <div class="formula-usage-note">💡 ${formatInlineMathSafe(r.kapan_dipakai || "Gunakan sesuai data yang diketahui pada soal.")}</div>
=======
function escapeHtmlWorkspace(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHttpUrlWorkspace(rawUrl, fallbackUrl = "") {
  const kandidat = String(rawUrl || "").trim();
  if (/^https?:\/\//i.test(kandidat)) {
    return kandidat;
  }
  return fallbackUrl;
}

function formatTeksInlineWorkspace(teks) {
  const aman = String(teks || "");
  if (typeof formatInlineMathSafe === "function") {
    return formatInlineMathSafe(aman);
  }
  return escapeHtmlWorkspace(aman);
}

function renderKaTeXWorkspace(el) {
  if (!el) return;
  if (typeof renderKaTeXSafe === "function") {
    renderKaTeXSafe(el);
    return;
  }
  if (window.renderMathInElement) {
    renderMathInElement(el, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false }
      ],
      throwOnError: false
    });
  }
}

function renderRingkasanEksekutifAman(rawRingkasan, targetEl) {
  if (!targetEl) return;
  const sumber = String(rawRingkasan || "").trim();
  if (!sumber) {
    targetEl.innerHTML = "";
    return;
  }

  const bannerMatch = sumber.match(/^\s*(<div\s+class="errata-alert-banner"[\s\S]*?<\/div>)\s*([\s\S]*)$/i);
  if (bannerMatch) {
    const bannerHtml = bannerMatch[1];
    const sisaTeks = bannerMatch[2].trim();
    targetEl.innerHTML = `${bannerHtml}<div class="exec-summary-body"></div>`;
    const bodyEl = targetEl.querySelector(".exec-summary-body");
    if (bodyEl) {
      if (typeof renderKontenDenganMath === "function") {
        renderKontenDenganMath(sisaTeks, bodyEl, false);
      } else {
        bodyEl.innerHTML = window.marked ? marked.parse(sisaTeks) : escapeHtmlWorkspace(sisaTeks);
        renderKaTeXWorkspace(bodyEl);
      }
    }
    renderKaTeXWorkspace(targetEl);
    return;
  }

  if (typeof renderKontenDenganMath === "function") {
    renderKontenDenganMath(sumber, targetEl, false);
  } else {
    targetEl.innerHTML = window.marked ? marked.parse(sumber) : escapeHtmlWorkspace(sumber);
    renderKaTeXWorkspace(targetEl);
  }
}

function renderIsiSubbabAman(rawPenjelasan, targetEl) {
  if (!targetEl) return;
  const teks = typeof bersihkanNoiseDanTag === "function"
    ? bersihkanNoiseDanTag(rawPenjelasan || "")
    : String(rawPenjelasan || "");

  const adalahRichHtmlV4 = /<div\s+class="(?:webbel-hook-box|worked-example-card|causal-chain-card|cognitive-trap-card|verbatim-anchors-card|micronote-callout)"|<table[\s>]/i.test(teks);

  if (adalahRichHtmlV4) {
    targetEl.innerHTML = teks;
    renderKaTeXWorkspace(targetEl);
    return;
  }

  if (typeof renderKontenDenganMath === "function") {
    renderKontenDenganMath(teks, targetEl, false);
  } else {
    targetEl.innerHTML = window.marked ? marked.parse(teks) : escapeHtmlWorkspace(teks).replace(/\n/g, "<br>");
    renderKaTeXWorkspace(targetEl);
  }
}

function tampilkanRuangBelajar(data) {
  if (typeof adaptDualArchitecturePayload === "function") {
    data = adaptDualArchitecturePayload(data);
  }
  if (!data || typeof data !== "object") return;

  materiAktif = data;
  daftarSoal = Array.isArray(data.kuis) ? data.kuis : [];
  indexSoalAktif = 0;
  jawabanUser = {};

  riwayatChatTutor = [
    {
      role: "system",
      content: `Kamu adalah Tutor AI Webbel yang ramah dan jelas. Jawab pertanyaan siswa secara terstruktur dan 100% dalam Bahasa Indonesia (tanpa menampilkan proses berpikir) berdasarkan materi berikut.\nATURAN PENULISAN RUMUS: Gunakan sintaks LaTeX standar ($...$ untuk simbol/rumus di dalam kalimat, dan $$...$$ pada baris tersendiri untuk rumus utama). DILARANG membungkus rumus dengan tanda backtick (\`) dan hindari simbol markdown berlebihan.\nJudul: ${data.judul || "Materi Belajar"}\nRingkasan: ${data.ringkasan_eksekutif || ""}\nSumber: ${(data.teks_sumber || "").slice(0, 12000)}`
    }
  ];

  const subjectEl = document.getElementById("ws-subject");
  if (subjectEl) subjectEl.innerText = data.bidang || "Umum";

  const titleEl = document.getElementById("ws-title");
  if (titleEl) titleEl.innerText = data.judul || "Materi Belajar";

  const quizBadgeEl = document.getElementById("quiz-count-badge");
  if (quizBadgeEl) quizBadgeEl.innerText = daftarSoal.length;

  const execSummaryEl = document.getElementById("exec-summary-content");
  if (execSummaryEl) {
    renderRingkasanEksekutifAman(data.ringkasan_eksekutif || "", execSummaryEl);
  }

  // 1. Papan Rumus Utama & Visualisasi
  const formulaWrapper = document.getElementById("formulas-showcase-wrapper");
  const listRumus = (Array.isArray(data.rumus_utama) && data.rumus_utama.length > 0)
    ? data.rumus_utama
    : (typeof ekstrakRumusCadanganDariBab === "function" ? ekstrakRumusCadanganDariBab(data.bab_materi) : []);
  data.rumus_utama = listRumus;

  if (formulaWrapper) {
    if (listRumus.length > 0) {
      const cardsRumusHtml = listRumus.map((r, rIdx) => {
        const cleanLatex = typeof normalisasiLatexRumus === "function"
          ? normalisasiLatexRumus(r.rumus_latex || "")
          : String(r.rumus_latex || "").replace(/^\$+|\$+$/g, "").trim();

        const simbolChips = (Array.isArray(r.simbol) && r.simbol.length > 0)
          ? `<div class="formula-symbols-grid">
              ${r.simbol.map(s => `
                <div class="formula-symbol-chip">
                  ${s.simbol ? `<span class="formula-symbol-key">${formatTeksInlineWorkspace(s.simbol)}</span>` : ""}
                  <span>${formatTeksInlineWorkspace(s.arti || "")}</span>
                </div>
              `).join("")}
            </div>`
          : "";

        const asalRumusBlock = r.asal_rumus
          ? `<div class="formula-variants-box" style="background:#EFF6FF;border-color:#BFDBFE;">
              <strong>🧭 Asal Penurunan Rumus</strong>
              <div>${formatTeksInlineWorkspace(r.asal_rumus)}</div>
            </div>`
          : "";

        const turunanBlock = r.turunan
          ? `<div class="formula-variants-box">
              <strong>🔄 Variasi & Rumus Turunan</strong>
              <div>${formatTeksInlineWorkspace(r.turunan)}</div>
            </div>`
          : "";

        return `
          <div class="formula-hero-card">
            <div class="formula-hero-top">
              <div class="formula-hero-title-wrap">
                <span class="formula-hero-badge">RUMUS ${rIdx + 1}</span>
                <span class="formula-hero-name">${escapeHtmlWorkspace(r.nama || `Rumus ${rIdx + 1}`)}</span>
              </div>
              <button type="button" class="btn-formula-visualize" onclick="bukaVisualisasiRumusTertentu(${rIdx})">
                🎬 Lihat Visualisasi
              </button>
            </div>
            <div class="formula-hero-stage">
              <div class="formula-hero-math">$$${cleanLatex}$$</div>
            </div>
            <div class="formula-hero-body">
              ${simbolChips}
              ${asalRumusBlock}
              ${turunanBlock}
              <div class="formula-usage-note">💡 ${formatTeksInlineWorkspace(r.kapan_dipakai || "Gunakan sesuai data yang diketahui pada soal.")}</div>
            </div>
          </div>
        `;
      }).join("");

      formulaWrapper.innerHTML = `
        <div class="formulas-showcase-section">
          <div class="formulas-showcase-header">
            <div class="section-heading-clean" style="margin-bottom:0;">📐 Papan Rumus Utama & Visualisasi</div>
            <span class="formulas-count-pill">${listRumus.length} Rumus Terstruktur</span>
          </div>
          <div class="formulas-showcase-grid">${cardsRumusHtml}</div>
        </div>
      `;
      renderKaTeXWorkspace(formulaWrapper);
    } else {
      formulaWrapper.innerHTML = "";
    }
  }

  // 2. Istilah Kunci & Diagram Referensi Materi
  const defSection = document.getElementById("definitions-wrapper");
  const listDef = Array.isArray(data.definisi_kunci) ? data.definisi_kunci : [];
  const refImages = (Array.isArray(data.gambar_referensi) ? data.gambar_referensi : [])
    .filter(img => img && sanitizeHttpUrlWorkspace(img.image_url));

  if (defSection) {
    const blokDefParts = [];

    if (listDef.length > 0) {
      const cardsDef = listDef.map(item => `
        <div class="def-card">
          <div class="def-term">${formatTeksInlineWorkspace(item.istilah || "")}</div>
          <div class="def-text">${formatTeksInlineWorkspace(item.definisi || "")}</div>
        </div>
      `).join("");

      blokDefParts.push(`
        <div class="definitions-section">
          <div class="section-heading-clean">📌 Istilah & Konsep Penting</div>
          <div class="definitions-grid">${cardsDef}</div>
        </div>
      `);
    }

    if (refImages.length > 0) {
      const imgCards = refImages.map(img => {
        const safeImgUrl = escapeHtmlWorkspace(sanitizeHttpUrlWorkspace(img.image_url));
        const safePageUrl = escapeHtmlWorkspace(sanitizeHttpUrlWorkspace(img.source_page, "https://commons.wikimedia.org"));
        const safeTitle = escapeHtmlWorkspace(img.title || "Diagram Referensi");
        const safeCaption = escapeHtmlWorkspace(img.caption || "");

        return `
          <a href="${safePageUrl}" target="_blank" rel="noopener noreferrer" style="display:block;background:#fff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;text-decoration:none;color:inherit;box-shadow:0 1px 3px rgba(15,23,42,0.04);">
            <img src="${safeImgUrl}" alt="${safeTitle}" loading="lazy" onerror="var card=this.closest('a');if(card)card.style.display='none';" style="width:100%;height:175px;object-fit:contain;background:#f8fafc;padding:8px;" />
            <div style="padding:10px 12px;">
              <div style="font-weight:700;font-size:12.5px;color:#1e293b;margin-bottom:3px;">🖼️ ${safeTitle}</div>
              ${safeCaption ? `<div style="font-size:11.5px;color:#64748b;line-height:1.4;">${safeCaption}</div>` : ""}
            </div>
          </a>
        `;
      }).join("");

      blokDefParts.push(`
        <div class="definitions-section" style="margin-top:${listDef.length > 0 ? "16px" : "0"};">
          <div class="section-heading-clean">🖼️ Diagram & Gambar Referensi Materi</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;">${imgCards}</div>
        </div>
      `);
    }

    defSection.innerHTML = blokDefParts.join("");
    if (defSection.innerHTML) {
      renderKaTeXWorkspace(defSection);
    }
  }

  // 3. Laci Sub-Bab Materi & Minigame Interaktif Per Sub-Bab
  const toolbarWrapper = document.getElementById("chapters-toolbar-wrapper");
  const chaptersEl = document.getElementById("chapters-container");
  if (chaptersEl) chaptersEl.innerHTML = "";

  const daftarBab = (Array.isArray(data.bab_materi) && data.bab_materi.length > 0)
    ? data.bab_materi
    : [{
        subjudul: data.judul || "Ringkasan Materi",
        penjelasan: data.ringkasan_eksekutif || data.teks_sumber || "Materi berhasil dimuat."
      }];

  if (typeof minigameTuntasSet !== "undefined" && minigameTuntasSet instanceof Set) {
    minigameTuntasSet.clear();
  }
  if (typeof minigameStateMap !== "undefined" && minigameStateMap && typeof minigameStateMap === "object") {
    Object.keys(minigameStateMap).forEach(k => delete minigameStateMap[k]);
  }

  const daftarTipeDefault = typeof bagiTipeMinigameShuffleBag === "function"
    ? bagiTipeMinigameShuffleBag(daftarBab.length)
    : daftarBab.map(() => "tap_match");

  const rawMinigameList = Array.isArray(data.minigame_subbab) ? data.minigame_subbab : [];
  if (typeof validasiDanNormalisasiItemMinigame === "function") {
    minigameSubbabList = daftarBab.map((bab, idx) => {
      const kandidatMg = rawMinigameList[idx];
      if (kandidatMg && typeof kandidatMg === "object") {
        return validasiDanNormalisasiItemMinigame(kandidatMg, daftarTipeDefault[idx], bab, idx, data);
      }
      if (typeof bangunFallbackMinigameUntukSatuSubbab === "function") {
        return bangunFallbackMinigameUntukSatuSubbab(bab, idx, daftarTipeDefault[idx], data);
      }
      return validasiDanNormalisasiItemMinigame(null, daftarTipeDefault[idx], bab, idx, data);
    });
  } else if (typeof bangunFallbackMinigameSubbab === "function") {
    minigameSubbabList = bangunFallbackMinigameSubbab(data, daftarTipeDefault);
  }

  if (toolbarWrapper) {
    if (daftarBab.length > 0) {
      const bulkBtnsHtml = daftarBab.length >= 2
        ? `
          <button type="button" class="btn-drawer-bulk" onclick="aturSemuaLaciSubbab(false)">📂 Buka Semua</button>
          <button type="button" class="btn-drawer-bulk" onclick="aturSemuaLaciSubbab(true)">📁 Tutup Semua</button>
        `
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
  }

  if (chaptersEl) {
    daftarBab.forEach((bab, idx) => {
      const card = document.createElement("div");
      card.className = "chapter-card";
      card.id = `chapter-card-${idx}`;

      card.innerHTML = `
        <button type="button" class="chapter-header-btn" aria-expanded="true" onclick="toggleLaciSubbab(${idx})">
          <div class="chapter-header-left">
            <span class="chapter-num">${idx + 1}</span>
            <div class="chapter-title-wrap">
              <span class="chapter-title-text">${escapeHtmlWorkspace(bab.subjudul || `Sub-Bab ${idx + 1}`)}</span>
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
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
          </div>
        </div>
      `;
    }).join("");

<<<<<<< HEAD
    formulaWrapper.innerHTML = `
      <div class="formulas-showcase-section">
        <div class="formulas-showcase-header">
          <div class="section-heading-clean" style="margin-bottom:0;">📐 Papan Rumus Utama & Visualisasi</div>
          <span class="formulas-count-pill">${listRumus.length} Rumus Terstruktur</span>
        </div>
        <div class="formulas-showcase-grid">${cardsRumusHtml}</div>
      </div>
    `;
    renderKaTeXSafe(formulaWrapper);
  } else {
    formulaWrapper.innerHTML = "";
  }

  const defSection = document.getElementById("definitions-wrapper");
  const listDef = data.definisi_kunci || [];
  if (listDef.length > 0) {
    const cardsDef = listDef.map(item => `
      <div class="def-card">
        <div class="def-term">${item.istilah || ""}</div>
        <div class="def-text">${item.definisi || ""}</div>
      </div>
    `).join("");

    defSection.innerHTML = `
      <div class="definitions-section">
        <div class="section-heading-clean">📌 Istilah & Konsep Penting</div>
        <div class="definitions-grid">${cardsDef}</div>
      </div>
    `;
  } else {
    defSection.innerHTML = "";
  }

  const refImages = Array.isArray(data.gambar_referensi) ? data.gambar_referensi : [];
  if (refImages.length > 0 && defSection) {
    const imgCards = refImages.map(img => `
      <a href="${img.source_page || "https://commons.wikimedia.org"}" target="_blank" rel="noopener noreferrer" style="display:block;background:#fff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;text-decoration:none;color:inherit;">
        <img src="${img.image_url}" alt="${img.title || "Diagram Referensi"}" loading="lazy" onerror="this.closest('a').style.display='none'" style="width:100%;height:175px;object-fit:contain;background:#f8fafc;padding:8px;" />
        <div style="padding:10px 12px;">
          <div style="font-weight:700;font-size:12.5px;color:#1e293b;margin-bottom:3px;">🖼️ ${img.title || "Diagram Referensi"}</div>
          <div style="font-size:11.5px;color:#64748b;line-height:1.4;">${img.caption || ""}</div>
        </div>
      </a>
    `).join("");

    defSection.innerHTML += `
      <div class="definitions-section" style="margin-top:16px;">
        <div class="section-heading-clean">🖼️ Diagram & Gambar Referensi Materi</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;">${imgCards}</div>
      </div>
    `;
  }

  if (defSection && defSection.innerHTML) {
    renderKaTeXSafe(defSection);
  }

  const toolbarWrapper = document.getElementById("chapters-toolbar-wrapper");
  const chaptersEl = document.getElementById("chapters-container");
  chaptersEl.innerHTML = "";

  const daftarBab = data.bab_materi || [];

  // Siapkan data minigame per sub-bab (gunakan fallback otomatis jika sesi lama belum punya)
  const daftarTipeDefault = bagiTipeMinigameShuffleBag(daftarBab.length);
  if (Array.isArray(data.minigame_subbab) && data.minigame_subbab.length === daftarBab.length) {
    minigameSubbabList = daftarBab.map((bab, idx) =>
      validasiDanNormalisasiItemMinigame(data.minigame_subbab[idx], daftarTipeDefault[idx], bab, idx, data)
    );
  } else {
    minigameSubbabList = bangunFallbackMinigameSubbab(data, daftarTipeDefault);
  }
  data.minigame_subbab = minigameSubbabList;
  minigameTuntasSet = new Set();
  minigameStateMap = {};

  if (daftarBab.length >= 1) {
    const bulkBtnsHtml = daftarBab.length > 1
      ? `
        <button type="button" class="btn-drawer-bulk" onclick="aturSemuaLaciSubbab(true)">🔼 Tutup Semua</button>
        <button type="button" class="btn-drawer-bulk" onclick="aturSemuaLaciSubbab(false)">🔽 Buka Semua</button>
      `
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
    const chapterBodyEl = card.querySelector(".chapter-body");
    if (bab.isPreRenderedHTML) {
      chapterBodyEl.innerHTML = teksBersihBab;
      renderKaTeXSafe(chapterBodyEl);
    } else {
      renderKontenDenganMath(teksBersihBab, chapterBodyEl, false);
    }
    chaptersEl.appendChild(card);
    renderMinigameSubbab(idx);
  });

  // Siapkan visual interaktif (gunakan fallback otomatis jika sesi lama belum punya visual_interaktif)
  const visualObj = (data.visual_interaktif && Array.isArray(data.visual_interaktif.tahapan) && data.visual_interaktif.tahapan.length > 0)
    ? data.visual_interaktif
    : bangunFallbackVisualDariMateri(data);
  data.visual_interaktif = visualObj;
  mulaiMesinVisual(visualObj, data.rumus_utama || []);

  const vidContainer = document.getElementById("video-list-container");
  vidContainer.innerHTML = "";
  (data.referensi_youtube || []).forEach(vid => {
    const queryUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(vid.kata_kunci_youtube || vid.judul_topik)}`;
    const card = document.createElement("div");
    card.className = "video-card";
    card.innerHTML = `
      <div class="video-info">
        <h4>${vid.judul_topik}</h4>
        <p>${vid.fokus_belajar}</p>
      </div>
      <a href="${queryUrl}" target="_blank" rel="noopener noreferrer" class="btn-yt-watch">
        ▶ Tonton di YouTube
      </a>
    `;
    vidContainer.appendChild(card);
  });

  wTipsAktifList = (Array.isArray(data.w_tips) && data.w_tips.length > 0)
    ? data.w_tips
    : konversiTipsLamaKeWTips(data);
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
    item.innerHTML = `<strong>${wt.tag} • ${wt.hook_title}</strong><span>${ringkas}</span>`;
    tipsEl.appendChild(item);
  });

  renderKaTeXSafe(tipsEl);
  renderKaTeXSafe(chaptersEl);

  document.getElementById("tutor-chat-box").innerHTML = `
    <div class="tutor-msg ai">
      Halo! Materi <strong>${data.judul}</strong> sudah siap. Ada bagian yang ingin ditanyakan atau dijelaskan lebih sederhana?
    </div>
  `;

  renderKuis();

  document.getElementById("landing-view").classList.add("hidden");
  document.getElementById("workspace-view").classList.remove("hidden");
=======
      renderIsiSubbabAman(bab.penjelasan || "", card.querySelector(".chapter-body"));
      chaptersEl.appendChild(card);

      if (typeof renderMinigameSubbab === "function") {
        renderMinigameSubbab(idx);
      }
    });
  }

  // 4. Visual Interaktif Kanvas
  const visualObj = (data.visual_interaktif && Array.isArray(data.visual_interaktif.tahapan) && data.visual_interaktif.tahapan.length > 0)
    ? data.visual_interaktif
    : (typeof bangunFallbackVisualDariMateri === "function" ? bangunFallbackVisualDariMateri(data) : null);
  data.visual_interaktif = visualObj;
  if (visualObj && typeof mulaiMesinVisual === "function") {
    mulaiMesinVisual(visualObj, data.rumus_utama || []);
  }

  // 5. Referensi Video YouTube
  const vidContainer = document.getElementById("video-list-container");
  if (vidContainer) {
    vidContainer.innerHTML = "";
    (data.referensi_youtube || []).forEach(vid => {
      if (!vid) return;
      const topik = vid.judul_topik || "Video Penjelasan Materi";
      const fokus = vid.fokus_belajar || "Simak pembahasan konsep sesuai materi ini.";
      const queryUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(vid.kata_kunci_youtube || topik)}`;

      const card = document.createElement("div");
      card.className = "video-card";
      card.innerHTML = `
        <div class="video-info">
          <h4>${escapeHtmlWorkspace(topik)}</h4>
          <p>${escapeHtmlWorkspace(fokus)}</p>
        </div>
        <a href="${queryUrl}" target="_blank" rel="noopener noreferrer" class="btn-yt-watch">
          ▶ Tonton di YouTube
        </a>
      `;
      vidContainer.appendChild(card);
    });
  }

  // 6. Tab W Tips & Panel Samping W Tips Kilat
  if (typeof wTipsAktifList !== "undefined") {
    wTipsAktifList = (Array.isArray(data.w_tips) && data.w_tips.length > 0)
      ? data.w_tips
      : (typeof konversiTipsLamaKeWTips === "function" ? konversiTipsLamaKeWTips(data) : []);
  }
  if (typeof wTipFilterTag !== "undefined") wTipFilterTag = "#Semua";
  if (typeof wTipModeSKS !== "undefined") wTipModeSKS = false;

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

  if (typeof renderWTipsWorkspace === "function") {
    renderWTipsWorkspace();
  }

  const tipsEl = document.getElementById("tips-container");
  if (tipsEl && Array.isArray(wTipsAktifList)) {
    tipsEl.innerHTML = "";
    wTipsAktifList.forEach(wt => {
      const item = document.createElement("div");
      item.className = "tip-item";
      const ringkas = wt.w_way || wt.mnemonic_story || wt.explanation || "";
      item.innerHTML = `<strong>${escapeHtmlWorkspace(wt.tag || "#Tips")} • ${formatTeksInlineWorkspace(wt.hook_title || "")}</strong><span>${formatTeksInlineWorkspace(ringkas)}</span>`;
      tipsEl.appendChild(item);
    });
    renderKaTeXWorkspace(tipsEl);
  }

  // 7. Reset Chat Mini Tutor & Render Kuis
  const tutorChatBox = document.getElementById("tutor-chat-box");
  if (tutorChatBox) {
    tutorChatBox.innerHTML = `
      <div class="tutor-msg ai">
        Halo! Materi <strong>${escapeHtmlWorkspace(data.judul || "Belajar")}</strong> sudah siap. Ada bagian yang ingin ditanyakan atau dijelaskan lebih sederhana?
      </div>
    `;
    renderKaTeXWorkspace(tutorChatBox);
  }

  if (typeof renderKuis === "function") {
    renderKuis();
  }

  const landingEl = document.getElementById("landing-view");
  const workspaceEl = document.getElementById("workspace-view");
  if (landingEl) landingEl.classList.add("hidden");
  if (workspaceEl) workspaceEl.classList.remove("hidden");

>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
  bukaTab("tab-intisari", document.querySelector(".ws-tab-btn"));
  window.scrollTo(0, 0);
}

function bukaTab(tabId, btnEl) {
  document.querySelectorAll(".tab-pane").forEach(p => p.classList.add("hidden"));
  document.querySelectorAll(".ws-tab-btn").forEach(b => b.classList.remove("active"));

<<<<<<< HEAD
  document.getElementById(tabId).classList.remove("hidden");
  if (btnEl) btnEl.classList.add("active");

  if (tabId === "tab-wtips") {
    renderWTipsWorkspace();
  }
  if (tabId === "tab-animasi" && visualDataAktif) {
=======
  const targetPane = document.getElementById(tabId);
  if (targetPane) {
    targetPane.classList.remove("hidden");
  }

  if (btnEl) {
    btnEl.classList.add("active");
  } else {
    const autoBtn = Array.from(document.querySelectorAll(".ws-tab-btn")).find(b =>
      (b.getAttribute("onclick") || "").includes(`'${tabId}'`)
    );
    if (autoBtn) autoBtn.classList.add("active");
  }

  const leftPanel = document.querySelector(".ws-left-panel");
  if (leftPanel) leftPanel.scrollTop = 0;

  if (tabId === "tab-wtips" && typeof renderWTipsWorkspace === "function") {
    renderWTipsWorkspace();
  }
  if (tabId === "tab-animasi" && typeof visualDataAktif !== "undefined" && visualDataAktif && typeof renderPanelDetailVisual === "function") {
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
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
<<<<<<< HEAD
  hentikanMesinVisual();
  hapusDraftAktif();
  materiAktif = null;
  document.getElementById("workspace-view").classList.add("hidden");
  document.getElementById("landing-view").classList.remove("hidden");
  renderRiwayatTerakhir();
  window.scrollTo(0, 0);
}
=======
  if (typeof hentikanMesinVisual === "function") {
    hentikanMesinVisual();
  }
  if (typeof hapusDraftAktif === "function") {
    hapusDraftAktif();
  }
  materiAktif = null;

  const workspaceEl = document.getElementById("workspace-view");
  const landingEl = document.getElementById("landing-view");
  if (workspaceEl) workspaceEl.classList.add("hidden");
  if (landingEl) landingEl.classList.remove("hidden");

  if (typeof renderRiwayatTerakhir === "function") {
    renderRiwayatTerakhir();
  }
  window.scrollTo(0, 0);
}
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
