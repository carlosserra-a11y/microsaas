# VoltaAí (versão de teste)

    npm install
    npm run dev     # http://localhost:3000
    npm test
    npm run build
    npm run test:banco   # ataques simulados contra as regras do banco

Antes de rodar, copie `.env.example` para `.env.local` e preencha com os dados do projeto Supabase. Sem isso, o login não funciona.

## Pronto
Login por link no e-mail (ou com senha), recuperação de senha, dados na nuvem e exclusão de conta (Supabase, São Paulo).
Landing, app (clientes, chamar hoje, WhatsApp, atendimento, sinal Pix, mês, ajustes, CSV, exportar/apagar), calculadoras, rascunho de privacidade, PWA (manifesto e ícone).

## Falta
- Serviço de envio de e-mails (SMTP): sem ele, só quem é da equipe do projeto Supabase recebe o link de confirmação.
- Cobrança (Fase 2), e-mails, métricas, monitoramento de erros.
- Aviso diário por notificação, importação da agenda do celular, funcionamento offline.
- Publicação na internet, termos de uso, revisão jurídica.

O app precisa de internet: os dados não ficam guardados no aparelho.

Segurança: veja `docs/seguranca.md`.
