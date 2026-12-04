// =========================================================
    // KONFIGURASI GATEWAY LITELLM (CLOUDFLARE + LOKAL)
    // =========================================================
    const IS_LOCAL = !window.location.hostname || window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    const DEFAULT_GATEWAY = IS_LOCAL ? "http://localhost:4000" : window.location.origin;
    let LITELLM_BASE = localStorage.getItem("webbel_gateway_url") || DEFAULT_GATEWAY;
    const LITELLM_KEY = "webbel-rahasia-2026";

    let targetJumlahSoal = 15;
    let lampiranDokumenTeks = "";
    let lampiranDokumenNama = "";
    let lampiranDokumenInfo = "";
    let lampiranModeVisionPDF = false;
    let lampiranPdfGambarList = [];
    let lampiranGambarBase64 = "";
    let lampiranGambarNama = "";

    let materiAktif = null;
    let sudahDidownload = false;
    let aksiSetelahModal = null;
    let daftarSoal = [];
    let indexSoalAktif = 0;
    let jawabanUser = {};
    let riwayatChatTutor = [];

    // State Mesin Visual & Animasi Kanvas
    let visualDataAktif = null;
    let visualModeAktif = "konsep"; // "rumus" atau "konsep"
    let visualRumusList = [];
    let visualIndexAktif = 0;
    let visualAutoplay = true;
    let visualAnimFrameId = null;
    let visualAutoTimerId = null;
    let visualNodeCoords = [];
    let visualPulsePhase = 0;

    window.addEventListener("DOMContentLoaded", () => {
      cekStatusGateway();
      renderRiwayatTerakhir();
      setupDragAndDrop();
      setupCanvasInteraction();
      cekPemulihanSesiHP();
    });

    window.addEventListener("beforeunload", (e) => {
      if (materiAktif && !sudahDidownload) {
        e.preventDefault();
        e.returnValue = "Hasil pembelajaran belum diunduh.";
        return e.returnValue;
      }
    });

    function getChatCompletionsUrl() {
      return `${LITELLM_BASE.replace(/\/$/, "")}/v1/chat/completions`;
    }

    function ubahAlamatGateway() {
      const baru = prompt(
        "Masukkan alamat LiteLLM Gateway (contoh: http://192.168.100.217:4000):",
        LITELLM_BASE
      );
      if (baru && baru.trim()) {
        LITELLM_BASE = baru.trim().replace(/\/$/, "");
        localStorage.setItem("webbel_gateway_url", LITELLM_BASE);
        cekStatusGateway();
      }
    }

    async function cekStatusGateway() {
      const dot = document.getElementById("gw-dot");
      const label = document.getElementById("gw-status-text");
      try {
        const res = await fetch(`${LITELLM_BASE}/health/liveliness`, { method: "GET" });
        if (res.ok) {
          dot.classList.remove("offline");
          label.innerText = `Terhubung (${LITELLM_BASE.replace(/^https?:\/\//, "")})`;
        } else {
          throw new Error();
        }
      } catch {
        label.innerText = `Gateway (${LITELLM_BASE.replace(/^https?:\/\//, "")})`;
      }
    }

    function pilihJumlahSoal(jumlah, btnEl) {
      targetJumlahSoal = jumlah;
      document.querySelectorAll(".quiz-opt").forEach(b => b.classList.remove("active"));
      btnEl.classList.add("active");
    }
