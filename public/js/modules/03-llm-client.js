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

      const data = await res.json();
      if (!res.ok || data.error) {
        const errMsg = data.error?.message || `HTTP ${res.status}`;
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
      const urutanTier = [tierModel];
      if (tierModel !== "tier-vision") {
        for (const cadangan of ["tier-kompleks", "tier-menengah", "tier-ringan"]) {
          if (!urutanTier.includes(cadangan)) urutanTier.push(cadangan);
        }
      }

      let errorTerakhir = null;
      for (const tierSaatIni of urutanTier) {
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
          console.warn(`Tier ${tierSaatIni} gagal (${errorTerakhir.message}), mencoba cadangan...`);
        }
      }
      throw errorTerakhir || new Error("Semua jalur model AI sedang sibuk.");
    }
