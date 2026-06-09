# Security Audit Report — AI Geo Monitor APK

**Date:** 2026-06-09  
**Package:** `com.aigeomonitor` (v1.0, versionCode 1)  
**Framework:** React Native (Expo SDK 51, Hermes engine)  
**Target SDK:** 34 (Android 14)

---

## Executive Summary

This audit analyzed the compiled APK binary (`application-49d80120-237c-4ece-af4b-858037184021.apk`) since no source code is present in the repository. The analysis extracted and examined the AndroidManifest, Hermes bytecode string table, DEX files, and app configuration.

**Critical issues found: 3 | High: 3 | Medium: 3 | Low: 2**

---

## Critical Findings

### 1. Hardcoded Internal Server IP Address
- **Severity:** CRITICAL
- **Location:** Hermes bundle string table (offset ~430193)
- **Finding:** `http://192.168.80.149:5055`
- **Impact:** Exposes internal network topology. Port 5055 is commonly used by GPS tracking servers (e.g., Traccar). An attacker can map internal infrastructure and potentially access the service if on the same network.
- **Recommendation:** Use environment variables or a remote config service. Never embed private IPs in production builds.

### 2. Potential Hardcoded Credential/Token
- **Severity:** CRITICAL
- **Location:** Hermes bundle string table (offset ~430218)
- **Finding:** 90-character hex string (`62641afc9ab487008e996a5c5865e56c...`) adjacent to the internal server IP
- **Impact:** If this is an API token or server credential, anyone who decompiles the APK can extract it and impersonate the app or access backend services.
- **Recommendation:** Store credentials server-side or use secure key storage (Android Keystore). Rotate this credential immediately if it is a live secret.

### 3. Cleartext HTTP Traffic Allowed
- **Severity:** CRITICAL
- **Location:** AndroidManifest.xml — no `android:usesCleartextTraffic="false"` and no `networkSecurityConfig`
- **Finding:** The app can send/receive data over unencrypted HTTP (confirmed by the `http://192.168.80.149:5055` endpoint).
- **Impact:** Network traffic is vulnerable to man-in-the-middle (MITM) attacks. Credentials, API keys, and user data transmitted in plaintext can be intercepted.
- **Recommendation:** Set `android:usesCleartextTraffic="false"` and add a `network_security_config.xml` that only permits HTTPS.

---

## High Findings

### 4. Gemini API Key Exposure Risk
- **Severity:** HIGH
- **Location:** Bundle string table (offset ~433619)
- **Finding:** Error message reads: `"Add EXPO_PUBLIC_GEMINI_API_KEY to .env.local to enable chat."`  
  API endpoint: `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=`
- **Impact:** Any `EXPO_PUBLIC_*` environment variable is compiled directly into the JavaScript bundle at build time. If a Gemini API key is set, it will be extractable from the APK by anyone. The key grants access to Google's generative AI API, potentially incurring charges.
- **Recommendation:** Proxy AI API calls through your own backend server. Never embed AI service keys in client-side code.

### 5. Overly Broad Permissions
- **Severity:** HIGH
- **Location:** AndroidManifest.xml
- **Finding:** The app requests:
  - `SYSTEM_ALERT_WINDOW` — draw over other apps (unnecessary for an earthquake monitor)
  - `READ_EXTERNAL_STORAGE` / `WRITE_EXTERNAL_STORAGE` — full file system access
  - `VIBRATE` — minor, acceptable for alerts
- **Impact:** Excessive permissions increase the attack surface and may trigger user distrust. If compromised, the app could overlay phishing UIs or exfiltrate files.
- **Recommendation:** Remove `SYSTEM_ALERT_WINDOW` unless absolutely needed. Replace broad storage permissions with scoped storage (`READ_MEDIA_*` for SDK 33+).

