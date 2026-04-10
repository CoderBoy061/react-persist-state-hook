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
function readFromStorage(key, deserializer) {
    try {
        const raw = window.localStorage.getItem(key);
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
function writeToStorage(key, value, expiryMinutes, serializer) {
    try {
        const payload = {
            value: serializer(value),
            expiresAt: getExpiryTimestamp(expiryMinutes),
        };
        window.localStorage.setItem(key, JSON.stringify(payload));
    }
    catch (_a) {
        console.warn(`[react-persist-state] Failed to write key "${key}" to localStorage.`);
    }
}
function removeFromStorage(key) {
    try {
        window.localStorage.removeItem(key);
    }
    catch (_a) {
    }
}
function isExpired(expiresAt) {
    return typeof expiresAt === "number" && Date.now() > expiresAt;
}
function resolveInitialState(key, defaultValue, deserializer) {
    if (isServer) {
        return { value: defaultValue, skipNextPersist: false };
    }
    const stored = readFromStorage(key, deserializer);
    if (!stored) {
        return { value: defaultValue, skipNextPersist: false };
    }
    if (isExpired(stored.expiresAt)) {
        removeFromStorage(key);
        return { value: defaultValue, skipNextPersist: true };
    }
    return { value: stored.value, skipNextPersist: false };
}
function usePersistentState(key, defaultValue, options = {}) {
    const { expiryMinutes, syncAcrossTabs = true, serializer = defaultSerializer, deserializer = defaultDeserializer, } = options;
    const initialStateRef = (0, react_1.useRef)(null);
    if (!initialStateRef.current) {
        initialStateRef.current = resolveInitialState(key, defaultValue, deserializer);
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
        writeToStorage(key, state, expiryMinutes, serializer);
    }, [key, state, expiryMinutes, serializer]);
    (0, react_1.useEffect)(() => {
        if (isServer || !syncAcrossTabs)
            return;
        function handleStorageEvent(event) {
            if (event.key !== key)
                return;
            if (event.newValue === null) {
                removeFromStorage(key);
                resetToDefault();
                return;
            }
            const stored = toStoredValue(event.newValue, deserializer);
            if (!stored)
                return;
            if (isExpired(stored.expiresAt)) {
                removeFromStorage(key);
                resetToDefault();
                return;
            }
            setStateRaw(stored.value);
        }
        window.addEventListener("storage", handleStorageEvent);
        return () => window.removeEventListener("storage", handleStorageEvent);
    }, [key, syncAcrossTabs, deserializer, resetToDefault]);
    (0, react_1.useEffect)(() => {
        if (isServer || typeof expiryMinutes !== "number")
            return;
        const stored = readFromStorage(key, deserializer);
        if (stored && isExpired(stored.expiresAt)) {
            removeFromStorage(key);
            resetToDefault();
        }
    }, [key, expiryMinutes, deserializer, resetToDefault]);
    (0, react_1.useEffect)(() => {
        if (isServer || typeof expiryMinutes !== "number")
            return;
        const stored = readFromStorage(key, deserializer);
        if (!stored || typeof stored.expiresAt !== "number")
            return;
        const timeoutMs = stored.expiresAt - Date.now();
        if (timeoutMs <= 0) {
            removeFromStorage(key);
            resetToDefault();
            return;
        }
        const timer = window.setTimeout(() => {
            removeFromStorage(key);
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
            removeFromStorage(key);
        resetToDefault();
    }, [key, resetToDefault]);
    return [state, setState, clear];
}
exports.default = usePersistentState;
