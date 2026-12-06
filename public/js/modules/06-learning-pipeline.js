// =========================================================
// PIPELINE UTAMA: PROSES MATERI, VISUAL INTERAKTIF & SOAL TERARAH
// =========================================================

let isSedangMemprosesBelajar = false;

/**
 * Menghubungkan frontend langsung ke Webbel Dual-Architecture Content Engine v4.0
 * pada endpoint POST /api/generate di Cloudflare Worker.
 */
async function panggilWebbelEngineV4(payload, timeoutMs = 120000) {
  const baseUrl = LITELLM_BASE.replace(/\/$/, "");
  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${baseUrl}/api/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${LITELLM_KEY}`
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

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
  } finally {
    clearTimeout(timerId);
  }
}

/**
 * Pipeline Legacy (Fallback otomatis hanya jika server gateway tidak memiliki /api/generate -> HTTP 404/405)
 */
async function prosesSatuChunkMateri(teksChunk, indeksChunk, totalChunk, arahanPengguna = "", daftarSubbabSudahAda = []) {
  const infoBagian = totalChunk > 1 ? ` (Bagian ${indeksChunk + 1} dari ${totalChunk})` : "";
  const blokArahan = arahanPengguna
    ? `\nArahan Penyajian dari Siswa (ikuti gaya penyajian ini saat menjelaskan materi):\n"${arahanPengguna}"\n`
    : "";
  const blokAntiUlangChunk = daftarSubbabSudahAda.length > 0
    ? `\nPERHATIAN — SUB-BAB BERIKUT SUDAH DIJELASKAN PADA BAGIAN SEBELUMNYA:\n${daftarSubbabSudahAda.map((j, i) => `${i + 1}. ${j}`).join("\n")}\nDILARANG keras membuat ulang atau mengulang penjelasan sub-bab di atas! Lanjutkan HANYA untuk topik/sub-bab baru yang belum dibahas.\n`
    : "";

  const promptMateri = `Kamu adalah guru pendamping belajar siswa SMA di Indonesia (kurikulum Kemendikbud / UTBK-SNBT).
Tugasmu: mengolah Teks Materi Sumber${infoBagian} di bawah ini menjadi catatan belajar yang SANGAT TERSTRUKTUR, LENGKAP, dan MUDAH DIPAHAMI dari konsep dasar (Zero-to-Hero).${blokArahan}${blokAntiUlangChunk}

ATURAN WAJIB:
1. PRINSIP FONDASI (FIRST-PRINCIPLES): Mulai sub-bab awal dari komponen atau definisi dasar sebelum masuk ke proses lanjutan atau perhitungan.
2. KHUSUS MATERI EKSAKTA / HITUNGAN (Matematika, Fisika, Kimia, Statistika, Biologi Hitungan, Ekonomi Kuantitatif):
   - **PERBANYAK RUMUS STANDAR SMA INDONESIA**: Cantumkan SELURUH rumus pokok, rumus turunan, variasi kasus (data tunggal vs kelompok, keadaan awal vs akhir, dsb.), dan rumus cepat yang sesuai silabus SMA Indonesia / UTBK-SNBT (targetkan 5–10 rumus lengkap di bagian ===RUMUS_UTAMA=== dan di dalam sub-bab). Gunakan notasi baku Indonesia ($v_0, v_t, s$, dll.) dengan sintaks LaTeX bersih (\`$$...$$\` untuk rumus utama dan \`$...$\` untuk simbol di dalam kalimat).
   - **PENGERTIAN RINGKAS & JELAS**: Tulis pengertian singkat 1–2 kalimat yang langsung membuat siswa paham inti konsepnya, lalu fokuskan penjelasan pada rumus-rumus, asal-usul/logika rumus, arti tiap simbol, dan contoh penerapan langkah demi langkah.
3. ANTI-PENGULANGAN (MUNCUL SEKALI SAJA): Jelaskan setiap sub-bab, konsep, dan istilah HANYA SATU KALI secara tuntas dan padat makna. DILARANG membuat sub-bab "Kesimpulan/Penutup" di akhir materi karena ringkasan sudah ada di atas.
4. BAHASA 100% INDONESIA: Tulis seluruh penjelasan dalam Bahasa Indonesia yang jelas dan runtut.
5. DILARANG MENULIS MONOLOG / BAHASA INGGRIS: Langsung mulai jawabanmu persis dari baris ===JUDUL=== tanpa catatan berpikir.
6. FORMAT PENULISAN BERSIH: Gunakan pemisah ===NAMA_BAGIAN=== dan Markdown rapi (heading ###, bullet list -, dan blockquote >).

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
  if (isSedangMemprosesBelajar) return;

  const inputEl = document.getElementById("material-input");
  const teksInput = inputEl ? inputEl.value.trim() : "";
  const adaFileLampiran = Boolean(
    lampiranDokumenTeks ||
    (Array.isArray(lampiranPdfGambarList) && lampiranPdfGambarList.length > 0) ||
    lampiranGambarBase64
  );

  if (!teksInput && !adaFileLampiran) {
    alert("Masukkan teks materi, topik pelajaran, atau unggah file terlebih dahulu.");
    return;
  }

  isSedangMemprosesBelajar = true;
  const overlay = document.getElementById("loading-overlay");
  if (overlay) overlay.classList.remove("hidden");

  setStepStatus(1, "active", "1. Membaca isi dokumen materi...");
  setStepStatus(2, "", "2. Menyusun materi lengkap & simulasi visual...");
  setStepStatus(3, "", "3. Membuat soal latihan bertingkat (Mudah, Sedang, Sulit)...");

  try {
    const bagianDokumenAkademik = [];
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

    if (Array.isArray(lampiranPdfGambarList) && lampiranPdfGambarList.length > 0) {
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
    const panjangKontenNyata =
      (lampiranDokumenTeks ? lampiranDokumenTeks.length : 0) +
      ((Array.isArray(lampiranPdfGambarList) ? lampiranPdfGambarList.length : 0) * 200) +
      (lampiranGambarBase64 ? 200 : 0) +
      teksInput.length;

    if (materiAkademikMurni.length < 25 && panjangKontenNyata < 25) {
      throw new Error("Isi materi terlalu singkat atau belum terbaca. Silakan ketik topik yang lebih jelas.");
    }

    const sumberTeksUtama = materiAkademikMurni.slice(0, 36000);

    // =========================================================================
    // JALUR UTAMA: WEBBEL DUAL-ARCHITECTURE ENGINE v4.0 (POST /api/generate)
    // =========================================================================
    setStepStatus(1, "done", "1. Materi & konteks berhasil dibaca");
    setStepStatus(2, "active", "2. Menyusun materi dari konsep dasar, diagram & rumus standar SMA...");
    setStepStatus(3, "active", "3. Menyiapkan kuis HOTS & strategi W-Tips...");

    let gunakanFallbackLegacy = false;

    try {
      const masterPayloadV4 = await panggilWebbelEngineV4({
        material: materiAkademikMurni || teksInput,
        instruction: arahanPenyajianUser,
        quizCount: targetJumlahSoal,
        hasFile: adaFileLampiran
      });

      if (masterPayloadV4 && Array.isArray(masterPayloadV4.learning_units) && masterPayloadV4.learning_units.length > 0) {
        const payloadSiap = typeof adaptDualArchitecturePayload === "function"
          ? adaptDualArchitecturePayload(masterPayloadV4)
          : masterPayloadV4;

        payloadSiap.teks_sumber = sumberTeksUtama;
        setStepStatus(2, "done");
        setStepStatus(3, "done");
        sudahDidownload = false;
        simpanKeRiwayat(payloadSiap);
        simpanDraftAktif(payloadSiap);
        tampilkanRuangBelajar(payloadSiap);
        return;
      }

      throw new Error("Server mengembalikan struktur materi kosong. Silakan coba ulangi permintaan.");
    } catch (errV4) {
      const status = Number(errV4?.status || 0);

      if (status === 404 || status === 405) {
        // Endpoint /api/generate tidak tersedia pada gateway ini -> beralih ke mode kompatibilitas
        console.info("Endpoint /api/generate tidak ditemukan (HTTP " + status + "), beralih ke mode kompatibilitas /v1/chat/completions.");
        gunakanFallbackLegacy = true;
      } else if (status === 401 || status === 403) {
        throw new Error("Kunci akses gateway tidak valid (HTTP " + status + "). Periksa konfigurasi LITELLM_KEY.");
      } else if (
        status === 500 ||
        status === 502 ||
        status === 503 ||
        status === 504 ||
        errV4.name === "AbortError" ||
        /timeout|network|failed to fetch/i.test(errV4.message || "")
      ) {
        // Timeout sementara / server sibuk -> hentikan tanpa memicu banjir request ulang ke gateway
        throw new Error(
          `Server AI sedang padat atau mengalami timeout sementara (${status ? "HTTP " + status : "koneksi terputus"}). ` +
          `Tunggu beberapa detik lalu klik "Mulai Belajar Sekarang" kembali, atau ringkas teks input menjadi lebih pendek.`
        );
      } else {
        throw errV4;
      }
    }

    if (!gunakanFallbackLegacy) return;

    // =========================================================================
    // FALLBACK OTOMATIS: PIPELINE LEGACY (/v1/chat/completions - HANYA JIKA 404/405)
    // =========================================================================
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
      (resChunk.bab_materi || []).forEach((b) => {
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
        .map((c) => c.raw_fallback || "")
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
    let cntMudah = 0;
    let cntSedang = 0;
    let cntSulit = 0;

    const updateProgresSoal = () => {
      setStepStatus(
        3,
        "active",
        `3. Menyusun soal (5 opsi A–E): Mudah ${cntMudah}/${perTier}, Sedang ${cntSedang}/${perTier}, Sulit ${cntSulit}/${perTier}...`
      );
    };
    updateProgresSoal();

    const [soalMudah, soalSedang, soalSulit] = await Promise.all([
      buatPaketSoalTerarah("tier-menengah", "MUDAH", perTier, dataMateri.judul, dataMateri.bidang, ringkasanMateriUntukSoal, (n) => {
        cntMudah = n;
        updateProgresSoal();
      }),
      buatPaketSoalTerarah("tier-menengah", "SEDANG", perTier, dataMateri.judul, dataMateri.bidang, ringkasanMateriUntukSoal, (n) => {
        cntSedang = n;
        updateProgresSoal();
      }),
      buatPaketSoalTerarah("tier-kompleks", "SULIT", perTier, dataMateri.judul, dataMateri.bidang, ringkasanMateriUntukSoal, (n) => {
        cntSulit = n;
        updateProgresSoal();
      })
    ]);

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
    isSedangMemprosesBelajar = false;
    if (overlay) overlay.classList.add("hidden");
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
      .map((d) => `- ${d.istilah}: ${d.definisi}`)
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