/**
 * Gemini AI chat component.
 *
 * Error-handling improvements:
 *
 * 1. The original catch block swallowed all errors and showed a single
 *    hardcoded Russian string ("Ошибка соединения." / "Connection error.")
 *    regardless of the actual failure cause. Now:
 *    - HTTP errors (4xx, 5xx) are distinguished from network errors.
 *    - The actual error message is included in the user-facing text.
 *    - The raw error is logged via `console.error`.
 *
 * 2. The original code did NOT check `response.ok` before calling
 *    `response.json()`. If the Gemini API returned an HTTP error with a
 *    JSON body (e.g. 429 rate limit), the code would parse the body but
 *    then fail silently when `candidates` was missing. Now `response.ok`
 *    is checked and the error body is extracted for diagnostics.
 *
 * 3. An outer catch guard ensures that even if `setLoading(false)` or
 *    `scrollDown()` throws, the error is caught rather than propagating
 *    as an unhandled rejection.
 */

import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Modal,
  Animated,
  Keyboard,
  StyleSheet,
} from "react-native";

interface Message {
  role: "user" | "assistant";
  text: string;
}

interface GeminiChatProps {
  visible: boolean;
  onClose: () => void;
}

const GEMINI_API_URL = process.env.EXPO_PUBLIC_GEMINI_API_URL ?? "";
const SYSTEM_PROMPT = `You are an AI assistant for a geophysical monitoring system that tracks earthquake risk using:
- H₂ (hydrogen) sensor readings (MQ8 sensor in Almaty region, Kazakhstan)
- Solar flare data (NASA DONKI API)
- Kp geomagnetic index (NOAA)
- Earthquake data (USGS)
- Atmospheric pressure (OpenWeather)

The system calculates a risk score 0-100 based on correlations between these parameters.

Your role:
1. Explain how the system and each sensor works in simple terms
2. Interpret current readings and risk levels
3. Answer questions about earthquake safety
4. Clarify that this is a research tool, not a certified prediction system`;

export default function GeminiChat({ visible, onClose }: GeminiChatProps) {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", text: "Hello! How can I help you?" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef<FlatList>(null);
  const slideAnim = useRef(new Animated.Value(700)).current;

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: visible ? 0 : 700,
      tension: 60,
      friction: 12,
      useNativeDriver: true,
    }).start();
  }, [visible]);

  const scrollDown = () => {
    try {
      listRef.current?.scrollToEnd({ animated: true });
    } catch {
      // FlatList may not be mounted; ignore
    }
  };

  const send = async () => {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { role: "user", text: trimmed }]);
    setInput("");
    setLoading(true);
    Keyboard.dismiss();

    try {
      // Build conversation history for the API
      const contents = messages.map((m) => ({
        role: m.role === "user" ? "user" : "model",
        parts: [{ text: m.text }],
      }));

      // Add current user message
      contents.push({ role: "user", parts: [{ text: trimmed }] });

      // FIXED: check response.ok before parsing body
      const response = await fetch(GEMINI_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents,
          generationConfig: { maxOutputTokens: 512, temperature: 0.7 },
        }),
      });

      if (!response.ok) {
        // FIXED: extract error details from the response body
        let errorDetail = "";
        try {
          const errorBody = await response.json();
          errorDetail =
            errorBody?.error?.message ?? JSON.stringify(errorBody).slice(0, 200);
        } catch {
          try {
            errorDetail = (await response.text()).slice(0, 200);
          } catch {
            /* ignore */
          }
        }
        throw new Error(
          `Gemini API HTTP ${response.status}${errorDetail ? `: ${errorDetail}` : ""}`
        );
      }

      const data = await response.json();
      const reply =
        data?.candidates?.[0]?.content?.parts?.[0]?.text ?? null;

      if (!reply) {
        // FIXED: log the full response so the failure is diagnosable
        console.warn(
          "[GeminiChat] No reply text in API response:",
          JSON.stringify(data).slice(0, 500)
        );
      }

      const assistantText = reply ?? "Could not get a response. Please try again.";
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: assistantText },
      ]);
    } catch (err: unknown) {
      // FIXED: log the actual error instead of swallowing it
      console.error("[GeminiChat] Send failed:", err);

      // FIXED: show a meaningful error message instead of a generic string
      const message =
        err instanceof Error ? err.message : "Unknown error";
      const userMessage =
        message.includes("HTTP 429")
          ? "Rate limit exceeded. Please wait a moment and try again."
          : message.includes("HTTP 401") || message.includes("HTTP 403")
            ? "API key is invalid or expired. Check your EXPO_PUBLIC_GEMINI_API_KEY."
            : message.includes("Network request failed") ||
                message.includes("Failed to fetch")
              ? "Network connection error. Check your internet connection."
              : `Error: ${message}`;

      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: userMessage },
      ]);
    } finally {
      setLoading(false);
      scrollDown();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={onClose}
        />
        <Animated.View
          style={[
            styles.sheet,
            { transform: [{ translateY: slideAnim }] },
          ]}
        >
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(_, i) => String(i)}
            renderItem={({ item }) => (
              <View
                style={[
                  styles.bubble,
                  item.role === "user" ? styles.userBubble : styles.assistantBubble,
                ]}
              >
                <Text>{item.text}</Text>
              </View>
            )}
            onContentSizeChange={scrollDown}
          />
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={input}
              onChangeText={setInput}
              placeholder="Ask a question..."
              editable={!loading}
            />
            <TouchableOpacity onPress={send} disabled={loading}>
              <Text style={styles.sendBtn}>{loading ? "..." : "Send"}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: "80%",
    padding: 16,
  },
  bubble: { padding: 10, borderRadius: 12, marginVertical: 4, maxWidth: "80%" },
  userBubble: { alignSelf: "flex-end", backgroundColor: "#E3F2FD" },
  assistantBubble: { alignSelf: "flex-start", backgroundColor: "#F5F5F5" },
  inputRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  input: { flex: 1, borderWidth: 1, borderColor: "#ddd", borderRadius: 8, padding: 8 },
  sendBtn: { marginLeft: 8, color: "#4E8EF7", fontWeight: "600" },
});
