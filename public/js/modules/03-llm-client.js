// =========================================================
// KOMUNIKASI DENGAN LITELLM GATEWAY
// =========================================================
async function kirimRequestTunggal(tierModel, messages, temperature, jsonMode, maxTokens = 8192, timeoutMs = 55000) {
  const payload = {
    model: tierModel,
    messages: messages,
    temperature: temperature,
    max_tokens: maxTokens
  };
  if (jsonMode) {
    payload.response_format = { type: "json_object" };
  }

  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);

  let res;
  try {
    res = await fetch(getChatCompletionsUrl(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${LITELLM_KEY}`
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
  } catch (fetchErr) {
    clearTimeout(timerId);
    if (fetchErr.name === "AbortError") {
      const errTimeout = new Error(`Waktu tunggu habis (${Math.round(timeoutMs / 1000)} detik) pada ${tierModel}`);
      errTimeout.status = 504;
      throw errTimeout;
    }
    throw fetchErr;
  } finally {
    clearTimeout(timerId);
  }

  const data = await res.json().catch(() => ({}));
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
    throw new Error("Respons model kosong, beralih ke jalur cadangan...");
  }

  return teksOutput;
}

async function panggilLiteLLM(tierModel, messages, temperature = 0.25, jsonMode = false, maxTokens = 8192) {
  const petaFallbackMenurun = {
    "tier-kompleks": ["tier-kompleks", "tier-menengah", "tier-ringan"],
    "tier-menengah": ["tier-menengah", "tier-ringan"],
    "tier-ringan": ["tier-ringan"],
    "tier-vision": ["tier-vision"]
  };

  const urutanTier = petaFallbackMenurun[tierModel] || [tierModel, "tier-menengah", "tier-ringan"];

  let errorTerakhir = null;
  for (let i = 0; i < urutanTier.length; i++) {
    const tierSaatIni = urutanTier[i];
    try {
      return await kirimRequestTunggal(tierSaatIni, messages, temperature, jsonMode, maxTokens);
    } catch (err) {
      errorTerakhir = err;
      if (jsonMode && (err.status === 400 || /json_validate_failed|Failed to validate JSON/i.test(err.message))) {
        try {
          return await kirimRequestTunggal(tierSaatIni, messages, temperature, false, maxTokens);
        } catch (errRetry) {
          errorTerakhir = errRetry;
        }
      }
      if (i < urutanTier.length - 1) {
        console.warn(`Tier ${tierSaatIni} gagal (${errorTerakhir.message}), beralih ke ${urutanTier[i + 1]}...`);
      }
    }
  }

  throw errorTerakhir || new Error("Semua jalur model AI sedang sibuk.");
}
