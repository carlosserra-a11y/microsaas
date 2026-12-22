# Segurança do VoltaAí

Revisão de 21/12/2026. Nenhum sistema é 100% seguro; esta lista diz o que está protegido e o que falta.

## Protegido e testado
- **Código injetado:** CSP com código novo a cada acesso (`src/proxy.ts`). Também impede o envio de dados por script a outros sites e a abertura do app dentro de outra página.
- **Dados salvos:** `sanitizeData` valida tudo ao ler e ao gravar. Os dados das clientes ficam na conta, não no navegador.
- **Login:** e-mail confirmado, login anônimo desligado e mensagens que não revelam se um e-mail tem conta. Trocar a senha derruba os outros aparelhos. O link de acesso vale 1 hora e uma única vez; quem abre o e-mail da pessoa entra na conta dela.
- **Pix:** confere os dígitos de CPF e CNPJ, o formato da chave e o valor. Não confere se a chave pertence à pessoa certa.
- **Banco (`npm run test:banco`):** cada conta só acessa o que é seu, ninguém se dá assinatura e o limite grátis vale na API. Testado em Postgres local e no projeto real (21/12/2026). O Security Advisor não apontou problemas.
- **Dependências:** versões travadas, `npm audit` e assinaturas conferidas.

## Limites da versão atual
- A sessão fica aberta no navegador até a pessoa sair. Quem tiver acesso ao aparelho desbloqueado, ou uma extensão maliciosa, consegue entrar.
- A Supabase e quem administra o projeto conseguem ver os dados.
- A cópia exportada em Ajustes é um arquivo comum, com nomes e telefones.

## Antes de abrir para clientes reais
- [ ] Supabase, em Authentication: SMTP próprio, senha mínima de 10 caracteres, CAPTCHA e bloqueio de senhas vazadas (plano pago)
- [ ] Supabase, em URL Configuration: trocar `localhost` pelo endereço do site publicado
- [ ] Rodar o Security Advisor a cada mudança no banco
- [ ] Chave `service_role` só no servidor, nunca em variável `NEXT_PUBLIC_`
- [ ] Webhook de pagamento: conferir assinatura, recusar repetidos e buscar o valor no provedor
- [ ] Limite de requisições nas rotas de servidor e limite de registros por conta
- [ ] Backup do banco com restauração testada
- [ ] Verificação em duas etapas no GitHub, Supabase, hospedagem, domínio e e-mail
- [ ] LGPD: política revisada por advogado e plano para vazamento
- [ ] Teste de invasão por profissional independente
