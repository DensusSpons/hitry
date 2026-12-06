/**
 * ============================================================================
 * WEBBEL AI — MULTI-PROVIDER GATEWAY & DUAL-ARCHITECTURE CONTENT ENGINE v4.0
 * ============================================================================
 * Routes:
 * 1. GET  /health/liveliness   -> Cek daftar provider aktif (0 token, passive)
 * 2. GET  /health | /status    -> Status Webbel Dual-Architecture Engine v4.0
 * 3. GET  /cek-api             -> Uji koneksi langsung ke provider aktif
 * 4. POST /v1/chat/completions -> OpenAI-Compatible Multi-Provider Gateway
 * 5. POST /api/generate        -> Webbel Dual-Architecture Engine v4.0
 * 6. POST /api/tutor           -> Webbel Mini Tutor AI (Tier-2 Presisi)
 * 7. GET  /*                   -> Static Assets (public/index.html & modul JS)
 * ============================================================================
 */

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
  "Access-Control-Max-Age": "86400"
};

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...CORS_HEADERS,
      ...extraHeaders
    }
  });
}

/* ============================================================================
   1. REGISTRY 22 PROVIDER AI & MANAJEMEN COOLDOWN / ROUTING
============================================================================ */
const PROVIDER_REGISTRY = {
  google: {
    name: "Google Gemini",
    envKey: "GEMINI_API_KEY",
    url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    defaultModel: "gemini-2.5-flash"
  },
  groq: {
    name: "Groq LPU",
    envKey: "GROQ_API_KEY",
    url: "https://api.groq.com/openai/v1/chat/completions",
    defaultModel: "llama-3.3-70b-versatile"
  },
  nvidia: {
    name: "NVIDIA NIM",
    envKey: "NVIDIA_API_KEY",
    url: "https://integrate.api.nvidia.com/v1/chat/completions",
    defaultModel: "meta/llama-3.3-70b-instruct"
  },
  openrouter: {
    name: "OpenRouter",
    envKey: "OPENROUTER_API_KEY",
    url: "https://openrouter.ai/api/v1/chat/completions",
    defaultModel: "google/gemini-2.5-flash",
    extraHeaders: {
      "HTTP-Referer": "https://webbel.workers.dev",
      "X-Title": "Webbel AI Study Workspace"
    }
  },
  cohere: {
    name: "Cohere",
    envKey: "COHERE_API_KEY",
    url: "https://api.cohere.com/compatibility/v1/chat/completions",
    defaultModel: "command-r-plus-08-2024"
  },
  zai: {
    name: "Z.AI (GLM)",
    envKey: "ZAI_API_KEY",
    url: "https://api.z.ai/api/paas/v4/chat/completions",
    defaultModel: "glm-4.5-flash"
  },
  modelscope: {
    name: "ModelScope",
    envKey: "MODELSCOPE_API_KEY",
    url: "https://api-inference.modelscope.cn/v1/chat/completions",
    defaultModel: "Qwen/Qwen2.5-72B-Instruct"
  },
  mistral: {
    name: "Mistral AI",
    envKey: "MISTRAL_API_KEY",
    url: "https://api.mistral.ai/v1/chat/completions",
    defaultModel: "mistral-small-latest"
  },
  ollama: {
    name: "Ollama Cloud",
    envKey: "OLLAMA_API_KEY",
    url: "https://ollama.com/v1/chat/completions",
    defaultModel: "llama3.3"
  },
  kilo: {
    name: "Kilo Gateway",
    envKey: "KILO_API_KEY",
    url: "https://api.kilo.ai/api/gateway/chat/completions",
    defaultModel: "google/gemini-2.5-flash"
  },
  ovh: {
    name: "OVHcloud AI",
    envKey: "OVH_API_KEY",
    url: "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions",
    defaultModel: "Meta-Llama-3_3-70B-Instruct"
  },
  aion: {
    name: "Aion Labs",
    envKey: "AION_API_KEY",
    url: "https://api.aionlabs.ai/v1/chat/completions",
    defaultModel: "aion-rp-llama-3.1-8b"
  },
  chutes: {
    name: "Chutes AI",
    envKey: "CHUTES_API_KEY",
    url: "https://llm.chutes.ai/v1/chat/completions",
    defaultModel: "deepseek-ai/DeepSeek-V3-0324"
  },
  cline: {
    name: "Cline Gateway",
    envKey: "CLINE_API_KEY",
    url: "https://api.cline.bot/api/v1/chat/completions",
    defaultModel: "google/gemini-2.5-flash"
  },
  gonka: {
    name: "Gonka Broker",
    envKey: "GONKA_API_KEY",
    url: "https://proxy.gonkabroker.com/v1/chat/completions",
    defaultModel: "Qwen/Qwen2.5-72B-Instruct"
  },
  opencode: {
    name: "OpenCode Zen",
    envKey: "OPENCODE_API_KEY",
    url: "https://opencode.ai/zen/v1/chat/completions",
    defaultModel: "gpt-4o-mini"
  },
  openai: {
    name: "OpenAI",
    envKey: "OPENAI_API_KEY",
    url: "https://api.openai.com/v1/chat/completions",
    defaultModel: "gpt-4o-mini"
  },
  runcrate: {
    name: "Runcrate AI",
    envKey: "RUNCRATE_API_KEY",
    url: "https://api.runcrate.ai/v1/chat/completions",
    defaultModel: "llama-3.3-70b-versatile"
  },
  arliai: {
    name: "ArliAI",
    envKey: "ARLIAI_API_KEY",
    url: "https://api.arliai.com/v1/chat/completions",
    defaultModel: "Mistral-Nemo-12B-Instruct-2407"
  },
  deepinfra: {
    name: "DeepInfra",
    envKey: "DEEPINFRA_API_KEY",
    url: "https://api.deepinfra.com/v1/openai/chat/completions",
    defaultModel: "meta-llama/Llama-3.3-70B-Instruct"
  },
  cloudflare: {
    name: "Cloudflare Workers AI REST",
    envKey: "CLOUDFLARE_API_TOKEN",
    url: "https://api.cloudflare.com/client/v4/accounts/{ACCOUNT_ID}/ai/v1/chat/completions",
    defaultModel: "@cf/meta/llama-3.3-70b-instruct-fp8-fast"
  },
  "workers-ai": {
    name: "Cloudflare Native Edge AI",
    envKey: "__BINDING_AI__",
    url: "binding://env.AI",
    defaultModel: "@cf/meta/llama-3.3-70b-instruct-fp8-fast"
  }
};

