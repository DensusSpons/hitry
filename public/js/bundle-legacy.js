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
      if (t.includes("shortcut")) return "#Shortcut";
      if (t.includes("jembatan") || t.includes("keledai") || t.includes("mnemonic")) return "#JembatanKeledai";
      if (t.includes("jebakan") || t.includes("trap")) return "#AntiJebakan";
      if (t.includes("analogi")) return "#Analogi";
      if (t.includes("mindset")) return "#Mindset";
      return "#KonsepInti";
    }

    function konversiTipsLamaKeWTips(dataMateri) {
      const fallbackTags = ["#Shortcut", "#JembatanKeledai", "#KonsepInti", "#AntiJebakan", "#Analogi", "#Mindset"];
      const tipsLama = dataMateri.tips_trick || [];
      if (tipsLama.length === 0) return DUMMY_W_TIPS;

      return tipsLama.map((t, idx) => {
        const tag = fallbackTags[idx % fallbackTags.length];
        return {
          id: `wtip-fb-${idx + 1}`,
          tag,
          time_saved: idx % 2 === 0 ? "⚡ Hemat Waktu" : "⚡ Poin Ujian",
          hook_title: t.judul_tip || `Strategi Penting ${idx + 1}`,
          explanation: t.isi_tip || "",
          mnemonic_story: tag === "#JembatanKeledai" ? (t.isi_tip || "") : "",
          mnemonic_breakdown: [],
          condition_note: `Berlaku pada penerapan konsep ${dataMateri.judul || "materi ini"}.`
        };
      });
    }

    async function buatDataWTipsTerstruktur(dataMateri, konteksBersih) {
      const promptWTips = `Kamu adalah perancang strategi belajar taktis untuk siswa SMA/UTBK di Indonesia.
Berdasarkan materi "${dataMateri.judul}" (${dataMateri.bidang}) berikut:
"""
${konteksBersih.slice(0, 8500)}
"""
Buat 6 kartu "W Tips" (Cheat Code & Strategi Taktis) yang SANGAT PRAKTIS, TAJAM, dan 100% dalam Bahasa Indonesia (gunakan format LaTeX $...$ jika ada rumus matematika/kimia/fisika).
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
        const parsed = await ekstrakJSONDenganAutoRepair(raw);
        if (parsed && Array.isArray(parsed.w_tips) && parsed.w_tips.length >= 2) {
          return parsed.w_tips.slice(0, 8).map((item, idx) => ({
            id: `wtip-${Date.now()}-${idx}`,
            tag: normalisasiTagWTip(item.tag),
            time_saved: String(item.time_saved || "⚡ Taktis").trim(),
            hook_title: String(item.hook_title || `W Tip #${idx + 1}`).trim(),
            explanation: String(item.explanation || "").trim(),
            l_way: String(item.l_way || "").trim(),
            w_way: String(item.w_way || "").trim(),
            mnemonic_story: String(item.mnemonic_story || "").trim(),
            mnemonic_breakdown: Array.isArray(item.mnemonic_breakdown) ? item.mnemonic_breakdown : [],
            condition_note: String(item.condition_note || `Berlaku pada konteks materi ${dataMateri.judul}.`).trim()
          }));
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

        const lwBlock = (tip.l_way && tip.w_way) ? `
          <div class="lw-compare-grid">
            <div class="lw-box l-way">
              <span class="lw-label">✕ Cara Biasa (L)</span>
              <div class="lw-content">${tip.l_way}</div>
            </div>
            <div class="lw-box w-way">
              <span class="lw-label">⚡ W Way</span>
              <div class="lw-content">${tip.w_way}</div>
            </div>
          </div>
        ` : "";

        const mnemonicBlock = (tip.tag === "#JembatanKeledai" && tip.mnemonic_story) ? `
          <div class="mnemonic-story-box">
            🧠 ${tip.mnemonic_story}
          </div>
          ${Array.isArray(tip.mnemonic_breakdown) && tip.mnemonic_breakdown.length > 0 ? `
            <div class="mnemonic-pills-list">
              ${tip.mnemonic_breakdown.map(m => `
                <div class="mnemonic-pill">
                  <span class="mnemonic-key">${m.huruf}</span>
                  <span>${m.arti}</span>
                </div>
              `).join("")}
            </div>
          ` : ""}
        ` : "";

        const explanationBlock = tip.explanation ? `<p class="wtip-desc-text">${tip.explanation}</p>` : "";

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
                <button type="button" class="btn-bookmark-wtip ${isSaved ? "saved" : ""}" title="${isSaved ? "Hapus simpanan" : "Simpan W Tip"}" onclick="toggleBookmarkWTip('${tip.id}')">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="${isSaved ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                  </svg>
                </button>
              </div>

              <h4 class="wtip-hook-title">${tip.hook_title}</h4>

              <div class="wtip-body">
                ${explanationBlock}
                ${mnemonicBlock}
                ${lwBlock}
              </div>
            </div>

            <div class="wtip-footer-condition">
              ⚠️ <strong>Berlaku jika:</strong> ${tip.condition_note}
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
      if (total === 0) return [];
      if (total <= JENIS_MINIGAME_LIST.length) {
        return fisherYatesShuffle(JENIS_MINIGAME_LIST).slice(0, total);
      }
      const hasil = [];
      while (hasil.length < total) {
        const bag = fisherYatesShuffle(JENIS_MINIGAME_LIST);
        if (hasil.length > 0 && bag[0] === hasil[hasil.length - 1]) {
          const swapIdx = 1 + Math.floor(Math.random() * (bag.length - 1));
          [bag[0], bag[swapIdx]] = [bag[swapIdx], bag[0]];
        }
        for (const tipe of bag) {
          if (hasil.length < total) {
            hasil.push(tipe);
          }
        }
      }
      return hasil;
    }

    function formatTeksMinigameAman(str) {
      const bersih = bersihkanKarakterRumusMentah(String(str || ""));
      return bersih
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    }

    function validasiDanNormalisasiItemMinigame(rawItem, tipeDefault, bab, idx, dataMateri) {
      const tipe = JENIS_MINIGAME_LIST.includes(rawItem?.tipe_game) ? rawItem.tipe_game : tipeDefault;
      const meta = META_MINIGAME[tipe] || META_MINIGAME.which_one;
      const instruksi = String(rawItem?.instruksi || meta.instruksiDefault).trim();

      if (tipe === "tap_match") {
        const pairs = Array.isArray(rawItem?.pasangan)
          ? rawItem.pasangan
              .filter(p => p && String(p.kiri || "").trim() && String(p.kanan || "").trim())
              .slice(0, 4)
              .map(p => ({ kiri: String(p.kiri).trim(), kanan: String(p.kanan).trim() }))
          : [];
        if (pairs.length >= 3) {
          return { tipe_game: "tap_match", instruksi, pasangan: pairs };
        }
      }

      if (tipe === "step_sequencer") {
        const steps = Array.isArray(rawItem?.langkah)
          ? rawItem.langkah.map(s => String(s || "").trim()).filter(Boolean).slice(0, 4)
          : [];
        if (steps.length >= 3) {
          return { tipe_game: "step_sequencer", instruksi, langkah: steps };
        }
      }

      if (tipe === "bucket_sorter") {
        const katA = String(rawItem?.kategori_a || "").trim();
        const katB = String(rawItem?.kategori_b || "").trim();
        const cards = Array.isArray(rawItem?.kartu)
          ? rawItem.kartu
              .filter(c => c && String(c.teks || "").trim())
              .slice(0, 5)
              .map(c => ({
                teks: String(c.teks).trim(),
                kategori: String(c.kategori || "A").toUpperCase().includes("B") ? "B" : "A"
              }))
          : [];
        if (katA && katB && cards.length >= 3) {
          return { tipe_game: "bucket_sorter", instruksi, kategori_a: katA, kategori_b: katB, kartu: cards };
        }
      }

      if (tipe === "fill_blanks") {
        let segmen = Array.isArray(rawItem?.segmen) ? rawItem.segmen.map(s => String(s ?? "")) : null;
        const jawaban = Array.isArray(rawItem?.jawaban)
          ? rawItem.jawaban.map(j => String(j || "").trim()).filter(Boolean).slice(0, 3)
          : [];
        const pengecoh = Array.isArray(rawItem?.pengecoh)
          ? rawItem.pengecoh.map(p => String(p || "").trim()).filter(Boolean).slice(0, 2)
          : [];

        if ((!segmen || segmen.length !== jawaban.length + 1) && typeof rawItem?.kalimat === "string") {
          const splitTpl = rawItem.kalimat.split(/\[\s*___\s*\]|_{2,}/);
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
        const list = Array.isArray(rawItem?.pernyataan)
          ? rawItem.pernyataan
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
            penjelasan_hoaks: String(rawItem?.penjelasan_hoaks || "Pernyataan tersebut bertentangan dengan konsep utama pada sub-bab ini.").trim()
          };
        }
      }

      if (tipe === "formula_builder") {
        const urutan = Array.isArray(rawItem?.urutan_benar)
          ? rawItem.urutan_benar.map(u => String(u || "").trim()).filter(Boolean).slice(0, 6)
          : [];
        const pengecoh = Array.isArray(rawItem?.pengecoh)
          ? rawItem.pengecoh.map(p => String(p || "").trim()).filter(Boolean).slice(0, 2)
          : [];
        if (urutan.length >= 3) {
          return {
            tipe_game: "formula_builder",
            instruksi,
            label_target: String(rawItem?.label_target || "Susun urutan yang tepat:").trim(),
            urutan_benar: urutan,
            pengecoh: pengecoh.length > 0 ? pengecoh : ["$\\neq$", "$0$"]
          };
        }
      }

      if (tipe === "which_one") {
        const pertanyaan = String(rawItem?.pertanyaan || "").trim();
        const opsiA = String(rawItem?.opsi_a || "").trim();
        const opsiB = String(rawItem?.opsi_b || "").trim();
        const benar = String(rawItem?.jawaban_benar || "A").toUpperCase().includes("B") ? "B" : "A";
        if (pertanyaan && opsiA && opsiB) {
          return {
            tipe_game: "which_one",
            instruksi,
            pertanyaan,
            opsi_a: opsiA,
            opsi_b: opsiB,
            jawaban_benar: benar,
            penjelasan: String(rawItem?.penjelasan || "").trim()
          };
        }
      }

      return bangunFallbackMinigameUntukSatuSubbab(bab, idx, tipeDefault, dataMateri);
    }

    function bangunFallbackMinigameUntukSatuSubbab(bab, idx, tipeDitugaskan, dataMateri) {
      const subjudul = String(bab?.subjudul || `Sub-Bab ${idx + 1}`).trim();
      const teksBersih = bersihkanNoiseDanTag(bab?.penjelasan || "").replace(/[#>*`]/g, "");
      const kalimatList = teksBersih
        .split(/(?<=[.!?])\s+|\n+/)
        .map(s => s.trim())
        .filter(s => s.length >= 18 && s.length <= 165);

      const definisiList = Array.isArray(dataMateri?.definisi_kunci) ? dataMateri.definisi_kunci : [];
      const rumusList = Array.isArray(dataMateri?.rumus_utama) ? dataMateri.rumus_utama : [];

      if (tipeDitugaskan === "tap_match") {
        const pasangan = [];
        definisiList.slice(0, 4).forEach(d => {
          if (d.istilah && d.definisi) {
            pasangan.push({ kiri: String(d.istilah).slice(0, 48), kanan: String(d.definisi).slice(0, 82) });
          }
        });
        rumusList.slice(0, 4 - pasangan.length).forEach(r => {
          if (r.nama && r.rumus_latex) {
            pasangan.push({ kiri: String(r.nama).slice(0, 48), kanan: `$${r.rumus_latex}$` });
          }
        });
        while (pasangan.length < 3) {
          const n = pasangan.length + 1;
          pasangan.push({
            kiri: `Poin Inti #${n} (${subjudul.slice(0, 22)})`,
            kanan: (kalimatList[n - 1] || `Konsep bagian ke-${n} pada ${subjudul}`).slice(0, 80)
          });
        }
        return {
          tipe_game: "tap_match",
          instruksi: META_MINIGAME.tap_match.instruksiDefault,
          pasangan: pasangan.slice(0, 4)
        };
      }

      if (tipeDitugaskan === "step_sequencer") {
        const langkah = kalimatList.slice(0, 4);
        while (langkah.length < 4) {
          const n = langkah.length + 1;
          const defaults = [
            `Identifikasi konsep dasar dan variabel utama pada ${subjudul}.`,
            `Pahami hubungan antar unsur atau syarat berlakunya aturan.`,
            `Terapkan konsep/rumus ${subjudul} secara sistematis pada kasus.`,
            `Periksa kembali kesesuaian hasil akhir dengan konsep materi.`
          ];
          langkah.push(defaults[n - 1]);
        }
        return {
          tipe_game: "step_sequencer",
          instruksi: META_MINIGAME.step_sequencer.instruksiDefault,
          langkah
        };
      }

      if (tipeDitugaskan === "bucket_sorter") {
        const k1 = kalimatList[0] || `Konsep inti yang dibahas langsung dalam ${subjudul}.`;
        const k2 = kalimatList[1] || `Prinsip utama dan penerapan resmi ${subjudul}.`;
        return {
          tipe_game: "bucket_sorter",
          instruksi: META_MINIGAME.bucket_sorter.instruksiDefault,
          kategori_a: "Sesuai Konsep Sub-Bab",
          kategori_b: "Miskonsepsi / Keliru",
          kartu: [
            { teks: k1.slice(0, 110), kategori: "A" },
            { teks: `Mengabaikan syarat utama saat menerapkan ${subjudul}.`, kategori: "B" },
            { teks: k2.slice(0, 110), kategori: "A" },
            { teks: `Menyamakan semua kasus tanpa memeriksa aturan ${subjudul}.`, kategori: "B" }
          ]
        };
      }

      if (tipeDitugaskan === "fill_blanks") {
        const kataKunci1 = subjudul.split(/[:\-–(]/)[0].trim().slice(0, 28) || "Konsep Inti";
        const kataKunci2 = (definisiList[0]?.istilah || "variabel utama").slice(0, 28);
        return {
          tipe_game: "fill_blanks",
          instruksi: META_MINIGAME.fill_blanks.instruksiDefault,
          segmen: [
            "Pada pembahasan ",
            ", pemahaman terhadap ",
            " sangat menentukan ketepatan analisis."
          ],
          jawaban: [kataKunci1, kataKunci2],
          pengecoh: ["faktor acak", "asumsi bebas"]
        };
      }

      if (tipeDitugaskan === "spot_hoax") {
        const fakta1 = (kalimatList[0] || `${subjudul} memiliki aturan dan prinsip dasar yang terstruktur.`).slice(0, 135);
        const fakta2 = (kalimatList[1] || `Penerapan ${subjudul} memerlukan ketelitian terhadap konsep yang berlaku.`).slice(0, 135);
        return {
          tipe_game: "spot_hoax",
          instruksi: META_MINIGAME.spot_hoax.instruksiDefault,
          pernyataan: [
            { teks: fakta1, hoaks: false },
            { teks: `Dalam ${subjudul}, seluruh aturan dan syarat konsep boleh diabaikan karena hasilnya selalu sama.`, hoaks: true },
            { teks: fakta2, hoaks: false }
          ],
          penjelasan_hoaks: `Pernyataan tersebut keliru karena setiap aturan dalam ${subjudul} memiliki syarat dan batasan yang wajib dipenuhi.`
        };
      }

      if (tipeDitugaskan === "formula_builder") {
        if (rumusList.length > 0 && rumusList[0].simbol && rumusList[0].simbol.length >= 2) {
          const r = rumusList[0];
          const tokens = [
            `$${r.rumus_latex.split("=")[0].trim() || "Hasil"}$`,
            "$=$",
            ...r.simbol.slice(0, 3).map(s => formatInlineMathSafe(s.simbol || s.arti.slice(0, 18)))
          ];
          return {
            tipe_game: "formula_builder",
            instruksi: META_MINIGAME.formula_builder.instruksiDefault,
            label_target: `Susun komponen utama ${r.nama}:`,
            urutan_benar: tokens.slice(0, 5),
            pengecoh: ["$0$", "$\\infty$"]
          };
        }
        return {
          tipe_game: "formula_builder",
          instruksi: META_MINIGAME.formula_builder.instruksiDefault,
          label_target: `Rakit alur pemahaman ${subjudul}:`,
          urutan_benar: ["Identifikasi Masalah", "→", "Konsep Inti", "→", "Kesimpulan Tepat"],
          pengecoh: ["Tebak Acak", "Abaikan Syarat"]
        };
      }

      // Default: which_one
      const benarText = (kalimatList[0] || `Memahami prinsip dan syarat utama ${subjudul}`).slice(0, 100);
      return {
        tipe_game: "which_one",
        instruksi: META_MINIGAME.which_one.instruksiDefault,
        pertanyaan: `Manakah pendekatan yang paling tepat dalam memahami "${subjudul}"?`,
        opsi_a: benarText,
        opsi_b: `Menghafal hasil akhir tanpa memahami konsep ${subjudul}`,
        jawaban_benar: "A",
        penjelasan: `Memahami konsep dan syarat pada ${subjudul} mencegah kesalahan saat menghadapi variasi soal.`
      };
    }

    function bangunFallbackMinigameSubbab(dataMateri, daftarTipeOpt = null) {
      const babList = Array.isArray(dataMateri?.bab_materi) ? dataMateri.bab_materi : [];
      const tipeList = Array.isArray(daftarTipeOpt) && daftarTipeOpt.length === babList.length
        ? daftarTipeOpt
        : bagiTipeMinigameShuffleBag(babList.length);

      return babList.map((bab, idx) =>
        bangunFallbackMinigameUntukSatuSubbab(bab, idx, tipeList[idx], dataMateri)
      );
    }

    async function buatDataMinigameSubbab(dataMateri, konteksBersih) {
      const babList = Array.isArray(dataMateri?.bab_materi) ? dataMateri.bab_materi : [];
      if (babList.length === 0) return [];

      const daftarTipe = bagiTipeMinigameShuffleBag(babList.length);
      const daftarTargetSubbab = babList.map((bab, idx) => {
        const ringkasBab = bersihkanNoiseDanTag(bab.penjelasan || "").slice(0, 950);
        return `Sub-bab ${idx + 1} [tipe_game wajib: "${daftarTipe[idx]}"]\nJudul: ${bab.subjudul}\nIsi: ${ringkasBab}`;
      }).join("\n\n---\n\n");

      const promptMinigame = `Kamu adalah perancang edukasi interaktif Webbel untuk siswa SMA/UTBK di Indonesia.
Buat 1 minigame mikro per sub-bab dalam Bahasa Indonesia 100% (gunakan sintaks LaTeX $...$ jika ada simbol/rumus eksakta) untuk materi "${dataMateri.judul}" (${dataMateri.bidang}).

ATURAN WAJIB:
1. Hasilkan array "minigames" dengan panjang PERSIS ${babList.length} item, urut sesuai Sub-bab 1 sampai ${babList.length}.
2. Setiap item WAJIB memakai "tipe_game" sesuai yang sudah ditentukan pada masing-masing sub-bab di bawah ini!
3. Konten minigame wajib spesifik menguji poin penting sub-bab tersebut, ringkas, dan ramah layar HP.

SPESIFIKASI STRUKTUR JSON TIAP "tipe_game":
- Jika "tap_match": { "tipe_game": "tap_match", "instruksi": "...", "pasangan": [ { "kiri": "...", "kanan": "..." } ] } (3-4 pasangan)
- Jika "step_sequencer": { "tipe_game": "step_sequencer", "instruksi": "...", "langkah": ["Langkah 1...", "Langkah 2...", "Langkah 3...", "Langkah 4..."] } (4 langkah urut benar)
- Jika "bucket_sorter": { "tipe_game": "bucket_sorter", "instruksi": "...", "kategori_a": "...", "kategori_b": "...", "kartu": [ { "teks": "...", "kategori": "A" atau "B" } ] } (4-5 kartu)
- Jika "fill_blanks": { "tipe_game": "fill_blanks", "instruksi": "...", "segmen": ["Awal kalimat ", " tengah ", " akhir."], "jawaban": ["kata1", "kata2"], "pengecoh": ["salah1", "salah2"] } (segmen.length == jawaban.length + 1, 2-3 rumpang)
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
            bank,
            assembled: [],
            trayWrong: false
          };
        }
        case "which_one":
        default: {
          return {
            completed: false,
            chosen: null,
            wrongChoice: null
          };
        }
      }
    }

    function ulangMinigameSubbab(idx) {
      const mg = minigameSubbabList[idx];
      if (!mg) return;
      minigameTuntasSet.delete(idx);
      minigameStateMap[idx] = buatStateAwalMinigame(mg);

      const card = document.getElementById(`chapter-card-${idx}`);
      if (card) {
        const hintEl = card.querySelector(".chapter-collapsed-hint");
        if (hintEl) {
          hintEl.textContent = "✓ Selesai dibaca • Ketuk untuk membuka kembali";
          hintEl.style.color = "var(--green-text)";
        }
      }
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

      box.classList.toggle("mg-completed", Boolean(st.completed));

      const successBannerHtml = st.completed
        ? `<div class="mg-success-banner"><span>🏆 Tantangan Tuntas!</span><span style="font-size:12px;font-weight:700;">Sub-bab dikuasai</span></div>`
        : "";

      let bodyHtml = "";

      if (mg.tipe_game === "tap_match") {
        const leftHtml = st.leftItems.map((item, pos) => {
          const isMatched = st.matchedPairs.has(item.pairId);
          const isSelected = st.selectedLeft === pos;
          const isWrong = st.wrongLeft === pos;
          const cls = [
            "mg-match-card",
            isMatched ? "matched" : "",
            isSelected ? "selected" : "",
            isWrong ? "mg-shake-wrong" : ""
          ].filter(Boolean).join(" ");
          return `<button type="button" class="${cls}" ${isMatched ? "disabled" : ""} onclick="aksiTapMatch(${idx}, 'left', ${pos})">
            <span>${formatTeksMinigameAman(item.text)}</span>
            ${isMatched ? "<span>✓</span>" : ""}
          </button>`;
        }).join("");

        const rightHtml = st.rightItems.map((item, pos) => {
          const isMatched = st.matchedPairs.has(item.pairId);
          const isSelected = st.selectedRight === pos;
          const isWrong = st.wrongRight === pos;
          const cls = [
            "mg-match-card",
            isMatched ? "matched" : "",
            isSelected ? "selected" : "",
            isWrong ? "mg-shake-wrong" : ""
          ].filter(Boolean).join(" ");
          return `<button type="button" class="${cls}" ${isMatched ? "disabled" : ""} onclick="aksiTapMatch(${idx}, 'right', ${pos})">
            <span>${formatTeksMinigameAman(item.text)}</span>
            ${isMatched ? "<span>✓</span>" : ""}
          </button>`;
        }).join("");

        bodyHtml = `<div class="mg-match-grid"><div class="mg-match-col">${leftHtml}</div><div class="mg-match-col">${rightHtml}</div></div>`;
      } else if (mg.tipe_game === "step_sequencer") {
        const listHtml = st.cards.map((c, pos) => {
          const isDone = c.stepIdx < st.nextStep;
          const isWrong = st.wrongCardPos === pos;
          const cls = ["mg-seq-card", isDone ? "done" : "", isWrong ? "mg-shake-wrong" : ""].filter(Boolean).join(" ");
          const numBadge = isDone ? `${c.stepIdx + 1}` : "?";
          return `<button type="button" class="${cls}" ${isDone ? "disabled" : ""} onclick="aksiStepSequencer(${idx}, ${pos})">
            <span class="mg-seq-num">${numBadge}</span>
            <span>${formatTeksMinigameAman(c.text)}</span>
          </button>`;
        }).join("");
        bodyHtml = `<div class="mg-seq-list">${listHtml}</div>`;
      } else if (mg.tipe_game === "bucket_sorter") {
        const totalCards = st.deck.length;
        const activeCard = st.deck[Math.min(st.cursor, totalCards - 1)];
        const cardCls = [
          "mg-bucket-card",
          st.cardStatus === "ok" || st.completed ? "card-ok" : "",
          st.cardStatus === "wrong" ? "mg-shake-wrong" : ""
        ].filter(Boolean).join(" ");
        const cardText = st.completed
          ? `Semua ${totalCards} kartu berhasil dipilah dengan tepat! ✓`
          : formatTeksMinigameAman(activeCard?.teks || "");

        bodyHtml = `
          <div class="mg-bucket-wrap">
            <div class="mg-bucket-meta">
              <span>Antrean Kartu: ${Math.min(st.cursor + (st.completed ? 0 : 1), totalCards)} / ${totalCards}</span>
              <span>Tersortir: ${st.cursor}</span>
            </div>
            <div class="${cardCls}">${cardText}</div>
            <div class="mg-bucket-btns">
              <button type="button" class="mg-bucket-btn cat-a ${st.wrongBtn === "A" ? "mg-shake-wrong" : ""}" ${st.completed ? "disabled" : ""} onclick="aksiBucketSorter(${idx}, 'A')">
                👈 ${formatTeksMinigameAman(mg.kategori_a)}
              </button>
              <button type="button" class="mg-bucket-btn cat-b ${st.wrongBtn === "B" ? "mg-shake-wrong" : ""}" ${st.completed ? "disabled" : ""} onclick="aksiBucketSorter(${idx}, 'B')">
                👉 ${formatTeksMinigameAman(mg.kategori_b)}
              </button>
            </div>
          </div>
        `;
      } else if (mg.tipe_game === "fill_blanks") {
        let sentenceHtml = "";
        mg.segmen.forEach((seg, sIdx) => {
          sentenceHtml += formatTeksMinigameAman(seg);
          if (sIdx < st.slots.length) {
            const filledChip = st.slots[sIdx];
            const isWrong = st.wrongSlots.has(sIdx);
            const slotCls = [
              "mg-blank-slot",
              filledChip ? "filled" : "",
              st.completed ? "slot-correct" : "",
              isWrong ? "mg-shake-wrong" : ""
            ].filter(Boolean).join(" ");
            const slotLabel = filledChip ? formatTeksMinigameAman(filledChip.text) : "[ ___ ]";
            sentenceHtml += `<button type="button" class="${slotCls}" ${st.completed ? "disabled" : ""} onclick="aksiHapusSlotRumpang(${idx}, ${sIdx})">${slotLabel}</button>`;
          }
        });

        const usedIds = new Set(st.slots.filter(Boolean).map(c => c.chipId));
        const chipsHtml = st.pool.map(chip => {
          const isUsed = usedIds.has(chip.chipId);
          return `<button type="button" class="mg-word-chip ${isUsed ? "used" : ""}" ${st.completed || isUsed ? "disabled" : ""} onclick="aksiPilihKataRumpang(${idx}, '${chip.chipId}')">
            ${formatTeksMinigameAman(chip.text)}
          </button>`;
        }).join("");

        bodyHtml = `
          <div class="mg-blanks-sentence">${sentenceHtml}</div>
          <div class="mg-chips-pool">${chipsHtml}</div>
        `;
      } else if (mg.tipe_game === "spot_hoax") {
        const cardsHtml = st.items.map(item => {
          const isCaught = st.completed && item.hoaks;
          const isFact = st.completed && !item.hoaks;
          const isWrong = st.wrongItemId === item.id;
          const cls = [
            "mg-hoax-card",
            isCaught ? "hoax-caught" : "",
            isFact ? "fact-revealed" : "",
            isWrong ? "mg-shake-wrong" : ""
          ].filter(Boolean).join(" ");
          const tagRight = isCaught
            ? `<span style="flex-shrink:0;font-size:12px;">🚨 HOAKS!</span>`
            : isFact
              ? `<span style="flex-shrink:0;font-size:12px;">✓ Benar</span>`
              : isWrong
                ? `<span style="flex-shrink:0;font-size:11.5px;">Ini Fakta!</span>`
                : "";
          return `<button type="button" class="${cls}" ${st.completed ? "disabled" : ""} onclick="aksiSpotHoax(${idx}, ${item.id})">
            <span>${formatTeksMinigameAman(item.teks)}</span>
            ${tagRight}
          </button>`;
        }).join("");

        const explainHtml = st.completed
          ? `<div class="mg-explain-box">💡 <strong>Penjelasan:</strong> ${formatTeksMinigameAman(mg.penjelasan_hoaks)}</div>`
          : "";

        bodyHtml = `<div class="mg-hoax-list">${cardsHtml}</div>${explainHtml}`;
      } else if (mg.tipe_game === "formula_builder") {
        const trayCls = [
          "mg-builder-tray",
          st.completed ? "tray-done" : "",
          st.trayWrong ? "mg-shake-wrong" : ""
        ].filter(Boolean).join(" ");

        const trayContent = st.assembled.length === 0
          ? `<span class="mg-builder-placeholder">Ketuk blok di bawah untuk menyusun di sini...</span>`
          : st.assembled.map((tok, pos) => `
              <button type="button" class="mg-builder-token" ${st.completed ? "disabled" : ""} onclick="aksiHapusBlokBuilder(${idx}, ${pos})">
                ${formatTeksMinigameAman(tok.text)}
              </button>
            `).join("");

        const usedTokenIds = new Set(st.assembled.map(t => t.tokenId));
        const bankHtml = st.bank.map(tok => {
          const isUsed = usedTokenIds.has(tok.tokenId);
          return `<button type="button" class="mg-word-chip ${isUsed ? "used" : ""}" ${st.completed || isUsed ? "disabled" : ""} onclick="aksiTambahBlokBuilder(${idx}, '${tok.tokenId}')">
            ${formatTeksMinigameAman(tok.text)}
          </button>`;
        }).join("");

        bodyHtml = `
          <div style="font-size:12.5px;font-weight:700;color:var(--text-main);margin-bottom:6px;">${formatTeksMinigameAman(mg.label_target || "Susun urutan yang benar:")}</div>
          <div class="${trayCls}">${trayContent}</div>
          <div class="mg-chips-pool">${bankHtml}</div>
        `;
      } else {
        // which_one
        const isACorrect = st.completed && mg.jawaban_benar === "A";
        const isBCorrect = st.completed && mg.jawaban_benar === "B";
        const clsA = [
          "mg-which-card",
          isACorrect ? "which-correct" : "",
          st.completed && !isACorrect ? "which-dimmed" : "",
          st.wrongChoice === "A" ? "mg-shake-wrong" : ""
        ].filter(Boolean).join(" ");
        const clsB = [
          "mg-which-card",
          isBCorrect ? "which-correct" : "",
          st.completed && !isBCorrect ? "which-dimmed" : "",
          st.wrongChoice === "B" ? "mg-shake-wrong" : ""
        ].filter(Boolean).join(" ");

        const explainHtml = (st.completed && mg.penjelasan)
          ? `<div class="mg-explain-box">💡 ${formatTeksMinigameAman(mg.penjelasan)}</div>`
          : "";

        bodyHtml = `
          <div class="mg-which-question">${formatTeksMinigameAman(mg.pertanyaan)}</div>
          <div class="mg-which-grid">
            <button type="button" class="${clsA}" ${st.completed ? "disabled" : ""} onclick="aksiWhichOne(${idx}, 'A')">
              ${formatTeksMinigameAman(mg.opsi_a)} ${isACorrect ? "✓" : ""}
            </button>
            <button type="button" class="${clsB}" ${st.completed ? "disabled" : ""} onclick="aksiWhichOne(${idx}, 'B')">
              ${formatTeksMinigameAman(mg.opsi_b)} ${isBCorrect ? "✓" : ""}
            </button>
          </div>
          ${explainHtml}
        `;
      }

      box.innerHTML = `
        <div class="mg-header">
          <div class="mg-header-info">
            <div class="mg-badge-row">
              <span class="mg-type-badge">${meta.ikon} ${meta.judul}</span>
            </div>
            <p class="mg-instruction">${formatTeksMinigameAman(mg.instruksi || meta.instruksiDefault)}</p>
          </div>
          <button type="button" class="mg-btn-reset" onclick="ulangMinigameSubbab(${idx})" title="Ulangi minigame ini">
            ↻ Ulangi
          </button>
        </div>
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
        st.selectedLeft = (st.selectedLeft === pos) ? null : pos;
      } else {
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
          renderMinigameSubbab(idx);
          setTimeout(() => {
            st.wrongLeft = null;
            st.wrongRight = null;
            st.selectedLeft = null;
            st.selectedRight = null;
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
        st.nextStep++;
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
      if (!mg || !st || st.completed || st.cardStatus !== "idle") return;

      const current = st.deck[st.cursor];
      if (!current) return;

      if (current.kategori === kategoriDipilih) {
        st.cardStatus = "ok";
        renderMinigameSubbab(idx);
        setTimeout(() => {
          st.cursor++;
          st.cardStatus = "idle";
          if (st.cursor >= st.deck.length) {
            st.completed = true;
            tandaiMinigameTuntas(idx);
          }
          renderMinigameSubbab(idx);
        }, 280);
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

    function aksiPilihKataRumpang(idx, chipId) {
      const mg = minigameSubbabList[idx];
      const st = minigameStateMap[idx];
      if (!mg || !st || st.completed || st.wrongSlots.size > 0) return;

      const emptySlotIdx = st.slots.findIndex(s => s === null);
      if (emptySlotIdx === -1) return;

      const chip = st.pool.find(c => c.chipId === chipId);
      if (!chip) return;

      st.slots[emptySlotIdx] = chip;

      // Auto-validasi jika seluruh slot sudah terisi
      if (st.slots.every(s => s !== null)) {
        const salahIdxList = [];
        st.slots.forEach((filled, sIdx) => {
          if (filled.text !== mg.jawaban[sIdx]) {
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
            st.wrongSlots = new Set();
            renderMinigameSubbab(idx);
          }, 520);
        }
        return;
      }

      renderMinigameSubbab(idx);
    }

    function aksiHapusSlotRumpang(idx, slotIdx) {
      const st = minigameStateMap[idx];
      if (!st || st.completed || st.wrongSlots.size > 0) return;
      if (st.slots[slotIdx] !== null) {
        st.slots[slotIdx] = null;
        renderMinigameSubbab(idx);
      }
    }

    function aksiSpotHoax(idx, itemId) {
      const mg = minigameSubbabList[idx];
      const st = minigameStateMap[idx];
      if (!mg || !st || st.completed || st.wrongItemId !== null) return;

      const target = st.items.find(it => it.id === itemId);
      if (!target) return;

      if (target.hoaks) {
        st.completed = true;
        tandaiMinigameTuntas(idx);
        renderMinigameSubbab(idx);
      } else {
        st.wrongItemId = itemId;
        renderMinigameSubbab(idx);
        setTimeout(() => {
          st.wrongItemId = null;
          renderMinigameSubbab(idx);
        }, 500);
      }
    }

    function aksiTambahBlokBuilder(idx, tokenId) {
      const mg = minigameSubbabList[idx];
      const st = minigameStateMap[idx];
      if (!mg || !st || st.completed || st.trayWrong) return;

      if (st.assembled.length >= mg.urutan_benar.length) return;
      const tok = st.bank.find(b => b.tokenId === tokenId);
      if (!tok) return;

      st.assembled.push(tok);

      if (st.assembled.length === mg.urutan_benar.length) {
        const cocokSemua = st.assembled.every((t, i) => t.text === mg.urutan_benar[i]);
        if (cocokSemua) {
          st.completed = true;
          tandaiMinigameTuntas(idx);
          renderMinigameSubbab(idx);
        } else {
          st.trayWrong = true;
          renderMinigameSubbab(idx);
          setTimeout(() => {
            // Kembalikan blok yang posisinya salah agar mudah diperbaiki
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
            penjelasan: "Ketuk tab **⚡ W Tips** di bagian atas untuk melihat 6 kartu taktis yang mewakili seluruh kategori tag (`#Shortcut`, `#JembatanKeledai`, `#KonsepInti`, `#AntiJebakan`, `#Analogi`, `#Mindset`). Coba aktifkan tombol **⚡ Mode SKS (Pra-Ujian)** untuk melihat filter otomatis pra-ujian, atau mainkan minigame interaktif di setiap sub-bab!"
          },
          {
            subjudul: "Ukuran Pemusatan Data Berkelompok (Mean & Modus)",
            penjelasan: "Pada tabel distribusi frekuensi data berkelompok, **Mean** ($\\bar{x}$) dihitung menggunakan nilai tengah tiap kelas ($x_i$) dikalikan frekuensinya ($f_i$), lalu dibagi total frekuensi $\\sum f_i$. Sementara itu, **Modus** ($Mo$) terletak pada kelas dengan frekuensi tertinggi dan dihitung memakai tepi bawah $T_b$ serta selisih frekuensi $d_1$ dan $d_2$."
          },
          {
            subjudul: "Diskriminan & Akar Persamaan Kuadrat",
            penjelasan: "Bentuk umum persamaan kuadrat adalah $ax^2 + bx + c = 0$ dengan $a \\neq 0$. Nilai **Diskriminan** $D = b^2 - 4ac$ menentukan jenis akar: jika $D > 0$ terdapat dua akar real berbeda, jika $D = 0$ terdapat satu akar real kembar, dan jika $D < 0$ tidak memiliki akar real (grafik parabola tidak memotong sumbu-X)."
          },
          {
            subjudul: "Pereaksi Pembatas dalam Stoikiometri Kimia",
            penjelasan: "Dalam reaksi kimia setara, **pereaksi pembatas** adalah reaktan yang lebih dulu habis bereaksi sehingga membatasi jumlah produk yang terbentuk. Untuk menentukannya, ubah seluruh data zat menjadi satuan **mol**, lalu bagi masing-masing mol dengan **koefisien reaksinya**; hasil bagi terkecil merupakan pereaksi pembatas."
          }
        ],
        minigame_subbab: [
          {
            tipe_game: "tap_match",
            instruksi: "Ketuk kartu kategori W Tips di kiri lalu ketuk fungsi utamanya di kanan.",
            pasangan: [
              { kiri: "#Shortcut", kanan: "Rumus cepat hemat waktu hitung" },
              { kiri: "#JembatanKeledai", kanan: "Singkatan & cerita mnemonik hafalan" },
              { kiri: "#AntiJebakan", kanan: "Penangkal kesalahan klasik ujian" },
              { kiri: "#Analogi", kanan: "Perumpamaan konsep kehidupan nyata" }
            ]
          },
          {
            tipe_game: "formula_builder",
            instruksi: "Ketuk potongan simbol di bawah untuk merakit rumus Modus Data Berkelompok.",
            label_target: "Rakit rumus Modus ($Mo$):",
            urutan_benar: ["$Mo$", "$=$", "$T_b$", "$+$", "$\\left(\\frac{d_1}{d_1+d_2}\\right)$", "$\\cdot p$"],
            pengecoh: ["$\\sum f_i$", "$- 0{,}5$"]
          },
          {
            tipe_game: "spot_hoax",
            instruksi: "Detektif Jebakan: Ketuk 1 pernyataan yang SALAH tentang persamaan kuadrat!",
            pernyataan: [
              { teks: "Jika $D > 0$, grafik parabola memotong sumbu-X di dua titik berbeda.", hoaks: false },
              { teks: "Nilai $\\sqrt{(-5)^2}$ selalu sama dengan $-5$ karena akar dan kuadrat saling meniadakan.", hoaks: true },
              { teks: "Jika $D = 0$, persamaan kuadrat memiliki dua akar real yang kembar.", hoaks: false }
            ],
            penjelasan_hoaks: "Keliru! Berdasarkan sifat nilai mutlak, $\\sqrt{x^2} = |x|$, sehingga $\\sqrt{(-5)^2} = |-5| = 5$, bukan $-5$."
          },
          {
            tipe_game: "step_sequencer",
            instruksi: "Ketuk 4 langkah menentukan Pereaksi Pembatas dari awal hingga akhir.",
            langkah: [
              "Setarakan koefisien seluruh zat pada persamaan reaksi kimia.",
              "Konversi massa atau volume tiap reaktan menjadi satuan mol.",
              "Bagi jumlah mol mula-mula tiap reaktan dengan koefisiennya.",
              "Pilih reaktan dengan hasil bagi terkecil sebagai pereaksi pembatas."
            ]
          }
        ],
        w_tips: DUMMY_W_TIPS,
        tips_trick: DUMMY_W_TIPS.map(w => ({ judul_tip: `${w.tag} • ${w.hook_title}`, isi_tip: w.w_way || w.mnemonic_story || w.explanation })),
        referensi_youtube: [
          { judul_topik: "Trik Cepat Matematika UTBK-SNBT", fokus_belajar: "Penerapan shortcut aljabar dan kalkulus dasar", kata_kunci_youtube: "trik cepat matematika utbk snbt" }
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

    function setupCanvasInteraction() {
      const canvas = document.getElementById("visual-concept-canvas");
      canvas.addEventListener("click", (e) => {
        if (!visualNodeCoords || visualNodeCoords.length === 0) return;
        const rect = canvas.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const clickY = e.clientY - rect.top;

        for (let i = 0; i < visualNodeCoords.length; i++) {
          const n = visualNodeCoords[i];
          if (n.type === "box") {
            if (clickX >= n.x && clickX <= n.x + n.w && clickY >= n.y && clickY <= n.y + n.h) {
              pilihTahapVisual(i);
              break;
            }
          } else {
            const dx = clickX - n.x;
            const dy = clickY - n.y;
            if (Math.hypot(dx, dy) <= n.r + 8) {
              pilihTahapVisual(i);
              break;
            }
          }
        }
      });
    }

    function gambarRoundRect(ctx, x, y, width, height, radius) {
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + width - radius, y);
      ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
      ctx.lineTo(x + width, y + height - radius);
      ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
      ctx.lineTo(x + radius, y + height);
      ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
    }

    function mulaiLoopAnimasiKanvas() {
      if (visualAnimFrameId) cancelAnimationFrame(visualAnimFrameId);

      function renderFrame() {
        const canvas = document.getElementById("visual-concept-canvas");
        const tabAnim = document.getElementById("tab-animasi");

        if (canvas && tabAnim && !tabAnim.classList.contains("hidden") && visualDataAktif) {
          const rect = canvas.parentElement.getBoundingClientRect();
          const w = Math.max(280, rect.width);
          const h = Math.max(260, rect.height);
          const dpr = Math.min(window.devicePixelRatio || 1, 2);

          if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
          }

          const ctx = canvas.getContext("2d");
          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.clearRect(0, 0, w, h);

          // Gambar grid blueprint halus di latar belakang
          ctx.fillStyle = "rgba(37, 99, 235, 0.09)";
          for (let gx = 18; gx < w; gx += 24) {
            for (let gy = 18; gy < h; gy += 24) {
              ctx.beginPath();
              ctx.arc(gx, gy, 1.2, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          visualPulsePhase = (visualPulsePhase + 0.015) % 1;

          // MODE 1: BLUEPRINT VISUALISASI RUMUS BESAR & KOMPONEN VARIABEL
          if (visualModeAktif === "rumus" && visualRumusList.length > 0) {
            const rAktif = visualRumusList[visualIndexAktif] || visualRumusList[0];
            const rumusHuman = formatLatexJadiTeksBersih(rAktif.rumus_latex);

            // 1. Kotak Blueprint Rumus Utama di bagian atas kanvas
            const boxPadX = w < 460 ? 16 : 32;
            const boxW = w - boxPadX * 2;
            const boxH = w < 460 ? 112 : 124;
            const boxY = 18;

            // Efek cahaya luar lembut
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

            // Header bar mini di dalam kotak kanvas
            gambarRoundRect(ctx, boxPadX + 12, boxY + 10, Math.min(boxW - 24, 240), 22, 99);
            ctx.fillStyle = "#EFF6FF";
            ctx.fill();
            ctx.fillStyle = "#1D4ED8";
            ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            ctx.fillText(`📐 RUMUS ${visualIndexAktif + 1}/${visualRumusList.length}: ${rAktif.nama.slice(0, 24)}`, boxPadX + 22, boxY + 21);

            // Teks persamaan besar di tengah kotak blueprint
            ctx.fillStyle = "#0F172A";
            const fontSizeFormula = rumusHuman.length > 34 ? (w < 460 ? 15 : 18) : (w < 460 ? 18 : 23);
            ctx.font = `700 ${fontSizeFormula}px "JetBrains Mono", "Plus Jakarta Sans", sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(rumusHuman.slice(0, 46), w / 2, boxY + boxH * 0.62);

            // 2. Kartu-kartu variabel / komponen di bagian bawah kanvas yang terhubung ke kotak rumus
            const simbolList = (rAktif.simbol && rAktif.simbol.length > 0)
              ? rAktif.simbol.slice(0, 4)
              : visualRumusList.slice(0, 4).map((rm, i) => ({ simbol: `R${i + 1}`, arti: rm.nama }));

            const cardCount = simbolList.length;
            const gap = w < 460 ? 8 : 14;
            const totalRowW = boxW;
            const cardW = (totalRowW - gap * (cardCount - 1)) / cardCount;
            const cardH = w < 460 ? 105 : 118;
            const cardY = boxY + boxH + 34;

            visualNodeCoords = [];
            simbolList.forEach((sim, idx) => {
              const cx = boxPadX + idx * (cardW + gap);
              const centerX = cx + cardW / 2;

              // Garis penghubung & partikel berdenyut dari kotak rumus ke kartu variabel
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

              // Kartu variabel
              gambarRoundRect(ctx, cx, cardY, cardW, cardH, 12);
              ctx.fillStyle = idx % 2 === 0 ? "#FFFFFF" : "#FFFDF9";
              ctx.fill();
              ctx.lineWidth = 1.8;
              ctx.strokeStyle = idx % 2 === 0 ? "#93C5FD" : "#FDBA74";
              ctx.stroke();

              // Badge simbol
              const symText = formatLatexJadiTeksBersih(sim.simbol || `#${idx + 1}`).slice(0, 12);
              ctx.fillStyle = idx % 2 === 0 ? "#2563EB" : "#EA580C";
              ctx.font = `800 ${w < 460 ? 13 : 15}px "JetBrains Mono", sans-serif`;
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText(symText, centerX, cardY + 26);

              // Garis pemisah tipis
              ctx.beginPath();
              ctx.moveTo(cx + 10, cardY + 44);
              ctx.lineTo(cx + cardW - 10, cardY + 44);
              ctx.strokeStyle = "#E2E8F0";
              ctx.lineWidth = 1;
              ctx.stroke();

              // Keterangan makna variabel (2 baris rapi)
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
              ctx.fillText(baris1, centerX, cardY + 64);
              if (baris2) {
                ctx.fillText(baris2, centerX, cardY + 82);
              }
            });

            ctx.restore();
            visualAnimFrameId = requestAnimationFrame(renderFrame);
            return;
          }

          // MODE 2: PETA ALUR KONSEP INTERAKTIF
          const nodes = visualDataAktif.tahapan || [];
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

      // Acak posisi A-E menggunakan Fisher-Yates dan hindari huruf kunci berulang berturut-turut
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

      // Fallback apabila model mengembalikan format JSON
      if (hasil.length === 0) {
        try {
          const parsed = JSON.parse(bersihkanStringJSON(teks));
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
        } catch {}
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
          ? `
Hindari membuat pertanyaan yang sama dengan soal berikut:
${terkumpul.map((s, i) => `${i + 1}. ${s.pertanyaan.slice(0, 90)}`).join("\n")}
`
          : "";

        const promptKuis = `Kamu adalah pembuat soal ujian SMA/UTBK-SNBT profesional untuk mata pelajaran ${mapel}.
Buat tepat ${sisa} soal pilihan ganda 5 OPSI (A, B, C, D, E) tingkat ${tingkat} dalam BAHASA INDONESIA yang 100% menguji substansi akademik materi berikut.

${panduanTingkat[tingkat]}
${daftarSudahAda}
ATURAN MUTLAK:
1. WAJIB 5 OPSI JAWABAN (OPSI_A sampai OPSI_E): Setiap soal harus memiliki tepat 5 pilihan jawaban yang masuk akal, homogen, setara panjangnya, dan hanya 1 jawaban paling benar.
2. VARIASIKAN POSISI KUNCI: Jangan menaruh semua jawaban benar di OPSI_A; sebar secara acak di antara A, B, C, D, dan E.
3. FOKUS AKADEMIK MURNI: Setiap soal wajib menguji ilmu "${judulMateri}". DILARANG menanyakan catatan pengguna, PDF, atau instruksi.
4. DILARANG MENULIS MONOLOG / BAHASA INGGRIS: Langsung mulai keluaran persis dari baris ===SOAL_BARU=== tanpa teks pembuka atau penutup.

Materi Pelajaran:
"""
${konteksMateriBersih.slice(0, 9500)}
"""

Gunakan format pemisah persis seperti di bawah ini untuk setiap soal (buat ${sisa} blok):

===SOAL_BARU===
===PERTANYAAN===
Tulis teks pertanyaan lengkap dan terarah di sini
===OPSI_A===
Tulis pilihan jawaban pertama
===OPSI_B===
Tulis pilihan jawaban kedua
===OPSI_C===
Tulis pilihan jawaban ketiga
===OPSI_D===
Tulis pilihan jawaban keempat
===OPSI_E===
Tulis pilihan jawaban kelima
===KUNCI===
Tulis satu huruf kunci jawaban yang benar (A / B / C / D / E)
===PEMBAHASAN===
Tulis penjelasan singkat mengapa kunci tersebut benar dan mengapa opsi lain keliru`;

        try {
          const raw = await panggilLiteLLM(tierPakai, [{ role: "user", content: promptKuis }], 0.3, false, 6000);
          const prevIdx = terkumpul.length > 0 ? terkumpul[terkumpul.length - 1].jawaban_benar : -1;
          const batchBaru = parseBlokSoalTerstruktur(raw, tingkat, prevIdx);

          for (const soalBaru of batchBaru) {
            if (terkumpul.length >= jumlahTarget) break;
            const duplikat = terkumpul.some(s => s.pertanyaan.toLowerCase() === soalBaru.pertanyaan.toLowerCase());
            if (!duplikat) {
              terkumpul.push(soalBaru);
            }
          }

          if (typeof onProgress === "function") {
            onProgress(terkumpul.length);
          }
        } catch (err) {
          console.warn(`Percobaan ${attempt + 1} soal ${tingkat} gagal:`, err);
        }
      }

      return terkumpul.slice(0, jumlahTarget);
    }

    function setStepStatus(nomor, status, customText = null) {
      const el = document.getElementById(`step-${nomor}`);
      el.className = "step-item " + status;
      const teksAsli = customText || el.innerText.replace(/^[⏳✅⚪]\s*/, "");
      const ikon = status === "done" ? "✅" : status === "active" ? "⏳" : "⚪";
      el.innerText = `${ikon} ${teksAsli}`;
    }

    // =========================================================
    // RENDER RUANG BELAJAR (CLEAN & RAPIH DI HP)
    // =========================================================

    // =========================================================
    // ADAPTER DUAL-ARCHITECTURE (DITAMBAHKAN TANPA MENGUBAH
    // KONFIGURASI GATEWAY, FITUR, ATAU ALUR LEGACY YANG SUDAH ADA)
    // =========================================================
    /**
     * Jembatan Zero-Regression antara Master JSON Dual-Architecture Worker
     * dengan struktur variabel & DOM existing di index.html.
     */
    function normalizeWebbelPayload(raw) {
      const meta = raw.architecture_meta || {};
      const diag = raw.diagnostic_manifest || {};

      // 1. Kompatibilitas Header & Ringkasan Eksekutif (#ws-subject, #ws-title, #exec-summary-content)
      const alertBanner = diag.errata_summary_alert?.has_source_errors
        ? `<div class="errata-alert-banner" style="background:#fef2f2;border-left:4px solid #ef4444;padding:12px 16px;border-radius:10px;margin-bottom:14px;color:#991b1b;font-size:0.92rem;">
            <strong>⚠️ Audit Otomatis Webbel:</strong> ${diag.errata_summary_alert.banner_message}
           </div>`
        : "";

      const normalized = {
        subject: meta.subject || raw.subject || "Materi Belajar",
        title: meta.title || raw.title || "Ruang Belajar Webbel",
        domainMode: meta.domain_mode || "NARRATIVE_DESCRIPTIVE",
        summary: alertBanner + (diag.executive_summary || raw.summary || ""),
        prerequisites: diag.prerequisites || [],
        learningPath: diag.recommended_learning_path || [],
        errataLog: raw.errata_audit_log || [],

        // 2. Rumus & Glosarium (#formulas-showcase-wrapper & #definitions-wrapper)
        formulas: (raw.formulas || []).map(f => ({
          name: f.name,
          formula: f.latex || f.formula || "",
          description: f.description || "",
          variables: f.variables || [],
        })),
        definitions: raw.definitions || [],

        // 3. Pemetaan Atomic Learning Units -> .chapter-card & .subbab-minigame-box
        chapters: (raw.learning_units || raw.chapters || []).map((u, idx) => ({
          id: u.unit_id || `UNIT-${idx + 1}`,
          index: u.chapter_index || idx + 1,
          title: u.title,
          contentHTML: buildRichUnitHTML(u, meta.domain_mode),
          minigame: u.subbab_minigame || null,
        })),

        // 4. Tab Pendukung (#tab-wtips, #tab-animasi, #tab-video, #tab-kuis)
        tips: raw.w_tips || raw.tips || [],
        visuals: raw.visual_steps || raw.visuals || [],
        videos: raw.videos || [],
        quiz: (raw.quizzes || raw.quiz || []).map(q => ({
          question: q.question_text || q.question,
          options: q.options || [],
          answer: typeof q.correct_index === "number" ? q.correct_index : q.answer,
          bloom: q.bloom_level || "C4",
          explanation: buildQuizExplanationHTML(q),
        })),
      };

      return normalized;
    }

    /**
     * Merender blok spesifik Pola Claude (EXACT_SCIENCE) & Pola ChatGPT (NARRATIVE_DESCRIPTIVE)
     * di dalam tubuh setiap accordion .chapter-card.
     */
    function buildRichUnitHTML(unit, domainMode) {
      let html = "";

      // A. Webbel Narrative Hook (Anti-Persona Decay — Aktif di semua mode)
      if (unit.webbel_narrative_hook?.story_text) {
        html += `
          <div class="webbel-hook-box" style="background:linear-gradient(135deg,#fff7ed,#ffedd5);border:1px solid #fdba74;border-radius:12px;padding:12px 16px;margin-bottom:16px;">
            <div style="font-weight:700;color:#c2410c;margin-bottom:4px;">🦊 Analogi Webbel: ${unit.webbel_narrative_hook.analogy_title || "Konsep Dasar"}</div>
            <div style="color:#431407;font-size:0.94rem;">${unit.webbel_narrative_hook.story_text}</div>
          </div>`;
      }

      // B. Penjelasan Konsep Utama + Badge [KOREKSI] jika ada
      if (unit.concept_explanation) {
        const highlighted = unit.concept_explanation.replace(
          /\[KOREKSI\]/g,
          `<span style="background:#dc2626;color:#fff;font-weight:700;font-size:0.75rem;padding:2px 7px;border-radius:6px;vertical-align:middle;">KOREKSI</span>`
        );
        html += `<div class="unit-concept-body" style="margin-bottom:16px;line-height:1.7;">${marked.parse(highlighted)}</div>`;
      }

      // C. MicroNote Callout (Pola Claude — Mengapa aturan ini berlaku)
      if (unit.micronote_callout) {
        html += `
          <div class="micronote-box" style="background:#eff6ff;border-left:4px solid #2563eb;padding:10px 14px;border-radius:8px;margin-bottom:16px;">
            <strong>💡 MicroNote Kritis:</strong> ${marked.parseInline(unit.micronote_callout)}
          </div>`;
      }

      // D. Zero-Skip Worked Examples + Tabel M-B-S (Pola Claude — EXACT_SCIENCE / HYBRID)
      if (Array.isArray(unit.zero_skip_worked_examples) && unit.zero_skip_worked_examples.length > 0) {
        unit.zero_skip_worked_examples.forEach((ex, i) => {
          const stepsHtml = (ex.step_by_step_derivation || [])
            .map(st => `<li style="margin-bottom:6px;">${marked.parseInline(st)}</li>`)
            .join("");

          const mbsHtml = renderCleanMatrixTable(ex.mbs_table);

          html += `
            <div class="worked-example-card" style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:14px 16px;margin-bottom:16px;">
              <div style="font-weight:700;color:#0f172a;margin-bottom:8px;">📐 Contoh Terpandu Zero-Skip #${i + 1}</div>
              <div style="margin-bottom:10px;">${marked.parse(ex.problem_statement || "")}</div>
              <ol style="padding-left:20px;margin-bottom:10px;">${stepsHtml}</ol>
              ${mbsHtml}
              <div style="background:#ecfdf5;border:1px solid #6ee7b7;color:#065f46;padding:8px 12px;border-radius:8px;font-weight:600;">
                ✅ Hasil Akhir: ${marked.parseInline(ex.final_answer || "")}
              </div>
            </div>`;
        });
      }

      // E. Causal-Chain Deep Mechanisms (Pola ChatGPT — NARRATIVE_DESCRIPTIVE / HYBRID)
      if (Array.isArray(unit.deep_mechanisms) && unit.deep_mechanisms.length > 0) {
        unit.deep_mechanisms.forEach(mech => {
          const steps = (mech.causal_steps || [])
            .map(s => `<li style="margin-bottom:6px;">${marked.parseInline(s)}</li>`)
            .join("");
          html += `
            <div class="causal-chain-card" style="background:#f0fdf4;border:1px solid #86efac;border-radius:12px;padding:14px 16px;margin-bottom:16px;">
              <div style="font-weight:700;color:#166534;margin-bottom:8px;">🔗 Rantai Kausal: ${mech.mechanism_title}</div>
              <ul style="padding-left:18px;margin:0;">${steps}</ul>
            </div>`;
        });
      }

      // F. Structured Comparison Matrix (JSON bersih tanpa ASCII table)
      if (unit.comparison_matrix?.headers?.length && unit.comparison_matrix?.rows?.length) {
        html += renderCleanMatrixTable(unit.comparison_matrix);
      }

      // G. Verbatim Source Anchors (Dasar Hukum / Pasal / Tetapan)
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

      // H. Cognitive Trap Taxonomy (Trap-to-Case Pairing)
      if (Array.isArray(unit.cognitive_traps) && unit.cognitive_traps.length > 0) {
        unit.cognitive_traps.forEach(trap => {
          html += `
            <div class="cognitive-trap-card" style="background:#fffbeb;border:1px solid #fcd34d;border-radius:12px;padding:14px 16px;margin-bottom:16px;">
              <div style="font-weight:700;color:#b45309;margin-bottom:6px;">⚠️ Jebakan Kognitif: ${trap.trap_title}</div>
              <p style="margin:0 0 6px;"><strong>Titik Buta Siswa:</strong> ${marked.parseInline(trap.why_students_fail || "")}</p>
              <p style="margin:0 0 8px;"><strong>Aturan Anti-Jebakan:</strong> ${marked.parseInline(trap.resolution_rule || "")}</p>
              ${
                trap.mini_case_example
                  ? `<div style="background:#fff;border:1px dashed #f59e0b;padding:10px;border-radius:8px;font-size:0.92rem;">
                      <div><strong>Studi Kasus Mini:</strong> ${marked.parseInline(trap.mini_case_example.case_prompt || "")}</div>
                      <div style="margin-top:4px;color:#065f46;"><strong>Solusi Tepat:</strong> ${marked.parseInline(trap.mini_case_example.case_solution || "")}</div>
                    </div>`
                  : ""
              }
            </div>`;
        });
      }

      return html;
    }

    function renderCleanMatrixTable(matrix) {
      if (!matrix || !Array.isArray(matrix.headers) || !Array.isArray(matrix.rows) || matrix.rows.length === 0) {
        return "";
      }
      const ths = matrix.headers.map(h => `<th style="padding:8px 10px;background:#e2e8f0;text-align:left;border:1px solid #cbd5e1;">${h}</th>`).join("");
      const trs = matrix.rows
        .map(
          row =>
            `<tr>${row
              .map(cell => `<td style="padding:8px 10px;border:1px solid #cbd5e1;">${marked.parseInline(String(cell ?? ""))}</td>`)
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

    function buildQuizExplanationHTML(q) {
      let html = `<div>${marked.parse(q.step_by_step_solution || "")}</div>`;
      if (q.misconception_map && typeof q.misconception_map === "object") {
        const labels = ["A", "B", "C", "D", "E"];
        const items = Object.entries(q.misconception_map)
          .map(([idx, reason]) => `<li><strong>Opsi ${labels[Number(idx)] || idx}:</strong> ${marked.parseInline(String(reason))}</li>`)
          .join("");
        html += `
          <div style="margin-top:10px;padding:10px 12px;background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0;">
            <div style="font-weight:700;margin-bottom:4px;">🧭 Peta Miskonsepsi Opsi:</div>
            <ul style="padding-left:18px;margin:0;font-size:0.9rem;">${items}</ul>
          </div>`;
      }
      return html;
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
      const toText = value => value == null ? "" : String(value);

      const formulas = (normalized.formulas || []).map(f => ({
        nama: toText(f.name || "Rumus"),
        rumus_latex: toText(f.formula),
        simbol: (f.variables || []).map(v => {
          if (typeof v === "string") return { simbol: "", arti: v };
          return {
            simbol: toText(v.symbol || v.simbol || v.name || ""),
            arti: toText(v.meaning || v.arti || v.description || v.value || "")
          };
        }),
        kapan_dipakai: toText(f.description)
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

      const videos = (normalized.videos || []).map(v => ({
        judul_topik: toText(v.title || v.judul_topik || v.topic || "Video pendukung"),
        fokus_belajar: toText(v.focus || v.fokus_belajar || v.description || ""),
        kata_kunci_youtube: toText(v.youtube_query || v.keyword || v.kata_kunci_youtube || v.title || "")
      }));

      const visualSteps = (normalized.visuals || []).map((v, i) => ({
        label_pendek: toText(v.label_pendek || v.label || v.title || `Tahap ${i + 1}`),
        judul: toText(v.title || v.judul || v.label || `Tahap ${i + 1}`),
        penjelasan: toText(v.explanation || v.penjelasan || v.description || ""),
        contoh: toText(v.example || v.contoh || "")
      }));

      return {
        ...raw,
        bidang: toText(normalized.subject || raw.subject || "Umum"),
        judul: toText(normalized.title || raw.title || "Materi Belajar"),
        ringkasan_eksekutif: toText(normalized.summary),
        teks_sumber: toText(raw.source_text || raw.teks_sumber || ""),
        rumus_utama: formulas,
        definisi_kunci: definitions,
        bab_materi: (normalized.chapters || []).map((chapter, i) => ({
          subjudul: toText(chapter.title || `Sub-Bab ${i + 1}`),
          penjelasan: toText(chapter.contentHTML || "")
        })),
        minigame_subbab: (normalized.chapters || []).map(chapter => chapter.minigame).filter(Boolean),
        kuis: quizzes,
        w_tips: normalized.tips || [],
        visual_interaktif: {
          judul_visual: toText(raw.visual_title || raw.visual_interaktif?.judul_visual || `Peta Konsep: ${normalized.title}`),
          subjudul_visual: toText(raw.visual_subtitle || raw.visual_interaktif?.subjudul_visual || "Ikuti tahapan untuk memahami hubungan antarkonsep."),
          tahapan: visualSteps
        },
        referensi_youtube: videos
      };
    }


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
      document.getElementById("exec-summary-content").innerText = data.ringkasan_eksekutif || "";

      const formulaWrapper = document.getElementById("formulas-showcase-wrapper");
      const listRumus = (data.rumus_utama && data.rumus_utama.length > 0)
        ? data.rumus_utama
        : ekstrakRumusCadanganDariBab(data.bab_materi);
      data.rumus_utama = listRumus;

      if (listRumus.length > 0) {
        const cardsRumusHtml = listRumus.map((r, rIdx) => {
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
                <div class="formula-hero-math">$$${r.rumus_latex}$$</div>
              </div>
              <div class="formula-hero-body">
                ${simbolChips}
                ${turunanBlock}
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
        renderKontenDenganMath(teksBersihBab, card.querySelector(".chapter-body"), false);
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

    // =========================================================
    // MESIN PEMBERSIH & RENDERER RUMUS MATEMATIKA (ANTI-SIMBOL MENTAH)
    // =========================================================
    function formatLatexJadiTeksBersih(latex) {
      let s = String(latex || "")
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
      let s = bersihkanNoiseDanTag(teks);
      // Hapus backtick yang membungkus rumus LaTeX seperti `$x^2$` atau `$$\frac{a}{b}$$`
      s = s.replace(/`+\s*(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)\s*`+/g, "$1");
      // Normalisasi delimiter \[...\] dan \(...\) ke $$...$$ dan $...$
      s = s.replace(/\\\[([\s\S]+?)\\\]/g, (_, isi) => `$$${isi.trim()}$$`);
      s = s.replace(/\\\(([\s\S]+?)\\\)/g, (_, isi) => `$${isi.trim()}$`);
      // Perbaiki double backslash pada perintah LaTeX umum (\frac -> \frac)
      s = s.replace(/\\\\(?=(?:frac|sum|sqrt|bar|cdot|times|left|right|alpha|beta|gamma|theta|pi|sigma|Delta|int|lim|sin|cos|tan|log|ln|text)\b)/g, "\\");
      // Hapus perintah tampilan yang tidak perlu
      s = s.replace(/\\displaystyle\s*/g, "");
      return s;
    }

    function formatInlineMathSafe(teks) {
      let s = bersihkanKarakterRumusMentah(teks);
      // Jika sudah mengandung $...$, biarkan KaTeX merendernya; jika mengandung perintah LaTeX tanpa $, bungkus dengan $...$
      if (!s.includes("$") && /\\(?:frac|sum|sqrt|bar|cdot|times|alpha|beta|theta|pi|sigma|Delta)/.test(s)) {
        s = `$${s}$`;
      }
      return s;
    }

    function renderKontenDenganMath(rawTeks, targetEl, isTutor = false) {
      if (!targetEl) return;
      let bersih = bersihkanKarakterRumusMentah(rawTeks);

      const displayBlocks = [];
      const inlineBlocks = [];

      // 1. Lindungi blok display math $$...$$ sebelum diproses Markdown
      bersih = bersih.replace(/\$\$([\s\S]+?)\$\$/g, (_, mathBody) => {
        const idx = displayBlocks.length;
        displayBlocks.push(mathBody.trim());
        return `\n\n@@MATHDISP_${idx}@@\n\n`;
      });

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
        });
      }

      // 8. Pembersihan akhir jika masih ada tanda $ atau perintah LaTeX mentah yang gagal ter-render KaTeX
      const walker = document.createTreeWalker(targetEl, NodeFilter.SHOW_TEXT, null);
      const textNodes = [];
      let node;
      while ((node = walker.nextNode())) {
        if (node.parentElement && node.parentElement.closest(".katex")) continue;
        if (node.nodeValue && (node.nodeValue.includes("$") || /\\(?:frac|sum|sqrt|bar|cdot|left|right)/.test(node.nodeValue))) {
          textNodes.push(node);
        }
      }
      textNodes.forEach(tn => {
        tn.nodeValue = formatLatexJadiTeksBersih(tn.nodeValue);
      });
    }

    // =========================================================
    // MINI TUTOR AI (EXPAND / FULLSCREEN & PERKECIL + JAWABAN BERSIH)
    // =========================================================
    let tutorSedangDiperbesar = false;

    function toggleExpandTutor(forceState = null) {
      const card = document.getElementById("tutor-card");
      const backdrop = document.getElementById("tutor-expand-backdrop");
      const btn = document.getElementById("btn-expand-tutor");
      const chatBox = document.getElementById("tutor-chat-box");
      if (!card || !btn) return;

      tutorSedangDiperbesar = (typeof forceState === "boolean") ? forceState : !tutorSedangDiperbesar;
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

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && tutorSedangDiperbesar) {
        toggleExpandTutor(false);
      }
    });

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
      loadingDiv.textContent = "Sedang menyusun jawaban...";
      chatBox.appendChild(loadingDiv);
      chatBox.scrollTop = chatBox.scrollHeight;

      riwayatChatTutor.push({ role: "user", content: teks });

      try {
        const rawBalasan = await panggilLiteLLM("tier-ringan", riwayatChatTutor, 0.3, false, 2500);
        const balasanBersih = bersihkanKarakterRumusMentah(rawBalasan);
        riwayatChatTutor.push({ role: "assistant", content: balasanBersih });
        renderKontenDenganMath(balasanBersih, loadingDiv, true);
      } catch {
        loadingDiv.textContent = "Maaf, gagal terhubung ke LiteLLM. Pastikan server masih aktif.";
      }
      chatBox.scrollTop = chatBox.scrollHeight;
    }

    // =========================================================
    // PENYIMPANAN RIWAYAT BELAJAR LOKAL
    // =========================================================
    function simpanKeRiwayat(dataMateri) {
      try {
        const riwayat = JSON.parse(localStorage.getItem("webbel_history_v11") || "[]");
        const baru = [dataMateri, ...riwayat.filter(item => item.judul !== dataMateri.judul)].slice(0, 4);
        localStorage.setItem("webbel_history_v11", JSON.stringify(baru));
      } catch {}
    }

    function renderRiwayatTerakhir() {
      try {
        const riwayat = JSON.parse(localStorage.getItem("webbel_history_v11") || "[]");
        const container = document.getElementById("recent-container");
        const chipsEl = document.getElementById("recent-chips");
        if (riwayat.length === 0) {
          container.classList.add("hidden");
          return;
        }
        container.classList.remove("hidden");
        chipsEl.innerHTML = "";
        riwayat.forEach(item => {
          const btn = document.createElement("button");
          btn.className = "recent-chip";
          btn.innerText = item.judul;
          btn.onclick = () => tampilkanRuangBelajar(item);
          chipsEl.appendChild(btn);
        });
      } catch {}
    }

    // =========================================================
    // MESIN MASKOT INTERAKTIF WEBBEL (GSAP 60FPS + CUTE SOUND FX)
    // =========================================================
    const WEBBEL_EXPRESSIONS = ["wajah-idle", "wajah-hype", "wajah-senang", "wajah-pusing", "wajah-kesal"];
    let webbelStateSaatIni = "idle";
    let webbelIdleTimeline = null;
    let webbelActiveTween = null;
    let webbelResetTimer = null;
    let webbelBellyHoldTimer = null;
    let webbelBellySwipeDist = 0;
    let webbelIsRubbingBelly = false;
    let webbelLastPointer = null;
    let webbelLastParticleAt = 0;
    let webbelLastRubSoundDist = 0;

    // =========================================================
    // SYNTHESIZER SUARA IMUT & BERVARIASI (WEB AUDIO API - OFFLINE)
    // =========================================================
    let webbelSoundEnabled = true;
    let webbelAudioCtx = null;
    const webbelLastPresetIndex = { head: -1, belly: -1, tail: -1, greet: -1 };
    let webbelRubScaleStep = 0;

    function getWebbelAudioCtx() {
      if (!webbelSoundEnabled) return null;
      try {
        if (!webbelAudioCtx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          webbelAudioCtx = new AC();
        }
        if (webbelAudioCtx.state === "suspended") {
          webbelAudioCtx.resume();
        }
        return webbelAudioCtx;
      } catch {
        return null;
      }
    }

    function pilihVariasiTanpaUlang(kategori, jumlahPreset) {
      if (jumlahPreset <= 1) return 0;
      let idx = Math.floor(Math.random() * jumlahPreset);
      if (idx === webbelLastPresetIndex[kategori]) {
        idx = (idx + 1 + Math.floor(Math.random() * (jumlahPreset - 1))) % jumlahPreset;
      }
      webbelLastPresetIndex[kategori] = idx;
      return idx;
    }

    function nadaImut(ctx, opts) {
      const {
        t = ctx.currentTime,
        type = "sine",
        fStart = 520,
        fEnd = 780,
        dur = 0.14,
        vol = 0.11,
        slideCurve = "exp"
      } = opts;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;

      const f0 = Math.max(40, fStart);
      const f1 = Math.max(40, fEnd);
      osc.frequency.setValueAtTime(f0, t);
      if (slideCurve === "linear") {
        osc.frequency.linearRampToValueAtTime(f1, t + dur);
      } else {
        osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
      }

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + Math.min(0.018, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.015);
    }

    function playCuteSoundWebbel(kategori) {
      const ctx = getWebbelAudioCtx();
      if (!ctx) return;

      const now = ctx.currentTime;
      // Sedikit variasi micro-pitch agar setiap pencetan terasa hidup & organik
      const detune = 0.96 + Math.random() * 0.09;

      if (kategori === "head") {
        const preset = pilihVariasiTanpaUlang("head", 5);
        if (preset === 0) {
          // 1. Mochi Boing membal + lonceng kecil
          nadaImut(ctx, { t: now, type: "sine", fStart: 500 * detune, fEnd: 245 * detune, dur: 0.11, vol: 0.12 });
          nadaImut(ctx, { t: now + 0.09, type: "sine", fStart: 270 * detune, fEnd: 480 * detune, dur: 0.13, vol: 0.10 });
          nadaImut(ctx, { t: now + 0.14, type: "triangle", fStart: 1320 * detune, fEnd: 1380 * detune, dur: 0.18, vol: 0.045 });
        } else if (preset === 1) {
          // 2. Puyo Double-Pop kenyal
          nadaImut(ctx, { t: now, type: "sine", fStart: 360 * detune, fEnd: 640 * detune, dur: 0.09, vol: 0.12 });
          nadaImut(ctx, { t: now + 0.08, type: "sine", fStart: 300 * detune, fEnd: 520 * detune, dur: 0.11, vol: 0.10 });
        } else if (preset === 2) {
          // 3. Dizzy Birdie Chirp (kicau pusing imut)
          nadaImut(ctx, { t: now, type: "triangle", fStart: 720 * detune, fEnd: 430 * detune, dur: 0.11, vol: 0.10 });
          nadaImut(ctx, { t: now + 0.11, type: "triangle", fStart: 620 * detune, fEnd: 350 * detune, dur: 0.13, vol: 0.09 });
        } else if (preset === 3) {
          // 4. Golden Bell Jingle-Bonk
          nadaImut(ctx, { t: now, type: "sine", fStart: 440 * detune, fEnd: 260 * detune, dur: 0.12, vol: 0.11 });
          nadaImut(ctx, { t: now + 0.05, type: "sine", fStart: 1568 * detune, fEnd: 1560 * detune, dur: 0.22, vol: 0.055 });
          nadaImut(ctx, { t: now + 0.13, type: "sine", fStart: 1760 * detune, fEnd: 1750 * detune, dur: 0.20, vol: 0.045 });
        } else {
          // 5. Squeaky Plush Toy
          nadaImut(ctx, { t: now, type: "sine", fStart: 460 * detune, fEnd: 790 * detune, dur: 0.08, vol: 0.11 });
          nadaImut(ctx, { t: now + 0.075, type: "sine", fStart: 760 * detune, fEnd: 410 * detune, dur: 0.12, vol: 0.10 });
        }
      } else if (kategori === "belly") {
        const preset = pilihVariasiTanpaUlang("belly", 5);
        const pentatonik = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
        if (preset === 0) {
          // 1. Cekikikan imut "He-he~" (major third bounce)
          const base = pentatonik[webbelRubScaleStep % 4] * detune;
          webbelRubScaleStep++;
          nadaImut(ctx, { t: now, type: "sine", fStart: base, fEnd: base * 1.18, dur: 0.09, vol: 0.10 });
          nadaImut(ctx, { t: now + 0.085, type: "sine", fStart: base * 1.25, fEnd: base * 1.5, dur: 0.13, vol: 0.10 });
        } else if (preset === 1) {
          // 2. Kawaii Sparkle Arpeggio 3 nada
          nadaImut(ctx, { t: now, type: "sine", fStart: 523.25 * detune, fEnd: 540 * detune, dur: 0.08, vol: 0.09 });
          nadaImut(ctx, { t: now + 0.06, type: "sine", fStart: 659.25 * detune, fEnd: 680 * detune, dur: 0.08, vol: 0.09 });
          nadaImut(ctx, { t: now + 0.12, type: "triangle", fStart: 783.99 * detune, fEnd: 880 * detune, dur: 0.14, vol: 0.08 });
        } else if (preset === 2) {
          // 3. Happy Red Panda Purr-Trill
          nadaImut(ctx, { t: now, type: "triangle", fStart: 587 * detune, fEnd: 698 * detune, dur: 0.08, vol: 0.09 });
          nadaImut(ctx, { t: now + 0.07, type: "triangle", fStart: 622 * detune, fEnd: 740 * detune, dur: 0.08, vol: 0.09 });
          nadaImut(ctx, { t: now + 0.14, type: "sine", fStart: 659 * detune, fEnd: 880 * detune, dur: 0.12, vol: 0.08 });
        } else if (preset === 3) {
          // 4. Bubbly Heart Pop
          nadaImut(ctx, { t: now, type: "sine", fStart: 460 * detune, fEnd: 920 * detune, dur: 0.13, vol: 0.10 });
          nadaImut(ctx, { t: now + 0.09, type: "sine", fStart: 1174 * detune, fEnd: 1318 * detune, dur: 0.12, vol: 0.05 });
        } else {
          // 5. Melodi Pentatonik Naik saat diusap terus
          const f1 = pentatonik[webbelRubScaleStep % pentatonik.length];
          const f2 = pentatonik[(webbelRubScaleStep + 2) % pentatonik.length];
          webbelRubScaleStep++;
          nadaImut(ctx, { t: now, type: "sine", fStart: f1, fEnd: f1 * 1.04, dur: 0.09, vol: 0.10 });
          nadaImut(ctx, { t: now + 0.075, type: "sine", fStart: f2, fEnd: f2 * 1.08, dur: 0.14, vol: 0.095 });
        }
      } else if (kategori === "tail") {
        const preset = pilihVariasiTanpaUlang("tail", 4);
        if (preset === 0) {
          // 1. Tsundere "Hmph!" (nada turun menggemaskan)
          nadaImut(ctx, { t: now, type: "triangle", fStart: 560 * detune, fEnd: 460 * detune, dur: 0.08, vol: 0.11 });
          nadaImut(ctx, { t: now + 0.085, type: "triangle", fStart: 440 * detune, fEnd: 310 * detune, dur: 0.14, vol: 0.11 });
        } else if (preset === 1) {
          // 2. Surprised Panda Yip!
          nadaImut(ctx, { t: now, type: "sine", fStart: 430 * detune, fEnd: 820 * detune, dur: 0.09, vol: 0.11 });
          nadaImut(ctx, { t: now + 0.08, type: "triangle", fStart: 640 * detune, fEnd: 470 * detune, dur: 0.11, vol: 0.09 });
        } else if (preset === 2) {
          // 3. Dual Pouty Boop
          nadaImut(ctx, { t: now, type: "triangle", fStart: 490 * detune, fEnd: 390 * detune, dur: 0.09, vol: 0.11 });
          nadaImut(ctx, { t: now + 0.10, type: "triangle", fStart: 410 * detune, fEnd: 320 * detune, dur: 0.12, vol: 0.10 });
        } else {
          // 4. Tail Swish Trill
          nadaImut(ctx, { t: now, type: "sine", fStart: 520 * detune, fEnd: 660 * detune, dur: 0.07, vol: 0.10 });
          nadaImut(ctx, { t: now + 0.07, type: "triangle", fStart: 580 * detune, fEnd: 340 * detune, dur: 0.15, vol: 0.10 });
        }
      } else if (kategori === "greet") {
        const preset = pilihVariasiTanpaUlang("greet", 3);
        const melodi = preset === 0
          ? [523.25, 659.25, 783.99, 1046.5]
          : preset === 1
            ? [587.33, 739.99, 880.0, 1174.66]
            : [523.25, 783.99, 659.25, 1046.5];
        melodi.forEach((freq, i) => {
          nadaImut(ctx, {
            t: now + i * 0.075,
            type: i === melodi.length - 1 ? "triangle" : "sine",
            fStart: freq * detune,
            fEnd: freq * detune * 1.03,
            dur: i === melodi.length - 1 ? 0.22 : 0.11,
            vol: 0.09
          });
        });
      }
    }

    function toggleSoundWebbel() {
      webbelSoundEnabled = !webbelSoundEnabled;
      const btn = document.getElementById("webbel-sound-btn");
      if (btn) {
        btn.textContent = webbelSoundEnabled ? "🔊" : "🔇";
        btn.title = webbelSoundEnabled ? "Suara Aktif (Ketuk untuk Bisu)" : "Suara Bisu (Ketuk untuk Aktifkan)";
      }
      if (webbelSoundEnabled) {
        playCuteSoundWebbel("belly");
      }
    }

    function spawnParticleWebbel(clientX, clientY, emojiList) {
      const now = performance.now();
      if (now - webbelLastParticleAt < 140) return;
      webbelLastParticleAt = now;

      const stage = document.getElementById("webbel-sb-stage");
      const layer = document.getElementById("webbel-sb-particles");
      if (!stage || !layer) return;

      const rect = stage.getBoundingClientRect();
      const x = (typeof clientX === "number" ? clientX - rect.left : rect.width * 0.5) + (Math.random() * 24 - 12);
      const y = (typeof clientY === "number" ? clientY - rect.top : rect.height * 0.45) + (Math.random() * 14 - 7);

      const el = document.createElement("span");
      el.className = "webbel-sb-particle";
      el.textContent = emojiList[Math.floor(Math.random() * emojiList.length)];
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      layer.appendChild(el);
      el.addEventListener("animationend", () => el.remove(), { once: true });
    }

    function buatMiniAvatarWebbelSVG() {
      return `
        <svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <circle cx="60" cy="62" r="54" fill="#FFF7ED"/>
          <!-- Telinga -->
          <path d="M16 44 L14 14 L44 26 Z" fill="#34100c" stroke="#34100c" stroke-width="4" stroke-linejoin="round"/>
          <path d="M21 38 L20 20 L38 28 Z" fill="#f6f4f0"/>
          <path d="M104 44 L106 14 L76 26 Z" fill="#34100c" stroke="#34100c" stroke-width="4" stroke-linejoin="round"/>
          <path d="M99 38 L100 20 L82 28 Z" fill="#f6f4f0"/>
          <!-- Kepala Oranye Red Panda -->
          <path d="M14 66 C12 40 32 22 60 22 C88 22 108 40 106 66 C112 72 108 82 100 84 C94 100 78 106 60 106 C42 106 26 100 20 84 C12 82 8 72 14 66 Z" fill="#f7660b" stroke="#34100c" stroke-width="4.5" stroke-linejoin="round"/>
          <!-- Alis Putih -->
          <ellipse cx="42" cy="44" rx="10" ry="5.5" transform="rotate(-14 42 44)" fill="#f6f4f0"/>
          <ellipse cx="78" cy="44" rx="10" ry="5.5" transform="rotate(14 78 44)" fill="#f6f4f0"/>
          <!-- Pipi & Moncong Putih -->
          <path d="M24 72 C24 60 36 58 44 66 C48 60 72 60 76 66 C84 58 96 60 96 72 C96 90 80 101 60 101 C40 101 24 90 24 72 Z" fill="#f6f4f0"/>
          <!-- Garis Pipi Oranye -->
          <path d="M31 68 C29 78 33 88 40 93" stroke="#843216" stroke-width="5" stroke-linecap="round" fill="none"/>
          <path d="M89 68 C91 78 87 88 80 93" stroke="#843216" stroke-width="5" stroke-linecap="round" fill="none"/>
          <!-- Mata Ceria -->
          <circle cx="42" cy="64" r="8.5" fill="#34100c"/>
          <circle cx="39.5" cy="61.5" r="3" fill="#f6f4f0"/>
          <circle cx="78" cy="64" r="8.5" fill="#34100c"/>
          <circle cx="75.5" cy="61.5" r="3" fill="#f6f4f0"/>
          <!-- Hidung & Senyum -->
          <ellipse cx="60" cy="73" rx="5.5" ry="3.8" fill="#34100c"/>
          <path d="M51 81 Q60 89 69 81" stroke="#34100c" stroke-width="3.6" stroke-linecap="round" fill="none"/>
          <!-- Syal Biru Mini -->
          <path d="M34 103 Q60 112 86 103 L82 114 Q60 120 38 114 Z" fill="#1D63DC" stroke="#34100c" stroke-width="3.5" stroke-linejoin="round"/>
          <circle cx="60" cy="112" r="6" fill="#FACC15" stroke="#34100c" stroke-width="3"/>
        </svg>
      `;
    }

    function pasangAvatarTutorWebbel() {
      const fabSlot = document.getElementById("webbel-fab-avatar");
      if (fabSlot) fabSlot.innerHTML = buatMiniAvatarWebbelSVG();

      const tutorHeaderBrand = document.querySelector("#tutor-card .companion-header.tutor-hdr span");
      if (tutorHeaderBrand && !tutorHeaderBrand.dataset.webbelAvatarReady) {
        tutorHeaderBrand.dataset.webbelAvatarReady = "1";
        tutorHeaderBrand.className = "tutor-hdr-brand";
        tutorHeaderBrand.innerHTML = `<span class="webbel-mini-avatar">${buatMiniAvatarWebbelSVG()}</span><span>Tanya Tutor Materi Ini</span>`;
      }

      const chatBox = document.getElementById("tutor-chat-box");
      if (!chatBox) return;

      const bungkusPesanAI = (msgEl) => {
        if (!msgEl || msgEl.parentElement?.classList.contains("tutor-msg-ai-row")) return;
        const row = document.createElement("div");
        row.className = "tutor-msg-ai-row";
        row.innerHTML = `<span class="webbel-mini-avatar" title="Tutor Webbel">${buatMiniAvatarWebbelSVG()}</span>`;
        msgEl.parentNode.insertBefore(row, msgEl);
        row.appendChild(msgEl);
      };

      chatBox.querySelectorAll(".tutor-msg.ai").forEach(bungkusPesanAI);

      const observer = new MutationObserver((mutations) => {
        mutations.forEach((m) => {
          m.addedNodes.forEach((node) => {
            if (node.nodeType === 1 && node.classList?.contains("tutor-msg") && node.classList.contains("ai")) {
              bungkusPesanAI(node);
            }
          });
        });
      });
      observer.observe(chatBox, { childList: true });
    }

    function siapkanInlineSVGWebbel() {
      const mount = document.getElementById("webbel-mascot-stage-mount");
      const tpl = document.getElementById("webbel-inline-svg-template");
      if (!mount || !tpl) return null;

      mount.innerHTML = "";
      mount.appendChild(tpl.content.cloneNode(true));
      const svg = mount.querySelector("svg");
      if (!svg) return null;

      setEkspresiWebbel("wajah-idle");
      aturRiggingWebbel();
      pasangInteraksiWebbel(svg);
      return svg;
    }

    function setEkspresiWebbel(namaEkspresi) {
      WEBBEL_EXPRESSIONS.forEach((id) => {
        const el = document.getElementById(id);
        if (el) {
          el.style.display = id === namaEkspresi ? "inline" : "none";
        }
      });
    }

    function setMoodBadgeWebbel(teks) {
      const badge = document.getElementById("webbel-mood-badge");
      if (!badge) return;
      badge.textContent = teks;
      badge.classList.remove("sb-pop");
      void badge.offsetWidth;
      badge.classList.add("sb-pop");
    }

    // Sistem Rigging Deterministik berbasis Transform SVG Murni (Anti-Drift / Anti-Tenggelam)
    const WEBBEL_RIG_DEF = {
      ekor: { selector: "#webbel-ekor", cx: 194, cy: 326 },
      lenganKiri: { selector: "#webbel-lengan-kiri", cx: 76, cy: 224 },
      lenganKanan: { selector: "#webbel-lengan-kanan", cx: 186, cy: 226 },
      lonceng: { selector: "#webbel-lonceng", cx: 130, cy: 206 },
      tas: { selector: "#webbel-tas", cx: 80, cy: 216 },
      kepala: { selector: "#webbel-kepala-group", cx: 134, cy: 198 },
      badan: { selector: "#webbel-badan", cx: 126, cy: 398 },
      syal: { selector: "#webbel-syal", cx: 130, cy: 208 }
    };

    const webbelPose = {
      ekor: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
      lenganKiri: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
      lenganKanan: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
      lonceng: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
      tas: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
      kepala: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
      badan: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 },
      syal: { x: 0, y: 0, rot: 0, sx: 1, sy: 1 }
    };

    function renderWebbelRig() {
      const svg = document.getElementById("webbel-mascot-svg");
      if (!svg) return;
      for (const key in WEBBEL_RIG_DEF) {
        const def = WEBBEL_RIG_DEF[key];
        const p = webbelPose[key];
        const el = svg.querySelector(def.selector);
        if (!el) continue;
        const tx = (def.cx + p.x).toFixed(3);
        const ty = (def.cy + p.y).toFixed(3);
        const rot = p.rot.toFixed(3);
        const sx = p.sx.toFixed(4);
        const sy = p.sy.toFixed(4);
        el.setAttribute(
          "transform",
          `translate(${tx} ${ty}) rotate(${rot}) scale(${sx} ${sy}) translate(${-def.cx} ${-def.cy})`
        );
      }
    }

    function aturRiggingWebbel() {
      for (const key in webbelPose) {
        const p = webbelPose[key];
        p.x = 0;
        p.y = 0;
        p.rot = 0;
        p.sx = 1;
        p.sy = 1;
        const def = WEBBEL_RIG_DEF[key];
        const el = document.querySelector(def.selector);
        if (el) {
          el.style.transform = "";
        }
      }
      renderWebbelRig();
    }

    function hentikanAnimasiWebbel() {
      clearTimeout(webbelResetTimer);
      clearTimeout(webbelBellyHoldTimer);
      if (webbelIdleTimeline) {
        webbelIdleTimeline.kill();
        webbelIdleTimeline = null;
      }
      if (webbelActiveTween) {
        webbelActiveTween.kill();
        webbelActiveTween = null;
      }
      if (window.gsap) {
        gsap.killTweensOf([
          webbelPose.ekor,
          webbelPose.badan,
          webbelPose.lenganKiri,
          webbelPose.lenganKanan,
          webbelPose.tas,
          webbelPose.syal,
          webbelPose.lonceng,
          webbelPose.kepala
        ]);
      }
    }

    // STATE 1B: LOOP IDLE SANTAI
    function jalankanIdleWebbel() {
      hentikanAnimasiWebbel();
      webbelStateSaatIni = "idle";
      setEkspresiWebbel("wajah-idle");
      setMoodBadgeWebbel("🐾 Santai • Siap menemani belajarmu");

      if (!window.gsap) {
        aturRiggingWebbel();
        return;
      }

      gsap.to(Object.values(webbelPose), {
        x: 0,
        y: 0,
        rot: 0,
        sx: 1,
        sy: 1,
        duration: 0.3,
        ease: "power2.out",
        onUpdate: renderWebbelRig
      });

      webbelIdleTimeline = gsap.timeline({
        repeat: -1,
        yoyo: true,
        delay: 0.12,
        onUpdate: renderWebbelRig
      });
      webbelIdleTimeline
        .to(webbelPose.badan, { sy: 1.022, sx: 0.99, duration: 1.6, ease: "sine.inOut" }, 0)
        .to(webbelPose.kepala, { y: -3.5, rot: 2.2, duration: 1.6, ease: "sine.inOut" }, 0)
        .to(webbelPose.syal, { y: -2.2, duration: 1.6, ease: "sine.inOut" }, 0)
        .to(webbelPose.lonceng, { y: -2.2, rot: -5, duration: 1.6, ease: "sine.inOut" }, 0)
        .to(webbelPose.lenganKiri, { rot: 4.5, duration: 1.6, ease: "sine.inOut" }, 0)
        .to(webbelPose.lenganKanan, { rot: -4.5, duration: 1.6, ease: "sine.inOut" }, 0)
        .to(webbelPose.tas, { rot: 2, y: -1.8, duration: 1.6, ease: "sine.inOut" }, 0)
        .to(webbelPose.ekor, { rot: 6, duration: 1.8, ease: "sine.inOut" }, 0);
    }

    // STATE 1A: ALUR SAPAAN AWAL KE IDLE (Tangan kiri melambai rapi dari bahu!)
    function jalankanSapaanAwalWebbel() {
      hentikanAnimasiWebbel();
      aturRiggingWebbel();
      webbelStateSaatIni = "hype";
      setEkspresiWebbel("wajah-hype");
      setMoodBadgeWebbel("✨ Yeay! Halo, semangat belajar ya!");
      playCuteSoundWebbel("greet");

      if (!window.gsap) return;
      webbelActiveTween = gsap.timeline({
        onUpdate: renderWebbelRig,
        onComplete: () => jalankanIdleWebbel()
      });

      webbelActiveTween
        .to(webbelPose.kepala, { y: -5, rot: -3.5, duration: 0.25, ease: "power2.out" }, 0)
        .to(webbelPose.lenganKiri, { rot: 118, duration: 0.30, ease: "back.out(1.6)" }, 0)
        .to(webbelPose.lenganKiri, { rot: 94, duration: 0.18, yoyo: true, repeat: 5, ease: "sine.inOut" }, 0.30)
        .to(webbelPose.ekor, { rot: 10, duration: 0.24, yoyo: true, repeat: 5, ease: "sine.inOut" }, 0.1)
        .to(webbelPose.lonceng, { rot: 14, duration: 0.16, yoyo: true, repeat: 6, ease: "sine.inOut" }, 0.2)
        .to(webbelPose.tas, { rot: -4, duration: 0.22, yoyo: true, repeat: 4, ease: "sine.inOut" }, 0.2)
        .to(webbelPose.lenganKiri, { rot: 0, duration: 0.34, ease: "power2.inOut" }, 1.42)
        .to(webbelPose.kepala, { y: 0, rot: 0, duration: 0.3, ease: "power2.out" }, 1.42);
    }

    // STATE 2: KETUK / TINJU KEPALA (SQUASH & ELASTIC BOUNCE — ANTI TENGGELAM SAAT SPAM TAP)
    function picuBonkKepalaWebbel(clientX, clientY) {
      hentikanAnimasiWebbel();
      webbelStateSaatIni = "pusing";
      setEkspresiWebbel("wajah-pusing");
      setMoodBadgeWebbel("💫 Aduh! Kepalaku membal kayak mochi~");
      playCuteSoundWebbel("head");
      spawnParticleWebbel(clientX, clientY, ["💫", "✨", "🌀"]);
      if (navigator.vibrate) navigator.vibrate([35, 30, 50]);

      if (window.gsap) {
        webbelPose.lenganKiri.x = 0;
        webbelPose.lenganKiri.y = 0;
        webbelPose.lenganKiri.rot = 0;
        webbelPose.lenganKanan.x = 0;
        webbelPose.lenganKanan.y = 0;
        webbelPose.lenganKanan.rot = 0;
        renderWebbelRig();

        const arahMiring = Math.random() > 0.5 ? -4.5 : 4.5;
        webbelActiveTween = gsap.timeline({
          onUpdate: renderWebbelRig
        });
        webbelActiveTween
          .to(webbelPose.kepala, {
            x: 0,
            y: 11,
            rot: arahMiring,
            sx: 1.13,
            sy: 0.81,
            duration: 0.10,
            ease: "power3.out"
          }, 0)
          .to(webbelPose.syal, {
            x: 0,
            y: 3.5,
            rot: arahMiring * 0.4,
            duration: 0.10,
            ease: "power3.out"
          }, 0)
          .to(webbelPose.badan, {
            sx: 1.028,
            sy: 0.974,
            duration: 0.10,
            ease: "power3.out"
          }, 0)
          .to(webbelPose.kepala, {
            x: 0,
            y: 0,
            rot: 0,
            sx: 1,
            sy: 1,
            duration: 0.82,
            ease: "elastic.out(1.25, 0.34)"
          }, 0.10)
          .to(webbelPose.syal, {
            x: 0,
            y: 0,
            rot: 0,
            duration: 0.72,
            ease: "elastic.out(1.1, 0.4)"
          }, 0.10)
          .to(webbelPose.badan, {
            sx: 1,
            sy: 1,
            duration: 0.65,
            ease: "elastic.out(1.1, 0.42)"
          }, 0.10)
          .to(webbelPose.lenganKiri, { rot: 16, duration: 0.14, yoyo: true, repeat: 1, ease: "power2.out" }, 0)
          .to(webbelPose.lenganKanan, { rot: -16, duration: 0.14, yoyo: true, repeat: 1, ease: "power2.out" }, 0)
          .to(webbelPose.lonceng, {
            y: 2,
            rot: 22,
            duration: 0.12,
            yoyo: true,
            repeat: 5,
            ease: "sine.inOut"
          }, 0.08)
          .to(webbelPose.lonceng, {
            y: 0,
            rot: 0,
            duration: 0.2,
            ease: "power2.out"
          }, 0.80)
          .to(webbelPose.tas, {
            rot: -6,
            duration: 0.15,
            yoyo: true,
            repeat: 4,
            ease: "sine.inOut"
          }, 0.08)
          .to(webbelPose.tas, {
            rot: 0,
            duration: 0.2,
            ease: "power2.out"
          }, 0.83);
      }

      webbelResetTimer = setTimeout(() => {
        jalankanIdleWebbel();
      }, 1600);
    }

    // STATE 3: USAP MEMUTAR DI PERUT
    function mulaiUsapPerutWebbel(clientX, clientY) {
      if (webbelIsRubbingBelly) return;
      hentikanAnimasiWebbel();
      webbelIsRubbingBelly = true;
      webbelStateSaatIni = "senang";
      setEkspresiWebbel("wajah-senang");
      setMoodBadgeWebbel("🥰 Hehe geli~ Enak banget diusap perutnya!");
      playCuteSoundWebbel("belly");
      spawnParticleWebbel(clientX, clientY, ["💛", "💖", "✨", "🥰"]);
      if (navigator.vibrate) navigator.vibrate(20);

      if (!window.gsap) return;
      gsap.to(webbelPose.kepala, { x: 0, y: 2.5, sx: 1, sy: 1, duration: 0.22, ease: "power2.out", onUpdate: renderWebbelRig });
      gsap.to(webbelPose.syal, { x: 0, y: 0, rot: 0, duration: 0.22, ease: "power2.out", onUpdate: renderWebbelRig });
      gsap.to(webbelPose.lenganKiri, { rot: 118, duration: 0.26, ease: "back.out(1.5)", onUpdate: renderWebbelRig });
      gsap.to(webbelPose.lenganKanan, { rot: -118, duration: 0.26, ease: "back.out(1.5)", onUpdate: renderWebbelRig });

      webbelActiveTween = gsap.timeline({
        repeat: -1,
        yoyo: true,
        onUpdate: renderWebbelRig
      });
      webbelActiveTween
        .to(webbelPose.badan, { sx: 1.045, sy: 0.965, duration: 0.24, ease: "sine.inOut" }, 0)
        .to(webbelPose.kepala, { rot: 4, y: 2.5, duration: 0.24, ease: "sine.inOut" }, 0)
        .to(webbelPose.lonceng, { rot: 14, duration: 0.18, ease: "sine.inOut" }, 0)
        .to(webbelPose.tas, { rot: 5, duration: 0.22, ease: "sine.inOut" }, 0)
        .to(webbelPose.ekor, { rot: 14, duration: 0.22, ease: "sine.inOut" }, 0);
    }

    function akhiriUsapPerutWebbel() {
      clearTimeout(webbelBellyHoldTimer);
      webbelBellySwipeDist = 0;
      webbelLastRubSoundDist = 0;
      webbelLastPointer = null;
      if (!webbelIsRubbingBelly) return;
      webbelIsRubbingBelly = false;
      jalankanIdleWebbel();
    }

    // STATE 4: SENTUH EKOR
    function picuSentuhEkorWebbel(clientX, clientY) {
      hentikanAnimasiWebbel();
      webbelStateSaatIni = "kesal";
      setEkspresiWebbel("wajah-kesal");
      setMoodBadgeWebbel("😤 Hmph! Jangan pegang-pegang ekorku!");
      playCuteSoundWebbel("tail");
      spawnParticleWebbel(clientX, clientY, ["💢", "😤", "⚡"]);
      if (navigator.vibrate) navigator.vibrate([45, 25, 45]);

      if (window.gsap) {
        webbelPose.lenganKiri.rot = 0;
        webbelPose.lenganKiri.x = 0;
        webbelPose.lenganKiri.y = 0;
        webbelPose.lenganKanan.rot = 0;
        webbelPose.lenganKanan.x = 0;
        webbelPose.lenganKanan.y = 0;
        renderWebbelRig();

        webbelActiveTween = gsap.timeline({
          onUpdate: renderWebbelRig
        });
        webbelActiveTween
          .to(webbelPose.kepala, { x: 0, sx: 1, sy: 1, rot: -6, y: 2, duration: 0.22, ease: "power2.out" }, 0)
          .to(webbelPose.ekor, { rot: -14, duration: 0.11, ease: "power2.out" }, 0)
          .to(webbelPose.ekor, { rot: 16, duration: 0.13, yoyo: true, repeat: 6, ease: "sine.inOut" }, 0.11)
          .to(webbelPose.ekor, { rot: 0, duration: 0.22, ease: "power2.out" }, 0.92)
          .to(webbelPose.kepala, { rot: 0, y: 0, duration: 0.28, ease: "power2.out" }, 1.0);
      }

      webbelResetTimer = setTimeout(() => {
        jalankanIdleWebbel();
      }, 1500);
    }

    function pasangInteraksiWebbel(svg) {
      const kepala = svg.querySelector("#webbel-kepala-group");
      const badan = svg.querySelector("#webbel-badan");
      const tas = svg.querySelector("#webbel-tas");
      const ekor = svg.querySelector("#webbel-ekor");
      const hitPerut = svg.querySelector("#webbel-hit-perut");

      if (kepala) {
        kepala.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          akhiriUsapPerutWebbel();
          picuBonkKepalaWebbel(e.clientX, e.clientY);
        });
      }

      if (ekor) {
        ekor.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          akhiriUsapPerutWebbel();
          picuSentuhEkorWebbel(e.clientX, e.clientY);
        });
      }

      const areaPerut = [hitPerut, badan, tas].filter(Boolean);
      areaPerut.forEach((el) => {
        el.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          try { el.setPointerCapture(e.pointerId); } catch {}
          webbelBellySwipeDist = 0;
          webbelLastRubSoundDist = 0;
          webbelLastPointer = { x: e.clientX, y: e.clientY };

          clearTimeout(webbelBellyHoldTimer);
          webbelBellyHoldTimer = setTimeout(() => {
            if (webbelLastPointer && !webbelIsRubbingBelly) {
              mulaiUsapPerutWebbel(webbelLastPointer.x, webbelLastPointer.y);
            }
          }, 170);
        });

        el.addEventListener("pointermove", (e) => {
          if (!webbelLastPointer) return;
          const dx = e.clientX - webbelLastPointer.x;
          const dy = e.clientY - webbelLastPointer.y;
          const stepDist = Math.hypot(dx, dy);
          webbelBellySwipeDist += stepDist;
          webbelLastRubSoundDist += stepDist;
          webbelLastPointer = { x: e.clientX, y: e.clientY };

          if (webbelBellySwipeDist >= 14 && !webbelIsRubbingBelly) {
            clearTimeout(webbelBellyHoldTimer);
            mulaiUsapPerutWebbel(e.clientX, e.clientY);
          } else if (webbelIsRubbingBelly && stepDist > 2.5) {
            spawnParticleWebbel(e.clientX, e.clientY, ["💛", "💖", "✨", "🐾"]);
            if (webbelLastRubSoundDist >= 155) {
              webbelLastRubSoundDist = 0;
              playCuteSoundWebbel("belly");
            }
          }
        });

        el.addEventListener("pointerup", akhiriUsapPerutWebbel);
        el.addEventListener("pointercancel", akhiriUsapPerutWebbel);
        el.addEventListener("lostpointercapture", akhiriUsapPerutWebbel);
      });

      window.addEventListener("pointerup", akhiriUsapPerutWebbel);
      window.addEventListener("pointercancel", akhiriUsapPerutWebbel);
    }

    function bukaStressBallWebbel() {
      const overlay = document.getElementById("webbel-stressball-overlay");
      if (!overlay) return;
      if (!document.getElementById("webbel-mascot-svg")) {
        siapkanInlineSVGWebbel();
      }
      overlay.classList.remove("hidden");
      // Pastikan SVG sudah terlihat di viewport sebelum mengunci titik engsel (svgOrigin)
      requestAnimationFrame(() => {
        aturRiggingWebbel();
        jalankanSapaanAwalWebbel();
      });
    }

    function tutupStressBallWebbel() {
      const overlay = document.getElementById("webbel-stressball-overlay");
      if (!overlay) return;
      akhiriUsapPerutWebbel();
      hentikanAnimasiWebbel();
      overlay.classList.add("hidden");
    }

    if (typeof toggleExpandTutor === "function") {
      const _asliToggleExpandTutor = toggleExpandTutor;
      toggleExpandTutor = function(forceState = null) {
        _asliToggleExpandTutor(forceState);
        document.body.classList.toggle("tutor-is-expanded", Boolean(tutorSedangDiperbesar));
      };
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const sbOverlay = document.getElementById("webbel-stressball-overlay");
        if (sbOverlay && !sbOverlay.classList.contains("hidden")) {
          tutupStressBallWebbel();
        }
      }
    });

    window.addEventListener("DOMContentLoaded", () => {
      pasangAvatarTutorWebbel();
      siapkanInlineSVGWebbel();
    });