// =========================================================
// ORKESTRASI PROSES BELAJAR (ENGINE V4 + AUTO-CHUNKING & FALLBACK AMAN)
// =========================================================

let isSedangMemprosesBelajar = false;

const WEBBEL_V4_TIMEOUT_MS = 115000;
const WEBBEL_MAX_KARAKTER_PER_BAGIAN = 10500;
const WEBBEL_MIN_KARAKTER_BISECT = 3200;

function perbaruiStatusLangkahAman(nomor, status, teksKustom = null) {
  if (typeof setStepStatus === "function") {
    setStepStatus(nomor, status, teksKustom);
    return;
  }
  const el = document.getElementById(`step-${nomor}`);
  if (!el) return;
  el.className = "step-item " + status;
  const teksAsli = teksKustom || el.innerText.replace(/^[⏳✅⚪]\s*/, "");
  const ikon = status === "done" ? "✅" : status === "active" ? "⏳" : "⚪";
  el.innerText = `${ikon} ${teksAsli}`;
}

function buatFallbackVisualLokalMandiri(dataMateri) {
  const materi = dataMateri && typeof dataMateri === "object" ? dataMateri : {};
  const tahapan = [];

  (Array.isArray(materi.bab_materi) ? materi.bab_materi : []).slice(0, 6).forEach((bab, idx) => {
    const teksMentah = String(bab?.penjelasan || "");
    const teksBersih = (typeof bersihkanNoiseDanTag === "function"
      ? bersihkanNoiseDanTag(teksMentah)
      : teksMentah
    ).replace(/[#>*`]/g, "");

    const kalimat = teksBersih
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const deskripsi =
      kalimat.slice(0, 2).join(" ").slice(0, 260) ||
      `Penjelasan konsep ${bab?.subjudul || `Bagian ${idx + 1}`}.`;

    tahapan.push({
      label_pendek: String(bab?.subjudul || `Tahap ${idx + 1}`).trim().slice(0, 20),
      judul: String(bab?.subjudul || `Konsep Bagian ${idx + 1}`).trim(),
      penjelasan: deskripsi,
      contoh: kalimat[2]
        ? kalimat[2].slice(0, 180)
        : `Penerapan langsung pada ${bab?.subjudul || "materi ini"}.`
    });
  });

  if (tahapan.length === 0) {
    tahapan.push({
      label_pendek: "Konsep Inti",
      judul: String(materi.judul || "Konsep Utama").trim(),
      penjelasan: String(materi.ringkasan_eksekutif || "Konsep inti pembelajaran.").trim(),
      contoh: "Pelajari setiap sub-bab untuk memahami penerapannya."
    });
  }

  return {
    judul_visual: `Peta Konsep: ${materi.judul || "Materi"}`,
    subjudul_visual: "Ketuk setiap simpul konsep pada kanvas untuk melihat hubungan dan contohnya.",
    tahapan
  };
}

async function bangunVisualInteraktifAman(dataMateri, konteksBersih) {
  const fnVisualGlobal =
    typeof buatDataVisualInteraktif === "function"
      ? buatDataVisualInteraktif
      : typeof window !== "undefined" && typeof window.buatDataVisualInteraktif === "function"
      ? window.buatDataVisualInteraktif
      : null;

  if (fnVisualGlobal) {
    try {
      const hasilVisual = await fnVisualGlobal(dataMateri, konteksBersih);
      if (hasilVisual && Array.isArray(hasilVisual.tahapan) && hasilVisual.tahapan.length > 0) {
        return hasilVisual;
      }
    } catch (err) {
      console.warn("Generator visual AI beralih ke fallback lokal:", err?.message || err);
    }
  }

  if (typeof bangunFallbackVisualDariMateri === "function") {
    return bangunFallbackVisualDariMateri(dataMateri);
  }

  return buatFallbackVisualLokalMandiri(dataMateri);
}

function pecahMateriJadiBagianCerdas(teksUtuh, maksKarakter = WEBBEL_MAX_KARAKTER_PER_BAGIAN) {
  const bersih = String(teksUtuh || "").replace(/\r\n/g, "\n").trim();
  if (!bersih) return [];
  if (bersih.length <= maksKarakter) return [bersih];

  if (typeof pecahTeksJadiChunk === "function") {
    const hasilHelper = pecahTeksJadiChunk(bersih, maksKarakter);
    if (Array.isArray(hasilHelper) && hasilHelper.length > 0) {
      return hasilHelper;
    }
  }

  const paragrafList = bersih.split(/\n{2,}/);
  const bagian = [];
  let buffer = "";

  for (const para of paragrafList) {
    const p = para.trim();
    if (!p) continue;

    if ((buffer + "\n\n" + p).trim().length <= maksKarakter) {
      buffer = buffer ? `${buffer}\n\n${p}` : p;
      continue;
    }

    if (buffer) {
      bagian.push(buffer);
      buffer = "";
    }

    if (p.length <= maksKarakter) {
      buffer = p;
    } else {
      for (let i = 0; i < p.length; i += maksKarakter) {
        bagian.push(p.slice(i, i + maksKarakter));
      }
    }
  }

  if (buffer) {
    bagian.push(buffer);
  }

  return bagian.length > 0 ? bagian : [bersih];
}

function belahDuaTeksAman(teks) {
  const str = String(teks || "").trim();
  const tengah = Math.floor(str.length / 2);
  let titikPotong = str.lastIndexOf("\n\n", tengah + 600);
  if (titikPotong < Math.floor(str.length * 0.25)) {
    titikPotong = str.lastIndexOf("\n", tengah + 400);
  }
  if (titikPotong < Math.floor(str.length * 0.25)) {
    titikPotong = str.lastIndexOf(". ", tengah + 300);
  }
  if (titikPotong < Math.floor(str.length * 0.2)) {
    titikPotong = tengah;
  }
  return [str.slice(0, titikPotong).trim(), str.slice(titikPotong).trim()].filter(Boolean);
}

async function panggilWebbelEngineV4(payload, timeoutMs = WEBBEL_V4_TIMEOUT_MS) {
  const endpointUrl =
    typeof getGenerateApiUrl === "function"
      ? getGenerateApiUrl()
      : `${String(typeof LITELLM_BASE !== "undefined" ? LITELLM_BASE : "").replace(/\/+$/, "")}/api/generate`;

  const apiKey = typeof LITELLM_KEY !== "undefined" ? LITELLM_KEY : "webbel-rahasia-2026";
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort(new Error(`Batas waktu tunggu /api/generate habis (${Math.round(timeoutMs / 1000)} detik)`));
  }, timeoutMs);

  let res;
  try {
    res = await fetch(endpointUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
  } catch (fetchErr) {
    clearTimeout(timeoutId);
    const alasanAbort = controller.signal?.reason?.message || fetchErr?.message || "Koneksi terputus";
    const isTimeout =
      fetchErr?.name === "AbortError" ||
      controller.signal?.aborted ||
      /batas waktu|timeout|aborted/i.test(alasanAbort);

    const err = new Error(
      isTimeout
        ? `Waktu tunggu /api/generate habis (${Math.round(timeoutMs / 1000)} detik).`
        : `Gagal menghubungi /api/generate: ${alasanAbort}`
    );
    err.status = isTimeout ? 408 : 0;
    err.isTimeout = isTimeout;
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }

  const rawText = await res.text();
  let parsed = null;
  try {
    parsed = JSON.parse(rawText);
  } catch {}

  if (!res.ok) {
    const detail =
      parsed?.error?.message ||
      (typeof parsed?.error === "string" ? parsed.error : "") ||
      parsed?.message ||
      rawText.slice(0, 180).trim() ||
      `HTTP ${res.status}`;

    const err = new Error(detail);
    err.status = res.status;
    throw err;
  }

  if (!parsed || typeof parsed !== "object") {
    const err = new Error("Respons /api/generate bukan JSON yang valid.");
    err.status = 502;
    throw err;
  }

  return parsed;
}

async function prosesSatuBagianV4DenganAutoSplit(
  teksBagian,
  arahanUser,
  kuotaSoalBagian,
  adaFileLampiran,
  labelProgres = "Bagian 1/1",
  kedalamanSplit = 0
) {
  try {
    perbaruiStatusLangkahAman(
      2,
      "active",
      `2. Menyusun konsep, diagram & rumus (${labelProgres})...`
    );

    const resV4 = await panggilWebbelEngineV4({
      material: teksBagian,
      instruction: arahanUser,
      quizCount: kuotaSoalBagian,
      hasFile: adaFileLampiran
    });

    if (resV4 && Array.isArray(resV4.learning_units) && resV4.learning_units.length > 0) {
      return [resV4];
    }

    throw new Error("Struktur learning_units kosong dari /api/generate.");
  } catch (err) {
    const status = Number(err?.status || 0);
    const bolehSplit =
      kedalamanSplit < 2 &&
      teksBagian.length >= WEBBEL_MIN_KARAKTER_BISECT &&
      (err?.isTimeout || status === 0 || status === 408 || status === 500 || status === 502 || status === 503 || status === 504);

    if (bolehSplit) {
      const belahan = belahDuaTeksAman(teksBagian);
      if (belahan.length === 2) {
        console.warn(`[Webbel V4] ${labelProgres} melampaui batas waktu, memecah otomatis menjadi 2 sub-bagian...`);
        const soalPerBelahan = Math.max(3, Math.ceil(kuotaSoalBagian / 2));
        const kiri = await prosesSatuBagianV4DenganAutoSplit(
          belahan[0],
          `${arahanUser}\nFokus khusus pada bagian pertama dari potongan materi ini tanpa mengulang topik lain.`.trim(),
          soalPerBelahan,
          adaFileLampiran,
          `${labelProgres}.1`,
          kedalamanSplit + 1
        );
        const kanan = await prosesSatuBagianV4DenganAutoSplit(
          belahan[1],
          `${arahanUser}\nFokus khusus pada bagian lanjutan dari potongan materi ini tanpa mengulang topik sebelumnya.`.trim(),
          soalPerBelahan,
          adaFileLampiran,
          `${labelProgres}.2`,
          kedalamanSplit + 1
        );
        return [...kiri, ...kanan];
      }
    }

    throw err;
  }
}

function gabungkanHasilPayloadV4(daftarPayload, konteksUtuh, targetSoalTotal) {
  const validList = (Array.isArray(daftarPayload) ? daftarPayload : []).filter(
    (p) => p && typeof p === "object"
  );
  if (validList.length === 0) return null;
  if (validList.length === 1) {
    const tunggal = { ...validList[0] };
    tunggal.teks_sumber = String(konteksUtuh || "").slice(0, 48000);
    return tunggal;
  }

  const pertama = validList[0];
  const learningUnits = [];
  const seenUnitTitle = new Set();
  const formulas = [];
  const seenFormula = new Set();
  const keyTerms = [];
  const seenTerm = new Set();
  const wTips = [];
  const seenTip = new Set();
  const minigames = [];
  const quiz = [];
  const seenQuiz = new Set();
  const refImages = [];
  const ytQueries = [];

  for (const item of validList) {
    (Array.isArray(item.learning_units) ? item.learning_units : []).forEach((u, idx) => {
      if (!u || typeof u !== "object") return;
      const judul = String(u.title || u.subjudul || "").trim();
      const key = judul.toLowerCase();
      if (key && seenUnitTitle.has(key)) return;
      if (key) seenUnitTitle.add(key);
      learningUnits.push({
        ...u,
        unit_number: learningUnits.length + 1,
        title: judul || `Bagian ${learningUnits.length + 1}`
      });
      const daftarMg = Array.isArray(item.subbab_minigame) ? item.subbab_minigame : [];
      if (daftarMg[idx]) {
        minigames.push(daftarMg[idx]);
      }
    });

    (Array.isArray(item.formulas) ? item.formulas : []).forEach((f) => {
      if (!f || !f.latex) return;
      const key = String(f.latex).replace(/\s+/g, "").toLowerCase();
      if (seenFormula.has(key)) return;
      seenFormula.add(key);
      formulas.push(f);
    });

    (Array.isArray(item.key_terms) ? item.key_terms : []).forEach((kt) => {
      if (!kt || !kt.term) return;
      const key = String(kt.term).trim().toLowerCase();
      if (seenTerm.has(key)) return;
      seenTerm.add(key);
      keyTerms.push(kt);
    });

    (Array.isArray(item.w_tips) ? item.w_tips : []).forEach((wt) => {
      if (!wt) return;
      const key = String(wt.hook_title || wt.title || "").trim().toLowerCase();
      if (key && seenTip.has(key)) return;
      if (key) seenTip.add(key);
      wTips.push(wt);
    });

    (Array.isArray(item.quiz) ? item.quiz : []).forEach((q) => {
      if (!q || !q.question) return;
      const key = String(q.question).trim().toLowerCase();
      if (seenQuiz.has(key)) return;
      seenQuiz.add(key);
      quiz.push(q);
    });

    (Array.isArray(item.reference_images) ? item.reference_images : []).forEach((img) => {
      if (img && img.url && !refImages.some((x) => x.url === img.url)) {
        refImages.push(img);
      }
    });

    (Array.isArray(item.youtube_queries) ? item.youtube_queries : []).forEach((yq) => {
      if (yq && !ytQueries.includes(yq)) {
        ytQueries.push(yq);
      }
    });
  }

  return {
    ...pertama,
    learning_units: learningUnits,
    formulas: formulas.slice(0, 14),
    key_terms: keyTerms.slice(0, 18),
    w_tips: wTips.slice(0, 8),
    subbab_minigame: minigames,
    quiz: quiz.slice(0, Math.max(5, Number(targetSoalTotal) || 15)),
    reference_images: refImages.slice(0, 8),
    youtube_queries: ytQueries.slice(0, 6),
    teks_sumber: String(konteksUtuh || "").slice(0, 48000)
  };
}

async function prosesSatuChunkMateri(teksChunk, indeksChunk, totalChunk, arahanPengguna = "") {
  const instruksiTambahan = arahanPengguna
    ? `\nArahan khusus pengguna: "${arahanPengguna}"`
    : "";

  const promptMateri = `Kamu adalah guru besar SMA & tutor UTBK-SNBT terbaik di Indonesia.
Susun materi belajar yang mendalam, terstruktur dari konsep paling dasar (first-principles), menggunakan 100% Bahasa Indonesia baku yang mudah dipahami siswa, serta format LaTeX ($...$ untuk inline dan $$...$$ untuk rumus blok) untuk seluruh simbol matematika/sains.
${totalChunk > 1 ? `Ini adalah bagian ke-${indeksChunk + 1} dari ${totalChunk} bagian dokumen. Fokus bahas tuntas isi bagian ini tanpa mengulang bagian lain.` : ""}${instruksiTambahan}

Keluarkan hasil PERSIS mengikuti format pemisah section berikut (tanpa pembuka/penutup di luar format):

===JUDUL===
Judul materi yang jelas dan akademis

===BIDANG===
Nama mata pelajaran (contoh: Matematika, Fisika, Kimia, Biologi, Ekonomi, Sejarah, dll.)

===RINGKASAN===
Ringkasan eksekutif 2-3 kalimat mengenai inti pembelajaran.

===RUMUS_UTAMA===
- Nama Rumus | $rumus_latex$ | simbol1: arti1; simbol2: arti2 | asal-usul atau syarat pemakaian rumus (tulis TIDAK ADA jika mapel non-hitungan)

===DEFINISI_KUNCI===
- Istilah Penting: Definisi akurat dan ringkas

===SUBBAB_MATERI===
### 1. Nama Sub-bab Pertama
Penjelasan mendalam mulai dari konsep dasar, langkah penurunan/logika, hingga contoh penerapan nyata.

### 2. Nama Sub-bab Kedua
Penjelasan mendalam sub-bab berikutnya.

===TIPS_TRIK===
- Judul Strategi: Tips cepat, jembatan keledai, atau cara menghindari jebakan soal

===REFERENSI_YOUTUBE===
- Judul Topik Video | Fokus pembelajaran singkat | kata kunci pencarian youtube

MATERI SUMBER:
"""
${String(teksChunk || "").slice(0, 14500)}
"""`;

  const raw = await panggilLiteLLM(
    "tier-kompleks",
    [{ role: "user", content: promptMateri }],
    0.25,
    false,
    7000
  );

  const parsed =
    typeof parseHasilMateriTerstruktur === "function"
      ? parseHasilMateriTerstruktur(raw)
      : {
          judul: "Materi Pembelajaran Webbel",
          bidang: "Umum",
          ringkasan_eksekutif: raw.slice(0, 260),
          rumus_utama: [],
          definisi_kunci: [],
          bab_materi: [{ subjudul: `Bagian ${indeksChunk + 1}`, penjelasan: raw }],
          tips_trick: [],
          referensi_youtube: []
        };

  if (
    (!Array.isArray(parsed.rumus_utama) || parsed.rumus_utama.length === 0) &&
    typeof ekstrakRumusCadanganDariBab === "function"
  ) {
    parsed.rumus_utama = ekstrakRumusCadanganDariBab(parsed.bab_materi || []);
  }

  return parsed;
}

async function jalankanDenganBatasParalel(items, batasKonkurensi, workerFn) {
  const list = Array.isArray(items) ? items : [];
  const hasil = new Array(list.length);
  let cursor = 0;

  async function pekerja() {
    while (cursor < list.length) {
      const idx = cursor++;
      hasil[idx] = await workerFn(list[idx], idx);
    }
  }

  const jumlahWorker = Math.min(Math.max(1, batasKonkurensi), Math.max(1, list.length));
  await Promise.all(Array.from({ length: jumlahWorker }, () => pekerja()));
  return hasil;
}

function susunKonteksAkademikBersih(dataMateri) {
  const d = dataMateri && typeof dataMateri === "object" ? dataMateri : {};
  const bagian = [];

  if (d.judul) bagian.push(`JUDUL MATERI: ${d.judul}`);
  if (d.bidang) bagian.push(`BIDANG STUDI: ${d.bidang}`);
  if (d.ringkasan_eksekutif) bagian.push(`RINGKASAN:\n${d.ringkasan_eksekutif}`);

  if (Array.isArray(d.rumus_utama) && d.rumus_utama.length > 0) {
    const teksRumus = d.rumus_utama
      .map((r) => `- ${r.nama || "Rumus"}: $${r.rumus_latex || ""}$ (${r.turunan || r.kapan_dipakai || ""})`)
      .join("\n");
    bagian.push(`RUMUS UTAMA:\n${teksRumus}`);
  }

  if (Array.isArray(d.definisi_kunci) && d.definisi_kunci.length > 0) {
    const teksDef = d.definisi_kunci
      .map((item) => `- ${item.istilah}: ${item.definisi}`)
      .join("\n");
    bagian.push(`ISTILAH KUNCI:\n${teksDef}`);
  }

  if (Array.isArray(d.bab_materi) && d.bab_materi.length > 0) {
    const teksBab = d.bab_materi
      .map((bab) => `### ${bab.subjudul}\n${bab.penjelasan}`)
      .join("\n\n");
    bagian.push(`ISI MATERI:\n${teksBab}`);
  }

  const hasil = bagian.join("\n\n").trim();
  return hasil || String(d.teks_sumber || "").trim();
}

async function ekstrakTeksDariLampiranVisualJikaAda() {
  const potonganVisual = [];

  if (typeof lampiranGambarBase64 !== "undefined" && lampiranGambarBase64) {
    try {
      const hasilImg = await panggilLiteLLM(
        "tier-vision",
        [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Transkripsikan seluruh teks, rumus matematika/sains (dalam format LaTeX $...$), tabel, dan poin penting pada gambar materi ini dalam Bahasa Indonesia secara lengkap dan akurat."
              },
              {
                type: "image_url",
                image_url: { url: lampiranGambarBase64 }
              }
            ]
          }
        ],
        0.15,
        false,
        4096
      );
      if (hasilImg) potonganVisual.push(hasilImg);
    } catch (err) {
      console.warn("Ekstraksi gambar gagal dilewati:", err?.message || err);
    }
  }

  if (
    typeof lampiranModeVisionPDF !== "undefined" &&
    lampiranModeVisionPDF &&
    typeof lampiranPdfGambarList !== "undefined" &&
    Array.isArray(lampiranPdfGambarList) &&
    lampiranPdfGambarList.length > 0
  ) {
    const halamanList = lampiranPdfGambarList.slice(0, 12);
    for (let i = 0; i < halamanList.length; i++) {
      perbaruiStatusLangkahAman(
        1,
        "active",
        `1. Membaca halaman PDF pindaian (${i + 1}/${halamanList.length})...`
      );
      try {
        const teksHal = await panggilLiteLLM(
          "tier-vision",
          [
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: `Transkripsikan seluruh teks, rumus (format LaTeX $...$), dan diagram pada halaman ${i + 1} dokumen ini dalam Bahasa Indonesia.`
                },
                {
                  type: "image_url",
                  image_url: { url: halamanList[i] }
                }
              ]
            }
          ],
          0.15,
          false,
          3500
        );
        if (teksHal) potonganVisual.push(`--- Halaman ${i + 1} ---\n${teksHal}`);
      } catch (err) {
        console.warn(`OCR Vision halaman ${i + 1} gagal:`, err?.message || err);
      }
    }
  }

  return potonganVisual.join("\n\n").trim();
}

