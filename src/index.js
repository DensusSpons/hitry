/**
 * Multi-Provider AI Gateway (Cloudflare Worker)
 * 23 Provider Aktif + Context-Aware Routing + Ultra-Low-Token Health Check
 *
 * Update dari versi sebelumnya:
 * - Hapus provider grok & perch
 * - Aktifkan ovhcloud dalam mode gratis anonim (tanpa API key + auto-detect model dari /v1/models)
 * - Perbarui agnes ke endpoint resmi apihub.agnes-ai.com & model gratis agnes-3.0-flash
 * - Pertahankan seluruh konfigurasi 21 provider lain yang sudah berjalan normal
 *
 * Endpoint Pengecekan:
 * 1. GET /cek-api            -> Mode default (0 Token): Cek validitas key via GET /models (fallback micro-ping 5 token jika /models tidak tersedia)
 * 2. GET /cek-api?mode=ping  -> Mode tes inference nyata super irit (~2-6 token per provider, 1 model perwakilan per provider)
 * 3. GET /status             -> Passive Health Check (0 Token): Lihat status NYALA / COOLDOWN dari riwayat chat asli user
 * 4. GET /health/liveliness  -> Cek daftar provider yang aktif terkonfigurasi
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
    keyEnv: "NVIDIA_NIM_API_KEY",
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
    keyEnv: "ZAI_API_KEY",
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
  agnes: {
    url: "https://apihub.agnes-ai.com/v1/chat/completions",
    urlEnv: "AGNES_BASE_URL",
    keyEnv: "AGNES_API_KEY",
    maxContext: 256000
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
    { provider: "groq", model: "llama-3.1-8b-instant", maxContext: 131072 },
    { provider: "agnes", model: "agnes-3.0-flash", maxContext: 256000 }
  ],

  // Tier 2: Seimbang antara kecepatan & kecerdasan (penulisan, ringkasan, coding harian)
  "tier-menengah": [
    { provider: "gemini", model: "gemini-3.5-flash-lite", maxContext: 1048576 },
    { provider: "cohere", model: "command-a-03-2025", maxContext: 256000 },
    { provider: "mistral", model: "mistral-medium-latest", maxContext: 256000 },
    { provider: "nvidia_nim", model: "minimaxai/minimax-m3.1-flash", maxContext: 1048576 },
    { provider: "ovhcloud", model: "auto", maxContext: 262144 },
    { provider: "arliai", model: "Mistral-Nemo-12B-Instruct-2407", maxContext: 131072 },
    { provider: "opencode", model: "glm-4.7-free", maxContext: 200000 },
    { provider: "runcrate", model: "qwen/qwen3-32b", maxContext: 1048576 },
    { provider: "agnes", model: "agnes-3.0-flash", maxContext: 256000 }
  ],

  // Tier 3: Model flagship 70B-671B+, penalaran mendalam (reasoning), matematika & kode kompleks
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
    // Tentukan durasi cooldown berdasarkan jenis error
    const lower = (errorMsg || "").toLowerCase();
    const isAuthOrQuotaDead =
      lower.includes("401") ||
      lower.includes("402") ||
      lower.includes("403") ||
      lower.includes("bind") ||
      lower.includes("invalid api") ||
      lower.includes("credits");
    const cooldownMs = isAuthOrQuotaDead ? 60 * 60 * 1000 : 5 * 60 * 1000; // 1 jam jika auth/saldo, 5 menit jika rate limit/sementara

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
  const headers = {
    "Accept": "application/json",
    "User-Agent": "Mozilla/5.0 (compatible; WebbelGateway/1.0)"
  };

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

  // Jika provider tidak mendukung rute GET /models (404/405), tandai agar fallback ke micro-ping 5 token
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
    const headers = {
      "Accept": "application/json",
      "User-Agent": "Mozilla/5.0 (compatible; WebbelGateway/1.0)"
    };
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
      // Saring agar hanya memilih model text/chat (bukan embedding, whisper, atau reranker)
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
    "Content-Type": "application/json",
    "Accept": "application/json",
    "User-Agent": "Mozilla/5.0 (compatible; WebbelGateway/1.0)"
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const corsHeaders = {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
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

    // 1C. Endpoint Diagnostik Hemat Token:
    // - Default (/cek-api): 0 Token via GET /models (fallback micro-ping 5 token hanya jika /models tidak didukung)
    // - Mode Ping (/cek-api?mode=ping): Tes inference nyata super irit (prompt "1", max_tokens: 5)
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
            // Langkah 1: Jika mode=models (default), coba GET /models dulu (0 token)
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

            // Langkah 2: Mode ping ATAU fallback otomatis jika provider tidak punya endpoint /models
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
      let candidateList = shuffle(TIER_MODELS[requestedTier] || TIER_MODELS["tier-ringan"]);
      if (requestedTier === "tier-vision") {
        candidateList = [...candidateList, ...shuffle(TIER_MODELS["tier-vision-fallback"])];
      }

      let activeCandidates = candidateList.filter((item) => isProviderConfigured(item.provider, env));

      if (activeCandidates.length === 0) {
        return new Response(
          JSON.stringify({ error: { message: `Tidak ada API Key aktif untuk ${requestedTier}.` } }),
          { status: 500, headers: corsHeaders }
        );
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
            40000,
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

          return new Response(JSON.stringify(result.data), {
            status: 200,
            headers: {
              ...corsHeaders,
              "X-Gateway-Provider": candidate.provider,
              "X-Gateway-Model": finalModel,
              "X-Gateway-Tier": requestedTier,
              "X-Gateway-Context-Limit": String(contextLimit)
            }
          });
        } catch (err) {
          const latencyMs = Date.now() - start;
          recordProviderHealth(candidate.provider, candidate.model, false, latencyMs, err.message);
          console.log(`[GATEWAY ERR] tier=${requestedTier} provider=${candidate.provider} model=${candidate.model} latency=${latencyMs}ms err=${err.message}`);
          lastError = `[${candidate.provider}/${candidate.model}] ${err.message}`;
        }
      }

      return new Response(JSON.stringify({ error: { message: lastError } }), {
        status: 502,
        headers: corsHeaders
      });
    }

    // 3. Sajikan tampilan website (index.html, Bestime.ttf, Bestime.otf)
    return env.ASSETS.fetch(request);
  }
};
