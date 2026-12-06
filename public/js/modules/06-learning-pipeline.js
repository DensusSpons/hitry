// =========================================================
// PIPELINE UTAMA: PROSES MATERI, VISUAL INTERAKTIF & SOAL TERARAH
// =========================================================

/**
 * Membersihkan kebocoran tag internal (seperti "===BIDANG=== Kimia")
 * dari judul maupun nama mata pelajaran sebelum dirender ke UI atau minigame.
 */
function sanitasiMetadataMateri(data) {
  if (!data || typeof data !== "object") return data;

  let judulAsli = String(data.judul || data.title || "Materi Pembelajaran").trim();
  let bidangAsli = String(data.bidang || data.subject || "").trim();

  // Deteksi pola kebocoran "Judul Materi ===BIDANG=== NamaMapel"
  const matchBidang = judulAsli.match(/={2,}\s*BIDANG\s*={2,}\s*(.+)$/i);
  if (matchBidang) {
    if (!bidangAsli || /^umum$/i.test(bidangAsli)) {
      bidangAsli = matchBidang[1].trim();
    }
    judulAsli = judulAsli.replace(/={2,}\s*BIDANG\s*={2,}[\s\S]*$/i, "").trim();
  }

  // Bersihkan sisa marker ===...=== lainnya jika masih menempel
  judulAsli = judulAsli
    .replace(/={2,}[A-Z_]+={2,}/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  bidangAsli = bidangAsli
    .replace(/={2,}[A-Z_]+={2,}/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  data.judul = judulAsli || "Materi Pembelajaran";
  data.title = data.judul;
  data.bidang = bidangAsli || "Umum";
  data.subject = data.bidang;

  if (Array.isArray(data.bab_materi)) {
    data.bab_materi = data.bab_materi.map((bab, idx) => ({
      ...bab,
      subjudul: String(bab?.subjudul || `Sub-Bab ${idx + 1}`)
        .replace(/={2,}\s*BIDANG\s*={2,}[\s\S]*$/i, "")
        .replace(/={2,}[A-Z_]+={2,}/g, " ")
        .trim()
    }));
  }

  return data;
}

/**
 * Jaring pengaman agar tab Video Terkait, Rumus Utama, dan Ringkasan
 * tidak pernah tampil kosong meskipun AI mengalami fallback/timeout parsial.
 */
function lengkapiKontenMinimalMateri(dataMateri) {
  if (!dataMateri || typeof dataMateri !== "object") return dataMateri;
  sanitasiMetadataMateri(dataMateri);

  const judul = dataMateri.judul || "Materi Pelajaran";
  const bidang = dataMateri.bidang && dataMateri.bidang !== "Umum" ? dataMateri.bidang : "";

  if (!dataMateri.ringkasan_eksekutif || String(dataMateri.ringkasan_eksekutif).trim().length < 20) {
    dataMateri.ringkasan_eksekutif = `Pembahasan komprehensif mengenai **${judul}**${bidang ? ` (${bidang})` : ""} yang disusun secara runtut mulai dari konsep dasar, rumus utama, contoh penerapan, hingga latihan soal terarah.`;
  }

  if ((!Array.isArray(dataMateri.rumus_utama) || dataMateri.rumus_utama.length === 0) && typeof ekstrakRumusCadanganDariBab === "function") {
    dataMateri.rumus_utama = ekstrakRumusCadanganDariBab(dataMateri.bab_materi || []);
  }

  // Pastikan tab Video Terkait selalu memiliki minimal 3 rekomendasi pencarian terarah
  if (!Array.isArray(dataMateri.referensi_youtube) || dataMateri.referensi_youtube.length === 0) {
    const daftarVideo = [
      {
        judul_topik: `Konsep Dasar & Penjelasan Lengkap ${judul}`,
        fokus_belajar: `Memahami fondasi konsep, definisi kunci, dan prinsip utama ${judul}`,
        kata_kunci_youtube: `${judul} ${bidang} materi lengkap sma`.trim()
      }
    ];

    const subbabList = Array.isArray(dataMateri.bab_materi) ? dataMateri.bab_materi : [];
    subbabList.slice(0, 2).forEach((bab) => {
      if (bab && bab.subjudul) {
        daftarVideo.push({
          judul_topik: `Pendalaman: ${bab.subjudul}`,
          fokus_belajar: `Pembahasan detail dan penerapan ${bab.subjudul}`,
          kata_kunci_youtube: `${bab.subjudul} ${bidang}`.trim()
        });
      }
    });

    daftarVideo.push({
      judul_topik: `Contoh Soal & Pembahasan ${judul} (UTBK / Ujian SMA)`,
      fokus_belajar: `Strategi cepat mengerjakan variasi soal ${judul} beserta trik anti-jebakan`,
      kata_kunci_youtube: `contoh soal dan pembahasan ${judul} ${bidang}`.trim()
    });

    dataMateri.referensi_youtube = daftarVideo;
  }

  return dataMateri;
}

/**
 * Menghubungkan frontend ke Webbel Dual-Architecture Content Engine v4.0
 * pada endpoint POST /api/generate dengan batas waktu terkontrol agar tidak menggantung.
 */
async function panggilWebbelEngineV4(payload, timeoutMs = 75000) {
  const baseUrl =
    typeof getGatewayBaseUrl === "function"
      ? getGatewayBaseUrl()
      : String(LITELLM_BASE || "").replace(/\/+$/, "");

  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);

  let res;
  try {
    res = await fetch(`${baseUrl}/api/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${LITELLM_KEY}`
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
  } catch (err) {
    clearTimeout(timerId);
    if (err?.name === "AbortError") {
      const timeoutErr = new Error(`Waktu tunggu /api/generate habis (${Math.round(timeoutMs / 1000)} detik).`);
      timeoutErr.status = 504;
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timerId);
  }

  const rawText = await res.text();
  let data = {};
  try {
    data = rawText ? JSON.parse(rawText) : {};
  } catch {
    data = {};
  }

  if (!res.ok) {
    const errMsg = data.message || data.error?.message || `HTTP ${res.status}`;
    const err = new Error(errMsg);
    err.status = res.status;
    throw err;
  }

  return data;
}

/**
 * Pipeline Terstruktur (/v1/chat/completions)
 * Menghasilkan materi lengkap dengan minimal 4–7 sub-bab mendalam, rumus, dan video.
 */
async function prosesSatuChunkMateri(teksChunk, indeksChunk, totalChunk, arahanPengguna = "", daftarSubbabSudahAda = []) {
  const infoBagian = totalChunk > 1 ? ` (Bagian ${indeksChunk + 1} dari ${totalChunk})` : "";
  const blokArahan = arahanPengguna
    ? `\nArahan Penyajian dari Siswa (ikuti gaya penyajian ini saat menjelaskan materi):\n"${arahanPengguna}"\n`
    : "";
  const blokAntiUlangChunk = daftarSubbabSudahAda.length > 0
    ? `\nPERHATIAN — SUB-BAB BERIKUT SUDAH DIJELASKAN PADA BAGIAN SEBELUMNYA:\n${daftarSubbabSudahAda.map((j, i) => `${i + 1}. ${j}`).join("\n")}\nDILARANG keras membuat ulang atau mengulang penjelasan sub-bab di atas! Lanjutkan HANYA untuk topik/sub-bab baru yang belum dibahas.\n`
    : "";

  const promptMateri = `Kamu adalah guru pendamping belajar siswa SMA/UTBK terbaik di Indonesia.
Tugasmu: mengolah Teks Materi / Topik Sumber${infoBagian} di bawah ini menjadi catatan belajar yang SANGAT MENDALAM, LENGKAP, TERSTRUKTUR, dan MUDAH DIPAHAMI.${blokArahan}${blokAntiUlangChunk}

ATURAN MUTLAK (WAJIB DIPATUHI):
1. **KEDALAMAN & KELENGKAPAN SUB-BAB**:
   - Pecah topik menjadi **4 hingga 7 sub-bab komprehensif** yang runtut dari konsep dasar, klasifikasi/jenis, penurunan & variasi rumus, hingga penerapan soal!
   - DILARANG menulis sub-bab pendek 1–2 kalimat! Setiap sub-bab WAJIB berisi penjelasan konsep mendalam (minimal 2 paragraf + poin-poin rinci + contoh soal/penerapan konkret).
2. **KHUSUS MATERI EKSAKTA / HITUNGAN (Matematika, Fisika, Kimia, Statistika, Ekonomi Kuantitatif)**:
   - Cantumkan **5–8 rumus lengkap** (rumus pokok, rumus turunan, variasi kasus seperti larutan elektrolit vs non-elektrolit, faktor van 't Hoff $i$, dsb.) di bagian ===RUMUS_UTAMA=== maupun di dalam sub-bab!
   - Gunakan sintaks LaTeX bersih (\`$$...$$\` untuk rumus blok dan \`$...$\` untuk simbol inline).
3. **ANTI-PENGULANGAN**: Jelaskan setiap sub-bab HANYA SATU KALI secara tuntas. Jangan membuat sub-bab "Kesimpulan/Penutup".
4. **BAHASA 100% INDONESIA & FORMAT PERSIS**: Langsung mulai output dari baris ===JUDUL=== tanpa catatan berpikir. Jangan pernah menulis ===BIDANG=== di dalam teks judul.

Teks Materi / Topik Sumber${infoBagian}:
"""
${teksChunk}
"""

Ikuti susunan keluaran ini secara persis:

===JUDUL===
Tulis satu baris judul materi yang bersih, jelas, dan spesifik (tanpa teks ===BIDANG===)

===MAPEL===
Tulis satu nama mata pelajaran (contoh: Kimia, Fisika, Matematika, Biologi, Ekonomi, Sejarah)

===RINGKASAN===
Tulis 3 sampai 4 kalimat ringkasan inti materi agar siswa langsung paham gambaran besarnya.

===RUMUS_UTAMA===
(Jika materi memiliki rumus/persamaan, wajib isi 4–8 blok rumus lengkap dipisah tanda ---. Jika murni non-eksakta tanpa rumus sama sekali, tulis: TIDAK_ADA)

### Nama Rumus 1
- **Rumus Utama**: $$tulis_rumus_latex_utama_disini$$
- **Rumus Turunan**: $$tulis_rumus_turunan_atau_variasi_disini$$
- **Simbol**: $x$ = arti simbol pertama; $y$ = arti simbol kedua
- **Kapan Dipakai**: Penjelasan singkat kapan rumus ini digunakan

---

### Nama Rumus 2
- **Rumus Utama**: $$tulis_rumus_latex_kedua_disini$$
- **Rumus Turunan**: $$tulis_variasi_jika_ada$$
- **Simbol**: $a$ = arti simbol; $b$ = arti simbol
- **Kapan Dipakai**: Penjelasan singkat kapan rumus ini digunakan

===ISTILAH_KUNCI===
- **Nama Istilah 1**: Pengertian jelas dan spesifik
- **Nama Istilah 2**: Pengertian jelas dan spesifik
- **Nama Istilah 3**: Pengertian jelas dan spesifik

===MATERI_LENGKAP===
### 1. Nama Sub-Bab Pertama (Konsep Dasar & Klasifikasi)
Tulis penjelasan runtut minimal 2 paragraf yang mudah dipahami, diikuti poin-poin terstruktur:
- **Poin Utama A**: Penjelasan lengkap, jelas, dan langsung ke inti konsep.
- **Poin Utama B**: Penjelasan lengkap, jelas, dan langsung ke inti konsep.

> **Contoh:** Berikan contoh konkret lengkap dengan langkah penyelesaiannya.
> **Catatan Penting:** Tambahkan wawasan atau pendalaman konsep yang sering keluar saat ujian.

### 2. Nama Sub-Bab Kedua (Pendalaman & Variasi Kasus)
Uraikan sub-bab kedua secara mendalam dengan pola rapi yang sama.

### 3. Nama Sub-Bab Ketiga (Penerapan & Analisis Lanjutan)
Uraikan sub-bab ketiga secara mendalam dengan pola rapi yang sama.

### 4. Nama Sub-Bab Keempat (Studi Kasus & Perbandingan Konsep)
Uraikan sub-bab keempat secara mendalam hingga seluruh aspek topik tuntas dibahas.

===TIPS_CEPAT===
- **Judul Tip 1**: Cara mudah mengingat konsep atau membedakan istilah dalam materi ini.
- **Judul Tip 2**: Poin jebakan yang sering muncul di soal ulangan/UTBK dan cara menghindarinya.
- **Judul Tip 3**: Rumus cepat atau pola struktur utama yang wajib dihafal.

===VIDEO_YOUTUBE===
Judul Topik Video 1 | Fokus pembahasan yang perlu disimak | kata kunci pencarian youtube spesifik
Judul Topik Video 2 | Fokus pembahasan yang perlu disimak | kata kunci pencarian youtube spesifik
Judul Topik Video 3 | Fokus pembahasan yang perlu disimak | kata kunci pencarian youtube spesifik`;

  const raw = await panggilLiteLLM("tier-kompleks", [{ role: "user", content: promptMateri }], 0.25, false, 8192);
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
          setStepStatus(1, "active", `1. Membaca halaman PDF gambar (${selesaiHal}/${lampiranPdfGambarList.length})...`);
          return `[Halaman ${noHal}]\n${bersihkanNoiseDanTag(teksHal)}`;
        } catch (errVision) {
          if (window.Tesseract) {
            const ocrRes = await Tesseract.recognize(urlImg, "ind+eng");
            selesaiHal++;
            setStepStatus(1, "active", `1. Membaca halaman PDF gambar (${selesaiHal}/${lampiranPdfGambarList.length})...`);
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
    if (materiAkademikMurni.length < 15 && panjangKontenNyata < 15) {
      throw new Error("Isi materi terlalu singkat atau belum terbaca. Silakan ketik topik yang lebih jelas.");
    }

    const sumberTeksUtama = materiAkademikMurni.slice(0, 36000);

    // =========================================================================
    // JALUR UTAMA: WEBBEL DUAL-ARCHITECTURE ENGINE v4.0 (POST /api/generate)
    // =========================================================================
    setStepStatus(1, "done", "1. Materi & konteks berhasil dibaca");
    setStepStatus(2, "active", "2. Menyusun materi lengkap dari konsep dasar, diagram & rumus...");
    setStepStatus(3, "active", "3. Menyiapkan kuis HOTS & strategi W-Tips...");

    let gunakanFallbackTerstruktur = false;

    try {
      const masterPayloadV4 = await panggilWebbelEngineV4({
        material: materiAkademikMurni || teksInput,
        instruction: arahanPenyajianUser,
        quizCount: targetJumlahSoal,
        hasFile: adaFileLampiran
      }, 75000);

      if (masterPayloadV4 && Array.isArray(masterPayloadV4.learning_units) && masterPayloadV4.learning_units.length > 0) {
        masterPayloadV4.teks_sumber = sumberTeksUtama;
        sanitasiMetadataMateri(masterPayloadV4);
        setStepStatus(2, "done");
        setStepStatus(3, "done");
        sudahDidownload = false;
        simpanKeRiwayat(masterPayloadV4);
        simpanDraftAktif(masterPayloadV4);
        tampilkanRuangBelajar(masterPayloadV4);
        return;
      }

      // Payload kosong -> beralih ke pipeline terstruktur
      gunakanFallbackTerstruktur = true;
    } catch (errV4) {
      const status = Number(errV4?.status || 0);

      if (status === 401 || status === 403) {
        throw new Error("Kunci akses gateway tidak valid (HTTP " + status + "). Periksa konfigurasi LITELLM_KEY.");
      }

      // Baik HTTP 404, 500, 502, maupun timeout 504 -> langsung alihkan ke pipeline terstruktur penuh
      // agar pengguna tetap mendapatkan materi lengkap (bukan gagal/kosong).
      console.warn("Beralih otomatis ke pipeline terstruktur /v1/chat/completions:", errV4?.message);
      gunakanFallbackTerstruktur = true;
    }

    if (!gunakanFallbackTerstruktur) return;

    // =========================================================================
    // JALUR TERSTRUKTUR PENUH (/v1/chat/completions)
    // =========================================================================
    const chunks = pecahTeksJadiChunk(sumberTeksUtama, 14000);
    setStepStatus(1, "done", `1. Materi berhasil dibaca (${chunks.length} bagian)`);
    setStepStatus(2, "active", "2. Menyusun materi mendalam per sub-bab & rumus...");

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

    // Bersihkan judul dari ===BIDANG=== & pastikan video/rumus/ringkasan terisi lengkap
    lengkapiKontenMinimalMateri(dataMateri);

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
  sanitasiMetadataMateri(dataMateri);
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