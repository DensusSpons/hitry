// =========================================================
// KONFIGURASI GATEWAY LITELLM / CLOUDFLARE WORKER + LOKAL
// =========================================================

const IS_LOCAL =
  !window.location.hostname ||
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1" ||
  window.location.hostname === "[::1]";

const IS_WRANGLER_DEV = IS_LOCAL && window.location.port === "8787";

const DEFAULT_GATEWAY = IS_WRANGLER_DEV
  ? window.location.origin
  : IS_LOCAL
  ? "http://localhost:4000"
  : window.location.origin;

function normalizeGatewayUrl(rawUrl) {
  return String(rawUrl || "")
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/v1$/i, "");
}

function readStoredGatewayUrl() {
  try {
    return localStorage.getItem("webbel_gateway_url") || "";
  } catch {
    return "";
  }
}

function saveStoredGatewayUrl(url) {
  try {
    localStorage.setItem("webbel_gateway_url", url);
  } catch {}
}

let LITELLM_BASE = normalizeGatewayUrl(readStoredGatewayUrl()) || DEFAULT_GATEWAY;
const LITELLM_KEY = "webbel-rahasia-2026";

// State Global Materi, Lampiran & Sesi Belajar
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
  if (typeof renderRiwayatTerakhir === "function") renderRiwayatTerakhir();
  if (typeof setupDragAndDrop === "function") setupDragAndDrop();
  if (typeof setupCanvasInteraction === "function") setupCanvasInteraction();
  if (typeof cekPemulihanSesiHP === "function") cekPemulihanSesiHP();
});

window.addEventListener("beforeunload", (e) => {
  if (materiAktif && !sudahDidownload) {
    e.preventDefault();
    e.returnValue = "Hasil pembelajaran belum diunduh.";
    return e.returnValue;
  }
});

function getGatewayBaseUrl() {
  return normalizeGatewayUrl(LITELLM_BASE) || DEFAULT_GATEWAY;
}

function getChatCompletionsUrl() {
  return `${getGatewayBaseUrl()}/v1/chat/completions`;
}

function getGenerateApiUrl() {
  return `${getGatewayBaseUrl()}/api/generate`;
}

function getTutorApiUrl() {
  return `${getGatewayBaseUrl()}/api/tutor`;
}

function ubahAlamatGateway() {
  const baru = prompt(
    "Masukkan alamat Gateway AI (contoh: https://webbel.workers.dev atau http://localhost:4000):",
    getGatewayBaseUrl()
  );
  if (baru && baru.trim()) {
    const bersih = normalizeGatewayUrl(baru);
    if (!bersih) return;
    LITELLM_BASE = bersih;
    saveStoredGatewayUrl(LITELLM_BASE);
    cekStatusGateway();
  }
}

async function cekStatusGateway() {
  const dot = document.getElementById("gw-dot");
  const label = document.getElementById("gw-status-text");
  if (!dot || !label) return;

  const baseUrl = getGatewayBaseUrl();
  const hostLabel = baseUrl.replace(/^https?:\/\//, "");
  label.innerText = `Memeriksa (${hostLabel})...`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(`${baseUrl}/health/liveliness`, {
      method: "GET",
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const info = await res.json().catch(() => ({}));
    const jumlahProvider = Number(info?.active_providers_count);

    if (Number.isFinite(jumlahProvider) && jumlahProvider === 0) {
      dot.classList.add("offline");
      label.innerText = `0 Provider Aktif (${hostLabel})`;
      return;
    }

    dot.classList.remove("offline");
    label.innerText =
      Number.isFinite(jumlahProvider) && jumlahProvider > 0
        ? `Terhubung • ${jumlahProvider} AI (${hostLabel})`
        : `Terhubung (${hostLabel})`;
  } catch {
    clearTimeout(timeoutId);
    dot.classList.add("offline");
    label.innerText = `Offline (${hostLabel})`;
  }
}

function pilihJumlahSoal(jumlah, btnEl) {
  targetJumlahSoal = Number(jumlah) || 15;
  document.querySelectorAll(".quiz-opt").forEach((b) => b.classList.remove("active"));
  if (btnEl) {
    btnEl.classList.add("active");
  }
}