/** Régua do retorno: onde a cliente está entre o último atendimento e o sumiço (60 dias). */
export function stage(days: number, interval: number) {
  if (days > 60 && days >= interval) return { label: "Sumiu", color: "bg-ink" };
  if (days > interval) return { label: `${days - interval} ${days - interval === 1 ? "dia" : "dias"} atrasada`, color: "bg-wine" };
  if (days === interval) return { label: "O dia é hoje", color: "bg-wine" };
  const left = interval - days;
  if (left <= 7) return { label: `Faltam ${left} ${left === 1 ? "dia" : "dias"}`, color: "bg-brass" };
  return { label: "Em dia", color: "bg-forest" };
}

export function Regua({ days, interval }: { days: number; interval: number }) {
  const max = Math.max(75, interval + 15);
  const pct = (n: number) => `${Math.min(100, Math.max(0, (n / max) * 100))}%`;
  const soon = Math.max(0, interval - 7);
  return (
    <div role="img" aria-label={`${days} dias desde o último atendimento. ${stage(days, interval).label}. Ideal: ${interval} dias.`}>
      <div className="relative h-1.5">
        <div className="absolute inset-0 flex overflow-hidden rounded-full">
          <span className="bg-sage/35" style={{ width: pct(soon) }} />
          <span className="bg-brass/55" style={{ width: pct(interval - soon) }} />
          <span className="bg-wine/30" style={{ width: pct(Math.max(0, 60 - interval)) }} />
          <span className="flex-1 bg-ink/20" />
        </div>
        <span className={`absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white ${stage(days, interval).color}`} style={{ left: pct(days) }} />
      </div>
    </div>
  );
}
