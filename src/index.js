const PROVIDERS = {
  gemini: {
    url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    keyEnv: "GEMINI_API_KEY"
  },
  groq: {
    url: "https://api.groq.com/openai/v1/chat/completions",
    keyEnv: "GROQ_API_KEY"
  },
  sambanova: {
    url: "https://api.sambanova.ai/v1/chat/completions",
    keyEnv: "SAMBANOVA_API_KEY"
  },
  nvidia_nim: {
    url: "https://integrate.api.nvidia.com/v1/chat/completions",
    keyEnv: "NVIDIA_NIM_API_KEY"
  },
  openrouter: {
    url: "https://openrouter.ai/api/v1/chat/completions",
    keyEnv: "OPENROUTER_API_KEY"
  },
  cohere: {
    url: "https://api.cohere.com/compatibility/v1/chat/completions",
    keyEnv: "COHERE_API_KEY"
  },
  deepseek: {
    url: "https://api.deepseek.com/v1/chat/completions",
    keyEnv: "DEEPSEEK_API_KEY"
  },
  mistral: {
    url: "https://api.mistral.ai/v1/chat/completions",
    keyEnv: "MISTRAL_API_KEY"
  },
  ollama: {
    url: "https://ollama.com/v1/chat/completions",
    keyEnv: "OLLAMA_API_KEY"
  },
  zai: {
    url: "https://api.z.ai/api/paas/v4/chat/completions",
    keyEnv: "ZAI_API_KEY"
  },
  modelscope: {
    url: "https://api-inference.modelscope.cn/v1/chat/completions",
    keyEnv: "MODELSCOPE_API_KEY"
  },
  friendli: {
    url: "https://api.friendli.ai/serverless/v1/chat/completions",
    keyEnv: "FRIENDLI_API_KEY"
  },
  opencode: {
    url: "https://opencode.ai/zen/v1/chat/completions",
    keyEnv: "OPENCODE_API_KEY"
  },
  deepinfra: {
    url: "https://api.deepinfra.com/v1/openai/chat/completions",
    keyEnv: "DEEPINFRA_API_KEY"
  }
};

