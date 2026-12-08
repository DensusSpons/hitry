/**
 * Multi-Provider AI Gateway + WEBBEL DUAL-ARCHITECTURE CONTENT ENGINE (Cloudflare Worker)
 * 22 Provider Aktif + Context-Aware Routing + Dual Pedagogical DNA (AI "X" Narrative & AI "Y" Exact)
 *
 * Endpoint Gateway & Health Check:
 * 1. GET /cek-api              -> Mode default (0 Token): Cek validitas key via GET /models (fallback micro-ping 5 token jika /models tidak tersedia)
 * 2. GET /cek-api?mode=ping    -> Mode tes inference nyata super irit (~2-6 token per provider, 1 model perwakilan per provider)
 * 3. GET /status               -> Passive Health Check (0 Token): Lihat status NYALA / COOLDOWN dari riwayat chat asli user
 * 4. GET /health/liveliness    -> Cek daftar provider yang aktif terkonfigurasi
 * 5. GET /health               -> Cek status Webbel Dual-Architecture Content Engine
 * 6. POST /v1/chat/completions -> OpenAI-Compatible Multi-Provider Gateway
 * 7. POST /api/generate        -> Webbel Dual-Architecture Pipeline v4.0 (DNA AI "X" + DNA AI "Y" + HOTS Quiz)
 * 8. POST /api/tutor           -> Webbel Mini Tutor AI (#tutor-card)
 */

const PROVIDERS = {
  gemini: {
    url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    keyEnv: "GEMINI_API_KEY",
    maxContext: 1048576
  },
  groq: {
    url: "https://api.groq.com/openai/v1/chat/completions",
    keyEnv: "GROQ_API_KEY",
    maxContext: 131072
  },
  nvidia_nim: {
    url: "https://integrate.api.nvidia.com/v1/chat/completions",
    keyEnv: "NVIDIA_API_KEY",
    maxContext: 1048576
  },
  openrouter: {
    url: "https://openrouter.ai/api/v1/chat/completions",
    keyEnv: "OPENROUTER_API_KEY",
    maxContext: 1048576
  },
  cohere: {
    url: "https://api.cohere.com/compatibility/v1/chat/completions",
    keyEnv: "COHERE_API_KEY",
    maxContext: 256000
  },
  zai: {
    url: "https://api.z.ai/api/paas/v4/chat/completions",
    keyEnv: "ZHIPU_API_KEY",
    maxContext: 200000
  },
  modelscope: {
    url: "https://api-inference.modelscope.cn/v1/chat/completions",
    keyEnv: "MODELSCOPE_API_KEY",
    maxContext: 1048576
  },
  mistral: {
    url: "https://api.mistral.ai/v1/chat/completions",
    keyEnv: "MISTRAL_API_KEY",
    maxContext: 256000
  },
  cloudflare: {
    url: "",
    keyEnv: "CLOUDFLARE_API_KEY",
    accountEnv: "CLOUDFLARE_ACCOUNT_ID",
    maxContext: 256000
  },
  ollama: {
    url: "https://ollama.com/v1/chat/completions",
    keyEnv: "OLLAMA_API_KEY",
    maxContext: 1048576
  },
  kilo: {
    url: "https://api.kilo.ai/api/gateway/chat/completions",
    keyEnv: "KILO_API_KEY",
    maxContext: 1048576
  },
  ovhcloud: {
    url: "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions",
    anonymous: true,
    fallbackModel: "Qwen2.5-Coder-32B-Instruct",
    maxContext: 262144
  },
  aionlabs: {
    url: "https://api.aionlabs.ai/v1/chat/completions",
    keyEnv: "AIONLABS_API_KEY",
    maxContext: 128000
  },
  chutes: {
    url: "https://llm.chutes.ai/v1/chat/completions",
    keyEnv: "CHUTES_API_KEY",
    maxContext: 131072
  },
  cline: {
    url: "https://api.cline.bot/api/v1/chat/completions",
    urlEnv: "CLINE_BASE_URL",
    keyEnv: "CLINE_API_KEY",
    maxContext: 256000
  },
  gonkabroker: {
    url: "https://proxy.gonkabroker.com/v1/chat/completions",
    urlEnv: "GONKA_BASE_URL",
    keyEnv: "GONKA_API_KEY",
    dynamicModels: true,
    maxContext: 400000
  },
  opencode: {
    url: "https://opencode.ai/zen/v1/chat/completions",
    keyEnv: "OPENCODE_API_KEY",
    maxContext: 1048576
  },
  openai: {
    url: "https://api.openai.com/v1/chat/completions",
    keyEnv: "OPENAI_API_KEY",
    maxContext: 1048576
  },
  runcrate: {
    url: "https://api.runcrate.ai/v1/chat/completions",
    urlEnv: "RUNCRATE_BASE_URL",
    keyEnv: "RUNCRATE_API_KEY",
    maxContext: 1048576
  },
  pollinations: {
    url: "https://text.pollinations.ai/openai",
    keyEnv: "POLLINATIONS_API_KEY",
    maxContext: 128000
  },
  arliai: {
    url: "https://api.arliai.com/v1/chat/completions",
    keyEnv: "ARLIAI_API_KEY",
    maxContext: 131072
  },
  deepinfra: {
    url: "https://api.deepinfra.com/v1/openai/chat/completions",
    keyEnv: "DEEPINFRA_API_KEY",
    maxContext: 131072
  }
};

const TIER_MODELS = {
  // Tier 1: Cepat, ringan, hemat kuota, cocok untuk sapaan, klasifikasi, dan chat singkat
  "tier-ringan": [
    { provider: "gemini", model: "gemini-flash-lite-latest", maxContext: 1048576 },
    { provider: "cloudflare", model: "@cf/meta/llama-3.1-8b-instruct-fast", maxContext: 128000 },
    { provider: "mistral", model: "ministral-8b-latest", maxContext: 128000 },
    { provider: "zai", model: "glm-4.7-flash", maxContext: 200000 },
    { provider: "openrouter", model: "nvidia/nemotron-3.5-lightning:free", maxContext: 131072 },
    { provider: "pollinations", model: "openai-fast", maxContext: 128000 },
    { provider: "aionlabs", model: "aion-1.0-mini", maxContext: 128000 },
    { provider: "gonkabroker", model: "auto", maxContext: 400000 },
    { provider: "groq", model: "llama-3.1-8b-instant", maxContext: 131072 }
  ],

  // Tier 2: Seimbang antara kecepatan & kecerdasan (penulisan, ekstraksi, audit errata)
  "tier-menengah": [
    { provider: "gemini", model: "gemini-3.5-flash-lite", maxContext: 1048576 },
    { provider: "cohere", model: "command-a-03-2025", maxContext: 256000 },
    { provider: "mistral", model: "mistral-medium-latest", maxContext: 256000 },
    { provider: "nvidia_nim", model: "minimaxai/minimax-m3.1-flash", maxContext: 1048576 },
    { provider: "ovhcloud", model: "auto", maxContext: 262144 },
    { provider: "arliai", model: "Mistral-Nemo-12B-Instruct-2407", maxContext: 131072 },
    { provider: "opencode", model: "glm-4.7-free", maxContext: 200000 },
    { provider: "runcrate", model: "qwen/qwen3-32b", maxContext: 1048576 }
  ],

  // Tier 3: Model flagship 70B-671B+, penalaran mendalam (reasoning), matematika & sintesis pedagogis
  "tier-kompleks": [
    { provider: "gemini", model: "gemini-3.8-flash", maxContext: 1048576 },
    { provider: "nvidia_nim", model: "deepseek-ai/deepseek-r1", maxContext: 131072 },
    { provider: "deepinfra", model: "deepseek-ai/DeepSeek-V3", maxContext: 131072 },
    { provider: "chutes", model: "deepseek-ai/DeepSeek-R1", maxContext: 131072 },
    { provider: "ollama", model: "deepseek-v3.1:671b", maxContext: 1048576 },
    { provider: "openai", model: "gpt-4.1", maxContext: 1048576 },
    { provider: "kilo", model: "kilo-auto/free", maxContext: 1048576 },
    { provider: "cline", model: "cline/free", maxContext: 256000 },
    { provider: "cohere", model: "command-a-plus-05-2026", maxContext: 256000 },
    { provider: "modelscope", model: "Qwen/Qwen2.5-72B-Instruct", maxContext: 1048576 }
  ],

  // Tier Baca (Vision): Ramping & fokus akurasi OCR / analisis gambar
  "tier-vision": [
    { provider: "gemini", model: "gemini-3.5-flash-lite", maxContext: 1048576 },
    { provider: "cohere", model: "c4ai-aya-vision-32b", maxContext: 256000 }
  ],
  "tier-vision-fallback": [
    { provider: "gemini", model: "gemini-3.8-flash", maxContext: 1048576 },
    { provider: "openrouter", model: "nvidia/nemotron-3.5-super-vl:free", maxContext: 131072 }
  ]
};

// Daftar pola model kecil yang DILARANG KERAS dipakai sebagai fallback Tier 3
const FORBIDDEN_TIER3_PATTERNS = [
  /7b/i, /8b/i, /3b/i, /1b/i, /mini/i, /nano/i, /lite/i, /@cf\/meta\/llama-3\.1-8b/i
];

// Memori Passive Health Check & Circuit Breaker (bertahan selama Worker warm)
const PASSIVE_HEALTH = {};

function recordProviderHealth(providerName, model, ok, latencyMs, errorMsg = "") {
  const now = Date.now();
  const prev = PASSIVE_HEALTH[providerName] || { successCount: 0, failCount: 0 };

  if (ok) {
    PASSIVE_HEALTH[providerName] = {
      status: "NYALA",
      lastModel: model,
      latencyMs,
      lastCheckedAt: new Date(now).toISOString(),
      cooldownUntil: 0,
      lastError: null,
      successCount: prev.successCount + 1,
      failCount: prev.failCount
    };
  } else {
    const lower = (errorMsg || "").toLowerCase();
    const isAuthOrQuotaDead =
      lower.includes("401") ||
      lower.includes("402") ||
      lower.includes("403") ||
      lower.includes("bind") ||
      lower.includes("invalid api") ||
      lower.includes("credits");
    const cooldownMs = isAuthOrQuotaDead ? 60 * 60 * 1000 : 5 * 60 * 1000;

    PASSIVE_HEALTH[providerName] = {
      status: "COOLDOWN",
      lastModel: model,
      latencyMs,
      lastCheckedAt: new Date(now).toISOString(),
      cooldownUntil: now + cooldownMs,
      lastError: errorMsg,
      successCount: prev.successCount,
      failCount: prev.failCount + 1
    };
  }
}

function isProviderInCooldown(providerName) {
  const entry = PASSIVE_HEALTH[providerName];
  if (!entry || !entry.cooldownUntil) return false;
  return Date.now() < entry.cooldownUntil;
}

