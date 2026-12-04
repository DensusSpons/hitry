    // =========================================================
    // PENANGANAN UNGGAH FILE (PDF TEKS + AUTO VISION OCR & GAMBAR)
    // =========================================================
    document.getElementById("file-doc-input").addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      await prosesFileDokumen(file);
      e.target.value = "";
    });

    document.getElementById("file-img-input").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      prosesFileGambar(file);
      e.target.value = "";
    });

    function setupDragAndDrop() {
      const zone = document.getElementById("drop-zone");
      zone.addEventListener("dragover", (e) => {
        e.preventDefault();
        zone.classList.add("dragover");
      });
      zone.addEventListener("dragleave", () => zone.classList.remove("dragover"));
      zone.addEventListener("drop", async (e) => {
        e.preventDefault();
        zone.classList.remove("dragover");
        const file = e.dataTransfer.files[0];
        if (!file) return;
        if (file.type.startsWith("image/")) {
          prosesFileGambar(file);
        } else {
          await prosesFileDokumen(file);
        }
      });
    }

    async function prosesFileDokumen(file) {
      lampiranDokumenNama = file.name;
      lampiranDokumenTeks = "";
      lampiranPdfGambarList = [];
      lampiranModeVisionPDF = false;
      lampiranDokumenInfo = "⏳ Membaca halaman dokumen...";
      renderAttachmentBar();

      try {
        if (file.name.toLowerCase().endsWith(".pdf")) {
          if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
          }
          if (!window.pdfjsLib) {
            throw new Error("Library PDF.js gagal dimuat. Periksa koneksi internet.");
          }
          const arrayBuffer = await file.arrayBuffer();
          const pdf = await pdfjsLib.getDocument({ data: arrayBuffer, disableWorker: true }).promise;
          const totalPages = pdf.numPages;
          const maxPages = Math.min(totalPages, 25);
          let teksPerHalaman = [];
          let jumlahHalamanGambar = 0;

          for (let i = 1; i <= maxPages; i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            const pageStr = content.items.map(item => item.str).join(" ").replace(/\s+/g, " ").trim();

            if (pageStr.length >= 80) {
              teksPerHalaman.push(`[Halaman ${i}]\n${pageStr}`);
            } else {
              jumlahHalamanGambar++;
              lampiranModeVisionPDF = true;
              lampiranDokumenInfo = `⏳ Menyiapkan halaman gambar ${i}/${maxPages}...`;
              renderAttachmentBar();

              const viewport = page.getViewport({ scale: 1.85 });
              const canvas = document.createElement("canvas");
              const ctx = canvas.getContext("2d");
              canvas.width = viewport.width;
              canvas.height = viewport.height;
              await page.render({ canvasContext: ctx, viewport: viewport }).promise;
              lampiranPdfGambarList.push({
                pageNum: i,
                dataUrl: canvas.toDataURL("image/jpeg", 0.85)
              });
            }
          }

          lampiranDokumenTeks = teksPerHalaman.join("\n\n").trim();

          if (jumlahHalamanGambar > 0 && teksPerHalaman.length > 0) {
            lampiranDokumenInfo = `${teksPerHalaman.length} hal teks + ${jumlahHalamanGambar} hal gambar`;
          } else if (jumlahHalamanGambar > 0) {
            lampiranDokumenInfo = `${jumlahHalamanGambar} hal gambar siap dibaca AI`;
          } else {
            lampiranDokumenInfo = `${maxPages} halaman terbaca`;
          }
        } else {
          const isi = (await file.text()).trim();
          lampiranDokumenTeks = isi;
          lampiranDokumenInfo = `${isi.length.toLocaleString("id-ID")} karakter`;
        }
      } catch (err) {
        console.error("Gagal membaca file dokumen:", err);
        lampiranDokumenInfo = "⚠️ Gagal membaca file: " + err.message;
      }
      renderAttachmentBar();
    }

    function prosesFileGambar(file) {
      lampiranGambarNama = file.name;
      const reader = new FileReader();
      reader.onload = () => {
        lampiranGambarBase64 = reader.result;
        renderAttachmentBar();
      };
      reader.readAsDataURL(file);
    }

    function renderAttachmentBar() {
      const bar = document.getElementById("attachment-bar");
      bar.innerHTML = "";
      if (!lampiranDokumenNama && !lampiranGambarNama) {
        bar.classList.add("hidden");
        return;
      }
      bar.classList.remove("hidden");

      if (lampiranDokumenNama) {
        const chip = document.createElement("div");
        chip.className = "attachment-chip" + (lampiranModeVisionPDF ? " vision-chip" : "");
        const infoTag = lampiranDokumenInfo ? ` <span style="opacity:0.85;font-weight:500;">(${lampiranDokumenInfo})</span>` : "";
        chip.innerHTML = `📄 ${lampiranDokumenNama}${infoTag} <button type="button" onclick="hapusLampiran('doc')">×</button>`;
        bar.appendChild(chip);
      }
      if (lampiranGambarNama) {
        const chip = document.createElement("div");
        chip.className = "attachment-chip image-chip";
        chip.innerHTML = `🖼️ ${lampiranGambarNama} <button type="button" onclick="hapusLampiran('img')">×</button>`;
        bar.appendChild(chip);
      }
    }

    function hapusLampiran(jenis) {
      if (jenis === "doc") {
        lampiranDokumenNama = "";
        lampiranDokumenTeks = "";
        lampiranDokumenInfo = "";
        lampiranModeVisionPDF = false;
        lampiranPdfGambarList = [];
      } else {
        lampiranGambarNama = "";
        lampiranGambarBase64 = "";
      }
      renderAttachmentBar();
    }
