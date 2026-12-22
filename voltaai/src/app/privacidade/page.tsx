import Link from "next/link";
import { Logo } from "@/components/Logo";
export default function Privacy() {
  return (
    <main className="mx-auto max-w-xl space-y-4 px-4 py-8">
      <Logo />
      <h1 className="text-4xl">Privacidade (rascunho)</h1>
      <p className="card">Texto ainda não revisado por advogado.</p>
      <p>Nesta versão de teste, o que você cadastra fica salvo somente no seu navegador. Não recebemos os dados das suas clientes.</p>
      <p>Quem usar este mesmo navegador consegue ver os dados. Use o app só em aparelho seu, com senha de bloqueio, e não em computador compartilhado.</p>
      <p>Você é responsável por ter autorização para falar com cada cliente e deve parar quando ela pedir. O botão “Não quer mais” tira a cliente das sugestões.</p>
      <p>Não cadastre informações de saúde. Em Ajustes você pode exportar ou apagar tudo.</p>
    </main>
  );
}
