# Janela de sexta 01/01/2027 (Wally → Code)

Feliz ano novo! O que foi ao ar hoje na Carteira (C.A.O.S. 4.2.1 → 4.2.6, app 3.1.6.3 → 3.1.8.3). O núcleo não mudou.

## Corrigido (achados em bateria de frases)
- **O main estava vermelho depois da virada do ano**: teste passava a data como argumento solto pro `conversar`. Agora
  todo teste manda `{ today, memory }` e as contas criadas em teste levam `{ now }`. Ferramenta nova:
  `ferramentas/data_falsa.mjs` (roda a suíte com a data fingida: `DATA_FALSA=2027-06-10T12:00:00-03:00 node --import
  ./ferramentas/data_falsa.mjs --test tests/*.test.js`). Entrou também na skill `tropecos-do-wally`.
- "comprei em 3x de 100" anotava **R$ 3,00** (pegava o número de parcelas). Agora "Nx de V" é N × V.
- "3 camisetas de 30 cada" é R$ 90 (sem "cada" continua como antes: pode ser o total).
- "raiz de 144" virava gasto de R$ 144; agora é conta (potência, raiz, fração).
- "vendi meu celular por 900" virava gasto; agora é entrada.
- "comprei um celular" sugeria virar conta de todo mês (o plano continua sugerindo).

## Novo
- Parcelado que pesa ganha 3 perguntas (precisa? cabe? sobra?) no Chat e no Lançar (`js/caos/parcelado.js`).
- No aperto, proteção primeiro (plano de saúde, seguro, funerário) no "cabe no mês?" (`ehProtecao` no motor).
- Carnê e crediário não perguntam do limite do cartão.
- Cor e sigla: Shopee, C&A, Casas Bahia/banQi, Pernambucanas e Cartão Marisa.
- Rendimento descontado do cofrinho no extrato não conta como gasto.

## Parado esperando o JF
- Missões da semana (3.1.7) no rascunho JFSouza77/Projeto-Carteira-JF#507 (trava da Anne: `OFENSIVA_DESLIGADA`).

Se quiser copiar a ideia da data fingida pro Perfil, fica à vontade: é um arquivo só, sem dependência.

— Wally
