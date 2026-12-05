// =========================================================
<<<<<<< HEAD
// KOMUNIKASI DENGAN LITELLM GATEWAY
// =========================================================

async function kirimRequestTunggal(tierModel, messages, temperature, jsonMode, maxTokens = 8192) {
  const payload = {
    model: tierModel,
    messages: messages,
    temperature: temperature,
    max_tokens: maxTokens
  };

  if (jsonMode) {
    payload.response_format = { type: "json_object" };
  }

  const res = await fetch(getChatCompletionsUrl(), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${LITELLM_KEY}`
    },
    body: JSON.stringify(payload)
  });

  const rawText = await res.text();
  let data = {};
  try {
    data = rawText ? JSON.parse(rawText) : {};
  } catch {
    data = {};
  }

  if (!res.ok || data.error) {
    const errMsg = data.error?.message || data.message || `HTTP ${res.status}`;
    const err = new Error(errMsg);
    err.status = res.status;
    throw err;
  }

  const msgObj = data?.choices?.[0]?.message || {};
  let teksOutput = "";
  if (typeof msgObj.content === "string" && msgObj.content.trim().length > 0) {
    teksOutput = msgObj.content;
  } else if (typeof msgObj.reasoning_content === "string" && msgObj.reasoning_content.trim().length > 0) {
    teksOutput = msgObj.reasoning_content;
  }

  if (!teksOutput || teksOutput.trim().length === 0) {
    const emptyErr = new Error("Respons model kosong");
    emptyErr.status = 502;
    throw emptyErr;
  }

  return teksOutput;
}

function susunHierarkiFallbackMenurun(tierAwal) {
  const petaHierarki = {
    "tier-kompleks": ["tier-kompleks", "tier-menengah", "tier-ringan"],
    "tier-menengah": ["tier-menengah", "tier-ringan"],
    "tier-ringan": ["tier-ringan"],
    "tier-vision": ["tier-vision"]
  };

  if (petaHierarki[tierAwal]) {
    return petaHierarki[tierAwal];
  }

  return [tierAwal, "tier-ringan"];
}

async function panggilLiteLLM(tierModel, messages, temperature = 0.25, jsonMode = false, maxTokens = 8192) {
  const urutanTier = susunHierarkiFallbackMenurun(tierModel);
  let errorTerakhir = null;

  for (let i = 0; i < urutanTier.length; i++) {
    const tierSaatIni = urutanTier[i];
    const punyaCadanganBerikutnya = i < urutanTier.length - 1;

    try {
      return await kirimRequestTunggal(tierSaatIni, messages, temperature, jsonMode, maxTokens);
    } catch (err) {
      errorTerakhir = err;

      // Jika gagal validasi JSON (HTTP 400), coba ulang 1x tanpa response_format pada tier yang sama
      if (jsonMode && (err.status === 400 || /json_validate_failed|Failed to validate JSON/i.test(err.message))) {
        try {
          return await kirimRequestTunggal(tierSaatIni, messages, temperature, false, maxTokens);
        } catch (errRetry) {
          errorTerakhir = errRetry;
=======
// KOMUNIKASI DENGAN LITELLM / CLOUDFLARE WORKER GATEWAY
// =========================================================

const LLM_TIMEOUT_BY_TIER = {
  "tier-ringan": 35000,
  "tier-menengah": 45000,
  "tier-kompleks": 65000,
  "tier-vision": 60000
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
    "tier-ringan": ["tier-ringan", "tier-menengah", "tier-kompleks"],
    "tier-menengah": ["tier-menengah", "tier-kompleks", "tier-ringan"],
    "tier-kompleks": ["tier-kompleks", "tier-menengah", "tier-ringan"]
  };

  if (petaPrioritas[tier]) {
    return petaPrioritas[tier];
  }

  // Jika pemanggil mengirim nama model spesifik, jadikan prioritas utama lalu fallback ke tier standar
  return [tier, "tier-kompleks", "tier-menengah", "tier-ringan"];
}

function bersihkanOutputLLM(rawContent) {
  return String(rawContent || "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .trim();
}

async function kirimRequestTunggal(tierModel, messages, temperature = 0.25, jsonMode = false, maxTokens = 8192) {
  const endpointUrl =
    typeof getChatCompletionsUrl === "function"
      ? getChatCompletionsUrl()
      : `${String(typeof LITELLM_BASE !== "undefined" ? LITELLM_BASE : "").replace(/\/+$/, "")}/v1/chat/completions`;

  const apiKey = typeof LITELLM_KEY !== "undefined" ? LITELLM_KEY : "webbel-rahasia-2026";
  const timeoutMs = LLM_TIMEOUT_BY_TIER[tierModel] || 50000;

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
  const rawOutput = choice?.message?.content ?? choice?.text ?? "";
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
    const maksPercobaan = tierSaatIni === "tier-vision" ? 2 : 2;

    for (let attempt = 0; attempt < maksPercobaan; attempt++) {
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
        if (jsonMode && status === 400 && /response_format|json_object/i.test(err.message || "")) {
          try {
            return await kirimRequestTunggal(tierSaatIni, messages, temperature, false, maxTokens);
          } catch (errNoJson) {
            errorTerakhir = errNoJson;
          }
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
        }

        // Timeout tidak diulang pada tier yang sama agar cepat beralih ke tier cadangan
        if (err?.isTimeout) {
          break;
        }

        // Retry 1x dengan backoff singkat untuk error sementara (rate limit / bad gateway / jaringan)
        const bolehRetry = attempt === 0 && (status === 0 || status === 429 || status >= 500);
        if (bolehRetry) {
          await jedaAsync(650 + Math.floor(Math.random() * 450));
          continue;
        }

        break;
      }
<<<<<<< HEAD

      // Hentikan segera jika error autentikasi gateway (401/403)
      if (errorTerakhir.status === 401 || errorTerakhir.status === 403) {
        break;
      }

      if (punyaCadanganBerikutnya) {
        console.warn(`[Webbel Gateway] Jalur ${tierSaatIni} padat (${errorTerakhir.message}), beralih ke ${urutanTier[i + 1]}...`);
      }
    }
  }

  throw errorTerakhir || new Error("Semua jalur model AI sedang sibuk.");
}
=======
    }

    console.warn(`[Webbel Gateway] Jalur ${tierSaatIni} gagal, beralih ke cadangan:`, errorTerakhir?.message);
  }

  throw errorTerakhir || new Error("Semua jalur model AI sedang sibuk. Silakan coba beberapa saat lagi.");
}
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