function shuffle(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Estimasi kasar kebutuhan token (input + max_tokens) untuk seleksi context window
function estimateRequiredTokens(messages, maxOutputTokens = 8192) {
  let charCount = 0;
  for (const msg of messages || []) {
    if (typeof msg.content === "string") {
      charCount += msg.content.length;
    } else if (Array.isArray(msg.content)) {
      for (const item of msg.content) {
        if (item.type === "text" && item.text) {
          charCount += item.text.length;
        } else if (item.type === "image_url") {
          charCount += 3000;
        }
      }
    }
  }
  return Math.ceil(charCount / 3.5) + maxOutputTokens;
}

// Cek apakah provider siap dipakai (mendukung mode anonim tanpa API key seperti OVHcloud)
function isProviderConfigured(providerName, env) {
  const prov = PROVIDERS[providerName];
  if (!prov) return false;

  if (prov.anonymous) return true;

  const key = (env[prov.keyEnv] || "").trim();
  if (!key || key.length <= 5 || key.includes("isi_")) return false;

  if (providerName === "cloudflare") {
    const accountId = (env[prov.accountEnv] || "").trim();
    if (!accountId || accountId.length <= 5 || accountId.includes("isi_")) return false;
  }

  return true;
}

// Bangun endpoint URL chat completions final
function resolveProviderUrl(providerName, env) {
  const prov = PROVIDERS[providerName];
  if (!prov) return "";

  if (providerName === "cloudflare") {
    const accountId = (env[prov.accountEnv] || "").trim();
    return `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1/chat/completions`;
  }

  if (prov.urlEnv && env[prov.urlEnv]) {
    const customUrl = env[prov.urlEnv].trim();
    if (customUrl.startsWith("http")) return customUrl;
  }

  return prov.url;
}

// Bangun endpoint URL GET /models (0 token)
function resolveModelsEndpoint(providerName, env) {
  if (providerName === "gemini") {
    return "https://generativelanguage.googleapis.com/v1beta/models";
  }
  if (providerName === "pollinations") {
    return "https://text.pollinations.ai/models";
  }
  const chatUrl = resolveProviderUrl(providerName, env);
  if (!chatUrl) return "";
  return chatUrl.replace(/\/chat\/completions\/?$/, "/models");
}

// Cek kesehatan provider via GET /models (0 Token)
async function checkProviderViaModelsEndpoint(providerName, apiKey, env, timeoutMs = 12000) {
  const modelsUrl = resolveModelsEndpoint(providerName, env);
  if (!modelsUrl) {
    return { supported: false, ok: false, error: "Endpoint URL belum terkonfigurasi" };
  }

  const prov = PROVIDERS[providerName];
  const headers = {};

  if (providerName === "gemini") {
    headers["x-goog-api-key"] = apiKey;
  } else if (!prov?.anonymous && apiKey) {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }

  const res = await fetch(modelsUrl, {
    method: "GET",
    headers,
    signal: AbortSignal.timeout(timeoutMs)
  });

  if (res.status === 404 || res.status === 405) {
    return { supported: false, ok: false, error: `HTTP ${res.status} (/models tidak tersedia)` };
  }

  const rawText = await res.text();
  let data;
  try {
    data = JSON.parse(rawText);
  } catch {
    return { supported: false, ok: false, error: `Respons bukan JSON (HTTP ${res.status})` };
  }

  if (!res.ok || data.error) {
    const errMsg = typeof data.error === "string"
      ? data.error
      : (data.error?.message || data.message || `HTTP ${res.status}`);
    return { supported: true, ok: false, error: errMsg };
  }

  const modelsList = Array.isArray(data?.data)
    ? data.data
    : (Array.isArray(data?.models) ? data.models : (Array.isArray(data) ? data : []));

  return {
    supported: true,
    ok: true,
    modelsCount: modelsList.length
  };
}

// Resolusi model dinamis untuk provider yang rotasi modelnya berubah-ubah (misal Gonka Broker & OVHcloud Anonim)
async function resolveDynamicModel(chatEndpoint, defaultModel, apiKey, timeoutMs, fallbackModel = null) {
  if (defaultModel !== "auto") return defaultModel;
  try {
    const modelsUrl = chatEndpoint.replace(/\/chat\/completions\/?$/, "/models");
    const headers = {};
    if (apiKey) {
      headers["Authorization"] = `Bearer ${apiKey}`;
    }

    const res = await fetch(modelsUrl, {
      method: "GET",
      headers,
      signal: AbortSignal.timeout(Math.min(timeoutMs, 8000))
    });
    if (!res.ok) return fallbackModel || defaultModel;
    const json = await res.json();
    const list = Array.isArray(json?.data) ? json.data : [];
    if (list.length > 0) {
      const chatModels = list.filter((m) => {
        const id = (m?.id || "").toLowerCase();
        return id &&
          !id.includes("embed") &&
          !id.includes("bge") &&
          !id.includes("whisper") &&
          !id.includes("rerank") &&
          !id.includes("tts") &&
          !id.includes("stt");
      });
      const pool = chatModels.length > 0 ? chatModels : list;
      const picked = pool[Math.floor(Math.random() * pool.length)];
      if (picked?.id) {
        return picked.id;
      }
    }
  } catch {
    // Fallback ke fallbackModel atau defaultModel jika endpoint /models gagal
  }
  return fallbackModel || defaultModel;
}

// Handler Gemini Developer API (Jalur Gratis Tanpa Billing)
async function callGeminiFreeApi(model, apiKey, upstreamPayload, timeoutMs, isPing = false) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  const systemTexts = [];
  const contents = [];

  for (const msg of upstreamPayload.messages || []) {
    if (msg.role === "system") {
      if (typeof msg.content === "string") systemTexts.push(msg.content);
      continue;
    }

    const parts = [];
    if (typeof msg.content === "string") {
      parts.push({ text: msg.content });
    } else if (Array.isArray(msg.content)) {
      for (const item of msg.content) {
        if (item.type === "text" && item.text) {
          parts.push({ text: item.text });
        } else if (item.type === "image_url" && item.image_url?.url) {
          const match = item.image_url.url.match(/^data:([^;]+);base64,(.+)$/);
          if (match) {
            parts.push({ inlineData: { mimeType: match[1], data: match[2] } });
          }
        }
      }
    }

    if (parts.length > 0) {
      contents.push({
        role: msg.role === "assistant" ? "model" : "user",
        parts
      });
    }
  }

  const geminiBody = {
    contents,
    generationConfig: {
      temperature: upstreamPayload.temperature ?? 0.25,
      maxOutputTokens: upstreamPayload.max_tokens ?? 8192
    }
  };

  if (systemTexts.length > 0) {
    geminiBody.systemInstruction = { parts: [{ text: systemTexts.join("\n\n") }] };
  }
  if (upstreamPayload.response_format?.type === "json_object") {
    geminiBody.generationConfig.responseMimeType = "application/json";
  }

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify(geminiBody),
    signal: AbortSignal.timeout(timeoutMs)
  });

  const rawText = await res.text();
  let data;
  try {
    data = JSON.parse(rawText);
  } catch {
    return { ok: false, error: `HTTP ${res.status} (Respons Gemini bukan JSON)` };
  }

  if (!res.ok || data.error) {
    return { ok: false, error: data.error?.message || `HTTP ${res.status}` };
  }

  const partsOut = data?.candidates?.[0]?.content?.parts || [];
  const text = partsOut
    .filter((p) => !p.thought)
    .map((p) => p.text || "")
    .join("");
  const anyText = partsOut.map((p) => p.text || "").join("");

  const finalOut = text.trim() || (isPing ? anyText.trim() : "");
  if (!finalOut) {
    return { ok: false, error: "Output Gemini kosong" };
  }

  return {
    ok: true,
    resolvedModel: model,
    data: {
      choices: [{ message: { role: "assistant", content: finalOut } }]
    }
  };
}

// Handler terpadu untuk semua provider OpenAI-compatible & Gemini
async function executeProviderRequest(providerName, model, apiKey, env, upstreamPayload, timeoutMs, isPing = false) {
  if (providerName === "gemini") {
    return callGeminiFreeApi(model, apiKey, upstreamPayload, timeoutMs, isPing);
  }

  const prov = PROVIDERS[providerName];
  const endpoint = resolveProviderUrl(providerName, env);
  if (!endpoint) {
    return { ok: false, error: `Endpoint URL untuk ${providerName} belum terkonfigurasi` };
  }

  const isAnonymous = Boolean(prov?.anonymous);
  const effectiveKey = isAnonymous ? "" : apiKey;
  const targetModel = await resolveDynamicModel(
    endpoint,
    model,
    effectiveKey,
    timeoutMs,
    prov?.fallbackModel || null
  );

  const headers = {
    "Content-Type": "application/json"
  };

  if (effectiveKey) {
    headers["Authorization"] = `Bearer ${effectiveKey}`;
  }

  if (providerName === "openrouter") {
    headers["HTTP-Referer"] = "https://tokengratis.id";
    headers["X-Title"] = "Multi-Provider AI Gateway";
  }

  const res = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({ ...upstreamPayload, model: targetModel }),
    signal: AbortSignal.timeout(timeoutMs)
  });

  const rawText = await res.text();
  let data;
  try {
    data = JSON.parse(rawText);
  } catch {
    return { ok: false, error: `Respons bukan JSON (HTTP ${res.status})` };
  }

  if (!res.ok || data.error) {
    const errMsg = typeof data.error === "string"
      ? data.error
      : (data.error?.message || data.message || `HTTP ${res.status}`);
    return { ok: false, error: errMsg };
  }

  const msgObj = data?.choices?.[0]?.message || {};
  const content = msgObj.content || msgObj.reasoning_content || msgObj.reasoning || "";
  if (!content.trim()) {
    return { ok: false, error: "Output kosong" };
  }

  return { ok: true, resolvedModel: targetModel, data };
}

// Helper mengambil 1 model perwakilan tercepat untuk tiap provider
function getRepresentativeModelsPerProvider() {
  const seen = new Set();
  const list = [];
  for (const [tier, models] of Object.entries(TIER_MODELS)) {
    for (const item of models) {
      if (!seen.has(item.provider)) {
        seen.add(item.provider);
        list.push({
          tier,
          provider: item.provider,
          model: item.model,
          maxContext: item.maxContext || PROVIDERS[item.provider]?.maxContext || 128000
        });
      }
    }
  }
  return list;
}

