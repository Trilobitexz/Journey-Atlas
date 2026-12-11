import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const serviceSource = readFileSync(new URL("../src/js/services/aiItineraryResponse.js", import.meta.url), "utf8");
const firebaseSource = readFileSync(new URL("../src/js/firebase.js", import.meta.url), "utf8");
const plannerSource = readFileSync(new URL("../src/js/modules/plannerView.js", import.meta.url), "utf8");
const indexSource = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const sandbox = { window: {} };
runInNewContext(serviceSource, sandbox);
const service = sandbox.window.AIItineraryResponseService;
const spots = [{ name: "A" }, { name: "B" }, { name: "C" }];
const validResponse = JSON.stringify({ days: [
  { spotIndexes: [0], theme: "文化散步", note: "留意開放資訊", routingRationale: "鄰近安排" },
  { spotIndexes: [1], theme: "城市探索", note: "保留休息時間", routingRationale: "依座標分組" }
] });

let requests = [];
const repaired = await service.generate({
  async generateContent(prompt) {
    requests.push(prompt);
    return { response: { text: () => requests.length === 1 ? "not json" : validResponse } };
  }
}, "base prompt", spots, 2);
assert.equal(requests.length, 2, "malformed structured output should get exactly one repair attempt");
assert.match(requests[1], /前一次回覆未通過行程格式或索引檢查/);
assert.equal(repaired.days.length, 2);
assert.deepEqual(Array.from(repaired.days[0].spotIndexes), [0]);
assert.deepEqual(Array.from(repaired.unplannedSpotIndexes), [2]);

requests = [];
const invalidFirst = JSON.stringify({ days: [
  { spotIndexes: [99] },
  { spotIndexes: [] }
] });
await service.generate({
  async generateContent() {
    requests.push(true);
    return { response: { text: () => requests.length === 1 ? invalidFirst : validResponse } };
  }
}, "base prompt", spots, 2);
assert.equal(requests.length, 2, "out-of-range and empty day assignments should retry once");

let networkCalls = 0;
await assert.rejects(service.generate({
  async generateContent() {
    networkCalls++;
    const error = new Error("network unavailable");
    error.code = "app/network-error";
    throw error;
  }
}, "base prompt", spots, 2), error => error.code === "app/network-error");
assert.equal(networkCalls, 1, "API errors should not be retried");

let invalidCalls = 0;
await assert.rejects(service.generate({
  async generateContent() {
    invalidCalls++;
    return { response: { text: () => JSON.stringify({ days: [
      { spotIndexes: [0, 1, 2, 0] },
      { spotIndexes: [1] }
    ] }) } };
  }
}, "base prompt", spots, 2), error => error.code === "ai/invalid-spots");
assert.equal(invalidCalls, 2, "invalid model indexes should fail after one repair attempt");

assert.ok(firebaseSource.indexOf("window.FirebaseAIReady = firebaseAIReadiness.promise") < firebaseSource.indexOf("document.head.appendChild(script)"), "AI readiness promise must exist before remote SDK scripts load");
assert.ok(firebaseSource.indexOf("window.FirebaseAuthReady = firebaseAuthReadiness.promise") < firebaseSource.indexOf("document.head.appendChild(script)"), "Auth readiness promise must exist before remote SDK scripts load");
assert.match(firebaseSource, /firebaseAIReadiness\.settle\(result\)/, "successful AI initialization must settle the shared promise");
assert.match(firebaseSource, /firebaseAuthReadiness\.settle\(user \|\| null\)/, "the initial Auth state must settle the shared promise");
assert.doesNotMatch(plannerSource, /btn-ai-itinerary|AI 產生行程|FirebaseAIPlanner\.generateItinerary/, "AI itinerary entry and generation call must be absent from the planner");
assert.match(firebaseSource, /firebase-ai\.js/, "Firebase AI Logic integration must remain enabled in the website code");
assert.match(indexSource, /firebase-ai-config\.js/, "Firebase AI Logic App Check configuration must remain loaded");
assert.match(firebaseSource, /ai\/firebase-sdk-unavailable/, "SDK load failures must settle the shared promise with a safe error");
assert.match(firebaseSource, /firebaseAIReadiness\.settle\(\{ available: false, error: aiError \}\)/, 'Firebase SDK load failure must settle AI readiness.');
assert.doesNotMatch(firebaseSource, /resolveFirebaseAIReady/, 'Firebase SDK fallback must not call an undefined readiness helper.');
console.log("Firebase AI recovery smoke check passed: early readiness, one structured-output retry, index validation, and no retry for API failures.");