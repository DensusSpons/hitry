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
  const copy = fisherYatesShuffle(arr);
  if (copy.length > 1 && copy.every((item, idx) => item === arr[idx])) {
    const pertama = copy.shift();
    copy.push(pertama);
  }
  return copy;
}

function bagiTipeMinigameShuffleBag(jumlahSubbab) {
  const total = Math.max(0, Number(jumlahSubbab) || 0);
  const hasil = [];
  let tipeTerakhir = "";

  while (hasil.length < total) {
    const bag = fisherYatesShuffle(JENIS_MINIGAME_LIST);
    if (tipeTerakhir && bag[0] === tipeTerakhir && bag.length > 1) {
      [bag[0], bag[1]] = [bag[1], bag[0]];
    }
    for (const tipe of bag) {
      if (hasil.length < total) {
        hasil.push(tipe);
        tipeTerakhir = tipe;
      }
    }
  }

  return hasil;
}

function formatTeksMinigameAman(str) {
  const mentah = String(str ?? "");
  const bersih = typeof bersihkanKarakterRumusMentah === "function"
    ? bersihkanKarakterRumusMentah(mentah)
    : mentah;
  return bersih
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function bersihkanTeksBabUntukFallback(rawPenjelasan) {
  const tanpaTag = typeof bersihkanNoiseDanTag === "function"
    ? bersihkanNoiseDanTag(rawPenjelasan || "")
    : String(rawPenjelasan || "");
  return tanpaTag
    .replace(/<[^>]+>/g, " ")
    .replace(/[#>*`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Mengonversi payload subbab_minigame dari Worker Dual-Architecture v4.0
 * ({ type, title, payload }) ke skema native frontend 08-minigame-data.js.
 */
function konversiSkemaMinigameV4KeFrontend(rawItem, bab) {
  if (!rawItem || typeof rawItem !== "object") return rawItem;
  if (rawItem.tipe_game) return rawItem;

  const v4Type = String(rawItem.type || "").toLowerCase().trim();
  const p = (rawItem.payload && typeof rawItem.payload === "object") ? rawItem.payload : rawItem;
  const subjudul = String(bab?.subjudul || "Sub-Bab Ini").trim();

  // 1. tap_match
  if (v4Type === "tap_match") {
    const rawPairs = Array.isArray(p.pairs) ? p.pairs : (Array.isArray(p.pasangan) ? p.pasangan : []);
    return {
      tipe_game: "tap_match",
      instruksi: String(p.instruction || rawItem.title || META_MINIGAME.tap_match.instruksiDefault).trim(),
      pasangan: rawPairs.map(pair => ({
        kiri: String(pair?.left ?? pair?.kiri ?? "").trim(),
        kanan: String(pair?.right ?? pair?.kanan ?? "").trim()
      }))
    };
  }

  // 2. order_sequence -> step_sequencer
  if (v4Type === "order_sequence") {
    const rawSteps = Array.isArray(p.items)
      ? p.items
      : (Array.isArray(p.steps) ? p.steps : (Array.isArray(p.langkah) ? p.langkah : []));
    return {
      tipe_game: "step_sequencer",
      instruksi: String(p.instruction || rawItem.title || META_MINIGAME.step_sequencer.instruksiDefault).trim(),
      langkah: rawSteps.map(s => String(s ?? "").trim()).filter(Boolean)
    };
  }

  // 3. true_false_blitz -> bucket_sorter
  if (v4Type === "true_false_blitz") {
    const rawStatements = Array.isArray(p.statements)
      ? p.statements
      : (Array.isArray(p.items) ? p.items : []);
    return {
      tipe_game: "bucket_sorter",
      instruksi: String(p.instruction || rawItem.title || "Pilah setiap pernyataan ke kategori Benar atau Salah!").trim(),
      kategori_a: "Benar (Sesuai Konsep)",
      kategori_b: "Salah (Miskonsepsi)",
      kartu: rawStatements
        .filter(st => st && String(st.statement ?? st.teks ?? "").trim())
        .map(st => ({
          teks: String(st.statement ?? st.teks ?? "").trim(),
          kategori: st.is_true ? "A" : "B"
        }))
    };
  }

  // 4. fill_blank -> fill_blanks
  if (v4Type === "fill_blank") {
    const template = String(p.sentence_template ?? p.sentence ?? p.kalimat ?? "").trim();
    const rawAnswers = Array.isArray(p.answers)
      ? p.answers
      : (p.answer != null ? [p.answer] : (Array.isArray(p.jawaban) ? p.jawaban : []));
    const answers = rawAnswers.map(a => String(a ?? "").trim()).filter(Boolean);
    const distractors = Array.isArray(p.distractors)
      ? p.distractors.map(d => String(d ?? "").trim()).filter(Boolean)
      : (Array.isArray(p.pengecoh) ? p.pengecoh.map(d => String(d ?? "").trim()).filter(Boolean) : []);

    let segmen = Array.isArray(p.segments) ? p.segments.map(s => String(s ?? "")) : null;
    if ((!segmen || segmen.length !== answers.length + 1) && template) {
      const parts = template.split(/\{\{\s*blank\s*\}\}|\[\s*___\s*\]|_{2,}/i);
      if (parts.length === answers.length + 1) {
        segmen = parts;
      }
    }

    return {
      tipe_game: "fill_blanks",
      instruksi: String(p.instruction || rawItem.title || META_MINIGAME.fill_blanks.instruksiDefault).trim(),
      kalimat: template,
      segmen,
      jawaban: answers,
      pengecoh: distractors.length > 0 ? distractors : ["Bukan pilihan", "Asumsi keliru"]
    };
  }

  // 5. spot_error -> spot_hoax
  if (v4Type === "spot_error") {
    const faulty = String(p.faulty_statement || "").trim();
    const correction = String(p.correction || "").trim();
    const reason = String(p.reason || "").trim();

    if (faulty && correction) {
      const faktaPendukung = (reason && reason.toLowerCase() !== correction.toLowerCase())
        ? reason
        : `Penerapan konsep ${subjudul} wajib mengikuti syarat dan definisi yang berlaku.`;

      return {
        tipe_game: "spot_hoax",
        instruksi: String(p.instruction || rawItem.title || META_MINIGAME.spot_hoax.instruksiDefault).trim(),
        pernyataan: [
          { teks: correction, hoaks: false },
          { teks: faulty, hoaks: true },
          { teks: faktaPendukung, hoaks: false }
        ],
        penjelasan_hoaks: reason || `Pernyataan tersebut keliru; pernyataan yang tepat adalah: ${correction}`
      };
    }
  }

  // 6 & 7. scenario_choice & quick_calc -> which_one
  if (v4Type === "scenario_choice" || v4Type === "quick_calc") {
    const opts = Array.isArray(p.options)
      ? p.options.map(o => String(o ?? "").trim()).filter(Boolean)
      : [];

    if (opts.length >= 2) {
      let correctIdx = -1;
      if (typeof p.correct_index === "number" && p.correct_index >= 0 && p.correct_index < opts.length) {
        correctIdx = p.correct_index;
      } else if (p.correct_value != null) {
        const targetVal = String(p.correct_value).trim().toLowerCase();
        correctIdx = opts.findIndex(o => o.toLowerCase().includes(targetVal));
      }
      if (correctIdx < 0) correctIdx = 0;

      const opsiBenar = opts[correctIdx];
      const opsiSalah = opts.find((_, i) => i !== correctIdx) || opts[1];
      const tukarPosisi = (subjudul.length + opts.length) % 2 === 1;

      const pertanyaan = v4Type === "quick_calc"
        ? `${String(p.prompt || "Hitung hasil yang tepat:").trim()}${p.formula_hint ? ` (Petunjuk: ${String(p.formula_hint).trim()})` : ""}`
        : `${p.scenario ? `${String(p.scenario).trim()} — ` : ""}${String(p.question || "Manakah analisis yang paling tepat?").trim()}`;

      return {
        tipe_game: "which_one",
        instruksi: String(p.instruction || rawItem.title || META_MINIGAME.which_one.instruksiDefault).trim(),
        pertanyaan,
        opsi_a: tukarPosisi ? opsiSalah : opsiBenar,
        opsi_b: tukarPosisi ? opsiBenar : opsiSalah,
        jawaban_benar: tukarPosisi ? "B" : "A",
        penjelasan: String(p.rationale || p.formula_hint || `Jawaban tepat sesuai konsep ${subjudul}.`).trim()
      };
    }
  }

  return rawItem;
}

function validasiDanNormalisasiItemMinigame(rawInput, tipeDefault, bab, idx, dataMateri) {
  const rawItem = konversiSkemaMinigameV4KeFrontend(rawInput, bab);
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
      return {
        tipe_game: "tap_match",
        instruksi,
        pasangan: pairs
      };
    }
  }

  if (tipe === "step_sequencer") {
    const steps = Array.isArray(rawItem?.langkah)
      ? rawItem.langkah.map(s => String(s || "").trim()).filter(Boolean).slice(0, 5)
      : [];
    if (steps.length >= 3) {
      return {
        tipe_game: "step_sequencer",
        instruksi,
        langkah: steps
      };
    }
  }

  if (tipe === "bucket_sorter") {
    const katA = String(rawItem?.kategori_a || "").trim();
    const katB = String(rawItem?.kategori_b || "").trim();
    const cards = Array.isArray(rawItem?.kartu)
      ? rawItem.kartu
          .filter(c => c && String(c.teks || "").trim() && (c.kategori === "A" || c.kategori === "B"))
          .slice(0, 6)
          .map(c => ({ teks: String(c.teks).trim(), kategori: c.kategori }))
      : [];
    const adaA = cards.some(c => c.kategori === "A");
    const adaB = cards.some(c => c.kategori === "B");
    if (katA && katB && cards.length >= 3 && adaA && adaB) {
      return {
        tipe_game: "bucket_sorter",
        instruksi,
        kategori_a: katA,
        kategori_b: katB,
        kartu: cards
      };
    }
  }

  if (tipe === "fill_blanks") {
    let segmen = Array.isArray(rawItem?.segmen) ? rawItem.segmen.map(s => String(s ?? "")) : null;
    const jawaban = Array.isArray(rawItem?.jawaban)
      ? rawItem.jawaban.map(j => String(j || "").trim()).filter(Boolean).slice(0, 3)
      : [];
    const pengecoh = Array.isArray(rawItem?.pengecoh)
      ? rawItem.pengecoh.map(p => String(p || "").trim()).filter(Boolean).slice(0, 3)
      : [];

    if ((!segmen || segmen.length !== jawaban.length + 1) && typeof rawItem?.kalimat === "string") {
      const splitTpl = rawItem.kalimat.split(/\{\{\s*blank\s*\}\}|\[\s*___\s*\]|_{2,}/i);
      if (splitTpl.length === jawaban.length + 1) {
        segmen = splitTpl;
      }
    }

    if (segmen && segmen.length === jawaban.length + 1 && jawaban.length >= 1) {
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
        penjelasan_hoaks: String(
          rawItem?.penjelasan_hoaks || "Pernyataan tersebut bertentangan dengan konsep utama pada sub-bab ini."
        ).trim()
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
  const teksBersih = bersihkanTeksBabUntukFallback(bab?.penjelasan || "");
  const kalimatList = teksBersih
    .split(/(?<=[.!?])\s+|\n+/)
    .map(s => s.trim())
    .filter(s => s.length >= 18 && s.length <= 165);

  const definisiList = Array.isArray(dataMateri?.definisi_kunci) ? dataMateri.definisi_kunci : [];
  const rumusList = Array.isArray(dataMateri?.rumus_utama) ? dataMateri.rumus_utama : [];

  if (tipeDitugaskan === "tap_match") {
    const pasangan = [];
    for (let i = 0; i < definisiList.length && pasangan.length < 3; i++) {
      const d = definisiList[(idx + i) % definisiList.length];
      if (d?.istilah && d?.definisi) {
        pasangan.push({
          kiri: String(d.istilah).slice(0, 42),
          kanan: String(d.definisi).slice(0, 78)
        });
      }
    }
    while (pasangan.length < 3) {
      const ke = pasangan.length + 1;
      pasangan.push({
        kiri: ke === 1 ? "Fokus Utama" : ke === 2 ? "Syarat Konsep" : "Tujuan Analisis",
        kanan: ke === 1
          ? `Inti pembahasan ${subjudul.slice(0, 48)}`
          : ke === 2
          ? "Memenuhi aturan dasar pada materi"
          : "Menghindari kesalahan penerapan rumus"
      });
    }
    return {
      tipe_game: "tap_match",
      instruksi: META_MINIGAME.tap_match.instruksiDefault,
      pasangan
    };
  }

  if (tipeDitugaskan === "step_sequencer") {
    const langkah = kalimatList.length >= 3
      ? kalimatList.slice(0, 4).map((k, i) => `Tahap ${i + 1}: ${k.slice(0, 95)}`)
      : [
          `Identifikasi konsep pokok pada ${subjudul}`,
          "Tentukan variabel atau aturan yang berlaku",
          "Terapkan langkah penyelesaian secara sistematis",
          "Verifikasi kesesuaian hasil dengan syarat konsep"
        ];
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
        {
          teks: `Dalam ${subjudul}, seluruh aturan dan syarat konsep boleh diabaikan karena hasilnya selalu sama.`,
          hoaks: true
        },
        { teks: fakta2, hoaks: false }
      ],
      penjelasan_hoaks: `Pernyataan tersebut keliru karena setiap konsep pada ${subjudul} memiliki syarat dan aturan yang wajib dipenuhi.`
    };
  }

  if (tipeDitugaskan === "formula_builder") {
    const r = rumusList[idx % Math.max(1, rumusList.length)];
    if (r && Array.isArray(r.simbol) && r.simbol.length >= 2) {
      const formatSimbol = (val) => typeof formatInlineMathSafe === "function"
        ? formatInlineMathSafe(val)
        : String(val || "");
      const tokens = [
        String(r.nama || "Rumus").slice(0, 22),
        "→",
        ...r.simbol.slice(0, 3).map(s => formatSimbol(s.simbol || String(s.arti || "").slice(0, 18)))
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
    const ringkasIsi = bersihkanTeksBabUntukFallback(bab.penjelasan || "").slice(0, 480);
    return `Sub-bab ${idx + 1} [tipe_game: "${daftarTipe[idx]}"]: "${bab.subjudul}"\nRingkasan isi: ${ringkasIsi}`;
  }).join("\n\n");

  const promptMinigame = `Kamu adalah perancang micro-learning interaktif untuk siswa SMA/UTBK di Indonesia.
Berdasarkan materi "${dataMateri.judul}" (${dataMateri.bidang}) berikut:
"""
${String(konteksBersih || "").slice(0, 6500)}
"""

Buat tepat ${babList.length} minigame singkat (1 minigame untuk setiap sub-bab di bawah) sesuai "tipe_game" yang sudah ditetapkan pada masing-masing sub-bab.
Gunakan 100% Bahasa Indonesia yang jelas dan singkat (gunakan LaTeX $...$ untuk simbol/rumus).

ATURAN STRUKTUR JSON TIAP TIPE GAME:
- Jika "tap_match": { "tipe_game": "tap_match", "instruksi": "...", "pasangan": [ { "kiri": "...", "kanan": "..." } ] } (3-4 pasang singkat)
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