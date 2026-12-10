# Auditoria do GPT (chat, 10/12/2026) — vereditos do Wally (11/12)

O JF pediu ao GPT, pelo chat (sem o Codex), uma auditoria só de leitura do repositório (main na 2.8.5.8, C.A.O.S. 3.6.4).
O GPT não mexeu em nada. Resumo do que ele disse e o que o Wally conferiu no código.

## O que ele viu (resumo)

Projeto bem maior do que a vitrine mostra: motor próprio, conversa local, leitura estruturada de prints pelo servidor
(o app decide o destino e a pessoa confirma), extratos OFX/CSV/PDF lidos no aparelho, personalidade com emoções e
memória, sincronização ponta a ponta. Ressalva dele: inspeção estática, sem rodar testes nem abrir o app.

## Achados e vereditos

| # | Achado | Conferido? | Veredito |
| --- | --- | --- | --- |
| 1 | Não há alerta de "exposição total ao crédito" (soma dos limites e das faturas/parcelas × renda) | Sim: só há alerta por cartão (80%/100%) e "saindo mais do que entrando" | **Entra depois** (Pendências). Ideia boa; tem que separar limite (potencial) de dívida (real), senão assusta à toa |
| 2 | `sw.js` abre só o banco `carteira-jf` (Pessoal): lembrete ligado na Empresa lia a hora e os gastos do Pessoal | Sim, real | **Corrigido na 2.8.6.3**: lê os dois espaços; a Empresa entra só com o lembrete ligado lá; não cria banco vazio |
| 3 | Selo de criador vem do apelido; `/conta/criar` não reserva o apelido | Sim, real (risco se a conta do JF não existir ou for apagada) | **Corrigido na 2.8.6.3** (servidor): apelido da `CRIADOR_CONTAS` é reservado; recriar só com `CRIADOR_PODE_CRIAR`. Precisa de `wrangler deploy` |
| 4 | Documentação velha (README 2.0.4, CAOS_Carteira 2.3.6, "69 jeitos") | Sim | **Corrigido**: README reescrito pro produto de hoje; os dois documentos antigos dizem que são fotos de uma versão antiga |
| 5 | Sem CI no GitHub | Sim | **Feito**: `.github/workflows/testes.yml` roda os testes do app e do servidor em cada PR |
| 6 | Rotinas do servidor: cron de 15 min, mercado 1×/dia útil, notícias 7h e 17h | Sim, bate com o código | **Documentado** no README. Não existe rotina de "3 vezes por dia" |
| — | Modelos de IA configurados no servidor | Informação | Fica só na configuração do servidor, como manda o CLAUDE.md |
