import { useMemo, useState } from "react";
import {
  usePersistentState,
  type PersistOptions,
  type StorageType,
} from "react-persist-state-hook";

/**
 * FullFeaturesDemo
 * A single-page demo that shows all features of `usePersistentState`:
 * - basic persistence
 * - typed object state
 * - expiry
 * - cross-tab sync on/off
 * - custom serializer/deserializer
 * - functional updater
 * - clear function
 */

type Profile = {
  name: string;
  role: "developer" | "designer" | "manager";
  darkMode: boolean;
};

type SharedPersistOptions = Pick<
  PersistOptions<unknown>,
  "storageType" | "syncAcrossTabs"
>;

// Example serializer/deserializer pair for Date values.
const dateSerializer = (value: Date) => value.toISOString();
const dateDeserializer = (value: string) => new Date(value);

// Helper to quickly generate a fake token for the demo.
function createToken(): string {
  return `token_${Math.random().toString(36).slice(2, 10)}`;
}

export default function FullFeaturesDemo() {
  // UI-only states: lets users change expiry time live with safer parsing.
  const [tokenExpiryMinutes, setTokenExpiryMinutes] = useState(0.05);
  const [tokenExpiryInput, setTokenExpiryInput] = useState("0.05");
  const [storageType, setStorageType] = useState<StorageType>("local");

  const storageOptions = useMemo<SharedPersistOptions>(
    () => ({
      storageType,
      syncAcrossTabs: storageType === "local",
    }),
    [storageType],
  );

  const noSyncOptions = useMemo<SharedPersistOptions>(
    () => ({
      storageType,
      syncAcrossTabs: false,
    }),
    [storageType],
  );

  // 1) Basic string persistence with selected storage options.
  const [name, setName, clearName] = usePersistentState(
    "demo:name",
    "Debabrata",
    storageOptions,
  );

  // 2) Typed object persistence (generic type usage).
  const [profile, setProfile, clearProfile] = usePersistentState<Profile>(
    "demo:profile",
    {
      name: "Debabrata",
      role: "developer",
      darkMode: false,
    },
    storageOptions,
  );

  // 3) Expiry + cross-tab sync together using options.
  // This shows how to pass `expiryMinutes` and modify it from UI state.
  const [token, setToken, clearToken] = usePersistentState<string | null>(
    "demo:token",
    null,
    {
      ...storageOptions,
      expiryMinutes: tokenExpiryMinutes,
    },
  );

  const [sessionValue, setSessionValue, clearSessionValue] = usePersistentState<
    string | null
  >("demo:session-value", null, {
    storageType: "session",
    syncAcrossTabs: false,
  });

  const tokenRaw =
    typeof window !== "undefined"
      ? (storageType === "local" ? localStorage : sessionStorage).getItem(
          "demo:token",
        )
      : null;
  const tokenRecord = tokenRaw
    ? (JSON.parse(tokenRaw) as { value: string; expiresAt: number | null })
    : null;
  const tokenExpiresAtReadable =
    tokenRecord?.expiresAt != null
      ? new Date(tokenRecord.expiresAt).toLocaleTimeString()
      : "null";

  // 4) Functional updater demo.
  const [counter, setCounter, clearCounter] = usePersistentState(
    "demo:counter",
    0,
    storageOptions,
  );

  // 5) Same counter pattern, but cross-tab sync disabled.
  const [localOnlyCounter, setLocalOnlyCounter, clearLocalOnlyCounter] =
    usePersistentState("demo:local-only-counter", 0, noSyncOptions);

  // 6) Custom serializer/deserializer demo (Date type).
  const [lastVisit, setLastVisit, clearLastVisit] = usePersistentState<Date>(
    "demo:last-visit",
    new Date(),
    storageOptions,
  );

  return (
    <main
      style={{ fontFamily: "Arial, sans-serif", padding: 24, lineHeight: 1.5 }}
    >
      <h1>react-persist-state: Complete Feature Demo</h1>
      <p>
        Select the storage mode below, then use the demo controls to verify
        persistence behavior.
      </p>

      <section style={{ marginBottom: 24 }}>
        <label style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <strong>Select preferred storage mode:</strong>
          <select
            value={storageType}
            onChange={(e) => setStorageType(e.target.value as StorageType)}
            style={{ padding: 8, fontSize: 14 }}
          >
            <option value="local">Local Storage</option>
            <option value="session">Session Storage</option>
          </select>
        </label>
        <p style={{ marginTop: 12 }}>
          <strong>Storage selected:</strong>{" "}
          {storageType === "local" ? "localStorage" : "sessionStorage"}
        </p>
        <p>
          {storageType === "local"
            ? "Values persist across tabs and page reloads."
            : "Values are scoped to this browser tab and will clear when the tab closes."}
        </p>
      </section>

      <hr />

      <section>
        <h2>1) Basic String Persistence</h2>
        <p>
          Stored name: <strong>{name}</strong>
        </p>
        <button onClick={() => setName("Deb")}>Set "Deb"</button>{" "}
        <button onClick={() => setName("Alex")}>Set "Alex"</button>{" "}
        <button onClick={clearName}>Clear</button>
      </section>

      <hr />

      <section>
        <h2>2) Typed Object State (Generic Type)</h2>
        <p>
          Profile: <strong>{profile.name}</strong> ({profile.role}) | Dark mode:{" "}
          <strong>{profile.darkMode ? "ON" : "OFF"}</strong>
        </p>
        <button
          onClick={() =>
            setProfile((prev: Profile) => ({
              ...prev,
              name: prev.name === "Debabrata" ? "D. Basak" : "Debabrata",
            }))
          }
        >
          Toggle Name
        </button>{" "}
        <button
          onClick={() =>
            setProfile((prev: Profile) => ({
              ...prev,
              role:
                prev.role === "developer"
                  ? "designer"
                  : prev.role === "designer"
                    ? "manager"
                    : "developer",
            }))
          }
        >
          Cycle Role
        </button>{" "}
        <button
          onClick={() =>
            setProfile((prev: Profile) => ({
              ...prev,
              darkMode: !prev.darkMode,
            }))
          }
        >
          Toggle Dark Mode
        </button>{" "}
        <button onClick={clearProfile}>Clear</button>
      </section>

      <hr />

      <section>
        <h2>3) Expiry + Sync Across Tabs</h2>
        <p>
          Token: <strong>{token ?? "null"}</strong>
        </p>
        <label>
          Expiry Minutes:{" "}
          <input
            type="number"
            step="0.05"
            min="0"
            value={tokenExpiryInput}
            onChange={(e) => {
              const next = e.target.value;
              setTokenExpiryInput(next);
              const parsed = Number(next);
              if (!Number.isNaN(parsed) && parsed >= 0) {
                setTokenExpiryMinutes(parsed);
              }
            }}
            style={{ width: 90 }}
          />
        </label>
        <p>
          Current options:{" "}
          <code>{`{ expiryMinutes: ${tokenExpiryMinutes}, syncAcrossTabs: true }`}</code>
        </p>
        <p>
          Auto-clear happens after{" "}
          <strong>{Math.round(tokenExpiryMinutes * 60)} seconds</strong>. For
          quick testing, keep this around <code>0.05</code> (about 3 seconds).
        </p>
        <p>
          Stored payload: <code>{tokenRaw ?? "null"}</code>
        </p>
        <p>
          <code>expiresAt</code> (timestamp) is normal epoch milliseconds. Human
          time: <strong>{tokenExpiresAtReadable}</strong>
        </p>
        <button onClick={() => setToken(createToken())}>Create Token</button>{" "}
        <button onClick={clearToken}>Clear Token</button>
      </section>

      <hr />

      <section>
        <h2>4) Functional Updater + Cross-Tab Sync ON</h2>
        <p>
          Counter: <strong>{counter}</strong>
        </p>
        <button onClick={() => setCounter((prev: number) => prev + 1)}>
          Increment
        </button>{" "}
        <button onClick={() => setCounter((prev: number) => prev - 1)}>
          Decrement
        </button>{" "}
        <button onClick={() => setCounter(0)}>Set 0</button>{" "}
        <button onClick={clearCounter}>Clear</button>
      </section>

      <hr />

      <section>
        <h2>5) Cross-Tab Sync OFF</h2>
        <p>
          Local-only counter: <strong>{localOnlyCounter}</strong>
        </p>
        <button onClick={() => setLocalOnlyCounter((prev: number) => prev + 1)}>
          Increment
        </button>{" "}
        <button onClick={clearLocalOnlyCounter}>Clear</button>
        <p>
          This one uses <code>syncAcrossTabs: false</code>, so changes stay in
          this tab.
        </p>
      </section>

      <hr />

      <section>
        <h2>6) Session Storage (Tab-Scoped)</h2>
        <p>
          Session-scoped value: <strong>{sessionValue ?? "null"}</strong>
        </p>
        <button onClick={() => setSessionValue(`session-${Date.now()}`)}>
          Set Session Value
        </button>{" "}
        <button onClick={clearSessionValue}>Clear Session</button>
        <p>
          Uses <code>storageType: "session"</code>, so the value persists only
          within this browser tab session.
        </p>
      </section>

      <hr />

      <section>
        <h2>7) Custom Serializer/Deserializer (Date)</h2>
        <p>
          Last visit: <strong>{lastVisit.toLocaleString()}</strong>
        </p>
        <button onClick={() => setLastVisit(new Date())}>Set Now</button>{" "}
        <button onClick={clearLastVisit}>Clear</button>
        <p>
          Stored as ISO string via custom serializer, restored as{" "}
          <code>Date</code> via custom deserializer.
        </p>
      </section>

      <hr />

      <section>
        <h2>Option Type Reference</h2>
        <pre style={{ background: "#f4f4f4", padding: 12, overflowX: "auto" }}>
          {`type PersistOptions<T> = {
  expiryMinutes?: number;
  syncAcrossTabs?: boolean; // default: true
  storageType?: "local" | "session"; // default: "local"
  serializer?: (value: T) => string;
  deserializer?: (value: string) => T;
};`}
        </pre>
      </section>
    </main>
  );
}
