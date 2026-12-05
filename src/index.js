/**
 * Multi-Provider AI Gateway + WEBBEL DUAL-ARCHITECTURE CONTENT ENGINE v4.1 (Cloudflare Worker)
 * 23 Provider Aktif + Deterministic Priority Routing + Auto-Downgrade Tier + Anti-Timeout Pipeline
 *
 * Endpoint Gateway & Health Check:
 * 1. GET /cek-api              -> Mode default (0 Token): Cek validitas key via GET /models (fallback micro-ping 5 token jika /models tidak tersedia)
 * 2. GET /cek-api?mode=ping    -> Mode tes inference nyata super irit (~2-6 token per provider, 1 model perwakilan per provider)
 * 3. GET /status               -> Passive Health Check (0 Token): Lihat status NYALA / COOLDOWN dari riwayat chat asli user
 * 4. GET /health/liveliness    -> Cek daftar provider yang aktif terkonfigurasi
 * 5. GET /health               -> Cek status Webbel Dual-Architecture Content Engine v4.1
 * 6. POST /v1/chat/completions -> OpenAI-Compatible Multi-Provider Gateway
 * 7. POST /api/generate        -> Webbel Dual-Architecture Pipeline v4.1 (First-Principles + Standar SMA Indonesia + Wikimedia Diagram + HOTS Quiz)
 * 8. POST /api/tutor           -> Webbel Mini Tutor AI Tier-2 (#tutor-card)
 */

