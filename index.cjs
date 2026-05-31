"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.usePersistentState = usePersistentState;
const react_1 = require("react");
const isServer = typeof window === "undefined";
function defaultSerializer(value) {
    return JSON.stringify(value);
}
function defaultDeserializer(value) {
    return JSON.parse(value);
}
function getStorage(type = "local") {
    if (isServer)
        return null;
    try {
        return type === "session" ? window.sessionStorage : window.localStorage;
    }
    catch (_a) {
        return null;
    }
}
function toStoredValue(raw, deserializer) {
    try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object" || !("value" in parsed))
            return null;
        const expiresAt = typeof parsed.expiresAt === "number" ? parsed.expiresAt : null;
        const rawValue = parsed.value;
        const value = typeof rawValue === "string" ? deserializer(rawValue) : rawValue;
        return { value, expiresAt };
    }
    catch (_a) {
        return null;
    }
}
function readFromStorage(key, deserializer, storage) {
    if (!storage)
        return null;
    try {
        const raw = storage.getItem(key);
        if (!raw)
            return null;
        return toStoredValue(raw, deserializer);
    }
    catch (_a) {
        return null;
    }
}
function getExpiryTimestamp(expiryMinutes) {
    if (typeof expiryMinutes !== "number")
        return null;
    if (expiryMinutes <= 0)
        return Date.now();
    return Date.now() + expiryMinutes * 60 * 1000;
}
function writeToStorage(key, value, expiryMinutes, serializer, storage) {
    if (!storage)
        return;
    try {
        const payload = {
            value: serializer(value),
            expiresAt: getExpiryTimestamp(expiryMinutes),
        };
        storage.setItem(key, JSON.stringify(payload));
    }
    catch (_a) {
        console.warn(`[react-persist-state] Failed to write key "${key}" to ${storage === window.sessionStorage ? "sessionStorage" : "localStorage"}.`);
    }
}
function removeFromStorage(key, storage) {
    if (!storage)
        return;
    try {
        storage.removeItem(key);
    }
    catch (_a) {
    }
}
function isExpired(expiresAt) {
    return typeof expiresAt === "number" && Date.now() > expiresAt;
}
function resolveInitialState(key, defaultValue, deserializer, storage) {
    if (isServer) {
        return { value: defaultValue, skipNextPersist: false };
    }
    const stored = readFromStorage(key, deserializer, storage);
    if (!stored) {
        return { value: defaultValue, skipNextPersist: false };
    }
    if (isExpired(stored.expiresAt)) {
        removeFromStorage(key, storage);
        return { value: defaultValue, skipNextPersist: true };
    }
    return { value: stored.value, skipNextPersist: false };
}
function usePersistentState(key, defaultValue, options = {}) {
    const { expiryMinutes, syncAcrossTabs = true, storageType = "local", serializer = defaultSerializer, deserializer = defaultDeserializer, } = options;
    const storage = getStorage(storageType);
    const initialStateRef = (0, react_1.useRef)(null);
    if (!initialStateRef.current) {
        initialStateRef.current = resolveInitialState(key, defaultValue, deserializer, storage);
    }
    const [state, setStateRaw] = (0, react_1.useState)(initialStateRef.current.value);
    const skipNextPersistRef = (0, react_1.useRef)(initialStateRef.current.skipNextPersist);
    const resetToDefault = (0, react_1.useCallback)(() => {
        skipNextPersistRef.current = true;
        setStateRaw(defaultValue);
    }, [defaultValue]);
    (0, react_1.useEffect)(() => {
        if (isServer)
            return;
        if (skipNextPersistRef.current) {
            skipNextPersistRef.current = false;
            return;
        }
        writeToStorage(key, state, expiryMinutes, serializer, storage);
    }, [key, state, expiryMinutes, serializer, storage]);
    (0, react_1.useEffect)(() => {
        if (isServer || !syncAcrossTabs || storageType !== "local")
            return;
        function handleStorageEvent(event) {
            if (event.key !== key)
                return;
            if (event.newValue === null) {
                removeFromStorage(key, storage);
                resetToDefault();
                return;
            }
            const stored = toStoredValue(event.newValue, deserializer);
            if (!stored)
                return;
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
    (0, react_1.useEffect)(() => {
        if (isServer || typeof expiryMinutes !== "number")
            return;
        const stored = readFromStorage(key, deserializer, storage);
        if (stored && isExpired(stored.expiresAt)) {
            removeFromStorage(key, storage);
            resetToDefault();
        }
    }, [key, expiryMinutes, deserializer, resetToDefault, storage]);
    (0, react_1.useEffect)(() => {
        if (isServer || typeof expiryMinutes !== "number")
            return;
        const stored = readFromStorage(key, deserializer, storage);
        if (!stored || typeof stored.expiresAt !== "number")
            return;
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
    const setState = (0, react_1.useCallback)((valueOrUpdater) => {
        setStateRaw((prev) => typeof valueOrUpdater === "function"
            ? valueOrUpdater(prev)
            : valueOrUpdater);
    }, []);
    const clear = (0, react_1.useCallback)(() => {
        if (!isServer)
            removeFromStorage(key, storage);
        resetToDefault();
    }, [key, resetToDefault, storage]);
    return [state, setState, clear];
}
exports.default = usePersistentState;
