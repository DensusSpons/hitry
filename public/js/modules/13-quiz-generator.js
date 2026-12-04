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