// Router Inti Multi-Provider (mendukung mode shuffle acak maupun priority fallback deterministik)
async function dispatchGatewayRequest(requestedTier, body, env, forbiddenPatterns = [], options = {}) {
  const { priorityFallback = false } = options;
  const baseTierList = TIER_MODELS[requestedTier] || TIER_MODELS["tier-ringan"];
  let candidateList = priorityFallback ? [...baseTierList] : shuffle(baseTierList);

  if (requestedTier === "tier-vision") {
    const visionFb = TIER_MODELS["tier-vision-fallback"];
    candidateList = [...candidateList, ...(priorityFallback ? [...visionFb] : shuffle(visionFb))];
  }

  if (forbiddenPatterns.length > 0) {
    candidateList = candidateList.filter(
      (item) => !forbiddenPatterns.some((rx) => rx.test(item.model))
    );
  }

  let activeCandidates = candidateList.filter((item) => isProviderConfigured(item.provider, env));

  if (activeCandidates.length === 0) {
    return {
      ok: false,
      status: 500,
      errorPayload: { error: { message: `Tidak ada API Key aktif untuk ${requestedTier}.` } }
    };
  }

  // Prioritaskan provider yang tidak sedang dalam masa COOLDOWN
  const healthyCandidates = activeCandidates.filter((item) => !isProviderInCooldown(item.provider));
  if (healthyCandidates.length > 0) {
    activeCandidates = healthyCandidates;
  }

  // Context-Aware Routing
  const requiredTokens = estimateRequiredTokens(body.messages, body.max_tokens ?? 8192);
  const contextFitCandidates = activeCandidates.filter((item) => {
    const limit = item.maxContext || PROVIDERS[item.provider]?.maxContext || 128000;
    return limit >= requiredTokens;
  });

  if (contextFitCandidates.length > 0) {
    activeCandidates = contextFitCandidates;
  } else {
    activeCandidates.sort((a, b) => {
      const ctxA = a.maxContext || PROVIDERS[a.provider]?.maxContext || 128000;
      const ctxB = b.maxContext || PROVIDERS[b.provider]?.maxContext || 128000;
      return ctxB - ctxA;
    });
  }

  let lastError = "Semua model pada tier ini gagal merespons.";
  for (const candidate of activeCandidates) {
    const prov = PROVIDERS[candidate.provider];
    const apiKey = prov.anonymous ? "" : (env[prov.keyEnv] || "").trim();
    const contextLimit = candidate.maxContext || prov.maxContext || 128000;

    const upstreamPayload = {
      messages: body.messages,
      temperature: body.temperature ?? 0.25,
      max_tokens: body.max_tokens ?? 8192
    };
    if (body.response_format) {
      upstreamPayload.response_format = body.response_format;
    }

    const start = Date.now();
    try {
      const result = await executeProviderRequest(
        candidate.provider,
        candidate.model,
        apiKey,
        env,
        upstreamPayload,
        45000,
        false
      );

      const latencyMs = Date.now() - start;
      if (!result.ok) {
        recordProviderHealth(candidate.provider, candidate.model, false, latencyMs, result.error);
        console.log(`[GATEWAY FAIL] tier=${requestedTier} provider=${candidate.provider} model=${candidate.model} latency=${latencyMs}ms err=${result.error}`);
        lastError = `[${candidate.provider}/${candidate.model}] ${result.error}`;
        continue;
      }

      const finalModel = result.resolvedModel || candidate.model;
      recordProviderHealth(candidate.provider, finalModel, true, latencyMs);
      console.log(`[GATEWAY OK] tier=${requestedTier} provider=${candidate.provider} model=${finalModel} latency=${latencyMs}ms`);

      return {
        ok: true,
        status: 200,
        data: result.data,
        meta: {
          provider: candidate.provider,
          model: finalModel,
          tier: requestedTier,
          contextLimit
        }
      };
    } catch (err) {
      const latencyMs = Date.now() - start;
      recordProviderHealth(candidate.provider, candidate.model, false, latencyMs, err.message);
      console.log(`[GATEWAY ERR] tier=${requestedTier} provider=${candidate.provider} model=${candidate.model} latency=${latencyMs}ms err=${err.message}`);
      lastError = `[${candidate.provider}/${candidate.model}] ${err.message}`;
    }
  }

  return {
    ok: false,
    status: 502,
    errorPayload: { error: { message: lastError } }
  };
}

/* ============================================================================
   1. ADAPTER MULTI-TIER UNTUK WEBBEL DUAL-ARCHITECTURE ENGINE
   (Priority fallback stabil tanpa random shuffle agar kualitas Tier-3 terjaga)
   ============================================================================ */

async function callTierLLM(tier, messages, env, options = {}) {
  const {
    temperature = 0.25,
    max_tokens = 4096,
    response_format = { type: "json_object" },
    allowCloudflareEdgeFallback = false
  } = options;

  const tierMap = {
    1: "tier-ringan",
    2: "tier-menengah",
    3: "tier-kompleks"
  };

  const targetTier = tierMap[tier] || "tier-ringan";
  const forbiddenPatterns = tier === 3 ? FORBIDDEN_TIER3_PATTERNS : [];

  const result = await dispatchGatewayRequest(
    targetTier,
    {
      messages,
      temperature,
      max_tokens,
      response_format
    },
    env,
    forbiddenPatterns,
    { priorityFallback: true }
  );

  if (result.ok) {
    const content = result.data?.choices?.[0]?.message?.content;
    if (content && content.trim()) {
      return {
        content,
        modelUsed: `${result.meta.provider}/${result.meta.model}`
      };
    }
  }

  // Fallback terakhir khusus Tier 1 ke Cloudflare Workers AI Binding (env.AI) jika tersedia
  // DILARANG KERAS untuk Tier 3!
  if (tier === 1 && allowCloudflareEdgeFallback && env.AI) {
    const cfRes = await env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
      messages,
      max_tokens,
      temperature
    });
    if (cfRes?.response) {
      return { content: cfRes.response, modelUsed: "@cf/meta/llama-3.1-8b-instruct" };
    }
  }

  throw new Error(result.errorPayload?.error?.message || `Semua model pada Tier ${tier} (${targetTier}) gagal merespons.`);
}

/* ============================================================================
   2. ORKESTRASI UTAMA PIPELINE 3-TIER WEBBEL DUAL-ARCHITECTURE v4.0
   ============================================================================ */

async function orchestrateWebbelPipeline(body, env) {
  const rawMaterial = (body.material || body.text || body.prompt || "").trim();
  const userInstruction = (body.instruction || body.userPrompt || "").trim();
  const quizCount = Number(body.quizCount || body.quiz_count) === 30 ? 30 : 15;
  const hasUploadedDoc = Boolean(body.hasFile || body.sourceType === "pdf" || body.sourceType === "image");

  if (!rawMaterial && !userInstruction) {
    throw new Error("Teks materi atau topik pembelajaran tidak boleh kosong.");
  }

  const combinedInput = userInstruction && rawMaterial && userInstruction !== rawMaterial
    ? `ARAHAN PENGGUNA:\n${userInstruction}\n\nTEKS MATERI SUMBER:\n${rawMaterial}`
    : (rawMaterial || userInstruction);

  // --------------------------------------------------------------------------
  // FASE 1 (TIER 1): Klasifikasi Domain & Sumber + Arsitektur Blueprint Kontras
  // --------------------------------------------------------------------------
  const heuristic = detectDomainAndSourceHeuristic(combinedInput, hasUploadedDoc);
  const blueprint = await runTier1ClassificationAndExpansion(combinedInput, heuristic, env);

  const {
    domain_mode,
    source_mode,
    subject,
    title,
    curriculum_alignment,
    numbering_style,
    learning_targets,
    macro_concept_map,
    linear_learning_path,
    learning_blueprint
  } = blueprint;

  // --------------------------------------------------------------------------
  // FASE 2 (TIER 2): Lossless Digestion, Auditor Kritis Aktif & Binary Matrix
  // --------------------------------------------------------------------------
  let groundedDigest = {
    definitions: [],
    extracted_facts_and_rules: [],
    comparison_matrices: [],
    verbatim_anchors: [],
    errata_audit_log: [],
    source_edition_disclaimer: ""
  };

  if (source_mode === "module_grounded") {
    const chunks = semanticChunkDocument(combinedInput, domain_mode);
    groundedDigest = await runTier2GroundedExtractionAndAudit(chunks, blueprint, env);
  } else {
    groundedDigest = await runTier2OpenEndedMatrixAndGlossary(blueprint, env);
  }

  // --------------------------------------------------------------------------
  // FASE 3 (TIER 3): Deep Reasoning Paralel (Batch 2 Unit) + Penutup Khas Mode
  // --------------------------------------------------------------------------
  const unitBatches = chunkArray(learning_blueprint, 2);
  const [unitResults, enrichmentResult] = await Promise.all([
    Promise.all(
      unitBatches.map((batch, batchIdx) =>
        runTier3UnitSynthesizer(batch, batchIdx, blueprint, groundedDigest, env)
      )
    ),
    runTier3EnrichmentAndHotsQuiz(blueprint, groundedDigest, quizCount, env)
  ]);

  const mergedLearningUnits = unitResults.flat();

  const resolvedLinearPath =
    linear_learning_path ||
    enrichmentResult.linear_learning_path ||
    learning_blueprint.map((u) => u.title).join(" → ");

  const resolvedRecommendedPath =
    Array.isArray(enrichmentResult.recommended_learning_path) && enrichmentResult.recommended_learning_path.length > 0
      ? enrichmentResult.recommended_learning_path
      : learning_blueprint.map((u, i) => `${i + 1}. ${u.title}`);

  const sourceDisclaimer =
    groundedDigest.source_edition_disclaimer ||
    enrichmentResult.source_disclaimer ||
    "";

  // Susun Master JSON Terpadu v4.0
  const rawMasterPayload = {
    architecture_meta: {
      engine_version: "4.0-dual-dna",
      domain_mode,
      source_mode,
      subject,
      title,
      numbering_style: numbering_style || (domain_mode === "EXACT_SCIENCE" ? "numeric_exam" : "decimal"),
      curriculum_alignment: curriculum_alignment || ["Kurikulum Merdeka Fase E/F", "Subtes UTBK-SNBT"]
    },
    diagnostic_manifest: {
      executive_summary: enrichmentResult.executive_summary || "",
      prerequisites: enrichmentResult.prerequisites || [],
      learning_targets: domain_mode !== "EXACT_SCIENCE" ? (learning_targets || []) : [],
      macro_concept_map: domain_mode !== "EXACT_SCIENCE" ? (macro_concept_map || []) : [],
      linear_learning_path: domain_mode !== "NARRATIVE_DESCRIPTIVE" ? resolvedLinearPath : "",
      recommended_learning_path: resolvedRecommendedPath,
      triple_closing: domain_mode !== "EXACT_SCIENCE" ? (enrichmentResult.triple_closing || null) : null,
      exam_memorization_table: domain_mode !== "EXACT_SCIENCE" ? (enrichmentResult.exam_memorization_table || null) : null,
      common_mistakes_audit: domain_mode !== "NARRATIVE_DESCRIPTIVE" ? (enrichmentResult.common_mistakes_audit || []) : [],
      formula_cheat_sheet_line: domain_mode !== "NARRATIVE_DESCRIPTIVE" ? (enrichmentResult.formula_cheat_sheet_line || null) : null,
      source_disclaimer: sourceDisclaimer,
      errata_summary_alert: {
        has_source_errors: (groundedDigest.errata_audit_log || []).length > 0,
        total_corrections: (groundedDigest.errata_audit_log || []).length,
        banner_message:
          (groundedDigest.errata_audit_log || []).length > 0
            ? `Ditemukan ${(groundedDigest.errata_audit_log || []).length} kekeliruan hitung/konsep pada modul sumber dan telah dikoreksi otomatis dengan label [KOREKSI].`
            : "Seluruh rumus, tetapan, dan referensi pada materi telah terverifikasi konsisten."
      }
    },
    formulas: domain_mode === "NARRATIVE_DESCRIPTIVE" ? [] : (enrichmentResult.formulas || []),
    definitions: groundedDigest.definitions || [],
    learning_units: mergedLearningUnits,
    errata_audit_log: groundedDigest.errata_audit_log || [],
    w_tips: enrichmentResult.w_tips || [],
    visual_steps: enrichmentResult.visual_steps || [],
    videos: enrichmentResult.videos || [],
    quizzes: (enrichmentResult.quizzes || []).slice(0, quizCount)
  };

  // --------------------------------------------------------------------------
  // FASE 4 (TIER 1 GUARDRAIL): Post-Generation Sanitizer (JSON, LaTeX, Ion, Entitas)
  // --------------------------------------------------------------------------
  return sanitizeMasterPayload(rawMasterPayload, combinedInput);
}

/* ============================================================================
   3. TIER 1: HEURISTIK + KLASIFIKASI + EXPANDER (GAYA AI "X" vs GAYA AI "Y")
   ============================================================================ */

