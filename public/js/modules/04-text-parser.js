// =========================================================
// PEMBERSIH & PARSER SECTION (ANTI BOCOR THINKING / BAHASA INGGRIS / TAG XML)
// =========================================================

function bersihkanNoiseDanTag(teks) {
<<<<<<< HEAD
  let s = typeof teks === "string" ? teks : String(teks || "");

  // 1. Hapus blok <think>...</think> maupun <think> yang terpotong tanpa penutup
  s = s.replace(/<think>[\s\S]*?<\/think>/gi, "");
  s = s.replace(/<think>[\s\S]*$/gi, "");
  s = s.replace(/<\/think>/gi, "");

  // 2. Hapus code fence & tag XML/marker bocor
  s = s
    .replace(/```[a-zA-Z]*\n?/g, "")
    .replace(/```/g, "")
    .replace(/<\/?(?:JUDUL|BIDANG|MAPEL|RINGKASAN|DEFINISI|ISTILAH|ISTILAH_KUNCI|RUMUS_UTAMA|MATERI_LENGKAP|TIPS_CEPAT|VIDEO_YOUTUBE|TOKOH|ARTI|BAB|SUBJUDUL|PENJELASAN|CONTOH|PENGAYAAN|TIP|JUDUL_TIP|ISI_TIP|VIDEO|TOPIK_VIDEO|FOKUS_VIDEO|KATA_KUNCI|think|thought|reasoning)>/gi, "")
    .replace(/\*{3,}/g, "");

  // 3. Perbaiki tanda bold (**) yang ganjil per baris agar tidak tampil mentah sebagai **teks
  s = s
    .split("\n")
    .map(baris => {
      const jumlahBintangGanda = (baris.match(/\*\*/g) || []).length;
      if (jumlahBintangGanda % 2 !== 0) {
        return baris.replace(/\*\*/g, "");
      }
      return baris;
    })
    .join("\n");

  return s.trim();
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
    .replace(/<think>[\s\S]*$/gi, "")
    .replace(/`/g, "")
    .replace(/\\\[/g, "$$")
    .replace(/\\\]/g, "$$")
    .replace(/\\\(/g, "$")
    .replace(/\\\)/g, "$")
    .trim();

  s = s
    .replace(/^\$\$\s*/, "")
    .replace(/\s*\$\$$/, "")
    .replace(/^\$\s*/, "")
    .replace(/\s*\$$/, "")
    .trim();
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
=======
  let hasil = typeof teks === "string" ? teks : String(teks || "");

  // 1. Hapus blok reasoning/thinking tertutup maupun tag yatim yang bocor
  hasil = hasil
    .replace(/<(?:think|thinking|reasoning|reflection)>[\s\S]*?<\/(?:think|thinking|reasoning|reflection)>/gi, "")
    .replace(/<\/?(?:think|thinking|reasoning|reflection)>/gi, "");

  // 2. Hapus markdown code fence pembungkus luar tanpa merusak inline code biasa
  hasil = hasil
    .replace(/```[a-zA-Z0-9_-]*\s*\n?/g, "")
    .replace(/```/g, "");

  // 3. Hapus tag XML struktural internal prompt (tetap pertahankan HTML valid seperti <div>, <span>, <table>)
  hasil = hasil.replace(
    /<\/?(?:JUDUL|MAPEL|BIDANG|RINGKASAN|DEFINISI|ISTILAH|ISTILAH_KUNCI|TOKOH|ARTI|BAB|SUBJUDUL|PENJELASAN|CONTOH|PENGAYAAN|RUMUS|RUMUS_UTAMA|MATERI|MATERI_LENGKAP|TIP|TIPS|TIPS_CEPAT|JUDUL_TIP|ISI_TIP|VIDEO|VIDEO_YOUTUBE|TOPIK_VIDEO|FOKUS_VIDEO|KATA_KUNCI|OUTPUT|RESPONSE|ANSWER|RESULT)>/gi,
    ""
  );

  // 4. Rapikan asterisk berlebih & spasi vertikal berlebihan
  return hasil
    .replace(/\*{3,}/g, "**")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function cariPosisiSection(teksUtuh, namaSection, dariIndex = 0, pakaiTerakhir = false) {
  const penandaPersis = `===${namaSection}===`;
  const idxPersis = pakaiTerakhir
    ? teksUtuh.lastIndexOf(penandaPersis)
    : teksUtuh.indexOf(penandaPersis, dariIndex);

  if (idxPersis !== -1) {
    return { index: idxPersis, length: penandaPersis.length };
  }

  const regex = new RegExp(`===\\s*${namaSection}\\s*===`, "gi");
  let match;
  let kandidat = null;
  while ((match = regex.exec(teksUtuh)) !== null) {
    if (!pakaiTerakhir && match.index >= dariIndex) {
      return { index: match.index, length: match[0].length };
    }
    if (pakaiTerakhir) {
      kandidat = { index: match.index, length: match[0].length };
    }
  }
  return kandidat;
}

function ambilBagianSection(teksUtuh, namaSection, daftarSectionBerikutnya) {
  const awal = cariPosisiSection(teksUtuh, namaSection, 0, true);
  if (!awal) return "";

  const mulaiKonten = awal.index + awal.length;
  let idxAkhir = teksUtuh.length;

  for (const nextSec of daftarSectionBerikutnya) {
    const posNext = cariPosisiSection(teksUtuh, nextSec, mulaiKonten, false);
    if (posNext && posNext.index < idxAkhir) {
      idxAkhir = posNext.index;
    }
  }

  return bersihkanNoiseDanTag(teksUtuh.slice(mulaiKonten, idxAkhir));
}

function normalisasiLatexRumus(raw) {
  let s = String(raw || "")
    .replace(/<(?:think|thinking|reasoning|reflection)>[\s\S]*?<\/(?:think|thinking|reasoning|reflection)>/gi, "")
    .replace(/<\/?(?:think|thinking|reasoning|reflection)>/gi, "")
    .replace(/`/g, "")
    .replace(/\\\[/g, "$$")
    .replace(/\\\]/g, "$$")
    .replace(/\\\(/g, "$")
    .replace(/\\\)/g, "$")
    .trim();

  // Hilangkan delimiter luar $$...$$ atau $...$ agar siap dibungkus ulang secara konsisten
  s = s
    .replace(/^\$\$\s*/, "")
    .replace(/\s*\$\$$/, "")
    .replace(/^\$\s*/, "")
    .replace(/\s*\$$/, "")
    .trim();

  // Perbaiki command LaTeX yang double-escaped (\\frac -> \frac) tanpa merusak \\ ganti baris matriks
  s = s.replace(
    /\\\\(frac|dfrac|tfrac|sqrt|sum|prod|int|lim|sin|cos|tan|cot|sec|csc|log|ln|exp|alpha|beta|gamma|delta|epsilon|theta|lambda|mu|pi|rho|sigma|tau|phi|omega|Delta|Gamma|Theta|Lambda|Pi|Sigma|Omega|cdot|times|div|pm|mp|neq|leq|geq|approx|equiv|propto|infty|partial|nabla|rightarrow|leftarrow|leftrightarrow|Rightarrow|Leftarrow|Leftrightarrow|text|mathrm|mathbf|mathit|mathcal|left|right|big|Big|bar|vec|hat|tilde|overline|underline|binom|choose)\b/g,
    "\\$1"
  );

  // Hapus tanda baca penutup kalimat yang menempel di ujung rumus tunggal
  s = s.replace(/[.,;]+$/, "").trim();

  return s;
}

