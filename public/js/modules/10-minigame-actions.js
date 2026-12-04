    function aksiTapMatch(idx, side, pos) {
      const mg = minigameSubbabList[idx];
      const st = minigameStateMap[idx];
      if (!mg || !st || st.completed || st.wrongLeft !== null || st.wrongRight !== null) return;

      if (side === "left") {
        st.selectedLeft = (st.selectedLeft === pos) ? null : pos;
      } else {
        st.selectedRight = (st.selectedRight === pos) ? null : pos;
      }

      if (st.selectedLeft !== null && st.selectedRight !== null) {
        const lItem = st.leftItems[st.selectedLeft];
        const rItem = st.rightItems[st.selectedRight];
        if (lItem && rItem && lItem.pairId === rItem.pairId) {
          st.matchedPairs.add(lItem.pairId);
          st.selectedLeft = null;
          st.selectedRight = null;
          if (st.matchedPairs.size >= mg.pasangan.length) {
            st.completed = true;
            tandaiMinigameTuntas(idx);
          }
          renderMinigameSubbab(idx);
        } else {
          st.wrongLeft = st.selectedLeft;
          st.wrongRight = st.selectedRight;
          renderMinigameSubbab(idx);
          setTimeout(() => {
            st.wrongLeft = null;
            st.wrongRight = null;
            st.selectedLeft = null;
            st.selectedRight = null;
            renderMinigameSubbab(idx);
          }, 450);
        }
        return;
      }

      renderMinigameSubbab(idx);
    }

    function aksiStepSequencer(idx, pos) {
      const mg = minigameSubbabList[idx];
      const st = minigameStateMap[idx];
      if (!mg || !st || st.completed || st.wrongCardPos !== null) return;

      const card = st.cards[pos];
      if (!card || card.stepIdx < st.nextStep) return;

      if (card.stepIdx === st.nextStep) {
        st.nextStep++;
        if (st.nextStep >= mg.langkah.length) {
          st.completed = true;
          tandaiMinigameTuntas(idx);
        }
        renderMinigameSubbab(idx);
      } else {
        st.wrongCardPos = pos;
        renderMinigameSubbab(idx);
        setTimeout(() => {
          st.wrongCardPos = null;
          renderMinigameSubbab(idx);
        }, 450);
      }
    }

    function aksiBucketSorter(idx, kategoriDipilih) {
      const mg = minigameSubbabList[idx];
      const st = minigameStateMap[idx];
      if (!mg || !st || st.completed || st.cardStatus !== "idle") return;

      const current = st.deck[st.cursor];
      if (!current) return;

      if (current.kategori === kategoriDipilih) {
        st.cardStatus = "ok";
        renderMinigameSubbab(idx);
        setTimeout(() => {
          st.cursor++;
          st.cardStatus = "idle";
          if (st.cursor >= st.deck.length) {
            st.completed = true;
            tandaiMinigameTuntas(idx);
          }
          renderMinigameSubbab(idx);
        }, 280);
      } else {
        st.cardStatus = "wrong";
        st.wrongBtn = kategoriDipilih;
        renderMinigameSubbab(idx);
        setTimeout(() => {
          st.cardStatus = "idle";
          st.wrongBtn = null;
          renderMinigameSubbab(idx);
        }, 450);
      }
    }

    function aksiPilihKataRumpang(idx, chipId) {
      const mg = minigameSubbabList[idx];
      const st = minigameStateMap[idx];
      if (!mg || !st || st.completed || st.wrongSlots.size > 0) return;

      const emptySlotIdx = st.slots.findIndex(s => s === null);
      if (emptySlotIdx === -1) return;

      const chip = st.pool.find(c => c.chipId === chipId);
      if (!chip) return;

      st.slots[emptySlotIdx] = chip;

      // Auto-validasi jika seluruh slot sudah terisi
      if (st.slots.every(s => s !== null)) {
        const salahIdxList = [];
        st.slots.forEach((filled, sIdx) => {
          if (filled.text !== mg.jawaban[sIdx]) {
            salahIdxList.push(sIdx);
          }
        });

        if (salahIdxList.length === 0) {
          st.completed = true;
          tandaiMinigameTuntas(idx);
          renderMinigameSubbab(idx);
        } else {
          st.wrongSlots = new Set(salahIdxList);
          renderMinigameSubbab(idx);
          setTimeout(() => {
            salahIdxList.forEach(sIdx => {
              st.slots[sIdx] = null;
            });
            st.wrongSlots = new Set();
            renderMinigameSubbab(idx);
          }, 520);
        }
        return;
      }

      renderMinigameSubbab(idx);
    }

    function aksiHapusSlotRumpang(idx, slotIdx) {
      const st = minigameStateMap[idx];
      if (!st || st.completed || st.wrongSlots.size > 0) return;
      if (st.slots[slotIdx] !== null) {
        st.slots[slotIdx] = null;
        renderMinigameSubbab(idx);
      }
    }

    function aksiSpotHoax(idx, itemId) {
      const mg = minigameSubbabList[idx];
      const st = minigameStateMap[idx];
      if (!mg || !st || st.completed || st.wrongItemId !== null) return;

      const target = st.items.find(it => it.id === itemId);
      if (!target) return;

      if (target.hoaks) {
        st.completed = true;
        tandaiMinigameTuntas(idx);
        renderMinigameSubbab(idx);
      } else {
        st.wrongItemId = itemId;
        renderMinigameSubbab(idx);
        setTimeout(() => {
          st.wrongItemId = null;
          renderMinigameSubbab(idx);
        }, 500);
      }
    }

    function aksiTambahBlokBuilder(idx, tokenId) {
      const mg = minigameSubbabList[idx];
      const st = minigameStateMap[idx];
      if (!mg || !st || st.completed || st.trayWrong) return;

      if (st.assembled.length >= mg.urutan_benar.length) return;
      const tok = st.bank.find(b => b.tokenId === tokenId);
      if (!tok) return;

      st.assembled.push(tok);

      if (st.assembled.length === mg.urutan_benar.length) {
        const cocokSemua = st.assembled.every((t, i) => t.text === mg.urutan_benar[i]);
        if (cocokSemua) {
          st.completed = true;
          tandaiMinigameTuntas(idx);
          renderMinigameSubbab(idx);
        } else {
          st.trayWrong = true;
          renderMinigameSubbab(idx);
          setTimeout(() => {
            // Kembalikan blok yang posisinya salah agar mudah diperbaiki
            st.assembled = st.assembled.filter((t, i) => t.text === mg.urutan_benar[i]);
            st.trayWrong = false;
            renderMinigameSubbab(idx);
          }, 520);
        }
        return;
      }

      renderMinigameSubbab(idx);
    }

    function aksiHapusBlokBuilder(idx, pos) {
      const st = minigameStateMap[idx];
      if (!st || st.completed || st.trayWrong) return;
      if (pos >= 0 && pos < st.assembled.length) {
        st.assembled.splice(pos, 1);
        renderMinigameSubbab(idx);
      }
    }

    function aksiWhichOne(idx, pilihan) {
      const mg = minigameSubbabList[idx];
      const st = minigameStateMap[idx];
      if (!mg || !st || st.completed || st.wrongChoice !== null) return;

      if (pilihan === mg.jawaban_benar) {
        st.chosen = pilihan;
        st.completed = true;
        tandaiMinigameTuntas(idx);
        renderMinigameSubbab(idx);
      } else {
        st.wrongChoice = pilihan;
        renderMinigameSubbab(idx);
        setTimeout(() => {
          st.wrongChoice = null;
          renderMinigameSubbab(idx);
        }, 450);
      }
    }

    function bukaDemoWTips() {
      const demoMateri = {
        judul: "Strategi Taktis Matematika & IPA UTBK (Demo W Tips)",
        bidang: "Demo W Tips",
        ringkasan_eksekutif: "Halaman demo interaktif untuk menguji komponen W Tips: filter kategori tag, toggle Mode SKS Pra-Ujian, perbandingan Cara Biasa (L) vs W Way, Jembatan Keledai, dan rendering rumus matematika LaTeX.",
        rumus_utama: [
          {
            nama: "Rata-Rata (Mean) Data Berkelompok",
            rumus_latex: "\\bar{x} = \\frac{\\sum (f_i \\cdot x_i)}{\\sum f_i}",
            turunan: "Data Tunggal: $\\bar{x} = \\frac{\\sum x_i}{n}$  |  Rata-rata Sementara: $\\bar{x} = \\bar{x}_s + \\frac{\\sum f_i d_i}{\\sum f_i}$",
            simbol: [
              { simbol: "$\\bar{x}$", arti: "Nilai rata-rata (mean)" },
              { simbol: "$f_i$", arti: "Frekuensi kelas ke-$i$" },
              { simbol: "$x_i$", arti: "Nilai tengah kelas ke-$i$" }
            ],
            kapan_dipakai: "Gunakan untuk menghitung pusat distribusi data dalam tabel distribusi frekuensi."
          },
          {
            nama: "Modus Data Berkelompok",
            rumus_latex: "Mo = T_b + \\left(\\frac{d_1}{d_1 + d_2}\\right) \\cdot p",
            turunan: "Tepi Bawah: $T_b = \\text{Batas Bawah} - 0{,}5$",
            simbol: [
              { simbol: "$T_b$", arti: "Tepi bawah kelas modus" },
              { simbol: "$d_1$", arti: "Selisih frekuensi kelas modus dengan kelas sebelumnya" },
              { simbol: "$d_2$", arti: "Selisih frekuensi kelas modus dengan kelas sesudahnya" },
              { simbol: "$p$", arti: "Panjang interval kelas" }
            ],
            kapan_dipakai: "Gunakan saat mencari nilai yang paling sering muncul pada data berkelompok."
          },
          {
            nama: "Varians & Simpangan Baku Data Kelompok",
            rumus_latex: "s^2 = \\frac{\\sum f_i (x_i - \\bar{x})^2}{\\sum f_i}",
            turunan: "Simpangan Baku: $s = \\sqrt{s^2} = \\sqrt{\\frac{\\sum f_i (x_i - \\bar{x})^2}{\\sum f_i}}$",
            simbol: [
              { simbol: "$s^2$", arti: "Varians (ragam)" },
              { simbol: "$s$", arti: "Simpangan baku (standar deviasi)" },
              { simbol: "$x_i - \\bar{x}$", arti: "Simpangan tiap nilai tengah terhadap mean" }
            ],
            kapan_dipakai: "Gunakan untuk mengukur seberapa jauh penyebaran data terhadap nilai rata-ratanya."
          }
        ],
        definisi_kunci: [
          { istilah: "W Way", definisi: "Pendekatan penyelesaian soal berbasis pola, intuisi visual, dan efisiensi waktu." },
          { istilah: "Mode SKS", definisi: "Filter kilat pra-ujian yang hanya menampilkan #JembatanKeledai dan #AntiJebakan." }
        ],
        bab_materi: [
          {
            subjudul: "Panduan Penggunaan Fitur W Tips & Minigame",
            penjelasan: "Ketuk tab **⚡ W Tips** di bagian atas untuk melihat 6 kartu taktis yang mewakili seluruh kategori tag (`#Shortcut`, `#JembatanKeledai`, `#KonsepInti`, `#AntiJebakan`, `#Analogi`, `#Mindset`). Coba aktifkan tombol **⚡ Mode SKS (Pra-Ujian)** untuk melihat filter otomatis pra-ujian, atau mainkan minigame interaktif di setiap sub-bab!"
          },
          {
            subjudul: "Ukuran Pemusatan Data Berkelompok (Mean & Modus)",
            penjelasan: "Pada tabel distribusi frekuensi data berkelompok, **Mean** ($\\bar{x}$) dihitung menggunakan nilai tengah tiap kelas ($x_i$) dikalikan frekuensinya ($f_i$), lalu dibagi total frekuensi $\\sum f_i$. Sementara itu, **Modus** ($Mo$) terletak pada kelas dengan frekuensi tertinggi dan dihitung memakai tepi bawah $T_b$ serta selisih frekuensi $d_1$ dan $d_2$."
          },
          {
            subjudul: "Diskriminan & Akar Persamaan Kuadrat",
            penjelasan: "Bentuk umum persamaan kuadrat adalah $ax^2 + bx + c = 0$ dengan $a \\neq 0$. Nilai **Diskriminan** $D = b^2 - 4ac$ menentukan jenis akar: jika $D > 0$ terdapat dua akar real berbeda, jika $D = 0$ terdapat satu akar real kembar, dan jika $D < 0$ tidak memiliki akar real (grafik parabola tidak memotong sumbu-X)."
          },
          {
            subjudul: "Pereaksi Pembatas dalam Stoikiometri Kimia",
            penjelasan: "Dalam reaksi kimia setara, **pereaksi pembatas** adalah reaktan yang lebih dulu habis bereaksi sehingga membatasi jumlah produk yang terbentuk. Untuk menentukannya, ubah seluruh data zat menjadi satuan **mol**, lalu bagi masing-masing mol dengan **koefisien reaksinya**; hasil bagi terkecil merupakan pereaksi pembatas."
          }
        ],
        minigame_subbab: [
          {
            tipe_game: "tap_match",
            instruksi: "Ketuk kartu kategori W Tips di kiri lalu ketuk fungsi utamanya di kanan.",
            pasangan: [
              { kiri: "#Shortcut", kanan: "Rumus cepat hemat waktu hitung" },
              { kiri: "#JembatanKeledai", kanan: "Singkatan & cerita mnemonik hafalan" },
              { kiri: "#AntiJebakan", kanan: "Penangkal kesalahan klasik ujian" },
              { kiri: "#Analogi", kanan: "Perumpamaan konsep kehidupan nyata" }
            ]
          },
          {
            tipe_game: "formula_builder",
            instruksi: "Ketuk potongan simbol di bawah untuk merakit rumus Modus Data Berkelompok.",
            label_target: "Rakit rumus Modus ($Mo$):",
            urutan_benar: ["$Mo$", "$=$", "$T_b$", "$+$", "$\\left(\\frac{d_1}{d_1+d_2}\\right)$", "$\\cdot p$"],
            pengecoh: ["$\\sum f_i$", "$- 0{,}5$"]
          },
          {
            tipe_game: "spot_hoax",
            instruksi: "Detektif Jebakan: Ketuk 1 pernyataan yang SALAH tentang persamaan kuadrat!",
            pernyataan: [
              { teks: "Jika $D > 0$, grafik parabola memotong sumbu-X di dua titik berbeda.", hoaks: false },
              { teks: "Nilai $\\sqrt{(-5)^2}$ selalu sama dengan $-5$ karena akar dan kuadrat saling meniadakan.", hoaks: true },
              { teks: "Jika $D = 0$, persamaan kuadrat memiliki dua akar real yang kembar.", hoaks: false }
            ],
            penjelasan_hoaks: "Keliru! Berdasarkan sifat nilai mutlak, $\\sqrt{x^2} = |x|$, sehingga $\\sqrt{(-5)^2} = |-5| = 5$, bukan $-5$."
          },
          {
            tipe_game: "step_sequencer",
            instruksi: "Ketuk 4 langkah menentukan Pereaksi Pembatas dari awal hingga akhir.",
            langkah: [
              "Setarakan koefisien seluruh zat pada persamaan reaksi kimia.",
              "Konversi massa atau volume tiap reaktan menjadi satuan mol.",
              "Bagi jumlah mol mula-mula tiap reaktan dengan koefisiennya.",
              "Pilih reaktan dengan hasil bagi terkecil sebagai pereaksi pembatas."
            ]
          }
        ],
        w_tips: DUMMY_W_TIPS,
        tips_trick: DUMMY_W_TIPS.map(w => ({ judul_tip: `${w.tag} • ${w.hook_title}`, isi_tip: w.w_way || w.mnemonic_story || w.explanation })),
        referensi_youtube: [
          { judul_topik: "Trik Cepat Matematika UTBK-SNBT", fokus_belajar: "Penerapan shortcut aljabar dan kalkulus dasar", kata_kunci_youtube: "trik cepat matematika utbk snbt" }
        ],
        kuis: [
          {
            tingkat: "MUDAH",
            pertanyaan: "Berapakah nilai dari $\\sqrt{(-7)^2}$ berdasarkan prinsip nilai mutlak pada W Tips #AntiJebakan?",
            opsi: ["7", "-7", "49", "-49", "0"],
            jawaban_benar: 0,
            pembahasan: "Karena $\\sqrt{x^2} = |x|$, maka $\\sqrt{(-7)^2} = |-7| = 7$."
          }
        ]
      };
      sudahDidownload = true;
      tampilkanRuangBelajar(demoMateri);
      const tabWTipsBtn = document.querySelectorAll(".ws-tab-btn")[1];
      bukaTab("tab-wtips", tabWTipsBtn);
    }
