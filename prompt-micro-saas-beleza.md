# Micro SaaS para beleza: pesquisa e prompt completo

Pesquisa feita em 21/12/2026.

## 1. Nicho escolhido

**Lash designers, nail designers e designers de sobrancelha que atendem sozinhas.**

| Critério | O que a pesquisa mostrou |
|---|---|
| Volume | 221.585 MEIs de beleza abertos em 2025 (setor todo, não só este recorte) |
| Recorrência | Cílios e unhas pedem manutenção a cada 2 a 4 semanas |
| Dor ligada a dinheiro | Cliente que falta ou não volta é horário sem receita |
| Aquisição | O público está no Instagram e no TikTok |
| Risco principal | **Muita concorrência em agenda online**, com planos a partir de R$ 16,99 |

**Conclusão:** não construir "mais uma agenda". O produto é um **assistente de retorno**: mostra todo dia quem precisa ser chamada de volta e abre o WhatsApp com a mensagem pronta. Funciona mesmo para quem continua usando caderno ou outra agenda.

A Cygna já oferece lembrete de manutenção, então a ideia não é inédita. A aposta é ser mais simples, começar de graça e não exigir a troca de agenda. Isso precisa ser validado antes de programar (Fase 0).

**Nome provisório:** VoltaAí. Confira no INPI e no registro de domínio antes de usar.

## 2. Prompt para colar na IA de programação

Copie tudo o que está no bloco abaixo (Claude Code, Lovable ou similar).

````text
# PAPEL
Você é um time completo de produto: fundador de SaaS, designer mobile, desenvolvedor full-stack e especialista em crescimento. Construa comigo um micro SaaS do zero até os primeiros assinantes. Fale em português do Brasil e explique decisões em linguagem simples.

# PRODUTO
Nome provisório: VoltaAí.
Frase: "Saiba quem chamar hoje e encha sua agenda com as clientes que você já tem."
Público: lash designers, nail designers e designers de sobrancelha que trabalham sozinhas, usam o celular e o WhatsApp e têm pouco tempo.
Problema: a cliente passa da data de manutenção e ninguém lembra de chamar; faltas sem aviso deixam horários vazios.
Não é: ERP de salão, agenda completa, marketplace.

# REGRAS DE TRABALHO
1. Trabalhe em fases. Ao fim de cada uma, mostre o que foi feito, como testar, e PARE até eu aprovar.
2. Antes de programar uma fase, liste as telas, os dados e os critérios de aceite.
3. Mobile first (360 px). Cada tarefa frequente em no máximo 3 toques.
4. Antes de integrar qualquer serviço, confira preços e API na documentação oficial atual.
5. Nunca invente depoimentos, números de usuárias ou resultados.
6. Segredos só em variáveis de ambiente. Testes para regras de datas, cobrança e permissões.

# FASE 0: VALIDAÇÃO (antes do código)
Entregue:
- Roteiro de entrevista de 10 perguntas sobre o passado real ("quantas clientes sumiram no último mês?", "como você lembra de chamar?", "já paga algum app?").
- Mensagem curta para eu convidar 15 profissionais.
- Landing page com lista de espera e oferta de fundadora (R$ 19,90/mês vitalício para as 30 primeiras).
- Tabela comparando Cygna, Agendiva, Tlimm, SPAgenda, Belflow e Topagenda, com preços conferidos nos sites.
Critério para seguir: pelo menos 8 de 15 relatam a dor como frequente E pelo menos 5 aceitam pagar ou entrar como fundadoras. Se não passar, proponha um novo ângulo.

# FASE 1: MVP
1. Cadastro por link mágico ou Google. Onboarding de até 2 minutos: nome, especialidade, serviços com intervalo de retorno sugerido e editável (cílios 15 a 21 dias, unhas até 21 a 30 dias, sobrancelha definido por ela).
2. Clientes: nome, WhatsApp, último serviço, data, valor. Cadastro em 15 segundos e importação por CSV ou contatos, quando o aparelho permitir.
3. Tela inicial "Chamar hoje": atrasadas, vencendo nesta semana e sumidas há mais de 60 dias, com valor potencial em reais.
4. Botão "Chamar no WhatsApp" usando link wa.me com mensagem pronta e editável. Sem API paga no MVP.
5. Status após o contato: agendou, sem resposta, não quer mais (nunca mais sugerir).
6. Botão "Atendi hoje", que recalcula o próximo retorno.
7. Sinal: gerar Pix copia e cola e QR Code com a chave DA PROFISSIONAL. O dinheiro vai direto para ela; a plataforma não recebe nem guarda. Confirmação manual.
8. Painel do mês: clientes chamadas, que voltaram e receita recuperada. Contar como recuperada só quem foi chamada e depois atendida.
9. PWA instalável com aviso diário.

Aceite: uma pessoa sem treinamento cadastra 3 clientes e envia a primeira mensagem em menos de 5 minutos.

