/**
 * Multi-Provider AI Gateway (Cloudflare Worker)
 * Full update dengan 25 provider & metadata context window (referensi: tokengratis.id)
 *
 * Catatan:
 * - comfy.icu adalah API workflow ComfyUI (image/video generation), bukan endpoint LLM chat/completions.
 * - Cloudflare Workers AI membutuhkan CLOUDFLARE_API_KEY dan CLOUDFLARE_ACCOUNT_ID.
 * - Provider gateway dinamis (gonkabroker, agnes, cline, perch, runcrate) mendukung override URL via env *_BASE_URL.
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
  grok: {
    url: "https://api.x.ai/v1/chat/completions",
    keyEnv: "GROK_API_KEY",
    maxContext: 131072
  },
  cloudflare: {
    // URL dibangun dinamis menggunakan env.CLOUDFLARE_ACCOUNT_ID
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
    keyEnv: "OVHCLOUD_API_KEY",
    maxContext: 262144
  },
  aionlabs: {
    url: "https://api.aionlabs.ai/v1/chat/completions",
    keyEnv: "AIONLABS_API_KEY",
    maxContext: 128000
  },
  agnes: {
    url: "https://api.agnes-ai.com/v1/chat/completions",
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
    url: "https://api.cline.bot/v1/chat/completions",
    urlEnv: "CLINE_BASE_URL",
    keyEnv: "CLINE_API_KEY",
    maxContext: 256000
  },
  gonkabroker: {
    url: "https://api.gonka.ai/v1/chat/completions",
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
  perch: {
    url: "https://api.perch.ai/v1/chat/completions",
    urlEnv: "PERCH_BASE_URL",
    keyEnv: "PERCH_API_KEY",
    maxContext: 128000
  },
  openai: {
    url: "https://api.openai.com/v1/chat/completions",
    keyEnv: "OPENAI_API_KEY",
    maxContext: 1048576
  },
  runcrate: {
    url: "https://api.runcrate.com/v1/chat/completions",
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

  // Tier 2: Seimbang antara kecepatan & kecerdasan (penulisan, ringkasan, coding harian)
  "tier-menengah": [
    { provider: "gemini", model: "gemini-3.5-flash-lite", maxContext: 1048576 },
    { provider: "cohere", model: "command-a-03-2025", maxContext: 256000 },
    { provider: "mistral", model: "mistral-medium-latest", maxContext: 256000 },
    { provider: "nvidia_nim", model: "minimaxai/minimax-m3.1-flash", maxContext: 1048576 },
    { provider: "ovhcloud", model: "Qwen2.5-Coder-32B-Instruct", maxContext: 262144 },
    { provider: "arliai", model: "Mistral-Nemo-12B-Instruct-2407", maxContext: 131072 },
    { provider: "opencode", model: "glm-4.7-free", maxContext: 200000 },
    { provider: "runcrate", model: "qwen/qwen3-32b", maxContext: 1048576 },
    { provider: "agnes", model: "agnes-chat", maxContext: 256000 },
    { provider: "perch", model: "perch-chat", maxContext: 128000 }
  ],

  // Tier 3: Model flagship 70B-671B+, penalaran mendalam (reasoning), matematika & kode kompleks
  "tier-kompleks": [
    { provider: "gemini", model: "gemini-3.8-flash", maxContext: 1048576 },
    { provider: "nvidia_nim", model: "deepseek-ai/deepseek-r1", maxContext: 131072 },
    { provider: "deepinfra", model: "deepseek-ai/DeepSeek-V3", maxContext: 131072 },
    { provider: "chutes", model: "deepseek-ai/DeepSeek-R1", maxContext: 131072 },
    { provider: "ollama", model: "deepseek-v3.1:671b", maxContext: 1048576 },
    { provider: "openai", model: "gpt-4.1", maxContext: 1048576 },
    { provider: "grok", model: "grok-3", maxContext: 131072 },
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
          charCount += 3000; // estimasi overhead token gambar
        }
      }
    }
  }
  return Math.ceil(charCount / 3.5) + maxOutputTokens;
}

// Cek apakah secret API key valid (serta Account ID khusus Cloudflare)
function isProviderConfigured(providerName, env) {
  const prov = PROVIDERS[providerName];
  if (!prov) return false;

  const key = (env[prov.keyEnv] || "").trim();
  if (!key || key.length <= 5 || key.includes("isi_")) return false;

  if (providerName === "cloudflare") {
    const accountId = (env[prov.accountEnv] || "").trim();
    if (!accountId || accountId.length <= 5 || accountId.includes("isi_")) return false;
  }

  return true;
}

// Bangun endpoint URL final (mendukung Cloudflare Account ID & env *_BASE_URL override)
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

// Resolusi model dinamis untuk provider yang rotasi modelnya berubah-ubah (misal Gonka Broker /v1/models)
async function resolveDynamicModel(chatEndpoint, defaultModel, apiKey, timeoutMs) {
  if (defaultModel !== "auto") return defaultModel;
  try {
    const modelsUrl = chatEndpoint.replace(/\/chat\/completions\/?$/, "/models");
    const res = await fetch(modelsUrl, {
      method: "GET",
      headers: { "Authorization": `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(Math.min(timeoutMs, 8000))
    });
    if (!res.ok) return defaultModel;
    const json = await res.json();
    const list = Array.isArray(json?.data) ? json.data : [];
    if (list.length > 0 && list[0]?.id) {
      return list[0].id;
    }
  } catch {
    // Fallback ke defaultModel jika endpoint /models gagal
  }
  return defaultModel;
}

// Handler Gemini Developer API (Jalur Gratis Tanpa Billing)
async function callGeminiFreeApi(model, apiKey, upstreamPayload, timeoutMs) {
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

  const text = (data?.candidates?.[0]?.content?.parts || [])
    .filter((p) => !p.thought)
    .map((p) => p.text || "")
    .join("");

  if (!text.trim()) {
    return { ok: false, error: "Output Gemini kosong" };
  }

  return {
    ok: true,
    resolvedModel: model,
    data: {
      choices: [{ message: { role: "assistant", content: text } }]
    }
  };
}

// Handler terpadu untuk semua provider OpenAI-compatible & Gemini
async function executeProviderRequest(providerName, model, apiKey, env, upstreamPayload, timeoutMs) {
  if (providerName === "gemini") {
    return callGeminiFreeApi(model, apiKey, upstreamPayload, timeoutMs);
  }

  const endpoint = resolveProviderUrl(providerName, env);
  if (!endpoint) {
    return { ok: false, error: `Endpoint URL untuk ${providerName} belum terkonfigurasi` };
  }

  const targetModel = await resolveDynamicModel(endpoint, model, apiKey, timeoutMs);

  const headers = {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${apiKey}`
  };

  // Header atribusi opsional yang direkomendasikan OpenRouter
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

  const content =
    data?.choices?.[0]?.message?.content ||
    data?.choices?.[0]?.message?.reasoning_content ||
    "";
  if (!content.trim()) {
    return { ok: false, error: "Output kosong" };
  }

  return { ok: true, resolvedModel: targetModel, data };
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

    // 1B. Endpoint Diagnostik: Cek semua API Key & Model secara serentak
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

      const seen = new Set();
      const targets = [];
      for (const [tier, models] of Object.entries(TIER_MODELS)) {
        for (const item of models) {
          const id = `${item.provider}:${item.model}`;
          if (!seen.has(id)) {
            seen.add(id);
            targets.push({
              tier,
              provider: item.provider,
              model: item.model,
              maxContext: item.maxContext || PROVIDERS[item.provider]?.maxContext || 128000
            });
          }
        }
      }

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
              tier: item.tier,
              provider: item.provider,
              model: item.model,
              max_context: item.maxContext
            };
          }

          const apiKey = env[prov.keyEnv].trim();
          const start = Date.now();
          try {
            const result = await executeProviderRequest(
              item.provider,
              item.model,
              apiKey,
              env,
              {
                messages: [{ role: "user", content: "Balas 1 kata: OK" }],
                max_tokens: 64,
                temperature: 0.1
              },
              30000
            );

            const latencyMs = Date.now() - start;
            if (!result.ok) {
              return {
                status: "GAGAL",
                latency_ms: latencyMs,
                tier: item.tier,
                provider: item.provider,
                model: item.model,
                max_context: item.maxContext,
                alasan: result.error
              };
            }

            return {
              status: "NYALA",
              latency_ms: latencyMs,
              tier: item.tier,
              provider: item.provider,
              model: result.resolvedModel || item.model,
              max_context: item.maxContext
            };
          } catch (err) {
            return {
              status: "GAGAL",
              latency_ms: Date.now() - start,
              tier: item.tier,
              provider: item.provider,
              model: item.model,
              max_context: item.maxContext,
              alasan: err.message
            };
          }
        })
      );

      const nyala = results.filter((r) => r.status === "NYALA").length;
      const gagal = results.filter((r) => r.status === "GAGAL").length;
      const skip = results.filter((r) => r.status.startsWith("SKIP")).length;

      return new Response(
        JSON.stringify({ ringkasan: { nyala, gagal, skip, total: results.length }, hasil: results }, null, 2),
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

      // Context-Aware Routing: Prioritaskan model dengan maxContext yang mencukupi ukuran prompt
      const requiredTokens = estimateRequiredTokens(body.messages, body.max_tokens ?? 8192);
      const contextFitCandidates = activeCandidates.filter((item) => {
        const limit = item.maxContext || PROVIDERS[item.provider]?.maxContext || 128000;
        return limit >= requiredTokens;
      });

      if (contextFitCandidates.length > 0) {
        activeCandidates = contextFitCandidates;
      } else {
        // Jika prompt sangat panjang (> limit normal), urutkan dari context window terbesar (1M token dulu)
        activeCandidates.sort((a, b) => {
          const ctxA = a.maxContext || PROVIDERS[a.provider]?.maxContext || 128000;
          const ctxB = b.maxContext || PROVIDERS[b.provider]?.maxContext || 128000;
          return ctxB - ctxA;
        });
      }

      let lastError = "Semua model pada tier ini gagal merespons.";
      for (const candidate of activeCandidates) {
        const prov = PROVIDERS[candidate.provider];
        const apiKey = env[prov.keyEnv].trim();
        const contextLimit = candidate.maxContext || prov.maxContext || 128000;

        const upstreamPayload = {
          messages: body.messages,
          temperature: body.temperature ?? 0.25,
          max_tokens: body.max_tokens ?? 8192
        };
        if (body.response_format) {
          upstreamPayload.response_format = body.response_format;
        }

        try {
          const result = await executeProviderRequest(
            candidate.provider,
            candidate.model,
            apiKey,
            env,
            upstreamPayload,
            40000
          );

          if (!result.ok) {
            lastError = `[${candidate.provider}/${candidate.model}] ${result.error}`;
            continue;
          }

          return new Response(JSON.stringify(result.data), {
            status: 200,
            headers: {
              ...corsHeaders,
              "X-Gateway-Provider": candidate.provider,
              "X-Gateway-Model": result.resolvedModel || candidate.model,
              "X-Gateway-Tier": requestedTier,
              "X-Gateway-Context-Limit": String(contextLimit)
            }
          });
        } catch (err) {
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
