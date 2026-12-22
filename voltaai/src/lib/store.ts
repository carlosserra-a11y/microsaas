"use client";
import { useSyncExternalStore } from "react";
import type { Data } from "./core";

const KEY = "voltaai.v1";
const EMPTY: Data = { services: [], clients: [], visits: [], contacts: [] };
let cache: Data | null = null;
const listeners = new Set<() => void>();

function read(): Data {
  if (cache) return cache;
  try { cache = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { cache = EMPTY; }
  return cache!;
}
export function save(fn: (d: Data) => Data) {
  cache = fn(read());
  localStorage.setItem(KEY, JSON.stringify(cache));
  listeners.forEach((l) => l());
}
export function wipe() { localStorage.removeItem(KEY); cache = null; listeners.forEach((l) => l()); }
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
/** null enquanto renderiza no servidor */
export const useData = () => useSyncExternalStore<Data | null>(subscribe, read, () => null);
