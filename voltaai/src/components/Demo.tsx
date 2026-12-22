"use client";
import { useState } from "react";
import { Regua, stage } from "./Regua";

const message = (d: number) =>
  d < 11 ? "Nada a fazer. Ela ainda está com o serviço em dia."
  : d <= 18 ? "Oi Camila! Sua manutenção está chegando. Quer garantir seu horário desta semana?"
  : d <= 60 ? "Oi Camila! Já passou um pouquinho do dia da sua manutenção Te encaixo essa semana?"
  : "Oi Camila, que saudade! Faz um tempinho que você não vem. Vamos marcar?";

export function Demo() {
  const [days, setDays] = useState(26);
  return (
    <div className="border border-line bg-white p-7 sm:p-9">
      <div className="flex items-start justify-between gap-3">
        <div><p className="font-display text-4xl">Camila</p><p className="text-muted">Cílios, a cada 18 dias</p></div>
        <p className="whitespace-nowrap border border-line px-3 py-1 text-sm font-medium">{stage(days, 18).label}</p>
      </div>
      <div className="mt-6"><Regua days={days} interval={18} /></div>
      <label className="mt-5 block text-sm font-medium">Arraste: {days} dias desde o último atendimento
        <input type="range" min="0" max="75" value={days} onChange={(e) => setDays(Number(e.target.value))} className="mt-2 block h-8 w-full" />
      </label>
      <p aria-live="polite" className="mt-4 min-h-28 border-l-2 border-brass bg-soft p-4">{message(days)}</p>
      <p className="mt-2 text-sm text-muted">Exemplo. No app, a mensagem abre no seu WhatsApp para você revisar e enviar.</p>
    </div>
  );
}