async function mulaiProsesBelajar() {
  if (isSedangMemprosesBelajar) return;

  const inputEl = document.getElementById("material-input");
  const btnGenerate = document.getElementById("btn-generate");
  const loadingBox = document.getElementById("loading-box");

  const teksInput = String(inputEl?.value || "").trim();
  const teksDokumen = typeof lampiranDokumenTeks !== "undefined" ? String(lampiranDokumenTeks || "").trim() : "";
  const adaGambar = typeof lampiranGambarBase64 !== "undefined" && Boolean(lampiranGambarBase64);
  const adaPdfVision =
    typeof lampiranModeVisionPDF !== "undefined" &&
    lampiranModeVisionPDF &&
    typeof lampiranPdfGambarList !== "undefined" &&
    Array.isArray(lampiranPdfGambarList) &&
    lampiranPdfGambarList.length > 0;

  if (!teksInput && !teksDokumen && !adaGambar && !adaPdfVision) {
    alert("Masukkan topik, tempel catatan materi, atau unggah dokumen/gambar terlebih dahulu.");
    if (inputEl) inputEl.focus();
    return;
  }

  isSedangMemprosesBelajar = true;
  if (btnGenerate) {
    btnGenerate.disabled = true;
    btnGenerate.style.opacity = "0.7";
  }
  if (loadingBox) {
    loadingBox.classList.remove("hidden");
  }

  perbaruiStatusLangkahAman(1, "active", "1. Membaca & membersihkan konteks materi...");
  perbaruiStatusLangkahAman(2, "pending", "2. Menyusun intisari, rumus & diagram interaktif...");
  perbaruiStatusLangkahAman(3, "pending", "3. Menyiapkan W Tips, minigame & arena kuis...");

  try {
    const teksDariVision = await ekstrakTeksDariLampiranVisualJikaAda();
    const gabunganSumber = [teksDokumen, teksDariVision, teksInput].filter(Boolean).join("\n\n").trim();
    const arahanPenyajianUser = (teksDokumen || teksDariVision) && teksInput ? teksInput : "";
    const adaFileLampiran = Boolean(teksDokumen || adaGambar || adaPdfVision);
    const jumlahSoalTarget = Math.max(5, Number(typeof targetJumlahSoal !== "undefined" ? targetJumlahSoal : 15) || 15);

    perbaruiStatusLangkahAman(1, "done", "1. Materi & konteks berhasil dibaca");
    perbaruiStatusLangkahAman(2, "active", "2. Menyusun materi dari konsep dasar, diagram & rumus...");
    perbaruiStatusLangkahAman(3, "active", "3. Menyiapkan kuis HOTS & strategi W-Tips...");

    // JALUR UTAMA: Webbel Dual-Architecture Engine v4 (/api/generate) dengan Auto-Chunking
    try {
      const daftarBagian = pecahMateriJadiBagianCerdas(gabunganSumber, WEBBEL_MAX_KARAKTER_PER_BAGIAN);
      const totalBagian = Math.max(1, daftarBagian.length);
      const kuotaPerBagian = Math.max(4, Math.ceil(jumlahSoalTarget / totalBagian));
      const hasilBagianV4 = [];

      for (let i = 0; i < totalBagian; i++) {
        const label = totalBagian > 1 ? `Bagian ${i + 1}/${totalBagian}` : "Materi Utama";
        const instruksiBagian =
          totalBagian > 1
            ? `${arahanPenyajianUser}\nIni adalah ${label} dari dokumen panjang. Jelaskan seluruh konsep pada bagian ini secara utuh tanpa mengulang sub-bab dari bagian lain.`.trim()
            : arahanPenyajianUser;

        const potonganHasil = await prosesSatuBagianV4DenganAutoSplit(
          daftarBagian[i],
          instruksiBagian,
          kuotaPerBagian,
          adaFileLampiran,
          label,
          0
        );
        hasilBagianV4.push(...potonganHasil);
      }

      const masterV4 = gabungkanHasilPayloadV4(hasilBagianV4, gabunganSumber, jumlahSoalTarget);
      if (masterV4 && Array.isArray(masterV4.learning_units) && masterV4.learning_units.length > 0) {
        const finalDataV4 =
          typeof adaptDualArchitecturePayload === "function"
            ? adaptDualArchitecturePayload(masterV4)
            : typeof normalizeWebbelPayload === "function"
            ? normalizeWebbelPayload(masterV4)
            : masterV4;

        finalDataV4.teks_sumber = gabunganSumber.slice(0, 48000);

        perbaruiStatusLangkahAman(2, "done", "2. Intisari, diagram & rumus berhasil disusun");
        perbaruiStatusLangkahAman(3, "done", "3. W Tips & arena kuis siap digunakan");

        if (typeof sudahDidownload !== "undefined") sudahDidownload = false;
        if (typeof simpanKeRiwayat === "function") simpanKeRiwayat(finalDataV4);
        if (typeof simpanDraftAktif === "function") simpanDraftAktif(finalDataV4);
        if (typeof tampilkanRuangBelajar === "function") {
          tampilkanRuangBelajar(finalDataV4);
        }
        return;
      }
    } catch (errV4) {
      console.warn(
        "Beralih otomatis ke pipeline chunked /v1/chat/completions:",
        errV4?.message || "Engine v4 tidak tersedia"
      );
    }

    // JALUR CADANGAN OTOMATIS: Chunked /v1/chat/completions (100% Tahan Banting)
    const chunksMateri = pecahMateriJadiBagianCerdas(gabunganSumber, 13500);
    const totalChunk = Math.max(1, chunksMateri.length);

    perbaruiStatusLangkahAman(
      2,
      "active",
      `2. Menyusun materi terstruktur (${totalChunk} bagian)...`
    );

    const hasilPerChunk = await jalankanDenganBatasParalel(chunksMateri, 2, async (chunkTeks, idx) => {
      perbaruiStatusLangkahAman(
        2,
        "active",
        `2. Menyusun sub-bab, rumus & konsep (${idx + 1}/${totalChunk})...`
      );
      return await prosesSatuChunkMateri(chunkTeks, idx, totalChunk, arahanPenyajianUser);
    });

    const dataMateri =
      typeof gabungkanDanDeduplikasiMateri === "function"
        ? gabungkanDanDeduplikasiMateri(hasilPerChunk)
        : hasilPerChunk[0];

    dataMateri.teks_sumber = gabunganSumber.slice(0, 48000);
    const konteksBersih = susunKonteksAkademikBersih(dataMateri);

    perbaruiStatusLangkahAman(2, "done", "2. Materi utama, rumus & istilah kunci selesai");
    perbaruiStatusLangkahAman(3, "active", "3. Menyusun W Tips, visual interaktif, minigame & soal...");

    const jmlMudah = Math.max(1, Math.round(jumlahSoalTarget * 0.34));
    const jmlSedang = Math.max(1, Math.round(jumlahSoalTarget * 0.4));
    const jmlSulit = Math.max(1, jumlahSoalTarget - jmlMudah - jmlSedang);

    let progresMudah = 0;
    let progresSedang = 0;
    let progresSulit = 0;

    const updateProgresSoal = () => {
      const totalJadi = progresMudah + progresSedang + progresSulit;
      perbaruiStatusLangkahAman(
        3,
        "active",
        `3. Menyusun W Tips, minigame & kuis (${Math.min(totalJadi, jumlahSoalTarget)}/${jumlahSoalTarget} soal)...`
      );
    };

    const [wTipsHasil, minigameHasil, visualHasil, soalMudah, soalSedang, soalSulit] =
      await Promise.all([
        typeof buatDataWTipsTerstruktur === "function"
          ? buatDataWTipsTerstruktur(dataMateri, konteksBersih)
          : typeof konversiTipsLamaKeWTips === "function"
          ? konversiTipsLamaKeWTips(dataMateri)
          : [],
        typeof buatDataMinigameSubbab === "function"
          ? buatDataMinigameSubbab(dataMateri, konteksBersih)
          : typeof bangunFallbackMinigameSubbab === "function"
          ? bangunFallbackMinigameSubbab(dataMateri)
          : [],
        bangunVisualInteraktifAman(dataMateri, konteksBersih),
        typeof buatPaketSoalTerarah === "function"
          ? buatPaketSoalTerarah(
              "tier-ringan",
              "MUDAH",
              jmlMudah,
              dataMateri.judul,
              dataMateri.bidang,
              konteksBersih,
              (n) => {
                progresMudah = n;
                updateProgresSoal();
              }
            )
          : [],
        typeof buatPaketSoalTerarah === "function"
          ? buatPaketSoalTerarah(
              "tier-menengah",
              "SEDANG",
              jmlSedang,
              dataMateri.judul,
              dataMateri.bidang,
              konteksBersih,
              (n) => {
                progresSedang = n;
                updateProgresSoal();
              }
            )
          : [],
        typeof buatPaketSoalTerarah === "function"
          ? buatPaketSoalTerarah(
              "tier-kompleks",
              "SULIT",
              jmlSulit,
              dataMateri.judul,
              dataMateri.bidang,
              konteksBersih,
              (n) => {
                progresSulit = n;
                updateProgresSoal();
              }
            )
          : []
      ]);

    dataMateri.w_tips = Array.isArray(wTipsHasil) ? wTipsHasil : [];
    dataMateri.subbab_minigame = Array.isArray(minigameHasil) ? minigameHasil : [];
    dataMateri.visual_interaktif = visualHasil;
    dataMateri.kuis = [...soalMudah, ...soalSedang, ...soalSulit].slice(0, jumlahSoalTarget);

    perbaruiStatusLangkahAman(3, "done", "3. Seluruh materi, W Tips & kuis siap!");

    if (typeof sudahDidownload !== "undefined") sudahDidownload = false;
    if (typeof simpanKeRiwayat === "function") simpanKeRiwayat(dataMateri);
    if (typeof simpanDraftAktif === "function") simpanDraftAktif(dataMateri);
    if (typeof tampilkanRuangBelajar === "function") {
      tampilkanRuangBelajar(dataMateri);
    }
  } catch (err) {
    console.error("Kesalahan fatal saat memproses materi:", err);
    alert(`Terjadi kendala saat memproses materi: ${err?.message || "Kesalahan tidak diketahui"}`);
  } finally {
    isSedangMemprosesBelajar = false;
    if (btnGenerate) {
      btnGenerate.disabled = false;
      btnGenerate.style.opacity = "1";
    }
    if (loadingBox) {
      loadingBox.classList.add("hidden");
    }
  }
}