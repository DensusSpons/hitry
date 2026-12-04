    // =========================================================
    // FITUR SIMPAN / DOWNLOAD HASIL BELAJAR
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
          <div style="line-height:1.68;color:#1E293B;margin-top:12px;padding-top:10px;border-top:1px solid #F3EFEA;">${window.marked ? marked.parse(bab.penjelasan || "") : bab.penjelasan}</div>
        </details>
      `).join("");

      const tipsHtml = (d.tips_trick || []).map(t => `
        <li style="margin-bottom:8px;"><strong>${t.judul_tip}:</strong> ${t.isi_tip}</li>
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
    <p style="margin:0;opacity:0.94;font-size:14px;">${d.ringkasan_eksekutif || ""}</p>
  </div>
  ${definisiHtml ? `<h2>📌 Istilah & Konsep Penting</h2>${definisiHtml}` : ""}
  <h2>📖 Materi Lengkap</h2>
  ${babHtml}
  ${tipsHtml ? `<h2>💡 Poin Penting & Tips Belajar</h2><div style="background:#FFF7ED;border:1px solid #FED7AA;padding:16px;border-radius:12px;"><ul>${tipsHtml}</ul></div>` : ""}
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
      URL.revokeObjectURL(url);

      sudahDidownload = true;
      hapusDraftAktif();
      document.getElementById("download-modal").classList.add("hidden");
      if (aksiSetelahModal) eksekusiAksiKeluar();
    }

    function cetakAtauSimpanPDF() {
      if (!materiAktif) return;
      sudahDidownload = true;
      hapusDraftAktif();
      document.getElementById("download-modal").classList.add("hidden");
      bukaTab("tab-intisari", document.querySelector(".ws-tab-btn"));
      setTimeout(() => {
        window.print();
        if (aksiSetelahModal) eksekusiAksiKeluar();
      }, 250);
    }

    function simpanDraftAktif(dataMateri) {
      try { localStorage.setItem("webbel_active_draft_v11", JSON.stringify(dataMateri)); } catch {}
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
        if (draft && draft.judul) {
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
      pillsEl.innerHTML = "";

      if (daftarSoal.length === 0) {
        document.getElementById("q-text").innerText = "Soal belum tersedia untuk materi ini.";
        document.getElementById("q-options").innerHTML = "";
        return;
      }

      daftarSoal.forEach((_, idx) => {
        const pill = document.createElement("button");
        pill.className = "q-pill";
        if (idx === indexSoalAktif) pill.classList.add("current");
        if (jawabanUser[idx]) {
          pill.classList.add(jawabanUser[idx].benar ? "answered-correct" : "answered-wrong");
        }
        pill.innerText = idx + 1;
        pill.onclick = () => {
          indexSoalAktif = idx;
          renderKuis();
        };
        pillsEl.appendChild(pill);
      });

      const soal = daftarSoal[indexSoalAktif];
      const badge = document.getElementById("q-diff-badge");
      const tingkat = (soal.tingkat || "MUDAH").toUpperCase();
      const labelTingkat = tingkat === "SULIT"
        ? "SULIT • Analisis Kasus (HOTS)"
        : tingkat === "SEDANG"
          ? "SEDANG • Penerapan & Struktur"
          : "MUDAH • Pemahaman Konsep";

      badge.innerText = `SOAL ${indexSoalAktif + 1} / ${daftarSoal.length} • ${labelTingkat}`;
      badge.className = "diff-badge " + (tingkat === "SULIT" ? "diff-sulit" : tingkat === "SEDANG" ? "diff-sedang" : "diff-mudah");

      document.getElementById("q-text").innerText = soal.pertanyaan;

      const optionsEl = document.getElementById("q-options");
      optionsEl.innerHTML = "";
      const sudahDijawab = jawabanUser[indexSoalAktif] !== undefined;
      const hurufOpsi = ["A", "B", "C", "D", "E"];

      (soal.opsi || []).forEach((teksOpsi, optIdx) => {
        const btn = document.createElement("button");
        btn.className = "quiz-option-btn";
        btn.innerText = `${hurufOpsi[optIdx] || optIdx + 1}. ${teksOpsi}`;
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

      const expBox = document.getElementById("q-explanation");
      if (sudahDijawab) {
        expBox.classList.remove("hidden");
        expBox.innerHTML = `<strong>Pembahasan:</strong> ${soal.pembahasan || ""}`;
      } else {
        expBox.classList.add("hidden");
      }

      updateSkorKuis();
      renderKaTeXSafe(document.getElementById("quiz-active-card"));
    }

    function pilihJawabanKuis(optIdx) {
      const soal = daftarSoal[indexSoalAktif];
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
      document.getElementById("quiz-score-display").innerText = `Skor: ${totalBenar} / ${totalDijawab}`;
    }
