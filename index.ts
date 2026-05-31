import {
  useState,
  useEffect,
  useCallback,
  useRef,
  type Dispatch,
  type SetStateAction,
} from "react";

export interface PersistOptions<T> {
  /**
   * Expiry duration in minutes. After this time the stored value is cleared
   * and the hook resets to the default value.
   */
  expiryMinutes?: number;

  /**
   * When true, state changes are synced across browser tabs in real time
   * using the StorageEvent API.
   * @default true
   */
  syncAcrossTabs?: boolean;

  /**
   * Underlying storage engine to persist state. `local` persists across tabs,
   * while `session` keeps data within the same browser tab session.
   * @default "local"
   */
  storageType?: StorageType;

  /**
   * Custom serializer for the value before writing to storage.
   * @default JSON.stringify
   */
  serializer?: (value: T) => string;

  /**
   * Custom deserializer for the stored value when reading from storage.
   * @default JSON.parse
   */
  deserializer?: (value: string) => T;
}

interface StoredValue<T> {
  value: T;
  expiresAt: number | null;
}

interface RawStoredValue {
  value: unknown;
  expiresAt: unknown;
}

interface InitialState<T> {
  value: T;
  skipNextPersist: boolean;
}

export type StorageType = "local" | "session";

type SetValue<T> = Dispatch<SetStateAction<T>>;

const isServer = typeof window === "undefined";

function defaultSerializer<T>(value: T): string {
  return JSON.stringify(value);
}

function defaultDeserializer<T>(value: string): T {
  return JSON.parse(value) as T;
}

function getStorage(type: StorageType = "local"): Storage | null {
  if (isServer) return null;
  try {
    return type === "session" ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}

function toStoredValue<T>(
  raw: string,
  deserializer: (value: string) => T,
): StoredValue<T> | null {
  try {
    const parsed = JSON.parse(raw) as Partial<RawStoredValue>;
    if (!parsed || typeof parsed !== "object" || !("value" in parsed))
      return null;

    const expiresAt =
      typeof parsed.expiresAt === "number" ? parsed.expiresAt : null;
    const rawValue = parsed.value;

    // Backward compatible: old payloads may have non-string "value".
    const value =
      typeof rawValue === "string" ? deserializer(rawValue) : (rawValue as T);

    return { value, expiresAt };
  } catch {
    return null;
  }
}

function readFromStorage<T>(
  key: string,
  deserializer: (value: string) => T,
  storage: Storage | null,
): StoredValue<T> | null {
  if (!storage) return null;

  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    return toStoredValue(raw, deserializer);
  } catch {
    return null;
  }
}

function getExpiryTimestamp(expiryMinutes?: number): number | null {
  if (typeof expiryMinutes !== "number") return null;
  if (expiryMinutes <= 0) return Date.now();
  return Date.now() + expiryMinutes * 60 * 1000;
}

function writeToStorage<T>(
  key: string,
  value: T,
  expiryMinutes: number | undefined,
  serializer: (value: T) => string,
  storage: Storage | null,
): void {
  if (!storage) return;

  try {
    const payload = {
      value: serializer(value),
      expiresAt: getExpiryTimestamp(expiryMinutes),
    };
    storage.setItem(key, JSON.stringify(payload));
  } catch {
    // Storage may be unavailable (private mode, quota exceeded)
    console.warn(
      `[react-persist-state] Failed to write key "${key}" to ${
        storage === window.sessionStorage ? "sessionStorage" : "localStorage"
      }.`,
    );
  }
}

function removeFromStorage(key: string, storage: Storage | null): void {
  if (!storage) return;

  try {
    storage.removeItem(key);
  } catch {
    // silently fail
  }
}

function isExpired(expiresAt: number | null): boolean {
  return typeof expiresAt === "number" && Date.now() > expiresAt;
}

function resolveInitialState<T>(
  key: string,
  defaultValue: T,
  deserializer: (value: string) => T,
  storage: Storage | null,
): InitialState<T> {
  if (isServer) {
    return { value: defaultValue, skipNextPersist: false };
  }

  const stored = readFromStorage<T>(key, deserializer, storage);
  if (!stored) {
    return { value: defaultValue, skipNextPersist: false };
  }

  if (isExpired(stored.expiresAt)) {
    removeFromStorage(key, storage);
    return { value: defaultValue, skipNextPersist: true };
  }

  return { value: stored.value, skipNextPersist: false };
}

