"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { authMessage, MIN_PASSWORD } from "@/lib/auth-messages";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";

const COPY = {
  link: { title: "Entre com seu e-mail", button: "Receber link de acesso" },
  entrar: { title: "Entre com senha", button: "Entrar" },
  criar: { title: "Crie uma conta com senha", button: "Criar conta" },
  senha: { title: "Recupere sua senha", button: "Enviar link" },
};
type Mode = keyof typeof COPY;

export default function SignIn() {
  const { phase } = useStore();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("link");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (phase === "ready" || phase === "error") router.replace("/app"); }, [phase, router]);
  useEffect(() => {
    if (phase !== "out") return;
    const q = new URLSearchParams(location.search + "&" + location.hash.slice(1));
    if (q.has("error")) setNote("Este link venceu ou já foi usado. Peça outro.");
  }, [phase]);

  async function submit(f: FormData) {
    const db = supabase();
    if (!db || busy) return;
    const email = String(f.get("email") ?? "").trim(), password = String(f.get("password") ?? "");
    if (mode === "criar" && password.length < MIN_PASSWORD) return setNote(`Use pelo menos ${MIN_PASSWORD} caracteres na senha.`);
    setBusy(true);
    setNote("");
    try {
      if (mode === "link") {
        const { error } = await db.auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/entrar` } });
        setNote(error ? authMessage(error.code) : "Enviamos um link para o seu e-mail. Toque nele para entrar. Ele vale por 1 hora e só funciona uma vez.");
      } else if (mode === "entrar") {
        const { error } = await db.auth.signInWithPassword({ email, password });
        if (error) setNote(authMessage(error.code));
      } else if (mode === "criar") {
        const { error } = await db.auth.signUp({ email, password, options: { emailRedirectTo: `${location.origin}/entrar` } });
        setNote(error ? authMessage(error.code) : "Enviamos um link para o seu e-mail. Toque nele para confirmar a conta.");
      } else {
        const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/nova-senha` });
        setNote(error ? authMessage(error.code) : "Se houver uma conta com este e-mail, o link chega em instantes.");
      }
    } catch { setNote(authMessage()); }
    setBusy(false);
  }
  const go = (m: Mode) => { setMode(m); setNote(""); };

  return (
    <main className="min-h-dvh bg-soft px-4 py-6">
      <div className="mx-auto max-w-md">
        <Logo />
        <h1 className="mt-10 text-4xl leading-none">{COPY[mode].title}</h1>
        {phase === "unconfigured" ? <p className="card mt-6">O login ainda não foi configurado nesta instalação.</p> : (
          <form key={mode} className="card mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); void submit(new FormData(e.currentTarget)); }}>
            <label className="block font-medium">E-mail<input name="email" type="email" required maxLength={254} autoComplete="email" className="field" /></label>
            {mode === "link" && <p className="text-muted">Sem senha. Se for seu primeiro acesso, a conta é criada pelo mesmo link.</p>}
            {(mode === "entrar" || mode === "criar") && (
              <label className="block font-medium">Senha
                <input name="password" type="password" required minLength={mode === "criar" ? MIN_PASSWORD : undefined} maxLength={72}
                  autoComplete={mode === "criar" ? "new-password" : "current-password"} className="field" />
                {mode === "criar" && <span className="mt-1 block text-sm font-normal text-muted">Pelo menos {MIN_PASSWORD} caracteres. Não repita a senha de outro site.</span>}
              </label>
            )}
            <button className="btn w-full" disabled={busy || phase === "loading"}>{busy ? "Aguarde…" : COPY[mode].button}</button>
            <p role="status" className="font-medium text-forest">{note}</p>
          </form>
        )}
        <div className="mt-6 grid gap-2">
          {mode !== "link" && <button className="btn-soft" onClick={() => go("link")}>Entrar só com o e-mail</button>}
          {mode !== "entrar" && <button className="btn-soft" onClick={() => go("entrar")}>Entrar com senha</button>}
          {mode === "entrar" && <button className="btn-soft" onClick={() => go("criar")}>Criar conta</button>}
          {mode === "entrar" && <button className="min-h-11 underline" onClick={() => go("senha")}>Esqueci minha senha</button>}
        </div>
        <p className="mt-6 text-center text-sm text-muted">Veja como cuidamos dos dados em <Link href="/privacidade" className="underline">Privacidade</Link>.</p>
      </div>
    </main>
  );
}
