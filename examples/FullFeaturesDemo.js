"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = FullFeaturesDemo;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const react_persist_state_hook_1 = require("react-persist-state-hook");
const dateSerializer = (value) => value.toISOString();
const dateDeserializer = (value) => new Date(value);
function createToken() {
    return `token_${Math.random().toString(36).slice(2, 10)}`;
}
function FullFeaturesDemo() {
    const [tokenExpiryMinutes, setTokenExpiryMinutes] = (0, react_1.useState)(0.05);
    const [tokenExpiryInput, setTokenExpiryInput] = (0, react_1.useState)("0.05");
    const [name, setName, clearName] = (0, react_persist_state_hook_1.usePersistentState)("demo:name", "Debabrata");
    const [profile, setProfile, clearProfile] = (0, react_persist_state_hook_1.usePersistentState)("demo:profile", {
        name: "Debabrata",
        role: "developer",
        darkMode: false,
    });
    const tokenOptions = (0, react_1.useMemo)(() => ({
        expiryMinutes: tokenExpiryMinutes,
        syncAcrossTabs: true,
    }), [tokenExpiryMinutes]);
    const sessionStorageOptions = {
        storageType: "session",
        syncAcrossTabs: false,
    };
    const [token, setToken, clearToken] = (0, react_persist_state_hook_1.usePersistentState)("demo:token", null, tokenOptions);
    const [sessionValue, setSessionValue, clearSessionValue] = (0, react_persist_state_hook_1.usePersistentState)("demo:session-value", null, sessionStorageOptions);
    const tokenRaw = typeof window !== "undefined" ? localStorage.getItem("demo:token") : null;
    const tokenRecord = tokenRaw
        ? JSON.parse(tokenRaw)
        : null;
    const tokenExpiresAtReadable = (tokenRecord === null || tokenRecord === void 0 ? void 0 : tokenRecord.expiresAt) != null
        ? new Date(tokenRecord.expiresAt).toLocaleTimeString()
        : "null";
    const [counter, setCounter, clearCounter] = (0, react_persist_state_hook_1.usePersistentState)("demo:counter", 0, {
        syncAcrossTabs: true,
    });
    const [localOnlyCounter, setLocalOnlyCounter, clearLocalOnlyCounter] = (0, react_persist_state_hook_1.usePersistentState)("demo:local-only-counter", 0, {
        syncAcrossTabs: false,
    });
    const [lastVisit, setLastVisit, clearLastVisit] = (0, react_persist_state_hook_1.usePersistentState)("demo:last-visit", new Date(), {
        serializer: dateSerializer,
        deserializer: dateDeserializer,
    });
    return ((0, jsx_runtime_1.jsxs)("main", { style: { fontFamily: "Arial, sans-serif", padding: 24, lineHeight: 1.5 }, children: [(0, jsx_runtime_1.jsx)("h1", { children: "react-persist-state: Complete Feature Demo" }), (0, jsx_runtime_1.jsx)("p", { children: "Open this app in two tabs to test cross-tab sync. Refresh the page to verify persistence." }), (0, jsx_runtime_1.jsx)("hr", {}), (0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsx)("h2", { children: "1) Basic String Persistence" }), (0, jsx_runtime_1.jsxs)("p", { children: ["Stored name: ", (0, jsx_runtime_1.jsx)("strong", { children: name })] }), (0, jsx_runtime_1.jsx)("button", { onClick: () => setName("Deb"), children: "Set \"Deb\"" }), " ", (0, jsx_runtime_1.jsx)("button", { onClick: () => setName("Alex"), children: "Set \"Alex\"" }), " ", (0, jsx_runtime_1.jsx)("button", { onClick: clearName, children: "Clear" })] }), (0, jsx_runtime_1.jsx)("hr", {}), (0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsx)("h2", { children: "2) Typed Object State (Generic Type)" }), (0, jsx_runtime_1.jsxs)("p", { children: ["Profile: ", (0, jsx_runtime_1.jsx)("strong", { children: profile.name }), " (", profile.role, ") | Dark mode:", " ", (0, jsx_runtime_1.jsx)("strong", { children: profile.darkMode ? "ON" : "OFF" })] }), (0, jsx_runtime_1.jsx)("button", { onClick: () => setProfile((prev) => ({
                            ...prev,
                            name: prev.name === "Debabrata" ? "D. Basak" : "Debabrata",
                        })), children: "Toggle Name" }), " ", (0, jsx_runtime_1.jsx)("button", { onClick: () => setProfile((prev) => ({
                            ...prev,
                            role: prev.role === "developer"
                                ? "designer"
                                : prev.role === "designer"
                                    ? "manager"
                                    : "developer",
                        })), children: "Cycle Role" }), " ", (0, jsx_runtime_1.jsx)("button", { onClick: () => setProfile((prev) => ({
                            ...prev,
                            darkMode: !prev.darkMode,
                        })), children: "Toggle Dark Mode" }), " ", (0, jsx_runtime_1.jsx)("button", { onClick: clearProfile, children: "Clear" })] }), (0, jsx_runtime_1.jsx)("hr", {}), (0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsx)("h2", { children: "3) Expiry + Sync Across Tabs" }), (0, jsx_runtime_1.jsxs)("p", { children: ["Token: ", (0, jsx_runtime_1.jsx)("strong", { children: token !== null && token !== void 0 ? token : "null" })] }), (0, jsx_runtime_1.jsxs)("label", { children: ["Expiry Minutes:", " ", (0, jsx_runtime_1.jsx)("input", { type: "number", step: "0.05", min: "0", value: tokenExpiryInput, onChange: (e) => {
                                    const next = e.target.value;
                                    setTokenExpiryInput(next);
                                    const parsed = Number(next);
                                    if (!Number.isNaN(parsed) && parsed >= 0) {
                                        setTokenExpiryMinutes(parsed);
                                    }
                                }, style: { width: 90 } })] }), (0, jsx_runtime_1.jsxs)("p", { children: ["Current options:", " ", (0, jsx_runtime_1.jsx)("code", { children: `{ expiryMinutes: ${tokenExpiryMinutes}, syncAcrossTabs: true }` })] }), (0, jsx_runtime_1.jsxs)("p", { children: ["Auto-clear happens after", " ", (0, jsx_runtime_1.jsxs)("strong", { children: [Math.round(tokenExpiryMinutes * 60), " seconds"] }), ". For quick testing, keep this around ", (0, jsx_runtime_1.jsx)("code", { children: "0.05" }), " (about 3 seconds)."] }), (0, jsx_runtime_1.jsxs)("p", { children: ["Stored payload: ", (0, jsx_runtime_1.jsx)("code", { children: tokenRaw !== null && tokenRaw !== void 0 ? tokenRaw : "null" })] }), (0, jsx_runtime_1.jsxs)("p", { children: [(0, jsx_runtime_1.jsx)("code", { children: "expiresAt" }), " (timestamp) is normal epoch milliseconds. Human time: ", (0, jsx_runtime_1.jsx)("strong", { children: tokenExpiresAtReadable })] }), (0, jsx_runtime_1.jsx)("button", { onClick: () => setToken(createToken()), children: "Create Token" }), " ", (0, jsx_runtime_1.jsx)("button", { onClick: clearToken, children: "Clear Token" })] }), (0, jsx_runtime_1.jsx)("hr", {}), (0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsx)("h2", { children: "4) Functional Updater + Cross-Tab Sync ON" }), (0, jsx_runtime_1.jsxs)("p", { children: ["Counter: ", (0, jsx_runtime_1.jsx)("strong", { children: counter })] }), (0, jsx_runtime_1.jsx)("button", { onClick: () => setCounter((prev) => prev + 1), children: "Increment" }), " ", (0, jsx_runtime_1.jsx)("button", { onClick: () => setCounter((prev) => prev - 1), children: "Decrement" }), " ", (0, jsx_runtime_1.jsx)("button", { onClick: () => setCounter(0), children: "Set 0" }), " ", (0, jsx_runtime_1.jsx)("button", { onClick: clearCounter, children: "Clear" })] }), (0, jsx_runtime_1.jsx)("hr", {}), (0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsx)("h2", { children: "5) Cross-Tab Sync OFF" }), (0, jsx_runtime_1.jsxs)("p", { children: ["Local-only counter: ", (0, jsx_runtime_1.jsx)("strong", { children: localOnlyCounter })] }), (0, jsx_runtime_1.jsx)("button", { onClick: () => setLocalOnlyCounter((prev) => prev + 1), children: "Increment" }), " ", (0, jsx_runtime_1.jsx)("button", { onClick: clearLocalOnlyCounter, children: "Clear" }), (0, jsx_runtime_1.jsxs)("p", { children: ["This one uses ", (0, jsx_runtime_1.jsx)("code", { children: "syncAcrossTabs: false" }), ", so changes stay in this tab."] })] }), (0, jsx_runtime_1.jsx)("hr", {}), (0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsx)("h2", { children: "6) Session Storage (Tab-Scoped)" }), (0, jsx_runtime_1.jsxs)("p", { children: ["Session-scoped value: ", (0, jsx_runtime_1.jsx)("strong", { children: sessionValue !== null && sessionValue !== void 0 ? sessionValue : "null" })] }), (0, jsx_runtime_1.jsx)("button", { onClick: () => setSessionValue(`session-${Date.now()}`), children: "Set Session Value" }), " ", (0, jsx_runtime_1.jsx)("button", { onClick: clearSessionValue, children: "Clear Session" }), (0, jsx_runtime_1.jsxs)("p", { children: ["Uses ", (0, jsx_runtime_1.jsx)("code", { children: "storageType: \"session\"" }), ", so the value persists only within this browser tab session."] })] }), (0, jsx_runtime_1.jsx)("hr", {}), (0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsx)("h2", { children: "7) Custom Serializer/Deserializer (Date)" }), (0, jsx_runtime_1.jsxs)("p", { children: ["Last visit: ", (0, jsx_runtime_1.jsx)("strong", { children: lastVisit.toLocaleString() })] }), (0, jsx_runtime_1.jsx)("button", { onClick: () => setLastVisit(new Date()), children: "Set Now" }), " ", (0, jsx_runtime_1.jsx)("button", { onClick: clearLastVisit, children: "Clear" }), (0, jsx_runtime_1.jsxs)("p", { children: ["Stored as ISO string via custom serializer, restored as", " ", (0, jsx_runtime_1.jsx)("code", { children: "Date" }), " via custom deserializer."] })] }), (0, jsx_runtime_1.jsx)("hr", {}), (0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsx)("h2", { children: "Option Type Reference" }), (0, jsx_runtime_1.jsx)("pre", { style: { background: "#f4f4f4", padding: 12, overflowX: "auto" }, children: `type PersistOptions<T> = {
  expiryMinutes?: number;
  syncAcrossTabs?: boolean; // default: true
  storageType?: "local" | "session"; // default: "local"
  serializer?: (value: T) => string;
  deserializer?: (value: string) => T;
};` })] })] }));
}