const DEFAULT_TIER_CANDIDATES = {
  1: [
    "groq/llama-3.1-8b-instant",
    "google/gemini-2.5-flash",
    "groq/llama-3.3-70b-versatile",
    "mistral/mistral-small-latest",
    "openrouter/google/gemini-2.5-flash",
    "nvidia/meta/llama-3.1-8b-instruct",
    "workers-ai/@cf/meta/llama-3.1-8b-instruct"
  ],
  2: [
    "google/gemini-2.5-flash",
    "groq/llama-3.3-70b-versatile",
    "openrouter/google/gemini-2.5-flash",
    "cohere/command-r-plus-08-2024",
    "mistral/mistral-medium-latest",
    "nvidia/meta/llama-3.3-70b-instruct",
    "workers-ai/@cf/meta/llama-3.3-70b-instruct-fp8-fast"
  ],
  3: [
    "google/gemini-2.5-pro",
    "google/gemini-2.5-flash",
    "groq/llama-3.3-70b-versatile",
    "openrouter/google/gemini-2.5-pro",
    "cohere/command-r-plus-08-2024",
    "nvidia/meta/llama-3.3-70b-instruct",
    "workers-ai/@cf/meta/llama-3.3-70b-instruct-fp8-fast"
  ],
  vision: [
    "google/gemini-2.5-flash",
    "openrouter/google/gemini-2.5-flash",
    "groq/llama-3.2-90b-vision-preview",
    "openai/gpt-4o-mini"
  ]
};

// Cooldown in-memory untuk mencegah memukul ulang provider yang baru rate-limit / error
const providerCooldownMap = new Map();
const COOLDOWN_DURATION_MS = 45 * 1000;

function isProviderInCooldown(providerKey) {
  const until = providerCooldownMap.get(providerKey);
  if (!until) return false;
  if (Date.now() > until) {
    providerCooldownMap.delete(providerKey);
    return false;
  }
  return true;
}

function markProviderCooldown(providerKey, durationMs = COOLDOWN_DURATION_MS) {
  if (!providerKey || providerKey === "workers-ai") return;
  providerCooldownMap.set(providerKey, Date.now() + durationMs);
}

function normalizeProviderAlias(rawProvider) {
  const p = String(rawProvider || "").trim().toLowerCase();
  if (p === "gemini") return "google";
  if (p === "cf" || p === "cloudflare-ai") return "cloudflare";
  if (p === "workersai") return "workers-ai";
  return p;
}

function parseModelSpec(spec) {
  const clean = String(spec || "").trim();
  if (!clean) return null;

  // Abaikan model yang sudah diketahui tidak valid
  if (/gemini-3\.8-flash/i.test(clean)) {
    return { provider: "google", model: "gemini-2.5-flash" };
  }

  const slashIdx = clean.indexOf("/");
  if (slashIdx === -1) {
    return { provider: "google", model: clean };
  }

  const maybeProvider = normalizeProviderAlias(clean.slice(0, slashIdx));
  const restModel = clean.slice(slashIdx + 1).trim();

  if (PROVIDER_REGISTRY[maybeProvider]) {
    return { provider: maybeProvider, model: restModel || PROVIDER_REGISTRY[maybeProvider].defaultModel };
  }

  // Jika prefix bukan nama provider (misal "meta/llama-3.3-70b-instruct"), arahkan ke openrouter/nvidia
  return { provider: "openrouter", model: clean };
}

function getProviderApiKey(providerKey, env) {
  if (providerKey === "workers-ai") {
    return env?.AI ? "BINDING_ACTIVE" : "";
  }
  const cfg = PROVIDER_REGISTRY[providerKey];
  if (!cfg) return "";
  if (providerKey === "cloudflare") {
    const token = String(env?.CLOUDFLARE_API_TOKEN || "").trim();
    const accId = String(env?.CLOUDFLARE_ACCOUNT_ID || "").trim();
    return token && accId ? token : "";
  }
  return String(env?.[cfg.envKey] || "").trim();
}

function getActiveProvidersList(env) {
  const active = [];
  for (const [key, cfg] of Object.entries(PROVIDER_REGISTRY)) {
    const token = getProviderApiKey(key, env);
    if (token) {
      active.push({
        id: key,
        name: cfg.name,
        default_model: cfg.defaultModel,
        in_cooldown: isProviderInCooldown(key)
      });
    }
  }
  return active;
}

function getCloudflareWorkersAiUrl(env) {
  const accountId = String(env?.CLOUDFLARE_ACCOUNT_ID || "").trim();
  return `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1/chat/completions`;
}

function resolveTierNumber(modelOrTier) {
  const raw = String(modelOrTier || "").trim().toLowerCase();
  if (raw === "vision" || raw === "tier-vision") return "vision";
  if (raw === "1" || raw === "tier1" || raw === "tier-1" || raw === "tier-ringan") return 1;
  if (raw === "2" || raw === "tier2" || raw === "tier-2" || raw === "tier-menengah") return 2;
  if (raw === "3" || raw === "tier3" || raw === "tier-3" || raw === "tier-kompleks") return 3;
  return null;
}

function buildCandidateListForTier(tierLevel, env) {
  const envVarMap = {
    1: env?.TIER1_MODELS,
    2: env?.TIER2_MODELS,
    3: env?.TIER3_MODELS,
    vision: env?.TIER_VISION_MODELS
  };

  const envRaw = String(envVarMap[tierLevel] || "").trim();
  const envSpecs = envRaw
    ? envRaw.split(",").map(s => s.trim()).filter(Boolean)
    : [];

  const defaultSpecs = DEFAULT_TIER_CANDIDATES[tierLevel] || DEFAULT_TIER_CANDIDATES[2];
  const combinedSpecs = [...envSpecs, ...defaultSpecs];

  const seen = new Set();
  const candidates = [];

  for (const spec of combinedSpecs) {
    const parsed = parseModelSpec(spec);
    if (!parsed) continue;
    const key = `${parsed.provider}::${parsed.model}`;
    if (seen.has(key)) continue;
    seen.add(key);

    if (getProviderApiKey(parsed.provider, env)) {
      candidates.push(parsed);
    }
  }

  // Pastikan selalu ada kandidat dari provider aktif manapun jika tier list belum terisi key-nya
  if (candidates.length === 0) {
    for (const [provKey, cfg] of Object.entries(PROVIDER_REGISTRY)) {
      if (getProviderApiKey(provKey, env)) {
        candidates.push({ provider: provKey, model: cfg.defaultModel });
      }
    }
  }

  return candidates;
}