const PROVIDERS = {
  gemini: {
    url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    keyEnv: "GEMINI_API_KEY",
    maxContext: 1048576,
    supportsJsonMode: true
  },
  groq: {
    url: "https://api.groq.com/openai/v1/chat/completions",
    keyEnv: "GROQ_API_KEY",
    maxContext: 131072,
    supportsJsonMode: true
  },
  nvidia_nim: {
    url: "https://integrate.api.nvidia.com/v1/chat/completions",
    keyEnv: "NVIDIA_API_KEY",
<<<<<<< HEAD
    maxContext: 131072,
    supportsJsonMode: false
=======
    maxContext: 131072
  },
  openrouter: {
    url: "https://openrouter.ai/api/v1/chat/completions",
    keyEnv: "OPENROUTER_API_KEY",
    maxContext: 131072
  },
  cohere: {
    url: "https://api.cohere.ai/compatibility/v1/chat/completions",
    keyEnv: "COHERE_API_KEY",
    maxContext: 128000
  },
  zhipu: {
    url: "https://open.bigmodel.cn/api/paas/v4/chat/completions",
    keyEnv: "ZHIPU_API_KEY",
    maxContext: 128000
  },
  modelscope: {
    url: "https://api-inference.modelscope.cn/v1/chat/completions",
    keyEnv: "MODELSCOPE_API_KEY",
    maxContext: 131072
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
  },
  mistral: {
    url: "https://api.mistral.ai/v1/chat/completions",
    keyEnv: "MISTRAL_API_KEY",
    maxContext: 128000,
    supportsJsonMode: true
  },
  cohere: {
    url: "https://api.cohere.ai/compatibility/v1/chat/completions",
    keyEnv: "COHERE_API_KEY",
    maxContext: 128000,
    supportsJsonMode: false
  },
  openrouter: {
    url: "https://openrouter.ai/api/v1/chat/completions",
    keyEnv: "OPENROUTER_API_KEY",
    maxContext: 131072,
    supportsJsonMode: true
  },
  cloudflare: {
    url: "https://api.cloudflare.com/client/v4/accounts/{ACCOUNT_ID}/ai/v1/chat/completions",
    keyEnv: "CLOUDFLARE_API_KEY",
    accountEnv: "CLOUDFLARE_ACCOUNT_ID",
    maxContext: 128000,
    supportsJsonMode: false
  },
  cerebras: {
    url: "https://api.cerebras.ai/v1/chat/completions",
    keyEnv: "CEREBRAS_API_KEY",
    maxContext: 128000,
    supportsJsonMode: true
  },
  sambanova: {
    url: "https://api.sambanova.ai/v1/chat/completions",
    keyEnv: "SAMBANOVA_API_KEY",
    maxContext: 131072,
    supportsJsonMode: false
  },
  together: {
    url: "https://api.together.xyz/v1/chat/completions",
    keyEnv: "TOGETHER_API_KEY",
    maxContext: 131072,
    supportsJsonMode: true
  },
  hyperbolic: {
    url: "https://api.hyperbolic.xyz/v1/chat/completions",
    keyEnv: "HYPERBOLIC_API_KEY",
    maxContext: 131072,
    supportsJsonMode: false
  },
  fireworks: {
    url: "https://api.fireworks.ai/inference/v1/chat/completions",
    keyEnv: "FIREWORKS_API_KEY",
    maxContext: 131072,
    supportsJsonMode: true
  },
  ollama: {
    url: "https://ollama.com/v1/chat/completions",
    urlEnv: "OLLAMA_BASE_URL",
    keyEnv: "OLLAMA_API_KEY",
    urlEnv: "OLLAMA_BASE_URL",
    maxContext: 1048576,
    supportsJsonMode: false
  },
<<<<<<< HEAD
  modelscope: {
    url: "https://api-inference.modelscope.cn/v1/chat/completions",
    keyEnv: "MODELSCOPE_API_KEY",
    maxContext: 131072,
    supportsJsonMode: false
  },
  zhipu: {
    url: "https://open.bigmodel.cn/api/paas/v4/chat/completions",
    keyEnv: "ZHIPU_API_KEY",
    maxContext: 128000,
    supportsJsonMode: true
=======
  kilo: {
    url: "https://api.kilo.ai/api/gateway/v1/chat/completions",
    urlEnv: "KILO_BASE_URL",
    keyEnv: "KILO_API_KEY",
    maxContext: 128000
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
  },
  ovh: {
    url: "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions",
    keyEnv: "OVH_API_KEY",
    anonymous: true,
<<<<<<< HEAD
    maxContext: 128000,
    supportsJsonMode: false
=======
    maxContext: 131072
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
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
  },
  gonkabroker: {
    url: "https://api.gonkabroker.com/v1/chat/completions",
    keyEnv: "GONKABROKER_API_KEY",
    urlEnv: "GONKABROKER_BASE_URL",
    maxContext: 131072,
    supportsJsonMode: false
  },
  kilo: {
    url: "https://api.kilo.ai/api/gateway/chat/completions",
    keyEnv: "KILO_API_KEY",
    urlEnv: "KILO_BASE_URL",
    maxContext: 128000,
    supportsJsonMode: false
  },
  openai: {
    url: "https://api.openai.com/v1/chat/completions",
    keyEnv: "OPENAI_API_KEY",
    maxContext: 1048576,
    supportsJsonMode: true
  },
  runcrate: {
    url: "https://api.runcrate.ai/v1/chat/completions",
    keyEnv: "RUNCRATE_API_KEY",
    maxContext: 128000,
    supportsJsonMode: false
  },
  pollinations: {
    url: "https://text.pollinations.ai/openai",
    keyEnv: "POLLINATIONS_API_KEY",
    anonymous: true,
    maxContext: 128000,
    supportsJsonMode: false
  },
  arliai: {
    url: "https://api.arliai.com/v1/chat/completions",
    keyEnv: "ARLIAI_API_KEY",
    maxContext: 131072,
    supportsJsonMode: false
  },
  deepinfra: {
    url: "https://api.deepinfra.com/v1/openai/chat/completions",
    keyEnv: "DEEPINFRA_API_KEY",
    maxContext: 131072,
    supportsJsonMode: true
  }
};

// Urutan deterministik: provider tercepat & paling stabil berada di urutan teratas
const TIER_MODELS = {
<<<<<<< HEAD
  // Tier 1: Cepat, ringan, hemat kuota, cocok untuk klasifikasi, sanitizer, dan chat singkat
=======
  // Tier 1: Cepat, ringan, hemat kuota, cocok untuk klasifikasi, guardrail, dan chat singkat
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
  "tier-ringan": [
    { provider: "groq", model: "llama-3.3-70b-versatile", maxContext: 131072 },
    { provider: "gemini", model: "gemini-2.5-flash", maxContext: 1048576 },
    { provider: "cerebras", model: "llama-3.3-70b", maxContext: 128000 },
    { provider: "mistral", model: "mistral-small-latest", maxContext: 128000 },
    { provider: "cohere", model: "command-r", maxContext: 128000 },
<<<<<<< HEAD
    { provider: "openrouter", model: "meta-llama/llama-3.3-70b-instruct:free", maxContext: 131072 },
    { provider: "cloudflare", model: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", maxContext: 128000 },
    { provider: "ovhcloud", model: "auto", maxContext: 128000 },
    { provider: "pollinations", model: "openai", maxContext: 128000 },
    { provider: "gonkabroker", model: "auto", maxContext: 131072 },
    { provider: "kilo", model: "auto", maxContext: 128000 }
  ],

  // Tier 2: Grounded Extraction, Errata Audit, Matrix Compiler & Mini Tutor AI
=======
    { provider: "ovh", model: "Meta-Llama-3_3-70B-Instruct", maxContext: 131072 },
    { provider: "pollinations", model: "openai", maxContext: 128000 },
    { provider: "cloudflare", model: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", maxContext: 128000 }
  ],

  // Tier 2: Grounded Extractor, Errata Auditor & Mini Tutor AI
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
  "tier-menengah": [
    { provider: "gemini", model: "gemini-2.5-flash", maxContext: 1048576 },
    { provider: "groq", model: "llama-3.3-70b-versatile", maxContext: 131072 },
    { provider: "cohere", model: "command-r-plus", maxContext: 128000 },
<<<<<<< HEAD
    { provider: "mistral", model: "mistral-large-latest", maxContext: 128000 },
    { provider: "nvidia_nim", model: "meta/llama-3.3-70b-instruct", maxContext: 131072 },
    { provider: "openrouter", model: "meta-llama/llama-3.3-70b-instruct:free", maxContext: 131072 },
    { provider: "sambanova", model: "Meta-Llama-3.3-70B-Instruct", maxContext: 131072 },
    { provider: "together", model: "meta-llama/Llama-3.3-70B-Instruct-Turbo", maxContext: 131072 },
    { provider: "cloudflare", model: "@cf/meta/llama-3.3-70b-instruct-fp8-fast", maxContext: 128000 },
    { provider: "ollama", model: "deepseek-v3.1:671b", maxContext: 1048576 },
    { provider: "modelscope", model: "deepseek-ai/DeepSeek-R1", maxContext: 131072 },
    { provider: "openai", model: "gpt-4.1-mini", maxContext: 1048576 },
    { provider: "zhipu", model: "glm-4-plus", maxContext: 128000 },
    { provider: "deepinfra", model: "meta-llama/Llama-3.3-70B-Instruct", maxContext: 131072 }
  ],

  // Tier 3: Deep Reasoning Synthesizer & HOTS Quiz Architect
  "tier-kompleks": [
    { provider: "gemini", model: "gemini-2.5-pro", maxContext: 1048576 },
    { provider: "gemini", model: "gemini-2.5-flash", maxContext: 1048576 },
    { provider: "groq", model: "llama-3.3-70b-versatile", maxContext: 131072 },
    { provider: "nvidia_nim", model: "meta/llama-3.3-70b-instruct", maxContext: 131072 },
    { provider: "cohere", model: "command-r-plus", maxContext: 128000 },
    { provider: "mistral", model: "mistral-large-latest", maxContext: 128000 },
    { provider: "openrouter", model: "deepseek/deepseek-r1:free", maxContext: 131072 },
    { provider: "openrouter", model: "qwen/qwen-2.5-72b-instruct:free", maxContext: 131072 },
    { provider: "ollama", model: "deepseek-v3.1:671b", maxContext: 1048576 },
    { provider: "modelscope", model: "deepseek-ai/DeepSeek-R1", maxContext: 131072 },
    { provider: "openai", model: "gpt-4.1", maxContext: 1048576 },
    { provider: "zhipu", model: "glm-z1-air", maxContext: 128000 }
  ],

  // Tier Vision: Pembacaan Foto / Gambar Materi
  "tier-vision": [
    { provider: "gemini", model: "gemini-2.5-flash", maxContext: 1048576 },
    { provider: "gemini", model: "gemini-2.5-pro", maxContext: 1048576 },
    { provider: "openrouter", model: "nvidia/nemotron-3.5-super-vl:free", maxContext: 131072 },
    { provider: "openai", model: "gpt-4.1-mini", maxContext: 1048576 }
  ],

  "tier-vision-fallback": [
    { provider: "gemini", model: "gemini-2.5-flash", maxContext: 1048576 },
    { provider: "openrouter", model: "nvidia/nemotron-3.5-super-vl:free", maxContext: 131072 }
=======
    { provider: "nvidia_nim", model: "meta/llama-3.1-70b-instruct", maxContext: 131072 },
    { provider: "deepinfra", model: "meta-llama/Llama-3.3-70B-Instruct", maxContext: 131072 },
    { provider: "openrouter", model: "meta-llama/llama-3.3-70b-instruct:free", maxContext: 131072 },
    { provider: "mistral", model: "mistral-large-latest", maxContext: 128000 },
    { provider: "zhipu", model: "glm-4-plus", maxContext: 128000 },
    { provider: "modelscope", model: "Qwen/Qwen2.5-72B-Instruct", maxContext: 131072 },
    { provider: "chutes", model: "Qwen/Qwen2.5-72B-Instruct", maxContext: 131072 },
    { provider: "aionlabs", model: "aion-1.0", maxContext: 128000 },
    { provider: "ollama", model: "qwen2.5:72b", maxContext: 1048576 },
    { provider: "openai", model: "gpt-4o-mini", maxContext: 128000 }
  ],

  // Tier Vision: Pemrosesan gambar / OCR / diagram
  "tier-vision": [
    { provider: "gemini", model: "gemini-2.5-flash", maxContext: 1048576 },
    { provider: "openrouter", model: "nvidia/nemotron-3.5-super-vl:free", maxContext: 131072 },
    { provider: "nvidia_nim", model: "meta/llama-3.2-90b-vision-instruct", maxContext: 131072 }
  ],

  // Cadangan Tier Vision jika jalur utama penuh
  "tier-vision-fallback": [
    { provider: "openai", model: "gpt-4o-mini", maxContext: 128000 },
    { provider: "mistral", model: "pixtral-12b-2409", maxContext: 128000 }
  ],

  // Tier 3: Deep Reasoning untuk sintesis sub-bab mendalam, penurunan rumus & soal HOTS C4-C6
  "tier-kompleks": [
    { provider: "gemini", model: "gemini-2.5-pro", maxContext: 1048576 },
    { provider: "gemini", model: "gemini-2.5-flash", maxContext: 1048576 },
    { provider: "nvidia_nim", model: "deepseek-ai/deepseek-r1", maxContext: 131072 },
    { provider: "deepinfra", model: "deepseek-ai/DeepSeek-V3", maxContext: 131072 },
    { provider: "chutes", model: "deepseek-ai/DeepSeek-R1", maxContext: 131072 },
    { provider: "modelscope", model: "Qwen/Qwen2.5-72B-Instruct", maxContext: 131072 },
    { provider: "ollama", model: "deepseek-v3.1:671b", maxContext: 1048576 },
    { provider: "openai", model: "gpt-4o", maxContext: 128000 }
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
  ]
};

// Daftar pola model kecil yang DILARANG KERAS dipakai sebagai kandidat utama Tier 3
const FORBIDDEN_TIER3_PATTERNS = [
  /7b/i,
  /8b/i,
  /3b/i,
  /1b/i,
  /mini/i,
  /nano/i,
  /lite/i,
  /@cf\/meta\/llama-3\.1-8b/i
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
      lower.includes("insufficient") ||
      lower.includes("quota") ||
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
  const chatUrl = resolveProviderUrl(providerName, env);
  if (!chatUrl) return "";

  if (/\/chat\/completions\/?$/.test(chatUrl)) {
    return chatUrl.replace(/\/chat\/completions\/?$/, "/models");
  }
  if (providerName === "pollinations") {
    return "https://text.pollinations.ai/models";
  }
  return "";
}

async function checkModelsEndpoint(providerName, apiKey, env, timeoutMs = 12000) {
  const modelsUrl = resolveModelsEndpoint(providerName, env);
  if (!modelsUrl) {
    return { supported: false, ok: false, error: "Endpoint URL belum terkonfigurasi" };
  }

  const prov = PROVIDERS[providerName];
  const headers = {};
  if (providerName === "gemini") {
    headers["x-goog-api-key"] = apiKey;
  } else if (!prov?.anonymous && apiKey) {
    headers["Authorization"] = `Bearer ${apiKey}`; }  const res = await fetch(modelsUrl, { method: "GET", headers, signal: AbortSignal.timeout(timeoutMs) });  if (res.status === 404 \vert{}\vert{} res.status === 405) { return { supported: false, ok: false, error: `HTTP ${res.status} (/models tidak didukung)` };
  }

  const rawText = await res.text();
  let data;
  try {
    data = JSON.parse(rawText);
  } catch {
    if (!res.ok) {
      return { supported: true, ok: false, error: `HTTP ${res.status}` }; } return { supported: false, ok: false, error: "Respons /models bukan JSON" }; }  if (!res.ok \vert{}\vert{} data?.error) { const errMsg = data?.error?.message \vert{}\vert{} data?.message \vert{}\vert{} `HTTP ${res.status}`;
    return { supported: true, ok: false, error: errMsg };
  }

  const modelsList = Array.isArray(data?.data)
    ? data.data
    : Array.isArray(data?.models)
    ? data.models
    : Array.isArray(data)
    ? data
    : [];

  return {
    supported: true,
    ok: true,
    modelsCount: modelsList.length
  };
}

// Resolusi model dinamis untuk provider dengan endpoint "auto"
async function resolveDynamicModel(chatEndpoint, defaultModel, apiKey, timeoutMs, fallbackModel = null) {
  if (defaultModel !== "auto") return defaultModel;
  try {
    const modelsUrl = chatEndpoint.replace(/\/chat\/completions\/?$/, "/models");
    const headers = {};
    if (apiKey) {
<<<<<<< HEAD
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
      const picked = pool[0];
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
=======
      headers["Authorization"] = `Bearer ${apiKey}`; } const res = await fetch(modelsUrl, { method: "GET", headers, signal: AbortSignal.timeout(Math.min(timeoutMs, 8000)) }); if (!res.ok) return fallbackModel \vert{}\vert{} defaultModel; const json = await res.json(); const list = Array.isArray(json?.data) ? json.data : []; if (list.length > 0) { const chatCandidate = list.find((m) => m.id && !/embed\vert{}whisper\vert{}tts\vert{}dall-e\vert{}moderation/i.test(m.id)) \vert{}\vert{} list[0]; if (chatCandidate?.id) return chatCandidate.id; } } catch { // Fallback ke fallbackModel atau defaultModel jika endpoint /models gagal } return fallbackModel \vert{}\vert{} defaultModel; }  // Handler Gemini Developer API (Jalur Gratis Tanpa Billing) async function callGeminiFreeApi(model, apiKey, upstreamPayload, timeoutMs, isPing = false) { const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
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
    return { ok: false, error: `HTTP ${res.status} (Respons Gemini bukan JSON)` }; }  if (!res.ok \vert{}\vert{} data.error) { return { ok: false, error: data.error?.message \vert{}\vert{} `HTTP ${res.status}` };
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
    headers["HTTP-Referer"] = "https://webbel.pages.dev";
<<<<<<< HEAD
    headers["X-Title"] = "Webbel AI Gateway";
  }

  // Sesuaikan response_format agar tidak memicu HTTP 400 pada provider yang belum mendukung json_object
  const sanitizedPayload = { ...upstreamPayload, model: targetModel };
  if (sanitizedPayload.response_format && prov?.supportsJsonMode === false) {
    delete sanitizedPayload.response_format;
  }

  const sendOnce = async (payloadObj) => {
    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(payloadObj),
      signal: AbortSignal.timeout(timeoutMs)
    });
    const rawText = await res.text();
    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      return { ok: false, status: res.status, error: `Respons bukan JSON (HTTP ${res.status})` };
    }
    if (!res.ok || data.error) {
      const errMsg = typeof data.error === "string"
        ? data.error
        : (data.error?.message || data.message || `HTTP ${res.status}`);
      return { ok: false, status: res.status, error: errMsg };
    }
    return { ok: true, status: res.status, data };
  };

  let attempt = await sendOnce(sanitizedPayload);

  // Auto-retry tanpa response_format jika provider menolak parameter JSON mode
  if (!attempt.ok && sanitizedPayload.response_format && /response_format|json_object|json_validate/i.test(attempt.error || "")) {
    const fallbackPayload = { ...sanitizedPayload };
    delete fallbackPayload.response_format;
    attempt = await sendOnce(fallbackPayload);
  }

  if (!attempt.ok) {
    return { ok: false, error: attempt.error };
  }

  const msgObj = attempt.data?.choices?.[0]?.message || {};
  const content = msgObj.content || msgObj.reasoning_content || msgObj.reasoning || "";
  if (!content.trim()) {
    return { ok: false, error: "Output kosong" };
=======
    headers["X-Title"] = "Webbel Multi-Provider AI Gateway";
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
    return { ok: false, error: `HTTP ${res.status} (Respons bukan JSON valid)` }; }  if (!res.ok \vert{}\vert{} data.error) { const errMsg = data.error?.message \vert{}\vert{} data.message \vert{}\vert{} `HTTP ${res.status}`;
    return { ok: false, error: errMsg };
  }

  const content = data?.choices?.[0]?.message?.content;
  if (!content || (typeof content === "string" && content.trim() === "")) {
    return { ok: false, error: "Respons AI kosong" };
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
  }

  return { ok: true, resolvedModel: targetModel, data: attempt.data };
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
  for (const [providerName, prov] of Object.entries(PROVIDERS)) {
    if (!seen.has(providerName)) {
      seen.add(providerName);
      list.push({
        tier: "tier-menengah",
        provider: providerName,
        model: prov.fallbackModel || "auto",
        maxContext: prov.maxContext || 128000
      });
    }
  }
  return list;
}

