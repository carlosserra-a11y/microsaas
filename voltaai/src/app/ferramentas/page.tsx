"use client";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { useState } from "react";
import { brl, DEFAULT_MESSAGE, fillMessage } from "@/lib/core";

const n = (v: string) => Math.max(0, Number(v) || 0);
function Num({ label, value, set }: { label: string; value: string; set: (v: string) => void }) {
  return <label className="block">{label}<input type="number" min="0" value={value} onChange={(e) => set(e.target.value)} className="field" /></label>;
}

export default function Tools() {
  const [material, setMaterial] = useState("20");
  const [fixed, setFixed] = useState("800");
  const [services, setServices] = useState("80");
  const [minutes, setMinutes] = useState("120");
  const [hour, setHour] = useState("30");
  const [lost, setLost] = useState("5");
  const [ticket, setTicket] = useState("120");
  const [name, setName] = useState("Ana");
  const [service, setService] = useState("cílios");
  const price = n(material) + (n(services) ? n(fixed) / n(services) : 0) + (n(minutes) / 60) * n(hour);
  const message = fillMessage(DEFAULT_MESSAGE, name, service);
  return (
    <main className="mx-auto max-w-xl space-y-8 px-4 py-8">
      <Logo />
      <h1 className="text-4xl">Ferramentas grátis</h1>
      <section className="card space-y-3">
        <h2 className="text-xl">Quanto cobrar pelo serviço</h2>
        <Num label="Material por atendimento (R$)" value={material} set={setMaterial} />
        <Num label="Custos fixos do mês (R$)" value={fixed} set={setFixed} />
        <Num label="Atendimentos por mês" value={services} set={setServices} />
        <Num label="Duração em minutos" value={minutes} set={setMinutes} />
        <Num label="Quanto quer ganhar por hora (R$)" value={hour} set={setHour} />
        <p>Preço mínimo: <b className="text-forest">{brl(price)}</b></p>
        <p className="text-sm">Sem taxas de cartão e impostos.</p>
      </section>
      <section className="card space-y-3">
        <h2 className="text-xl">Quanto você perde com clientes que somem</h2>
        <Num label="Clientes que não voltaram no mês" value={lost} set={setLost} />
        <Num label="Valor médio por atendimento (R$)" value={ticket} set={setTicket} />
        <p>Se cada uma fizesse um atendimento: <b className="text-forest">{brl(n(lost) * n(ticket))}</b> no mês.</p>
      </section>
      <section className="card space-y-3">
        <h2 className="text-xl">Mensagem de retorno</h2>
        <label className="block">Nome da cliente<input value={name} onChange={(e) => setName(e.target.value)} className="field" /></label>
        <label className="block">Serviço<input value={service} onChange={(e) => setService(e.target.value)} className="field" /></label>
        <p className="rounded-sm bg-soft p-3">{message}</p>
        <button className="btn w-full" onClick={() => navigator.clipboard.writeText(message)}>Copiar mensagem</button>
      </section>
      <p>Para gerar o Pix do sinal, use a aba Sinal Pix <Link href="/app" className="underline">no aplicativo</Link>.</p>
    </main>
  );
}
