// =========================================================
// KOMUNIKASI DENGAN LITELLM / CLOUDFLARE WORKER GATEWAY
// =========================================================

const LLM_TIMEOUT_BY_TIER = {
  "tier-ringan": 25000,
  "tier-menengah": 30000,
  "tier-kompleks": 35000,
  "tier-vision": 45000
};

function jedaAsync(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getUrutanFallbackTier(tierAwal) {
  const tier = String(tierAwal || "tier-menengah").trim();

  if (tier === "tier-vision") {
    return ["tier-vision"];
  }

  const petaPrioritas = {
    "tier-kompleks": ["tier-kompleks", "tier-menengah", "tier-ringan"],
    "tier-menengah": ["tier-menengah", "tier-ringan"],
    "tier-ringan": ["tier-ringan"]
  };

  if (petaPrioritas[tier]) {
    return petaPrioritas[tier];
  }

  // Jika pemanggil mengirim nama model spesifik, jadikan prioritas utama lalu fallback menurun
  return [tier, "tier-menengah", "tier-ringan"];
}

function bersihkanOutputLLM(rawContent) {
  return String(rawContent || "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<think>[\s\S]*$/gi, "")
    .trim();
}

async function kirimRequestTunggal(tierModel, messages, temperature = 0.25, jsonMode = false, maxTokens = 8192) {
  const endpointUrl =
    typeof getChatCompletionsUrl === "function"
      ? getChatCompletionsUrl()
      : `${String(typeof LITELLM_BASE !== "undefined" ? LITELLM_BASE : "").replace(/\/+$/, "")}/v1/chat/completions`;

  const apiKey = typeof LITELLM_KEY !== "undefined" ? LITELLM_KEY : "webbel-rahasia-2026";
  const timeoutMs = LLM_TIMEOUT_BY_TIER[tierModel] || 35000;

  const payload = {
    model: tierModel,
    messages,
    temperature,
    max_tokens: maxTokens
  };

  if (jsonMode) {
    payload.response_format = { type: "json_object" };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  let res;
  try {
    res = await fetch(endpointUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
  } catch (networkErr) {
    clearTimeout(timeoutId);
    const isTimeout = networkErr?.name === "AbortError";
    const err = new Error(
      isTimeout
        ? `Batas waktu habis (${Math.round(timeoutMs / 1000)} detik) pada ${tierModel}.`
        : `Gagal terhubung ke gateway (${networkErr?.message || "kesalahan jaringan"}).`
    );
    err.status = isTimeout ? 408 : 0;
    err.isTimeout = isTimeout;
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }

  const rawBody = await res.text();
  let parsedBody = null;
  try {
    parsedBody = JSON.parse(rawBody);
  } catch {}

  if (!res.ok) {
    const pesanErrorServer =
      parsedBody?.error?.message ||
      (typeof parsedBody?.error === "string" ? parsedBody.error : "") ||
      parsedBody?.message ||
      rawBody.slice(0, 180).trim() ||
      `HTTP ${res.status}`;

    const err = new Error(`[${tierModel}] ${pesanErrorServer}`);
    err.status = res.status;
    throw err;
  }

  const choice = parsedBody?.choices?.[0];
  const rawOutput =
    choice?.message?.content ||
    choice?.message?.reasoning_content ||
    choice?.text ||
    "";
  const teksOutput = bersihkanOutputLLM(rawOutput);

  if (!teksOutput) {
    const err = new Error(`[${tierModel}] Model mengembalikan respons kosong.`);
    err.status = 502;
    throw err;
  }

  return teksOutput;
}

async function panggilLiteLLM(tierModel, messages, temperature = 0.25, jsonMode = false, maxTokens = 8192) {
  const urutanTier = getUrutanFallbackTier(tierModel);
  let errorTerakhir = null;

  for (const tierSaatIni of urutanTier) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await kirimRequestTunggal(tierSaatIni, messages, temperature, jsonMode, maxTokens);
      } catch (err) {
        errorTerakhir = err;
        const status = Number(err?.status || 0);

        // Error autentikasi tidak perlu diulang atau dipindah tier
        if (status === 401 || status === 403) {
          throw err;
        }

        // Jika model menolak parameter response_format json_object (HTTP 400), coba ulang tanpa jsonMode
        if (jsonMode && status === 400 && /response_format|json_object|json_validate/i.test(err.message || "")) {
          try {
            return await kirimRequestTunggal(tierSaatIni, messages, temperature, false, maxTokens);
          } catch (errNoJson) {
            errorTerakhir = errNoJson;
          }
        }

        // Timeout tidak diulang pada tier yang sama agar cepat beralih ke tier cadangan
        if (err?.isTimeout) {
          break;
        }

        // Retry 1x dengan jeda singkat untuk error sementara (rate limit / bad gateway / jaringan)
        const bolehRetry = attempt === 0 && (status === 0 || status === 429 || status >= 500);
        if (bolehRetry) {
          await jedaAsync(500 + Math.floor(Math.random() * 350));
          continue;
        }

        break;
      }
    }

    console.warn(`[Webbel Gateway] Jalur ${tierSaatIni} dialihkan ke tier cadangan:`, errorTerakhir?.message);
  }

  throw errorTerakhir || new Error("Semua jalur model AI sedang sibuk. Silakan coba beberapa saat lagi.");
}