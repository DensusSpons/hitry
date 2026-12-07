    // =========================================================
    // KONFIGURASI GATEWAY LITELLM (CLOUDFLARE + LOKAL)
    // =========================================================
    const IS_LOCAL = !window.location.hostname || window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    const DEFAULT_GATEWAY = IS_LOCAL ? "http://localhost:4000" : window.location.origin;
    let LITELLM_BASE = localStorage.getItem("webbel_gateway_url") || DEFAULT_GATEWAY;
    const LITELLM_KEY = "webbel-rahasia-2026";

    let targetJumlahSoal = 15;
    let lampiranDokumenTeks = "";
    let lampiranDokumenNama = "";
    let lampiranDokumenInfo = "";
    let lampiranModeVisionPDF = false;
    let lampiranPdfGambarList = [];
    let lampiranGambarBase64 = "";
    let lampiranGambarNama = "";

    let materiAktif = null;
    let sudahDidownload = false;
    let aksiSetelahModal = null;
    let daftarSoal = [];
    let indexSoalAktif = 0;
    let jawabanUser = {};
    let riwayatChatTutor = [];

    // State Mesin Visual & Animasi Kanvas
    let visualDataAktif = null;
    let visualModeAktif = "konsep"; // "rumus" atau "konsep"
    let visualRumusList = [];
    let visualIndexAktif = 0;
    let visualAutoplay = true;
    let visualAnimFrameId = null;
    let visualAutoTimerId = null;
    let visualNodeCoords = [];
    let visualPulsePhase = 0;

    window.addEventListener("DOMContentLoaded", () => {
      cekStatusGateway();
      renderRiwayatTerakhir();
      setupDragAndDrop();
      setupCanvasInteraction();
      cekPemulihanSesiHP();
    });

    window.addEventListener("beforeunload", (e) => {
      if (materiAktif && !sudahDidownload) {
        e.preventDefault();
        e.returnValue = "Hasil pembelajaran belum diunduh.";
        return e.returnValue;
      }
    });

    function getChatCompletionsUrl() {
      return `${LITELLM_BASE.replace(/\/$/, "")}/v1/chat/completions`;
    }

    function ubahAlamatGateway() {
      const baru = prompt(
        "Masukkan alamat LiteLLM Gateway (contoh: http://192.168.100.217:4000):",
        LITELLM_BASE
      );
      if (baru && baru.trim()) {
        LITELLM_BASE = baru.trim().replace(/\/$/, "");
        localStorage.setItem("webbel_gateway_url", LITELLM_BASE);
        cekStatusGateway();
      }
    }

    async function cekStatusGateway() {
      const dot = document.getElementById("gw-dot");
      const label = document.getElementById("gw-status-text");
      try {
        const res = await fetch(`${LITELLM_BASE}/health/liveliness`, { method: "GET" });
        if (res.ok) {
          dot.classList.remove("offline");
          label.innerText = `Terhubung (${LITELLM_BASE.replace(/^https?:\/\//, "")})`;
        } else {
          throw new Error();
        }
      } catch {
        label.innerText = `Gateway (${LITELLM_BASE.replace(/^https?:\/\//, "")})`;
      }
    }

    function pilihJumlahSoal(jumlah, btnEl) {
      targetJumlahSoal = jumlah;
      document.querySelectorAll(".quiz-opt").forEach(b => b.classList.remove("active"));
      btnEl.classList.add("active");
    }

    // =========================================================
    // PENANGANAN UNGGAH FILE (PDF TEKS + AUTO VISION OCR & GAMBAR)
    // =========================================================
    document.getElementById("file-doc-input").addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      await prosesFileDokumen(file);
      e.target.value = "";
    });

    document.getElementById("file-img-input").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      prosesFileGambar(file);
      e.target.value = "";
    });

    function setupDragAndDrop() {
      const zone = document.getElementById("drop-zone");
      zone.addEventListener("dragover", (e) => {
        e.preventDefault();
        zone.classList.add("dragover");
      });
      zone.addEventListener("dragleave", () => zone.classList.remove("dragover"));
      zone.addEventListener("drop", async (e) => {
        e.preventDefault();
        zone.classList.remove("dragover");
        const file = e.dataTransfer.files[0];
        if (!file) return;
        if (file.type.startsWith("image/")) {
          prosesFileGambar(file);
        } else {
          await prosesFileDokumen(file);
        }
      });
    }

    async function prosesFileDokumen(file) {
      lampiranDokumenNama = file.name;
      lampiranDokumenTeks = "";
      lampiranPdfGambarList = [];
      lampiranModeVisionPDF = false;
      lampiranDokumenInfo = "⏳ Membaca halaman dokumen...";
      renderAttachmentBar();

      try {
        if (file.name.toLowerCase().endsWith(".pdf")) {
          if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
          }
          if (!window.pdfjsLib) {
            throw new Error("Library PDF.js gagal dimuat. Periksa koneksi internet.");
          }
          const arrayBuffer = await file.arrayBuffer();
          const pdf = await pdfjsLib.getDocument({ data: arrayBuffer, disableWorker: true }).promise;
          const totalPages = pdf.numPages;
          const maxPages = Math.min(totalPages, 25);
          let teksPerHalaman = [];
          let jumlahHalamanGambar = 0;

          for (let i = 1; i <= maxPages; i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            const pageStr = content.items.map(item => item.str).join(" ").replace(/\s+/g, " ").trim();

            if (pageStr.length >= 80) {
              teksPerHalaman.push(`[Halaman ${i}]\n${pageStr}`);
            } else {
              jumlahHalamanGambar++;
              lampiranModeVisionPDF = true;
              lampiranDokumenInfo = `⏳ Menyiapkan halaman gambar ${i}/${maxPages}...`;
              renderAttachmentBar();

              const viewport = page.getViewport({ scale: 1.85 });
              const canvas = document.createElement("canvas");
              const ctx = canvas.getContext("2d");
              canvas.width = viewport.width;
              canvas.height = viewport.height;
              await page.render({ canvasContext: ctx, viewport: viewport }).promise;
              lampiranPdfGambarList.push({
                pageNum: i,
                dataUrl: canvas.toDataURL("image/jpeg", 0.85)
              });
            }
          }

          lampiranDokumenTeks = teksPerHalaman.join("\n\n").trim();

          if (jumlahHalamanGambar > 0 && teksPerHalaman.length > 0) {
            lampiranDokumenInfo = `${teksPerHalaman.length} hal teks + ${jumlahHalamanGambar} hal gambar`;
          } else if (jumlahHalamanGambar > 0) {
            lampiranDokumenInfo = `${jumlahHalamanGambar} hal gambar siap dibaca AI`;
          } else {
            lampiranDokumenInfo = `${maxPages} halaman terbaca`;
          }
        } else {
          const isi = (await file.text()).trim();
          lampiranDokumenTeks = isi;
          lampiranDokumenInfo = `${isi.length.toLocaleString("id-ID")} karakter`;
        }
      } catch (err) {
        console.error("Gagal membaca file dokumen:", err);
        lampiranDokumenInfo = "⚠️ Gagal membaca file: " + err.message;
      }
      renderAttachmentBar();
    }

    function prosesFileGambar(file) {
      lampiranGambarNama = file.name;
      const reader = new FileReader();
      reader.onload = () => {
        lampiranGambarBase64 = reader.result;
        renderAttachmentBar();
      };
      reader.readAsDataURL(file);
    }

    function renderAttachmentBar() {
      const bar = document.getElementById("attachment-bar");
      bar.innerHTML = "";
      if (!lampiranDokumenNama && !lampiranGambarNama) {
        bar.classList.add("hidden");
        return;
      }
      bar.classList.remove("hidden");

      if (lampiranDokumenNama) {
        const chip = document.createElement("div");
        chip.className = "attachment-chip" + (lampiranModeVisionPDF ? " vision-chip" : "");
        const infoTag = lampiranDokumenInfo ? ` <span style="opacity:0.85;font-weight:500;">(${lampiranDokumenInfo})</span>` : "";
        chip.innerHTML = `📄 ${lampiranDokumenNama}${infoTag} <button type="button" onclick="hapusLampiran('doc')">×</button>`;
        bar.appendChild(chip);
      }
      if (lampiranGambarNama) {
        const chip = document.createElement("div");
        chip.className = "attachment-chip image-chip";
        chip.innerHTML = `🖼️ ${lampiranGambarNama} <button type="button" onclick="hapusLampiran('img')">×</button>`;
        bar.appendChild(chip);
      }
    }

    function hapusLampiran(jenis) {
      if (jenis === "doc") {
        lampiranDokumenNama = "";
        lampiranDokumenTeks = "";
        lampiranDokumenInfo = "";
        lampiranModeVisionPDF = false;
        lampiranPdfGambarList = [];
      } else {
        lampiranGambarNama = "";
        lampiranGambarBase64 = "";
      }
      renderAttachmentBar();
    }

    // =========================================================
    // KOMUNIKASI DENGAN LITELLM GATEWAY
    // =========================================================
    async function kirimRequestTunggal(tierModel, messages, temperature, jsonMode, maxTokens = 8192) {
      const payload = {
        model: tierModel,
        messages: messages,
        temperature: temperature,
        max_tokens: maxTokens
      };
      if (jsonMode) {
        payload.response_format = { type: "json_object" };
      }

      const res = await fetch(getChatCompletionsUrl(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${LITELLM_KEY}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        const errMsg = data.error?.message || `HTTP ${res.status}`;
        const err = new Error(errMsg);
        err.status = res.status;
        throw err;
      }

      const msgObj = data?.choices?.[0]?.message || {};
      let teksOutput = "";
      if (typeof msgObj.content === "string" && msgObj.content.trim().length > 0) {
        teksOutput = msgObj.content;
      } else if (typeof msgObj.reasoning_content === "string" && msgObj.reasoning_content.trim().length > 0) {
        teksOutput = msgObj.reasoning_content;
      }
      if (!teksOutput || teksOutput.trim().length === 0) {
        throw new Error("Respons model kosong, beralih ke jalur cadangan...");
      }
      return teksOutput;
    }

    async function panggilLiteLLM(tierModel, messages, temperature = 0.25, jsonMode = false, maxTokens = 8192) {
      const urutanTier = [tierModel];
      if (tierModel !== "tier-vision") {
        for (const cadangan of ["tier-kompleks", "tier-menengah", "tier-ringan"]) {
          if (!urutanTier.includes(cadangan)) urutanTier.push(cadangan);
        }
      }

      let errorTerakhir = null;
      for (const tierSaatIni of urutanTier) {
        try {
          return await kirimRequestTunggal(tierSaatIni, messages, temperature, jsonMode, maxTokens);
        } catch (err) {
          errorTerakhir = err;
          if (jsonMode && (err.status === 400 || /json_validate_failed|Failed to validate JSON/i.test(err.message))) {
            try {
              return await kirimRequestTunggal(tierSaatIni, messages, temperature, false, maxTokens);
            } catch (errRetry) {
              errorTerakhir = errRetry;
            }
          }
          console.warn(`Tier ${tierSaatIni} gagal (${errorTerakhir.message}), mencoba cadangan...`);
        }
      }
      throw errorTerakhir || new Error("Semua jalur model AI sedang sibuk.");
    }

    // =========================================================
    // PEMBERSIH & PARSER SECTION (ANTI BOCOR THINKING / BAHASA INGGRIS / TAG XML)
    // =========================================================
    function bersihkanNoiseDanTag(teks) {
      return (typeof teks === "string" ? teks : String(teks || ""))
        .replace(/<think>[\s\S]*?<\/think>/gi, "")
        .replace(/```[a-zA-Z]*\n?/g, "")
        .replace(/```/g, "")
        .replace(/<\/?(?:JUDUL|BIDANG|RINGKASAN|DEFINISI|ISTILAH|TOKOH|ARTI|BAB|SUBJUDUL|PENJELASAN|CONTOH|PENGAYAAN|TIP|JUDUL_TIP|ISI_TIP|VIDEO|TOPIK_VIDEO|FOKUS_VIDEO|KATA_KUNCI)>/gi, "")
        .replace(/\*{3,}/g, "")
        .trim();
    }

    function ambilBagianSection(teksUtuh, namaSection, daftarSectionBerikutnya) {
      const penanda = `===${namaSection}===`;
      const idxMulai = teksUtuh.lastIndexOf(penanda);
      if (idxMulai === -1) return "";
      const mulaiKonten = idxMulai + penanda.length;

      let idxAkhir = teksUtuh.length;
      for (const nextSec of daftarSectionBerikutnya) {
        const pos = teksUtuh.indexOf(`===${nextSec}===`, mulaiKonten);
        if (pos !== -1 && pos < idxAkhir) {
          idxAkhir = pos;
        }
      }
      return bersihkanNoiseDanTag(teksUtuh.slice(mulaiKonten, idxAkhir));
    }

    function normalisasiLatexRumus(raw) {
      let s = String(raw || "")
        .replace(/<think>[\s\S]*?<\/think>/gi, "")
        .replace(/`/g, "")
        .replace(/\\\[/g, "$$")
        .replace(/\\\]/g, "$$")
        .replace(/\\\(/g, "$")
        .replace(/\\\)/g, "$")
        .trim();
      s = s.replace(/^\$\$\s*/, "").replace(/\s*\$\$$/, "").replace(/^\$\s*/, "").replace(/\s*\$$/, "").trim();
      return s;
    }

    function parseBlokRumusUtama(rawRumus) {
      if (!rawRumus || /TIDAK_ADA/i.test(rawRumus.trim())) return [];
      const hasil = [];
      const blokList = rawRumus.split(/---+|\n(?=###\s+)/).map(b => b.trim()).filter(Boolean);

      for (const blok of blokList) {
        const baris = blok.split(/\n+/).map(l => l.trim()).filter(Boolean);
        if (baris.length === 0) continue;

        let nama = "";
        let rumusLatex = "";
        let turunan = "";
        let simbolList = [];
        let kapanDipakai = "";

        for (const line of baris) {
          if (/^###\s+/.test(line)) {
            nama = line.replace(/^###\s+(?:\d+[.)]\s*)?/, "").replace(/\*\*/g, "").trim();
          } else if (/^(?:[-*•]\s*)?(?:\*\*)?Nama\s*Rumus(?:\*\*)?\s*:/i.test(line)) {
            nama = line.replace(/^(?:[-*•]\s*)?(?:\*\*)?Nama\s*Rumus(?:\*\*)?\s*:/i, "").replace(/\*\*/g, "").trim();
          } else if (/^(?:[-*•]\s*)?(?:\*\*)?Rumus\s*Utama(?:\*\*)?\s*:/i.test(line)) {
            rumusLatex = normalisasiLatexRumus(line.replace(/^(?:[-*•]\s*)?(?:\*\*)?Rumus\s*Utama(?:\*\*)?\s*:/i, ""));
          } else if (/^(?:[-*•]\s*)?(?:\*\*)?(?:Rumus\s*Turunan|Variasi)(?:\*\*)?\s*:/i.test(line)) {
            turunan = line.replace(/^(?:[-*•]\s*)?(?:\*\*)?(?:Rumus\s*Turunan|Variasi)(?:\*\*)?\s*:/i, "").trim();
          } else if (/^(?:[-*•]\s*)?(?:\*\*)?(?:Keterangan\s*Simbol|Simbol)(?:\*\*)?\s*:/i.test(line)) {
            const rawSim = line.replace(/^(?:[-*•]\s*)?(?:\*\*)?(?:Keterangan\s*Simbol|Simbol)(?:\*\*)?\s*:/i, "").trim();
            rawSim.split(/[;|]/).forEach(part => {
              const p = part.trim();
              if (!p) return;
              const eqIdx = p.indexOf("=");
              if (eqIdx !== -1) {
                simbolList.push({
                  simbol: p.slice(0, eqIdx).trim(),
                  arti: p.slice(eqIdx + 1).trim()
                });
              } else {
                simbolList.push({ simbol: "", arti: p });
              }
            });
          } else if (/^(?:[-*•]\s*)?(?:\*\*)?(?:Kapan\s*Dipakai|Kegunaan)(?:\*\*)?\s*:/i.test(line)) {
            kapanDipakai = line.replace(/^(?:[-*•]\s*)?(?:\*\*)?(?:Kapan\s*Dipakai|Kegunaan)(?:\*\*)?\s*:/i, "").replace(/\*\*/g, "").trim();
          } else if (!rumusLatex && (line.includes("$$") || line.includes("\\frac") || line.includes("\\sum") || line.includes("\\sqrt") || line.includes("="))) {
            rumusLatex = normalisasiLatexRumus(line);
          }
        }

        if (rumusLatex && rumusLatex.length >= 2) {
          hasil.push({
            nama: nama || `Rumus ${hasil.length + 1}`,
            rumus_latex: rumusLatex,
            turunan,
            simbol: simbolList,
            kapan_dipakai: kapanDipakai || "Gunakan sesuai variabel yang diketahui pada soal."
          });
        }
      }
      return hasil;
    }

    function ekstrakRumusCadanganDariBab(babMateri) {
      const ditemukan = [];
      const seen = new Set();
      (babMateri || []).forEach((bab, idx) => {
        const teks = String(bab.penjelasan || "");
        const matches = teks.match(/\$\$([\s\S]+?)\$\$/g) || [];
        matches.forEach(m => {
          const bersih = normalisasiLatexRumus(m);
          const norm = bersih.replace(/\s+/g, "");
          if (bersih.length >= 3 && !seen.has(norm)) {
            seen.add(norm);
            ditemukan.push({
              nama: `${bab.subjudul} (Rumus ${ditemukan.length + 1})`,
              rumus_latex: bersih,
              turunan: "",
              simbol: [],
              kapan_dipakai: `Bagian dari sub-bab ${bab.subjudul}.`
            });
          }
        });
      });
      return ditemukan.slice(0, 8);
    }

    function parseHasilMateriTerstruktur(rawTeks) {
      let teks = (typeof rawTeks === "string" ? rawTeks : String(rawTeks || ""))
        .replace(/<think>[\s\S]*?<\/think>/gi, "")
        .trim();

      const posJudul = teks.indexOf("===JUDUL===");
      if (posJudul !== -1) {
        teks = teks.slice(posJudul);
      }

      const urutanSection = [
        "JUDUL",
        "MAPEL",
        "RINGKASAN",
        "RUMUS_UTAMA",
        "ISTILAH_KUNCI",
        "MATERI_LENGKAP",
        "TIPS_CEPAT",
        "VIDEO_YOUTUBE"
      ];

      let judul = ambilBagianSection(teks, "JUDUL", urutanSection.slice(1))
        .replace(/[\r\n]+/g, " ")
        .replace(/^#+\s*/, "")
        .slice(0, 120)
        .trim();
      if (!judul) judul = "Ringkasan Materi Belajar";

      let bidang = ambilBagianSection(teks, "MAPEL", urutanSection.slice(2))
        .replace(/[\r\n]+/g, " ")
        .slice(0, 40)
        .trim();
      if (!bidang) bidang = "Umum";

      const ringkasan = ambilBagianSection(teks, "RINGKASAN", urutanSection.slice(3));

      const rawRumus = ambilBagianSection(teks, "RUMUS_UTAMA", urutanSection.slice(4));
      const rumus_utama = parseBlokRumusUtama(rawRumus);

      const rawIstilah = ambilBagianSection(teks, "ISTILAH_KUNCI", urutanSection.slice(5));
      const definisi_kunci = [];
      if (rawIstilah) {
        rawIstilah.split(/\n+/).forEach(baris => {
          const bersihBaris = baris.replace(/^[-*•\d.]+\s*/, "").trim();
          if (!bersihBaris) return;
          const matchBold = bersihBaris.match(/^\*\*(.+?)\*\*\s*[:\-–]\s*(.+)$/);
          if (matchBold) {
            definisi_kunci.push({
              istilah: matchBold[1].trim(),
              definisi: matchBold[2].trim()
            });
          } else if (bersihBaris.includes(":")) {
            const idxColon = bersihBaris.indexOf(":");
            const term = bersihBaris.slice(0, idxColon).replace(/\*\*/g, "").trim();
            const def = bersihBaris.slice(idxColon + 1).trim();
            if (term && def && term.length < 70) {
              definisi_kunci.push({ istilah: term, definisi: def });
            }
          }
        });
      }

      const rawMateri = ambilBagianSection(teks, "MATERI_LENGKAP", urutanSection.slice(6));
      const bab_materi = [];
      if (rawMateri) {
        const potonganBab = rawMateri.split(/\n(?=#{2,3}\s+)/);
        potonganBab.forEach(blok => {
          const trimBlok = blok.trim();
          if (!trimBlok) return;
          const barisPertamaMatch = trimBlok.match(/^#{2,3}\s+(?:\d+[.)]\s*)?(.+?)(\n|$)/);
          if (barisPertamaMatch) {
            const subjudul = barisPertamaMatch[1].replace(/\*\*/g, "").trim();
            const isi = trimBlok.slice(barisPertamaMatch[0].length).trim();
            if (isi) {
              bab_materi.push({ subjudul, penjelasan: isi });
            }
          } else {
            bab_materi.push({
              subjudul: judul,
              penjelasan: trimBlok
            });
          }
        });
      }

      const rawTips = ambilBagianSection(teks, "TIPS_CEPAT", urutanSection.slice(7));
      const tips_trick = [];
      if (rawTips) {
        rawTips.split(/\n+/).forEach(baris => {
          const bersihBaris = baris.replace(/^[-*•\d.]+\s*/, "").trim();
          if (!bersihBaris) return;
          const matchBold = bersihBaris.match(/^\*\*(.+?)\*\*\s*[:\-–]\s*(.+)$/);
          if (matchBold) {
            tips_trick.push({
              judul_tip: matchBold[1].trim(),
              isi_tip: matchBold[2].trim()
            });
          } else {
            tips_trick.push({
              judul_tip: "Catatan Penting",
              isi_tip: bersihBaris.replace(/\*\*/g, "")
            });
          }
        });
      }

      const rawVideo = ambilBagianSection(teks, "VIDEO_YOUTUBE", []);
      const referensi_youtube = [];
      if (rawVideo) {
        rawVideo.split(/\n+/).forEach(baris => {
          const bersihBaris = baris.replace(/^[-*•\d.]+\s*/, "").trim();
          if (!bersihBaris) return;
          const parts = bersihBaris.split("|").map(s => s.replace(/\*\*/g, "").trim());
          if (parts.length >= 2) {
            referensi_youtube.push({
              judul_topik: parts[0],
              fokus_belajar: parts[1],
              kata_kunci_youtube: parts[2] || parts[0]
            });
          } else {
            referensi_youtube.push({
              judul_topik: bersihBaris.replace(/\*\*/g, ""),
              fokus_belajar: "Simak video penjelasan konsep sesuai topik materi",
              kata_kunci_youtube: bersihBaris.replace(/\*\*/g, "")
            });
          }
        });
      }

      return {
        judul,
        bidang,
        ringkasan_eksekutif: ringkasan,
        rumus_utama,
        definisi_kunci,
        bab_materi,
        tips_trick,
        referensi_youtube,
        raw_fallback: bersihkanNoiseDanTag(teks)
      };
    }

    function pecahTeksJadiChunk(teks, maksKarakter = 14000) {
      if (teks.length <= maksKarakter) return [teks];
      const paragrafList = teks.split(/\n\n+/);
      const chunks = [];
      let buffer = "";
      for (const p of paragrafList) {
        if ((buffer.length + p.length + 2) > maksKarakter && buffer.length > 0) {
          chunks.push(buffer.trim());
          buffer = p;
        } else {
          buffer += (buffer ? "\n\n" : "") + p;
        }
      }
      if (buffer.trim()) chunks.push(buffer.trim());
      return chunks;
    }

    // =========================================================
    // PARSER JSON (UNTUK KUIS & DATA SIMULASI VISUAL)
    // =========================================================
    function bersihkanStringJSON(teksMentah) {
      const aman = typeof teksMentah === "string" ? teksMentah : String(teksMentah || "");
      let bersih = aman.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
      bersih = bersih.replace(/^```(?:json|html)?/i, "").replace(/```$/i, "").trim();

      const awalObj = bersih.indexOf("{");
      const awalArr = bersih.indexOf("[");
      let start = -1;
      let end = -1;

      if (awalObj !== -1 && (awalArr === -1 || awalObj < awalArr)) {
        start = awalObj;
        end = bersih.lastIndexOf("}");
      } else if (awalArr !== -1) {
        start = awalArr;
        end = bersih.lastIndexOf("]");
      }

      if (start !== -1 && end !== -1) {
        bersih = bersih.slice(start, end + 1);
      }

      bersih = bersih.replace(/,\s*([}\]])/g, "$1");
      bersih = bersih.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
      return bersih;
    }

    async function ekstrakJSONDenganAutoRepair(teksMentah) {
      const kandidat = bersihkanStringJSON(teksMentah);
      try {
        return JSON.parse(kandidat);
      } catch {
        const promptRepair = `Perbaiki sintaks JSON berikut agar menjadi JSON valid 100% dalam Bahasa Indonesia. Keluarkan HANYA JSON valid tanpa teks tambahan:\n\n${kandidat}`;
        const hasilPerbaikan = await panggilLiteLLM("tier-ringan", [{ role: "user", content: promptRepair }], 0.1, false, 4096);
        return JSON.parse(bersihkanStringJSON(hasilPerbaikan));
      }
    }

    // =========================================================
    // MESIN ANTI-DUPLIKASI MATERI (DEDUPLIKASI SUB-BAB, PARAGRAF & ISTILAH)
    // =========================================================
    function normalisasiTeksKunci(str) {
      return String(str || "")
        .toLowerCase()
        .replace(/^(?:bab\s+[ivxlcdm\d]+|bagian\s+\d+|\d+|[a-z])[.):\-–]\s*/i, "")
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    }

    function hitungKemiripanTeks(a, b) {
      const na = normalisasiTeksKunci(a);
      const nb = normalisasiTeksKunci(b);
      if (!na || !nb) return 0;
      if (na === nb) return 1;
      if (na.length > 20 && nb.length > 20 && (na.includes(nb) || nb.includes(na))) return 0.9;

      const tokA = new Set(na.split(" ").filter(w => w.length > 2));
      const tokB = new Set(nb.split(" ").filter(w => w.length > 2));
      if (tokA.size === 0 || tokB.size === 0) return 0;

      let irisan = 0;
      for (const t of tokA) {
        if (tokB.has(t)) irisan++;
      }
      return (2 * irisan) / (tokA.size + tokB.size);
    }

    function saringBlokDuplikatDalamBab(penjelasan, blokSudahTercatat) {
      const blokList = String(penjelasan || "").split(/\n\n+/);
      const hasilBlok = [];

      for (const blok of blokList) {
        const trimBlok = blok.trim();
        if (!trimBlok) continue;

        const barisList = trimBlok.split(/\n/);
        const apakahList = barisList.length > 1 && barisList.every(b => /^\s*(?:[-*•]|\d+[.)])\s+/.test(b));

        if (apakahList) {
          const barisUnik = [];
          for (const brs of barisList) {
            const normBrs = normalisasiTeksKunci(brs);
            if (normBrs.length < 15) {
              barisUnik.push(brs);
              continue;
            }
            const sudahAda = blokSudahTercatat.some(prev => hitungKemiripanTeks(prev, normBrs) >= 0.78);
            if (!sudahAda) {
              blokSudahTercatat.push(normBrs);
              barisUnik.push(brs);
            }
          }
          if (barisUnik.length > 0) {
            hasilBlok.push(barisUnik.join("\n"));
          }
        } else {
          const normBlok = normalisasiTeksKunci(trimBlok);
          if (normBlok.length < 25) {
            hasilBlok.push(trimBlok);
            continue;
          }
          const sudahAda = blokSudahTercatat.some(prev => hitungKemiripanTeks(prev, normBlok) >= 0.75);
          if (!sudahAda) {
            blokSudahTercatat.push(normBlok);
            hasilBlok.push(trimBlok);
          }
        }
      }

      return hasilBlok.join("\n\n").trim();
    }

    function gabungkanDanDeduplikasiMateri(hasilChunks) {
      const utama = hasilChunks[0] || {};
      const judul = utama.judul || "Materi Belajar";
      const bidang = utama.bidang || "Umum";
      const ringkasan_eksekutif = utama.ringkasan_eksekutif || "";

      // 1. Deduplikasi Istilah Kunci (satu istilah muncul tepat satu kali)
      const mapIstilah = new Map();
      for (const chunk of hasilChunks) {
        for (const item of (chunk.definisi_kunci || [])) {
          if (!item || !item.istilah || !item.definisi) continue;
          const key = normalisasiTeksKunci(item.istilah);
          if (!key) continue;
          if (!mapIstilah.has(key)) {
            mapIstilah.set(key, {
              istilah: item.istilah.trim(),
              definisi: item.definisi.trim()
            });
          } else {
            const lama = mapIstilah.get(key);
            if (item.definisi.trim().length > lama.definisi.length + 15) {
              mapIstilah.set(key, {
                istilah: lama.istilah,
                definisi: item.definisi.trim()
              });
            }
          }
        }
      }
      const definisi_kunci = Array.from(mapIstilah.values());

      // 2. Deduplikasi & Penggabungan Sub-Bab Materi (tidak ada bab ganda atau penjelasan berulang)
      const babGabungan = [];
      const blokSudahTercatat = [];
      const polaBabPenutupRedundan = /^(?:kesimpulan|penutup|rangkuman|ringkasan\s+akhir|simpulan)$/i;

      for (const chunk of hasilChunks) {
        for (const bab of (chunk.bab_materi || [])) {
          if (!bab || !bab.subjudul || !bab.penjelasan) continue;
          const judulBersih = bab.subjudul.replace(/^\d+[.)]\s*/, "").trim();
          const normJudul = normalisasiTeksKunci(judulBersih);
          if (!normJudul) continue;

          if (polaBabPenutupRedundan.test(normJudul) && babGabungan.length >= 2) {
            continue;
          }

          const idxSerupa = babGabungan.findIndex(existing => hitungKemiripanTeks(existing.subjudul, judulBersih) >= 0.65);

          if (idxSerupa !== -1) {
            const tambahanUnik = saringBlokDuplikatDalamBab(bab.penjelasan, blokSudahTercatat);
            if (tambahanUnik) {
              babGabungan[idxSerupa].penjelasan += "\n\n" + tambahanUnik;
            }
          } else {
            const isiUnik = saringBlokDuplikatDalamBab(bab.penjelasan, blokSudahTercatat);
            if (isiUnik && isiUnik.length >= 20) {
              babGabungan.push({
                subjudul: judulBersih,
                penjelasan: isiUnik
              });
            }
          }
        }
      }

      // 3. Deduplikasi Tips & Trik
      const tipsUnik = [];
      for (const chunk of hasilChunks) {
        for (const tip of (chunk.tips_trick || [])) {
          if (!tip || !tip.isi_tip) continue;
          const duplikatTip = tipsUnik.some(t =>
            hitungKemiripanTeks(t.judul_tip, tip.judul_tip) >= 0.72 ||
            hitungKemiripanTeks(t.isi_tip, tip.isi_tip) >= 0.72
          );
          if (!duplikatTip) {
            tipsUnik.push({
              judul_tip: (tip.judul_tip || "Catatan Penting").trim(),
              isi_tip: tip.isi_tip.trim()
            });
          }
        }
      }

      // 4. Deduplikasi Referensi Video YouTube
      const videoUnik = [];
      for (const chunk of hasilChunks) {
        for (const vid of (chunk.referensi_youtube || [])) {
          if (!vid || !vid.judul_topik) continue;
          const duplikatVid = videoUnik.some(v => hitungKemiripanTeks(v.judul_topik, vid.judul_topik) >= 0.7);
          if (!duplikatVid) {
            videoUnik.push(vid);
          }
        }
      }

      const rumusUnik = [];
      const seenRumus = new Set();
      for (const chunk of hasilChunks) {
        for (const r of (chunk.rumus_utama || [])) {
          if (!r || !r.rumus_latex) continue;
          const keyR = r.rumus_latex.replace(/\s+/g, "").toLowerCase();
          if (!seenRumus.has(keyR)) {
            seenRumus.add(keyR);
            rumusUnik.push(r);
          }
        }
      }

      return {
        judul,
        bidang,
        ringkasan_eksekutif,
        rumus_utama: rumusUnik.slice(0, 12),
        definisi_kunci,
        bab_materi: babGabungan,
        tips_trick: tipsUnik.slice(0, 8),
        referensi_youtube: videoUnik.slice(0, 5)
      };
    }

    // =========================================================
    // PIPELINE UTAMA: PROSES MATERI, VISUAL INTERAKTIF & SOAL TERARAH
    // =========================================================
    async function prosesSatuChunkMateri(teksChunk, indeksChunk, totalChunk, arahanPengguna = "", daftarSubbabSudahAda = []) {
      const infoBagian = totalChunk > 1 ? ` (Bagian ${indeksChunk + 1} dari ${totalChunk})` : "";
      const blokArahan = arahanPengguna
        ? `\nArahan Penyajian dari Siswa (ikuti gaya penyajian ini saat menjelaskan materi):\n"${arahanPengguna}"\n`
        : "";
      const blokAntiUlangChunk = daftarSubbabSudahAda.length > 0
        ? `\nPERHATIAN — SUB-BAB BERIKUT SUDAH DIJELASKAN PADA BAGIAN SEBELUMNYA:\n${daftarSubbabSudahAda.map((j, i) => `${i + 1}. ${j}`).join("\n")}\nDILARANG keras membuat ulang atau mengulang penjelasan sub-bab di atas! Lanjutkan HANYA untuk topik/sub-bab baru yang belum dibahas.\n`
        : "";

      const promptMateri = `Kamu adalah guru pendamping belajar siswa SMA di Indonesia.
Tugasmu: mengolah Teks Materi Sumber${infoBagian} di bawah ini menjadi catatan belajar yang SANGAT TERSTRUKTUR, LENGKAP, dan MUDAH DIPAHAMI.
${blokArahan}${blokAntiUlangChunk}
ATURAN WAJIB:
1. KHUSUS MATERI EKSAKTA / HITUNGAN (Matematika, Fisika, Kimia, Statistika, Biologi Hitungan, Ekonomi Kuantitatif):
   - **PERBANYAK RUMUS**: Wajib mencantumkan SELURUH rumus pokok, rumus turunan, variasi kasus (misal: data tunggal vs kelompok, keadaan awal vs akhir, dsb.), serta rumus cepat yang terkait erat dengan topik ini (targetkan 5–10 rumus lengkap di bagian ===RUMUS_UTAMA=== dan di dalam sub-bab!). Tulis semua rumus dengan sintaks LaTeX bersih (\`$$...$$\` untuk rumus utama dan \`$...$\` untuk simbol di dalam kalimat).
   - **PENGERTIAN / DEFINISI RINGKAS SAJA**: Untuk materi eksakta, jangan menulis definisi atau teori pengantar yang terlalu mendetail/panjang! Cukup tulis pengertian singkat 1–2 kalimat yang langsung membuat siswa paham inti konsepnya, lalu fokuskan penjelasan pada rumus-rumus, arti tiap simbol, dan contoh penerapan langkah demi langkah.
2. ANTI-PENGULANGAN (MUNCUL SEKALI SAJA): Jelaskan setiap sub-bab, konsep, dan istilah HANYA SATU KALI secara tuntas dan padat makna. DILARANG membuat sub-bab "Kesimpulan/Penutup" di akhir materi karena ringkasan sudah ada di atas.
3. BAHASA 100% INDONESIA: Tulis seluruh penjelasan dalam Bahasa Indonesia yang jelas dan runtut.
4. DILARANG MENULIS MONOLOG / BAHASA INGGRIS: Langsung mulai jawabanmu persis dari baris ===JUDUL=== tanpa catatan berpikir.
5. FORMAT PENULISAN BERSIH: Gunakan pemisah ===NAMA_BAGIAN=== dan Markdown rapi (heading ###, bullet list -, dan blockquote >).

Teks Materi Sumber${infoBagian}:
"""
${teksChunk}
"""

Ikuti susunan keluaran ini secara persis (langsung mulai dari baris pertama):

===JUDUL===
Tulis satu baris judul materi yang singkat, jelas, dan spesifik

===MAPEL===
Tulis satu nama mata pelajaran (contoh: Matematika, Fisika, Kimia, Statistika, Biologi, Ekonomi)

===RINGKASAN===
Tulis 2 sampai 3 kalimat ringkasan inti materi agar siswa langsung paham gambaran besarnya.

===RUMUS_UTAMA===
(Jika materi memiliki rumus/persamaan, wajib isi minimal 4–8 blok rumus lengkap dipisah tanda ---. Jika materi murni hafalan/non-eksakta tanpa rumus sama sekali, tulis: TIDAK_ADA)
### Nama Rumus 1
- **Rumus Utama**: $$tulis_rumus_latex_utama_disini$$
- **Rumus Turunan**: $$tulis_rumus_turunan_atau_variasi_disini$$
- **Simbol**: $x$ = arti simbol pertama; $y$ = arti simbol kedua
- **Kapan Dipakai**: Penjelasan singkat 1 kalimat kapan rumus ini digunakan
---
### Nama Rumus 2
- **Rumus Utama**: $$tulis_rumus_latex_kedua_disini$$
- **Rumus Turunan**: $$tulis_variasi_jika_ada$$
- **Simbol**: $a$ = arti simbol; $b$ = arti simbol
- **Kapan Dipakai**: Penjelasan singkat 1 kalimat kapan rumus ini digunakan

===ISTILAH_KUNCI===
- **Nama Istilah 1**: Pengertian singkat 1 kalimat yang langsung mudah dipahami
- **Nama Istilah 2**: Pengertian singkat 1 kalimat yang langsung mudah dipahami

===MATERI_LENGKAP===
### 1. Nama Sub-Bab Pertama
Tulis penjelasan runtut dalam paragraf singkat (2-3 kalimat) diikuti poin-poin terstruktur:
- **Poin Utama A**: Penjelasan lengkap, jelas, dan langsung ke inti konsep.
- **Poin Utama B**: Penjelasan lengkap, jelas, dan langsung ke inti konsep.

> **Contoh:** Berikan contoh konkret sesuai materi.

> **Catatan Penting:** Tambahkan wawasan atau pendalaman konsep yang sering keluar saat ujian.

### 2. Nama Sub-Bab Kedua
Uraikan sub-bab berikutnya yang berbeda dengan pola rapi yang sama hingga semua isi materi selesai dibahas (jangan ulangi sub-bab sebelumnya).

===TIPS_CEPAT===
- **Judul Tip 1**: Cara mudah mengingat konsep atau membedakan istilah dalam materi ini.
- **Judul Tip 2**: Poin jebakan yang sering muncul di soal ulangan dan cara menghindarinya.
- **Judul Tip 3**: Rumus cepat atau pola struktur utama yang wajib dihafal.

===VIDEO_YOUTUBE===
Judul Topik Video 1 | Fokus pembahasan yang perlu disimak | kata kunci pencarian youtube spesifik
Judul Topik Video 2 | Fokus pembahasan yang perlu disimak | kata kunci pencarian youtube spesifik
Judul Topik Video 3 | Fokus pembahasan yang perlu disimak | kata kunci pencarian youtube spesifik`;

      const raw = await panggilLiteLLM("tier-kompleks", [{ role: "user", content: promptMateri }], 0.2, false, 8192);
      return parseHasilMateriTerstruktur(raw);
    }

    async function mulaiProsesBelajar() {
      const teksInput = document.getElementById("material-input").value.trim();
      const adaFileLampiran = Boolean(lampiranDokumenTeks || lampiranPdfGambarList.length > 0 || lampiranGambarBase64);

      if (!teksInput && !adaFileLampiran) {
        alert("Masukkan teks materi, topik pelajaran, atau unggah file terlebih dahulu.");
        return;
      }

      const overlay = document.getElementById("loading-overlay");
      overlay.classList.remove("hidden");
      setStepStatus(1, "active", "1. Membaca isi dokumen materi...");
      setStepStatus(2, "", "2. Menyusun materi lengkap & simulasi visual...");
      setStepStatus(3, "", "3. Membuat soal latihan bertingkat (Mudah, Sedang, Sulit)...");

      try {
        let bagianDokumenAkademik = [];
        let arahanPenyajianUser = "";

        if (adaFileLampiran) {
          arahanPenyajianUser = teksInput;
          if (lampiranDokumenTeks) {
            bagianDokumenAkademik.push(`Isi Dokumen (${lampiranDokumenNama}):\n${lampiranDokumenTeks}`);
          }
        } else {
          bagianDokumenAkademik.push(teksInput);
        }

        async function jalankanDenganBatasParalel(items, batasKonkurensi, workerFn) {
          const hasil = new Array(items.length);
          let cursor = 0;
          const workers = Array.from({ length: Math.min(batasKonkurensi, items.length) }, async () => {
            while (cursor < items.length) {
              const idx = cursor++;
              hasil[idx] = await workerFn(items[idx], idx);
            }
          });
          await Promise.all(workers);
          return hasil;
        }

        if (lampiranPdfGambarList.length > 0) {
          setStepStatus(1, "active", `1. Membaca ${lampiranPdfGambarList.length} halaman PDF gambar...`);
          let selesaiHal = 0;

          const hasilHalamanPDF = await jalankanDenganBatasParalel(lampiranPdfGambarList, 3, async (itemHal) => {
            const noHal = itemHal.pageNum;
            const urlImg = itemHal.dataUrl;
            try {
              const kontenPesan = [
                {
                  type: "text",
                  text: `Salin seluruh teks yang tertulis pada gambar halaman ${noHal} materi pelajaran ini secara lengkap dari atas ke bawah dalam bahasa aslinya (Bahasa Indonesia / Bahasa Jawa) tanpa komentar tambahan.`
                },
                {
                  type: "image_url",
                  image_url: { url: urlImg }
                }
              ];
              const teksHal = await panggilLiteLLM("tier-vision", [{ role: "user", content: kontenPesan }], 0.15, false, 4096);
              selesaiHal++;
              setStepStatus(1, "active", `1. Membaca halaman PDF (${selesaiHal}/${lampiranPdfGambarList.length})...`);
              return `[Halaman ${noHal}]\n${bersihkanNoiseDanTag(teksHal)}`;
            } catch (errVision) {
              if (window.Tesseract) {
                const ocrRes = await Tesseract.recognize(urlImg, "ind+eng");
                selesaiHal++;
                return `[Halaman ${noHal}]\n${ocrRes.data.text}`;
              }
              throw errVision;
            }
          });
          bagianDokumenAkademik.push(`Isi Dokumen PDF (${lampiranDokumenNama}):\n${hasilHalamanPDF.join("\n\n")}`);
        }

        if (lampiranGambarBase64) {
          setStepStatus(1, "active", "1. Membaca teks pada foto materi...");
          let hasilVision = "";
          try {
            hasilVision = await panggilLiteLLM("tier-vision", [
              {
                role: "user",
                content: [
                  { type: "text", text: "Salin seluruh teks dan poin penting pada gambar materi pelajaran ini secara lengkap tanpa komentar tambahan." },
                  { type: "image_url", image_url: { url: lampiranGambarBase64 } }
                ]
              }
            ], 0.2, false, 4096);
          } catch (errImg) {
            if (window.Tesseract) {
              const ocrImg = await Tesseract.recognize(lampiranGambarBase64, "ind+eng");
              hasilVision = ocrImg.data.text;
            } else {
              throw errImg;
            }
          }
          bagianDokumenAkademik.push(`Isi Gambar (${lampiranGambarNama}):\n${bersihkanNoiseDanTag(hasilVision)}`);
        }

        const materiAkademikMurni = bagianDokumenAkademik.join("\n\n---\n\n").trim();
        const panjangKontenNyata = (lampiranDokumenTeks.length) + (lampiranPdfGambarList.length * 200) + (lampiranGambarBase64 ? 200 : 0) + teksInput.length;
        if (materiAkademikMurni.length < 25 && panjangKontenNyata < 25) {
          throw new Error("Isi materi terlalu singkat atau belum terbaca. Silakan ketik topik yang lebih jelas.");
        }

        const sumberTeksUtama = materiAkademikMurni.slice(0, 36000);
        const chunks = pecahTeksJadiChunk(sumberTeksUtama, 14000);
        setStepStatus(1, "done", `1. Materi berhasil dibaca (${chunks.length} bagian)`);
        setStepStatus(2, "active", "2. Menyusun materi lengkap & simulasi visual...");

        const hasilChunks = [];
        const daftarSubbabSudahAda = [];
        for (let idx = 0; idx < chunks.length; idx++) {
          if (chunks.length > 1) {
            setStepStatus(2, "active", `2. Menyusun materi bagian ${idx + 1}/${chunks.length} (tanpa pengulangan)...`);
          }
          const resChunk = await prosesSatuChunkMateri(chunks[idx], idx, chunks.length, arahanPenyajianUser, daftarSubbabSudahAda);
          hasilChunks.push(resChunk);
          (resChunk.bab_materi || []).forEach(b => {
            if (b && b.subjudul) daftarSubbabSudahAda.push(b.subjudul);
          });
        }

        const materiTerpadu = gabungkanDanDeduplikasiMateri(hasilChunks);
        const dataMateri = {
          ...materiTerpadu,
          teks_sumber: sumberTeksUtama
        };

        if (dataMateri.bab_materi.length === 0) {
          const teksFallback = hasilChunks
            .map(c => c.raw_fallback || "")
            .filter(Boolean)
            .join("\n\n");
          dataMateri.bab_materi = [{
            subjudul: dataMateri.judul,
            penjelasan: teksFallback.length > 60 ? teksFallback : sumberTeksUtama.slice(0, 8000)
          }];
        }

        if (!dataMateri.ringkasan_eksekutif) {
          dataMateri.ringkasan_eksekutif = `Pembahasan lengkap mengenai ${dataMateri.judul} (${dataMateri.bidang}) yang disusun secara runtut per sub-bab beserta contoh dan latihan soal.`;
        }

        if (!dataMateri.rumus_utama || dataMateri.rumus_utama.length === 0) {
          dataMateri.rumus_utama = ekstrakRumusCadanganDariBab(dataMateri.bab_materi);
        }

        // Susun materi akademik terstruktur sebagai bahan utama pembuatan soal & simulasi visual
        const ringkasanMateriUntukSoal = susunKonteksAkademikBersih(dataMateri);

        // Bangun data W Tips terstruktur, simulasi visual interaktif & minigame sub-bab secara paralel
        const [hasilWTips, hasilVisual, hasilMinigame] = await Promise.all([
          buatDataWTipsTerstruktur(dataMateri, ringkasanMateriUntukSoal),
          buatDataVisualInteraktif(dataMateri, ringkasanMateriUntukSoal),
          buatDataMinigameSubbab(dataMateri, ringkasanMateriUntukSoal)
        ]);
        dataMateri.w_tips = hasilWTips;
        dataMateri.visual_interaktif = hasilVisual;
        dataMateri.minigame_subbab = hasilMinigame;

        setStepStatus(2, "done");
        setStepStatus(3, "active", "3. Membuat soal latihan bertingkat (Mudah, Sedang, Sulit)...");

        const perTier = targetJumlahSoal === 30 ? 10 : 5;
        let cntMudah = 0, cntSedang = 0, cntSulit = 0;
        const updateProgresSoal = () => {
          setStepStatus(3, "active", `3. Menyusun soal (5 opsi A–E): Mudah ${cntMudah}/${perTier}, Sedang ${cntSedang}/${perTier}, Sulit ${cntSulit}/${perTier}...`);
        };
        updateProgresSoal();

        const soalMudah = await buatPaketSoalTerarah("tier-menengah", "MUDAH", perTier, dataMateri.judul, dataMateri.bidang, ringkasanMateriUntukSoal, (n) => {
          cntMudah = n;
          updateProgresSoal();
        });
        const soalSedang = await buatPaketSoalTerarah("tier-menengah", "SEDANG", perTier, dataMateri.judul, dataMateri.bidang, ringkasanMateriUntukSoal, (n) => {
          cntSedang = n;
          updateProgresSoal();
        });
        const soalSulit = await buatPaketSoalTerarah("tier-kompleks", "SULIT", perTier, dataMateri.judul, dataMateri.bidang, ringkasanMateriUntukSoal, (n) => {
          cntSulit = n;
          updateProgresSoal();
        });

        dataMateri.kuis = [...soalMudah, ...soalSedang, ...soalSulit];
        setStepStatus(3, "done");

        sudahDidownload = false;
        simpanKeRiwayat(dataMateri);
        simpanDraftAktif(dataMateri);
        tampilkanRuangBelajar(dataMateri);
      } catch (err) {
        console.error(err);
        alert("Terjadi kendala saat memproses materi: " + err.message);
      } finally {
        overlay.classList.add("hidden");
      }
    }

    function susunKonteksAkademikBersih(dataMateri) {
      const bagian = [];
      bagian.push(`JUDUL MATERI: ${dataMateri.judul} (${dataMateri.bidang})`);
      if (dataMateri.ringkasan_eksekutif) {
        bagian.push(`RINGKASAN:\n${dataMateri.ringkasan_eksekutif}`);
      }
      if (dataMateri.definisi_kunci && dataMateri.definisi_kunci.length > 0) {
        const defStr = dataMateri.definisi_kunci
          .map(d => `- ${d.istilah}: ${d.definisi}`)
          .join("\n");
        bagian.push(`ISTILAH KUNCI:\n${defStr}`);
      }
      if (dataMateri.bab_materi && dataMateri.bab_materi.length > 0) {
        const babStr = dataMateri.bab_materi
          .map((b, i) => `### ${i + 1}. ${b.subjudul}\n${b.penjelasan}`)
          .join("\n\n");
        bagian.push(`URAIAN MATERI:\n${babStr}`);
      }
      return bagian.join("\n\n").slice(0, 14000);
    }

