# VoltaAí (versão de teste)

    npm install
    npm run dev     # http://localhost:3000
    npm test
    npm run build
    npm run test:banco   # ataques simulados contra as regras do banco

Opcional, em `.env.local`: `NEXT_PUBLIC_WHATSAPP=55DDDNUMERO` (botão da lista de fundadoras).

## Pronto
Landing, app (clientes, chamar hoje, WhatsApp, atendimento, sinal Pix, mês, ajustes, CSV, exportar/apagar), calculadoras, rascunho de privacidade, PWA (manifesto e ícone).

## Falta
- Login e nuvem (Supabase): há só o SQL em `supabase/migrations`, testado em Postgres local, não aplicado em um projeto.
- Cobrança (Fase 2), e-mails, métricas, monitoramento de erros.
- Aviso diário por notificação, importação da agenda do celular, funcionamento offline.
- Publicação na internet, termos de uso, revisão jurídica.

Os dados ficam no navegador: limpar o navegador apaga tudo.

Segurança: veja `docs/seguranca.md`.
