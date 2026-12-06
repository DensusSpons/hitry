// =========================================================
// GENERATOR DATA & MESIN KONTROL VISUALISASI RUMUS / KONSEP
// =========================================================

function bangunFallbackVisualDariMateri(dataMateri) {
  const materi = dataMateri && typeof dataMateri === "object" ? dataMateri : {};
  const judul = String(materi.judul || "Konsep Utama Materi").trim();
  const babList = Array.isArray(materi.bab_materi) ? materi.bab_materi : [];
  const defList = Array.isArray(materi.definisi_kunci) ? materi.definisi_kunci : [];

  const tahapan = [];

  babList.slice(0, 5).forEach((bab, idx) => {
    const subjudul = String(bab?.subjudul || `Tahap ${idx + 1}`).trim();
    const mentah = String(bab?.penjelasan || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const ringkas = mentah
      ? mentah.slice(0, 220) + (mentah.length > 220 ? "..." : "")
      : `Memahami struktur dan penerapan konsep ${subjudul}.`;

    tahapan.push({
      label_pendek: subjudul.slice(0, 18),
      judul: subjudul,
      penjelasan: ringkas,
      contoh_nyata:
        defList[idx] && defList[idx].istilah
          ? `Kunci istilah: ${defList[idx].istilah} — ${defList[idx].definisi || ""}`
          : `Terapkan prinsip ${subjudul} secara bertahap pada latihan soal.`
    });
  });

  if (tahapan.length === 0) {
    tahapan.push(
      {
        label_pendek: "1. Fondasi",
        judul: `Pengenalan ${judul}`,
        penjelasan: `Memahami definisi dasar, besaran utama, dan ruang lingkup dari ${judul}.`,
        contoh_nyata: "Identifikasi informasi yang diketahui dan ditanyakan terlebih dahulu."
      },
      {
        label_pendek: "2. Mekanisme",
        judul: "Hubungan Antar Variabel & Konsep",
        penjelasan: "Menganalisis bagaimana perubahan satu komponen memengaruhi hasil keseluruhan.",
        contoh_nyata: "Perhatikan satuan, tanda positif/negatif, dan syarat batas yang berlaku."
      },
      {
        label_pendek: "3. Aplikasi",
        judul: "Penerapan & Strategi Penyelesaian",
        penjelasan: "Menggunakan konsep atau rumus yang tepat untuk menyelesaikan masalah nyata maupun soal ujian.",
        contoh_nyata: "Uji kembali hasil akhir dengan logika satuan dan estimasi nilai."
      }
    );
  }

  return {
    judul_visual: `Peta Konsep: ${judul}`,
    tahapan
  };
}

async function buatDataVisualInteraktif(dataMateri, konteksBersih) {
  const fallback = bangunFallbackVisualDariMateri(dataMateri);
  const judul = String(dataMateri?.judul || "Materi Belajar").trim();
  const ringkasKonteks = String(
    konteksBersih || dataMateri?.ringkasan_eksekutif || judul
  ).slice(0, 3500);

  if (typeof panggilLiteLLM !== "function") {
    return fallback;
  }

  const messages = [
    {
      role: "system",
      content:
        "Kamu adalah arsitek visualisasi pembelajaran interaktif. Susun alur konsep bertahap (3 hingga 5 tahap) dalam format JSON murni tanpa markdown."
    },
    {
      role: "user",
      content:
        `Buat peta alur konsep visual untuk materi "${judul}".\n` +
        `Konteks materi:\n${ringkasKonteks}\n\n` +
        `Kembalikan JSON valid dengan struktur persis:\n` +
        `{\n` +
        `  "judul_visual": "Judul singkat peta konsep",\n` +
        `  "tahapan": [\n` +
        `    {\n` +
        `      "label_pendek": "Maks 16 karakter",\n` +
        `      "judul": "Judul tahap",\n` +
        `      "penjelasan": "Penjelasan padat 1-2 kalimat",\n` +
        `      "contoh_nyata": "Contoh konkret atau tips penerapan"\n` +
        `    }\n` +
        `  ]\n` +
        `}`
    }
  ];

  try {
    const raw = await panggilLiteLLM("tier1", messages, 0.25, true, 1400);
    const parsed =
      typeof ekstrakJSONDenganAutoRepair === "function"
        ? await ekstrakJSONDenganAutoRepair(raw)
        : JSON.parse(raw);

    if (parsed && Array.isArray(parsed.tahapan) && parsed.tahapan.length > 0) {
      const tahapanBersih = parsed.tahapan.slice(0, 6).map((t, i) => ({
        label_pendek: String(t?.label_pendek || t?.judul || `Tahap ${i + 1}`).trim().slice(0, 18),
        judul: String(t?.judul || `Tahap ${i + 1}`).trim(),
        penjelasan: String(t?.penjelasan || "").trim() || fallback.tahapan[0].penjelasan,
        contoh_nyata:
          String(t?.contoh_nyata || "").trim() ||
          "Hubungkan tahap ini dengan langkah sebelum dan sesudahnya."
      }));

      return {
        judul_visual: String(parsed.judul_visual || fallback.judul_visual).trim(),
        tahapan: tahapanBersih
      };
    }
  } catch (err) {
    console.warn("[VisualEngine] Menggunakan fallback peta konsep lokal:", err);
  }

  return fallback;
}

function normalisasiDaftarRumusVisual(rumusList) {
  const sumber =
    Array.isArray(rumusList) && rumusList.length > 0
      ? rumusList
      : Array.isArray(materiAktif?.rumus_utama)
      ? materiAktif.rumus_utama
      : [];

  return sumber
    .filter((r) => r && (r.nama || r.rumus_latex))
    .map((r, idx) => ({
      nama: String(r.nama || `Rumus ${idx + 1}`).trim(),
      rumus_latex: String(r.rumus_latex || "").trim(),
      simbol: Array.isArray(r.simbol) ? r.simbol : [],
      turunan: String(r.turunan || "").trim(),
      kapan_dipakai: String(r.kapan_dipakai || "").trim()
    }));
}

function mulaiMesinVisual(visualData, rumusList = []) {
  visualRumusList = normalisasiDaftarRumusVisual(rumusList);

  if (visualData && Array.isArray(visualData.tahapan) && visualData.tahapan.length > 0) {
    visualDataAktif = visualData;
  } else {
    visualDataAktif = bangunFallbackVisualDariMateri(materiAktif || {});
  }

  visualIndexAktif = 0;
  visualModeAktif = visualRumusList.length > 0 ? "rumus" : "konsep";

  perbaruiHeaderModeVisual();
  renderPanelDetailVisual();

  if (typeof mulaiLoopAnimasiKanvas === "function") {
    mulaiLoopAnimasiKanvas();
  }
  resetTimerAutoplayVisual();
}

function perbaruiHeaderModeVisual() {
  const btnRumus =
    document.getElementById("mode-btn-rumus") ||
    document.querySelector('.visual-mode-btn[data-mode="rumus"]');
  const btnKonsep =
    document.getElementById("mode-btn-konsep") ||
    document.querySelector('.visual-mode-btn[data-mode="konsep"]');

  const punyaRumus = Array.isArray(visualRumusList) && visualRumusList.length > 0;

  if (btnRumus) {
    btnRumus.style.display = punyaRumus ? "" : "none";
    btnRumus.classList.toggle("active", visualModeAktif === "rumus");
  }
  if (btnKonsep) {
    btnKonsep.classList.toggle("active", visualModeAktif === "konsep");
  }

  const judulHeader =
    document.getElementById("visual-stage-title") ||
    document.querySelector("#tab-animasi .anim-header h3");
  if (judulHeader) {
    if (visualModeAktif === "rumus" && punyaRumus) {
      judulHeader.innerText = "📐 Blueprint Visualisasi Rumus & Variabel";
    } else {
      judulHeader.innerText =
        visualDataAktif?.judul_visual || "🎬 Peta Alur Konsep Interaktif";
    }
  }
}

function ubahModeVisual(mode, btnEl) {
  const targetMode = mode === "rumus" && visualRumusList.length > 0 ? "rumus" : "konsep";
  visualModeAktif = targetMode;
  visualIndexAktif = 0;

  if (btnEl && btnEl.parentElement) {
    btnEl.parentElement
      .querySelectorAll(".visual-mode-btn")
      .forEach((b) => b.classList.remove("active"));
    btnEl.classList.add("active");
  }

  perbaruiHeaderModeVisual();
  renderPanelDetailVisual();
  resetTimerAutoplayVisual();
}

function bukaVisualisasiRumusTertentu(idxRumus = 0) {
  if (visualRumusList.length === 0) {
    visualRumusList = normalisasiDaftarRumusVisual([]);
  }
  if (!visualDataAktif) {
    visualDataAktif =
      materiAktif?.visual_interaktif || bangunFallbackVisualDariMateri(materiAktif || {});
  }

  const tabAnimBtn =
    document.getElementById("tab-btn-animasi") ||
    document.querySelector('.ws-tab-btn[onclick*="tab-animasi"]');

  if (typeof bukaTab === "function") {
    bukaTab("tab-animasi", tabAnimBtn || null);
  } else {
    const tabAnim = document.getElementById("tab-animasi");
    if (tabAnim) tabAnim.classList.remove("hidden");
  }

  if (visualRumusList.length > 0) {
    const safeIdx = Math.max(
      0,
      Math.min(Number(idxRumus) || 0, visualRumusList.length - 1)
    );
    visualModeAktif = "rumus";
    visualIndexAktif = safeIdx;
  } else {
    visualModeAktif = "konsep";
    visualIndexAktif = 0;
  }

  perbaruiHeaderModeVisual();
  renderPanelDetailVisual();

  requestAnimationFrame(() => {
    if (typeof mulaiLoopAnimasiKanvas === "function") {
      mulaiLoopAnimasiKanvas();
    }
  });

  resetTimerAutoplayVisual();

  const stageBox = document.querySelector("#tab-animasi .visual-stage-box");
  if (stageBox && typeof stageBox.scrollIntoView === "function") {
    stageBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

function getDaftarItemVisualAktif() {
  if (visualModeAktif === "rumus" && visualRumusList.length > 0) {
    return visualRumusList;
  }
  return Array.isArray(visualDataAktif?.tahapan) ? visualDataAktif.tahapan : [];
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
  if (visualAutoTimerId) {
    clearInterval(visualAutoTimerId);
    visualAutoTimerId = null;
  }

  const btnAuto = document.getElementById("btn-visual-autoplay");
  if (btnAuto) {
    btnAuto.innerText = visualAutoplay ? "⏸️ Jeda" : "▶️ Putar";
  }

  if (!visualAutoplay) return;

  visualAutoTimerId = setInterval(() => {
    const tabAnim = document.getElementById("tab-animasi");
    if (!tabAnim || tabAnim.classList.contains("hidden")) return;
    const daftar = getDaftarItemVisualAktif();
    if (daftar.length <= 1) return;
    visualIndexAktif = (visualIndexAktif + 1) % daftar.length;
    renderPanelDetailVisual();
  }, 4800);
}

function toggleAutoplayVisual() {
  visualAutoplay = !visualAutoplay;
  resetTimerAutoplayVisual();
}

function geserTahapVisual(arah) {
  const daftar = getDaftarItemVisualAktif();
  if (daftar.length === 0) return;
  visualIndexAktif = (visualIndexAktif + arah + daftar.length) % daftar.length;
  renderPanelDetailVisual();
  resetTimerAutoplayVisual();
}

function pilihTahapVisual(idx) {
  const daftar = getDaftarItemVisualAktif();
  if (daftar.length === 0) return;
  const safeIdx = Math.max(0, Math.min(Number(idx) || 0, daftar.length - 1));
  visualIndexAktif = safeIdx;
  renderPanelDetailVisual();
  resetTimerAutoplayVisual();
}

function pastikanKotakSpotlightRumus() {
  let box = document.getElementById("visual-formula-spotlight");
  if (!box) {
    const stageBox = document.querySelector("#tab-animasi .visual-stage-box");
    const stepPills = document.getElementById("visual-step-pills");
    if (stageBox) {
      box = document.createElement("div");
      box.id = "visual-formula-spotlight";
      box.className = "visual-formula-spotlight hidden";
      if (stepPills && stepPills.parentElement === stageBox) {
        stageBox.insertBefore(box, stepPills);
      } else {
        stageBox.appendChild(box);
      }
    }
  }
  return box;
}

function escapeHtmlVisual(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderPanelDetailVisual() {
  const daftar = getDaftarItemVisualAktif();
  const pillsEl = document.getElementById("visual-step-pills");
  const badgeEl = document.getElementById("visual-detail-badge");
  const titleEl = document.getElementById("visual-detail-title");
  const descEl = document.getElementById("visual-detail-desc");
  const exampleEl = document.getElementById("visual-detail-example");
  const spotlightEl = pastikanKotakSpotlightRumus();

  if (daftar.length === 0) return;
  if (visualIndexAktif >= daftar.length) visualIndexAktif = 0;

  if (pillsEl) {
    pillsEl.innerHTML = daftar
      .map((item, i) => {
        const label =
          visualModeAktif === "rumus"
            ? `${i + 1}. ${String(item.nama || `Rumus ${i + 1}`).slice(0, 22)}`
            : `${i + 1}. ${String(item.label_pendek || `Tahap ${i + 1}`).slice(0, 18)}`;
        return `<button type="button" class="v-step-pill ${
          i === visualIndexAktif ? "active" : ""
        }" onclick="pilihTahapVisual(${i})">${escapeHtmlVisual(label)}</button>`;
      })
      .join("");
  }

  if (visualModeAktif === "rumus" && visualRumusList.length > 0) {
    const r = visualRumusList[visualIndexAktif] || visualRumusList[0];
    const cleanLatex = String(r.rumus_latex || "")
      .replace(/^\$\$|\$\$$/g, "")
      .replace(/^\$|\$$/g, "")
      .trim();

    if (spotlightEl) {
      spotlightEl.classList.remove("hidden");
      spotlightEl.innerHTML = `
        <div class="visual-formula-spotlight-label">📐 RUMUS ${visualIndexAktif + 1} DARI ${visualRumusList.length} • ${escapeHtmlVisual(r.nama)}</div>
        <div class="visual-formula-spotlight-math">$$${cleanLatex}$$</div>
      `;
      if (typeof renderKaTeXSafe === "function") {
        renderKaTeXSafe(spotlightEl);
      } else if (typeof renderMathInElement === "function") {
        renderMathInElement(spotlightEl, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false }
          ],
          throwOnError: false
        });
      }
    }

    if (badgeEl) {
      badgeEl.innerText = `📐 RUMUS ${visualIndexAktif + 1} / ${visualRumusList.length}`;
    }
    if (titleEl) {
      titleEl.innerText = r.nama || `Rumus ${visualIndexAktif + 1}`;
    }
    if (descEl) {
      const infoUtama =
        r.kapan_dipakai ||
        r.turunan ||
        "Perhatikan hubungan setiap variabel pada diagram blueprint di atas.";
      if (typeof renderKontenDenganMath === "function") {
        renderKontenDenganMath(infoUtama, descEl, false);
      } else {
        descEl.innerText = infoUtama;
      }
    }
    if (exampleEl) {
      const simbolList = Array.isArray(r.simbol) ? r.simbol : [];
      if (simbolList.length > 0) {
        const daftarSimbol = simbolList
          .map(
            (s) =>
              `• $${String(s.simbol || "").replace(/^\$|\$$/g, "")}$ = ${
                s.arti || ""
              }${s.satuan ? ` (${s.satuan})` : ""}`
          )
          .join("\n");
        if (typeof renderKontenDenganMath === "function") {
          renderKontenDenganMath(daftarSimbol, exampleEl, false);
        } else {
          exampleEl.innerText = daftarSimbol;
        }
      } else if (r.turunan) {
        if (typeof renderKontenDenganMath === "function") {
          renderKontenDenganMath(`Bentuk turunan/variasi: ${r.turunan}`, exampleEl, false);
        } else {
          exampleEl.innerText = `Bentuk turunan/variasi: ${r.turunan}`;
        }
      } else {
        exampleEl.innerText =
          "Klik rumus lain di atas untuk membandingkan struktur persamaan.";
      }
    }
    return;
  }

  // MODE 2: PETA ALUR KONSEP
  if (spotlightEl) {
    spotlightEl.classList.add("hidden");
  }

  const tahap = daftar[visualIndexAktif] || daftar[0];
  if (badgeEl) {
    badgeEl.innerText = `🧭 TAHAP ${visualIndexAktif + 1} / ${daftar.length}`;
  }
  if (titleEl) {
    titleEl.innerText = tahap.judul || `Tahap ${visualIndexAktif + 1}`;
  }
  if (descEl) {
    if (typeof renderKontenDenganMath === "function") {
      renderKontenDenganMath(tahap.penjelasan || "", descEl, false);
    } else {
      descEl.innerText = tahap.penjelasan || "";
    }
  }
  if (exampleEl) {
    const teksContoh = `💡 Penerapan: ${
      tahap.contoh_nyata || "Hubungkan konsep ini dengan tahap berikutnya."
    }`;
    if (typeof renderKontenDenganMath === "function") {
      renderKontenDenganMath(teksContoh, exampleEl, false);
    } else {
      exampleEl.innerText = teksContoh;
    }
  }
}

// Ekspos handler ke global window agar selalu terjangkau dari atribut onclick HTML
window.bangunFallbackVisualDariMateri = bangunFallbackVisualDariMateri;
window.buatDataVisualInteraktif = buatDataVisualInteraktif;
window.mulaiMesinVisual = mulaiMesinVisual;
window.perbaruiHeaderModeVisual = perbaruiHeaderModeVisual;
window.ubahModeVisual = ubahModeVisual;
window.bukaVisualisasiRumusTertentu = bukaVisualisasiRumusTertentu;
window.getDaftarItemVisualAktif = getDaftarItemVisualAktif;
window.hentikanMesinVisual = hentikanMesinVisual;
window.resetTimerAutoplayVisual = resetTimerAutoplayVisual;
window.toggleAutoplayVisual = toggleAutoplayVisual;
window.geserTahapVisual = geserTahapVisual;
window.pilihTahapVisual = pilihTahapVisual;
window.renderPanelDetailVisual = renderPanelDetailVisual;