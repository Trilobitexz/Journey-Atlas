import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const read = path => readFileSync(new URL(path, root), "utf8");
const firebaseSource = read("src/js/firebase.js");
const plannerSource = read("src/js/modules/plannerView.js");
const indexSource = read("index.html");
const serviceWorkerSource = read("sw.js");

assert.doesNotMatch(firebaseSource, /FirebaseAIPlanner|FirebaseAIReady|initializeFirebaseAI|firebase-ai\.js|GoogleAIBackend|firebase-ai-config|AppCheck/, "Firebase AI Logic and its App Check client wiring must be removed from the website.");
assert.doesNotMatch(plannerSource, /btn-ai-itinerary|AI 產生行程|FirebaseAIPlanner\.generateItinerary/, "The planner must not expose or call AI itinerary generation.");
assert.doesNotMatch(indexSource, /firebase-ai-config|aiItineraryResponse|FirebaseAIPlanner/, "The HTML must not load Firebase AI Logic client assets.");
assert.doesNotMatch(serviceWorkerSource, /firebase-ai-config|aiItineraryResponse/, "The service worker must not cache Firebase AI Logic client assets.");
assert.match(firebaseSource, /window\.FirebaseAuthReady = firebaseAuthReadiness\.promise/, "Firebase Auth readiness must remain available.");
assert.match(firebaseSource, /window\.firebaseFirestore = db/, "Firestore initialization must remain available.");
assert.match(indexSource, /src\/js\/firebase\.js\?v=157/, "The site must continue to load Firebase Auth and Firestore.");
console.log("Firebase AI removal smoke check passed: app integration removed; Firebase Auth and Firestore preserved.");
