// =========================================================
// GENERATOR SOAL TERARAH 5 OPSI (A–E) & PENGACAK KUNCI OTOMATIS
// =========================================================

function acakOpsiDanKunci(opsiList, idxBenarAsli, prevIdxBenar = -1) {
  const bersih = opsiList.slice(0, 5).map((op, i) => ({
    text: String(op || "")
      .replace(/^[A-E][.)\]]\s*/i, "")
      .trim(),
    isCorrect: i === (idxBenarAsli >= 0 && idxBenarAsli < 5 ? idxBenarAsli : 0)
  }));

  let kandidat = bersih.slice();
  let hasilIdx = kandidat.findIndex(item => item.isCorrect);

  for (let attempt = 0; attempt < 8; attempt++) {
    kandidat = bersih.slice();
    for (let i = kandidat.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [kandidat[i], kandidat[j]] = [kandidat[j], kandidat[i]];
    }
    hasilIdx = kandidat.findIndex(item => item.isCorrect);
    if (hasilIdx !== prevIdxBenar) break;
  }

  return {
    opsi: kandidat.map(item => item.text),
    jawaban_benar: hasilIdx >= 0 ? hasilIdx : 0
  };
}

function ekstrakBagianSoal(blok, tag, daftarTagBerikut) {
  const penanda = `===${tag}===`;
  const idxMulai = blok.indexOf(penanda);
  if (idxMulai === -1) return "";

  const startPos = idxMulai + penanda.length;
  let endPos = blok.length;

  for (const nextTag of daftarTagBerikut) {
    const nextPenanda = `===${nextTag}===`;
    const found = blok.indexOf(nextPenanda, startPos);
    if (found !== -1 && found < endPos) {
      endPos = found;
    }
  }

  return blok.slice(startPos, endPos).trim();
}

function parseBlokSoalTerstruktur(rawTeks, tingkatDefault, prevIdxBenarStart = -1) {
  const teks = String(rawTeks || "")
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
      const jsonClean = typeof bersihkanStringJSON === "function" ? bersihkanStringJSON(teks) : teks;
      const parsed = JSON.parse(jsonClean);
      const arr = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.soal) ? parsed.soal : []);

      for (const item of arr) {
        if (!item || typeof item.pertanyaan !== "string" || !Array.isArray(item.opsi) || item.opsi.length < 5) continue;
        if (polaMetaTerlarang.test(item.pertanyaan)) continue;

        const teracak = acakOpsiDanKunci(item.opsi, Number(item.jawaban_benar) || 0, prevIdx);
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
- Menguji definisi, simbol, fungsi dasar, identifikasi konsep, atau perhitungan satu langkah sederhana dari materi.`,
    "SEDANG": `TINGKAT SEDANG (Penerapan Konsep & Hubungan Antarbagian):
- Menguji penerapan rumus/prinsip pada situasi baru, perbandingan dua konsep, atau penentuan langkah yang tepat.`,
    "SULIT": `TINGKAT SULIT / HOTS (Analisis Kasus, Evaluasi & Sintesis Multi-Langkah):
- Sajikan studi kasus, data percobaan, atau permasalahan kontekstual yang menuntut analisis mendalam sebelum menyimpulkan jawaban.`
  };

  const terkumpul = [];
  const tiers = [tierAwal, "tier-menengah", "tier-kompleks"];

  for (let attempt = 0; attempt < 3 && terkumpul.length < jumlahTarget; attempt++) {
    const sisa = jumlahTarget - terkumpul.length;
    const daftarSudahAda = terkumpul.length > 0
      ? `\nJANGAN MENGULANG PERTANYAAN BERIKUT:\n${terkumpul.map((s, i) => `${i + 1}. ${s.pertanyaan}`).join("\n")}\n`
      : "";

    const promptKuis = `Kamu adalah pembuat soal ujian SMA/UTBK-SNBT profesional untuk mata pelajaran ${mapel}.
Buat tepat ${sisa} soal pilihan ganda 5 OPSI (A, B, C, D, E) tingkat ${tingkat} dalam BAHASA INDONESIA yang 100% menguji substansi akademik materi berikut.

${panduanTingkat[tingkat] || panduanTingkat.SEDANG}
${daftarSudahAda}

ATURAN MUTLAK:
1. WAJIB 5 OPSI JAWABAN (OPSI_A sampai OPSI_E): Setiap soal harus memiliki tepat 5 pilihan jawaban yang masuk akal, homogen, setara panjangnya, dan hanya 1 jawaban paling benar.
2. DISTRIBUSI KUNCI ACAK: Variasikan letak jawaban benar secara merata di antara A, B, C, D, dan E (JANGAN semua A atau semua C).
3. FORMAT MATEMATIKA/SAINS: Gunakan LaTeX $...$ untuk rumus atau simbol ilmiah (contoh: $\\frac{1}{2}mv^2$).
4. GUNAKAN FORMAT PEMISAH TAG BERIKUT (JANGAN gunakan JSON atau Markdown codeblock):

===SOAL_BARU===
===PERTANYAAN===
Tulis pertanyaan lengkap di sini
===OPSI_A===
Teks pilihan A
===OPSI_B===
Teks pilihan B
===OPSI_C===
Teks pilihan C
===OPSI_D===
Teks pilihan D
===OPSI_E===
Teks pilihan E
===KUNCI===
A atau B atau C atau D atau E
===PEMBAHASAN===
Penjelasan langkah demi langkah mengapa kunci tersebut benar.

MATERI ACUAN ("${judulMateri}"):
"""
${konteksMateriBersih.slice(0, 11000)}
"""`;

    try {
      const raw = await panggilLiteLLM(
        tiers[attempt % tiers.length],
        [{ role: "user", content: promptKuis }],
        0.35,
        false,
        4200
      );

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
  if (!el) return;
  el.className = "step-item " + status;
  const teksAsli = customText || el.innerText.replace(/^[⏳✅⚪]\s*/, "");
  const ikon = status === "done" ? "✅" : status === "active" ? "⏳" : "⚪";
  el.innerText = `${ikon} ${teksAsli}`;
}