/// <reference types="jest" />
import { renderHook, act } from "@testing-library/react";
import { usePersistentState } from "./index";

const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(window, "localStorage", {
  value: localStorageMock,
  configurable: true,
});

function getStoredRecord(
  key: string,
): { value: unknown; expiresAt: number | null } | null {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  return JSON.parse(raw) as { value: unknown; expiresAt: number | null };
}

function getStoredValue<T>(key: string): T | null {
  const record = getStoredRecord(key);
  if (!record) return null;

  if (typeof record.value === "string") {
    return JSON.parse(record.value) as T;
  }

  return record.value as T;
}

function setStoredValueWithExpiry<T>(
  key: string,
  value: T,
  expiresAt: number,
): void {
  localStorage.setItem(
    key,
    JSON.stringify({ value: JSON.stringify(value), expiresAt }),
  );
}

beforeEach(() => {
  localStorage.clear();
  jest.clearAllMocks();
});

afterEach(() => {
  jest.useRealTimers();
});

describe("usePersistentState basic behavior", () => {
  test("returns default value when localStorage is empty", () => {
    const { result } = renderHook(() =>
      usePersistentState("test-key", "hello"),
    );
    expect(result.current[0]).toBe("hello");
  });

  test("persists state to localStorage on change", () => {
    const { result } = renderHook(() => usePersistentState("test-key", 0));

    act(() => {
      result.current[1](42);
    });

    expect(result.current[0]).toBe(42);
    expect(getStoredValue("test-key")).toBe(42);
  });

  test("reads existing value from localStorage on mount", () => {
    localStorage.setItem(
      "existing-key",
      JSON.stringify({ value: JSON.stringify("persisted"), expiresAt: null }),
    );

    const { result } = renderHook(() =>
      usePersistentState("existing-key", "default"),
    );

    expect(result.current[0]).toBe("persisted");
  });

  test("supports functional updater like useState", () => {
    const { result } = renderHook(() => usePersistentState("counter", 0));

    act(() => {
      result.current[1]((prev) => prev + 1);
      result.current[1]((prev) => prev + 1);
    });

    expect(result.current[0]).toBe(2);
  });

  test("works with objects", () => {
    const defaultUser = { name: "Debabrata", role: "engineer" };

    const { result } = renderHook(() =>
      usePersistentState("user", defaultUser),
    );

    act(() => {
      result.current[1]({ name: "Deb", role: "senior engineer" });
    });

    expect(result.current[0]).toEqual({ name: "Deb", role: "senior engineer" });
    expect(getStoredValue("user")).toEqual({
      name: "Deb",
      role: "senior engineer",
    });
  });
});

describe("usePersistentState clear function", () => {
  test("clear() resets state to default value", () => {
    const { result } = renderHook(() =>
      usePersistentState("clear-test", "initial"),
    );

    act(() => result.current[1]("changed"));
    expect(result.current[0]).toBe("changed");

    act(() => result.current[2]());
    expect(result.current[0]).toBe("initial");
  });

  test("clear() removes value from localStorage", () => {
    const { result } = renderHook(() =>
      usePersistentState("clear-storage-test", "hello"),
    );

    act(() => result.current[1]("world"));
    expect(localStorage.getItem("clear-storage-test")).not.toBeNull();

    act(() => result.current[2]());
    expect(localStorage.getItem("clear-storage-test")).toBeNull();
  });
});

