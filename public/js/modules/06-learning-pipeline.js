// =========================================================
// PIPELINE UTAMA: PROSES MATERI, VISUAL INTERAKTIF & SOAL TERARAH
// =========================================================

let isSedangMemprosesBelajar = false;

/**
 * Menghubungkan frontend langsung ke Webbel Dual-Architecture Content Engine v4.0
 * pada endpoint POST /api/generate di Cloudflare Worker dengan batas waktu aman per chunk.
 */
async function panggilWebbelEngineV4(payload, timeoutMs = 95000) {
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

function adalahErrorTimeoutAtauSibuk(err) {
  const status = Number(err?.status || 0);
  return (
    status === 408 ||
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    err?.name === "AbortError" ||
    /timeout|network|failed to fetch|aborted|load failed/i.test(err?.message || "")
  );
}

/**
 * Memecah teks panjang secara bersih pada batas paragraf/baris agar tidak memotong kalimat.
 */
function bagiTeksMenjadiBagianAman(teks, maksKarakter = 10000) {
  const bersih = String(teks || "").trim();
  if (!bersih) return [];
  if (bersih.length <= maksKarakter) return [bersih];

  if (typeof pecahTeksJadiChunk === "function") {
    return pecahTeksJadiChunk(bersih, maksKarakter);
  }

  const paragraf = bersih.split(/\n{2,}/);
  const hasil = [];
  let buffer = "";

  for (const p of paragraf) {
    if ((buffer + "\n\n" + p).length <= maksKarakter) {
      buffer = buffer ? `${buffer}\n\n${p}` : p;
    } else {
      if (buffer) hasil.push(buffer);
      if (p.length <= maksKarakter) {
        buffer = p;
      } else {
        for (let i = 0; i < p.length; i += maksKarakter) {
          hasil.push(p.slice(i, i + maksKarakter));
        }
        buffer = "";
      }
    }
  }
  if (buffer) hasil.push(buffer);
  return hasil;
}

/**
 * Menjalankan /api/generate dengan Auto-Bisection:
 * Jika sebuah bagian terkena timeout/502/504 karena padat, otomatis dibelah 2 menjadi
 * potongan lebih kecil dan diproses ulang tanpa gagal atau memotong materi user.
 */
async function panggilWebbelEngineDenganAutoSplit(teksBagian, instruksiBase, quizCount, adaFile, depth = 0) {
  try {
    const res = await panggilWebbelEngineV4({
      material: teksBagian,
      instruction: instruksiBase,
      quizCount: quizCount,
      hasFile: adaFile
    });

    if (res && Array.isArray(res.learning_units) && res.learning_units.length > 0) {
      return [res];
    }

    const emptyErr = new Error("Respons struktur materi kosong");
    emptyErr.status = 502;
    throw emptyErr;
  } catch (err) {
    const status = Number(err?.status || 0);
    if (status === 404 || status === 405 || status === 401 || status === 403) {
      throw err;
    }

    // Jika timeout / server padat dan teks masih bisa dipecah lebih kecil (maks 2 level pembelahan)
    if (adalahErrorTimeoutAtauSibuk(err) && depth < 2 && teksBagian.length > 2800) {
      const titikTengah = Math.floor(teksBagian.length / 2);
      let batasPotong = teksBagian.lastIndexOf("\n\n", titikTengah + 800);
      if (batasPotong < titikTengah * 0.4) {
        batasPotong = teksBagian.lastIndexOf("\n", titikTengah + 500);
      }
      if (batasPotong < titikTengah * 0.4) {
        batasPotong = titikTengah;
      }

      const paruh1 = teksBagian.slice(0, batasPotong).trim();
      const paruh2 = teksBagian.slice(batasPotong).trim();

      if (paruh1.length > 300 && paruh2.length > 300) {
        console.warn(`[Webbel Auto-Split] Bagian padat (${teksBagian.length} karakter), membelah menjadi 2 bagian lebih ringan...`);
        const setengahSoal = Math.max(5, Math.ceil(quizCount / 2));
        const hasil1 = await panggilWebbelEngineDenganAutoSplit(
          paruh1,
          `${instruksiBase}\n[Fokus Bagian 1 dari sub-materi ini]`.trim(),
          setengahSoal,
          adaFile,
          depth + 1
        );
        const judulSudahAda = hasil1
          .flatMap(p => (p.learning_units || []).map(u => u.title))
          .filter(Boolean);
        const instruksiLanjutan = judulSudahAda.length > 0
          ? `${instruksiBase}\n[Lanjutan Bagian 2 — JANGAN ulangi sub-bab berikut: ${judulSudahAda.join(", ")}]`.trim()
          : `${instruksiBase}\n[Lanjutan Bagian 2 dari sub-materi ini]`.trim();

        const hasil2 = await panggilWebbelEngineDenganAutoSplit(
          paruh2,
          instruksiLanjutan,
          quizCount - setengahSoal,
          adaFile,
          depth + 1
        );
        return [...hasil1, ...hasil2];
      }
    }

    throw err;
  }
}

/**
 * Menggabungkan beberapa hasil Master Payload v4.0 (dari multi-chunk materi panjang)
 * menjadi satu ruang belajar terpadu tanpa duplikasi sub-bab, rumus, istilah, atau soal.
 */
function gabungkanPayloadV4MultiChunk(daftarPayload, sumberTeksUtuh, targetQuizCount) {
  if (!Array.isArray(daftarPayload) || daftarPayload.length === 0) return null;
  if (daftarPayload.length === 1) {
    const tunggal = { ...daftarPayload[0] };
    tunggal.teks_sumber = sumberTeksUtuh;
    return tunggal;
  }

  const utama = daftarPayload[0];
  const normKey = (s) =>
    typeof normalisasiTeksKunci === "function"
      ? normalisasiTeksKunci(s)
      : String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

  // 1. Gabungkan & deduplikasi learning_units berurutan
  const mergedUnits = [];
  const seenUnitKeys = new Set();
  daftarPayload.forEach((p) => {
    (p.learning_units || []).forEach((u) => {
      const k = normKey(u?.title || "");
      if (k && seenUnitKeys.has(k)) return;
      if (k) seenUnitKeys.add(k);
      mergedUnits.push({
        ...u,
        unit_id: `UNIT-${mergedUnits.length + 1}`,
        chapter_index: mergedUnits.length + 1
      });
    });
  });

  // 2. Gabungkan rumus_utama unik
  const mergedFormulas = [];
  const seenFormulaKeys = new Set();
  daftarPayload.forEach((p) => {
    (p.formulas || []).forEach((f) => {
      const k = normKey(`${f?.name || ""}_${f?.latex || f?.formula || ""}`);
      if (!k || seenFormulaKeys.has(k)) return;
      seenFormulaKeys.add(k);
      mergedFormulas.push(f);
    });
  });

  // 3. Gabungkan definisi unik
  const mergedDefinitions = [];
  const seenDefKeys = new Set();
  daftarPayload.forEach((p) => {
    (p.definitions || []).forEach((d) => {
      const term = typeof d === "string" ? d : (d?.term || d?.istilah || "");
      const k = normKey(term);
      if (!k || seenDefKeys.has(k)) return;
      seenDefKeys.add(k);
      mergedDefinitions.push(d);
    });
  });

  // 4. Gabungkan w_tips unik (prioritas 1 per tag utama)
  const mergedWTips = [];
  const seenTipKeys = new Set();
  daftarPayload.forEach((p) => {
    (p.w_tips || []).forEach((t) => {
      const k = normKey(t?.hook_title || t?.title || "");
      if (k && seenTipKeys.has(k)) return;
      if (k) seenTipKeys.add(k);
      mergedWTips.push(t);
    });
  });

  // 5. Gabungkan kuis unik hingga targetQuizCount
  const mergedQuizzes = [];
  const seenQuizKeys = new Set();
  daftarPayload.forEach((p) => {
    (p.quizzes || []).forEach((q) => {
      const k = normKey((q?.question_text || q?.question || "").slice(0, 90));
      if (!k || seenQuizKeys.has(k)) return;
      seenQuizKeys.add(k);
      mergedQuizzes.push({
        ...q,
        question_number: mergedQuizzes.length + 1
      });
    });
  });

  // 6. Gabungkan visual, video, gambar referensi & errata log
  const mergedVisuals = daftarPayload.flatMap((p) => p.visual_steps || []).slice(0, 8);
  const mergedVideos = [];
  const seenVideoKeys = new Set();
  daftarPayload.forEach((p) => {
    (p.videos || []).forEach((v) => {
      const k = normKey(v?.title || v?.judul_topik || "");
      if (k && seenVideoKeys.has(k)) return;
      if (k) seenVideoKeys.add(k);
      mergedVideos.push(v);
    });
  });

  const mergedImages = [];
  const seenImgUrls = new Set();
  daftarPayload.forEach((p) => {
    (p.reference_images || []).forEach((img) => {
      if (!img?.image_url || seenImgUrls.has(img.image_url)) return;
      seenImgUrls.add(img.image_url);
      mergedImages.push(img);
    });
  });

  const mergedErrata = daftarPayload.flatMap((p) => p.errata_audit_log || []);
  const ringkasanGabungan = daftarPayload
    .map((p) => p.diagnostic_manifest?.executive_summary)
    .filter(Boolean)
    .slice(0, 2)
    .join(" ");

  return {
    ...utama,
    teks_sumber: sumberTeksUtuh,
    diagnostic_manifest: {
      ...(utama.diagnostic_manifest || {}),
      executive_summary: ringkasanGabungan || utama.diagnostic_manifest?.executive_summary || "",
      recommended_learning_path: mergedUnits.map((u, i) => `${i + 1}. ${u.title}`),
      errata_summary_alert: {
        has_source_errors: mergedErrata.length > 0,
        total_corrections: mergedErrata.length,
        banner_message:
          mergedErrata.length > 0
            ? `Ditemukan ${mergedErrata.length} kekeliruan hitung/konsep pada modul sumber dan telah dikoreksi otomatis dengan label [KOREKSI].`
            : "Seluruh rumus, tetapan, dan referensi materi telah terverifikasi sesuai standar SMA Indonesia."
      }
    },
    reference_images: mergedImages.slice(0, 4),
    formulas: mergedFormulas,
    definitions: mergedDefinitions,
    learning_units: mergedUnits,
    errata_audit_log: mergedErrata,
    w_tips: mergedWTips.slice(0, 8),
    visual_steps: mergedVisuals,
    videos: mergedVideos.slice(0, 5),
    quizzes: mergedQuizzes.slice(0, targetQuizCount)
  };
}

/**
 * Pipeline Legacy (Fallback otomatis jika /api/generate tidak tersedia atau masih padat)
 */
async function prosesSatuChunkMateri(teksChunk, indeksChunk, totalChunk, arahanPengguna = "", daftarSubbabSudahAda = []) {
  const infoBagian = totalChunk > 1 ? ` (Bagian ${indeksChunk + 1} dari ${totalChunk})` : "";
  const blokArahan = arahanPengguna
    ? `\nArahan Penyajian dari Siswa (ikuti gaya penyajian ini saat menjelaskan materi):\n"${arahanPengguna}"\n`
    : "";
  const blokAntiUlangChunk = daftarSubbabSudahAda.length > 0
    ? `\nPERHATIAN — SUB-BAB BERIKUT SUDAH DIJELASKAN PADA BAGIAN SEBELUMNYA:\n${daftarSubbabSudahAda.map((j, i) => `${i + 1}. ${j}`).join("\n")}\nDILARANG keras membuat ulang atau mengulang penjelasan sub-bab di atas! Lanjutkan HANYA untuk topik/sub-bab baru yang belum dibahas.\n`
    : "";

  const promptMateri = `Kamu adalah guru pendamping belajar siswa SMA di Indonesia.
Tugasmu: mengolah Teks Materi Sumber${infoBagian} di bawah ini menjadi catatan belajar yang SANGAT TERSTRUKTUR, LENGKAP, dan MUDAH DIPAHAMI.${blokArahan}${blokAntiUlangChunk}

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
  if (isSedangMemprosesBelajar) return;

  const teksInput = document.getElementById("material-input").value.trim();
  const adaFileLampiran = Boolean(lampiranDokumenTeks || lampiranPdfGambarList.length > 0 || lampiranGambarBase64);

  if (!teksInput && !adaFileLampiran) {
    alert("Masukkan teks materi, topik pelajaran, atau unggah file terlebih dahulu.");
    return;
  }

  isSedangMemprosesBelajar = true;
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
    if (materiAkademikMurni.length < 25 && panjangKontenNyata < 25) {
      throw new Error("Isi materi terlalu singkat atau belum terbaca. Silakan ketik topik yang lebih jelas.");
    }

    // =========================================================================
    // JALUR UTAMA: WEBBEL ENGINE v4.0 + AUTO-CHUNKING UNTUK MATERI BESAR
    // =========================================================================
    const bagianMateriV4 = bagiTeksMenjadiBagianAman(materiAkademikMurni || teksInput, 10000);
    const totalBagian = bagianMateriV4.length;

    setStepStatus(
      1,
      "done",
      totalBagian > 1
        ? `1. Materi panjang berhasil dibaca & dibagi otomatis menjadi ${totalBagian} bagian`
        : "1. Materi & konteks berhasil dibaca"
    );
    setStepStatus(
      2,
      "active",
      totalBagian > 1
        ? `2. Menyusun materi lengkap bagian 1/${totalBagian} (anti-timeout)...`
        : "2. Menyusun materi dari konsep dasar, diagram & rumus standar SMA..."
    );
    setStepStatus(3, "active", "3. Menyiapkan kuis HOTS & strategi W-Tips...");

    let gunakanFallbackLegacy = false;

    try {
      const semuaPayloadV4 = [];
      const subbabTercatatV4 = [];
      const soalPerBagian = Math.max(5, Math.ceil(targetJumlahSoal / totalBagian));

      for (let i = 0; i < totalBagian; i++) {
        if (totalBagian > 1) {
          setStepStatus(2, "active", `2. Menyusun materi lengkap bagian ${i + 1}/${totalBagian} (anti-pengulangan)...`);
        }

        const arahanAntiUlang = subbabTercatatV4.length > 0
          ? `${arahanPenyajianUser}\n[Bagian ${i + 1}/${totalBagian} — Lanjutkan materi baru, JANGAN ulangi sub-bab: ${subbabTercatatV4.join(", ")}]`.trim()
          : arahanPenyajianUser;

        const kuotaSoalBagianIni = i === totalBagian - 1
          ? Math.max(5, targetJumlahSoal - semuaPayloadV4.reduce((acc, p) => acc + (p.quizzes?.length || 0), 0))
          : soalPerBagian;

        const hasilChunkV4 = await panggilWebbelEngineDenganAutoSplit(
          bagianMateriV4[i],
          arahanAntiUlang,
          kuotaSoalBagianIni,
          adaFileLampiran,
          0
        );

        hasilChunkV4.forEach((p) => {
          semuaPayloadV4.push(p);
          (p.learning_units || []).forEach((u) => {
            if (u?.title) subbabTercatatV4.push(u.title);
          });
        });
      }

      const masterPayloadV4 = gabungkanPayloadV4MultiChunk(
        semuaPayloadV4,
        materiAkademikMurni || teksInput,
        targetJumlahSoal
      );

      if (masterPayloadV4 && Array.isArray(masterPayloadV4.learning_units) && masterPayloadV4.learning_units.length > 0) {
        setStepStatus(2, "done");
        setStepStatus(3, "done");
        sudahDidownload = false;
        simpanKeRiwayat(masterPayloadV4);
        simpanDraftAktif(masterPayloadV4);
        tampilkanRuangBelajar(masterPayloadV4);
        return;
      }

      gunakanFallbackLegacy = true;
    } catch (errV4) {
      const status = Number(errV4?.status || 0);
      if (status === 401 || status === 403) {
        throw new Error("Kunci akses gateway tidak valid (HTTP " + status + "). Periksa konfigurasi LITELLM_KEY.");
      }
      // Jika /api/generate tidak ada (404) atau masih padat setelah auto-split, lanjut otomatis ke mode chunked legacy
      console.warn("Beralih otomatis ke pipeline chunked /v1/chat/completions:", errV4.message);
      gunakanFallbackLegacy = true;
    }

    if (!gunakanFallbackLegacy) return;

    // =========================================================================
    // FALLBACK OTOMATIS: PIPELINE CHUNKED (/v1/chat/completions)
    // =========================================================================
    const chunks = bagiTeksMenjadiBagianAman(materiAkademikMurni || teksInput, 12000);
    setStepStatus(1, "done", `1. Materi berhasil disiapkan (${chunks.length} bagian)`);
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
      teks_sumber: materiAkademikMurni || teksInput
    };

    if (dataMateri.bab_materi.length === 0) {
      const teksFallback = hasilChunks
        .map(c => c.raw_fallback || "")
        .filter(Boolean)
        .join("\n\n");
      dataMateri.bab_materi = [{
        subjudul: dataMateri.judul,
        penjelasan: teksFallback.length > 60 ? teksFallback : (materiAkademikMurni || teksInput).slice(0, 10000)
      }];
    }

    if (!dataMateri.ringkasan_eksekutif) {
      dataMateri.ringkasan_eksekutif = `Pembahasan lengkap mengenai ${dataMateri.judul} (${dataMateri.bidang}) yang disusun secara runtut per sub-bab beserta contoh dan latihan soal.`;
    }

    if (!dataMateri.rumus_utama || dataMateri.rumus_utama.length === 0) {
      dataMateri.rumus_utama = ekstrakRumusCadanganDariBab(dataMateri.bab_materi);
    }

    const ringkasanMateriUntukSoal = susunKonteksAkademikBersih(dataMateri);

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
  return bagian.join("\n\n").slice(0, 18000);
}