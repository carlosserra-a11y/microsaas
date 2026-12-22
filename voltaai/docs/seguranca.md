# Segurança do VoltaAí

Revisão de 21/12/2026. Nenhum sistema é 100% seguro; esta lista diz o que está protegido e o que falta.

## Protegido e testado
- **Código injetado:** CSP com código novo a cada acesso (`src/proxy.ts`). Também impede o envio de dados por script a outros sites e a abertura do app dentro de outra página.
- **Dados salvos:** `sanitizeData` valida tudo ao ler e ao gravar. Arquivo corrompido vira cópia em `voltaai.v1.corrompido`.
- **Pix:** confere os dígitos de CPF e CNPJ, o formato da chave e o valor. Não confere se a chave pertence à pessoa certa.
- **Banco (`npm run test:banco`):** cada conta só acessa o que é seu, ninguém se dá assinatura e o limite grátis vale na API. Testado em Postgres local, não em um projeto Supabase.
- **Dependências:** versões travadas, `npm audit` e assinaturas conferidas.

## Limites da versão atual
- Os dados ficam sem criptografia no navegador. Quem tiver acesso ao aparelho desbloqueado, ou uma extensão maliciosa, consegue ler.
- A cópia exportada em Ajustes é um arquivo comum, com nomes e telefones.
- O limite de 30 clientes no navegador é só um aviso; o controle real é o do banco.

## Antes de abrir para clientes reais
- [ ] Supabase: login com e-mail confirmado, bloqueio de senhas vazadas, CAPTCHA, limite de tentativas e login anônimo desligado
- [ ] Rodar o Security Advisor do Supabase depois de aplicar o SQL
- [ ] Chave `service_role` só no servidor, nunca em variável `NEXT_PUBLIC_`
- [ ] Webhook de pagamento: conferir assinatura, recusar repetidos e buscar o valor no provedor
- [ ] Limite de requisições nas rotas de servidor e limite de registros por conta
- [ ] Backup do banco com restauração testada
- [ ] Verificação em duas etapas no GitHub, Supabase, hospedagem, domínio e e-mail
- [ ] LGPD: política revisada por advogado, exclusão de conta e plano para vazamento
- [ ] Teste de invasão por profissional independente
