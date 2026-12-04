    function setupCanvasInteraction() {
      const canvas = document.getElementById("visual-concept-canvas");
      canvas.addEventListener("click", (e) => {
        if (!visualNodeCoords || visualNodeCoords.length === 0) return;
        const rect = canvas.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const clickY = e.clientY - rect.top;

        for (let i = 0; i < visualNodeCoords.length; i++) {
          const n = visualNodeCoords[i];
          if (n.type === "box") {
            if (clickX >= n.x && clickX <= n.x + n.w && clickY >= n.y && clickY <= n.y + n.h) {
              pilihTahapVisual(i);
              break;
            }
          } else {
            const dx = clickX - n.x;
            const dy = clickY - n.y;
            if (Math.hypot(dx, dy) <= n.r + 8) {
              pilihTahapVisual(i);
              break;
            }
          }
        }
      });
    }

    function gambarRoundRect(ctx, x, y, width, height, radius) {
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.lineTo(x + width - radius, y);
      ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
      ctx.lineTo(x + width, y + height - radius);
      ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
      ctx.lineTo(x + radius, y + height);
      ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.closePath();
    }

    function mulaiLoopAnimasiKanvas() {
      if (visualAnimFrameId) cancelAnimationFrame(visualAnimFrameId);

      function renderFrame() {
        const canvas = document.getElementById("visual-concept-canvas");
        const tabAnim = document.getElementById("tab-animasi");

        if (canvas && tabAnim && !tabAnim.classList.contains("hidden") && visualDataAktif) {
          const rect = canvas.parentElement.getBoundingClientRect();
          const w = Math.max(280, rect.width);
          const h = Math.max(260, rect.height);
          const dpr = Math.min(window.devicePixelRatio || 1, 2);

          if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
          }

          const ctx = canvas.getContext("2d");
          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.clearRect(0, 0, w, h);

          // Gambar grid blueprint halus di latar belakang
          ctx.fillStyle = "rgba(37, 99, 235, 0.09)";
          for (let gx = 18; gx < w; gx += 24) {
            for (let gy = 18; gy < h; gy += 24) {
              ctx.beginPath();
              ctx.arc(gx, gy, 1.2, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          visualPulsePhase = (visualPulsePhase + 0.015) % 1;

          // MODE 1: BLUEPRINT VISUALISASI RUMUS BESAR & KOMPONEN VARIABEL
          if (visualModeAktif === "rumus" && visualRumusList.length > 0) {
            const rAktif = visualRumusList[visualIndexAktif] || visualRumusList[0];
            const rumusHuman = formatLatexJadiTeksBersih(rAktif.rumus_latex);

            // 1. Kotak Blueprint Rumus Utama di bagian atas kanvas
            const boxPadX = w < 460 ? 16 : 32;
            const boxW = w - boxPadX * 2;
            const boxH = w < 460 ? 112 : 124;
            const boxY = 18;

            // Efek cahaya luar lembut
            ctx.save();
            ctx.shadowColor = "rgba(37, 99, 235, 0.16)";
            ctx.shadowBlur = 18;
            ctx.shadowOffsetY = 6;
            gambarRoundRect(ctx, boxPadX, boxY, boxW, boxH, 16);
            ctx.fillStyle = "#FFFFFF";
            ctx.fill();
            ctx.restore();

            gambarRoundRect(ctx, boxPadX, boxY, boxW, boxH, 16);
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = "#2563EB";
            ctx.stroke();

            // Header bar mini di dalam kotak kanvas
            gambarRoundRect(ctx, boxPadX + 12, boxY + 10, Math.min(boxW - 24, 240), 22, 99);
            ctx.fillStyle = "#EFF6FF";
            ctx.fill();
            ctx.fillStyle = "#1D4ED8";
            ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            ctx.fillText(`📐 RUMUS ${visualIndexAktif + 1}/${visualRumusList.length}: ${rAktif.nama.slice(0, 24)}`, boxPadX + 22, boxY + 21);

            // Teks persamaan besar di tengah kotak blueprint
            ctx.fillStyle = "#0F172A";
            const fontSizeFormula = rumusHuman.length > 34 ? (w < 460 ? 15 : 18) : (w < 460 ? 18 : 23);
            ctx.font = `700 ${fontSizeFormula}px "JetBrains Mono", "Plus Jakarta Sans", sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(rumusHuman.slice(0, 46), w / 2, boxY + boxH * 0.62);

            // 2. Kartu-kartu variabel / komponen di bagian bawah kanvas yang terhubung ke kotak rumus
            const simbolList = (rAktif.simbol && rAktif.simbol.length > 0)
              ? rAktif.simbol.slice(0, 4)
              : visualRumusList.slice(0, 4).map((rm, i) => ({ simbol: `R${i + 1}`, arti: rm.nama }));

            const cardCount = simbolList.length;
            const gap = w < 460 ? 8 : 14;
            const totalRowW = boxW;
            const cardW = (totalRowW - gap * (cardCount - 1)) / cardCount;
            const cardH = w < 460 ? 105 : 118;
            const cardY = boxY + boxH + 34;

            visualNodeCoords = [];
            simbolList.forEach((sim, idx) => {
              const cx = boxPadX + idx * (cardW + gap);
              const centerX = cx + cardW / 2;

              // Garis penghubung & partikel berdenyut dari kotak rumus ke kartu variabel
              ctx.beginPath();
              ctx.moveTo(centerX, boxY + boxH);
              ctx.lineTo(centerX, cardY);
              ctx.strokeStyle = "#93C5FD";
              ctx.lineWidth = 2;
              ctx.setLineDash([4, 4]);
              ctx.stroke();
              ctx.setLineDash([]);

              const dotY = boxY + boxH + (cardY - (boxY + boxH)) * ((visualPulsePhase + idx * 0.22) % 1);
              ctx.beginPath();
              ctx.arc(centerX, dotY, 4, 0, Math.PI * 2);
              ctx.fillStyle = "#F97316";
              ctx.fill();

              // Kartu variabel
              gambarRoundRect(ctx, cx, cardY, cardW, cardH, 12);
              ctx.fillStyle = idx % 2 === 0 ? "#FFFFFF" : "#FFFDF9";
              ctx.fill();
              ctx.lineWidth = 1.8;
              ctx.strokeStyle = idx % 2 === 0 ? "#93C5FD" : "#FDBA74";
              ctx.stroke();

              // Badge simbol
              const symText = formatLatexJadiTeksBersih(sim.simbol || `#${idx + 1}`).slice(0, 12);
              ctx.fillStyle = idx % 2 === 0 ? "#2563EB" : "#EA580C";
              ctx.font = `800 ${w < 460 ? 13 : 15}px "JetBrains Mono", sans-serif`;
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText(symText, centerX, cardY + 26);

              // Garis pemisah tipis
              ctx.beginPath();
              ctx.moveTo(cx + 10, cardY + 44);
              ctx.lineTo(cx + cardW - 10, cardY + 44);
              ctx.strokeStyle = "#E2E8F0";
              ctx.lineWidth = 1;
              ctx.stroke();

              // Keterangan makna variabel (2 baris rapi)
              const artiBersih = formatLatexJadiTeksBersih(sim.arti || "");
              const kata = artiBersih.split(" ");
              let baris1 = "";
              let baris2 = "";
              kata.forEach(k => {
                if ((baris1 + " " + k).trim().length <= (w < 460 ? 13 : 18)) {
                  baris1 = (baris1 + " " + k).trim();
                } else if ((baris2 + " " + k).trim().length <= (w < 460 ? 13 : 18)) {
                  baris2 = (baris2 + " " + k).trim();
                }
              });

              ctx.fillStyle = "#334155";
              ctx.font = `600 ${w < 460 ? 10 : 11.5}px "Plus Jakarta Sans", sans-serif`;
              ctx.fillText(baris1, centerX, cardY + 64);
              if (baris2) {
                ctx.fillText(baris2, centerX, cardY + 82);
              }
            });

            ctx.restore();
            visualAnimFrameId = requestAnimationFrame(renderFrame);
            return;
          }

          // MODE 2: PETA ALUR KONSEP INTERAKTIF
          const nodes = visualDataAktif.tahapan || [];
          const count = nodes.length;
          visualNodeCoords = [];

          const padX = Math.max(44, w * 0.11);
          const usableW = w - padX * 2;
          const baseR = w < 460 ? 24 : 30;

          for (let i = 0; i < count; i++) {
            const ratio = count === 1 ? 0.5 : i / (count - 1);
            const nx = padX + ratio * usableW;
            const waveOffset = count <= 2 ? 0 : (i % 2 === 0 ? -28 : 28);
            const ny = h * 0.46 + waveOffset;
            visualNodeCoords.push({ x: nx, y: ny, r: baseR, type: "circle" });
          }

          for (let i = 0; i < visualNodeCoords.length - 1; i++) {
            const a = visualNodeCoords[i];
            const b = visualNodeCoords[i + 1];
            const isSegmentActive = (i === visualIndexAktif || i + 1 === visualIndexAktif);

            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = isSegmentActive ? "#2563EB" : "#CBD5E1";
            ctx.lineWidth = isSegmentActive ? 3.5 : 2.2;
            ctx.stroke();

            const px = a.x + (b.x - a.x) * visualPulsePhase;
            const py = a.y + (b.y - a.y) * visualPulsePhase;
            ctx.beginPath();
            ctx.arc(px, py, isSegmentActive ? 5 : 3.5, 0, Math.PI * 2);
            ctx.fillStyle = isSegmentActive ? "#F97316" : "#60A5FA";
            ctx.fill();
          }

          visualNodeCoords.forEach((pt, idx) => {
            const aktif = idx === visualIndexAktif;
            const r = aktif ? pt.r + 4 : pt.r;

            if (aktif) {
              const pulseR = r + 8 + Math.sin(visualPulsePhase * Math.PI * 2) * 3;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, pulseR, 0, Math.PI * 2);
              ctx.fillStyle = "rgba(37, 99, 235, 0.15)";
              ctx.fill();
            }

            ctx.beginPath();
            ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
            ctx.fillStyle = aktif ? "#2563EB" : "#FFFFFF";
            ctx.fill();
            ctx.lineWidth = aktif ? 3.2 : 2.2;
            ctx.strokeStyle = aktif ? "#F97316" : "#93C5FD";
            ctx.stroke();

            ctx.fillStyle = aktif ? "#FFFFFF" : "#1E293B";
            ctx.font = `800 ${aktif ? 16 : 14}px "Plus Jakarta Sans", sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(String(idx + 1), pt.x, pt.y);

            const label = (nodes[idx].label_pendek || "").slice(0, 16);
            ctx.fillStyle = aktif ? "#1D4ED8" : "#475569";
            ctx.font = `${aktif ? "700" : "600"} ${w < 460 ? 11 : 12}px "Plus Jakarta Sans", sans-serif`;
            ctx.fillText(label, pt.x, pt.y + r + 16);
          });

          ctx.restore();
        }

        visualAnimFrameId = requestAnimationFrame(renderFrame);
      }

      visualAnimFrameId = requestAnimationFrame(renderFrame);
    }

    async function buatUlangVisual() {
      if (!materiAktif) return;
      const btn = document.querySelector("#tab-animasi .anim-header button");
      if (btn) btn.innerText = "⏳ Menyusun...";
      const konteksBersih = susunKonteksAkademikBersih(materiAktif);
      const visualBaru = await buatDataVisualInteraktif(materiAktif, konteksBersih);
      materiAktif.visual_interaktif = visualBaru;
      mulaiMesinVisual(visualBaru, materiAktif.rumus_utama || []);
      simpanDraftAktif(materiAktif);
      if (btn) btn.innerText = "🔄 Susun Ulang";
    }