describe("usePersistentState expiry", () => {
  test("returns default value when stored value is expired", () => {
    const expiredTime = Date.now() - 1000;
    setStoredValueWithExpiry("expired-key", "old value", expiredTime);

    const { result } = renderHook(() =>
      usePersistentState("expired-key", "default", { expiryMinutes: 10 }),
    );

    expect(result.current[0]).toBe("default");
  });

  test("removes expired value from localStorage", () => {
    const expiredTime = Date.now() - 1000;
    setStoredValueWithExpiry("expired-clean-key", "old", expiredTime);

    renderHook(() =>
      usePersistentState("expired-clean-key", "default", { expiryMinutes: 10 }),
    );

    expect(localStorage.getItem("expired-clean-key")).toBeNull();
  });

  test("returns stored value when it has not expired", () => {
    const futureTime = Date.now() + 60 * 60 * 1000;
    setStoredValueWithExpiry("valid-key", "still valid", futureTime);

    const { result } = renderHook(() =>
      usePersistentState("valid-key", "default", { expiryMinutes: 60 }),
    );

    expect(result.current[0]).toBe("still valid");
  });

  test("stores expiresAt timestamp when expiryMinutes is set", () => {
    const before = Date.now();

    const { result } = renderHook(() =>
      usePersistentState("expiry-write-test", "value", { expiryMinutes: 30 }),
    );

    act(() => result.current[1]("updated"));

    const record = getStoredRecord("expiry-write-test");
    expect(record?.expiresAt).toBeGreaterThan(before);
    expect(record?.expiresAt).toBeLessThanOrEqual(
      before + 30 * 60 * 1000 + 100,
    );
  });

  test("auto-clears value after expiry without page refresh", () => {
    jest.useFakeTimers();

    const { result } = renderHook(() =>
      usePersistentState<string | null>("auto-expire-key", null, {
        expiryMinutes: 0.001,
      }),
    );

    act(() => {
      result.current[1]("token-123");
    });

    expect(result.current[0]).toBe("token-123");
    expect(localStorage.getItem("auto-expire-key")).not.toBeNull();

    act(() => {
      jest.advanceTimersByTime(70);
    });

    expect(result.current[0]).toBeNull();
    expect(localStorage.getItem("auto-expire-key")).toBeNull();
  });
});

describe("usePersistentState cross-tab sync", () => {
  function fireStorageEvent(key: string, newValue: string | null): void {
    const event = new StorageEvent("storage", { key, newValue });
    window.dispatchEvent(event);
  }

  test("updates state when another tab changes the same key", () => {
    const { result } = renderHook(() =>
      usePersistentState("sync-key", "original", { syncAcrossTabs: true }),
    );

    act(() => {
      fireStorageEvent(
        "sync-key",
        JSON.stringify({
          value: JSON.stringify("from another tab"),
          expiresAt: null,
        }),
      );
    });

    expect(result.current[0]).toBe("from another tab");
  });

  test("resets to default when another tab removes the key", () => {
    const { result } = renderHook(() =>
      usePersistentState("sync-remove-key", "original", {
        syncAcrossTabs: true,
      }),
    );

    act(() => result.current[1]("changed"));
    act(() => fireStorageEvent("sync-remove-key", null));

    expect(result.current[0]).toBe("original");
    expect(localStorage.getItem("sync-remove-key")).toBeNull();
  });

  test("does not respond to other keys storage events", () => {
    const { result } = renderHook(() =>
      usePersistentState("my-key", "mine", { syncAcrossTabs: true }),
    );

    act(() => {
      fireStorageEvent(
        "other-key",
        JSON.stringify({ value: JSON.stringify("not mine"), expiresAt: null }),
      );
    });

    expect(result.current[0]).toBe("mine");
  });

  test("does not sync when syncAcrossTabs is false", () => {
    const { result } = renderHook(() =>
      usePersistentState("no-sync-key", "original", { syncAcrossTabs: false }),
    );

    act(() => {
      fireStorageEvent(
        "no-sync-key",
        JSON.stringify({ value: JSON.stringify("from tab"), expiresAt: null }),
      );
    });

    expect(result.current[0]).toBe("original");
  });
});

describe("usePersistentState SSR safety", () => {
  test("can be imported when window is undefined", () => {
    const originalWindow = (global as { window?: Window }).window;

    // @ts-expect-error test-only mutation
    delete global.window;

    expect(() => {
      jest.isolateModules(() => {
        const mod = require("./index");
        expect(typeof mod.usePersistentState).toBe("function");
      });
    }).not.toThrow();

    (global as { window?: Window }).window = originalWindow;
  });
});

describe("usePersistentState custom serializer/deserializer", () => {
  test("uses custom serializer and deserializer", () => {
    const serializer = jest.fn((val: string) => `enc:${val}`);
    const deserializer = jest.fn((val: string) => val.replace(/^enc:/, ""));

    const { result, unmount } = renderHook(() =>
      usePersistentState("custom-serial", "hello", {
        serializer,
        deserializer,
      }),
    );

    act(() => result.current[1]("world"));

    const record = getStoredRecord("custom-serial");
    expect(record?.value).toBe("enc:world");
    expect(serializer).toHaveBeenCalled();

    unmount();

    const { result: remounted } = renderHook(() =>
      usePersistentState("custom-serial", "fallback", {
        serializer,
        deserializer,
      }),
    );

    expect(remounted.current[0]).toBe("world");
    expect(deserializer).toHaveBeenCalled();
  });
});