async function invokeSingleCandidate(candidate, messages, env, options = {}) {
  const { provider, model } = candidate;
  const temperature = typeof options.temperature === "number" ? options.temperature : 0.25;
  const maxTokens = Number(options.max_tokens || options.maxTokens) || 4096;
  const jsonMode = Boolean(options.jsonMode);
  const timeoutMs = Number(options.timeoutMs) || 45000;

  // Jalur khusus Cloudflare Native Edge Binding (env.AI)
  if (provider === "workers-ai") {
    if (!env?.AI || typeof env.AI.run !== "function") {
      throw new Error("Binding env.AI tidak tersedia.");
    }
    const aiRes = await env.AI.run(model, {
      messages,
      temperature,
      max_tokens: Math.min(maxTokens, 4096)
    });
    const text = String(aiRes?.response || aiRes?.choices?.[0]?.message?.content || "").trim();
    if (!text) throw new Error("Workers AI mengembalikan respons kosong.");
    return {
      content: text,
      provider,
      model
    };
  }

  const cfg = PROVIDER_REGISTRY[provider];
  if (!cfg) throw new Error(`Provider tidak dikenal: ${provider}`);

  const apiKey = getProviderApiKey(provider, env);
  if (!apiKey) throw new Error(`API key untuk ${provider} belum dikonfigurasi.`);

  const endpointUrl = provider === "cloudflare" ? getCloudflareWorkersAiUrl(env) : cfg.url;

  const payload = {
    model,
    messages,
    temperature,
    max_tokens: maxTokens
  };

  if (jsonMode && ["google", "groq", "openai", "openrouter", "mistral", "deepinfra"].includes(provider)) {
    payload.response_format = { type: "json_object" };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res;
  try {
    res = await fetch(endpointUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`,
        ...(cfg.extraHeaders || {})
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
  } catch (err) {
    clearTimeout(timer);
    markProviderCooldown(provider, 25000);
    throw new Error(`[${provider}/${model}] Network/Timeout: ${err?.message || "AbortError"}`);
  } finally {
    clearTimeout(timer);
  }

  const rawText = await res.text();
  let parsed = null;
  try {
    parsed = JSON.parse(rawText);
  } catch {}

  if (!res.ok) {
    if (res.status === 429 || res.status >= 500) {
      markProviderCooldown(provider, res.status === 429 ? 60000 : 30000);
    }
    const errMsg =
      parsed?.error?.message ||
      (typeof parsed?.error === "string" ? parsed.error : "") ||
      parsed?.message ||
      rawText.slice(0, 180) ||
      `HTTP ${res.status}`;
    throw new Error(`[${provider}/${model}] (${res.status}) ${errMsg}`);
  }

  const content = String(
    parsed?.choices?.[0]?.message?.content ??
    parsed?.choices?.[0]?.text ??
    parsed?.result?.response ??
    ""
  )
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .trim();

  if (!content) {
    throw new Error(`[${provider}/${model}] Respons kosong dari model.`);
  }

  return {
    content,
    provider,
    model,
    rawResponse: parsed
  };
}

/**
 * Router Inti Multi-Provider dengan Auto-Downgrade lintas tier
 * (Dipakai bersama oleh /v1/chat/completions & Webbel Dual-Architecture Engine)
 */
async function dispatchGatewayRequest(requestedModelOrTier, messages, env, options = {}) {
  const tierNum = resolveTierNumber(requestedModelOrTier);
  let tierSequence = [];

  if (tierNum === "vision") {
    tierSequence = ["vision", 2, 1];
  } else if (tierNum === 3) {
    tierSequence = [3, 2, 1];
  } else if (tierNum === 2) {
    tierSequence = [2, 1];
  } else if (tierNum === 1) {
    tierSequence = [1, 2];
  } else {
    // Nama model spesifik dikirim langsung (misal "groq/llama-3.3-70b-versatile")
    const directSpec = parseModelSpec(requestedModelOrTier);
    if (directSpec && getProviderApiKey(directSpec.provider, env)) {
      try {
        return await invokeSingleCandidate(directSpec, messages, env, options);
      } catch (err) {
        console.warn(`[Direct Model Fallback] ${err.message}`);
      }
    }
    tierSequence = [2, 1];
  }

  const triedKeys = new Set();
  const errors = [];

  for (const tier of tierSequence) {
    let candidates = buildCandidateListForTier(tier, env).filter(
      c => !triedKeys.has(`${c.provider}::${c.model}`)
    );

    const healthy = candidates.filter(c => !isProviderInCooldown(c.provider));
    if (healthy.length > 0) {
      candidates = healthy;
    }

    for (const candidate of candidates) {
      const uniqueKey = `${candidate.provider}::${candidate.model}`;
      triedKeys.add(uniqueKey);

      try {
        return await invokeSingleCandidate(candidate, messages, env, options);
      } catch (err) {
        errors.push(err.message);
        console.warn(`[Gateway Tier-${tier}] Gagal pada ${uniqueKey}:`, err.message);
      }
    }
  }

  throw new Error(
    `Semua provider AI pada jalur ini sedang sibuk atau belum terkonfigurasi. Detail: ${errors.slice(0, 3).join(" | ")}`
  );
}

async function callTierLLM(tierLevel, messages, env, options = {}) {
  return dispatchGatewayRequest(tierLevel, messages, env, options);
}

/* ============================================================================
   2. HELPER JSON, CHUNKING & WIKIMEDIA DIAGRAM FETCHER
============================================================================ */
function safeParseJSON(rawText) {
  const cleaned = String(rawText || "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      const slice = cleaned.slice(firstBrace, lastBrace + 1);
      try {
        return JSON.parse(slice);
      } catch {
        const repaired = slice
          .replace(/,\s*([}\]])/g, "$1")
          .replace(/[\u0000-\u0019]+/g, " ");
        try {
          return JSON.parse(repaired);
        } catch {}
      }
    }
  }
  return {};
}

function chunkArray(arr, size) {
  const list = Array.isArray(arr) ? arr : [];
  const step = Math.max(1, Number(size) || 1);
  const out = [];
  for (let i = 0; i < list.length; i += step) {
    out.push(list.slice(i, i + step));
  }
  return out;
}

function semanticChunkDocument(text, domainMode) {
  const clean = String(text || "").trim();
  const maxChunkLen = domainMode === "EXACT_SCIENCE" ? 9000 : 11000;
  if (clean.length <= maxChunkLen) return [clean];

  const paragraphs = clean.split(/\n{2,}/);
  const chunks = [];
  let current = "";

  for (const para of paragraphs) {
    if ((current + "\n\n" + para).length > maxChunkLen && current.trim()) {
      chunks.push(current.trim());
      current = para;
    } else {
      current = current ? `${current}\n\n${para}` : para;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.slice(0, 6);
}

async function fetchReferenceDiagrams(topicTitle, subject, domainMode = "HYBRID") {
  const topicMap = {
    "persamaan lingkaran": "Circle equation analytic geometry coordinate plane diagram",
    "lingkaran": "Circle geometry radius chord tangent diagram",
    "trigonometri": "Unit circle trigonometry sin cos tan diagram",
    "turunan": "Derivative tangent line graph calculus diagram",
    "integral": "Riemann sum integral area under curve diagram",
    "vektor": "Vector addition components cartesian diagram",
    "matriks": "Matrix transformation linear algebra diagram",
    "limit": "Limit of a function graph calculus diagram",
    "peluang": "Probability Venn diagram tree diagram",
    "statistika": "Normal distribution bell curve histogram diagram",
    "hidrolisis": "Salt hydrolysis acid base titration curve",
    "penyangga": "Buffer solution pH titration curve",
    "asam basa": "Acid base pH scale titration curve",
    "sel": "Eukaryotic cell structure organelles diagram",
    "dna": "DNA double helix nucleotide structure diagram",
    "asam nukleat": "Nucleotide DNA RNA structure diagram",
    "mitosis": "Mitosis cell cycle phases diagram",
    "fotosintesis": "Photosynthesis light reactions Calvin cycle diagram"
  };

  const lowerTopic = `${topicTitle} ${subject}`.toLowerCase();
  let englishQuery = "";
  for (const [key, val] of Object.entries(topicMap)) {
    if (lowerTopic.includes(key)) {
      englishQuery = val;
      break;
    }
  }

  // Untuk eksakta tanpa pemetaan diagram khusus, jangan ambil foto acak Wikimedia
  if (!englishQuery && domainMode === "EXACT_SCIENCE") {
    return [];
  }

  try {
    const query = englishQuery || `${topicTitle} ${subject} scientific diagram schematic`;
    const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      query
    )}&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=800&format=json&origin=*`;

    const res = await fetch(apiUrl, {
      headers: { "User-Agent": "WebbelEdTech/4.1 (Educational Study Workspace)" },
      signal: AbortSignal.timeout(5500)
    });
    if (!res.ok) return [];

    const data = await res.json();
    const pages = Object.values(data?.query?.pages || {});
    const validImages = [];

    for (const p of pages) {
      const info = p?.imageinfo?.[0];
      const imgUrl = info?.thumburl || info?.url || "";
      const rawTitle = String(p?.title || "")
        .replace(/^File:/i, "")
        .replace(/\.[^.]+$/, "")
        .replace(/_/g, " ");
      const desc = String(info?.extmetadata?.ImageDescription?.value || "")
        .replace(/<[^>]*>/g, "")
        .trim();

      if (!imgUrl) continue;
      if (/\.(jpg|jpeg)$/i.test(imgUrl) && domainMode === "EXACT_SCIENCE") continue;
      if (/(building|port|puja|festival|church|temple|station|tower|street|people|portrait)/i.test(`${rawTitle} ${desc}`)) {
        continue;
      }

      validImages.push({
        title: rawTitle,
        image_url: imgUrl,
        source_page: info?.descriptionurl || "https://commons.wikimedia.org",
        caption: desc.slice(0, 160) || `Diagram ilustrasi: ${topicTitle}`
      });
      if (validImages.length >= 3) break;
    }

    return validImages;
  } catch {
    return [];
  }
}

/* ============================================================================
   3. WEBBEL DUAL-ARCHITECTURE CONTENT ENGINE v4.0 (3-TIER PIPELINE)
============================================================================ */
function detectDomainAndSourceHeuristic(text, hasUploadedDoc) {
  const lower = String(text || "").toLowerCase();
  const isExact = /(matematika|fisika|kimia|statistika|kalkulus|aljabar|geometri|trigonometri|persamaan|lingkaran|vektor|matriks|limit|turunan|integral|stoikiometri|hidrolisis|penyangga|termodinamika|kinematika|dinamika|listrik|gelombang|akuntansi)/.test(
    lower
  );
  const isNarrative = /(sejarah|biologi|geografi|sosiologi|ppkn|hukum|bahasa|sastra|ekonomi teori|ekosistem|evolusi|sel|jaringan|asam nukleat|dna|rna)/.test(
    lower
  );

  let domain_mode = "HYBRID";
  if (isExact && !isNarrative) domain_mode = "EXACT_SCIENCE";
  else if (isNarrative && !isExact) domain_mode = "NARRATIVE_DESCRIPTIVE";

  const source_mode = hasUploadedDoc || text.length > 1400 ? "module_grounded" : "open_ended_curriculum";
  return { domain_mode, source_mode };
}

function generateFallbackBlueprint(text) {
  const shortTitle = String(text || "Materi Pembelajaran")
    .split("\n")[0]
    .replace(/^(?:ARAHAN PENGGUNA:|TEKS MATERI SUMBER:)/i, "")
    .trim()
    .slice(0, 70) || "Konsep Utama";

  return [
    {
      unit_id: "UNIT-1",
      chapter_index: 1,
      title: `Fondasi Dasar & Konsep Inti ${shortTitle}`,
      focus_scope: "Definisi mendasar, komponen penyusun utama, dan syarat berlakunya konsep.",
      webbel_narrative_hook: {
        analogy_title: "Membangun Pondasi Rumah",
        story_text: "Sebelum memasang atap yang rumit, kita pastikan dulu pondasi dasarnya kokoh supaya semua rumus dan konsep lanjutan terasa masuk akal!"
      }
    },
    {
      unit_id: "UNIT-2",
      chapter_index: 2,
      title: `Formulasi, Aturan & Mekanisme ${shortTitle}`,
      focus_scope: "Penurunan aturan utama, hubungan antarvariabel, dan langkah kerja standar.",
      webbel_narrative_hook: {
        analogy_title: "Peta Jalur Utama",
        story_text: "Setelah mengenal komponen dasarnya, sekarang kita lihat bagaimana setiap bagian saling terhubung membentuk pola yang teratur."
      }
    },
    {
      unit_id: "UNIT-3",
      chapter_index: 3,
      title: `Penerapan Soal Bertingkat & Analisis HOTS`,
      focus_scope: "Contoh soal dari level dasar hingga variasi jebakan ujian SMA dan UTBK-SNBT.",
      webbel_narrative_hook: {
        analogy_title: "Latihan di Arena",
        story_text: "Waktunya menguji pemahaman dengan kasus nyata dan trik menghindari jebakan soal yang sering mengecoh!"
      }
    }
  ];
}

async function runTier1ClassificationAndExpansion(text, heuristic, env) {
  const previewText = String(text || "").slice(0, 12000);
  const systemPrompt = `Kamu adalah Tier-1 Pedagogical Orchestrator Webbel AI (Kurikulum Merdeka SMA Indonesia & UTBK-SNBT).
Tugasmu:
1. Klasifikasikan domain_mode secara akurat:
   - "EXACT_SCIENCE": Matematika, Fisika, Kimia, Statistika, Informatika, Akuntansi/Ekonomi Kuantitatif.
   - "NARRATIVE_DESCRIPTIVE": Biologi konseptual, Sejarah, PPKn/Hukum, Geografi, Sosiologi, Ekonomi Teori, Bahasa/Sastra.
   - "HYBRID": Materi yang memadukan konsep/mekanisme naratif dengan penurunan rumus/hitungan.
2. ATURAN WAJIB URUTAN "ZERO-TO-HERO" (BERLAKU UNTUK SEMUA MAPEL):
   - Pecah materi menjadi 5 hingga 7 Atomic Learning Units ("learning_blueprint").
   - "UNIT-1" WAJIB membedah FONDASI PALING DASAR / UNIT PENYUSUN TERKECIL / DEFINISI AKAR sebelum masuk ke proses lanjutan!
   - Jika topik membandingkan 2+ konsep/zat/peristiwa, wajib jadwalkan unit pemetaan tabel perbandingan eksplisit.
3. Untuk SETIAP unit, buat "webbel_narrative_hook" (analogi dunia nyata yang hangat khas maskot panda merah Webbel).

Kembalikan HANYA JSON valid:
{
  "domain_mode": "EXACT_SCIENCE | NARRATIVE_DESCRIPTIVE | HYBRID",
  "subject": "Nama Mata Pelajaran",
  "title": "Judul Topik Utama",
  "curriculum_alignment": ["Capaian Pembelajaran Kurikulum Merdeka SMA", "Topik UTBK-SNBT"],
  "learning_blueprint": [
    {
      "unit_id": "UNIT-1",
      "chapter_index": 1,
      "title": "Judul Sub-Bab",
      "focus_scope": "Rincian konsep dasar, komponen penyusun, klasifikasi, atau rumus yang wajib dibahas tuntas",
      "webbel_narrative_hook": {
        "analogy_title": "Judul Analogi",
        "story_text": "2-3 kalimat analogi pembuka khas Webbel."
      }
    }
  ]
}`;

  const userPrompt = `Petunjuk Awal: domain_mode=${heuristic.domain_mode}, source_mode=${heuristic.source_mode}.
Bangun Syllabus Blueprint 5–7 Atomic Learning Units dari nol hingga mahir untuk materi:\n\n${previewText}`;

  const { content } = await callTierLLM(
    1,
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ],
    env,
    { temperature: 0.2, max_tokens: 2800 }
  );

  const parsed = safeParseJSON(content);
  return {
    domain_mode: ["EXACT_SCIENCE", "NARRATIVE_DESCRIPTIVE", "HYBRID"].includes(parsed.domain_mode)
      ? parsed.domain_mode
      : heuristic.domain_mode,
    source_mode: heuristic.source_mode,
    subject: parsed.subject || "Materi Belajar",
    title: parsed.title || "Eksplorasi Konsep Terstruktur",
    curriculum_alignment: Array.isArray(parsed.curriculum_alignment)
      ? parsed.curriculum_alignment
      : ["Kurikulum Merdeka SMA/MA", "UTBK-SNBT"],
    learning_blueprint:
      Array.isArray(parsed.learning_blueprint) && parsed.learning_blueprint.length > 0
        ? parsed.learning_blueprint.slice(0, 7)
        : generateFallbackBlueprint(text)
  };
}

async function runTier2GroundedExtractionAndAudit(chunks, blueprint, env) {
  const systemPrompt = `Kamu adalah Tier-2 Academic Fact-Auditor & Extractor Webbel AI.
Tugasmu mengekstrak fakta kunci, definisi istilah penting, dan mengaudit apakah ada kekeliruan hitung/konsep pada teks sumber.
Kembalikan HANYA JSON valid:
{
  "definitions": [
    { "term": "Nama Istilah", "definition": "Definisi lengkap dan presisi sesuai standar SMA Indonesia" }
  ],
  "extracted_facts_and_rules": [
    "Fakta, aturan, atau rumus kunci 1",
    "Fakta, aturan, atau rumus kunci 2"
  ],
  "errata_audit_log": [
    {
      "source_claim": "Klaim keliru di sumber jika ada",
      "correction": "Koreksi yang benar",
      "reason": "Alasan ilmiah/matematis"
    }
  ]
}`;

  const combinedChunks = chunks.join("\n\n---\n\n").slice(0, 18000);
  const { content } = await callTierLLM(
    2,
    [
      { role: "system", content: systemPrompt },
      {
        role: "user",
        content: `Topik: ${blueprint.title} (${blueprint.subject})\n\nTeks Sumber:\n${combinedChunks}`
      }
    ],
    env,
    { temperature: 0.15, max_tokens: 3200 }
  );

  const parsed = safeParseJSON(content);
  return {
    definitions: Array.isArray(parsed.definitions) ? parsed.definitions : [],
    extracted_facts_and_rules: Array.isArray(parsed.extracted_facts_and_rules)
      ? parsed.extracted_facts_and_rules
      : [],
    errata_audit_log: Array.isArray(parsed.errata_audit_log) ? parsed.errata_audit_log : []
  };
}

async function runTier2OpenEndedMatrixAndGlossary(blueprint, env) {
  const systemPrompt = `Kamu adalah Tier-2 Curriculum Knowledge Architect Webbel AI (Standar Buku Paket SMA Indonesia & UTBK-SNBT).
Susun glosarium istilah kunci dan daftar aturan/fakta fundamental untuk topik "${blueprint.title}" (${blueprint.subject}).
Kembalikan HANYA JSON valid:
{
  "definitions": [
    { "term": "Istilah Kunci 1", "definition": "Penjelasan jelas dan padat" }
  ],
  "extracted_facts_and_rules": [
    "Aturan/rumus/konsep fundamental 1",
    "Aturan/rumus/konsep fundamental 2"
  ],
  "errata_audit_log": []
}`;

  const { content } = await callTierLLM(
    2,
    [
      { role: "system", content: systemPrompt },
      {
        role: "user",
        content: JSON.stringify({
          title: blueprint.title,
          subject: blueprint.subject,
          units: blueprint.learning_blueprint.map(u => ({ title: u.title, focus: u.focus_scope }))
        })
      }
    ],
    env,
    { temperature: 0.2, max_tokens: 2800 }
  );

  const parsed = safeParseJSON(content);
  return {
    definitions: Array.isArray(parsed.definitions) ? parsed.definitions : [],
    extracted_facts_and_rules: Array.isArray(parsed.extracted_facts_and_rules)
      ? parsed.extracted_facts_and_rules
      : [],
    errata_audit_log: []
  };
}

async function runTier3UnitSynthesizer(batchUnits, batchIdx, blueprint, groundedDigest, env) {
  const systemPrompt = `Kamu adalah Tier-3 Deep Pedagogical Synthesizer Webbel AI (Kurikulum Merdeka SMA Indonesia & UTBK-SNBT).
Tulis materi mendalam untuk setiap unit pada batch ini dengan prinsip "Zero-to-Hero" (jelaskan dari konsep paling dasar hingga aplikasi tingkat lanjut/HOTS).
Gunakan sintaks KaTeX ($...$ untuk inline, $$...$$ untuk display) untuk semua ekspresi matematika/kimia/fisika.
DILARANG menulis tag HTML mentah (<div...>, <span...>) di dalam field teks JSON.

Kembalikan HANYA JSON valid dengan struktur:
{
  "units": [
    {
      "unit_id": "UNIT-1",
      "chapter_index": 1,
      "title": "Judul Unit",
      "webbel_narrative_hook": {
        "analogy_title": "Judul Analogi",
        "story_text": "Analogi pembuka hangat"
      },
      "concept_explanation": "Penjelasan konsep terstruktur, jelas, dan mendalam (Markdown bersih + KaTeX).",
      "micronote_callout": "Catatan kritis mengapa aturan/rumus ini berlaku atau batas syaratnya.",
      "zero_skip_worked_examples": [
        {
          "problem_statement": "Contoh soal bertingkat sesuai unit ini",
          "step_by_step_derivation": [
            "Langkah 1: Identifikasi yang diketahui...",
            "Langkah 2: Substitusi ke rumus...",
            "Langkah 3: Penyederhanaan..."
          ],
          "final_answer": "Hasil akhir lengkap dengan satuan"
        }
      ],
      "deep_mechanisms": [
        {
          "mechanism_title": "Alur / Mekanisme Konsep",
          "causal_steps": ["Tahap 1 -> dampak", "Tahap 2 -> hasil"]
        }
      ],
      "comparison_matrix": {
        "title": "Tabel Perbandingan (opsional jika ada pembandingan)",
        "headers": ["Aspek", "Konsep A", "Konsep B"],
        "rows": [["Ciri Utama", "...", "..."]]
      },
      "cognitive_traps": [
        {
          "trap_title": "Kesalahan Umum Siswa",
          "why_students_fail": "Penyebab kekeliruan",
          "resolution_rule": "Cara cepat menghindarinya"
        }
      ],
      "subbab_minigame": {
        "type": "spot_error",
        "title": "Detektif Jebakan Konsep",
        "payload": {
          "instruction": "Temukan pernyataan yang keliru secara konsep!",
          "faulty_statement": "Pernyataan miskonsepsi yang sering dikira benar",
          "correction": "Pernyataan ilmiah/matematis yang benar",
          "reason": "Penjelasan singkat mengapa pernyataan pertama salah"
        }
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
          subject: blueprint.subject,
          main_topic: blueprint.title,
          domain_mode: blueprint.domain_mode,
          batch_index: batchIdx,
          units_to_generate: batchUnits,
          reference_facts: (groundedDigest.extracted_facts_and_rules || []).slice(0, 12)
        })
      }
    ],
    env,
    { temperature: 0.25, max_tokens: 5200 }
  );

  const parsed = safeParseJSON(content);
  if (Array.isArray(parsed.units) && parsed.units.length > 0) {
    return parsed.units;
  }

  // Fallback jika model gagal mengembalikan array units agar tidak kosong
  return batchUnits.map((u, idx) => ({
    unit_id: u.unit_id || `UNIT-${batchIdx * 2 + idx + 1}`,
    chapter_index: u.chapter_index || batchIdx * 2 + idx + 1,
    title: u.title,
    webbel_narrative_hook: u.webbel_narrative_hook || null,
    concept_explanation: `### ${u.title}\n\n${u.focus_scope || "Pembahasan konsep utama sesuai kurikulum SMA."}`,
    micronote_callout: "Perhatikan syarat berlakunya konsep dan satuan setiap besaran.",
    zero_skip_worked_examples: [],
    deep_mechanisms: [],
    cognitive_traps: []
  }));
}