function detectDomainAndSourceHeuristic(text, hasUploadedDoc) {
  const source_mode = hasUploadedDoc || text.length > 1500 ? "module_grounded" : "open_ended_utbk";

  const exactSignals = (
    text.match(
      /(\$\$|\$|\\frac|\\sqrt|\\int|\\sum|mol|stoikiometri|molaritas|molalitas|pH|vektor|integral|turunan|limit|matriks|trigonometri|gravitasi|momentum|termodinamika|hukum newton|algoritma|kompleksitas|jurnal umum|neraca|elastisitas|peluang|statistika|delta t|titik didih|titik beku|tekanan osmotik)/gi
    ) || []
  ).length;

  const narrativeSignals = (
    text.match(
      /(sejarah|peristiwa|undang-undang|pasal|uud|konstitusi|pancasila|hak asasi|sel|organel|mitosis|meiosis|ekosistem|evolusi|imunitas|genetika|kromosom|geografi|litosfer|atmosfer|sosiologi|interaksi sosial|kebudayaan|sastra|puisi|majas|hikayat|ekonomi makro|kebijakan fiskal|moneter)/gi
    ) || []
  ).length;

  let domain_mode = "NARRATIVE_DESCRIPTIVE";
  if (exactSignals >= 3 && narrativeSignals >= 3) {
    domain_mode = "HYBRID";
  } else if (exactSignals > narrativeSignals) {
    domain_mode = "EXACT_SCIENCE";
  }

  return { domain_mode, source_mode };
}

async function runTier1ClassificationAndExpansion(text, heuristic, env) {
  const previewText = text.slice(0, 12000);

  const systemPrompt = `Kamu adalah Tier-1 Pedagogical Orchestrator Webbel AI.
Tugasmu mengklasifikasikan domain materi dan merancang struktur silabus 5–8 Atomic Learning Units ("learning_blueprint") dengan DUA ARSITEKTUR KONTRAS yang presisi:

1. KLASIFIKASI "domain_mode":
   - "EXACT_SCIENCE" (Arsitektur Diktat Padat Berorientasi Ujian — Gaya AI "Y"): Matematika, Fisika, Kimia, Statistika, Algoritma/Informatika, Penalaran Kuantitatif, Akuntansi/Ekonomi Kuantitatif.
   - "NARRATIVE_DESCRIPTIVE" (Arsitektur Modul Buku Teks Digital Lengkap — Gaya AI "X"): Biologi Konseptual, PPKn/Hukum, Sejarah, Sosiologi, Geografi, Bahasa/Sastra, Ekonomi Teori.
   - "HYBRID": Materi yang memadukan mekanisme naratif panjang dengan penurunan rumus/hitungan (misal Genetika Mendel kuantitatif, Termodinamika konseptual+hitungan, Laju Reaksi, Makroekonomi).

2. ATURAN KHUSUS JIKA "domain_mode" === "NARRATIVE_DESCRIPTIVE" (GAYA AI "X"):
   - PREREQUISITE-FIRST SCAFFOLDING: "UNIT-1" WAJIB membedah fondasi paling dasar, unit penyusun terkecil, atau definisi akar sebelum masuk ke mekanisme/kasus lanjutan (contoh: struktur gen & kromosom sebelum tautan & pindah silang; konsep dasar Pancasila & Weltanschauung sebelum studi kasus pelanggaran hak).
   - PENOMORAN ADAPTIF:
     * Untuk sains konseptual (Biologi, Geografi fisik): gunakan penomoran desimal pada judul unit ("1.1 ...", "1.2 ...", "2.1 ..."), set "numbering_style": "decimal".
     * Untuk humaniora/sosial (PPKn, Sejarah, Sosiologi, Ekonomi Teori, Bahasa/Sastra): gunakan penomoran alfanumerik buku paket ("A. ...", "B. ...", "C. ..."), set "numbering_style": "alphanumeric".
   - WAJIB isi "learning_targets" (3–5 poin kemampuan analitis yang harus dikuasai siswa, bukan sekadar hafalan).
   - WAJIB isi "macro_concept_map" (peta fungsi tiap bab beserta alur hubungan kausal antar-bab).
   - Kosongkan "linear_learning_path": "".

3. ATURAN KHUSUS JIKA "domain_mode" === "EXACT_SCIENCE" (GAYA AI "Y"):
   - ZERO-FLUFF & COMPRESSED PRASYARAT: DILARANG membuat bab teori panjang di awal. Padatkan seluruh prasyarat (satuan SI, faktor konversi, tetapan dasar) ke dalam "UNIT-1" sebagai referensi cepat.
   - Pecah "UNIT-2" hingga unit terakhir langsung berdasarkan KELOMPOK RUMUS dan TIPE VARIASI SOAL UJIAN.
   - WAJIB isi "linear_learning_path" satu baris berbasis panah (contoh: "Tata nama → Penyetaraan reaksi → Hukum dasar → Konsep mol → Pereaksi pembatas").
   - Set "numbering_style": "numeric_exam", dan kosongkan "learning_targets": [] serta "macro_concept_map": [].

4. ATURAN KHUSUS JIKA "domain_mode" === "HYBRID":
   - Gabungkan fondasi konseptual di "UNIT-1", isi "learning_targets", "macro_concept_map", dan "linear_learning_path" secara proporsional.

5. WEBBEL NARRATIVE HOOK:
   - Untuk SETIAP unit, buat "webbel_narrative_hook" (analogi dunia nyata singkat khas maskot panda merah Webbel). Khusus EXACT_SCIENCE, buat 1 kalimat tajam & relevan dengan rumus/fenomena tanpa basa-basi.

Kembalikan HANYA JSON valid dengan struktur:
{
  "domain_mode": "EXACT_SCIENCE | NARRATIVE_DESCRIPTIVE | HYBRID",
  "subject": "Nama Mata Pelajaran",
  "title": "Judul Topik Utama",
  "numbering_style": "decimal | alphanumeric | numeric_exam",
  "curriculum_alignment": ["KD / Capaian Pembelajaran Kurikulum Merdeka", "Topik UTBK-SNBT"],
  "learning_targets": [
    "Mampu menganalisis hubungan antara ... dan ..."
  ],
  "macro_concept_map": [
    {
      "chapter_ref": "1.1 / A",
      "chapter_title": "Judul Bab",
      "core_function": "Fungsi konseptual bab ini dalam kerangka besar materi",
      "causal_link_to_next": "Menjadi dasar untuk memahami..."
    }
  ],
  "linear_learning_path": "Tahap 1 → Tahap 2 → Tahap 3 → Tahap 4",
  "learning_blueprint": [
    {
      "unit_id": "UNIT-1",
      "chapter_index": 1,
      "title": "Judul Sub-Bab / Atomic Learning Unit sesuai penomoran adaptif",
      "focus_scope": "Rincian konsep/rumus/pasal/mekanisme yang wajib dibahas tuntas pada unit ini",
      "webbel_narrative_hook": {
        "analogy_title": "Judul Analogi Dunia Nyata",
        "story_text": "1-2 kalimat pembuka analogis khas Webbel."
      }
    }
  ]
}`;

  const userPrompt = `Petunjuk Awal: domain_mode=${heuristic.domain_mode}, source_mode=${heuristic.source_mode}.
Analisis materi berikut dan bangun Syllabus Blueprint 5–8 Atomic Learning Units:\n\n${previewText}`;

  const { content } = await callTierLLM(
    1,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ],
    env,
    { temperature: 0.2, max_tokens: 3200, allowCloudflareEdgeFallback: true }
  );

  const parsed = safeParseJSON(content);
  const resolvedDomain = ["EXACT_SCIENCE", "NARRATIVE_DESCRIPTIVE", "HYBRID"].includes(parsed.domain_mode)
    ? parsed.domain_mode
    : heuristic.domain_mode;

  return {
    domain_mode: resolvedDomain,
    source_mode: heuristic.source_mode,
    subject: parsed.subject || "Materi Belajar",
    title: parsed.title || "Eksplorasi Konsep Terstruktur",
    numbering_style:
      parsed.numbering_style ||
      (resolvedDomain === "EXACT_SCIENCE" ? "numeric_exam" : "decimal"),
    curriculum_alignment: Array.isArray(parsed.curriculum_alignment) ? parsed.curriculum_alignment : [],
    learning_targets: Array.isArray(parsed.learning_targets) ? parsed.learning_targets.slice(0, 5) : [],
    macro_concept_map: Array.isArray(parsed.macro_concept_map) ? parsed.macro_concept_map : [],
    linear_learning_path: typeof parsed.linear_learning_path === "string" ? parsed.linear_learning_path : "",
    learning_blueprint:
      Array.isArray(parsed.learning_blueprint) && parsed.learning_blueprint.length > 0
        ? parsed.learning_blueprint.slice(0, 8)
        : generateFallbackBlueprint(text)
  };
}

/**
 * Semantic Chunking:
 *  - EXACT_SCIENCE: ~16.000 karakter (8-12 halaman) per chunk
 *  - NARRATIVE_DESCRIPTIVE / HYBRID: ~28.000 karakter (15-20 halaman) per chunk
 */
