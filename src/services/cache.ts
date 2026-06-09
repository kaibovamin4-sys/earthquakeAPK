import AsyncStorage from '@react-native-async-storage/async-storage';

interface CacheEntry<T> {
  data: T;
  expiry: number;
}

const DEFAULT_TTL_MS = 5 * 60 * 1000; // 5 minutes

export async function cacheGet<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    const entry: CacheEntry<T> = JSON.parse(raw);
    if (Date.now() > entry.expiry) {
      await AsyncStorage.removeItem(key);
      return null;
    }
    return entry.data;
  } catch {
    return null;
  }
}

export async function cacheSet<T>(
  key: string,
  data: T,
  ttl: number = DEFAULT_TTL_MS,
): Promise<void> {
  const entry: CacheEntry<T> = { data, expiry: Date.now() + ttl };
  await AsyncStorage.setItem(key, JSON.stringify(entry));
}

export async function cacheInvalidate(key: string): Promise<void> {
  await AsyncStorage.removeItem(key);
}

export async function cacheClearAll(): Promise<void> {
  await AsyncStorage.clear();
}