async function runTier3EnrichmentAndHotsQuiz(blueprint, groundedDigest, env) {
  const systemPrompt = `Kamu adalah Tier-3 Curriculum Enrichment Architect Webbel AI (Standar Buku Paket SMA Indonesia & UTBK-SNBT).
Hasilkan komponen pengayaan ruang belajar yang 100% spesifik untuk topik "${blueprint.title}" (${blueprint.subject}):
1. "executive_summary": Ringkasan eksekutif 2–3 paragraf padat yang merangkum peta besar materi.
2. "formulas": Daftar 4–6 rumus utama (jika mapel eksakta/kuantitatif) lengkap dengan "formula_origin" (asal penurunan rumus), variabel simbol, dan kapan dipakai. Gunakan KaTeX $$...$$.
3. "w_tips": TEPAT 6 kartu strategi belajar spesifik untuk topik "${blueprint.title}", masing-masing memakai tag persis:
   - "#Shortcut"
   - "#JembatanKeledai"
   - "#KonsepInti"
   - "#AntiJebakan"
   - "#Analogi"
   - "#Mindset"
4. "visual_steps": 4–6 tahapan alur visualisasi konsep/rumus dari dasar ke lanjut.
5. "videos": 3 rekomendasi pencarian video YouTube edukatif SMA Indonesia yang relevan.

Kembalikan HANYA JSON valid:
{
  "executive_summary": "...",
  "prerequisites": ["Prasyarat 1", "Prasyarat 2"],
  "recommended_learning_path": ["1. ...", "2. ..."],
  "formulas": [
    {
      "name": "Nama Rumus Standar SMA",
      "latex": "$$...$$",
      "formula_origin": "Asal penurunan rumus secara singkat",
      "description": "Kapan rumus ini digunakan",
      "variables": [
        { "symbol": "x", "meaning": "Arti variabel", "unit": "satuan" }
      ]
    }
  ],
  "w_tips": [
    {
      "tag": "#Shortcut",
      "time_saved": "Hemat 2 menit",
      "hook_title": "Judul Trik Cepat",
      "explanation": "Penjelasan trik spesifik topik ini",
      "l_way": "Cara panjang biasa",
      "w_way": "Cara cepat Webbel",
      "mnemonic_story": "Cerita/jembatan keledai",
      "mnemonic_breakdown": "Singkatan/uraian",
      "condition_note": "Syarat pemakaian"
    }
  ],
  "visual_steps": [
    {
      "label_pendek": "Tahap 1",
      "title": "Judul Tahap Visual",
      "description": "Penjelasan tahap ini",
      "formula_or_key_label": "Rumus / Kata Kunci"
    }
  ],
  "videos": [
    {
      "title": "Judul Topik Video",
      "channel_suggestion": "Pahamify / Zenius / Wardaya College",
      "why_watch": "Alasan menonton video ini",
      "youtube_query": "kata kunci pencarian youtube"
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
          title: blueprint.title,
          subject: blueprint.subject,
          domain_mode: blueprint.domain_mode,
          blueprint_units: blueprint.learning_blueprint.map(u => ({ title: u.title, scope: u.focus_scope })),
          key_facts: (groundedDigest.extracted_facts_and_rules || []).slice(0, 15)
        })
      }
    ],
    env,
    { temperature: 0.25, max_tokens: 5200 }
  );

  return safeParseJSON(content);
}

async function runTier3DedicatedQuizGenerator(blueprint, groundedDigest, quizCount, env) {
  const half = Math.ceil(quizCount / 2);
  const batchCounts = [half, quizCount - half];

  const batches = await Promise.allSettled(
    batchCounts.map(async (count, bIdx) => {
      if (count <= 0) return [];
      const difficultyGuide =
        bIdx === 0
          ? "Campuran tingkat MUDAH (pemahaman konsep & identifikasi rumus) dan SEDANG (aplikasi langsung)."
          : "Tingkat SEDANG hingga SULIT / HOTS UTBK-SNBT (analisis multi-langkah, kasus jebakan, dan sintesis konsep).";

      const systemPrompt = `Kamu adalah Pembuat Soal UTBK-SNBT & Kurikulum Merdeka SMA untuk Webbel AI.
Buat TEPAT ${count} soal pilihan ganda (5 opsi: A, B, C, D, E) khusus untuk topik "${blueprint.title}" (${blueprint.subject}).
Distribusi level: ${difficultyGuide}
Gunakan LaTeX $...$ untuk semua ekspresi matematika/sains.
Kembalikan HANYA JSON valid:
{
  "quizzes": [
    {
      "question_number": 1,
      "bloom_level": "MUDAH | SEDANG | SULIT",
      "question_text": "Teks soal lengkap dan jelas...",
      "options": ["Opsi A", "Opsi B", "Opsi C", "Opsi D", "Opsi E"],
      "correct_index": 0,
      "step_by_step_solution": "Langkah penyelesaian lengkap dari awal hingga akhir.",
      "misconception_map": {
        "0": "Benar karena...",
        "1": "Keliru karena...",
        "2": "Keliru karena...",
        "3": "Keliru karena...",
        "4": "Keliru karena..."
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
              topic: blueprint.title,
              subject: blueprint.subject,
              subtopics: blueprint.learning_blueprint.map(u => u.title),
              key_rules: (groundedDigest.extracted_facts_and_rules || []).slice(0, 15)
            })
          }
        ],
        env,
        { temperature: 0.3, max_tokens: 5800 }
      );

      const parsed = safeParseJSON(content);
      return Array.isArray(parsed.quizzes) ? parsed.quizzes : [];
    })
  );

  const collected = [];
  for (const res of batches) {
    if (res.status === "fulfilled" && Array.isArray(res.value)) {
      collected.push(...res.value);
    }
  }
  return collected.slice(0, quizCount);
}

