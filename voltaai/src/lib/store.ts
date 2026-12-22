"use client";
import { useSyncExternalStore } from "react";
import { sanitizeData, type Data } from "./core";

const KEY = "voltaai.v1";
let cache: Data | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function read(): Data {
  if (cache) return cache;
  const raw = localStorage.getItem(KEY);
  try { cache = sanitizeData(JSON.parse(raw ?? "{}")); }
  catch {
    // Arquivo corrompido: guarda uma cópia antes que o próximo salvamento passe por cima
    try { localStorage.setItem(KEY + ".corrompido", raw ?? ""); } catch { /* sem espaço */ }
    cache = sanitizeData({});
  }
  return cache;
}
export function save(fn: (d: Data) => Data) {
  const next = sanitizeData(fn(read()));
  try { localStorage.setItem(KEY, JSON.stringify(next)); }
  catch { alert("Não foi possível salvar: o navegador está sem espaço ou bloqueou o armazenamento."); return; }
  cache = next;
  notify();
}
export function wipe() {
  localStorage.removeItem(KEY);
  localStorage.removeItem(KEY + ".corrompido");
  cache = null;
  notify();
}
// Outra aba salvou ou apagou: relê, para não gravar dados velhos por cima
const onStorage = (e: StorageEvent) => { if (e.key === KEY || e.key === null) { cache = null; notify(); } };
const subscribe = (l: () => void) => {
  if (!listeners.size) addEventListener("storage", onStorage);
  listeners.add(l);
  return () => { listeners.delete(l); if (!listeners.size) removeEventListener("storage", onStorage); };
};
/** null enquanto renderiza no servidor */
export const useData = () => useSyncExternalStore<Data | null>(subscribe, read, () => null);
