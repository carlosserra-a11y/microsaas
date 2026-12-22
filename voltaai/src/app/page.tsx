import Link from "next/link";
import { Demo } from "@/components/Demo";
import { Logo } from "@/components/Logo";

const whats = process.env.NEXT_PUBLIC_WHATSAPP?.replace(/\D/g, "");
const join = whats ? `https://wa.me/${whats}?text=${encodeURIComponent("Oi! Quero ser fundadora do VoltaAí.")}` : null;
const wrap = "mx-auto max-w-6xl px-5";

const faq = [
  ["Preciso trocar de agenda?", "Não. Continue no caderno, no Google ou no app que já usa. Aqui você só registra quando atendeu."],
  ["A mensagem é enviada sozinha?", "Não. O WhatsApp abre com o texto pronto e você decide se envia."],
  ["Vocês recebem o dinheiro do sinal?", "Não. O Pix é gerado com a sua chave e cai direto na sua conta."],
  ["Onde ficam os dados das clientes?", "Na sua conta, em um servidor no Brasil. Cada profissional só acessa as próprias clientes, e você pode exportar ou excluir tudo em Ajustes."],
];

export default function Home() {
  return (
    <main>
      <header className="border-b border-line">
        <div className={`${wrap} flex items-center justify-between py-5`}>
          <Logo />
          <Link href="/app" className="btn-soft">Entrar</Link>
        </div>
      </header>
      <div className={`${wrap} grid items-center gap-14 py-16 lg:grid-cols-[1.15fr_1fr] lg:py-28`}>
        <div>
          <h1 className="text-5xl leading-[1.05] sm:text-7xl">Sua melhor cliente é a que volta.</h1>
          <p className="mt-7 max-w-md text-lg leading-relaxed text-muted">O VoltaAí avisa quem está na hora da manutenção e deixa a mensagem escrita. Para lash, nail e sobrancelha.</p>
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <Link href="/app" className="btn">Experimentar sem custo</Link>
            <span className="text-muted">Sem cartão. Basta um e-mail.</span>
          </div>
        </div>
        <Demo />
      </div>

      <section className={`${wrap} grid gap-10 border-t border-line py-24 lg:grid-cols-2`}>
        <h2 className="h2">Sua agenda mostra quem marcou. E quem não marcou?</h2>
        <div className="space-y-4 text-lg">
          <p className="text-muted">Quem esquece de voltar não aparece em lugar nenhum. Fica um horário vazio, e você só percebe semanas depois.</p>
          <p>O VoltaAí faz a conta por você: pega a data do último atendimento, soma o intervalo de cada serviço e coloca o nome na lista no dia certo.</p>
        </div>
      </section>

      <section className="bg-soft py-24">
        <div className={wrap}>
          <h2 className="h2">Três minutos por dia</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {[["Registre o atendimento", "Nome, WhatsApp, serviço e data. Dá para importar uma planilha."],
              ["Abra a lista de hoje", "Atrasadas, quem vence na semana e quem sumiu, cada uma na sua régua."],
              ["Toque em chamar", "Revise o texto, envie e marque o que ela respondeu."]].map(([t, d], i) => (
              <li key={t} className="border-t border-forest pt-6">
                <span className="font-display text-5xl text-brass">{i + 1}</span>
                <h3 className="mt-3 text-2xl">{t}</h3><p className="mt-2 text-muted">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={`${wrap} py-24`} id="precos">
        <h2 className="h2">Comece de graça</h2>
        <p className="mt-3 max-w-xl text-lg text-muted">A cobrança ainda não começou. Estes são os preços previstos.</p>
        <div className="mt-10 grid gap-5 md:grid-cols-[1fr_1fr_1.25fr]">
          <div className="card"><h3 className="text-xl">Grátis</h3><p className="mt-3 font-display text-5xl">R$ 0</p>
            <p className="mt-4 text-muted">Até 30 clientes ativas, lista do dia, mensagem pronta e sinal Pix.</p></div>
          <div className="card"><h3 className="text-xl">Pro</h3><p className="mt-3 font-display text-5xl">R$ 29,90</p>
            <p className="mt-4 text-muted">Por mês. Clientes sem limite e acompanhamento do que voltou.</p></div>
          <div className="on-forest rounded-sm bg-forest p-6 text-paper">
            <h3 className="text-xl">Fundadora</h3><p className="mt-3 font-display text-5xl">R$ 19,90</p>
            <p className="mt-4 text-paper/85">Tudo do Pro, para as 30 primeiras, enquanto mantiver a assinatura.</p>
            {join ? <a className="btn mt-6 w-full !bg-paper !text-forest" href={join} target="_blank" rel="noreferrer">Quero ser fundadora</a>
              : <p className="mt-5 rounded-sm border border-paper/30 p-3 text-sm">As inscrições abrem em breve.</p>}
          </div>
        </div>
      </section>

      <section className="border-y border-line py-24">
        <div className={`${wrap} grid gap-10 lg:grid-cols-[1fr_1.4fr]`}>
          <h2 className="h2">Antes de testar</h2>
          <div className="border-t border-line">
            {faq.map(([q, a]) => (
              <details key={q} className="border-b border-line"><summary className="min-h-14 cursor-pointer py-4 text-lg">{q}</summary><p className="pb-5 text-muted">{a}</p></details>
            ))}
          </div>
        </div>
      </section>

      <section className={`${wrap} py-24 text-center`}>
        <h2 className="h2 mx-auto max-w-2xl">Tem alguém que já deveria ter voltado?</h2>
        <Link href="/app" className="btn mt-8 text-lg">Montar minha lista</Link>
      </section>
      <footer className={`${wrap} flex flex-wrap items-center justify-between gap-4 border-t border-line py-8`}>
        <Logo />
        <nav className="flex gap-6 font-medium"><Link href="/ferramentas">Ferramentas grátis</Link><Link href="/privacidade">Privacidade</Link></nav>
      </footer>
    </main>
  );
}