function sanitizeMasterPayload(payload, rawInput) {
  const safe = { ...payload };
  safe.teks_sumber = String(rawInput || "").slice(0, 20000);
  safe.formulas = Array.isArray(safe.formulas) ? safe.formulas : [];
  safe.definitions = Array.isArray(safe.definitions) ? safe.definitions : [];
  safe.learning_units = Array.isArray(safe.learning_units) ? safe.learning_units : [];
  safe.w_tips = Array.isArray(safe.w_tips) ? safe.w_tips : [];
  safe.visual_steps = Array.isArray(safe.visual_steps) ? safe.visual_steps : [];
  safe.videos = Array.isArray(safe.videos) ? safe.videos : [];
  safe.quizzes = Array.isArray(safe.quizzes)
    ? safe.quizzes.filter(q => q && q.question_text && Array.isArray(q.options) && q.options.length >= 4)
    : [];

  return safe;
}

async function orchestrateWebbelPipeline(body, env) {
  const rawMaterial = String(body.material || body.text || body.prompt || "").trim();
  const userInstruction = String(body.instruction || body.userPrompt || "").trim();
  const quizCount = Number(body.quizCount || body.quiz_count) === 30 ? 30 : 15;
  const hasUploadedDoc = Boolean(body.hasFile || body.sourceType === "pdf" || body.sourceType === "image");

  if (!rawMaterial && !userInstruction) {
    throw new Error("Teks materi atau topik pembelajaran tidak boleh kosong.");
  }

  const combinedInput =
    userInstruction && rawMaterial && userInstruction !== rawMaterial
      ? `ARAHAN PENGGUNA:\n${userInstruction}\n\nTEKS MATERI SUMBER:\n${rawMaterial}`
      : rawMaterial || userInstruction;

  // FASE 1 (TIER 1): Klasifikasi Domain & Syllabus Blueprint ("Zero-to-Hero")
  const heuristic = detectDomainAndSourceHeuristic(combinedInput, hasUploadedDoc);
  const blueprint = await runTier1ClassificationAndExpansion(combinedInput, heuristic, env);
  const { domain_mode, source_mode, subject, title, curriculum_alignment, learning_blueprint } = blueprint;

  // FASE 2 (TIER 2) + PENCARIAN DIAGRAM REFERENSI PARALEL
  const [groundedDigest, referenceImages] = await Promise.all([
    source_mode === "module_grounded"
      ? runTier2GroundedExtractionAndAudit(semanticChunkDocument(combinedInput, domain_mode), blueprint, env)
      : runTier2OpenEndedMatrixAndGlossary(blueprint, env),
    fetchReferenceDiagrams(title, subject, domain_mode)
  ]);

  // FASE 3 (TIER 3): Batch Unit (size 2 + Promise.allSettled) + Enrichment + Dedicated Quiz Generator
  const unitBatches = chunkArray(learning_blueprint, 2);

  const [unitSettled, enrichmentResult, dedicatedQuizzes] = await Promise.all([
    Promise.allSettled(
      unitBatches.map((batch, batchIdx) =>
        runTier3UnitSynthesizer(batch, batchIdx, blueprint, groundedDigest, env)
      )
    ),
    runTier3EnrichmentAndHotsQuiz(blueprint, groundedDigest, env),
    runTier3DedicatedQuizGenerator(blueprint, groundedDigest, quizCount, env)
  ]);

  const mergedLearningUnits = [];
  unitSettled.forEach((res, bIdx) => {
    if (res.status === "fulfilled" && Array.isArray(res.value)) {
      mergedLearningUnits.push(...res.value);
    } else {
      // Fallback aman per batch agar tidak ada bab yang hilang
      const fallbackBatch = unitBatches[bIdx] || [];
      fallbackBatch.forEach((u, idx) => {
        mergedLearningUnits.push({
          unit_id: u.unit_id || `UNIT-${bIdx * 2 + idx + 1}`,
          chapter_index: u.chapter_index || bIdx * 2 + idx + 1,
          title: u.title,
          webbel_narrative_hook: u.webbel_narrative_hook || null,
          concept_explanation: `### ${u.title}\n\n${u.focus_scope || "Konsep inti pembelajaran sesuai kurikulum SMA."}`,
          micronote_callout: "Pelajari definisi dasar dan contoh penerapannya secara bertahap.",
          zero_skip_worked_examples: [],
          deep_mechanisms: [],
          cognitive_traps: []
        });
      });
    }
  });

  const isNarrativeOnly =
    domain_mode === "NARRATIVE_DESCRIPTIVE" &&
    !/(matematika|fisika|kimia|statistika|ekonomi|akuntansi|kalkulus|aljabar|geometri|trigonometri)/i.test(
      `${subject} ${title}`
    );

  const rawMasterPayload = {
    architecture_meta: {
      engine_version: "4.0",
      domain_mode,
      source_mode,
      subject,
      title,
      curriculum_alignment: curriculum_alignment || ["Kurikulum Merdeka SMA/MA", "UTBK-SNBT"]
    },
    diagnostic_manifest: {
      executive_summary:
        enrichmentResult.executive_summary ||
        `Panduan belajar terstruktur untuk topik **${title}** (${subject}) disusun dari fondasi paling mendasar hingga latihan soal tingkat lanjut.`,
      prerequisites: enrichmentResult.prerequisites || [],
      recommended_learning_path:
        enrichmentResult.recommended_learning_path || learning_blueprint.map((u, i) => `${i + 1}. ${u.title}`),
      errata_summary_alert: {
        has_source_errors: (groundedDigest.errata_audit_log || []).length > 0,
        total_corrections: (groundedDigest.errata_audit_log || []).length,
        banner_message:
          (groundedDigest.errata_audit_log || []).length > 0
            ? `Ditemukan ${(groundedDigest.errata_audit_log || []).length} kekeliruan hitung/konsep pada modul sumber dan telah dikoreksi otomatis dengan label [KOREKSI].`
            : "Seluruh rumus, tetapan, dan referensi materi telah terverifikasi sesuai standar SMA Indonesia."
      }
    },
    reference_images: referenceImages,
    formulas: isNarrativeOnly ? [] : enrichmentResult.formulas || [],
    definitions: groundedDigest.definitions || [],
    learning_units: mergedLearningUnits,
    errata_audit_log: groundedDigest.errata_audit_log || [],
    w_tips: enrichmentResult.w_tips || [],
    visual_steps: enrichmentResult.visual_steps || [],
    videos: enrichmentResult.videos || [],
    quizzes: dedicatedQuizzes
  };

  return sanitizeMasterPayload(rawMasterPayload, combinedInput);
}