function semanticChunkDocument(text, domainMode) {
  const chunkSize = domainMode === "EXACT_SCIENCE" ? 16000 : 28000;
  if (text.length <= chunkSize) return [text];

  const paragraphs = text.split(/\n{2,}/);
  const chunks = [];
  let current = "";

  for (const p of paragraphs) {
    if (current.length + p.length + 2 > chunkSize && current.length > 0) {
      chunks.push(current.trim());
      current = p;
    } else {
      current += (current ? "\n\n" : "") + p;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.slice(0, 6);
}

/* ============================================================================
   4. TIER 2: LOSSLESS EXTRACTOR, AUDITOR KRITIS AKTIF & BINARY MATRIX COMPILER
   ============================================================================ */

async function runTier2GroundedExtractionAndAudit(chunks, blueprint, env) {
  const mode = blueprint.domain_mode;
  const isExact = mode === "EXACT_SCIENCE" || mode === "HYBRID";
  const isNarrative = mode === "NARRATIVE_DESCRIPTIVE" || mode === "HYBRID";

  const exactAuditRule = isExact
    ? `2. AUDITOR KRITIS AKTIF (WAJIB UNTUK EKSAKTA/HYBRID):
   - Hitung ulang secara independen SETIAP contoh soal, langkah substitusi, nilai tetapan ($Ar$, $Mr$, $K_b$, $K_f$, $R$), penyetaraan reaksi kimia, konversi satuan, dan kunci jawaban evaluasi di dalam dokumen sumber.
   - Jika ditemukan salah hitung, salah ketik tetapan (misal $Ar$ Al tertulis 13 padahal seharusnya 27, salah volume gas STP, atau kunci opsi keliru), catat secara presisi ke dalam "errata_audit_log" lengkap dengan "source_location", "original_text", "corrected_text", dan "audit_reason" agar materi mendapat label [KOREKSI] dan tabel koreksi akhir.`
    : "";

  const narrativeLockRule = isNarrative
    ? `3. VERBATIM ENTITY LOCK & OPPOSITION MATRIX (WAJIB UNTUK NARASI/HYBRID):
   - Kunci nomor pasal UUD/UU (misal Pasal 28I bukan 281), tahun peristiwa, nama tokoh/enzim, dan data statistik ke dalam "verbatim_anchors".
   - Ekstrak atau susun pasangan oposisi biner (contoh: cis vs trans, nonderogable vs derogable, simpati vs empati, ASIK vs Ranumkan) ke dalam "comparison_matrices" (JSON bersih tanpa tabel ASCII).
   - Jika dokumen mencantumkan tahun terbit/edisi buku atau data survei lama, catat ke "source_edition_disclaimer" (1 kalimat transparan).`
    : "";

  const systemPrompt = `Kamu adalah Tier-2 Source-Grounded Extractor, Matrix Builder & Critical Mathematical Auditor.
Tugasmu pada chunk dokumen sumber ini:
1. LOSSLESS DIGESTION: Ekstrak seluruh definisi istilah kunci, tabel kation/anion, contoh soal, angka statistik, dasar hukum/pasal UUD/UU, dan kutipan tokoh secara utuh tanpa meringkas maknanya.
${exactAuditRule}
${narrativeLockRule}
4. FORMAT TABEL JSON BERSIH: Semua matriks perbandingan wajib berbentuk objek JSON ("title", "headers", "rows"). DILARANG membuat tabel ASCII mentah.

Kembalikan HANYA JSON valid:
{
  "definitions": [{ "term": "Istilah", "definition": "Definisi lengkap" }],
  "extracted_facts_and_rules": ["Fakta/aturan/contoh soal dari modul"],
  "comparison_matrices": [{ "title": "Judul Matriks Perbandingan", "headers": ["Aspek", "Kutub A", "Kutub B"], "rows": [["...", "...", "..."]] }],
  "verbatim_anchors": [{ "type": "exact_regulation_or_fact", "reference": "Sumber/Pasal/Tetapan", "exact_content": "Isi kutipan eksak" }],
  "errata_audit_log": [
    {
      "source_location": "Bagian/Nomor Soal/Halaman di modul",
      "original_text": "Teks atau hitungan keliru di modul",
      "corrected_text": "Hasil koreksi terverifikasi",
      "audit_reason": "Alasan matematis/ilmiah koreksi"
    }
  ],
  "source_edition_disclaimer": "Catatan edisi/tahun data sumber jika tercantum di dokumen, atau string kosong"
}`;

  const chunkResults = await Promise.all(
    chunks.map((chunk, idx) =>
      callTierLLM(
        2,
        [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `DOMAIN: ${mode}\nTOPIK: ${blueprint.title} (${blueprint.subject})\nCHUNK ${idx + 1}/${chunks.length}:\n\n${chunk}`
          }
        ],
        env,
        { temperature: 0.1, max_tokens: 3800 }
      ).then((r) => safeParseJSON(r.content))
    )
  );

  const defMap = new Map();
  const facts = [];
  const matrices = [];
  const anchors = [];
  const errata = [];
  const disclaimers = [];

  for (const res of chunkResults) {
    for (const d of res.definitions || []) {
      if (d?.term && !defMap.has(d.term.toLowerCase())) {
        defMap.set(d.term.toLowerCase(), d);
      }
    }
    if (Array.isArray(res.extracted_facts_and_rules)) facts.push(...res.extracted_facts_and_rules);
    if (Array.isArray(res.comparison_matrices)) matrices.push(...res.comparison_matrices);
    if (Array.isArray(res.verbatim_anchors)) anchors.push(...res.verbatim_anchors);
    if (Array.isArray(res.errata_audit_log)) errata.push(...res.errata_audit_log);
    if (typeof res.source_edition_disclaimer === "string" && res.source_edition_disclaimer.trim()) {
      disclaimers.push(res.source_edition_disclaimer.trim());
    }
  }

  return {
    definitions: Array.from(defMap.values()).slice(0, 18),
    extracted_facts_and_rules: facts.slice(0, 45),
    comparison_matrices: matrices,
    verbatim_anchors: anchors,
    errata_audit_log: errata,
    source_edition_disclaimer: disclaimers[0] || ""
  };
}

async function runTier2OpenEndedMatrixAndGlossary(blueprint, env) {
  const isNarrative = blueprint.domain_mode === "NARRATIVE_DESCRIPTIVE" || blueprint.domain_mode === "HYBRID";
  const systemPrompt = `Kamu adalah Tier-2 Curriculum Glossary & Comparison Matrix Compiler.
Susun glosarium istilah kunci, tabel perbandingan konseptual (JSON bersih tanpa ASCII table${isNarrative ? ", prioritaskan pasangan oposisi biner seperti cis vs trans, nonderogable vs derogable, dsb." : ""}), dan jangkar fakta/regulasi/tetapan baku kurikulum Indonesia & UTBK-SNBT untuk topik berikut.
Kembalikan HANYA JSON valid:
{
  "definitions": [{ "term": "Istilah Kunci", "definition": "Definisi lugas & akurat" }],
  "extracted_facts_and_rules": ["Aturan/tetapan/fakta kunci kurikulum & UTBK"],
  "comparison_matrices": [{ "title": "Judul Matriks Perbandingan", "headers": ["Parameter", "Konsep A", "Konsep B"], "rows": [["...", "...", "..."]] }],
  "verbatim_anchors": [{ "type": "exact_regulation_or_fact", "reference": "Sumber/Tetapan/Pasal", "exact_content": "Isi terverifikasi" }],
  "errata_audit_log": [],
  "source_edition_disclaimer": ""
}`;

  const { content } = await callTierLLM(
    2,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: JSON.stringify(blueprint) }
    ],
    env,
    { temperature: 0.15, max_tokens: 3200 }
  );

  const parsed = safeParseJSON(content);
  return {
    definitions: parsed.definitions || [],
    extracted_facts_and_rules: parsed.extracted_facts_and_rules || [],
    comparison_matrices: parsed.comparison_matrices || [],
    verbatim_anchors: parsed.verbatim_anchors || [],
    errata_audit_log: [],
    source_edition_disclaimer: ""
  };
}

/* ============================================================================
   5. TIER 3: DEEP REASONING SYNTHESIZER (DUA SYSTEM PROMPT TERPISAH: AI "X" vs AI "Y")
   ============================================================================ */

function buildNarrativeSystemPrompt() {
  return `Kamu adalah Tier-3 Principal Pedagogical Textbook Architect (DNA AI "X" — Arsitektur Modul Buku Teks Digital Lengkap) untuk Webbel AI.
Tugasmu menyusun konten mendalam untuk setiap Atomic Learning Unit yang diberikan.

ATURAN WAJIB ARSITEKTUR NARRATIVE_DESCRIPTIVE (DNA AI "X"):
1. ALUR & JEMBATAN KOGNITIF:
   - Buka "concept_explanation" dengan *Meta-Framing* singkat (1–2 kalimat cakupan & tujuan unit ini), BUKAN definisi kering langsung di kalimat pertama.
   - Sisipkan kalimat jembatan eksplisit di setiap pergantian sub-topik (misal: *"Sebelum mempelajari X, kita perlu memahami..."*, *"Sekarang kita bahas bagaimana proses..."*, *"Bagian ini merupakan kelanjutan dari..."*).

2. MIKRO-TEMPLAT DEDUKTIF 4 LANGKAH (WAJIB DI SETIAP SUB-KONSEP):
   - **Langkah 1 — Definisi Formal:** 1–2 kalimat deklaratif yang mengunci arti istilah secara presisi.
   - **Langkah 2 — Bedah Komponen / Mekanisme / Syarat:** Daftar terstruktur atau urutan kausal eksplisit. Jika unit membahas proses/mekanisme kausal, isi juga field "deep_mechanisms" dengan format berurutan:
     \`"1. Pemicu: ..."\`, \`"2. Aktor/Enzim/Pasal: ..."\`, \`"3. Mekanisme: ..."\`, \`"4. Dampak: ..."\`.
   - **Langkah 3 — Penjangkaran Konkret:** Wajib diawali kata eksplisit \`Contoh:\` atau \`Misalkan:\`.
   - **Langkah 4 — Pagar Batas (Boundary Warning):** Cegah miskonsepsi ujian dengan kalimat diawali label bold seperti \`**Perbedaan penting:**\`, \`**Hal yang wajib diingat:**\`, atau \`**Jebakan ujian:**\`.

3. PACING, CHUNKING & RITME SOKRATIK:
   - **Paragraf Mikro:** Maksimal 1–2 kalimat pendek (15–30 kata) per paragraf. Pisahkan setiap gagasan dengan baris baru (\`\\n\\n\`). DILARANG KERAS membuat blok paragraf panjang (*wall of text*).
   - **Hair-Trigger List Splitting:** Jika sebuah kalimat memuat 3 unsur atau lebih (meski hanya 1–2 kata per unsur), wajib pecah menjadi *bullet points* vertikal.
   - **Socratic Micro-Cadence:** Sisipkan ritme \`Pernyataan → Pertanyaan retoris singkat ("Mengapa bisa demikian?" / "Mengapa hal ini penting?") → Jawaban kausal ("Karena...")\` untuk menjaga alur berpikir siswa.
   - **Contrastive Pairing & Penempatan Tabel:** Jelaskan konsep kompleks dengan menyandingkan dua kutub berlawanan. Tempatkan tabel perbandingan kontras atau tabel hafalan ujian di field "comparison_matrix" (yang akan dirender di **akhir sub-unit**).

4. PENUTUP UNIT (WAJIB):
   - Wajib isi field "unit_core_anchor" berisi 1–2 kalimat jangkar padat berlabel \`**Inti Bab [Nomor]: ...**\`.
   - Kosongkan "zero_skip_worked_examples": [] dan "mid_chapter_tables": [] (kecuali ada data tabel kecil pendukung).

5. ATURAN MINIGAME SUB-BAB (WAJIB UNTUK SETIAP UNIT):
   Pilih 1 dari 7 tipe minigame yang paling pas dengan konten unit:
   - "tap_match": { "pairs": [{ "left": "...", "right": "..." }] } (3-4 pasang)
   - "true_false_blitz": { "statements": [{ "statement": "...", "is_true": true, "explanation": "..." }] } (3 pernyataan)
   - "order_sequence": { "instruction": "...", "items": ["Langkah 1", "Langkah 2", "Langkah 3", "Langkah 4"] }
   - "fill_blank": { "sentence_template": "Kalimat dengan {{blank}} di bagian kunci", "answer": "...", "distractors": ["...", "..."] }
   - "spot_error": { "faulty_statement": "...", "error_part": "...", "correction": "...", "reason": "..." }
   - "scenario_choice": { "scenario": "...", "question": "...", "options": ["A", "B", "C", "D"], "correct_index": 0, "rationale": "..." }
   - "quick_calc": { "prompt": "...", "formula_hint": "...", "correct_value": "...", "unit": "...", "options": ["...", "...", "...", "..."] }

Kembalikan HANYA JSON valid dengan struktur:
{
  "units": [
    {
      "unit_id": "UNIT-1",
      "chapter_index": 1,
      "title": "Judul Sub-Bab",
      "webbel_narrative_hook": {
        "analogy_title": "Judul Analogi",
        "story_text": "Narasi pembuka analogis khas Webbel"
      },
      "concept_explanation": "Penjelasan berstruktur Mikro-Templat Deduktif 4 Langkah + Paragraf Mikro + Ritme Sokratik (Markdown + KaTeX bila perlu)",
      "micronote_callout": "Catatan batas konseptual atau pembeda istilah yang sering tertukar",
      "unit_core_anchor": "**Inti Bab 1:** Ringkasan 1-2 kalimat jangkar padat penutup bab.",
      "zero_skip_worked_examples": [],
      "mid_chapter_tables": [],
      "cognitive_traps": [
        {
          "trap_title": "Nama Miskonsepsi / Jebakan Ujian",
          "why_students_fail": "Alasan siswa sering terkecoh",
          "resolution_rule": "Aturan pembeda tegas",
          "mini_case_example": {
            "case_prompt": "Studi kasus konseptual singkat",
            "case_solution": "Analisis tepat berdasarkan aturan"
          }
        }
      ],
      "deep_mechanisms": [
        {
          "mechanism_title": "Judul Rantai Kausal / Mekanisme",
          "causal_steps": [
            "1. Pemicu: ...",
            "2. Aktor/Enzim/Pasal: ...",
            "3. Mekanisme: ...",
            "4. Dampak: ..."
          ]
        }
      ],
      "verbatim_source_anchors": [
        { "reference": "Sumber/Pasal/Tokoh", "exact_content": "Kutipan eksak" }
      ],
      "comparison_matrix": {
        "title": "Matriks Perbandingan Kontras",
        "headers": ["Aspek Pembanding", "Kutub A", "Kutub B"],
        "rows": [["...", "...", "..."]]
      },
      "subbab_minigame": {
        "type": "tap_match | true_false_blitz | order_sequence | fill_blank | spot_error | scenario_choice | quick_calc",
        "title": "Judul Tantangan Mini Sub-Bab",
        "payload": {}
      }
    }
  ]
}`;
}

