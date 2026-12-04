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