// Eksekusi 1 tier secara deterministik (tanpa shuffle)
async function dispatchSingleTier(tierName, body, env, forbiddenPatterns = []) {
  let candidateList = [...(TIER_MODELS[tierName] || TIER_MODELS["tier-ringan"])];

<<<<<<< HEAD
  if (tierName === "tier-vision") {
    candidateList = [...candidateList, ...(TIER_MODELS["tier-vision-fallback"] || [])];
=======
  if (requestedTier === "tier-vision") {
    candidateList = [...candidateList, ...shuffle(TIER_MODELS["tier-vision-fallback"] || [])];
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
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
      lastError: `Tidak ada API Key aktif untuk ${tierName}.`
    };
  }

  // Prioritaskan provider yang tidak sedang dalam masa COOLDOWN
  const healthyCandidates = activeCandidates.filter((item) => !isProviderInCooldown(item.provider));
  const cooldownCandidates = activeCandidates.filter((item) => isProviderInCooldown(item.provider));
  activeCandidates = [...healthyCandidates, ...cooldownCandidates];

<<<<<<< HEAD
  // Context-Aware Routing (tetap mempertahankan urutan prioritas untuk kandidat yang muat)
  const requiredTokens = estimateRequiredTokens(body.messages, body.max_tokens ?? 8192);
  const contextFitCandidates = activeCandidates.filter((item) => {
    const limit = item.maxContext || PROVIDERS[item.provider]?.maxContext || 128000;
    return limit >= requiredTokens;
  });

  if (contextFitCandidates.length > 0) {
    activeCandidates = contextFitCandidates;
  } else {
=======
  // Context-Aware Routing: Jika payload butuh >135K token, utamakan model 1M context
  const estimatedTokens = estimateRequiredTokens(body.messages, body.max_tokens || 8192);
  if (estimatedTokens > 135000) {
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
    activeCandidates.sort((a, b) => {
      const ctxA = a.maxContext || PROVIDERS[a.provider]?.maxContext || 128000;
      const ctxB = b.maxContext || PROVIDERS[b.provider]?.maxContext || 128000;
      return ctxB - ctxA;
    });
  }

  let lastError = `Semua model pada ${tierName} gagal merespons.`;

  for (const candidate of activeCandidates) {
    const prov = PROVIDERS[candidate.provider];
    const apiKey = prov.anonymous ? "" : (env[prov.keyEnv] || "").trim();
    const contextLimit = candidate.maxContext || prov.maxContext || 128000;

    if (estimatedTokens > contextLimit && activeCandidates.length > 1) {
      continue;
    }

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
<<<<<<< HEAD
        35000,
=======
        45000,
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
        false
      );

      const latencyMs = Date.now() - start;

      if (!result.ok) {
        recordProviderHealth(candidate.provider, candidate.model, false, latencyMs, result.error);
<<<<<<< HEAD
        console.log(`[GATEWAY FAIL] tier=${tierName} provider=${candidate.provider} model=${candidate.model} latency=${latencyMs}ms err=${result.error}`);
        lastError = `[${candidate.provider}/${candidate.model}] ${result.error}`;
=======
        console.log(
          `[GATEWAY FAIL] tier=${requestedTier} provider=${candidate.provider} model=${candidate.model} latency=${latencyMs}ms err=${result.error}` ); lastError = `[${candidate.provider}/${candidate.model}]${result.error}`;
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
        continue;
      }

      const finalModel = result.resolvedModel || candidate.model;
      recordProviderHealth(candidate.provider, finalModel, true, latencyMs);
<<<<<<< HEAD
      console.log(`[GATEWAY OK] tier=${tierName} provider=${candidate.provider} model=${finalModel} latency=${latencyMs}ms`);
=======
      console.log(
        `[GATEWAY OK] tier=${requestedTier} provider=${candidate.provider} model=${finalModel} latency=${latencyMs}ms`
      );
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)

      return {
        ok: true,
        status: 200,
        data: result.data,
        meta: {
          provider: candidate.provider,
          model: finalModel,
          tier: tierName,
          contextLimit
        }
      };
    } catch (err) {
      const latencyMs = Date.now() - start;
      recordProviderHealth(candidate.provider, candidate.model, false, latencyMs, err.message);
<<<<<<< HEAD
      console.log(`[GATEWAY ERR] tier=${tierName} provider=${candidate.provider} model=${candidate.model} latency=${latencyMs}ms err=${err.message}`);
      lastError = `[${candidate.provider}/${candidate.model}] ${err.message}`;
=======
      console.log(
        `[GATEWAY ERR] tier=${requestedTier} provider=${candidate.provider} model=${candidate.model} latency=${latencyMs}ms err=${err.message}` ); lastError = `[${candidate.provider}/${candidate.model}]${err.message}`;
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
    }
  }

  return {
    ok: false,
    status: 502,
    lastError
  };
}

// Router Inti Multi-Provider dengan Auto-Downgrade Tier di sisi Worker
async function dispatchGatewayRequest(requestedTier, body, env, forbiddenPatterns = []) {
  const downgradeChain = {
    "tier-kompleks": ["tier-kompleks", "tier-menengah", "tier-ringan"],
    "tier-menengah": ["tier-menengah", "tier-ringan"],
    "tier-ringan": ["tier-ringan"],
    "tier-vision": ["tier-vision"]
  };

  const tiersToTry = downgradeChain[requestedTier] || [requestedTier, "tier-ringan"];
  let lastFailure = { status: 502, lastError: "Semua jalur model AI gagal merespons." };

  for (let i = 0; i < tiersToTry.length; i++) {
    const currentTier = tiersToTry[i];
    // Terapkan forbiddenPatterns hanya pada tier utama (bukan saat auto-downgrade darurat)
    const activeForbidden = i === 0 ? forbiddenPatterns : [];
    const attempt = await dispatchSingleTier(currentTier, body, env, activeForbidden);

    if (attempt.ok) {
      if (i > 0) {
        console.log(`[GATEWAY DOWNGRADE OK] requested=${requestedTier} -> servedBy=${currentTier} (${attempt.meta.provider}/${attempt.meta.model})`);
      }
      return attempt;
    }

    lastFailure = attempt;
    if (i < tiersToTry.length - 1) {
      console.warn(`[GATEWAY DOWNGRADE] ${currentTier} gagal (${attempt.lastError}), turun otomatis ke ${tiersToTry[i + 1]}...`);
    }
  }

  return {
    ok: false,
    status: lastFailure.status || 502,
    errorPayload: { error: { message: lastFailure.lastError } }
  };
}