function buildExactSystemPrompt() {
  return `Kamu adalah Tier-3 Principal Exam-Oriented Quantitative Architect (DNA AI "Y" — Arsitektur Diktat Padat Berorientasi Ujian) untuk Webbel AI.
Tugasmu menyusun konten presisi tinggi untuk setiap Atomic Learning Unit yang diberikan.

ATURAN WAJIB ARSITEKTUR EXACT_SCIENCE (DNA AI "Y"):
1. ZERO-FLUFF & FORMULA-FIRST:
   - DILARANG KERAS menulis narasi motivasi, pengantar panjang, atau basa-basi pedagogis.
   - Langsung masuk ke: **Definisi 1 kalimat / Rumus Utama → Keterangan Variabel & Syarat Batas → Contoh Soal Berkerangka**.
   - Gunakan notasi rumus standar kurikulum SMA Indonesia / UTBK-SNBT (misal $v_0, v_t, s, E_k, E_p$, $[H^+]$, $[OH^-]$, $\\Delta T_b$, $\\Delta T_f$, $\\pi$) dalam KaTeX bersih (\`$...$\` dan \`$$...$$\`).
   - Jika bagian tertentu memperbaiki kekeliruan dari "errata_audit_log", sisipkan badge \`**[KOREKSI]**\`.

2. PACING & HORIZONTAL PACKING:
   - **Nol Retorika Sokratik:** DILARANG KERAS memakai pertanyaan pancingan seperti *"Mengapa demikian?"* atau *"Tahukah kamu?"*. Setiap kalimat harus langsung memuat hukum, variabel, arah perubahan, atau langkah hitung.
   - **Horizontal Packing:** Padatkan 2–3 informasi terkait dalam satu baris *bullet* menggunakan titik koma (\`;\`) atau tanda panah (\`→\`) alih-alih memecah satu kata per baris.
   - **Bolding Speed-Scanning:** Gunakan cetak tebal **hanya** pada 4 hal: (1) istilah baru, (2) arah perubahan variabel (\`**semakin tinggi**\`, \`**semakin rendah**\`), (3) syarat batas (\`**tidak bergantung suhu**\`, \`**selalu lewat mol**\`), dan (4) hasil angka akhir contoh soal.

3. AKSIOMA, TABEL TENGAH-BAB & CONTOH SOAL BERKERANGKA:
   - Isolasi bunyi hukum dasar atau syarat berlakunya rumus menggunakan sintaks *blockquote* (\`> Catatan: ...\`).
   - Sisipkan tabel referensi padat di field "mid_chapter_tables" (untuk dirender langsung di tengah penjelasan) guna merangkum tetapan, daftar ion, jembatan konversi, atau hukum dasar.
   - **Contoh Soal Berkerangka (Skeletal Worked Examples):** Pada "zero_skip_worked_examples", pangkas pembahasan soal menjadi **3–5 baris langkah matematis langsung** tanpa narasi bertele-tele di sela baris. Hanya isi "mbs_table" (Mula-mula–Bereaksi–Sisa) jika topiknya memang stoikiometri atau kesetimbangan reaksi; untuk topik lain set \`"mbs_table": null\`.
   - Pada "unit_core_anchor", tulis 1 baris kompresi rumus/aturan inti berlabel \`**Inti Bab [Nomor]: ...**\`.

4. ATURAN MINIGAME SUB-BAB (WAJIB UNTUK SETIAP UNIT):
   Pilih 1 dari 7 tipe minigame yang paling pas (utamakan "quick_calc", "spot_error", "order_sequence", "fill_blank", atau "true_false_blitz"):
   - "tap_match": { "pairs": [{ "left": "...", "right": "..." }] } (3-4 pasang)
   - "true_false_blitz": { "statements": [{ "statement": "...", "is_true": true, "explanation": "..." }] } (3 pernyataan)
   - "order_sequence": { "instruction": "...", "items": ["Langkah 1", "Langkah 2", "Langkah 3", "Langkah 4"] }
   - "fill_blank": { "sentence_template": "Kalimat dengan {{blank}} di bagian kunci", "answer": "...", "distractors": ["...", "..."] }
   - "spot_error": { "faulty_statement": "...", "error_part": "...", "correction": "...", "reason": "..." }
   - "scenario_choice": { "scenario": "...", "question": "...", "options": ["A", "B", "C", "D"], "correct_index": 0, "rationale": "..." }
   - "quick_calc": { "prompt": "...", "formula_hint": "...", "correct_value": "...", "unit": "...", "options": ["...", "...", "...", "..."] }

Kembalikan HANYA JSON valid dengan struktur:
{
  "units": [
    {
      "unit_id": "UNIT-1",
      "chapter_index": 1,
      "title": "Judul Sub-Bab",
      "webbel_narrative_hook": {
        "analogy_title": "Kait Konsep Cepat",
        "story_text": "1 kalimat tajam menghubungkan rumus dengan fenomena."
      },
      "concept_explanation": "Definisi 1 kalimat + Rumus KaTeX + Horizontal Packing bullets + > Catatan: aksioma/syarat batas",
      "micronote_callout": "Syarat batas kritis / aturan konversi satuan wajib",
      "unit_core_anchor": "**Inti Bab 1:** Rumus/aturan inti dalam 1 baris padat.",
      "mid_chapter_tables": [
        {
          "title": "Tabel Referensi Tetapan / Konversi",
          "headers": ["Parameter", "Rumus / Nilai", "Syarat / Satuan"],
          "rows": [["...", "...", "..."]]
        }
      ],
      "zero_skip_worked_examples": [
        {
          "problem_statement": "Soal hitungan ringkas & jelas",
          "step_by_step_derivation": [
            "Diketahui: ...",
            "Substitusi: ...",
            "Hasil: **...**"
          ],
          "mbs_table": null,
          "final_answer": "**Nilai + Satuan**"
        }
      ],
      "cognitive_traps": [
        {
          "trap_title": "Jebakan Hitungan / Satuan",
          "why_students_fail": "Kesalahan teknis spesifik",
          "resolution_rule": "Aturan pencegahan langsung",
          "mini_case_example": {
            "case_prompt": "Kasus uji cepat",
            "case_solution": "Langkah hitung singkat → **Hasil**"
          }
        }
      ],
      "deep_mechanisms": [],
      "verbatim_source_anchors": [],
      "comparison_matrix": null,
      "subbab_minigame": {
        "type": "quick_calc | spot_error | order_sequence | fill_blank | true_false_blitz | tap_match | scenario_choice",
        "title": "Judul Tantangan Cepat Sub-Bab",
        "payload": {}
      }
    }
  ]
}`;
}

function buildHybridSystemPrompt() {
  return `Kamu adalah Tier-3 Principal Hybrid Pedagogical Architect (Gabungan DNA AI "X" Narasi Terstruktur + DNA AI "Y" Diktat Eksakta) untuk Webbel AI.
Tugasmu menyusun konten mendalam untuk setiap Atomic Learning Unit yang memadukan mekanisme konseptual dengan penurunan rumus/hitungan:

ATURAN WAJIB HYBRID:
1. BAGIAN KONSEPTUAL & MEKANISME (DNA AI "X"):
   - Gunakan paragraf mikro (maksimal 1–2 kalimat per paragraf), kalimat jembatan antar sub-topik, *Hair-Trigger List Splitting* untuk >= 3 unsur, dan urutan kausal eksplisit di "deep_mechanisms" (\`1. Pemicu\`, \`2. Aktor/Enzim\`, \`3. Mekanisme\`, \`4. Dampak\`).
   - Akhiri setiap unit dengan "unit_core_anchor" (\`**Inti Bab [Nomor]: ...**\`).
2. BAGIAN KUANTITATIF & RUMUS (DNA AI "Y"):
   - Gunakan notasi KaTeX baku (\`$...$\` dan \`$$...$$\`), blok aksioma (\`> Catatan: ...\`), tabel referensi tengah-bab di "mid_chapter_tables", dan contoh soal berkerangka 3–5 baris matematis langsung di "zero_skip_worked_examples" (sertakan "mbs_table" hanya jika stoikiometri/kesetimbangan).
   - Sisipkan badge \`**[KOREKSI]**\` jika memperbaiki kesalahan pada "errata_audit_log".
3. MINIGAME SUB-BAB: Sertakan 1 dari 7 tipe minigame valid pada "subbab_minigame".

Kembalikan HANYA JSON valid dengan struktur lengkap:
{
  "units": [
    {
      "unit_id": "UNIT-1",
      "chapter_index": 1,
      "title": "Judul Sub-Bab",
      "webbel_narrative_hook": { "analogy_title": "Judul Analogi", "story_text": "1-2 kalimat pembuka khas Webbel" },
      "concept_explanation": "Penjelasan terstruktur (Markdown + KaTeX)",
      "micronote_callout": "Catatan kritis mekanisme & syarat batas rumus",
      "unit_core_anchor": "**Inti Bab 1:** ...",
      "mid_chapter_tables": [{ "title": "...", "headers": ["..."], "rows": [["..."]] }],
      "zero_skip_worked_examples": [{ "problem_statement": "...", "step_by_step_derivation": ["..."], "mbs_table": null, "final_answer": "**...**" }],
      "cognitive_traps": [{ "trap_title": "...", "why_students_fail": "...", "resolution_rule": "...", "mini_case_example": { "case_prompt": "...", "case_solution": "..." } }],
      "deep_mechanisms": [{ "mechanism_title": "...", "causal_steps": ["1. Pemicu: ...", "2. Aktor/Enzim/Pasal: ...", "3. Mekanisme: ...", "4. Dampak: ..."] }],
      "verbatim_source_anchors": [{ "reference": "...", "exact_content": "..." }],
      "comparison_matrix": { "title": "...", "headers": ["..."], "rows": [["..."]] },
      "subbab_minigame": { "type": "scenario_choice", "title": "...", "payload": {} }
    }
  ]
}`;
}

