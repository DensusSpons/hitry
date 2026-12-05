// =========================================================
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
        }
      }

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