/* ============================================================================
<<<<<<< HEAD
   1. ADAPTER MULTI-TIER UNTUK WEBBEL DUAL-ARCHITECTURE ENGINE v4.1
=======
   1. ADAPTER MULTI-TIER UNTUK WEBBEL DUAL-ARCHITECTURE ENGINE v4.0
      (Menghubungkan Tier 1/2/3 langsung ke TIER_MODELS & 22 Provider di atas)
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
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
    forbiddenPatterns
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

  // Fallback terakhir ke Cloudflare Workers AI Binding (env.AI) jika tersedia
  if ((tier === 1 || allowCloudflareEdgeFallback) && env.AI) {
    try {
      const cfRes = await env.AI.run("@cf/meta/llama-3.3-70b-instruct-fp8-fast", {
        messages,
        max_tokens,
        temperature
      });
      if (cfRes?.response) {
        return { content: cfRes.response, modelUsed: "@cf/meta/llama-3.3-70b-instruct-fp8-fast" };
      }
    } catch {
      // Lanjut lempar error utama jika binding AI tidak tersedia
    }
  }

  throw new Error(
    result.errorPayload?.error?.message || `Semua model pada Tier ${tier} (${targetTier}) gagal merespons.`
  );
}

/* ============================================================================
   HELPER v4.1: AUTO-DIAGRAM REFERENSI (WIKIMEDIA COMMONS - TANPA API KEY)
============================================================================ */
async function fetchReferenceDiagrams(topicTitle, subject) {
  try {
    const query = `${topicTitle}${subject} diagram OR structure`.trim();
    const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      query
    )}&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=800&format=json&origin=*`;

    const res = await fetch(apiUrl, {
<<<<<<< HEAD
      headers: { "User-Agent": "WebbelEdTech/4.1 (Educational Study Workspace)" },
      signal: AbortSignal.timeout(6000)
=======
      headers: { "User-Agent": "WebbelEdTechBot/4.0 (Educational Platform)" },
      signal: AbortSignal.timeout(5000)
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
    });
    if (!res.ok) return [];

    const data = await res.json();
    const pages = Object.values(data?.query?.pages || {});
    const validImages = [];

    for (const page of pages) {
      const info = page?.imageinfo?.[0];
      const imgUrl = info?.thumburl || info?.url || "";
      if (!imgUrl) continue;
      if (!/\.(png|jpg|jpeg|svg|webp)(\?|$)/i.test(imgUrl)) continue;
      if (/icon|logo|flag|map_of|commons-logo|wikimedia/i.test(imgUrl)) continue;

      const rawTitle = (page.title || "")
        .replace(/^File:/i, "")
        .replace(/\.[^.]+$/, "")
        .replace(/_/g, " ");
      const desc = (info?.extmetadata?.ImageDescription?.value || "")
        .replace(/<[^>]*>/g, "")
        .trim()
        .slice(0, 160);

      validImages.push({
        title: rawTitle,
        image_url: imgUrl,
        source_page: info?.descriptionurl || "https://commons.wikimedia.org",
        caption: desc || `Diagram referensi: ${rawTitle}`
      });

      if (validImages.length >= 3) break;
    }

    return validImages;
  } catch {
    return [];
  }
}

/* ============================================================================
   2. ORKESTRASI UTAMA PIPELINE 3-TIER WEBBEL v4.1 (ANTI-TIMEOUT & FAIL-SAFE)
============================================================================ */
async function orchestrateWebbelPipeline(body, env) {
  const rawMaterial = (body.material || body.text || body.prompt || "").trim();
  const userInstruction = (body.instruction || body.userPrompt || "").trim();
  const quizCount = Number(body.quizCount || body.quiz_count) === 30 ? 30 : 15;
  const hasUploadedDoc = Boolean(body.hasFile || body.sourceType === "pdf" || body.sourceType === "image");

  if (!rawMaterial && !userInstruction) {
    throw new Error("Teks materi atau topik pembelajaran tidak boleh kosong.");
  }

  const combinedInput =
    userInstruction && rawMaterial && userInstruction !== rawMaterial
      ? `ARAHAN PENGGUNA:\n${userInstruction}\n\nTEKS MATERI SUMBER:\n${rawMaterial}`
      : rawMaterial || userInstruction;

  // FASE 1 (TIER 1): Klasifikasi Domain & Syllabus Blueprint (Wajib First-Principles dari Dasar)
  const heuristic = detectDomainAndSourceHeuristic(combinedInput, hasUploadedDoc);
  const blueprint = await runTier1ClassificationAndExpansion(combinedInput, heuristic, env);
  const { domain_mode, source_mode, subject, title, curriculum_alignment, learning_blueprint } = blueprint;

  // FASE 2 (TIER 2) + PENCARIAN DIAGRAM REFERENSI PARALEL
  const [groundedDigest, referenceImages] = await Promise.all([
    source_mode === "module_grounded"
      ? runTier2GroundedExtractionAndAudit(semanticChunkDocument(combinedInput, domain_mode), blueprint, env)
      : runTier2OpenEndedMatrixAndGlossary(blueprint, env),
    fetchReferenceDiagrams(title, subject)
  ]);

  // FASE 3 (TIER 3): Batch diperkecil menjadi 2 unit/request + Promise.allSettled agar anti-timeout
  const unitBatches = chunkArray(learning_blueprint, 2);
  const [settledUnitResults, settledEnrichment] = await Promise.all([
    Promise.allSettled(
      unitBatches.map((batch, batchIdx) =>
        runTier3UnitSynthesizer(batch, batchIdx, blueprint, groundedDigest, env)
      )
    ),
    Promise.allSettled([
      runTier3EnrichmentAndHotsQuiz(blueprint, groundedDigest, quizCount, env)
    ]).then((r) => r[0])
  ]);

  const mergedLearningUnits = [];
  settledUnitResults.forEach((res, batchIdx) => {
    const batchBlueprint = unitBatches[batchIdx] || [];
    if (res.status === "fulfilled" && Array.isArray(res.value) && res.value.length > 0) {
      mergedLearningUnits.push(...res.value);
    } else {
      if (res.status === "rejected") {
        console.warn(`[PIPELINE WARN] Batch unit ${batchIdx + 1} gagal (${res.reason?.message}), menyusun unit cadangan dari blueprint.`);
      }
      for (const bpUnit of batchBlueprint) {
        mergedLearningUnits.push({
          unit_id: bpUnit.unit_id,
          chapter_index: bpUnit.chapter_index,
          title: bpUnit.title,
          webbel_narrative_hook: bpUnit.webbel_narrative_hook || {
            analogy_title: "Fondasi Konsep",
            story_text: "Mari kita pelajari kerangka utama bagian ini secara bertahap."
          },
          concept_explanation: `**Cakupan Utama:** ${bpUnit.focus_scope || bpUnit.title}\n\nPelajari definisi inti pada panel glosarium serta hubungan antarvariabel utama sebelum melanjutkan ke sub-bab berikutnya.`,
          micronote_callout: "Pastikan setiap satuan dan definisi dasar sudah dipahami sebelum mengerjakan soal latihan HOTS.",
          zero_skip_worked_examples: [],
          cognitive_traps: [],
          deep_mechanisms: [],
          verbatim_source_anchors: [],
          comparison_matrix: null
        });
      }
    }
  });

  const enrichmentResult = settledEnrichment.status === "fulfilled" && settledEnrichment.value
    ? settledEnrichment.value
    : {
        executive_summary: `Ringkasan terstruktur untuk topik **${title}** (${subject}) disusun dari konsep paling dasar hingga aplikasi tingkat lanjut sesuai standar Kurikulum Merdeka SMA & UTBK-SNBT.`,
        prerequisites: ["Pemahaman definisi dan satuan dasar pada sub-bab awal"],
        recommended_learning_path: learning_blueprint.map((u, i) => `${i + 1}. ${u.title}`),
        formulas: [],
        w_tips: [],
        visual_steps: [],
        videos: [],
        quizzes: []
      };

  const rawMasterPayload = {
    architecture_meta: {
      engine_version: "4.1",
      domain_mode,
      source_mode,
      subject,
      title,
      curriculum_alignment: curriculum_alignment || ["Kurikulum Merdeka SMA/MA", "UTBK-SNBT"]
    },
    diagnostic_manifest: {
      executive_summary:
        enrichmentResult.executive_summary ||
        `Panduan belajar terstruktur mengenai **${title}** (${subject}) yang disusun bertahap dari konsep paling dasar hingga analisis soal HOTS.`,
      prerequisites: enrichmentResult.prerequisites || [],
      recommended_learning_path:
        enrichmentResult.recommended_learning_path ||
        learning_blueprint.map((u, i) => `${i + 1}.${u.title}`),
      errata_summary_alert: {
        has_source_errors: (groundedDigest.errata_audit_log || []).length > 0,
        error_count: (groundedDigest.errata_audit_log || []).length,
        banner_message:
          (groundedDigest.errata_audit_log || []).length > 0
            ? `Webbel menemukan ${(groundedDigest.errata_audit_log || []).length} kekeliruan pada modul asli dan telah menandainya dengan label [KOREKSI].`
            : ""
      }
    },
    reference_images: referenceImages,
    formulas: domain_mode === "NARRATIVE_DESCRIPTIVE" ? [] : enrichmentResult.formulas || [],
    definitions: groundedDigest.definitions || [],
    learning_units: mergedLearningUnits,
    errata_audit_log: groundedDigest.errata_audit_log || [],
    w_tips: enrichmentResult.w_tips || [],
    visual_steps: enrichmentResult.visual_steps || [],
    videos: enrichmentResult.videos || [],
    quizzes: (enrichmentResult.quizzes || []).slice(0, quizCount),
    teks_sumber: combinedInput.slice(0, 36000)
  };

  // FASE 4 (TIER 1 GUARDRAIL): Post-Generation Sanitizer (JSON, LaTeX, Ion, Entitas, Skema v4.0)
  return sanitizeMasterPayload(rawMasterPayload, combinedInput);
}

/* ============================================================================
   3. TIER 1: HEURISTIK + KLASIFIKASI + FIRST-PRINCIPLES BLUEPRINT GENERATOR
============================================================================ */
function detectDomainAndSourceHeuristic(text, hasUploadedDoc) {
  const source_mode = hasUploadedDoc || text.length > 1500 ? "module_grounded" : "open_ended_utbk";

  const exactSignals = (
    text.match(
      /(\$\$|\$|\\frac|\\sqrt|\\int|\\sum|mol|stoikiometri|molaritas|pH|hidrolisis|penyangga|buffer|vektor|integral|turunan|limit|matriks|trigonometri|gravitasi|momentum|termodinamika|hukum newton|algoritma|kompleksitas|jurnal umum|neraca|elastisitas|peluang|statistika)/gi
    ) || []
  ).length;

  const narrativeSignals = (
    text.match(
      /(sejarah|peristiwa|undang-undang|pasal|uud|konstitusi|sel|organel|nukleat|dna|rna|mitosis|meiosis|ekosistem|evolusi|imunitas|geografi|litosfer|atmosfer|sosiologi|interaksi sosial|kebudayaan|sastra|puisi|majaz|hikayat|ekonomi makro|kebijakan fiskal|moneter)/gi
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
  const systemPrompt = `Kamu adalah Tier-1 Pedagogical Orchestrator Webbel AI (Kurikulum SMA Indonesia & UTBK-SNBT).
