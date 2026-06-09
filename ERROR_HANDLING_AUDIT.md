# Error Handling Audit — AI Geo Monitor (earthquakeAPK)

This document summarises the error-handling issues found by decompiling the
Hermes bytecode inside `application-*.apk`, and describes the fixes applied in
the reconstructed source files under `src/`.

---

## Issues Found

### 1. All Fetch Services — Errors Silently Swallowed

**Affected:** `_fetchEarthquakes`, `_fetchRegionalEarthquakes`,
`_fetchSolarFlares`, `_fetchKpIndex`, `_fetchHydrogenData`,
`_fetchCurrentWeather`, `_fetchWeatherForecast`

**Problem:** Every catch block extracts `error.message` (or falls back to
`"Unknown error"`), stores it in the `FetchResult.error` field, and returns
**without any logging**. No `console.error`, no telemetry, nothing. When
a network request fails or an API returns an error, there is zero
observable trace in Logcat / Metro console.

**Fix:** Added `console.error('[ServiceName] <context>:', err)` in every
catch block so errors are always visible in development tools.

---

### 2. Mock Data Masks Real Failures

**Affected:** All fetch services

**Problem:** When a fetch fails, the catch block returns mock/generated
data with `fromCache: true`. The caller cannot distinguish between "real
cached data" and "synthetic mock data generated because the network is
down." Users see plausible-looking data that is completely fabricated.

**Fix:** The catch blocks now first attempt to retrieve stale cache data.
If stale data exists, `fromCache: true` is returned (truthful). If no
cache exists, mock data is returned with `fromCache: false`, and the
`error` field is non-null — callers can check both fields to know the
data is mocked.

---

### 3. `_fetchWeatherData` — No Try-Catch at All

**Affected:** `weatherService.ts` → `fetchWeatherData`

**Problem:** The function calls `Promise.all([fetchCurrentWeather,
fetchWeatherForecast])` with **no surrounding try-catch**. While each
sub-fetch has its own catch, if an error occurs *between* the
`Promise.all` resolution and the return (e.g. during result
destructuring, or if the cache layer throws unexpectedly), the error
propagates as an **unhandled rejection**.

**Fix:** Wrapped the entire function body in try-catch. Errors are logged
and returned as `{ data: null, error: message }`.

---

### 4. `_fetchWeatherData` — Partial Error Loss

**Affected:** `weatherService.ts` → `fetchWeatherData`

**Problem:** When both current and forecast are fetched, the combined
result picks the error from the current result first (`currentResult.error
?? forecastResult.error`). If the current fetch succeeds but the
forecast fails, the forecast error is discarded.

**Fix:** Both errors are now joined: `[currentResult.error,
forecastResult.error].filter(Boolean).join('; ')`.

---

### 5. `refreshData` — Unhandled Promise Rejection

**Affected:** `useMonitorStore.ts` → `refreshData`

**Problem:** The catch block in `refreshData` sets `isLoading: false` and
then **re-throws the error** (`throw r1`). Since `refreshData` is called
from React event handlers and `useEffect` callbacks (which do not
`.catch()` the returned promise), this re-throw becomes an **unhandled
promise rejection**, which can crash the app on some React Native
versions.

**Fix:** The error is now caught, logged via `console.error`, and
surfaced through a new `lastError` state field. The UI can display a
toast/banner. The error is **not** re-thrown.

---

### 6. `refreshData` → `runAnalysis` — Fire-and-Forget

**Affected:** `useMonitorStore.ts` → `refreshData` calls `runAnalysis`

**Problem:** After a successful data refresh, `runAnalysis()` is called
inline with no error handling. If the analysis computation throws (e.g.
division by zero in Pearson correlation, or accessing `.length` on
`undefined`), the error propagates up and overrides the data-refresh
success.

**Fix:** `runAnalysis()` is now wrapped in its own try-catch. Failures
are logged but do not prevent the refreshed data from being committed to
the store.

---

### 7. `GeminiChat.send` — Generic Error Message

**Affected:** `GeminiChat.tsx` → `send`

**Problem:** The catch block shows a single hardcoded Russian string
(`"Ошибка соединения."` — "Connection error.") for **all** failure
modes: network down, API key invalid (401), rate limit (429), malformed
response, etc. The actual error object is discarded, making debugging
impossible.

**Fix:** The error is now logged via `console.error`. The user-facing
message is differentiated:
- **429** → "Rate limit exceeded. Please wait …"
- **401/403** → "API key is invalid or expired …"
- **Network failure** → "Network connection error …"
- **Other** → The actual error message is shown.

---

### 8. `GeminiChat.send` — No `response.ok` Check

**Affected:** `GeminiChat.tsx` → `send`

**Problem:** After calling `fetch()` to the Gemini API, the code
immediately calls `response.json()` without checking `response.ok`. If
the API returns `HTTP 429` with a JSON body, the code parses it
successfully but then falls through to the optional-chaining check on
`candidates`, which returns `null`. The user sees a vague "Could not get
a response" message with no clue that the API rejected the request.

**Fix:** Added an explicit `if (!response.ok)` check that extracts the
error body and throws a descriptive `Error`.

---

### 9. `_fetchCurrentWeather` — `fromCache: true` for Mock Data

**Affected:** `weatherService.ts` → `fetchCurrentWeather`

**Problem:** The catch block returns `{ data: generateMockWeather(),
fromCache: true }`. This is a lie — the data was not read from the cache;
it was freshly generated. Downstream code that trusts `fromCache` will
incorrectly believe it is showing real historical data.

**Fix:** Changed to `fromCache: false` when returning mock data.

---

## Summary of Changes

| File | Type | Change |
|------|------|--------|
| `src/services/cacheService.ts` | New | Cache helper with `console.warn` on failures |
| `src/services/types.ts` | New | Shared TypeScript interfaces |
| `src/services/earthquakeService.ts` | New | USGS fetch with proper logging & stale-cache fallback |
| `src/services/solarService.ts` | New | NASA DONKI fetch with logging & data-quality warnings |
| `src/services/kpService.ts` | New | NOAA Kp fetch with logging & parse warnings |
| `src/services/hydrogenService.ts` | New | ThingSpeak H₂ fetch with logging |
| `src/services/weatherService.ts` | New | OWM fetch with try-catch on `Promise.all`, merged errors |
| `src/store/useMonitorStore.ts` | New | Zustand store with `lastError` field, no re-throw |
| `src/components/GeminiChat.tsx` | New | Chat with `response.ok` check, differentiated errors |
