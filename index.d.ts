import { type Dispatch, type SetStateAction } from "react";
export interface PersistOptions<T> {
    expiryMinutes?: number;
    syncAcrossTabs?: boolean;
    storageType?: StorageType;
    serializer?: (value: T) => string;
    deserializer?: (value: string) => T;
}
export type StorageType = "local" | "session";
type SetValue<T> = Dispatch<SetStateAction<T>>;
export declare function usePersistentState<T>(key: string, defaultValue: T, options?: PersistOptions<T>): [T, SetValue<T>, () => void];
export default usePersistentState;