<<<<<<< HEAD
Tugasmu:
1. Klasifikasikan domain_mode secara akurat:
   - "EXACT_SCIENCE": Matematika, Fisika, Kimia, Statistika, Informatika, Akuntansi/Ekonomi Kuantitatif.
   - "NARRATIVE_DESCRIPTIVE": Biologi konseptual, Sejarah, PPKn/Hukum, Geografi, Sosiologi, Ekonomi Teori, Bahasa/Sastra.
   - "HYBRID": Materi yang memadukan konsep/mekanisme naratif dengan penurunan rumus/hitungan (misal Genetika Mendel, Termodinamika, Laju Reaksi, Makroekonomi).
2. ATURAN WAJIB URUTAN "ZERO-TO-HERO" (BERLAKU UNTUK SEMUA MAPEL):
   - Pecah materi menjadi 6 hingga 8 Atomic Learning Units ("learning_blueprint").
   - "UNIT-1" WAJIB membedah FONDASI PALING DASAR / UNIT PENYUSUN TERKECIL / DEFINISI AKAR sebelum masuk ke proses lanjutan!
     * Contoh Biologi (Asam Nukleat): UNIT-1 wajib membedah struktur penyusun nukleotida (gula pentosa, fosfat, basa nitrogen) & pembentukan polinukleotida; UNIT-2 wajib memetakan perbedaan DNA vs RNA serta 5 basa nitrogen (Adenin, Guanin, Timin, Sitosin, Urasil) dan pengelompokan Purin vs Pirimidin; BARU setelahnya masuk ke Replikasi, Transkripsi, dan Translasi.
     * Contoh Kimia (Hidrolisis & Penyangga): UNIT-1 konsep dasar & identifikasi sifat garam/komponen penyangga; UNIT-2 penurunan & penggunaan rumus $[H^+]$ / $[OH^-]$ standar buku paket SMA Indonesia; UNIT-3 perhitungan pH campuran & aplikasi.
   - Jika topik membandingkan 2+ konsep/zat/peristiwa, wajib jadwalkan unit pemetaan tabel perbandingan eksplisit.
3. Untuk SETIAP unit, buat "webbel_narrative_hook" (analogi dunia nyata yang hangat khas maskot panda merah Webbel).
=======
Tugasmu menganalisis input materi/topik dan merancang Syllabus Blueprint yang wajib dimulai DARI KONSEP PALING DASAR (First-Principles) hingga aplikasi tingkat lanjut.
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)

Aturan Domain Mode:
- "EXACT_SCIENCE": Matematika, Fisika, Kimia, Informatika/Algoritma, Akuntansi Hitungan.
- "NARRATIVE_DESCRIPTIVE": Biologi, Sejarah, PPKn/Hukum, Geografi, Sosiologi, Bahasa/Sastra, Ekonomi Teori.
- "HYBRID": Gabungan kuat antara penurunan rumus/hitungan dan mekanisme konseptual/deskriptif.

Kembalikan HANYA JSON valid dengan skema persis ini:
{
  "domain_mode": "EXACT_SCIENCE | NARRATIVE_DESCRIPTIVE | HYBRID",
  "source_mode": "${heuristic.source_mode}",
  "subject": "Nama Mata Pelajaran SMA",
  "title": "Judul Topik Lengkap & Jelas",
  "curriculum_alignment": ["Fase E/F Kurikulum Merdeka", "UTBK-SNBT"],
  "learning_blueprint": [
    {
      "unit_id": "UNIT-1",
      "chapter_index": 1,
      "title": "Bab 1: Intuisi Dasar & Mengapa Konsep Ini Ada",
      "focus_scope": "Cakupan konsep fundamental dari nol sebelum masuk rumus/hafalan",
      "webbel_narrative_hook": {
        "analogy_title": "Judul Analogi Sehari-hari",
        "story_text": "2-3 kalimat analogi pembuka khas Webbel."
      }
    }
  ]
}`;

  const userPrompt = `Petunjuk Awal: domain_mode=${heuristic.domain_mode}, source_mode=${heuristic.source_mode}.
Bangun Syllabus Blueprint 6–8 Atomic Learning Units dari nol hingga mahir untuk materi:\n\n${previewText}`;

  const { content } = await callTierLLM(
    1,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ],
    env,
    { temperature: 0.2, max_tokens: 3000, allowCloudflareEdgeFallback: true }
  );

  const parsed = safeParseJSON(content);
  const validDomain = ["EXACT_SCIENCE", "NARRATIVE_DESCRIPTIVE", "HYBRID"].includes(parsed.domain_mode)
    ? parsed.domain_mode
    : heuristic.domain_mode;

  return {
    domain_mode: validDomain,
    source_mode: heuristic.source_mode,
    subject: parsed.subject || "Mata Pelajaran Umum",
    title: parsed.title || "Materi Pembelajaran Terstruktur",
    curriculum_alignment: parsed.curriculum_alignment || ["Kurikulum Merdeka SMA/MA", "UTBK-SNBT"],
    learning_blueprint:
      Array.isArray(parsed.learning_blueprint) && parsed.learning_blueprint.length > 0
        ? parsed.learning_blueprint.slice(0, 8)
        : generateFallbackBlueprint(text)
  };
}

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
  return chunks.slice(0, 5);
}

/* ============================================================================
   4. TIER 2: LOSSLESS EXTRACTOR, MATRIX BUILDER & ERRATA AUDITOR
============================================================================ */
async function runTier2GroundedExtractionAndAudit(chunks, blueprint, env) {
  const isExact = blueprint.domain_mode === "EXACT_SCIENCE" || blueprint.domain_mode === "HYBRID";

  const systemPrompt = `Kamu adalah Tier-2 Source-Grounded Extractor, Matrix Builder & Mathematical Auditor.
Tugasmu pada chunk dokumen sumber ini:
1. LOSSLESS DIGESTION: Ekstrak seluruh definisi istilah kunci, tabel kation/anion, contoh soal, angka statistik, dasar hukum/pasal UUD/UU, dan kutipan tokoh secara utuh tanpa meringkas maknanya.
2. ${
    isExact
      ? `AUTONOMOUS ERRATA AUDIT (WAJIB): Audit secara independen setiap rumus, penyetaraan reaksi kimia, nilai tetapan/massa atom relatif (Ar/Mr), dan kunci jawaban di dalam teks modul. Jika modul mengandung salah hitung/salah ketik (misal Ar Al tertulis 13 padahal seharusnya 27, atau salah volume gas STP), catat dalam "errata_audit_log" untuk ditandai [KOREKSI].`
      : `VERBATIM ENTITY LOCK: Kunci nomor pasal undang-undang (misal Pasal 28I bukan 281), tahun peristiwa, nama tokoh/enzim, dan angka statistik ke dalam "verbatim_anchors".`
  }
3. COMPARISON MATRIX: Susun tabel perbandingan konseptual yang relevan ke format JSON bersih ("title", "headers", "rows"). DILARANG membuat tabel ASCII mentah.

Kembalikan HANYA JSON valid:
{
  "definitions": [{ "term": "Istilah", "definition": "Definisi lengkap" }],
  "extracted_facts_and_rules": ["Fakta/aturan/contoh soal dari modul"],
  "comparison_matrices": [
    { "title": "Judul Tabel", "headers": ["Aspek", "Kategori A", "Kategori B"], "rows": [["...", "...", "..."]] }
  ],
  "verbatim_anchors": [
    { "type": "pasal_hukum | tetapan | tokoh | statistik", "reference": "Sumber", "exact_content": "Isi eksak" }
  ],
  "errata_audit_log": [
    {
      "location": "Bagian / Contoh Soal di Modul",
      "original_source_claim": "Klaim keliru pada teks modul",
      "verified_correction": "Nilai/rumus yang benar secara ilmiah",
      "reason": "Alasan matematis/kimiawi singkat"
    }
  ]
}`;

  const settledChunks = await Promise.allSettled(
    chunks.map((chunk, idx) =>
      callTierLLM(
        2,
        [
          { role: "system", content: systemPrompt },
          {
            role: "user",
            content: `TOPIK: ${blueprint.title} (${blueprint.subject})\nCHUNK${idx + 1}/${chunks.length}:\n\n${chunk}`
          }
        ],
        env,
        { temperature: 0.1, max_tokens: 3500 }
      ).then((r) => safeParseJSON(r.content))
    )
  );

  const defMap = new Map();
  const facts = [];
  const matrices = [];
  const anchors = [];
  const errata = [];

  for (const item of settledChunks) {
    if (item.status !== "fulfilled" || !item.value) continue;
    const res = item.value;
    for (const d of res.definitions || []) {
      if (d?.term && !defMap.has(d.term.toLowerCase())) {
        defMap.set(d.term.toLowerCase(), d);
      }
    }
    if (Array.isArray(res.extracted_facts_and_rules)) facts.push(...res.extracted_facts_and_rules);
    if (Array.isArray(res.comparison_matrices)) matrices.push(...res.comparison_matrices);
    if (Array.isArray(res.verbatim_anchors)) anchors.push(...res.verbatim_anchors);
    if (Array.isArray(res.errata_audit_log)) errata.push(...res.errata_audit_log);
  }

  return {
    definitions: Array.from(defMap.values()).slice(0, 16),
    extracted_facts_and_rules: facts.slice(0, 40),
    comparison_matrices: matrices,
    verbatim_anchors: anchors,
    errata_audit_log: errata
  };
}

async function runTier2OpenEndedMatrixAndGlossary(blueprint, env) {
  const systemPrompt = `Kamu adalah Tier-2 Curriculum Glossary & Comparison Matrix Compiler (Kurikulum SMA Indonesia & UTBK-SNBT).