/**
 * usePersistentState
 *
 * A drop-in replacement for React.useState that automatically persists
 * state to localStorage with support for expiry, cross-tab sync, and SSR.
 *
 * @param key          Unique localStorage key
 * @param defaultValue Initial/fallback value
 * @param options      Configuration options
 */
export function usePersistentState<T>(
  key: string,
  defaultValue: T,
  options: PersistOptions<T> = {},
): [T, SetValue<T>, () => void] {
  const {
    expiryMinutes,
    syncAcrossTabs = true,
    storageType = "local",
    serializer = defaultSerializer,
    deserializer = defaultDeserializer,
  } = options;

  const storage = getStorage(storageType);
  const initialStateRef = useRef<InitialState<T> | null>(null);
  if (!initialStateRef.current) {
    initialStateRef.current = resolveInitialState(
      key,
      defaultValue,
      deserializer,
      storage,
    );
  }

  const [state, setStateRaw] = useState<T>(initialStateRef.current.value);

  // Prevent immediate re-persist after explicit clear, expiry, or external removal.
  const skipNextPersistRef = useRef(initialStateRef.current.skipNextPersist);

  const resetToDefault = useCallback(() => {
    skipNextPersistRef.current = true;
    setStateRaw(defaultValue);
  }, [defaultValue]);

  useEffect(() => {
    if (isServer) return;
    if (skipNextPersistRef.current) {
      skipNextPersistRef.current = false;
      return;
    }
    writeToStorage(key, state, expiryMinutes, serializer, storage);
  }, [key, state, expiryMinutes, serializer, storage]);

  useEffect(() => {
    if (isServer || !syncAcrossTabs || storageType !== "local") return;

    function handleStorageEvent(event: StorageEvent) {
      if (event.key !== key) return;

      if (event.newValue === null) {
        removeFromStorage(key, storage);
        resetToDefault();
        return;
      }

      const stored = toStoredValue<T>(event.newValue, deserializer);
      if (!stored) return;

      if (isExpired(stored.expiresAt)) {
        removeFromStorage(key, storage);
        resetToDefault();
        return;
      }

      setStateRaw(stored.value);
    }

    window.addEventListener("storage", handleStorageEvent);
    return () => window.removeEventListener("storage", handleStorageEvent);
  }, [key, syncAcrossTabs, storageType, deserializer, resetToDefault, storage]);

  useEffect(() => {
    if (isServer || typeof expiryMinutes !== "number") return;

    const stored = readFromStorage<T>(key, deserializer, storage);
    if (stored && isExpired(stored.expiresAt)) {
      removeFromStorage(key, storage);
      resetToDefault();
    }
  }, [key, expiryMinutes, deserializer, resetToDefault, storage]);

  // Live auto-expiry in the current tab.
  // Without this timer, expiry is only enforced on mount or storage events.
  useEffect(() => {
    if (isServer || typeof expiryMinutes !== "number") return;

    const stored = readFromStorage<T>(key, deserializer, storage);
    if (!stored || typeof stored.expiresAt !== "number") return;

    const timeoutMs = stored.expiresAt - Date.now();

    if (timeoutMs <= 0) {
      removeFromStorage(key, storage);
      resetToDefault();
      return;
    }

    const timer = window.setTimeout(() => {
      removeFromStorage(key, storage);
      resetToDefault();
    }, timeoutMs);

    return () => window.clearTimeout(timer);
  }, [key, state, expiryMinutes, deserializer, resetToDefault]);

  const setState: SetValue<T> = useCallback((valueOrUpdater) => {
    setStateRaw((prev) =>
      typeof valueOrUpdater === "function"
        ? (valueOrUpdater as (prev: T) => T)(prev)
        : valueOrUpdater,
    );
  }, []);

  const clear = useCallback(() => {
    if (!isServer) removeFromStorage(key, storage);
    resetToDefault();
  }, [key, resetToDefault, storage]);

  return [state, setState, clear];
}

export default usePersistentState;