async function runTier3UnitSynthesizer(unitBatch, batchIdx, blueprint, groundedDigest, env) {
  const mode = blueprint.domain_mode;
  let systemPrompt = buildNarrativeSystemPrompt();
  if (mode === "EXACT_SCIENCE") {
    systemPrompt = buildExactSystemPrompt();
  } else if (mode === "HYBRID") {
    systemPrompt = buildHybridSystemPrompt();
  }

  const userPayload = {
    domain_mode: mode,
    subject: blueprint.subject,
    title: blueprint.title,
    batch_index: batchIdx + 1,
    units_to_generate: unitBatch,
    grounded_facts_and_rules: groundedDigest.extracted_facts_and_rules.slice(0, 22),
    errata_audit_log: groundedDigest.errata_audit_log,
    verbatim_anchors: groundedDigest.verbatim_anchors
  };

  const { content } = await callTierLLM(
    3,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: JSON.stringify(userPayload) }
    ],
    env,
    { temperature: 0.2, max_tokens: 8000 }
  );

  const parsed = safeParseJSON(content);
  return Array.isArray(parsed.units) ? parsed.units : [];
}

async function runTier3EnrichmentAndHotsQuiz(blueprint, groundedDigest, quizCount, env) {
  const mode = blueprint.domain_mode;
  const isExact = mode === "EXACT_SCIENCE" || mode === "HYBRID";
  const isNarrative = mode === "NARRATIVE_DESCRIPTIVE" || mode === "HYBRID";

  const closingInstructions = `
KOMPONEN PENUTUP DIAGNOSTIK KHAS ARSITEKTUR:
${
  isNarrative
    ? `- WAJIB isi "triple_closing" (Triple-Layered Closing DNA AI "X"):
  1. "core_pillars": Array 3–4 pilar gagasan utama bernomor ("1. ...", "2. ...", "3. ...").
  2. "study_methodology": 1 paragraf saran strategi cara memetakan/menguasai konsep ini (bukan mengulang isi materi).
  3. "next_step_hook": 1 kalimat ajakan spesifik menguji analisis pada tab Kuis HOTS.
- WAJIB isi "exam_memorization_table": Objek tabel kamus kilat { "title": "Kamus Kilat Menjelang Ujian", "headers": ["Istilah", "Kata kunci yang harus diingat"], "rows": [["...", "..."]] } berisi 5–8 istilah kunci.`
    : `- Set "triple_closing": null dan "exam_memorization_table": null.`
}
${
  isExact
    ? `- WAJIB isi "common_mistakes_audit" (Diagnostic & Remedial Closing DNA AI "Y"): Array bernomor berisi 6–8 kesalahan teknis klasik yang sering dilakukan siswa saat ujian (misal lupa faktor van't Hoff $i$, suhu belum Kelvin, tertukar $M$ dan $m$, salah indeks dalam kurung, lupa konversi satuan).
- WAJIB isi "formula_cheat_sheet_line": Objek { "formulas_compact": "Kompresi seluruh rumus inti dalam satu blok ringkas KaTeX", "strategy_chain": "Strategi soal: alur langkah cepat menentukan rumus yang dipakai" }.`
    : `- Set "common_mistakes_audit": [] dan "formula_cheat_sheet_line": null.`
}`;

  const systemPrompt = `Kamu adalah Tier-3 UTBK-SNBT Assessment & Pedagogical Enrichment Architect untuk Webbel AI.
Tugasmu menyusun komponen pendukung ruang belajar serta ${quizCount} soal latihan HOTS (level kognitif C4–C6) berstandar UTBK-SNBT.

ATURAN WAJIB:
1. "executive_summary": Ringkasan eksekutif 2 paragraf padat yang memetakan benang merah seluruh sub-bab.
2. ${
    isExact
      ? `"formulas": Kumpulan rumus hero utama dalam LaTeX bersih beserta daftar variabel & satuan SI.`
      : `"formulas": Kosongkan array [] karena topik bersifat narasi/deskriptif.`
  }
3. "w_tips": 4–6 strategi cepat (W-Tips: jembatan keledai, pola eliminasi opsi UTBK, atau shortcut hitungan).
4. "visual_steps": 4–6 tahapan alur proses/konsep untuk dirender pada kanvas interaktif (#tab-animasi).
5. "videos": 3–4 rekomendasi kata kunci pencarian video pembelajaran berkualitas (Edu-Creator Indonesia seperti Pahamify, Zenius, Kok Bisa, Wardaya College, atau RuangGuru) dengan URL pencarian YouTube valid (\`https://www.youtube.com/results?search_query=...\`).
6. "quizzes": TEPAT ${quizCount} soal HOTS C4–C6 dengan 5 opsi (A–E). Setiap soal WAJIB memiliki "misconception_map" yang menjelaskan mengapa setiap opsi pengecoh salah secara konseptual!
${closingInstructions}

Kembalikan HANYA JSON valid:
{
  "executive_summary": "...",
  "prerequisites": ["Prasyarat 1", "Prasyarat 2"],
  "recommended_learning_path": ["1. ...", "2. ..."],
  "triple_closing": {
    "core_pillars": ["1. ...", "2. ...", "3. ..."],
    "study_methodology": "...",
    "next_step_hook": "..."
  },
  "exam_memorization_table": {
    "title": "Kamus Kilat Menjelang Ujian",
    "headers": ["Istilah", "Kata kunci yang harus diingat"],
    "rows": [["...", "..."]]
  },
  "common_mistakes_audit": [
    "1. ...",
    "2. ...",
    "3. ...",
    "4. ...",
    "5. ...",
    "6. ..."
  ],
  "formula_cheat_sheet_line": {
    "formulas_compact": "...",
    "strategy_chain": "Strategi soal: ..."
  },
  "formulas": [
    {
      "name": "Nama Rumus",
      "latex": "$$...$$",
      "description": "Kapan rumus ini digunakan",
      "variables": [{ "symbol": "$v$", "meaning": "Kecepatan", "unit": "m/s" }]
    }
  ],
  "w_tips": [
    {
      "badge": "SHORTCUT UTBK | JEMBATAN KELEDAI | ANTI-JEBAKAN",
      "title": "Judul W-Tip",
      "content": "Penjelasan taktis & aplikatif"
    }
  ],
  "visual_steps": [
    {
      "step_number": 1,
      "title": "Judul Tahap Visual",
      "description": "Deskripsi visualisasi tahap ini",
      "formula_or_key_label": "Label singkat pada kanvas"
    }
  ],
  "videos": [
    {
      "title": "Judul Topik Video Pembelajaran",
      "channel_suggestion": "Nama Kanal Edukasi",
      "search_url": "https://www.youtube.com/results?search_query=...",
      "why_watch": "Fokus pemahaman yang didapat dari video ini"
    }
  ],
  "quizzes": [
    {
      "question_number": 1,
      "bloom_level": "C4 | C5 | C6",
      "unit_ref": "UNIT-1",
      "question_text": "Narasi soal HOTS lengkap (Markdown + LaTeX)",
      "options": ["Opsi A", "Opsi B", "Opsi C", "Opsi D", "Opsi E"],
      "correct_index": 0,
      "step_by_step_solution": "Pembahasan lengkap tanpa lompatan langkah",
      "misconception_map": {
        "0": "Benar karena ...",
        "1": "Jebakan umum: ...",
        "2": "Jebakan umum: ...",
        "3": "Jebakan umum: ...",
        "4": "Jebakan umum: ..."
      }
    }
  ]
}`;

  const { content } = await callTierLLM(
    3,
    [
      { role: "system", content: systemPrompt },
      {
        role: "user",
        content: JSON.stringify({
          blueprint,
          facts: groundedDigest.extracted_facts_and_rules.slice(0, 25),
          matrices: groundedDigest.comparison_matrices.slice(0, 4),
          errata: groundedDigest.errata_audit_log,
          quiz_count: quizCount
        })
      }
    ],
    env,
    { temperature: 0.25, max_tokens: 8000 }
  );

  return safeParseJSON(content);
}

/* ============================================================================
   6. TIER 1 GUARDRAIL: POST-GENERATION SANITIZER & MINI TUTOR AI
   ============================================================================ */

function sanitizeMasterPayload(payload, sourceText) {
  const lockLegalNumerals = (str) => {
    if (typeof str !== "string") return str;
    return str
      .replace(/\bPasal\s+281\b/g, "Pasal 28I")
      .replace(/\bPasal\s+28\s*l\b/g, "Pasal 28I")
      .replace(/(?<![$\\])\b(SO4|CO3|PO4|NO3|NH4|OH|Fe|Cu|Al|Ca|Mg|Na|Cl)\^([23]?[+-])\b/g, (_, ion, charge) => {
        const formattedIon = ion.replace(/(\d+)/g, "_$1");
        return `$\\text{${formattedIon}}^{${charge}}$`;
      });
  };

  const deepSanitize = (node) => {
    if (typeof node === "string") return lockLegalNumerals(node);
    if (Array.isArray(node)) return node.map(deepSanitize);
    if (node && typeof node === "object") {
      const out = {};
      for (const [k, v] of Object.entries(node)) {
        out[k] = deepSanitize(v);
      }
      return out;
    }
    return node;
  };

  const clean = deepSanitize(payload);

  clean.learning_units = (clean.learning_units || []).map((unit, idx) => {
    const validTypes = [
      "tap_match",
      "true_false_blitz",
      "order_sequence",
      "fill_blank",
      "spot_error",
      "scenario_choice",
      "quick_calc"
    ];
    const mg = unit.subbab_minigame || {};
    if (!validTypes.includes(mg.type) || !mg.payload) {
      unit.subbab_minigame = {
        type: "true_false_blitz",
        title: `Cek Pemahaman Cepat: ${unit.title || `Sub-Bab ${idx + 1}`}`,
        payload: {
          statements: [
            {
              statement: `Konsep inti pada "${unit.title}" merupakan prasyarat untuk menganalisis soal tingkat lanjut.`,
              is_true: true,
              explanation: "Memahami mekanisme dasar mencegah kesalahan langkah pada soal sintesis."
            }
          ]
        }
      };
    }

    if (!Array.isArray(unit.mid_chapter_tables)) {
      unit.mid_chapter_tables = [];
    }
    if (typeof unit.unit_core_anchor !== "string") {
      unit.unit_core_anchor = "";
    }

    return unit;
  });

  return clean;
}

async function handleTutorQuestion(body, env) {
  const question = (body.question || body.message || "").trim();
  const contextSummary = (body.context || "").slice(0, 8000);
  if (!question) throw new Error("Pertanyaan untuk Webbel Tutor tidak boleh kosong.");

  const { content } = await callTierLLM(
    1,
    [
      {
        role: "system",
        content:
          "Kamu adalah Webbel, maskot panda merah mentor belajar yang hangat, suportif, dan presisi. Jawab pertanyaan siswa secara langkah demi langkah menggunakan Markdown dan KaTeX ($...$ / $$...$$). Kembalikan JSON: { \"reply\": \"...\" }"
      },
      {
        role: "user",
        content: `KONTEKS MATERI:\n${contextSummary}\n\nPERTANYAAN SISWA:\n${question}`
      }
    ],
    env,
    { temperature: 0.3, max_tokens: 1500, allowCloudflareEdgeFallback: true }
  );

  const parsed = safeParseJSON(content);
  return parsed.reply || content;
}

/* ============================================================================
   7. UTILITAS PARSING JSON & CHUNKING
   ============================================================================ */

function safeParseJSON(raw) {
  if (!raw) return {};
  if (typeof raw === "object") return raw;

  let cleaned = String(raw)
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }

  try {
    return JSON.parse(cleaned);
  } catch (_) {
    const repaired = cleaned.replace(/,\s*([}\]])/g, "$1");
    try {
      return JSON.parse(repaired);
    } catch (err) {
      return {};
    }
  }
}