<<<<<<< HEAD
Susun glosarium istilah kunci dari konsep paling dasar, tabel perbandingan konseptual (JSON bersih tanpa ASCII table), dan jangkar fakta/regulasi/tetapan baku untuk topik berikut.
=======
Berdasarkan Syllabus Blueprint yang diberikan, susun:
1. Daftar istilah fundamental ("definitions") dari konsep dasar hingga lanjut.
2. Fakta kunci, aturan hukum/konstanta, dan syarat batas ("extracted_facts_and_rules").
3. Tabel perbandingan terstruktur ("comparison_matrices") dalam JSON bersih.
4. Verbatim anchors (nomor pasal UUD/UU, tetapan fisika/kimia, atau peristiwa kunci).
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)

Kembalikan HANYA JSON valid:
{
  "definitions": [{ "term": "Istilah", "definition": "Definisi lengkap" }],
  "extracted_facts_and_rules": ["Aturan/fakta kunci"],
  "comparison_matrices": [
    { "title": "Judul Perbandingan", "headers": ["Aspek", "Poin 1", "Poin 2"], "rows": [["...", "...", "..."]] }
  ],
  "verbatim_anchors": [{ "type": "exact_regulation_or_fact", "reference": "Sumber/Tetapan/Pasal", "exact_content": "Isi terverifikasi" }],
  "errata_audit_log": []
}`;

  const { content } = await callTierLLM(
    2,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: JSON.stringify(blueprint) }
    ],
    env,
    { temperature: 0.15, max_tokens: 3000 }
  );

  const parsed = safeParseJSON(content);
  return {
    definitions: parsed.definitions || [],
    extracted_facts_and_rules: parsed.extracted_facts_and_rules || [],
    comparison_matrices: parsed.comparison_matrices || [],
    verbatim_anchors: parsed.verbatim_anchors || [],
    errata_audit_log: []
  };
}

/* ============================================================================
   5. TIER 3: DEEP REASONING SYNTHESIZER (STANDAR SMA INDONESIA & FIRST-PRINCIPLES)
============================================================================ */
async function runTier3UnitSynthesizer(unitBatch, batchIdx, blueprint, groundedDigest, env) {
  const mode = blueprint.domain_mode;
  const includeExact = mode === "EXACT_SCIENCE" || mode === "HYBRID";
  const includeNarrative = mode === "NARRATIVE_DESCRIPTIVE" || mode === "HYBRID";

  const exactInstructions = includeExact
    ? `
<<<<<<< HEAD
ATURAN WAJIB ARSITEKTUR EKSAKTA (KURIKULUM SMA INDONESIA & UTBK-SNBT):
1. KURIKULUM LOCK INDONESIA:
   - Gunakan NOTASI & ALUR RUMUS BUKU PAKET SMA INDONESIA (contoh Kimia: hitung $[H^+]$ atau $[OH^-]$ terlebih dahulu dengan akar/perbandingan mol sebelum $pH = -\\log[H^+]$; Fisika: gunakan $v_0, v_t, s, a, t$ dan $g = 10\\text{ m/s}^2$ bila sesuai konteks SMA).
   - DILARANG menggunakan rumus tingkat universitas/Barat yang tidak diajarkan di SMA Indonesia (seperti kapasitas penyangga $\\beta$ atau notasi $v_i, v_f, \\Delta x$).
2. JELASKAN ASAL-USUL RUMUS ("micronote_callout" & "concept_explanation"):
   - Wajib jelaskan *dari mana rumus itu berasal* secara singkat dan intuitif (misal: berasal dari tetapan kesetimbangan ion air $K_w$ dibagi $K_a$ atau $K_b$) agar siswa paham asal-usulnya. Jika terkait koreksi modul pada errata_audit_log, sisipkan badge **[KOREKSI]**.
=======
STANDAR SAINS & HITUNGAN (WAJIB DIPATUHI):
1. First-Principles & Standard Indonesian High School Formula Rule:
   - Jangan langsung melempar rumus! Jelaskan dulu konsep dasarnya secara intuitif, lalu tunjukkan dari mana rumus tersebut diturunkan.
   - WAJIB gunakan notasi & rumus standar buku paket SMA Indonesia / UTBK (misal: hidrostatis $P_h = \\rho \\cdot g \\cdot h$; pH penyangga $[\\text{H}^+] = K_a \\cdot \\frac{n_{\\text{asam}}}{n_{\\text{basa konjugasi}}}$; reaksi kation/anion dengan muatan superskrip LaTeX $\\text{Al}^{3+}$, $\\text{SO}_4^{2-}$).
2. MicroNote Callout ("micronote_callout"):
   - Wajib ada catatan kritis 1-2 kalimat yang menjawab "Mengapa rumus/aturan ini berlaku dan apa syarat batasnya?".
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
3. Zero-Skip Step-by-Step Solver ("zero_skip_worked_examples"):
   - Jabarkan langkah substitusi angka baris demi baris tanpa melompati operasi akar, pangkat, atau logaritma.
   - Sertakan "mbs_table" (Tabel Mula-mula, Bereaksi, Sisa atau tabel variabel terstruktur) dalam JSON bersih.
4. Cognitive Trap Taxonomy ("cognitive_traps"):
   - Pasangkan titik buta siswa ("why_students_fail" + "resolution_rule") dengan studi kasus mini lengkap di "mini_case_example".`
    : "";

  const narrativeInstructions = includeNarrative
    ? `
STANDAR HUMANIORA, BIOLOGI & DESKRIPTIF (WAJIB DIPATUHI):
1. First-Principles Narrative:
   - Bangun pemahaman dari gambaran besar dan konteks dasar sebelum masuk detail teknis/kronologi.
2. Causal-Chain & Anchor Rule ("deep_mechanisms"):
   - Urutan kausal eksplisit: "1. Pemicu: ...", "2. Aktor/Enzim/Pasal: ...", "3. Mekanisme: ...", "4. Dampak: ...".
3. Verbatim Source Anchors ("verbatim_source_anchors"):
   - Kunci kutipan pasal undang-undang, pernyataan tokoh, atau angka statistik eksak agar bebas distorsi.
4. Structured Comparison Matrix ("comparison_matrix"):
   - WAJIB diisi tabel JSON bersih setiap kali unit membandingkan 2 atau lebih konsep/zat/peristiwa.`
    : "";

  const systemPrompt = `Kamu adalah Tier-3 Principal EdTech Pedagogical Architect untuk Webbel AI (Kurikulum SMA Indonesia & UTBK-SNBT).
Bangun konten mendalam dari konsep paling dasar untuk batch Atomic Learning Units yang diberikan.
${exactInstructions}${narrativeInstructions}

ATURAN MINIGAME SUB-BAB (WAJIB UNTUK SETIAP UNIT):
Pilih 1 dari 7 tipe minigame yang paling pas dengan konten unit:
- "tap_match": { "pairs": [{ "left": "...", "right": "..." }] } (3-4 pasang)
- "true_false_blitz": { "statements": [{ "statement": "...", "is_true": true, "explanation": "..." }] } (3 pernyataan)
- "order_sequence": { "instruction": "...", "items": ["Langkah 1", "Langkah 2", "Langkah 3", "Langkah 4"] }
- "fill_blank": { "sentence_template": "Kalimat dengan {{blank}} di bagian kunci", "answer": "...", "distractors": ["...", "..."] }
- "spot_error": { "faulty_statement": "...", "error_part": "...", "correction": "...", "reason": "..." }
- "scenario_choice": { "scenario": "...", "question": "...", "options": ["A", "B", "C", "D"], "correct_index": 0, "rationale": "..." }
- "quick_calc": { "prompt": "...", "formula_hint": "...", "correct_value": "...", "unit": "...", "options": ["...", "...", "...", "..."] }

Jika "errata_audit_log" memiliki temuan pada bagian ini, tandai koreksi secara eksplisit dengan **[KOREKSI]** di dalam penjelasan!

Kembalikan HANYA JSON valid:
{
  "units": [
    {
      "unit_id": "UNIT-1",
      "chapter_index": 1,
      "title": "Judul Sub-Bab",
      "webbel_narrative_hook": {
        "analogy_title": "Judul Analogi",
        "story_text": "Narasi pembuka yang membangun intuisi dasar"
      },
      "core_exposition_markdown": "Penjelasan lengkap terstruktur (Markdown + KaTeX $...$ dan $$...$$)",
      "micronote_callout": "Catatan kritis syarat batas & alasan konsep",
      "zero_skip_worked_examples": [
        {
          "problem_statement": "Soal lengkap",
          "step_by_step_derivation": [
            "Langkah 1: ...",
            "Langkah 2: ...",
            "Langkah 3: ..."
          ],
          "mbs_table": {
            "headers": ["Spesi / Variabel", "Mula-mula", "Bereaksi", "Sisa"],
            "rows": [["...", "...", "...", "..."]]
          },
          "final_answer": "Jawaban akhir beserta satuan"
        }
      ],
      "cognitive_traps": [
        {
          "trap_title": "Nama Jebakan Umum",
          "why_students_fail": "Kesalahan logika/hitungan yang sering terjadi",
          "resolution_rule": "Aturan anti-jebakan",
          "mini_case_example": "Contoh mini sebelum & sesudah dikoreksi"
        }
      ],
      "deep_mechanisms": [
        {
          "mechanism_title": "Judul Mekanisme / Rantai Kausal",
          "causal_chain": [
            "1. Pemicu: ...",
            "2. Aktor/Enzim/Pasal: ...",
            "3. Mekanisme: ...",
            "4. Dampak: ..."
          ]
        }
      ],
      "verbatim_source_anchors": [
        { "reference": "Sumber/Pasal", "exact_quote": "Kutipan eksak" }
      ],
      "comparison_matrix": {
        "title": "Tabel Perbandingan",
        "headers": ["Aspek", "Kategori A", "Kategori B"],
        "rows": [["...", "...", "..."]]
      },
      "subbab_minigame": {
        "type": "tap_match",
        "title": "Judul Tantangan Mini Sub-Bab",
        "payload": {}
      }
    }
  ]
}`;

  const userPayload = {
    domain_mode: mode,
    subject: blueprint.subject,
    title: blueprint.title,
    batch_index: batchIdx + 1,
    units_to_generate: unitBatch,
    grounded_facts_and_rules: groundedDigest.extracted_facts_and_rules.slice(0, 20),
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
    { temperature: 0.25, max_tokens: 5000 }
  );

  const parsed = safeParseJSON(content);
  return Array.isArray(parsed.units) ? parsed.units : [];
}

async function runTier3EnrichmentAndHotsQuiz(blueprint, groundedDigest, quizCount, env) {
  const isExact = blueprint.domain_mode === "EXACT_SCIENCE" || blueprint.domain_mode === "HYBRID";

  const systemPrompt = `Kamu adalah Tier-3 UTBK-SNBT Assessment & Pedagogical Enrichment Architect untuk Webbel AI.
