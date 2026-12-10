# C.A.O.S. Finanças (Projeto Carteira JF)

**Um C.A.O.S. pra organizar o seu caos.** App de finanças pessoais com um parceiro virtual, o **C.A.O.S.**: ele escuta,
faz as contas, reage ao que acontece, incentiva e puxa a orelha. Não é um chatbot de banco.

PWA **offline-first** (HTML + JavaScript puro) pra Android, iPhone e computador. O motor financeiro e a conversa rodam
**no aparelho**; a IA online é um complemento opcional. O C.A.O.S. **nunca grava nada sozinho**: ele propõe, você confirma.

> Versão e novidades de cada versão: [`docs/Versoes.md`](docs/Versoes.md) e a tela 🆕 do app (`js/novidades.js`).

## O que já faz

- **Dia a dia:** gastos e entradas com conta, forma de pagamento, parcelas, foto do comprovante e conta rachada;
  orçamento por categoria, orçamento de hoje, ofensiva, gráficos e extrato com busca e exportação.
- **Contas e cartões:** bancos, poupanças e cofrinhos (rendimento em % do CDI, inclusive por faixa), cartões e
  crediários com fatura, fechamento, vencimento e parcelas futuras, cofrinho que aumenta o limite, dinheiro guardado
  pra outra pessoa, contas em dólar e euro, transferências, investimentos, pontos (C6 Átomos, Meli Dólar…).
- **Mês:** compromissos (inclusive conta que outra pessoa paga), planos, metas, "E se eu comprar?" e sobra prevista.
- **Conversa com o C.A.O.S.:** "gastei 30 no mercado", "quanto rende meu cofrinho?", "tenho que pagar a academia
  dia 11", contas, juros, parcelas, consumo de combustível e de energia, glossário, dicas de economia. Tudo isso sem IA.
- **Prints e extratos:** até 5 prints por vez (comprovante, saldo, cartão, investimento, compra recusada), com leitura
  pela IA só quando você pede; extrato **OFX, CSV e PDF** lido no próprio aparelho, com conferência antes de gravar.
- **Personalidade:** emoções, 3 humores (Suave é o padrão), memória da conversa, avatar animado e voz opcional.
  A idade da pessoa ajusta o jeito de falar.
- **Pessoal × Empresa:** dois espaços separados no mesmo aparelho.
- **Alertas** com o número e um empurrão útil: orçamento, ritmo do mês, cartão no limite, conta vencendo, assinatura
  esquecida, dias sem anotar.

## Privacidade

- Sem conta, tudo fica só no aparelho (IndexedDB), com backup em JSON.
- Com conta (opcional, pra usar em vários aparelhos): **criptografia ponta a ponta**. A senha não sai do aparelho;
  cada registro é embaralhado (AES-GCM) antes de subir, e o servidor só vê tipo, id e data da mudança.
- A IA online recebe só **totais do mês** e a pergunta; a foto só vai quando você toca em "Ler com IA".

## Servidor (opcional)

Cloudflare Worker com a IA online (conversa, pesquisa de preços e viagens, leitura de prints), mercado (dólar, euro,
bolsa, Selic, CDI e IPCA, uma vez por dia útil), notícias (7h e 17h), lembretes por push (conferidos a cada 15
minutos), voz natural, conta e sincronização. Veja [`servidor/LEIA-ME.md`](servidor/LEIA-ME.md).

## Rodar no computador

```bash
npm run serve
```

Abra http://localhost:8080. Testes: `npm test` (Node 18+, sem dependências), `npm run test:telas` e
`npm run test:macaco` (toques ao acaso em todas as telas; precisam do Playwright).

## Publicar o site (Cloudflare Pages)

No Cloudflare Pages: comando de build `npm run build` e pasta de saída `dist`. O build copia só o app
(sem servidor, testes ou documentos).

## Instalar no celular

O app precisa estar num endereço `https` (service worker exige). Qualquer hospedagem estática serve,
por exemplo Cloudflare Pages apontando para este repositório, sem build e com a raiz como pasta de saída.

- **iPhone:** abra no Safari → Compartilhar → Adicionar à Tela de Início.
- **Android:** abra no Chrome → menu → Instalar app.

Regras do projeto para quem for mexer no código (inclusive o Claude Code): veja [`CLAUDE.md`](CLAUDE.md).
Cérebro do C.A.O.S.: [`docs/CAOS_Carteira.md`](docs/CAOS_Carteira.md). Próximas ideias: [`docs/Ideias.md`](docs/Ideias.md).