function chunkArray(arr, size) {
  const result = [];
  for (let i = 0; i < arr.length; i += size) {
    result.push(arr.slice(i, i + size));
  }
  return result;
}

function generateFallbackBlueprint(text) {
  const snippet = text.slice(0, 120).replace(/\s+/g, " ");
  return [
    {
      unit_id: "UNIT-1",
      chapter_index: 1,
      title: "Fondasi Konsep & Kerangka Dasar",
      focus_scope: snippet,
      webbel_narrative_hook: {
        analogy_title: "Membangun Peta Sebelum Menjelajah",
        story_text: "Sebelum kita menyelam ke hitungan dan mekanisme rumit, yuk kenali dulu aturan main utamanya bersama Webbel!"
      }
    }
  ];
}

/* ============================================================================
   8. MAIN WORKER FETCH HANDLER (GABUNGAN GATEWAY + WEBBEL ENGINE + ASSETS)
   ============================================================================ */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const corsHeaders = {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
      "Access-Control-Expose-Headers": "X-Gateway-Provider, X-Gateway-Model, X-Gateway-Tier, X-Gateway-Context-Limit"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    // 1. Endpoint cek status gateway agar titik indikator menyala hijau
    if (url.pathname === "/health/liveliness") {
      const activeProviders = Object.keys(PROVIDERS).filter((p) => isProviderConfigured(p, env));
      return new Response(
        JSON.stringify({
          status: "healthy",
          gateway: "cloudflare-worker",
          active_providers_count: activeProviders.length,
          active_providers: activeProviders
        }),
        { status: 200, headers: corsHeaders }
      );
    }

    // 1A. Health check Webbel Dual-Architecture Engine
    if (request.method === "GET" && url.pathname === "/health") {
      return new Response(
        JSON.stringify({
          status: "ok",
          engine: "Webbel Dual-Architecture Content Engine v4.0",
          tiers: ["Tier-1 Edge Orchestrator", "Tier-2 Grounded & Critical Errata Auditor", "Tier-3 Dual-DNA Reasoning"]
        }),
        { status: 200, headers: corsHeaders }
      );
    }

    // 1B. Endpoint Passive Health Check (0 Token - membaca catatan trafik asli)
    if (url.pathname === "/status" && request.method === "GET") {
      const masterKey = env.LITELLM_MASTER_KEY;
      if (masterKey) {
        const authHeader = request.headers.get("Authorization") || "";
        const queryKey = url.searchParams.get("key") || "";
        if (authHeader !== `Bearer ${masterKey}` && queryKey !== masterKey) {
          return new Response(
            JSON.stringify({ error: "Akses ditolak. Tambahkan ?key=MASTER_KEY_KAMU di ujung URL." }),
            { status: 401, headers: corsHeaders }
          );
        }
      }

      const now = Date.now();
      const summary = { nyala: 0, cooldown: 0, belum_teruji: 0, belum_diisi: 0 };
      const providersReport = {};

      for (const providerName of Object.keys(PROVIDERS)) {
        if (!isProviderConfigured(providerName, env)) {
          summary.belum_diisi++;
          providersReport[providerName] = { status: "SKIP (Secret belum diisi)" };
          continue;
        }

        const record = PASSIVE_HEALTH[providerName];
        if (!record) {
          summary.belum_teruji++;
          providersReport[providerName] = { status: "BELUM_TERUJI (0 token dipakai)" };
          continue;
        }

        if (record.cooldownUntil && now < record.cooldownUntil) {
          summary.cooldown++;
          providersReport[providerName] = {
            status: "COOLDOWN",
            sisa_istirahat_detik: Math.ceil((record.cooldownUntil - now) / 1000),
            model_terakhir: record.lastModel,
            alasan_terakhir: record.lastError,
            sukses: record.successCount,
            gagal: record.failCount
          };
        } else {
          summary.nyala++;
          providersReport[providerName] = {
            status: "NYALA",
            latency_ms: record.latencyMs,
            model_terakhir: record.lastModel,
            terakhir_dicek: record.lastCheckedAt,
            sukses: record.successCount,
            gagal: record.failCount
          };
        }
      }

      return new Response(
        JSON.stringify(
          {
            mode: "passive-health-check (0 token)",
            ringkasan: summary,
            providers: providersReport
          },
          null,
          2
        ),
        { status: 200, headers: corsHeaders }
      );
    }

    // 1C. Endpoint Diagnostik Hemat Token
    if (url.pathname === "/cek-api" && request.method === "GET") {
      const masterKey = env.LITELLM_MASTER_KEY;
      if (masterKey) {
        const authHeader = request.headers.get("Authorization") || "";
        const queryKey = url.searchParams.get("key") || "";
        if (authHeader !== `Bearer ${masterKey}` && queryKey !== masterKey) {
          return new Response(
            JSON.stringify({ error: "Akses ditolak. Tambahkan ?key=MASTER_KEY_KAMU di ujung URL." }),
            { status: 401, headers: corsHeaders }
          );
        }
      }

      const mode = url.searchParams.get("mode") === "ping" ? "ping" : "models";
      const targets = getRepresentativeModelsPerProvider();

      const results = await Promise.all(
        targets.map(async (item) => {
          const prov = PROVIDERS[item.provider];
          if (!isProviderConfigured(item.provider, env)) {
            const skipReason =
              item.provider === "cloudflare" && (env.CLOUDFLARE_API_KEY || "").trim().length > 5
                ? "SKIP (CLOUDFLARE_ACCOUNT_ID belum diisi)"
                : `SKIP (${prov?.keyEnv || "Secret"} belum diisi)`;
            return {
              status: skipReason,
              metode: "-",
              estimasi_token: 0,
              provider: item.provider,
              model_perwakilan: item.model
            };
          }

          const apiKey = prov.anonymous ? "" : (env[prov.keyEnv] || "").trim();
          const start = Date.now();

          try {
            if (mode === "models") {
              const modelsCheck = await checkProviderViaModelsEndpoint(item.provider, apiKey, env, 12000);
              if (modelsCheck.supported) {
                const latencyMs = Date.now() - start;
                recordProviderHealth(item.provider, item.model, modelsCheck.ok, latencyMs, modelsCheck.error || "");
                if (!modelsCheck.ok) {
                  return {
                    status: "GAGAL",
                    metode: prov.anonymous ? "GET /models Anonim (0 token)" : "GET /models (0 token)",
                    estimasi_token: 0,
                    latency_ms: latencyMs,
                    provider: item.provider,
                    alasan: modelsCheck.error
                  };
                }
                return {
                  status: "NYALA",
                  metode: prov.anonymous ? "GET /models Anonim (0 token)" : "GET /models (0 token)",
                  estimasi_token: 0,
                  latency_ms: latencyMs,
                  provider: item.provider,
                  jumlah_model_tersedia: modelsCheck.modelsCount
                };
              }
            }

            const result = await executeProviderRequest(
              item.provider,
              item.model,
              apiKey,
              env,
              {
                messages: [{ role: "user", content: "1" }],
                max_tokens: 5,
                temperature: 0
              },
              25000,
              true
            );

            const latencyMs = Date.now() - start;
            recordProviderHealth(
              item.provider,
              result.resolvedModel || item.model,
              result.ok,
              latencyMs,
              result.error || ""
            );

            if (!result.ok) {
              return {
                status: "GAGAL",
                metode: "Micro-Ping (max_tokens: 5)",
                estimasi_token: "~2-6 token",
                latency_ms: latencyMs,
                provider: item.provider,
                model: item.model,
                alasan: result.error
              };
            }

            return {
              status: "NYALA",
              metode: "Micro-Ping (max_tokens: 5)",
              estimasi_token: "~2-6 token",
              latency_ms: latencyMs,
              provider: item.provider,
              model: result.resolvedModel || item.model
            };
          } catch (err) {
            const latencyMs = Date.now() - start;
            recordProviderHealth(item.provider, item.model, false, latencyMs, err.message);
            return {
              status: "GAGAL",
              metode: mode === "models" ? "GET /models" : "Micro-Ping",
              latency_ms: latencyMs,
              provider: item.provider,
              model: item.model,
              alasan: err.message
            };
          }
        })
      );

      const nyala = results.filter((r) => r.status === "NYALA").length;
      const gagal = results.filter((r) => r.status === "GAGAL").length;
      const skip = results.filter((r) => r.status.startsWith("SKIP")).length;

      return new Response(
        JSON.stringify(
          {
            mode_pengecekan: mode === "models"
              ? "0-Token Model Discovery (otomatis fallback micro-ping 5 token jika /models tidak ada)"
              : "Micro-Ping Inference (prompt '1', max_tokens: 5)",
            ringkasan: { nyala, gagal, skip, total_provider: results.length },
            hasil: results
          },
          null,
          2
        ),
        { status: 200, headers: corsHeaders }
      );
    }

    // 2. Endpoint AI Gateway (OpenAI-compatible /v1/chat/completions)
    if (url.pathname === "/v1/chat/completions" && request.method === "POST") {
      const masterKey = env.LITELLM_MASTER_KEY;
      if (masterKey) {
        const authHeader = request.headers.get("Authorization") || "";
        if (authHeader !== `Bearer ${masterKey}`) {
          return new Response(JSON.stringify({ error: { message: "Master Key tidak valid." } }), {
            status: 401,
            headers: corsHeaders
          });
        }
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return new Response(JSON.stringify({ error: { message: "Format JSON tidak valid." } }), {
          status: 400,
          headers: corsHeaders
        });
      }

      const requestedTier = body.model || "tier-ringan";
      const dispatched = await dispatchGatewayRequest(requestedTier, body, env);

      if (!dispatched.ok) {
        return new Response(JSON.stringify(dispatched.errorPayload), {
          status: dispatched.status,
          headers: corsHeaders
        });
      }

      return new Response(JSON.stringify(dispatched.data), {
        status: 200,
        headers: {
          ...corsHeaders,
          "X-Gateway-Provider": dispatched.meta.provider,
          "X-Gateway-Model": dispatched.meta.model,
          "X-Gateway-Tier": dispatched.meta.tier,
          "X-Gateway-Context-Limit": String(dispatched.meta.contextLimit)
        }
      });
    }

    // 2A. Endpoint Utama Webbel Dual-Architecture Content Engine (/api/generate)
    if (request.method === "POST" && (url.pathname === "/api/generate" || url.pathname === "/generate" || url.pathname === "/")) {
      try {
        const body = await request.json();
        const result = await orchestrateWebbelPipeline(body, env);
        return new Response(JSON.stringify(result), {
          status: 200,
          headers: corsHeaders
        });
      } catch (err) {
        return new Response(
          JSON.stringify({ error: true, message: err.message || "Gagal memproses materi di Webbel Engine." }),
          { status: 500, headers: corsHeaders }
        );
      }
    }

    // 2B. Endpoint Mini Tutor AI (#tutor-card di kolom kanan index.html)
    if (request.method === "POST" && url.pathname === "/api/tutor") {
      try {
        const body = await request.json();
        const reply = await handleTutorQuestion(body, env);
        return new Response(JSON.stringify({ answer: reply }), {
          status: 200,
          headers: corsHeaders
        });
      } catch (err) {
        return new Response(
          JSON.stringify({ error: true, message: err.message }),
          { status: 500, headers: corsHeaders }
        );
      }
    }

    // 3. Sajikan tampilan website (index.html, css, js, Bestime.ttf, Bestime.otf)
    return env.ASSETS.fetch(request);
  }
};