"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/Logo";
import { authMessage, MIN_PASSWORD } from "@/lib/auth-messages";
import { useStore } from "@/lib/store";
import { supabase } from "@/lib/supabase";

export default function NewPassword() {
  const { phase, email } = useStore();
  const router = useRouter();
  const [note, setNote] = useState("");
  return (
    <main className="min-h-dvh bg-soft px-4 py-6">
      <div className="mx-auto max-w-md">
        <Logo />
        <h1 className="mt-10 text-4xl leading-none">Escolha uma nova senha</h1>
        {phase === "loading" ? <p className="mt-6">Carregando…</p> : !email ? (
          <div className="card mt-6"><p>Este link venceu ou foi aberto em outro navegador. Peça um novo.</p>
            <Link href="/entrar" className="btn mt-4 w-full">Voltar para a entrada</Link></div>
        ) : (
          <form className="card mt-6 space-y-4" onSubmit={async (e) => {
            e.preventDefault();
            const db = supabase()!;
            const { error } = await db.auth.updateUser({ password: String(new FormData(e.currentTarget).get("password")) });
            if (error) return setNote(authMessage(error.code));
            await db.auth.signOut({ scope: "others" }); // derruba quem estiver usando a senha antiga
            router.replace("/app");
          }}>
            <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
            <label className="block font-medium">Nova senha
              <input name="password" type="password" required minLength={MIN_PASSWORD} maxLength={72} autoComplete="new-password" className="field" />
              <span className="mt-1 block text-sm font-normal text-muted">Pelo menos {MIN_PASSWORD} caracteres.</span></label>
            <button className="btn w-full">Salvar nova senha</button>
            <p role="status" className="font-medium">{note}</p>
          </form>
        )}
      </div>
    </main>
  );
}