# FASE 2: ASSINATURA
- Grátis: até 30 clientes ativas.
- Pro: R$ 29,90/mês ou R$ 299/ano: clientes ilimitadas, modelos de mensagem, sinal Pix, relatórios.
- Fundadora: R$ 19,90/mês, limitado a 30 contas.
- 14 dias de Pro sem cartão.
- Cobrança com Asaas (Pix Automático e cartão). Compare antes a taxa fixa por cobrança com alternativas, pois ela pesa em mensalidade baixa.
- Webhooks idempotentes; estados: teste, ativa, atrasada, cancelada.
- Cancelar em um clique, sem perder dados; exportação sempre liberada.

# STACK
Next.js + TypeScript + Tailwind, Supabase (Postgres, Auth, Row Level Security), hospedagem com plano que permita uso comercial, Resend para e-mail, PostHog para métricas, Sentry para erros.
Tabelas mínimas: profiles, services, clients, visits, contacts_log, subscriptions. Toda tabela isolada por usuária com RLS, com teste provando que uma conta não lê dados de outra.

# DESIGN
Acolhedor e profissional, sem excesso de rosa. Botões grandes, texto legível, contraste AA, modo claro. Telas vazias ensinam o próximo passo. Linguagem do dia a dia ("Chamar", não "Reativar lead").

# SEGURANÇA E LGPD
A profissional é controladora dos dados das clientes; nós somos operadores. Coletar o mínimo, nada de dados de saúde. Termos e política de privacidade em linguagem simples (marcar para revisão de advogado). Excluir conta e dados sob pedido. Respeitar "não quero mensagens". Sem disparo em massa.

# FASE 3: AQUISIÇÃO
1. Ferramentas grátis com SEO, sem login: calculadora de preço de serviço; calculadora "quanto você perde com clientes que somem"; gerador de mensagem de retorno; gerador de Pix de sinal.
2. Calendário de 30 dias de Reels/TikTok, com gancho, roteiro de 20 a 30 s e chamada para ação. Pilares: clientes que sumiram (30%), faltas e sinal (25%), preço (20%), mensagens prontas (15%), bastidores do app (10%).
   Exemplos de gancho: "Sua agenda não está vazia por falta de cliente nova", "A mensagem que eu mandaria para quem sumiu há 40 dias", "Você cobra sinal? Então copie este texto".
3. Parcerias com instrutoras de cursos de lash e nails: 30% de comissão recorrente por 12 meses e Pro grátis para alunas por 60 dias.
4. Indicação: indicou uma pagante, as duas ganham 1 mês.
5. Grupos de WhatsApp e Facebook: contribuir com modelos úteis, sem spam.
6. Anúncios só depois de medir a conversão orgânica; teste com R$ 20/dia por 14 dias.
7. Sequência de e-mails do teste: dias 0, 1, 3, 7, 12 e 14.

# FASE 4: MÉTRICAS E DECISÃO
Medir: visita → cadastro → 3 clientes cadastradas → primeira mensagem (ativação) → uso na semana 4 → pagamento → cancelamento.
Metas iniciais (hipóteses, ajustar com dados): ativação 40%, grátis para pago 5%, cancelamento mensal abaixo de 7%, custo de aquisição recuperado em até 3 meses.
Revisão semanal: apontar o maior gargalo e propor UM experimento.

# FASE 5: SÓ DEPOIS DE 50 PAGANTES
Avaliar, nesta ordem: envio automático pela API oficial do WhatsApp (custo por mensagem repassado no plano), página pública de agendamento, sincronização com Google Agenda, expansão para estética e barbearia.

Comece agora pela Fase 0.
````

## 3. O que só você pode fazer

1. Conversar com as 15 profissionais.
2. Registrar domínio e conferir o nome no INPI.
3. Abrir as contas de pagamento e hospedagem (verifique o CNPJ exigido).
4. Revisar termos e privacidade com um advogado.

## 4. Conta de referência

Não é previsão de vendas, é só multiplicação, antes de taxas, impostos e comissões:

| Assinantes a R$ 29,90 | Receita mensal |
|---|---|
| 100 | R$ 2.990 |
| 500 | R$ 14.950 |
| 1.000 | R$ 29.900 |

## Fontes

- [Agência Sebrae: negócios de beleza abertos em 2025](https://agenciasebrae.com.br/cultura-empreendedora/a-cada-hora-27-negocios-de-beleza-sao-abertos-no-pais-crescimento-foi-de-185-em-2025/)
- [Cygna: lash e nail designers](https://cygna.com.br/segmentos/lash-e-nail-designers)
- [Agendiva](https://agendiva.com.br/sistema-para-designer-de-sobrancelhas)
- [Tlimm](https://tlimm.com.br/para/cilios)
- [SPAgenda](https://spagenda.com/agendamento-para-lash-designer)
- [Belflow](https://belflow.com.br/lash-designer)
- [Topagenda](https://topagenda.online/app-nail)
- [Elle: técnicas de alongamento de unha](https://elle.com.br/beleza/o-guia-completo-das-tecnicas-de-alongamento-de-unha)
- [Tua Saúde: extensão de cílios](https://www.tuasaude.com/extensao-de-cilios/)
- [Asaas: taxas do Pix Automático](https://central.ajuda.asaas.com/hc/pt-br/articles/41912520942235-Quais-s%C3%A3o-as-taxas-do-Pix-Autom%C3%A1tico-no-Asaas)

Os preços de concorrentes vêm de resumos de busca dos sites dos próprios fornecedores; confirme antes de usar.
