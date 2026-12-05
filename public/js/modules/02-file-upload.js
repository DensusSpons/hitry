// =========================================================
// PENANGANAN UNGGAH FILE (PDF TEKS + AUTO VISION OCR & GAMBAR)
// =========================================================

const MAX_PDF_PAGES_READ = 25;
const MAX_UPLOAD_SIZE_BYTES = 30 * 1024 * 1024; // 30 MB
const PDFJS_CDN_WORKER = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

function escapeHtmlLampiran(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isFileGambar(file) {
  if (!file) return false;
  if (file.type && file.type.startsWith("image/")) return true;
  return /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(file.name || "");
}

function isFileDokumen(file) {
  if (!file) return false;
  const nama = (file.name || "").toLowerCase();
  return (
    file.type === "application/pdf" ||
    (file.type && file.type.startsWith("text/")) ||
    /\.(pdf|txt|md|csv|json|tsv|log)$/i.test(nama)
  );
}

(function initFileUploadListeners() {
  const docInput = document.getElementById("file-doc-input");
  if (docInput) {
    docInput.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      await prosesFileDokumen(file);
      e.target.value = "";
    });
  }

  const imgInput = document.getElementById("file-img-input");
  if (imgInput) {
    imgInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      prosesFileGambar(file);
      e.target.value = "";
    });
  }

  // Dukungan aksesibilitas keyboard (Enter/Spasi) pada label tombol unggah
  document.querySelectorAll('label.btn-attach[for="file-doc-input"], label.btn-attach[for="file-img-input"]').forEach((lbl) => {
    lbl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const targetId = lbl.getAttribute("for");
        const inputEl = targetId ? document.getElementById(targetId) : null;
        if (inputEl) inputEl.click();
      }
    });
  });
})();

function setupDragAndDrop() {
  const zone = document.getElementById("drop-zone");
  if (!zone) return;

  ["dragenter", "dragover"].forEach((evtName) => {
    zone.addEventListener(evtName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      zone.classList.add("drag-over");
    });
  });

  ["dragleave", "dragend"].forEach((evtName) => {
    zone.addEventListener(evtName, (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!zone.contains(e.relatedTarget)) {
        zone.classList.remove("drag-over");
      }
    });
  });

  zone.addEventListener("drop", async (e) => {
    e.preventDefault();
    e.stopPropagation();
    zone.classList.remove("drag-over");

    const files = Array.from(e.dataTransfer?.files || []);
    if (files.length === 0) return;

    const docFile = files.find(isFileDokumen);
    const imgFile = files.find(isFileGambar);

    if (!docFile && !imgFile) {
      alert("Format file tidak didukung. Gunakan file PDF, TXT, MD, CSV, atau gambar (JPG/PNG/WEBP).");
      return;
    }

    if (docFile) {
      await prosesFileDokumen(docFile);
    }
    if (imgFile) {
      prosesFileGambar(imgFile);
    }
  });

  // Dukungan tempel gambar langsung dari clipboard (Ctrl+V / Paste screenshot)
  zone.addEventListener("paste", (e) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imgItem = items.find((item) => item.kind === "file" && item.type.startsWith("image/"));
    if (!imgItem) return;

    const blob = imgItem.getAsFile();
    if (!blob) return;
    e.preventDefault();
    const ext = (blob.type.split("/")[1] || "png").replace(/[^a-z0-9]/gi, "");
    const namedFile = new File([blob], `tangkapan-layar.${ext}`, { type: blob.type });
    prosesFileGambar(namedFile);
  });
}

async function renderHalamanPdfKeDataUrl(page) {
  const baseViewport = page.getViewport({ scale: 1 });
  const targetWidth = 1240;
  const computedScale = Math.min(1.65, Math.max(1.1, targetWidth / Math.max(baseViewport.width, 1)));
  const viewport = page.getViewport({ scale: computedScale });

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);

  const ctx = canvas.getContext("2d", { alpha: false });
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvasContext: ctx, viewport }).promise;
  const dataUrl = canvas.toDataURL("image/jpeg", 0.85);

  // Bebaskan memori kanvas segera (penting untuk browser HP)
  canvas.width = 0;
  canvas.height = 0;

  return dataUrl;
}