### 6. Multiple API Keys Required Without Backend Proxy
- **Severity:** HIGH
- **Location:** Bundle string table
- **Finding:** The app directly calls:
  - `https://api.nasa.gov/DONKI/FLR` (with `api_key=` parameter)
  - `https://api.openweathermap.org/data/2.5` (with `appid=` parameter)
  - `https://api.thingspeak.com/channels`
  - `https://services.swpc.noaa.gov/json/geomag/kp_index_1m.json`
  
  URL templates like `&api_key=` and `&appid=` are present, meaning API keys are concatenated at runtime.
- **Impact:** If keys are embedded in the bundle (via `EXPO_PUBLIC_*` vars), they are trivially extractable. Attackers can abuse them for quota exhaustion or unauthorized access.
- **Recommendation:** Route all third-party API calls through a backend proxy that holds the keys server-side.

---

## Medium Findings

### 7. React Native DevSettingsActivity Present
- **Severity:** MEDIUM
- **Location:** AndroidManifest.xml
- **Finding:** `com.facebook.react.devsupport.DevSettingsActivity` is declared (though `exported="false"`).
- **Impact:** While not directly exploitable from outside the app, its presence in a production build may indicate the app was not built in release mode with dev features stripped.
- **Recommendation:** Ensure production builds use `--variant release` and strip dev support entirely.

### 8. No Certificate Pinning
- **Severity:** MEDIUM
- **Finding:** No network security configuration or certificate pinning detected.
- **Impact:** The app trusts any CA-signed certificate, making it vulnerable to MITM attacks via rogue certificates (e.g., on corporate or compromised networks).
- **Recommendation:** Implement certificate pinning for your backend endpoints using `network_security_config.xml` or a library like TrustKit.

### 9. EAS Project ID and Build Metadata Exposed
- **Severity:** MEDIUM
- **Location:** `assets/app.config`
- **Finding:** Contains `"projectId":"69a62142-23af-47d0-9953-bffe80659634"`, owner: `nykexx`, slug: `ai-geo-monitor`
- **Impact:** Attackers can identify the Expo project and potentially push OTA updates if EAS credentials are compromised.
- **Recommendation:** Restrict EAS update permissions and enable update signing.

---

## Low Findings

### 10. APK Not Signed for Production Distribution
- **Severity:** LOW  
- **Finding:** APK is stored directly in the Git repository (70 MB binary).
- **Impact:** Git is not appropriate for binary distribution. No way to verify the APK hasn't been tampered with. Binary bloats the repo history permanently.
- **Recommendation:** Use GitHub Releases for APK distribution. Add the APK to `.gitignore`. Sign with a verified keystore.

### 11. `debuggerHost` Reference Present
- **Severity:** LOW
- **Location:** Bundle string table (offset ~765582)
- **Finding:** Reference to `debuggerHost` configuration.
- **Impact:** Minimal in production if not active, but indicates debug infrastructure code is bundled.
- **Recommendation:** Strip debug code in production builds.

---

## Recommendations Summary

| Priority | Action |
|----------|--------|
| **Immediate** | Rotate any credentials embedded in the APK (the 90-char hex token, any API keys) |
| **Immediate** | Remove the hardcoded internal IP (`192.168.80.149:5055`) from source code |
| **Immediate** | Add `network_security_config.xml` blocking cleartext traffic |
| **Short-term** | Move all API keys to a backend proxy service |
| **Short-term** | Remove unnecessary permissions (`SYSTEM_ALERT_WINDOW`, broad storage) |
| **Short-term** | Ensure production builds strip React Native dev tools |
| **Medium-term** | Implement certificate pinning for backend connections |
| **Medium-term** | Set up proper CI/CD with signed release builds |
| **Medium-term** | Remove APK from git, use GitHub Releases instead |

---

## Notes

- **SQL Injection:** Not applicable — no evidence of direct database queries in the client app (uses REST APIs).
- **CORS:** Not applicable to native mobile apps (CORS is a browser-enforced policy).
- **Unvalidated Input:** Cannot fully assess without source code, but API URL construction with user-provided params (lat/lon) should be validated server-side.
- **Missing Authentication:** The app calls public APIs (USGS, NOAA) that don't require auth, and keyed APIs (NASA, OpenWeatherMap, Gemini) where auth = API key. No evidence of user authentication flows.
