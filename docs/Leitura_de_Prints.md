# Leitura de prints e fotos (mapa do C.A.O.S.)

Pedido do JF (14/12/2026): "varredura pesada nos prints… como ele está lendo, como está interpretando… categorias…
cartão, Pix, crédito, débito, cheque especial, cheque… saldo de banco, saldo de aplicativo". E deixar pronto pra levar
pro app de estoque um dia (sem pressa).

## 1. O caminho de um print

1. A pessoa manda a foto no Chat. Sem IA online ligada, a foto fica guardada e a **legenda** pode virar o gasto
   (`legendaComoGasto`).
2. Com a IA: `ia.lerImagem` → servidor `/ia/imagem` (`servidor/worker.js`, `iaImagem`). A IA devolve um JSON
   (o esquema é o `esquemaImagem` de `servidor/worker.js`): `tipo`, `valor_centavos`, `data`, `hora`, `estabelecimento`, `categoria`, `pagamento` (o texto
   do print), `forma`, `app`, `banco`, `desconto_centavos`, `recusado`, `pagamentos` (vários), `saldos`, `agendados`,
   `cofrinho`, `estornos`, `investimento`, `cartao`, `pontos`, `resumo`, `confianca`.
3. O app decide, nesta ordem (`fotoNoChat` em `js/telas/chat.js`):
   compra recusada → pontos (Átomos, Meli Dólar) → tela do cartão (limite) → saldo do banco → investimento →
   estorno e cofrinho → agendado → **vários pagamentos** (um Confirmar lança todos) → **um gasto**.
4. Num gasto, cada coisa vem de um lugar:

| O quê | De onde vem | Função |
| --- | --- | --- |
| Valor, data, hora | IA | — |
| Descrição | loja + app ("iFood · Burger do Zé") | `notaDoPrint` (`js/caos/economia.js`) |
| Categoria | 1º a IA; se ela disse "Outros", o nome da loja; depois o que a pessoa já fez com esse nome; por fim a hora e o valor (lanche à noite) | `categoriaPeloNome`, `sugerirCategoria`, `palpitePelaHora` |
| Forma e conta | 1º a legenda; senão o texto do pagamento do print + o banco do print | `pagamentoDoPrint` + `lerPagamento` |
| Falta conta? | pergunta "de qual banco/cartão?" | `seguirPagamento` |

## 2. Jeitos de pagar (2.9.9.8)

O app guarda 4 formas: dinheiro, Pix, débito e crédito. O resto é **de onde saiu**:

| No print | Forma no app | Conta |
| --- | --- | --- |
| Pix | Pix | banco do print ou da legenda |
| Débito, "Debitamos da sua conta" | Débito | banco do print |
| Crédito, "final 1234", Apple Pay / Google Pay | Crédito | cartão daquele banco (nunca a conta corrente) |
| Uber Cash, saldo 99Pay, saldo iFood, saldo da conta Amazon, saldo Mercado Pago | Débito | a conta "Saldo em app" (ou a conta do banco digital) |
| Vale-refeição / alimentação | Débito | a conta do benefício (Alelo, VR…) |
| Boleto | Débito | banco do print |
| Cheque | Débito | banco do print |
| Cheque especial / limite da conta | Débito | banco do print, **com aviso dos juros** |
| Cheque devolvido / sem fundos | não é gasto (recusado), com aviso do CCF | — |
| Dinheiro | Dinheiro | — |
| Pontos (Livelo, Esfera) | pergunta | — |

Gift card e recarga de app: **gasto na compra** (2.9.9.6). Usar o saldo depois não se anota de novo.

## 3. Categorias pelo nome da loja

`tests/categorias_print.test.js` tem a bateria (nomes do jeito que vêm no print: maiúsculas, grudados, com cidade).
Decisões que continuam: padaria é Mercado, loteria é Lazer (aposta de bet é Apostas), Leroy Merlin e Havan são
Utilidades, Detran e IPVA são Impostos. Operadora sozinha ("VIVO", "CLARO S.A.") é Contas; no meio de uma frase,
"claro" e "vivo" são palavras comuns e não contam.

## 4. Limite da IA (2.9.9.8)

- 20 usos por dia por aparelho (`IA_LIMITE_DIA`), **fotos e conversa juntas**. O dia vira à meia-noite de Brasília
  (antes virava às 21h, na meia-noite UTC).
- Cada resposta da IA traz `uso: { usados, limite, fotos }`. `GET /ia/uso` mostra sem gastar.
- O app mostra o uso em ⚙️ Ajustes → IA online, e o C.A.O.S. avisa uma vez quando faltam 5, falta 1 e no último.
  "Quantas fotos posso mandar?" no Chat responde com o número de hoje.
- Um print com várias compras gasta 1 uso só. O criador não tem limite.

## 5. O que dá pra levar pro app de estoque

Tudo abaixo é função pura (sem tela, sem banco de dados), pronto pra copiar:

- `js/caos/notificacao.js`: lê notificação de banco e limpa nome de loja (`limparNomeLoja`, marcas e intermediários).
- `js/caos/economia.js`: `notaDoPrint`, `pagamentoDoPrint`, `avisoDoPagamento`.
- `js/caos/conversa.js`: `categoriaPeloNome` + `SINONIMOS` (no estoque, vira "seção da casa": despensa, limpeza,
  higiene), `lerPagamento`.
- `js/caos/glossario.js`: o formato dos termos.
- `servidor/worker.js`: o esquema da leitura de imagem. Pro estoque falta um campo novo: **itens da nota**
  (nome, quantidade, unidade, preço), que a nota fiscal do mercado já mostra.
- O núcleo do C.A.O.S. (`js/caos/nucleo.js`) já é o mesmo nos projetos.

## 6. Bateria com os prints do JF

O JF manda os prints do dia a dia no chat com o Wally (não no repositório). Pra cada um:

1. O Wally olha o que a IA deveria ler e o que o app faria com isso.
2. Se errar, vira um caso de teste com **dados inventados** (loja, valor e final de cartão trocados).
3. O print de verdade nunca entra no repositório.

Tipos que ainda faltam testar com print real: nota fiscal de mercado (com itens), comprovante de boleto, extrato com
cheque, tela de saldo negativo (cheque especial), recibo do Uber pago com Uber Cash, pedido da Amazon pago com saldo,
notificação do Android, print do PicPay, print do Nubank.