async function prosesFileDokumen(file) {
  if (!file) return;

  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    alert("Ukuran file melebihi batas 30 MB. Silakan kompres atau pecah file terlebih dahulu.");
    return;
  }

  lampiranDokumenNama = file.name;
  lampiranDokumenTeks = "";
  lampiranPdfGambarList = [];
  lampiranModeVisionPDF = false;
  lampiranDokumenInfo = "⏳ Membaca halaman dokumen...";
  renderAttachmentBar();

  try {
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

    if (isPdf) {
      if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_CDN_WORKER;
      }
      if (!window.pdfjsLib) {
        throw new Error("Library PDF.js gagal dimuat. Periksa koneksi internet.");
      }

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer, disableWorker: true }).promise;
      const totalPages = pdf.numPages;
      const maxPages = Math.min(totalPages, MAX_PDF_PAGES_READ);

      const teksPerHalaman = [];
      let jumlahHalamanGambar = 0;

      for (let i = 1; i <= maxPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        const pageStr = content.items
          .map((item) => item.str)
          .join(" ")
          .replace(/\s+/g, " ")
          .trim();

        if (pageStr.length >= 80) {
          teksPerHalaman.push(`[Halaman ${i}]\n${pageStr}`);
        } else {
          jumlahHalamanGambar++;
          lampiranModeVisionPDF = true;
          lampiranDokumenInfo = `⏳ Menyiapkan halaman gambar ${i}/${maxPages}...`;
          renderAttachmentBar();

          const dataUrl = await renderHalamanPdfKeDataUrl(page);
          lampiranPdfGambarList.push({
            pageNum: i,
            dataUrl
          });
        }
      }

      lampiranDokumenTeks = teksPerHalaman.join("\n\n").trim();

      const infoBatasHal = totalPages > MAX_PDF_PAGES_READ ? ` (maks. ${MAX_PDF_PAGES_READ} dari ${totalPages} hal)` : "";
      if (jumlahHalamanGambar > 0 && teksPerHalaman.length > 0) {
        lampiranDokumenInfo = `${teksPerHalaman.length} hal teks + ${jumlahHalamanGambar} hal gambar${infoBatasHal}`;
      } else if (jumlahHalamanGambar > 0) {
        lampiranDokumenInfo = `${jumlahHalamanGambar} hal gambar siap dibaca AI${infoBatasHal}`;
      } else {
        lampiranDokumenInfo = `${maxPages} halaman terbaca${infoBatasHal}`;
      }
    } else {
      const isi = (await file.text()).trim();
      if (!isi) {
        throw new Error("File teks kosong.");
      }
      lampiranDokumenTeks = isi;
      lampiranDokumenInfo = `${isi.length.toLocaleString("id-ID")} karakter`;
    }
  } catch (err) {
    console.error("Gagal membaca file dokumen:", err);
    lampiranDokumenTeks = "";
    lampiranPdfGambarList = [];
    lampiranModeVisionPDF = false;
    lampiranDokumenInfo = "⚠️ Gagal membaca file: " + (err?.message || "Kesalahan tidak diketahui");
  }

  renderAttachmentBar();
}

function kompresGambarKeDataUrl(rawDataUrl, maxDimension = 1600, quality = 0.86) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const { naturalWidth: w, naturalHeight: h } = img;
      if (!w || !h || (w <= maxDimension && h <= maxDimension && rawDataUrl.length < 1_500_000)) {
        resolve(rawDataUrl);
        return;
      }

      const scale = Math.min(maxDimension / w, maxDimension / h, 1);
      const targetW = Math.round(w * scale);
      const targetH = Math.round(h * scale);

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;

      const ctx = canvas.getContext("2d", { alpha: false });
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      const compressed = canvas.toDataURL("image/jpeg", quality);
      canvas.width = 0;
      canvas.height = 0;
      resolve(compressed);
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

function prosesFileGambar(file) {
  if (!file) return;

  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    alert("Ukuran gambar melebihi batas 30 MB. Pilih gambar dengan ukuran lebih kecil.");
    return;
  }

  lampiranGambarNama = file.name;
  lampiranGambarBase64 = "";
  renderAttachmentBar();

  const reader = new FileReader();
  reader.onload = async () => {
    const rawDataUrl = String(reader.result || "");
    lampiranGambarBase64 = await kompresGambarKeDataUrl(rawDataUrl);
    renderAttachmentBar();
  };
  reader.onerror = () => {
    alert("Gagal membaca file gambar. Coba pilih ulang foto materi.");
    hapusLampiran("img");
  };
  reader.readAsDataURL(file);
}

function renderAttachmentBar() {
  const bar = document.getElementById("attachment-bar");
  if (!bar) return;

  bar.innerHTML = "";
  if (!lampiranDokumenNama && !lampiranGambarNama) {
    bar.classList.add("hidden");
    return;
  }

  bar.classList.remove("hidden");

  if (lampiranDokumenNama) {
    const chipDoc = document.createElement("div");
    chipDoc.className = "attachment-chip";
    const infoSuffix = lampiranDokumenInfo ? ` <span style="opacity:0.8;font-weight:500;">(${escapeHtmlLampiran(lampiranDokumenInfo)})</span>` : "";
    chipDoc.innerHTML = `📄 ${escapeHtmlLampiran(lampiranDokumenNama)}${infoSuffix} <button type="button" onclick="hapusLampiran('doc')" title="Hapus lampiran dokumen" aria-label="Hapus lampiran dokumen">×</button>`;
    bar.appendChild(chipDoc);
  }

  if (lampiranGambarNama) {
    const chipImg = document.createElement("div");
    chipImg.className = "attachment-chip";
    const statusImg = lampiranGambarBase64 ? "" : ` <span style="opacity:0.8;font-weight:500;">(⏳ Memuat...)</span>`;
    chipImg.innerHTML = `🖼️ ${escapeHtmlLampiran(lampiranGambarNama)}${statusImg} <button type="button" onclick="hapusLampiran('img')" title="Hapus lampiran gambar" aria-label="Hapus lampiran gambar">×</button>`;
    bar.appendChild(chipImg);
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