// =========================================================
// TAMPILAN RUANG BELAJAR, TAB & LACI SUB-BAB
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
  bukaTab("tab-intisari", document.querySelector(".ws-tab-btn"));
  window.scrollTo(0, 0);
}

function bukaTab(tabId, btnEl) {
  document.querySelectorAll(".tab-pane").forEach(p => p.classList.add("hidden"));
  document.querySelectorAll(".ws-tab-btn").forEach(b => b.classList.remove("active"));

  document.getElementById(tabId).classList.remove("hidden");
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
