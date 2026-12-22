"use client";
import Link from "next/link";
import QRCode from "qrcode";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { Regua, stage } from "@/components/Regua";
import * as c from "@/lib/core";
import { deleteAccount, flush, importLocal, load, localData, save, signOut, useStore } from "@/lib/store";

const uid = () => crypto.randomUUID();
const TABS = ["Chamar hoje", "Clientes", "Sinal Pix", "Mês", "Ajustes"] as const;
const LABEL: Record<c.Bucket, string> = { atrasadas: "Hoje e atrasadas", semana: "Vencem nesta semana", sumidas: "Sumidas há mais de 60 dias" };
const ICONS: Record<(typeof TABS)[number], string> = {
  "Chamar hoje": "M4 5h16v11H9l-5 4z", Clientes: "M16 19v-1a4 4 0 0 0-8 0v1M12 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6", "Sinal Pix": "M12 3l9 9-9 9-9-9zM8 12h8",
  "Mês": "M5 20v-6M12 20V5M19 20v-10", Ajustes: "M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4",
};
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const br = (iso: string) => iso.split("-").reverse().join("/");

export default function App() {
  const { phase, data, email, sync, notice } = useStore();
  const router = useRouter();
  useEffect(() => { if (phase === "out" || phase === "unconfigured") router.replace("/entrar"); }, [phase, router]);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Chamar hoje");
  if (phase === "error") return (
    <div className="mx-auto max-w-md p-6"><p>Não foi possível buscar seus dados. Confira sua internet.</p>
      <button className="btn mt-4 w-full" onClick={() => void load()}>Tentar de novo</button></div>
  );
  if (!data) return <p className="p-6">Carregando…</p>;
  const status = (
    <div role="status" className={sync === "pending" || notice ? "mb-4 border border-wine bg-white p-4" : "sr-only"}>
      {sync === "pending" ? <>Sem conexão: as últimas alterações ainda não foram salvas. Não feche esta página.
        <button className="btn-soft mt-3 w-full" onClick={() => void flush()}>Tentar salvar agora</button></> : notice || (sync === "saving" ? "Salvando" : "Tudo salvo")}
    </div>
  );
  if (!data.profile) return <Onboarding status={status} />;
  return (
    <div className="min-h-dvh bg-soft">
      <main className="mx-auto max-w-xl px-4 pb-32 pt-4">
        <header className="mb-6 flex items-center justify-between"><Logo /><span className="border border-line px-3 py-1 text-sm font-medium">Versão de teste</span></header>
        {status}
        <h1 className="mb-4 text-3xl">{tab === "Chamar hoje" ? `Oi, ${data.profile.name.split(" ")[0]}` : tab}</h1>
        {tab === "Chamar hoje" && <Today data={data} goAdd={() => setTab("Clientes")} />}
        {tab === "Clientes" && <Clients data={data} />}
        {tab === "Sinal Pix" && <Pix data={data} />}
        {tab === "Mês" && <Month data={data} />}
        {tab === "Ajustes" && <Settings data={data} email={email} unsaved={sync !== "ok"} />}
      </main>
      <nav className="fixed inset-x-0 bottom-0 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto grid max-w-xl grid-cols-5">
          {TABS.map((t) => (
            <button key={t} onClick={() => { setTab(t); scrollTo(0, 0); }} aria-current={tab === t ? "page" : undefined}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium ${tab === t ? "text-forest" : "text-muted"}`}>
              <span className={`border-b-2 px-3 py-1 ${tab === t ? "border-brass" : "border-transparent"}`}><svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[t]} /></svg></span>
              {t}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

function Onboarding({ status }: { status: React.ReactNode }) {
  const [local] = useState(localData);
  return (
    <div className="min-h-dvh bg-soft px-4 py-6">
      <div className="mx-auto max-w-md">{status}</div>
      {local && (
        <div className="card mx-auto mb-8 max-w-md">
          <h2 className="text-2xl">Encontramos dados neste aparelho</h2>
          <p className="mt-2 text-muted">{local.clients.length} {local.clients.length === 1 ? "cliente" : "clientes"} de {local.profile!.name}. Se forem seus, leve para a sua conta. Depois de salvos, eles saem deste navegador.</p>
          <button className="btn mt-4 w-full" onClick={importLocal}>Levar para a minha conta</button>
        </div>
      )}
      <form className="mx-auto max-w-md space-y-5" action={(f) => {
        const specialty = str(f, "specialty");
        save((d) => ({ ...d,
          profile: { name: str(f, "name"), specialty, city: "", pixKey: "", pixType: "telefone", message: c.DEFAULT_MESSAGE },
          services: c.PRESETS[specialty].map((s) => ({ ...s, id: uid() })) }));
      }}>
        <Logo />
        <h1 className="pt-4 text-4xl leading-none">Vamos montar sua lista de retorno</h1>
        <label className="block font-medium">Seu nome<input name="name" required maxLength={c.MAX.name} className="field" autoComplete="name" /></label>
        <fieldset><legend className="font-medium">O que você faz</legend>
          {Object.keys(c.PRESETS).map((k, i) => (
            <label key={k} className="mt-2 flex min-h-14 items-center gap-3 rounded-sm border border-line bg-white px-4 font-medium has-checked:border-forest has-checked:bg-soft">
              <input type="radio" name="specialty" value={k} defaultChecked={i === 0} className="size-5 accent-forest" />{k}
            </label>
          ))}
        </fieldset>
        <button className="btn w-full text-lg">Continuar</button>
        <p className="text-sm text-muted">Os dados ficam salvos na sua conta, e só você tem acesso pelo app.</p>
      </form>
    </div>
  );
}

/** Clientes fictícias para mostrar o app; os números começam com 5500 e não existem. */
function addExamples() {
  const now = c.today();
  save((d) => ({ ...d, clients: [...d.clients, ...([["Camila", 26, 130], ["Renata", 15, 110], ["Patrícia", 74, 150]] as const).map(([name, ago, value], i) => (
    { id: uid(), name: `${name} (exemplo)`, phone: `550000000000${i}`, serviceId: d.services[0].id, lastVisit: c.addDays(now, -ago), value }))] }));
}
const isExample = (x: c.Client) => x.phone.startsWith("5500");

function Today({ data, goAdd }: { data: c.Data; goAdd: () => void }) {
  const now = c.today();
  const service = (id: string) => data.services.find((s) => s.id === id);
  const list = data.clients.map((x) => ({ x, b: c.bucketOf(x, service(x.serviceId), now) })).filter((i) => i.b);
  const patch = (id: string, p: Partial<c.Client>) => save((d) => ({ ...d, clients: d.clients.map((x) => (x.id === id ? { ...x, ...p } : x)) }));
  const removeExamples = () => save((d) => {
    const ids = new Set(d.clients.filter(isExample).map((x) => x.id));
    return { ...d, clients: d.clients.filter((x) => !ids.has(x.id)), contacts: d.contacts.filter((x) => !ids.has(x.clientId)), visits: d.visits.filter((x) => !ids.has(x.clientId)) };
  });
  if (!data.clients.length) return (
    <div className="card">
      <h2 className="text-2xl">Sua lista começa com uma cliente</h2>
      <p className="mt-2 text-muted">Cadastre alguém que você atendeu e o VoltaAí avisa quando chamar.</p>
      <button className="btn mt-5 w-full" onClick={goAdd}>Cadastrar cliente</button>
      <button className="btn-soft mt-2 w-full" onClick={addExamples}>Ver com clientes de exemplo</button>
    </div>
  );
  return (
    <div className="space-y-7">
      {list.length ? (
        <div className="rounded-sm bg-forest p-6 text-paper">
          <p className="font-medium">{list.length} para chamar</p>
          <p className="font-display text-5xl">{c.brl(list.reduce((s, i) => s + i.x.value, 0))}</p>
          <p className="text-paper/85">em atendimentos esperando um oi</p>
        </div>
      ) : (
        <div className="card">
          <h2 className="text-2xl">Ninguém para chamar hoje</h2>
          <p className="mt-2 text-muted">Quando alguém chegar perto do dia, o nome aparece aqui.</p>
          {!data.clients.some(isExample) && <button className="btn-soft mt-4 w-full" onClick={addExamples}>Ver com clientes de exemplo</button>}
        </div>
      )}
      {data.clients.some(isExample) && <button className="btn-soft w-full" onClick={removeExamples}>Remover clientes de exemplo</button>}
      {(Object.keys(LABEL) as c.Bucket[]).map((b) => {
        const items = list.filter((i) => i.b === b);
        return items.length > 0 && (
          <section key={b}>
            <h2 className="mb-3 text-xl">{LABEL[b]}</h2>
            <ul className="space-y-3">
              {items.map(({ x }) => {
                const interval = service(x.serviceId)?.intervalDays ?? 21;
                const days = c.daysBetween(x.lastVisit, now);
                return (
                <li key={x.id} className="card">
                  <div className="flex items-center gap-3">
                    <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full border border-brass font-display text-2xl text-forest">{x.name[0]?.toUpperCase()}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-lg font-medium">{x.name}</p>
                      <p className="text-sm text-muted">{service(x.serviceId)?.name}, em {br(x.lastVisit)}</p>
                    </div>
                    {x.value > 0 && <p className="font-medium">{c.brl(x.value)}</p>}
                  </div>
                  <div className="mt-4"><Regua days={days} interval={interval} /></div>
                  <p className="mt-2 text-sm font-medium">{stage(days, interval).label}</p>
                  <a className="btn mt-4 w-full" target="_blank" rel="noreferrer"
                    href={c.waLink(x.phone, c.fillMessage(data.profile!.message, x.name, service(x.serviceId)?.name ?? "seu atendimento"))}
                    onClick={() => save((d) => ({ ...d, contacts: [...d.contacts, { clientId: x.id, date: now }],
                      clients: d.clients.map((k) => (k.id === x.id ? { ...k, contactedAt: now } : k)) }))}>Chamar no WhatsApp</a>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                    <button className="btn-soft" onClick={() => patch(x.id, { status: "agendou", statusAt: now })}>Agendou</button>
                    <button className="btn-soft" onClick={() => patch(x.id, { status: "sem_resposta", statusAt: now })}>Sem resposta</button>
                    <button className="btn-soft" onClick={() => save((d) => c.registerVisit(d, x.id, now))}>Atendi hoje</button>
                    <button className="btn-soft" onClick={() => confirm(`Nunca mais sugerir ${x.name}?`) && patch(x.id, { status: "nao_quer" })}>Não quer mais</button>
                  </div>
                </li>
              );})}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function Clients({ data }: { data: c.Data }) {
  const [note, setNote] = useState("");
  const now = c.today();
  const room = c.FREE_LIMIT - data.clients.filter((x) => x.status !== "nao_quer").length;
  const first = data.services[0]?.id ?? "";
  return (
    <div className="space-y-4">
      <p className="text-sm">Plano grátis: {c.FREE_LIMIT - room} de {c.FREE_LIMIT} clientes ativas.</p>
      <form className="card space-y-3" action={(f) => {
        const phone = c.normalizePhone(str(f, "phone"));
        if (!phone) return setNote("Confira o WhatsApp: DDD + número.");
        if (room <= 0) return setNote("Você chegou ao limite do plano grátis.");
        if (data.clients.some((x) => x.phone === phone)) return setNote("Esse número já está cadastrado.");
        const name = c.clean(str(f, "name"), c.MAX.name), lastVisit = str(f, "date");
        if (!name || !c.isDate(lastVisit) || lastVisit > now) return setNote("Confira o nome e a data.");
        const serviceId = str(f, "service");
        save((d) => ({ ...d, clients: [...d.clients, { id: uid(), name, phone, serviceId, lastVisit, value: c.money(str(f, "value")) }] }));
        setNote("Cliente salva.");
      }}>
        <label className="block">Nome<input name="name" required maxLength={c.MAX.name} className="field" /></label>
        <label className="block">WhatsApp com DDD<input name="phone" required maxLength={30} inputMode="tel" className="field" /></label>
        <label className="block">Serviço<select name="service" className="field">{data.services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">Último atendimento<input name="date" type="date" required defaultValue={now} max={now} className="field" /></label>
          <label className="block">Valor (R$)<input name="value" type="number" min="0" max={c.MAX.value} step="0.01" className="field" /></label>
        </div>
        <button className="btn w-full">Salvar cliente</button>
      </form>
      <p role="status" className="font-medium text-forest">{note}</p>
      <label className="card block">Importar CSV (nome;telefone;data)
        <input type="file" accept=".csv,text/csv" className="mt-2 block w-full text-sm" onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          if (file.size > c.MAX.csvBytes) { e.target.value = ""; return setNote("Arquivo grande demais. O limite é 1 MB."); }
          const { rows, invalid } = c.parseCsv(await file.text(), now);
          const seen = new Set(data.clients.map((x) => x.phone));
          const fresh = rows.filter((r) => !seen.has(r.phone) && !!seen.add(r.phone)).slice(0, Math.max(room, 0));
          save((d) => ({ ...d, clients: [...d.clients, ...fresh.map((r) => ({ ...r, id: uid(), serviceId: first, value: 0 }))] }));
          setNote(`${fresh.length} importadas, ${rows.length - fresh.length} repetidas ou acima do limite, ${invalid} linhas inválidas.`);
          e.target.value = "";
        }} />
      </label>
      <ul className="space-y-2">
        {data.clients.map((x) => (
          <li key={x.id} className="card flex items-center justify-between gap-3">
            <span><b>{x.name}</b><br /><span className="text-sm">{br(x.lastVisit)}{x.status === "nao_quer" && " · não quer mensagens"}</span></span>
            <span className="flex gap-2">
              <button className="btn-soft text-sm" onClick={() => save((d) => c.registerVisit(d, x.id, now))}>Atendi hoje</button>
              <button className="btn-soft text-sm" onClick={() => confirm(`Excluir ${x.name} e o histórico de atendimentos?`) && save((d) => ({ ...d, clients: d.clients.filter((k) => k.id !== x.id),
                contacts: d.contacts.filter((k) => k.clientId !== x.id), visits: d.visits.filter((k) => k.clientId !== x.id) }))}>Excluir</button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Pix({ data }: { data: c.Data }) {
  const [out, setOut] = useState<{ code: string; qr: string } | null>(null);
  const [note, setNote] = useState("");
  const p = data.profile!;
  return (
    <div className="space-y-4">
      <form className="card space-y-3" action={async (f) => {
        const o = { key: str(f, "key"), type: str(f, "type") as c.PixType, city: str(f, "city"), name: p.name, amount: Number(str(f, "amount")) };
        const code = c.pixPayload(o);
        if (!code) { setOut(null); return setNote("Confira a chave, o tipo, a cidade e o valor."); }
        save((d) => ({ ...d, profile: { ...d.profile!, pixKey: o.key, pixType: o.type, city: o.city } }));
        setOut({ code, qr: await QRCode.toDataURL(code, { width: 280 }) });
        setNote("");
      }}>
        <label className="block">Tipo de chave<select name="type" defaultValue={p.pixType} className="field">
          <option value="telefone">Telefone</option><option value="cpf">CPF ou CNPJ</option><option value="email">E-mail</option><option value="aleatoria">Aleatória</option></select></label>
        <label className="block">Sua chave Pix<input name="key" required maxLength={c.MAX.pixKey} autoComplete="off" defaultValue={p.pixKey} className="field" /></label>
        <label className="block">Sua cidade<input name="city" required maxLength={c.MAX.city} defaultValue={p.city} className="field" /></label>
        <label className="block">Valor do sinal (R$)<input name="amount" type="number" min="1" max={c.MAX.value} step="0.01" required className="field" /></label>
        <button className="btn w-full">Gerar Pix</button>
      </form>
      <p role="status">{note}</p>
      {out && <div className="card text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={out.qr} alt="QR Code do Pix" className="mx-auto" />
        <p className="mt-2 break-all rounded-sm bg-soft p-3 text-left text-xs">{out.code}</p>
        <button className="btn mt-3 w-full" onClick={() => navigator.clipboard.writeText(out.code).then(() => setNote("Código copiado."), () => setNote("Não deu para copiar. Selecione o código."))}>Copiar código</button>
        <p className="mt-2 text-sm">O dinheiro vai direto para você. Confira no seu banco antes de confirmar o horário.</p>
      </div>}
    </div>
  );
}

function Month({ data }: { data: c.Data }) {
  const s = c.monthStats(data, c.today());
  return (
    <dl className="space-y-3">
      {[["Clientes chamadas", s.called], ["Voltaram depois do contato", s.returned], ["Receita recuperada", c.brl(s.revenue)]].map(([k, v]) => (
        <div key={k} className="card"><dt className="font-medium text-muted">{k}</dt><dd className="font-display text-4xl text-forest">{v}</dd></div>
      ))}
    </dl>
  );
}

function Settings({ data, email, unsaved }: { data: c.Data; email: string; unsaved: boolean }) {
  const [note, setNote] = useState("");
  return (
    <div className="space-y-4">
      <form className="card space-y-3" action={(f) => {
        save((d) => ({ ...d, profile: { ...d.profile!, message: str(f, "message") || c.DEFAULT_MESSAGE },
          services: d.services.map((s) => ({ ...s, intervalDays: Math.min(365, Math.max(1, Number(str(f, "i" + s.id)) || s.intervalDays)) })) }));
        setNote("Ajustes salvos.");
      }}>
        {data.services.map((s) => (
          <label key={s.id} className="block">{s.name}: voltar a cada quantos dias
            <input name={"i" + s.id} type="number" min="1" max="365" defaultValue={s.intervalDays} className="field" /></label>
        ))}
        <label className="block">Mensagem (use {"{nome}"} e {"{servico}"})
          <textarea name="message" rows={4} maxLength={c.MAX.message} defaultValue={data.profile!.message} className="field py-2" /></label>
        <button className="btn w-full">Salvar</button>
      </form>
      <p role="status">{note}</p>
      <button className="btn-soft w-full" onClick={() => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
        a.download = "voltaai-meus-dados.json";
        a.click();
        URL.revokeObjectURL(a.href);
      }}>Exportar meus dados</button>
      <div className="card space-y-3">
        <p className="break-words">Você entrou como <b>{email}</b>.</p>
        <button className="btn-soft w-full" onClick={() => (!unsaved || confirm("Há alterações que ainda não foram salvas. Sair mesmo assim?")) && void signOut()}>Sair</button>
        <button className="btn-soft w-full text-wine" onClick={async () => {
          if (prompt("Isto apaga sua conta e todos os clientes, sem volta. Escreva EXCLUIR para confirmar.")?.trim().toUpperCase() !== "EXCLUIR") return;
          if (!(await deleteAccount())) setNote("Não foi possível excluir a conta. Tente de novo.");
        }}>Excluir minha conta</button>
      </div>
      <Link href="/privacidade" className="block text-center underline">Privacidade</Link>
    </div>
  );
}
