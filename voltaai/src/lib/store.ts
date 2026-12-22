"use client";
import { useSyncExternalStore } from "react";
import { CloudError, diff, fetchAll, push } from "./cloud";
import { sanitizeData, type Data } from "./core";
import { supabase } from "./supabase";

/** Dados da versão antiga, que ficava só no navegador. Agora servem apenas para levar à conta. */
const LOCAL_KEY = "voltaai.v1";

type State = {
  phase: "loading" | "unconfigured" | "out" | "ready" | "error";
  email: string; data: Data | null; sync: "ok" | "saving" | "pending"; notice: string;
};
const LOADING: State = { phase: "loading", email: "", data: null, sync: "ok", notice: "" };
let state = LOADING;
let confirmed: Data | null = null; // último estado que o banco confirmou
let userId: string | null = null;
let session = 0; // muda a cada entrada ou saída, para descartar respostas atrasadas
let running = false, started = false, importing = false, loadedAt = 0;
const listeners = new Set<() => void>();
const set = (p: Partial<State>) => { state = { ...state, ...p }; listeners.forEach((l) => l()); };

export async function load() {
  const db = supabase(), mine = session;
  if (!db || !userId) return;
  try {
    const data = await fetchAll(db);
    if (mine !== session || running) return;
    confirmed = data;
    loadedAt = Date.now();
    set({ phase: "ready", data, sync: "ok" });
  } catch {
    if (mine === session && !state.data) set({ phase: "error" });
  }
}

export async function flush() {
  const db = supabase(), mine = session, owner = userId;
  if (running || !db || !owner || !confirmed || !state.data) return;
  running = true;
  let refused = "";
  try {
    while (confirmed !== state.data) {
      const target: Data = state.data!;
      set({ sync: "saving" });
      await push(db, owner, diff(confirmed!, target), () => mine === session);
      if (mine !== session) return;
      confirmed = target;
    }
    if (importing) { importing = false; localStorage.removeItem(LOCAL_KEY); }
    set({ sync: "ok", notice: "" });
  } catch (e) {
    if (mine !== session) return;
    if (e instanceof CloudError && e.refused) refused = e.code === "P0001" ? "Você chegou ao limite do plano grátis." : e.code === "23505" ? "Esse número já está cadastrado." : "A última alteração não foi aceita e foi desfeita.";
    else set({ sync: "pending" });
  } finally { running = false; }
  if (refused) { importing = false; await load(); if (mine === session) set({ notice: refused }); }
}

export function save(fn: (d: Data) => Data) {
  if (!state.data) return;
  set({ data: sanitizeData(fn(state.data)), notice: "" });
  void flush();
}

export function localData(): Data | null {
  try { const d = sanitizeData(JSON.parse(localStorage.getItem(LOCAL_KEY) ?? "{}")); return d.profile ? d : null; } catch { return null; }
}
export function importLocal() {
  const local = localData();
  if (local) { importing = true; save(() => local); }
}

export async function signOut() { await supabase()?.auth.signOut({ scope: "local" }); }
export async function deleteAccount(): Promise<boolean> {
  const db = supabase();
  if (!db || (await db.rpc("delete_account")).error) return false;
  localStorage.removeItem(LOCAL_KEY);
  localStorage.removeItem(LOCAL_KEY + ".corrompido");
  await signOut();
  return true;
}

function start() {
  if (started) return;
  started = true;
  const db = supabase();
  if (!db) return set({ phase: "unconfigured" });
  db.auth.onAuthStateChange((_event, s) => {
    const id = s?.user.id ?? null;
    if (id === userId && state.phase !== "loading") return;
    session++;
    userId = id;
    confirmed = null;
    importing = false;
    set({ ...LOADING, phase: id ? "loading" : "out", email: s?.user.email ?? "" });
    if (id) setTimeout(load); // fora do callback: a biblioteca trava se for chamada aqui dentro
  });
  addEventListener("online", () => void flush());
  addEventListener("beforeunload", (e) => { if (state.sync !== "ok") e.preventDefault(); });
  // Voltou para a aba: busca o que mudou em outro aparelho
  addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || !confirmed) return;
    if (confirmed !== state.data) void flush();
    else if (Date.now() - loadedAt > 60_000) void load();
  });
}
const subscribe = (l: () => void) => { listeners.add(l); start(); return () => { listeners.delete(l); }; };
export const useStore = () => useSyncExternalStore(subscribe, () => state, () => LOADING);
