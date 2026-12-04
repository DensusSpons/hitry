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
          label_pendek: dataMateri.judul.slice(0, 22),
          judul: dataMateri.judul,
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
Keluarkan HANYA JSON Object valid tanpa teks tambahan:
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
        const parsed = await ekstrakJSONDenganAutoRepair(raw);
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
              subjudul_visual: String(parsed.subjudul_visual || "Ketuk node pada kanvas atau gunakan tombol navigasi untuk mengamati setiap konsep."),
              tahapan: tahapanValid
            };
          }
        }
      } catch (e) {
        console.warn("Menggunakan generator visual otomatis dari bab materi:", e);
      }
      return bangunFallbackVisualDariMateri(dataMateri);
    }

    // =========================================================
    // MESIN KANVAS ANIMASI HTML5 (VISUALISASI RUMUS BESAR & PETA KONSEP)
    // =========================================================
    function mulaiMesinVisual(visualData, rumusList = []) {
      visualDataAktif = visualData;
      visualRumusList = Array.isArray(rumusList) ? rumusList : [];
      visualModeAktif = visualRumusList.length > 0 ? "rumus" : "konsep";
      visualIndexAktif = 0;
      visualAutoplay = true;

      const switcherEl = document.getElementById("visual-mode-switcher");
      if (switcherEl) {
        if (visualRumusList.length > 0) {
          switcherEl.classList.remove("hidden");
          switcherEl.querySelectorAll(".visual-mode-btn").forEach(b => {
            b.classList.toggle("active", b.dataset.vmode === visualModeAktif);
          });
        } else {
          switcherEl.classList.add("hidden");
        }
      }

      perbaruiHeaderModeVisual();
      document.getElementById("btn-visual-autoplay").innerText = "⏸ Jeda Otomatis";

      renderPanelDetailVisual();
      mulaiLoopAnimasiKanvas();
      resetTimerAutoplayVisual();
    }

    function perbaruiHeaderModeVisual() {
      if (visualModeAktif === "rumus" && visualRumusList.length > 0) {
        document.getElementById("visual-stage-title").innerText = `Blueprint Visual Rumus (${visualRumusList.length} Rumus)`;
        document.getElementById("visual-stage-subtitle").innerText = "Amati struktur komponen rumus di kanvas dan kotak rumus besar di bawah ini.";
      } else {
        document.getElementById("visual-stage-title").innerText = (visualDataAktif && visualDataAktif.judul_visual) || "Peta Konsep Interaktif";
        document.getElementById("visual-stage-subtitle").innerText = (visualDataAktif && visualDataAktif.subjudul_visual) || "Ketuk node pada kanvas untuk melihat detail.";
      }
    }

    function ubahModeVisual(mode, btnEl) {
      visualModeAktif = mode;
      visualIndexAktif = 0;
      document.querySelectorAll(".visual-mode-btn").forEach(b => b.classList.remove("active"));
      if (btnEl) btnEl.classList.add("active");
      perbaruiHeaderModeVisual();
      renderPanelDetailVisual();
      resetTimerAutoplayVisual();
    }

    function bukaVisualisasiRumusTertentu(idxRumus) {
      const tabAnimBtn = document.querySelectorAll(".ws-tab-btn")[2];
      bukaTab("tab-animasi", tabAnimBtn);
      if (visualRumusList.length > 0) {
        visualModeAktif = "rumus";
        visualIndexAktif = Math.max(0, Math.min(idxRumus, visualRumusList.length - 1));
        const switcherEl = document.getElementById("visual-mode-switcher");
        if (switcherEl) {
          switcherEl.querySelectorAll(".visual-mode-btn").forEach(b => {
            b.classList.toggle("active", b.dataset.vmode === "rumus");
          });
        }
        perbaruiHeaderModeVisual();
        renderPanelDetailVisual();
        resetTimerAutoplayVisual();
      }
    }

    function getDaftarItemVisualAktif() {
      if (visualModeAktif === "rumus" && visualRumusList.length > 0) {
        return visualRumusList;
      }
      return (visualDataAktif && visualDataAktif.tahapan) || [];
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
        if (!visualAutoplay || document.getElementById("tab-animasi").classList.contains("hidden")) return;
        const currList = getDaftarItemVisualAktif();
        if (currList.length === 0) return;
        visualIndexAktif = (visualIndexAktif + 1) % currList.length;
        renderPanelDetailVisual();
      }, 4800);
    }

    function toggleAutoplayVisual() {
      visualAutoplay = !visualAutoplay;
      const btn = document.getElementById("btn-visual-autoplay");
      btn.innerText = visualAutoplay ? "⏸ Jeda Otomatis" : "▶ Putar Otomatis";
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
          spotlightBox.classList.remove("hidden");
          spotlightLabel.innerText = `📐 VISUALISASI RUMUS • ${r.nama.toUpperCase()}`;
          spotlightMath.innerHTML = `$$${r.rumus_latex}$$`;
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
          b.innerText = `${idx + 1}. ${itemR.nama.slice(0, 22)}`;
          b.onclick = () => pilihTahapVisual(idx);
          pillsEl.appendChild(b);
        });
        return;
      }

      if (spotlightBox) spotlightBox.classList.add("hidden");
      const item = list[visualIndexAktif] || list[0];

      document.getElementById("visual-step-counter").innerText = `Tahap ${visualIndexAktif + 1} / ${list.length}`;
      document.getElementById("visual-detail-badge").innerText = `KONSEP ${visualIndexAktif + 1} DARI ${list.length}`;
      document.getElementById("visual-detail-title").innerText = item.judul;
      renderKontenDenganMath(item.penjelasan || "", document.getElementById("visual-detail-desc"), false);

      if (item.contoh) {
        exEl.classList.remove("hidden");
        renderKontenDenganMath(`**Contoh / Penerapan:** ${item.contoh}`, exEl, false);
      } else {
        exEl.classList.add("hidden");
      }

      pillsEl.innerHTML = "";
      list.forEach((t, idx) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "v-step-pill" + (idx === visualIndexAktif ? " active" : "");
        b.innerText = `${idx + 1}. ${t.label_pendek}`;
        b.onclick = () => pilihTahapVisual(idx);
        pillsEl.appendChild(b);
      });
    }