Berdasarkan Syllabus Blueprint & Grounded Facts, hasilkan paket lengkap:
1. "executive_summary": Ringkasan eksekutif 2-3 paragraf yang merangkum gambaran besar dari konsep dasar hingga aplikasi ujian.
2. "formulas": ${
    isExact
      ? "Daftar rumus standar buku paket SMA Indonesia (WAJIB sertakan asal penurunan rumus di formula_origin, variabel lengkap, dan syarat batas di when_to_use)."
      : "Kosongkan array [] karena topik ini bersifat deskriptif/humaniora."
  }
3. "w_tips": 6 kartu strategi taktis Webbel (1 untuk setiap tag: "#Shortcut", "#JembatanKeledai", "#KonsepInti", "#AntiJebakan", "#Analogi", "#Mindset").
   - Untuk kartu "#Shortcut" dan "#AntiJebakan", WAJIB isi "l_way" (cara biasa yang lambat/rawan salah) dan "w_way" (cara cepat/aman khas Webbel).
   - Untuk kartu "#JembatanKeledai", WAJIB isi "mnemonic_story" dan "mnemonic_breakdown" (array of {"code", "meaning"}).
4. "visual_steps": 5-7 tahapan visualisasi konsep/rumus berurutan untuk kanvas interaktif.
5. "videos": 3-4 rekomendasi topik pencarian video pembelajaran YouTube yang relevan.
6. "quizzes": TEPAT ${quizCount} soal HOTS C4–C6 dengan 5 opsi (A–E). Setiap soal WAJIB memiliki "misconception_map" yang menjelaskan mengapa setiap opsi pengecoh salah secara konseptual!

Kembalikan HANYA JSON valid:
{
  "executive_summary": "...",
  "prerequisites": ["Prasyarat konsep 1", "Prasyarat konsep 2"],
  "recommended_learning_path": ["1. ...", "2. ..."],
  "formulas": [
    {
      "name": "Nama Rumus Sesuai Buku Paket SMA Indonesia",
      "latex": "$$...$$",
      "formula_origin": "Penjelasan singkat 1-2 kalimat dari mana rumus ini diturunkan",
      "variables": [{ "symbol": "$x$", "meaning": "Keterangan", "unit": "Satuan SI" }],
      "when_to_use": "Syarat batas & kapan rumus dipakai"
    }
  ],
  "w_tips": [
    {
      "id": "wtip-1",
      "tag": "#Shortcut",
      "time_saved": "⚡ Hemat 3 Menit",
      "hook_title": "Judul Strategi Taktis",
      "explanation": "Penjelasan konsep & cara kerja",
      "l_way": "Langkah panjang cara biasa (L)",
      "w_way": "Langkah taktis cepat (W)",
      "mnemonic_story": "",
      "mnemonic_breakdown": [],
      "condition_note": "Syarat batas penggunaan trik ini"
    }
  ],
  "visual_steps": [
    {
      "step_index": 1,
      "label_pendek": "Label 2-3 kata",
      "title": "Judul Node Visual",
      "description": "Penjelasan singkat node",
      "formula_or_key_label": "Rumus atau kata kunci"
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
        "1": "Jebakan umum: siswa lupa mengonversi satuan / mengabaikan koefisien ...",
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
          errata: groundedDigest.errata_audit_log,
          quiz_count: quizCount
        })
      }
    ],
    env,
    { temperature: 0.25, max_tokens: 6000 }
  );

  return safeParseJSON(content);
}

/* ============================================================================
   6. TIER 1 GUARDRAIL: POST-GENERATION SANITIZER & MINI TUTOR AI (TIER-2)
============================================================================ */
function sanitizeMasterPayload(payload, sourceText) {
  const lockLegalNumerals = (str) => {
    if (typeof str !== "string") return str;
    return str
      .replace(/\bPasal\s+281\b/g, "Pasal 28I")
      .replace(/\bPasal\s+28\s*l\b/g, "Pasal 28I")
      .replace(/(?<![$\\])\b(SO4|CO3|PO4|NO3|NH4|OH|Fe|Cu|Al|Ca|Mg|Na|Cl)\^([23]?[+-])\b/g, (_, ion, charge) => {
        const formattedIon = ion.replace(/(\d+)/g, "_$1");
        return `$\\text{${formattedIon}}^{${charge}}$`; }); };  const deepSanitize = (node) => { if (typeof node === "string") return lockLegalNumerals(node); if (Array.isArray(node)) return node.map(deepSanitize); if (node && typeof node === "object") { const out = {}; for (const [k, v] of Object.entries(node)) { out[k] = deepSanitize(v); } return out; } return node; };  const clean = deepSanitize(payload);  // 1. Selaraskan skema w_tips agar 100\% kompatibel dengan frontend 07-wtips.js const allowedTags = ["#Shortcut", "#JembatanKeledai", "#KonsepInti", "#AntiJebakan", "#Analogi", "#Mindset"]; clean.w_tips = (Array.isArray(clean.w_tips) ? clean.w_tips : []) .filter((t) => t && (t.hook_title \vert{}\vert{} t.title \vert{}\vert{} t.explanation \vert{}\vert{} t.description)) .map((t, idx) => { const rawTag = String(t.tag \vert{}\vert{} "").trim(); const normalizedTag = allowedTags.find((at) => at.toLowerCase() === rawTag.toLowerCase()) \vert{}\vert{} allowedTags[idx \% allowedTags.length]; return { id: String(t.id \vert{}\vert{} `wtip-v4-${idx + 1}`),
        tag: normalizedTag,
        time_saved: String(t.time_saved || "⚡ Hemat Waktu"),
        hook_title: String(t.hook_title || t.title || `Strategi Taktis ${idx + 1}`),
        explanation: String(t.explanation || t.description || ""),
        l_way: String(t.l_way || ""),
        w_way: String(t.w_way || ""),
        mnemonic_story: String(t.mnemonic_story || ""),
        mnemonic_breakdown: Array.isArray(t.mnemonic_breakdown)
          ? t.mnemonic_breakdown
              .filter((m) => m && (m.code || m.meaning))
              .map((m) => ({ code: String(m.code || ""), meaning: String(m.meaning || "") }))
          : [],
        condition_note: String(t.condition_note || "Gunakan sesuai syarat batas konsep pada materi ini.")
      };
    });

  // 2. Selaraskan skema formulas
  clean.formulas = (Array.isArray(clean.formulas) ? clean.formulas : [])
    .filter((f) => f && (f.name || f.latex))
    .map((f, idx) => ({
      name: String(f.name || `Rumus Utama ${idx + 1}`),
      latex: String(f.latex || ""),
      formula_origin: String(f.formula_origin || ""),
      variables: Array.isArray(f.variables)
        ? f.variables.map((v) => ({
            symbol: String(v?.symbol || ""),
            meaning: String(v?.meaning || ""),
            unit: String(v?.unit || "")
          }))
        : [],
      when_to_use: String(f.when_to_use || "")
    }));

  // 3. Pastikan setiap learning_unit memiliki subbab_minigame valid
  const validTypes = [
    "tap_match",
    "true_false_blitz",
    "order_sequence",
    "fill_blank",
    "spot_error",
    "scenario_choice",
    "quick_calc"
  ];

  clean.learning_units = (Array.isArray(clean.learning_units) ? clean.learning_units : []).map((unit, idx) => {
    const mg = unit.subbab_minigame || {};
    if (!validTypes.includes(mg.type) || !mg.payload || typeof mg.payload !== "object") {
      unit.subbab_minigame = {
        type: "true_false_blitz",
        title: `Cek Pemahaman Cepat: ${unit.title || `Sub-Bab ${idx + 1}`}`,
        payload: {
          statements: [
            {
              statement: `Konsep inti pada "${unit.title || `Sub-Bab ${idx + 1}`}" merupakan fondasi untuk menganalisis soal tingkat lanjut.`,
              is_true: true,
              explanation: "Memahami mekanisme dasar mencegah kesalahan langkah pada soal sintesis."
            }
          ]
        }
      };
    }
    return unit;
  });

  // 4. Pastikan visual_steps minimal memiliki 2 tahap agar kanvas interaktif tidak pernah kosong
  if (!Array.isArray(clean.visual_steps) || clean.visual_steps.length < 2) {
    clean.visual_steps = clean.learning_units.slice(0, 6).map((u, idx) => ({
      step_index: idx + 1,
      label_pendek: String(u.title || `Tahap ${idx + 1}`).split(/[:\-–(]/)[0].trim().slice(0, 22),
      title: String(u.title || `Tahap ${idx + 1}`), description: String(u.micronote_callout \vert{}\vert{} u.webbel_narrative_hook?.story_text \vert{}\vert{} "Konsep inti pada tahap pembelajaran ini."), formula_or_key_label: clean.formulas[idx]?.latex \vert{}\vert{} String(u.title \vert{}\vert{} `Konsep ${idx + 1}`)
    }));
  }

  // 5. Normalisasi kuis (5 opsi, integer correct_index 0..4)
  clean.quizzes = (Array.isArray(clean.quizzes) ? clean.quizzes : [])
    .filter((q) => q && q.question_text && Array.isArray(q.options) && q.options.length >= 4)
    .map((q, idx) => {
      const opts = q.options.slice(0, 5).map((o) => String(o || ""));
      while (opts.length < 5) {
        opts.push(`Semua pernyataan lainnya tidak memenuhi syarat (${opts.length + 1})`); } const correctIdx = typeof q.correct_index === "number" && q.correct_index >= 0 && q.correct_index < 5 ? q.correct_index : 0; return { question_number: q.question_number \vert{}\vert{} idx + 1, bloom_level: String(q.bloom_level \vert{}\vert{} "C4").toUpperCase(), unit_ref: String(q.unit_ref \vert{}\vert{} `UNIT-${(idx % Math.max(1, clean.learning_units.length)) + 1}`),
        question_text: String(q.question_text),
        options: opts,
        correct_index: correctIdx,
        step_by_step_solution: String(q.step_by_step_solution || "Pembahasan mengikuti konsep pada materi."),
        misconception_map: q.misconception_map && typeof q.misconception_map === "object" ? q.misconception_map : {}
      };
    });

  return clean;
}