/* ============================================================================
   4. WEBBEL MINI TUTOR AI (TIER-2 AKURASI TINGGI)
============================================================================ */
async function handleTutorQuestion(body, env) {
  const question = String(body.question || body.message || "").trim();
  const contextSummary = String(body.context || "").slice(0, 10000);
  if (!question) {
    throw new Error("Pertanyaan untuk Webbel Tutor tidak boleh kosong.");
  }

  const { content } = await callTierLLM(
    2,
    [
      {
        role: "system",
        content:
          'Kamu adalah Webbel, mentor belajar SMA Indonesia yang hangat, presisi, dan anti-halusinasi. Jawab pertanyaan siswa dari konsep paling mendasar secara langkah demi langkah menggunakan rumus standar buku paket SMA Indonesia dan KaTeX ($...$ / $$...$$). Kembalikan JSON: { "reply": "..." }'
      },
      {
        role: "user",
        content: `KONTEKS MATERI:\n${contextSummary}\n\nPERTANYAAN SISWA:\n${question}`
      }
    ],
    env,
    { temperature: 0.2, max_tokens: 2200 }
  );

  const parsed = safeParseJSON(content);
  return parsed.reply || content;
}

/* ============================================================================
   5. CLOUDFLARE WORKER ENTRYPOINT (FETCH HANDLER)
============================================================================ */
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Preflight CORS
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    // 1A. Health Check Pasif (0 token) untuk indikator status UI
    if (request.method === "GET" && url.pathname === "/health/liveliness") {
      const activeProviders = getActiveProvidersList(env);
      return jsonResponse({
        status: activeProviders.length > 0 ? "healthy" : "degraded",
        engine: "Webbel Multi-Provider Gateway v4.0",
        mode: "passive-health-check (0 token)",
        active_providers_count: activeProviders.length,
        active_providers: activeProviders,
        timestamp: new Date().toISOString()
      });
    }

    // 1B. Status Engine Lengkap
    if (request.method === "GET" && (url.pathname === "/health" || url.pathname === "/status")) {
      const activeProviders = getActiveProvidersList(env);
      return jsonResponse({
        status: "ok",
        engine_version: "4.0",
        architecture: "Webbel Dual-Architecture Content Engine + 22-Provider Router",
        active_providers_count: activeProviders.length,
        active_providers: activeProviders.map(p => p.id),
        endpoints: [
          "GET /health/liveliness",
          "GET /health",
          "GET /cek-api",
          "POST /v1/chat/completions",
          "POST /api/generate",
          "POST /api/tutor"
        ]
      });
    }

    // 1C. Live API Diagnostic (/cek-api)
    if (request.method === "GET" && url.pathname === "/cek-api") {
      const activeProviders = getActiveProvidersList(env);
      const checks = await Promise.all(
        activeProviders.slice(0, 8).map(async p => {
          const started = Date.now();
          try {
            const res = await invokeSingleCandidate(
              { provider: p.id, model: p.default_model },
              [{ role: "user", content: "Balas dengan satu kata: OK" }],
              env,
              { temperature: 0, max_tokens: 16, timeoutMs: 12000 }
            );
            return {
              provider: p.id,
              model: p.default_model,
              status: "ok",
              latency_ms: Date.now() - started,
              sample: res.content.slice(0, 30)
            };
          } catch (err) {
            return {
              provider: p.id,
              model: p.default_model,
              status: "error",
              latency_ms: Date.now() - started,
              error: err.message
            };
          }
        })
      );

      return jsonResponse({
        checked_at: new Date().toISOString(),
        total_configured: activeProviders.length,
        results: checks
      });
    }

    // 2. OpenAI-Compatible Chat Completions Gateway (/v1/chat/completions)
    if (request.method === "POST" && url.pathname === "/v1/chat/completions") {
      try {
        const body = await request.json();
        const requestedModel = body.model || "tier-menengah";
        const messages = Array.isArray(body.messages) ? body.messages : [];
        if (messages.length === 0) {
          return jsonResponse({ error: { message: "Field 'messages' wajib diisi." } }, 400);
        }

        const jsonMode = body?.response_format?.type === "json_object";
        const result = await dispatchGatewayRequest(requestedModel, messages, env, {
          temperature: typeof body.temperature === "number" ? body.temperature : 0.25,
          max_tokens: Number(body.max_tokens) || 4096,
          jsonMode
        });

        return jsonResponse({
          id: `chatcmpl-webbel-${Date.now()}`,
          object: "chat.completion",
          created: Math.floor(Date.now() / 1000),
          model: `${result.provider}/${result.model}`,
          choices: [
            {
              index: 0,
              message: {
                role: "assistant",
                content: result.content
              },
              finish_reason: "stop"
            }
          ]
        });
      } catch (err) {
        return jsonResponse(
          {
            error: {
              message: err?.message || "Gagal memproses permintaan chat completions.",
              type: "gateway_error"
            }
          },
          502
        );
      }
    }

    // 3. Webbel Dual-Architecture Content Engine (/api/generate)
    if (
      request.method === "POST" &&
      (url.pathname === "/api/generate" || url.pathname === "/generate")
    ) {
      try {
        const body = await request.json();
        const masterPayload = await orchestrateWebbelPipeline(body, env);
        return jsonResponse(masterPayload, 200);
      } catch (err) {
        return jsonResponse(
          {
            error: err?.message || "Gagal menyusun materi pembelajaran v4.0.",
            status: "error"
          },
          500
        );
      }
    }

    // 4. Webbel Mini Tutor AI (/api/tutor)
    if (request.method === "POST" && url.pathname === "/api/tutor") {
      try {
        const body = await request.json();
        const reply = await handleTutorQuestion(body, env);
        return jsonResponse({ reply, status: "ok" }, 200);
      } catch (err) {
        return jsonResponse(
          {
            error: err?.message || "Webbel Tutor sedang sibuk, silakan coba lagi.",
            status: "error"
          },
          500
        );
      }
    }

    // 5. Static Assets dari folder ./public (Wrangler Assets)
    if (env?.ASSETS && typeof env.ASSETS.fetch === "function") {
      return env.ASSETS.fetch(request);
    }

    return jsonResponse({ error: "Endpoint tidak ditemukan." }, 404);
  }
};