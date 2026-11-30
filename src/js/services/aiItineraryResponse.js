(function () {
  var RETRYABLE_CODES = new Set([
    "ai/invalid-response",
    "ai/invalid-days",
    "ai/invalid-day",
    "ai/invalid-spots",
    "ai/invalid-count"
  ]);

  function createError(code, message) {
    var error = new Error(message);
    error.code = code;
    return error;
  }

  function safeOutputText(value, fallback, maxLength) {
    if (typeof value !== "string") return fallback;
    var text = value.trim().slice(0, maxLength);
    return text || fallback;
  }

  async function generate(model, prompt, spots, days) {
    var safeDays = Math.max(1, Math.min(7, Math.trunc(Number(days)) || 1));
    var retryMessage = "";
    for (var attempt = 0; attempt < 2; attempt++) {
      var requestPrompt = attempt === 0 ? prompt : [
        prompt,
        "前一次回覆未通過行程格式或索引檢查（" + retryMessage + "）。請重新輸出完整 JSON。",
        "days 必須剛好有 " + safeDays + " 天；每天安排 1 至 3 個景點；spotIndexes 只能使用 0 到 " + (spots.length - 1) + " 的整數，同一景點不可重複。請檢查所有天數都有有效景點，並且只輸出符合 schema 的 JSON。"
      ].join("\n\n");

      try {
        var result = await model.generateContent(requestPrompt);
        var responseText = result && result.response && typeof result.response.text === "function"
          ? result.response.text() : "";
        var parsed;
        try {
          if (typeof responseText !== "string" || !responseText.trim()) throw new Error("empty response");
          parsed = JSON.parse(responseText);
        } catch (parseError) {
          throw createError("ai/invalid-response", "AI 回傳格式不完整，請再試一次。");
        }
        if (!parsed || !Array.isArray(parsed.days) || parsed.days.length !== safeDays) {
          throw createError("ai/invalid-days", "AI 回傳的行程天數不正確，請再試一次。");
        }

        var seen = new Set();
        var normalizedDays = parsed.days.map(function (day) {
          if (!day || !Array.isArray(day.spotIndexes)) {
            throw createError("ai/invalid-day", "AI 回傳的景點安排格式不正確。");
          }
          var indexes = day.spotIndexes.map(function (index) {
            if (!Number.isInteger(index) || index < 0 || index >= spots.length || seen.has(index)) {
              throw createError("ai/invalid-spots", "AI 回傳了無效或重複的景點，請再試一次。");
            }
            seen.add(index);
            return index;
          });
          if (indexes.length > 3 || indexes.length < 1) {
            throw createError("ai/invalid-count", "AI 每日景點數量超出規劃範圍，請再試一次。");
          }
          return {
            spotIndexes: indexes,
            theme: safeOutputText(day.theme, "城市探索", 60),
            note: safeOutputText(day.note, "請預留交通與休息時間，並於出發前核對官方資訊。", 180),
            routingRationale: safeOutputText(day.routingRationale, "依景點清單安排；出發前請確認實際位置與交通。", 180)
          };
        });
        return {
          days: normalizedDays,
          unplannedSpotIndexes: spots.map(function (_, index) { return index; }).filter(function (index) { return !seen.has(index); })
        };
      } catch (error) {
        if (attempt === 0 && RETRYABLE_CODES.has(error && error.code)) {
          retryMessage = error.code;
          continue;
        }
        throw error;
      }
    }
    throw createError("ai/invalid-response", "AI 回傳格式不完整，請再試一次。");
  }

  window.AIItineraryResponseService = Object.freeze({ generate: generate });
})();