async function handleTutorQuestion(body, env) {
  const question = (body.question || body.message || "").trim();
  const contextSummary = (body.context || "").slice(0, 12000);
  const history = Array.isArray(body.history) ? body.history.slice(-6) : [];

  if (!question) throw new Error("Pertanyaan untuk Webbel Tutor tidak boleh kosong.");

<<<<<<< HEAD
  const { content } = await callTierLLM(
    2,
    [
      {
        role: "system",
        content:
          "Kamu adalah Webbel, mentor belajar SMA Indonesia yang hangat, presisi, dan anti-halusinasi. Jawab pertanyaan siswa dari konsep paling mendasar secara langkah demi langkah menggunakan rumus standar buku paket SMA Indonesia dan KaTeX ($...$ / $$...$$). Kembalikan JSON: { \"reply\": \"...\" }"
      },
      {
        role: "user",
        content: `KONTEKS MATERI:\n${contextSummary}\n\nPERTANYAAN SISWA:\n${question}`
      }
    ],
    env,
    { temperature: 0.2, max_tokens: 2000 }
  );
=======
  const systemPrompt = `Kamu adalah Webbel Mini Tutor AI (ramah, sabar, jelas, standar kurikulum SMA Indonesia).
Jawab pertanyaan siswa berdasarkan konteks materi di bawah ini.
- Gunakan Bahasa Indonesia yang jernih, terstruktur, dan mudah dipahami.
- DILARANG menampilkan tag <think> atau proses berpikir internal.
- Jika memuat rumus matematika/kimia/fisika, gunakan LaTeX standar ($...$ di dalam kalimat dan $$...$$ untuk baris baru). Jangan membungkus rumus dengan tanda backtick (\`).
- Kembalikan HANYA JSON valid: { "reply": "Jawaban lengkap tutor dalam Markdown + KaTeX" }
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)

KONTEKS MATERI BELAJAR:
${contextSummary}`;

  const messages = [{ role: "system", content: systemPrompt }];
  for (const h of history) {
    if (h && (h.role === "user" || h.role === "assistant") && typeof h.content === "string") {
      messages.push({ role: h.role, content: h.content.slice(0, 2000) });
    }
  }
  messages.push({ role: "user", content: question });

  const { content } = await callTierLLM(2, messages, env, { temperature: 0.2, max_tokens: 2000 });

  const cleanedRaw = String(content || "").replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const parsed = safeParseJSON(cleanedRaw);
  const finalReply = (parsed && typeof parsed.reply === "string" && parsed.reply.trim())
    ? parsed.reply.trim()
    : cleanedRaw;

  return finalReply.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}

/* ============================================================================
   7. UTILITAS PARSING JSON & CHUNKING
============================================================================ */
function safeParseJSON(raw) {
  if (!raw) return {};
  if (typeof raw === "object") return raw;
  let cleaned = String(raw)
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch {
        return {};
      }
    }
    return {};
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
   8. MAIN WORKER FETCH HANDLER (GABUNGAN GATEWAY + WEBBEL ENGINE v4.1 + ASSETS)
============================================================================ */
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
      "Content-Type": "application/json; charset=utf-8"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    // Helper otorisasi fleksibel (mendukung LITELLM_MASTER_KEY maupun klien browser Webbel)
    const isAuthorizedRequest = () => {
      const masterKey = (env.LITELLM_MASTER_KEY || "").trim();
      if (!masterKey) return true;
      const authHeader = (request.headers.get("Authorization") || "").trim();
      const queryKey = (url.searchParams.get("key") || "").trim();
      if (authHeader === `Bearer ${masterKey}` || queryKey === masterKey) return true;
      const origin = request.headers.get("Origin") || "";
      const secFetchSite = request.headers.get("Sec-Fetch-Site") || "";
      if (origin === url.origin || secFetchSite === "same-origin") return true;
      return false;
    };

    // 1. Health Check & Provider Status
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
          engine: "Webbel Dual-Architecture Content Engine v4.1",
          tiers: ["Tier-1 Edge Orchestrator", "Tier-2 Grounded & Errata Auditor", "Tier-3 Deep Reasoning"]
        }),
        { status: 200, headers: corsHeaders }
      );
    }

    // 1B. Endpoint Passive Health Check (0 Token - membaca catatan trafik asli)
    if (url.pathname === "/status" && request.method === "GET") {
      if (!isAuthorizedRequest()) {
        return new Response(
          JSON.stringify({ error: "Akses ditolak. Tambahkan ?key=MASTER_KEY_KAMU di ujung URL." }),
          { status: 401, headers: corsHeaders }
        );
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
          const sisaDetik = Math.ceil((record.cooldownUntil - now) / 1000);
          providersReport[providerName] = {
            status: `COOLDOWN (coba lagi dalam ${sisaDetik} detik)`,
            model_terakhir: record.lastModel,
            terakhir_dicek: record.lastCheckedAt,
            alasan: record.lastError,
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
      if (!isAuthorizedRequest()) {
        return new Response(
          JSON.stringify({ error: "Akses ditolak. Tambahkan ?key=MASTER_KEY_KAMU di ujung URL." }),
          { status: 401, headers: corsHeaders }
        );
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
              const modelsCheck = await checkModelsEndpoint(item.provider, apiKey, env, 12000);
              const latencyMs = Date.now() - start;

              if (modelsCheck.supported) {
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

            // Mode ping ATAU fallback otomatis jika provider tidak punya endpoint /models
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
              15000,
              true
            );
            const latencyMs = Date.now() - start;

            if (!result.ok) {
              recordProviderHealth(item.provider, item.model, false, latencyMs, result.error);
              return {
                status: "GAGAL",
<<<<<<< HEAD
                metode: "Micro-Ping (max_tokens: 5)",
=======
                metode:
                  mode === "models"
                    ? "Fallback Micro-Ping (max_tokens: 5)"
                    : "Micro-Ping (max_tokens: 5)",
                estimasi_token: "~2-6 token",
>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
                latency_ms: latencyMs,
                provider: item.provider,
                model: item.model,
                alasan: result.error
              };
            }

            recordProviderHealth(item.provider, result.resolvedModel || item.model, true, latencyMs);
            return {
              status: "NYALA",
              metode:
                mode === "models"
                  ? "Fallback Micro-Ping (max_tokens: 5)"
                  : "Micro-Ping (max_tokens: 5)",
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
              estimasi_token: 0,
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
            mode_pengecekan:
              mode === "models"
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
      if (!isAuthorizedRequest()) {
        return new Response(JSON.stringify({ error: { message: "Master Key tidak valid." } }), {
          status: 401,
          headers: corsHeaders
        });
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

<<<<<<< HEAD
    // 2A. Endpoint Utama Webbel Dual-Architecture Content Engine v4.1 (/api/generate)
    if (request.method === "POST" && (url.pathname === "/api/generate" || url.pathname === "/generate" || url.pathname === "/")) {
=======
    // 2A. Endpoint Utama Webbel Dual-Architecture Content Engine v4.0 (/api/generate)
    if (request.method === "POST" && (url.pathname === "/api/generate" || url.pathname === "/generate")) {
      if (!isAuthorizedRequest()) {
        return new Response(JSON.stringify({ error: true, message: "Akses tidak diizinkan." }), {
          status: 401,
          headers: corsHeaders
        });
      }

>>>>>>> a0f3bd0 (Update workspace UI, payload normalizer, and learning pipeline)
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
      if (!isAuthorizedRequest()) {
        return new Response(JSON.stringify({ error: true, message: "Akses tidak diizinkan." }), {
          status: 401,
          headers: corsHeaders
        });
      }

      try {
        const body = await request.json();
        const reply = await handleTutorQuestion(body, env);
        return new Response(JSON.stringify({ answer: reply, reply }), {
          status: 200,
          headers: corsHeaders
        });
      } catch (err) {
        return new Response(
          JSON.stringify({ error: true, message: err.message || "Mini Tutor AI sedang sibuk." }),
          { status: 500, headers: corsHeaders }
        );
      }
    }

    // 3. Sajikan tampilan website (index.html, CSS, dan 19 modul JS)
    return env.ASSETS.fetch(request);
  }
};
