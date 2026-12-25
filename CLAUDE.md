# VoltaAí (micro SaaS)

Assistente de retorno para lash designers, nail designers e designers de sobrancelha que atendem sozinhas. Mostra quem precisa ser chamada de volta e abre o WhatsApp com a mensagem pronta. **Não é** agenda completa, ERP de salão nem marketplace.

O app fica em `voltaai/`. Leia também as regras do Next.js do projeto: @voltaai/AGENTS.md

## Situação (25/12/2026)

- Versão de teste funcionando: landing, login por link no e-mail ou senha, dados na nuvem (Supabase), clientes, "chamar hoje", sinal Pix, painel do mês, calculadoras e PWA.
- Ainda **não publicado** e sem cobrança.
- "VoltaAí" é nome provisório: falta conferir INPI e domínio.

## Comandos

Rode dentro de `voltaai/`:

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # regras do app
npm run test:banco   # ataques simulados contra as regras do banco
npm run build
```

Antes, copie `.env.example` para `.env.local` e preencha com os dados do projeto Supabase. O `.env.local` não vai para o GitHub: em outro aparelho, é preciso criá-lo de novo.

## Onde fica

- `voltaai/src/lib/core.ts`: regras puras (datas, retorno, Pix, CSV, validação). Mudou aqui, atualize `tests/core.test.ts`.
- `voltaai/src/lib/store.ts`: estado e salvamento. `cloud.ts`: sincronização com o Supabase.
- `voltaai/src/proxy.ts`: CSP com código novo a cada acesso.
- `voltaai/supabase/migrations/`: tabelas e regras de acesso (RLS).
- `voltaai/docs/`: validação, aquisição e segurança.
- `prompt-micro-saas-beleza.md`: pesquisa de nicho e plano por fases.

## Regras do projeto

- Celular primeiro (360 px), com tarefas frequentes em no máximo 3 toques.
- Nunca inventar depoimentos, números de usuárias ou resultados.
- O Pix vai direto para a profissional; a plataforma não recebe nem guarda dinheiro.
- "Receita recuperada" conta só quem foi chamada e depois atendida.
- Plano grátis: até 30 clientes. O limite vale também no banco, não só na tela.
- Tabela nova precisa de RLS e de teste em `tests/banco.mjs`.
- Mudança no banco entra como migração nova; não edite a `0001_init.sql`, que já foi aplicada.
- `service_role` nunca em variável `NEXT_PUBLIC_`.
- Não ligar `cacheComponents`: é incompatível com a CSP usada.
- Trabalhar em fases e parar para aprovação ao fim de cada uma.

## Próximos passos

1. Entrevistas da Fase 0 (`voltaai/docs/fase-0-validacao.md`). O critério para seguir está lá; o repositório não registra resultados ainda.
2. Configurar SMTP próprio: sem ele, só a equipe do projeto Supabase recebe os e-mails de login.
3. Cumprir a lista "Antes de abrir para clientes reais" em `voltaai/docs/seguranca.md`.
4. Publicar e, depois, fazer a cobrança (Fase 2).
