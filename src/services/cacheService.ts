import AsyncStorage from "@react-native-async-storage/async-storage";

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

export async function cacheSet<T>(
  key: string,
  data: T,
  ttlMs: number
): Promise<void> {
  try {
    const entry: CacheEntry<T> = { data, timestamp: Date.now() + ttlMs };
    await AsyncStorage.setItem(key, JSON.stringify(entry));
  } catch (err) {
    console.warn(`[Cache] Failed to write key "${key}":`, err);
  }
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const entry: CacheEntry<T> = JSON.parse(raw);
    if (Date.now() > entry.timestamp) {
      await AsyncStorage.removeItem(key);
      return null;
    }
    return entry.data;
  } catch (err) {
    console.warn(`[Cache] Failed to read key "${key}":`, err);
    return null;
  }
}

export async function cacheInvalidate(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch (err) {
    console.warn(`[Cache] Failed to invalidate key "${key}":`, err);
  }
}

export async function cacheClearAll(): Promise<void> {
  try {
    await AsyncStorage.clear();
  } catch (err) {
    console.warn("[Cache] Failed to clear all:", err);
  }
}
