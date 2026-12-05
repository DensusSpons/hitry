// =========================================================
// FITUR SIMPAN / DOWNLOAD HASIL BELAJAR & PEMULIHAN SESI
// =========================================================

function escapeHtmlExport(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatBlokRichAtauMarkdownExport(rawText) {
  const teks = String(rawText ?? "").trim();
  if (!teks) return "";
  const sudahRichHtml = /<div\s+class="(?:webbel-hook-box|worked-example-card|causal-chain-card|cognitive-trap-card|verbatim-anchors-card|micronote-callout|errata-alert-banner)"|<table[\s>]/i.test(teks);
  if (sudahRichHtml) {
    return teks;
  }
  if (typeof window !== "undefined" && window.marked && typeof window.marked.parse === "function") {
    return window.marked.parse(teks);
  }
  return escapeHtmlExport(teks).replace(/\n/g, "<br>");
}

function formatTeksInlineKuisAman(rawText) {
  const teks = String(rawText ?? "").trim();
  if (!teks) return "";
  return escapeHtmlExport(teks)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br>");
}

function konfirmasiKeluarMateri(tujuan) {
  aksiSetelahModal = tujuan;
  if (sudahDidownload || !materiAktif) {
    eksekusiAksiKeluar();
    return;
  }
  bukaModalDownload(true);
}

function bukaModalDownload(sedangKeluar) {
  const modal = document.getElementById("download-modal");
  const titleEl = document.getElementById("modal-title-text");
  const descEl = document.getElementById("modal-desc-text");
  const skipBtn = document.getElementById("modal-btn-skip");
  if (!modal || !titleEl || !descEl || !skipBtn) return;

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
  modal.classList.remove("hidden");
}

function tutupModalDownload() {
  const modal = document.getElementById("download-modal");
  if (modal) modal.classList.add("hidden");
  aksiSetelahModal = null;
}

function lanjutKeluarTanpaSimpan() {
  sudahDidownload = true;
  const modal = document.getElementById("download-modal");
  if (modal) modal.classList.add("hidden");
  eksekusiAksiKeluar();
}

function eksekusiAksiKeluar() {
  const tujuan = aksiSetelahModal;
  aksiSetelahModal = null;
  if (tujuan === "beranda") {
    if (typeof kembaliKeBeranda === "function") kembaliKeBeranda();
  } else if (tujuan === "tutup") {
    if (typeof hentikanMesinVisual === "function") hentikanMesinVisual();
    hapusDraftAktif();
    materiAktif = null;
    try { window.close(); } catch {}
    if (typeof kembaliKeBeranda === "function") kembaliKeBeranda();
  }
}

function downloadHasilHTML() {
  if (!materiAktif) return;
  const d = materiAktif;
  const namaFileAman = (d.judul || "Materi-Webbel")
    .replace(/[^a-zA-Z0-9-_\s]/g, "")
    .trim()
    .replace(/\s+/g, "_") + ".html";

  const ringkasanHtml = formatBlokRichAtauMarkdownExport(d.ringkasan_eksekutif || "");

  const rumusHtml = (Array.isArray(d.rumus_utama) ? d.rumus_utama : [])
    .filter((r) => r && (r.nama || r.rumus_latex))
    .map((r, idx) => {
      const cleanLatex = String(r.rumus_latex || "")
        .replace(/^\$\$|\$\$$/g, "")
        .replace(/^\$|\$$/g, "")
        .trim();
      const simbolList = (Array.isArray(r.simbol) ? r.simbol : [])
        .map((s) => `<li><strong>${escapeHtmlExport(s.simbol || "")}</strong>: ${escapeHtmlExport(s.arti || "")}${s.satuan ? ` (${escapeHtmlExport(s.satuan)})` : ""}</li>`)
        .join("");
      return `
        <div style="background:#FFFFFF;border:1px solid #BFDBFE;border-radius:12px;padding:14px 16px;margin-bottom:10px;">
          <div style="font-size:12px;font-weight:800;color:#1D4ED8;margin-bottom:4px;">RUMUS ${idx + 1} • ${escapeHtmlExport(r.nama || "Rumus Utama")}</div>
          ${cleanLatex ? `<div style="background:#EFF6FF;border-radius:8px;padding:10px;text-align:center;font-weight:700;margin:6px 0;">$$${cleanLatex}$$</div>` : ""}
          ${simbolList ? `<ul style="margin:6px 0 6px 18px;font-size:13.5px;color:#334155;">${simbolList}</ul>` : ""}
          ${r.asal_rumus ? `<div style="font-size:13px;color:#1E3A8A;margin-top:4px;"><strong>Asal Rumus:</strong> ${escapeHtmlExport(r.asal_rumus)}</div>` : ""}
          ${r.kapan_dipakai ? `<div style="font-size:13px;color:#475569;margin-top:4px;">💡 <strong>Penggunaan:</strong> ${escapeHtmlExport(r.kapan_dipakai)}</div>` : ""}
        </div>
      `;
    })
    .join("");

  const definisiHtml = (Array.isArray(d.definisi_kunci) ? d.definisi_kunci : [])
    .filter((item) => item && item.istilah)
    .map((item) => `
      <div style="background:#F8FAFC;border:1px solid #BFDBFE;border-radius:10px;padding:12px;margin-bottom:8px;">
        <strong style="color:#2563EB;">${escapeHtmlExport(item.istilah)}</strong>
        <p style="margin:4px 0 0;color:#1E293B;font-size:14px;">${escapeHtmlExport(item.definisi || "")}</p>
      </div>
    `)
    .join("");

  const babHtml = (Array.isArray(d.bab_materi) ? d.bab_materi : [])
    .map((bab, i) => `
      <details open style="background:#FFFFFF;border:1px solid #E6E0D6;border-radius:14px;padding:14px 18px;margin-bottom:12px;">
        <summary style="font-weight:800;font-size:16px;color:#1E293B;cursor:pointer;list-style:none;">
          <span style="display:inline-block;background:#FFF7ED;color:#F97316;padding:2px 8px;border-radius:6px;margin-right:8px;font-size:13px;">${i + 1}</span>
          ${escapeHtmlExport(bab.subjudul || `Sub-Bab ${i + 1}`)}
        </summary>
        <div style="line-height:1.68;color:#1E293B;margin-top:12px;padding-top:10px;border-top:1px solid #F3EFEA;">
          ${formatBlokRichAtauMarkdownExport(bab.penjelasan || "")}
        </div>
      </details>
    `)
    .join("");

  const daftarWTips = Array.isArray(d.w_tips) && d.w_tips.length > 0 ? d.w_tips : [];
  const tipsHtml = daftarWTips.length > 0
    ? daftarWTips
        .map((wt) => {
          const perbandinganHtml = (wt.l_way || wt.w_way)
            ? `<div style="margin-top:6px;font-size:13px;background:#FFFFFF;border:1px solid #FED7AA;border-radius:8px;padding:8px 10px;">
                ${wt.l_way ? `<div style="color:#B91C1C;margin-bottom:4px;">❌ <strong>Cara Biasa (L):</strong> ${escapeHtmlExport(wt.l_way)}</div>` : ""}
                ${wt.w_way ? `<div style="color:#047857;">✅ <strong>W-Way:</strong> ${escapeHtmlExport(wt.w_way)}</div>` : ""}
              </div>`
            : "";
          const mnemonikHtml = wt.mnemonic_story
            ? `<div style="margin-top:5px;font-size:13px;color:#6D28D9;">🧠 <strong>Jembatan Keledai:</strong> ${escapeHtmlExport(wt.mnemonic_story)}</div>`
            : "";
          return `
            <li style="margin-bottom:12px;">
              <div><span style="background:#FFEDD5;color:#C2410C;padding:1px 7px;border-radius:6px;font-size:12px;font-weight:800;">${escapeHtmlExport(wt.tag || "#WTips")}</span> <strong>${escapeHtmlExport(wt.hook_title || "")}</strong></div>
              ${wt.explanation ? `<div style="font-size:13.5px;margin-top:3px;">${escapeHtmlExport(wt.explanation)}</div>` : ""}
              ${mnemonikHtml}
              ${perbandinganHtml}
              ${wt.condition_note ? `<div style="font-size:12px;color:#78350F;margin-top:4px;">📌 ${escapeHtmlExport(wt.condition_note)}</div>` : ""}
            </li>
          `;
        })
        .join("")
    : (Array.isArray(d.tips_trick) ? d.tips_trick : [])
        .map((t) => `<li style="margin-bottom:8px;"><strong>${escapeHtmlExport(t.judul_tip || "Tips")}:</strong> ${escapeHtmlExport(t.isi_tip || "")}</li>`)
        .join("");

  const kuisHtml = (Array.isArray(d.kuis) ? d.kuis : [])
    .map((q, idx) => {
      const huruf = ["A", "B", "C", "D", "E"];
      const opsiStr = (Array.isArray(q.opsi) ? q.opsi : [])
        .map((op, oIdx) => {
          const isBenar = oIdx === q.jawaban_benar;
          return `<div style="padding:4px 0;${isBenar ? "color:#059669;font-weight:700;" : ""}">${huruf[oIdx] || oIdx + 1}. ${escapeHtmlExport(op)} ${isBenar ? "✅" : ""}</div>`;
        })
        .join("");
      const pembahasanHtml = formatBlokRichAtauMarkdownExport(q.pembahasan || "");
      return `
        <div style="background:#FFFFFF;border:1px solid #E6E0D6;border-radius:12px;padding:14px;margin-bottom:10px;">
          <div style="font-size:11px;font-weight:700;color:#2563EB;margin-bottom:4px;">SOAL ${idx + 1} • ${escapeHtmlExport(q.tingkat || "UMUM")}${q.bloom ? ` (${escapeHtmlExport(q.bloom)})` : ""}</div>
          <div style="font-weight:700;margin-bottom:8px;">${formatTeksInlineKuisAman(q.pertanyaan || "")}</div>
          ${opsiStr}
          <div style="margin-top:8px;background:#EFF6FF;padding:10px 12px;border-radius:8px;font-size:13px;">
            <strong>Pembahasan:</strong>
            <div style="margin-top:4px;">${pembahasanHtml}</div>
          </div>
        </div>
      `;
    })
    .join("");

  const safeTitle = escapeHtmlExport(d.judul || "Materi Belajar Webbel");
  const safeSubject = escapeHtmlExport(d.bidang || "Materi Belajar");

  const fileOfflineHTML = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle} — Catatan Belajar Webbel</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css">
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script>
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js"
    onload="if(window.renderMathInElement){renderMathInElement(document.body,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}],throwOnError:false});}"></script>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #FAF8F5;
      color: #1E293B;
      line-height: 1.65;
      margin: 0;
      padding: 20px 16px 48px;
    }
    .container { max-width: 820px; margin: 0 auto; }
    .hero {
      background: linear-gradient(135deg, #1E3A8A, #2563EB);
      color: #FFFFFF;
      padding: 22px 24px;
      border-radius: 16px;
      margin-bottom: 20px;
    }
    .badge {
      display: inline-block;
      background: rgba(255,255,255,0.2);
      padding: 4px 10px;
      border-radius: 99px;
      font-size: 12px;
      font-weight: 700;
      margin-bottom: 8px;
    }
    h1 { margin: 0 0 8px; font-size: 22px; line-height: 1.3; }
    h2 { font-size: 17px; color: #0F172A; margin: 22px 0 10px; }
    table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 13.5px; }
    th, td { border: 1px solid #CBD5E1; padding: 8px 10px; text-align: left; }
    th { background: #F1F5F9; font-weight: 700; }
  </style>
</head>
<body>
  <div class="container">
    <div class="hero">
      <span class="badge">${safeSubject} • Webbel</span>
      <h1>${safeTitle}</h1>
      <div style="margin:0;opacity:0.95;font-size:14px;">${ringkasanHtml}</div>
    </div>
    ${rumusHtml ? `<h2>📐 Papan Rumus Utama</h2>${rumusHtml}` : ""}
    ${definisiHtml ? `<h2>📌 Istilah &amp; Konsep Penting</h2>${definisiHtml}` : ""}
    <h2>📖 Materi Lengkap</h2>
    ${babHtml}
    ${tipsHtml ? `<h2>⚡ W Tips &amp; Strategi Taktis</h2><div style="background:#FFF7ED;border:1px solid #FED7AA;padding:16px;border-radius:12px;"><ul style="padding-left:18px;margin:0;">${tipsHtml}</ul></div>` : ""}
    ${kuisHtml ? `<h2>🎯 Latihan Soal &amp; Pembahasan (${(d.kuis || []).length} Soal)</h2>${kuisHtml}` : ""}
  </div>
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
  hapusDraftAktif();
  const modal = document.getElementById("download-modal");
  if (modal) modal.classList.add("hidden");
  if (aksiSetelahModal) eksekusiAksiKeluar();
}

function cetakAtauSimpanPDF() {
  if (!materiAktif) return;
  sudahDidownload = true;
  hapusDraftAktif();

  const modal = document.getElementById("download-modal");
  if (modal) modal.classList.add("hidden");

  if (typeof bukaTab === "function") {
    bukaTab("tab-intisari", document.querySelector(".ws-tab-btn"));
  }

  // Buka sementara semua laci sub-bab yang tertutup agar seluruh isi materi ikut tercetak ke PDF
  const collapsedCards = Array.from(document.querySelectorAll(".chapter-card.collapsed"));
  collapsedCards.forEach((card) => card.classList.remove("collapsed"));

  const selesaiCetak = () => {
    collapsedCards.forEach((card) => card.classList.add("collapsed"));
    if (aksiSetelahModal) eksekusiAksiKeluar();
  };

  setTimeout(() => {
    let sudahDitanganiAfterPrint = false;
    const onAfterPrint = () => {
      if (sudahDitanganiAfterPrint) return;
      sudahDitanganiAfterPrint = true;
      window.removeEventListener("afterprint", onAfterPrint);
      selesaiCetak();
    };
    window.addEventListener("afterprint", onAfterPrint);
    window.print();
    setTimeout(() => {
      if (!sudahDitanganiAfterPrint) {
        sudahDitanganiAfterPrint = true;
        window.removeEventListener("afterprint", onAfterPrint);
        selesaiCetak();
      }
    }, 800);
  }, 300);
}

function simpanDraftAktif(dataMateri) {
  if (!dataMateri || typeof dataMateri !== "object") return;
  try {
    localStorage.setItem("webbel_active_draft_v11", JSON.stringify(dataMateri));
  } catch {
    // Fallback hemat kuota HP: simpan versi ringkas tanpa teks_sumber mentah
    try {
      const ringan = { ...dataMateri, teks_sumber: "" };
      localStorage.setItem("webbel_active_draft_v11", JSON.stringify(ringan));
    } catch {}
  }
}

function hapusDraftAktif() {
  try {
    localStorage.removeItem("webbel_active_draft");
    localStorage.removeItem("webbel_active_draft_v11");
  } catch {}
}

function cekPemulihanSesiHP() {
  try {
    localStorage.removeItem("webbel_active_draft");
    const rawDraft = localStorage.getItem("webbel_active_draft_v11");
    if (!rawDraft) return;
    const draft = JSON.parse(rawDraft);
    if (draft && draft.judul && typeof tampilkanRuangBelajar === "function") {
      const pulihkan = confirm(`Ditemukan sesi belajar terakhir:\n"${draft.judul}"\n\nBuka kembali materi tersebut?`);
      if (pulihkan) {
        sudahDidownload = false;
        tampilkanRuangBelajar(draft);
      } else {
        hapusDraftAktif();
      }
    }
  } catch {}
}

// =========================================================
// LOGIKA ARENA KUIS INTERAKTIF
// =========================================================

function renderKuis() {
  const pillsEl = document.getElementById("quiz-pills-container");
  const qTextEl = document.getElementById("q-text");
  const optionsEl = document.getElementById("q-options");
  const badge = document.getElementById("q-diff-badge");
  const expBox = document.getElementById("q-explanation");
  if (!pillsEl || !qTextEl || !optionsEl) return;

  pillsEl.innerHTML = "";
  if (!Array.isArray(daftarSoal) || daftarSoal.length === 0) {
    qTextEl.innerText = "Soal belum tersedia untuk materi ini.";
    optionsEl.innerHTML = "";
    if (expBox) expBox.classList.add("hidden");
    updateSkorKuis();
    return;
  }

  if (indexSoalAktif < 0 || indexSoalAktif >= daftarSoal.length) {
    indexSoalAktif = 0;
  }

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

  const soal = daftarSoal[indexSoalAktif];
  const tingkat = String(soal.tingkat || "MUDAH").toUpperCase();
  const labelBloom = soal.bloom ? ` (${soal.bloom})` : "";
  const labelTingkat =
    tingkat === "SULIT"
      ? `SULIT${labelBloom} • Penalaran HOTS`
      : tingkat === "SEDANG"
      ? `SEDANG${labelBloom} • Aplikasi Konsep`
      : `MUDAH${labelBloom} • Pemahaman Konsep`;

  if (badge) {
    badge.innerText = `SOAL ${indexSoalAktif + 1} / ${daftarSoal.length} • ${labelTingkat}`;
    badge.className =
      "diff-badge " +
      (tingkat === "SULIT" ? "diff-sulit" : tingkat === "SEDANG" ? "diff-sedang" : "diff-mudah");
  }

  qTextEl.innerHTML = formatTeksInlineKuisAman(soal.pertanyaan || "");

  optionsEl.innerHTML = "";
  const sudahDijawab = jawabanUser[indexSoalAktif] !== undefined;
  const hurufOpsi = ["A", "B", "C", "D", "E"];

  (Array.isArray(soal.opsi) ? soal.opsi : []).forEach((teksOpsi, optIdx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "quiz-option-btn";
    btn.innerHTML = `<strong>${hurufOpsi[optIdx] || optIdx + 1}.</strong> ${formatTeksInlineKuisAman(teksOpsi)}`;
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

  if (expBox) {
    if (sudahDijawab) {
      expBox.classList.remove("hidden");
      const kunciHuruf = hurufOpsi[soal.jawaban_benar] || String((Number(soal.jawaban_benar) || 0) + 1);
      const rawPembahasan = String(soal.pembahasan || "").trim();
      const isiPembahasan = rawPembahasan
        ? formatBlokRichAtauMarkdownExport(rawPembahasan)
        : `Jawaban yang benar adalah opsi <strong>${kunciHuruf}</strong>.`;
      expBox.innerHTML = `<strong>Pembahasan (Kunci: ${kunciHuruf}):</strong><div style="margin-top:6px;">${isiPembahasan}</div>`;
    } else {
      expBox.classList.add("hidden");
      expBox.innerHTML = "";
    }
  }

  updateSkorKuis();

  const activeCard = document.getElementById("quiz-active-card");
  if (typeof renderKaTeXSafe === "function") {
    renderKaTeXSafe(activeCard);
  } else if (activeCard && window.renderMathInElement) {
    try {
      window.renderMathInElement(activeCard, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false }
        ],
        throwOnError: false
      });
    } catch {}
  }
}

function pilihJawabanKuis(optIdx) {
  if (!Array.isArray(daftarSoal) || jawabanUser[indexSoalAktif] !== undefined) return;
  const soal = daftarSoal[indexSoalAktif];
  if (!soal) return;
  const benar = optIdx === soal.jawaban_benar;
  jawabanUser[indexSoalAktif] = { dipilih: optIdx, benar: benar };
  renderKuis();
}

function navigasiSoal(arah) {
  if (!Array.isArray(daftarSoal) || daftarSoal.length === 0) return;
  const baru = indexSoalAktif + arah;
  if (baru >= 0 && baru < daftarSoal.length) {
    indexSoalAktif = baru;
    renderKuis();
  }
}

function updateSkorKuis() {
  const scoreEl = document.getElementById("quiz-score-display");
  if (!scoreEl) return;
  const totalDijawab = Object.keys(jawabanUser).length;
  const totalBenar = Object.values(jawabanUser).filter((j) => j && j.benar).length;
  scoreEl.innerText = `Skor: ${totalBenar} / ${totalDijawab}`;
}