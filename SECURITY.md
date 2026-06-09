# Security Policy

## Reporting Vulnerabilities

If you discover a security vulnerability, please report it responsibly by emailing the repository owner rather than opening a public issue.

## Secret Management

This project uses environment variables for API keys and credentials. **Never commit secrets to this repository.**

### Required Environment Variables

Create a `.env.local` file (already in `.gitignore`) with:

```env
# Google Gemini AI API key — proxy through backend in production
EXPO_PUBLIC_GEMINI_API_KEY=your_key_here

# OpenWeatherMap API key
EXPO_PUBLIC_OPENWEATHERMAP_KEY=your_key_here

# NASA API key (get one at https://api.nasa.gov)
EXPO_PUBLIC_NASA_API_KEY=your_key_here

# ThingSpeak API key
EXPO_PUBLIC_THINGSPEAK_KEY=your_key_here

# Backend server URL (MUST be HTTPS in production)
EXPO_PUBLIC_SERVER_URL=https://your-server.example.com
```

### Best Practices

1. **Never use `EXPO_PUBLIC_*` for sensitive keys in production** — these are compiled into the JS bundle and extractable by anyone who downloads the APK.
2. **Use a backend proxy** for all third-party API calls that require authentication.
3. **Use Android Keystore** for any credentials that must be stored on-device.
4. **Rotate credentials immediately** if you suspect they've been exposed.
5. **Use HTTPS exclusively** — never connect to HTTP endpoints in production.

## Network Security

Production builds must include an `android/app/src/main/res/xml/network_security_config.xml`:

```xml
<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="false">
        <trust-anchors>
            <certificates src="system" />
        </trust-anchors>
    </base-config>
</network-security-config>
```

And reference it in `AndroidManifest.xml`:
```xml
<application
    android:networkSecurityConfig="@xml/network_security_config"
    ...>
```
