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
