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
