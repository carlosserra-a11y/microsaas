import Link from "next/link";
import { Logo } from "@/components/Logo";
export default function Privacy() {
  return (
    <main className="mx-auto max-w-xl space-y-4 px-4 py-8">
      <Logo />
      <h1 className="text-4xl">Privacidade (rascunho)</h1>
      <p className="card">Texto ainda não revisado por advogado.</p>
      <p>Guardamos seu e-mail, seu perfil, sua chave Pix e o que você cadastra das clientes: nome, WhatsApp, serviço, datas e valores. Usamos isso só para o app funcionar.</p>
      <p>Os dados ficam em um banco da Supabase, em São Paulo. A conexão é criptografada e as regras do banco impedem que uma conta veja os dados de outra.</p>
      <p>Sua conta continua aberta neste navegador até você sair. Use um aparelho seu, com senha de bloqueio, e toque em Sair se for emprestado.</p>
      <p>Você é responsável por ter autorização para falar com cada cliente e deve parar quando ela pedir. O botão “Não quer mais” tira a cliente das sugestões.</p>
      <p>Não cadastre informações de saúde. Em Ajustes você pode exportar os dados ou excluir a conta com tudo o que há nela.</p>
    </main>
  );
}