function parseBlokRumusUtama(rawRumus) {
  if (!rawRumus) return [];
  const cekKosong = rawRumus.trim();
  if (/TIDAK[_\s]+ADA/i.test(cekKosong) || /^tidak\s+ada\s+rumus/i.test(cekKosong)) {
    return [];
  }

  const hasil = [];
  const blokList = rawRumus.split(/---+|\n(?=###\s+)/).map(b => b.trim()).filter(Boolean);

  for (const blok of blokList) {
    const baris = blok.split(/\n+/).map(l => l.trim()).filter(Boolean);
    if (baris.length === 0) continue;

    let nama = "";
    let rumusLatex = "";
    let turunan = "";
    const simbolList = [];
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
    let kapanDipakai = "";

    for (const line of baris) {
      if (/^###\s+/.test(line)) {
        nama = line.replace(/^###\s+(?:\d+[.)]\s*)?/, "").replace(/\*\*/g, "").trim();
      } else if (/^(?:[-*•]\s*)?(?:\*\*)?Nama\s*Rumus(?:\*\*)?\s*:/i.test(line)) {
        nama = line.replace(/^(?:[-*•]\s*)?(?:\*\*)?Nama\s*Rumus(?:\*\*)?\s*:/i, "").replace(/\*\*/g, "").trim();
<<<<<<< HEAD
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
=======
      } else if (/^(?:[-*•]\s*)?(?:\*\*)?Rumus(?:\s*Utama)?(?:\*\*)?\s*:/i.test(line)) {
        rumusLatex = normalisasiLatexRumus(
          line.replace(/^(?:[-*•]\s*)?(?:\*\*)?Rumus(?:\s*Utama)?(?:\*\*)?\s*:/i, "")
        );
      } else if (/^(?:[-*•]\s*)?(?:\*\*)?(?:Rumus\s*Turunan|Turunan|Variasi)(?:\*\*)?\s*:/i.test(line)) {
        turunan = line
          .replace(/^(?:[-*•]\s*)?(?:\*\*)?(?:Rumus\s*Turunan|Turunan|Variasi)(?:\*\*)?\s*:/i, "")
          .trim();
      } else if (/^(?:[-*•]\s*)?(?:\*\*)?(?:Keterangan\s*Simbol|Simbol)(?:\*\*)?\s*:/i.test(line)) {
        const rawSim = line
          .replace(/^(?:[-*•]\s*)?(?:\*\*)?(?:Keterangan\s*Simbol|Simbol)(?:\*\*)?\s*:/i, "")
          .trim();
        rawSim.split(/[;|]/).forEach(part => {
          const p = part.trim();
          if (!p) return;
          const eqMatch = p.match(/^(.+?)\s*(?:=|:|–|-)\s*(.+)$/);
          if (eqMatch) {
            simbolList.push({
              simbol: eqMatch[1].trim(),
              arti: eqMatch[2].trim()
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
            });
          } else {
            simbolList.push({ simbol: "", arti: p });
          }
        });
<<<<<<< HEAD
      } else if (/^(?:[-*•]\s*)?(?:\*\*)?(?:Kapan\s*Dipakai|Kegunaan)(?:\*\*)?\s*:/i.test(line)) {
        kapanDipakai = line.replace(/^(?:[-*•]\s*)?(?:\*\*)?(?:Kapan\s*Dipakai|Kegunaan)(?:\*\*)?\s*:/i, "").replace(/\*\*/g, "").trim();
      } else if (!rumusLatex && (line.includes("$$") || line.includes("\\frac") || line.includes("\\sum") || line.includes("\\sqrt") || line.includes("="))) {
=======
      } else if (/^(?:[-*•]\s*)?(?:\*\*)?(?:Kapan\s*Dipakai|Penggunaan|Syarat\s*Batas)(?:\*\*)?\s*:/i.test(line)) {
        kapanDipakai = line
          .replace(/^(?:[-*•]\s*)?(?:\*\*)?(?:Kapan\s*Dipakai|Penggunaan|Syarat\s*Batas)(?:\*\*)?\s*:/i, "")
          .trim();
      } else if (
        !rumusLatex &&
        (line.includes("$$") || line.includes("\\frac") || line.includes("\\sum") || line.includes("\\sqrt") || line.includes("="))
      ) {
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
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

<<<<<<< HEAD
  (babMateri || []).forEach((bab) => {
    const teks = String(bab.penjelasan || "");
    const matches = teks.match(/\$\$([\s\S]+?)\$\$/g) || [];
=======
  (babMateri || []).forEach((bab, idx) => {
    const teks = String(bab?.penjelasan || "");
    const judulBabBersih = String(bab?.subjudul || `Sub-Bab ${idx + 1}`).replace(/<[^>]+>/g, "").trim();
    const matches = teks.match(/\$\$([\s\S]+?)\$\$/g) || [];

>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
    matches.forEach(m => {
      const bersih = normalisasiLatexRumus(m);
      const norm = bersih.replace(/\s+/g, "");
      if (bersih.length >= 3 && !seen.has(norm)) {
        seen.add(norm);
        ditemukan.push({
<<<<<<< HEAD
          nama: `${bab.subjudul} (Rumus ${ditemukan.length + 1})`,
          rumus_latex: bersih,
          turunan: "",
          simbol: [],
          kapan_dipakai: `Bagian dari sub-bab ${bab.subjudul}.`
=======
          nama: `${judulBabBersih} (Rumus ${ditemukan.length + 1})`,
          rumus_latex: bersih,
          turunan: "",
          simbol: [],
          kapan_dipakai: `Bagian dari sub-bab ${judulBabBersih}.`
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
        });
      }
    });
  });

  return ditemukan.slice(0, 8);
}

function parseHasilMateriTerstruktur(rawTeks) {
  let teks = (typeof rawTeks === "string" ? rawTeks : String(rawTeks || ""))
<<<<<<< HEAD
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<think>[\s\S]*$/gi, "")
    .trim();

  const posJudul = teks.indexOf("===JUDUL===");
  if (posJudul !== -1) {
    teks = teks.slice(posJudul);
=======
    .replace(/<(?:think|thinking|reasoning|reflection)>[\s\S]*?<\/(?:think|thinking|reasoning|reflection)>/gi, "")
    .replace(/<\/?(?:think|thinking|reasoning|reflection)>/gi, "")
    .trim();

  const posJudul = cariPosisiSection(teks, "JUDUL", 0, false);
  if (posJudul) {
    teks = teks.slice(posJudul.index);
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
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
<<<<<<< HEAD
    .replace(/\*\*/g, "")
=======
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
    .slice(0, 120)
    .trim();
  if (!judul) judul = "Ringkasan Materi Belajar";

  let bidang = ambilBagianSection(teks, "MAPEL", urutanSection.slice(2))
    .replace(/[\r\n]+/g, " ")
<<<<<<< HEAD
    .replace(/\*\*/g, "")
=======
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
    .slice(0, 40)
    .trim();
  if (!bidang) bidang = "Umum";

  const ringkasan = ambilBagianSection(teks, "RINGKASAN", urutanSection.slice(3));
<<<<<<< HEAD

=======
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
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
<<<<<<< HEAD
          istilah: matchBold[1].replace(/\*\*/g, "").trim(),
=======
          istilah: matchBold[1].trim(),
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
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
<<<<<<< HEAD
          judul_tip: matchBold[1].replace(/\*\*/g, "").trim(),
=======
          judul_tip: matchBold[1].trim(),
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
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
<<<<<<< HEAD
  if (teks.length <= maksKarakter) return [teks];
  const paragrafList = teks.split(/\n\n+/);
=======
  const sumber = String(teks || "");
  if (sumber.length <= maksKarakter) return [sumber];

  const paragrafList = sumber.split(/\n\n+/);
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
  const chunks = [];
  let buffer = "";

  for (const p of paragrafList) {
<<<<<<< HEAD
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
=======
    if (p.length > maksKarakter) {
      if (buffer.trim()) {
        chunks.push(buffer.trim());
        buffer = "";
      }
      for (let i = 0; i < p.length; i += maksKarakter) {
        chunks.push(p.slice(i, i + maksKarakter).trim());
      }
      continue;
    }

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
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