const TIER_MODELS = {
  "tier-ringan": [
    { provider: "gemini", model: "gemini-flash-lite-latest" },
    { provider: "nvidia_nim", model: "google/gemma-3-12b-it" },
    { provider: "sambanova", model: "MiniMax-M3.1-Flash" },
    { provider: "openrouter", model: "nvidia/nemotron-3.5-lightning:free" },
    { provider: "ollama", model: "minimax-m3.1-flash" }
  ],
  "tier-menengah": [
    { provider: "gemini", model: "gemini-2.5-flash" },
    { provider: "cohere", model: "command-a-03-2025" },
    { provider: "sambanova", model: "gemma-4-31B-it" },
    { provider: "groq", model: "qwen/qwen3.8-27b" },
    { provider: "nvidia_nim", model: "minimaxai/minimax-m3.1-flash" },
    { provider: "zai", model: "glm-4.7-flash" },
    { provider: "modelscope", model: "deepseek-ai/DeepSeek-V4.1-Flash" },
    { provider: "friendli", model: "meta-llama-3.3-70b-instruct" }
  ],
  "tier-kompleks": [
    { provider: "gemini", model: "gemini-2.5-pro" },
    { provider: "cohere", model: "command-a-plus-05-2026" },
    { provider: "nvidia_nim", model: "mistralai/mistral-large-4-1t-a52b" },
    { provider: "sambanova", model: "GLM-5.3" },
    { provider: "sambanova", model: "gpt-oss-120b" },
    { provider: "deepseek", model: "deepseek-v4-pro" },
    { provider: "opencode", model: "mistral-large-4" },
    { provider: "deepinfra", model: "Qwen/Qwen3-235B-A22B-Instruct-2507" }
  ],
  "tier-vision": [
    { provider: "gemini", model: "gemini-2.5-flash" },
    { provider: "cohere", model: "c4ai-aya-vision-32b" }
  ],
  "tier-vision-fallback": [
    { provider: "gemini", model: "gemini-2.5-pro" },
    { provider: "openrouter", model: "nvidia/nemotron-3.5-super-vl:free" }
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const corsHeaders = {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    // 1. Endpoint cek status gateway agar titik indikator menyala hijau
    if (url.pathname === "/health/liveliness") {
      return new Response(JSON.stringify({ status: "healthy", gateway: "cloudflare-worker" }), {
        status: 200,
        headers: corsHeaders
      });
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
            targets.push({ tier, provider: item.provider, model: item.model });
          }
        }
      }

      const results = await Promise.all(
        targets.map(async (item) => {
          const prov = PROVIDERS[item.provider];
          const apiKey = prov ? (env[prov.keyEnv] || "").trim() : "";

          if (!apiKey || apiKey.length <= 5 || apiKey.includes("isi_")) {
            return {
              status: "SKIP (Secret belum diisi)",
              tier: item.tier,
              provider: item.provider,
              model: item.model
            };
          }

          const start = Date.now();
          try {
            const res = await fetch(prov.url, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${apiKey}`
              },
              body: JSON.stringify({
                model: item.model,
                messages: [{ role: "user", content: "Balas 1 kata: OK" }],
                max_tokens: 10,
                temperature: 0.1
              }),
              signal: AbortSignal.timeout(15000)
            });

            const latencyMs = Date.now() - start;
            const rawText = await res.text();
            let data;
            try {
              data = JSON.parse(rawText);
            } catch {
              return {
                status: "GAGAL",
                latency_ms: latencyMs,
                tier: item.tier,
                provider: item.provider,
                model: item.model,
                alasan: `HTTP ${res.status} (Respons bukan JSON)`
              };
            }

            if (!res.ok || data.error) {
              return {
                status: "GAGAL",
                latency_ms: latencyMs,
                tier: item.tier,
                provider: item.provider,
                model: item.model,
                alasan: data.error?.message || `HTTP ${res.status}`
              };
            }

            return {
              status: "NYALA",
              latency_ms: latencyMs,
              tier: item.tier,
              provider: item.provider,
              model: item.model
            };
          } catch (err) {
            return {
              status: "GAGAL",
              latency_ms: Date.now() - start,
              tier: item.tier,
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
        JSON.stringify({ ringkasan: { nyala, gagal, skip, total: results.length }, hasil: results }, null, 2),
        { status: 200, headers: corsHeaders }
      );
    }

    // 2. Endpoint AI Gateway pengganti config.yaml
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

      const activeCandidates = candidateList.filter((item) => {
        const prov = PROVIDERS[item.provider];
        const key = prov ? env[prov.keyEnv] : "";
        return key && key.trim().length > 5 && !key.includes("isi_");
      });

      if (activeCandidates.length === 0) {
        return new Response(
          JSON.stringify({ error: { message: `Tidak ada API Key aktif untuk ${requestedTier}.` } }),
          { status: 500, headers: corsHeaders }
        );
      }

      let lastError = "Semua model pada tier ini gagal merespons.";
      for (const candidate of activeCandidates) {
        const prov = PROVIDERS[candidate.provider];
        const apiKey = env[prov.keyEnv].trim();

        const upstreamPayload = {
          model: candidate.model,
          messages: body.messages,
          temperature: body.temperature ?? 0.25,
          max_tokens: body.max_tokens ?? 8192
        };
        if (body.response_format) {
          upstreamPayload.response_format = body.response_format;
        }

        try {
          const res = await fetch(prov.url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${apiKey}`
            },
            body: JSON.stringify(upstreamPayload),
            signal: AbortSignal.timeout(40000)
          });

          const rawText = await res.text();
          let data;
          try {
            data = JSON.parse(rawText);
          } catch {
            lastError = `[${candidate.provider}] Respons bukan JSON (HTTP ${res.status})`;
            continue;
          }

          if (!res.ok || data.error) {
            lastError = `[${candidate.provider}/${candidate.model}] ${data.error?.message || `HTTP ${res.status}`}`;
            continue;
          }

          const content = data?.choices?.[0]?.message?.content || data?.choices?.[0]?.message?.reasoning_content || "";
          if (!content.trim()) {
            lastError = `[${candidate.provider}/${candidate.model}] Output kosong`;
            continue;
          }

          return new Response(JSON.stringify(data), { status: 200, headers: corsHeaders });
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
