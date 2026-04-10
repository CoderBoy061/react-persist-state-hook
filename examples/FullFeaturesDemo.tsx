import { useMemo, useState } from "react";
import { usePersistentState, type PersistOptions } from "react-persist-state";

/**
 * FullFeaturesDemo
 *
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

  // 1) Basic string persistence with default options.
  // Parameters:
  // key          -> unique localStorage key
  // defaultValue -> fallback when nothing is stored or value is expired
  // options      -> optional PersistOptions<T>
  const [name, setName, clearName] = usePersistentState("demo:name", "Debabrata");

  // 2) Typed object persistence (generic type usage).
  const [profile, setProfile, clearProfile] = usePersistentState<Profile>(
    "demo:profile",
    {
      name: "Debabrata",
      role: "developer",
      darkMode: false,
    }
  );

  // 3) Expiry + cross-tab sync together using options.
  // This shows how to pass `expiryMinutes` and modify it from UI state.
  const tokenOptions: PersistOptions<string | null> = useMemo(
    () => ({
      expiryMinutes: tokenExpiryMinutes,
      syncAcrossTabs: true,
    }),
    [tokenExpiryMinutes]
  );

  const [token, setToken, clearToken] = usePersistentState<string | null>(
    "demo:token",
    null,
    tokenOptions
  );

  const tokenRaw = localStorage.getItem("demo:token");
  const tokenRecord = tokenRaw ? (JSON.parse(tokenRaw) as { value: string; expiresAt: number | null }) : null;
  const tokenExpiresAtReadable =
    tokenRecord?.expiresAt != null
      ? new Date(tokenRecord.expiresAt).toLocaleTimeString()
      : "null";

  // 4) Functional updater demo.
  const [counter, setCounter, clearCounter] = usePersistentState("demo:counter", 0, {
    syncAcrossTabs: true,
  });

  // 5) Same counter pattern, but cross-tab sync disabled.
  const [localOnlyCounter, setLocalOnlyCounter, clearLocalOnlyCounter] =
    usePersistentState("demo:local-only-counter", 0, {
      syncAcrossTabs: false,
    });

  // 6) Custom serializer/deserializer demo (Date type).
  const [lastVisit, setLastVisit, clearLastVisit] = usePersistentState<Date>(
    "demo:last-visit",
    new Date(),
    {
      serializer: dateSerializer,
      deserializer: dateDeserializer,
    }
  );

  return (
    <main style={{ fontFamily: "Arial, sans-serif", padding: 24, lineHeight: 1.5 }}>
      <h1>react-persist-state: Complete Feature Demo</h1>
      <p>
        Open this app in two tabs to test cross-tab sync. Refresh the page to verify
        persistence.
      </p>

      <hr />

      <section>
        <h2>1) Basic String Persistence</h2>
        <p>Stored name: <strong>{name}</strong></p>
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
            setProfile((prev) => ({ ...prev, name: prev.name === "Debabrata" ? "D. Basak" : "Debabrata" }))
          }
        >
          Toggle Name
        </button>{" "}
        <button
          onClick={() =>
            setProfile((prev) => ({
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
        <button onClick={() => setProfile((prev) => ({ ...prev, darkMode: !prev.darkMode }))}>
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
          Current options: <code>{`{ expiryMinutes: ${tokenExpiryMinutes}, syncAcrossTabs: true }`}</code>
        </p>
        <p>
          Auto-clear happens after <strong>{Math.round(tokenExpiryMinutes * 60)} seconds</strong>.
          For quick testing, keep this around <code>0.05</code> (about 3 seconds).
        </p>
        <p>
          Stored payload:{" "}
          <code>{tokenRaw ?? "null"}</code>
        </p>
        <p>
          <code>expiresAt</code> (timestamp) is normal epoch milliseconds.
          Human time: <strong>{tokenExpiresAtReadable}</strong>
        </p>
        <button onClick={() => setToken(createToken())}>Create Token</button>{" "}
        <button onClick={clearToken}>Clear Token</button>
      </section>

      <hr />

      <section>
        <h2>4) Functional Updater + Cross-Tab Sync ON</h2>
        <p>Counter: <strong>{counter}</strong></p>
        <button onClick={() => setCounter((prev) => prev + 1)}>Increment</button>{" "}
        <button onClick={() => setCounter((prev) => prev - 1)}>Decrement</button>{" "}
        <button onClick={() => setCounter(0)}>Set 0</button>{" "}
        <button onClick={clearCounter}>Clear</button>
      </section>

      <hr />

      <section>
        <h2>5) Cross-Tab Sync OFF</h2>
        <p>Local-only counter: <strong>{localOnlyCounter}</strong></p>
        <button onClick={() => setLocalOnlyCounter((prev) => prev + 1)}>Increment</button>{" "}
        <button onClick={clearLocalOnlyCounter}>Clear</button>
        <p>
          This one uses <code>syncAcrossTabs: false</code>, so changes stay in this tab.
        </p>
      </section>

      <hr />

      <section>
        <h2>6) Custom Serializer/Deserializer (Date)</h2>
        <p>
          Last visit: <strong>{lastVisit.toLocaleString()}</strong>
        </p>
        <button onClick={() => setLastVisit(new Date())}>Set Now</button>{" "}
        <button onClick={clearLastVisit}>Clear</button>
        <p>
          Stored as ISO string via custom serializer, restored as <code>Date</code> via
          custom deserializer.
        </p>
      </section>

      <hr />

      <section>
        <h2>Option Type Reference</h2>
        <pre style={{ background: "#f4f4f4", padding: 12, overflowX: "auto" }}>
{`type PersistOptions<T> = {
  expiryMinutes?: number;
  syncAcrossTabs?: boolean; // default: true
  serializer?: (value: T) => string;
  deserializer?: (value: string) => T;
};`}
        </pre>
      </section>
    </main>
  );
}
