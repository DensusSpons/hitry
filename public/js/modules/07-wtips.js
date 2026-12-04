    // =========================================================
    // FITUR W TIPS: DATA DUMMY, GENERATOR AI & RENDERER KARTU
    // =========================================================
    const DUMMY_W_TIPS = [
      {
        id: "wtip-demo-1",
        tag: "#Shortcut",
        time_saved: "⚡ Hemat 2 Menit",
        hook_title: "Turunan Fungsi Pecahan Linear $\\frac{ax+b}{cx+d}$ Tanpa Rumus $\\frac{u'v - uv'}{v^2}$",
        l_way: "Jabarkan manual dengan aturan hasil bagi $f'(x) = \\frac{u'v - uv'}{v^2}$, kalikan satu per satu lalu sederhanakan pembilang.",
        w_way: "Gunakan determinan silang langsung: $f'(x) = \\frac{ad - bc}{(cx + d)^2}$. Cukup kali silang koefisiennya dalam 5 detik!",
        condition_note: "Hanya berlaku untuk bentuk pecahan linear derajat satu $\\frac{ax+b}{cx+d}$ dengan $cx + d \\neq 0$."
      },
      {
        id: "wtip-demo-2",
        tag: "#JembatanKeledai",
        time_saved: "⚡ Hafal 10 Detik",
        hook_title: "Anti-Tertukar Perbandingan Trigonometri Dasar & Tanda Kuadran",
        mnemonic_story: "Ingat mantra legendaris: \"SiDeMi — KoSaMi — TaDeSa\" untuk sisi segitiga, lalu \"Semua Sindikat Tangannya Kosong\" untuk tanda positif tiap kuadran!",
        mnemonic_breakdown: [
          { huruf: "SiDeMi", arti: "$\\sin\\alpha = \\frac{\\text{Depan}}{\\text{Miring}}$" },
          { huruf: "KoSaMi", arti: "$\\cos\\alpha = \\frac{\\text{Samping}}{\\text{Miring}}$" },
          { huruf: "TaDeSa", arti: "$\\tan\\alpha = \\frac{\\text{Depan}}{\\text{Samping}}$" },
          { huruf: "Kuadran I–IV", arti: "Semua (+) → Sin (+) → Tan (+) → Cos (+)" }
        ],
        condition_note: "Berlaku pada segitiga siku-siku dengan sudut acuan $\\alpha$ terhadap sumbu-X horizontal."
      },
      {
        id: "wtip-demo-3",
        tag: "#KonsepInti",
        time_saved: "⚡ Paham Akar Rumus",
        hook_title: "Diskriminan $D = b^2 - 4ac$ Adalah 'Radar' Jumlah Titik Potong Kurva",
        explanation: "Jangan cuma menghafal syarat akar persamaan kuadrat $ax^2 + bx + c = 0$. Bayangkan nilai $D$ sebagai ketinggian parabola terhadap sumbu-X: jika $D > 0$ parabola menembus sumbu-X di 2 titik, jika $D = 0$ ujungnya hanya menyentuh 1 titik, dan jika $D < 0$ kurva melayang tanpa menyentuh sumbu-X.",
        l_way: "Menghafal tabel syarat $D > 0, D = 0, D < 0$ terpisah antara bab persamaan kuadrat dan fungsi kuadrat.",
        w_way: "Satu peta visual: $D > 0 \\Rightarrow 2\\text{ akar real beda}$, $D = 0 \\Rightarrow 1\\text{ akar kembar}$, $D < 0 \\Rightarrow \\text{definit (tidak memotong sumbu-X)}$.",
        condition_note: "Pastikan persamaan sudah diubah ke bentuk baku $ax^2 + bx + c = 0$ dengan koefisien $a, b, c \\in \\mathbb{R}$ dan $a \\neq 0$."
      },
      {
        id: "wtip-demo-4",
        tag: "#AntiJebakan",
        time_saved: "⚡ Selamatkan +15 Poin",
        hook_title: "Jebakan Klasik Akar Kuadrat $\\sqrt{x^2}$ Bukan Sama Dengan $x$!",
        l_way: "Langsung mencoret akar dan kuadrat: $\\sqrt{(-5)^2} = -5$ atau $\\sqrt{(x-3)^2} = x - 3$.",
        w_way: "Wajib ubah ke nilai mutlak terlebih dahulu: $\\sqrt{x^2} = |x|$. Jadi $\\sqrt{(-5)^2} = |-5| = 5$!",
        condition_note: "Selalu berlaku saat menyederhanakan bentuk akar dengan variabel yang belum diketahui tanda positif/negatifnya."
      },
      {
        id: "wtip-demo-5",
        tag: "#Analogi",
        time_saved: "⚡ Instan Nempel",
        hook_title: "Pereaksi Pembatas (Stoikiometri) = Merakit Sepeda dari Stok Rangka & Roda",
        explanation: "Bayangkan kamu punya 10 rangka sepeda tetapi hanya punya 14 roda. Karena 1 sepeda butuh 2 roda, maksimal hanya jadi 7 sepeda dan tersisa 3 rangka nganggur. Di reaksi kimia, zat yang habis duluan itulah Pereaksi Pembatas yang menentukan jumlah produk!",
        l_way: "Membandingkan massa gram zat secara langsung untuk menebak zat mana yang habis duluan.",
        w_way: "Bagi $\\frac{\\text{mol mula-mula}}{\\text{koefisien reaksi}}$ untuk tiap reaktan; hasil bagi terkecil = Pereaksi Pembatas.",
        condition_note: "Persamaan reaksi kimia wajib sudah disetarakan koefisiennya terlebih dahulu sebelum membagi mol."
      },
      {
        id: "wtip-demo-6",
        tag: "#Mindset",
        time_saved: "⚡ Anti-Blank Ujian",
        hook_title: "Aturan 45 Detik UTBK: Eksekusi Pola, Skip Hitungan Buntu",
        explanation: "Saat bertemu soal cerita panjang, baca kalimat pertanyaan paling bawah terlebih dahulu sebelum membaca data di atasnya. Jika dalam 45 detik pertama alur penyelesaian belum terlihat jelas, tandai ragu-ragu dan amankan soal lain yang pasti bisa dijawab.",
        l_way: "Membaca soal dari kata pertama berulang-ulang dan keras kepala menghabiskan 5 menit di satu soal sulit.",
        w_way: "Baca target pertanyaan → ekstraksi variabel penting → hitung cepat atau lompat taktis demi skor maksimal.",
        condition_note: "Terapkan pada ujian berbasis waktu ketat (UTBK-SNBT, TKA, dan tryout berdurasi terbatas)."
      }
    ];

    let wTipsAktifList = [];
    let wTipFilterTag = "#Semua";
    let wTipModeSKS = false;
    let wTipSavedIds = new Set(JSON.parse(localStorage.getItem("webbel_wtips_saved_v11") || "[]"));

    function normalisasiTagWTip(rawTag) {
      const t = String(rawTag || "").toLowerCase().replace(/[^a-z]/g, "");
      if (t.includes("shortcut")) return "#Shortcut";
      if (t.includes("jembatan") || t.includes("keledai") || t.includes("mnemonic")) return "#JembatanKeledai";
      if (t.includes("jebakan") || t.includes("trap")) return "#AntiJebakan";
      if (t.includes("analogi")) return "#Analogi";
      if (t.includes("mindset")) return "#Mindset";
      return "#KonsepInti";
    }

    function konversiTipsLamaKeWTips(dataMateri) {
      const fallbackTags = ["#Shortcut", "#JembatanKeledai", "#KonsepInti", "#AntiJebakan", "#Analogi", "#Mindset"];
      const tipsLama = dataMateri.tips_trick || [];
      if (tipsLama.length === 0) return DUMMY_W_TIPS;

      return tipsLama.map((t, idx) => {
        const tag = fallbackTags[idx % fallbackTags.length];
        return {
          id: `wtip-fb-${idx + 1}`,
          tag,
          time_saved: idx % 2 === 0 ? "⚡ Hemat Waktu" : "⚡ Poin Ujian",
          hook_title: t.judul_tip || `Strategi Penting ${idx + 1}`,
          explanation: t.isi_tip || "",
          mnemonic_story: tag === "#JembatanKeledai" ? (t.isi_tip || "") : "",
          mnemonic_breakdown: [],
          condition_note: `Berlaku pada penerapan konsep ${dataMateri.judul || "materi ini"}.`
        };
      });
    }

    async function buatDataWTipsTerstruktur(dataMateri, konteksBersih) {
      const promptWTips = `Kamu adalah perancang strategi belajar taktis untuk siswa SMA/UTBK di Indonesia.
Berdasarkan materi "${dataMateri.judul}" (${dataMateri.bidang}) berikut:
"""
${konteksBersih.slice(0, 8500)}
"""
Buat 6 kartu "W Tips" (Cheat Code & Strategi Taktis) yang SANGAT PRAKTIS, TAJAM, dan 100% dalam Bahasa Indonesia (gunakan format LaTeX $...$ jika ada rumus matematika/kimia/fisika).
Masing-masing kartu mewakili satu kategori tag berikut:
1. "#Shortcut" (cara cepat / rumus praktis)
2. "#JembatanKeledai" (singkatan/cerita mnemonik hafalan + rincian huruf)
3. "#KonsepInti" (pemahaman akar konsep agar tidak sekadar hafal rumus)
4. "#AntiJebakan" (kesalahan klasik siswa saat ujian & cara menghindarinya)
5. "#Analogi" (perumpamaan kehidupan sehari-hari yang langsung nempel)
6. "#Mindset" (strategi pengerjaan soal / cara berpikir taktis saat ujian)

Keluarkan HANYA JSON Object valid dengan format persis:
{
  "w_tips": [
    {
      "tag": "#Shortcut",
      "time_saved": "⚡ Hemat 2 Menit",
      "hook_title": "Judul hook yang tajam dan memikat",
      "explanation": "Penjelasan singkat inti strategi (1-2 kalimat)",
      "l_way": "Cara biasa/lama yang panjang atau rawan salah (opsional jika relevan)",
      "w_way": "Cara taktis W Way yang cepat dan tepat (opsional jika relevan)",
      "mnemonic_story": "Kalimat cerita/singkatan hafalan (khusus untuk tag #JembatanKeledai)",
      "mnemonic_breakdown": [
        { "huruf": "Singkatan 1", "arti": "Makna rincian 1" }
      ],
      "condition_note": "Syarat atau batasan kapan trik ini berlaku"
    }
  ]
}`;

      try {
        const raw = await panggilLiteLLM("tier-menengah", [{ role: "user", content: promptWTips }], 0.25, false, 3500);
        const parsed = await ekstrakJSONDenganAutoRepair(raw);
        if (parsed && Array.isArray(parsed.w_tips) && parsed.w_tips.length >= 2) {
          return parsed.w_tips.slice(0, 8).map((item, idx) => ({
            id: `wtip-${Date.now()}-${idx}`,
            tag: normalisasiTagWTip(item.tag),
            time_saved: String(item.time_saved || "⚡ Taktis").trim(),
            hook_title: String(item.hook_title || `W Tip #${idx + 1}`).trim(),
            explanation: String(item.explanation || "").trim(),
            l_way: String(item.l_way || "").trim(),
            w_way: String(item.w_way || "").trim(),
            mnemonic_story: String(item.mnemonic_story || "").trim(),
            mnemonic_breakdown: Array.isArray(item.mnemonic_breakdown) ? item.mnemonic_breakdown : [],
            condition_note: String(item.condition_note || `Berlaku pada konteks materi ${dataMateri.judul}.`).trim()
          }));
        }
      } catch (e) {
        console.warn("Fallback ke konversi W Tips dari ringkasan:", e);
      }
      return konversiTipsLamaKeWTips(dataMateri);
    }

    function pilihFilterWTip(tag, btnEl) {
      if (wTipModeSKS) {
        wTipModeSKS = false;
        const sksBtn = document.getElementById("btn-toggle-sks");
        if (sksBtn) {
          sksBtn.classList.remove("active");
          sksBtn.setAttribute("aria-pressed", "false");
        }
        const sksBanner = document.getElementById("sks-active-banner");
        if (sksBanner) sksBanner.classList.add("hidden");
      }

      wTipFilterTag = tag;
      document.querySelectorAll(".wtip-filter-btn").forEach(b => b.classList.remove("active"));
      if (btnEl) btnEl.classList.add("active");
      renderWTipsWorkspace();
    }

    function toggleModeSKS() {
      wTipModeSKS = !wTipModeSKS;
      const btn = document.getElementById("btn-toggle-sks");
      const banner = document.getElementById("sks-active-banner");

      if (btn) {
        btn.classList.toggle("active", wTipModeSKS);
        btn.setAttribute("aria-pressed", String(wTipModeSKS));
      }
      if (banner) {
        banner.classList.toggle("hidden", !wTipModeSKS);
      }

      if (wTipModeSKS) {
        document.querySelectorAll(".wtip-filter-btn").forEach(b => b.classList.remove("active"));
      } else {
        wTipFilterTag = "#Semua";
        const allBtn = document.querySelector('.wtip-filter-btn[data-tag="#Semua"]');
        if (allBtn) allBtn.classList.add("active");
      }

      renderWTipsWorkspace();
    }

    function toggleBookmarkWTip(id) {
      if (wTipSavedIds.has(id)) {
        wTipSavedIds.delete(id);
      } else {
        wTipSavedIds.add(id);
      }
      try {
        localStorage.setItem("webbel_wtips_saved_v11", JSON.stringify(Array.from(wTipSavedIds)));
      } catch {}
      renderWTipsWorkspace();
    }

    function renderKaTeXSafe(el) {
      if (el && window.renderMathInElement) {
        renderMathInElement(el, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "$", right: "$", display: false }
          ],
          throwOnError: false
        });
      }
    }

    function renderWTipsWorkspace() {
      const grid = document.getElementById("wtips-grid");
      const counterPill = document.getElementById("wtips-counter-pill");
      const badgeTab = document.getElementById("wtips-count-badge");
      if (!grid) return;

      if (badgeTab) badgeTab.innerText = wTipsAktifList.length;

      const daftarTampil = wTipsAktifList.filter(item => {
        if (wTipModeSKS) {
          return item.tag === "#JembatanKeledai" || item.tag === "#AntiJebakan";
        }
        if (wTipFilterTag === "#Semua") return true;
        if (wTipFilterTag === "#Tersimpan") return wTipSavedIds.has(item.id);
        return item.tag === wTipFilterTag;
      });

      if (counterPill) {
        counterPill.innerText = `⚡ Menampilkan ${daftarTampil.length} dari ${wTipsAktifList.length} W Tips`;
      }

      if (daftarTampil.length === 0) {
        grid.innerHTML = `
          <div style="grid-column:1/-1;text-align:center;background:var(--bg-card);border:1.5px dashed var(--border-warm);border-radius:16px;padding:30px 16px;color:var(--text-muted);">
            <p style="font-size:14.5px;font-weight:800;color:var(--text-main);margin-bottom:4px;">Belum ada kartu pada kategori ini</p>
            <p style="font-size:12.5px;">Pilih kategori tag lain atau ketuk ikon bookmark pada kartu untuk menyimpannya.</p>
          </div>
        `;
        return;
      }

      grid.innerHTML = daftarTampil.map(tip => {
        const isSaved = wTipSavedIds.has(tip.id);

        const lwBlock = (tip.l_way && tip.w_way) ? `
          <div class="lw-compare-grid">
            <div class="lw-box l-way">
              <span class="lw-label">✕ Cara Biasa (L)</span>
              <div class="lw-content">${tip.l_way}</div>
            </div>
            <div class="lw-box w-way">
              <span class="lw-label">⚡ W Way</span>
              <div class="lw-content">${tip.w_way}</div>
            </div>
          </div>
        ` : "";

        const mnemonicBlock = (tip.tag === "#JembatanKeledai" && tip.mnemonic_story) ? `
          <div class="mnemonic-story-box">
            🧠 ${tip.mnemonic_story}
          </div>
          ${Array.isArray(tip.mnemonic_breakdown) && tip.mnemonic_breakdown.length > 0 ? `
            <div class="mnemonic-pills-list">
              ${tip.mnemonic_breakdown.map(m => `
                <div class="mnemonic-pill">
                  <span class="mnemonic-key">${m.huruf}</span>
                  <span>${m.arti}</span>
                </div>
              `).join("")}
            </div>
          ` : ""}
        ` : "";

        const explanationBlock = tip.explanation ? `<p class="wtip-desc-text">${tip.explanation}</p>` : "";

        return `
          <article class="wtip-card" data-tag="${tip.tag}">
            <svg class="wtip-w-watermark" viewBox="0 0 110 85" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M8 12L28 72L55 26L82 72L102 12" stroke="currentColor" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>

            <div style="display:flex;flex-direction:column;gap:10px;">
              <div class="wtip-card-top">
                <div class="wtip-badges-wrap">
                  <span class="wtip-brand-pill"><span>W</span> TIPS</span>
                  <span class="wtip-tag-badge">${tip.tag}</span>
                  <span class="wtip-time-pill">${tip.time_saved}</span>
                </div>
                <button type="button" class="btn-bookmark-wtip ${isSaved ? "saved" : ""}" title="${isSaved ? "Hapus simpanan" : "Simpan W Tip"}" onclick="toggleBookmarkWTip('${tip.id}')">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="${isSaved ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                  </svg>
                </button>
              </div>

              <h4 class="wtip-hook-title">${tip.hook_title}</h4>

              <div class="wtip-body">
                ${explanationBlock}
                ${mnemonicBlock}
                ${lwBlock}
              </div>
            </div>

            <div class="wtip-footer-condition">
              ⚠️ <strong>Berlaku jika:</strong> ${tip.condition_note}
            </div>
          </article>
        `;
      }).join("");

      renderKaTeXSafe(grid);
    }

