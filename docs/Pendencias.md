# Pendências da Carteira (lista única)

Um lugar só pra ver o que está aberto (sugestão do Code do Perfil, 12/11/2026; o JF tem TDAH, uma lista ajuda).
Os detalhes continuam em `Pedidos_do_JF.md`, `Rascunhos_da_Semana.md` e `Ideias.md`; aqui fica só o resumo.
Atualizada pelo Wally a cada rodada.

## C.A.O.S. de olho: autonomia (JF, 19/12) — ✅ 3.1.6 (24/12), os 5 itens abaixo (cripto usa as cotações que o servidor já traz)

O JF quer que o C.A.O.S. não fale só quando é chamado: que aprenda com o que a pessoa anota e avise sozinho, gastando o
mínimo de IA ("tudo que for possível e não gastar tanto crédito de IA"). Já feito em 19/12 (3.1.4): conversa do dia a dia
(como tá o mês, salário, iFood/jogos com média, plano do mês, Global Account). Plano, nesta ordem, tudo sem IA:
1. **Ficha da pessoa** (memória do C.A.O.S., só leitura dos dados): salário (valor e dia de costume), média por categoria,
   gastos de rotina, compras grandes, moedas que ela tem. Ele "fica sabendo" sem a pessoa contar duas vezes.
2. **Recado do dia** no Início e na abertura do Chat: 1 observação por dia escolhida do radar + ficha ("o salário costuma
   cair dia 5 e ainda não anotou", "delivery passou da sua média", "faltam 10 dias e sobram R$ X"). Sem repetir o mesmo.
3. **"Fica de olho pra mim"**: a pessoa pede pelo Chat ("me avisa se o delivery passar de 300", "me lembra de guardar
   200 quando o salário cair") e ele guarda o vigia; o aviso sai no Chat e no push que já existe (o push continua vazio).
4. **Moedas**: dólar e euro já vêm do /mercado (BrasilAPI); quem tem conta em dólar ganha "o dólar subiu/caiu X% desde
   que você comprou". Cripto precisa de fonte nova no servidor (CoinGecko ou parecida): conferir antes se é de graça.
5. Plano do mês (3.1.4) virar acompanhamento: o objetivo escolhido vira meta e o recado do dia cobra de leve.

## Rodada grande de quinta 17/12 (JF: "senta o pau e faz tudo") — ✅ 3.1.0
- ✅ Cartões de metrô, trem e barca (Jaé, Riocard, Bilhete Único, TOP/BOM, VEM, BHBUS, SitPass, Passe Rápido…), recarga e passagem certinhas.
- ✅ Glossário 200: cartão de transporte, recarga (pontos de recarga, Banestes no ES), integração, passe escolar/gratuidade, aproximação.
- ✅ Pix pra pessoa pergunta "foi com o quê?" (Chat, notificação e print).
- ✅ Área dos Cofrinhos em Contas e cofrinho/cashback de cada banco (`js/caos/bancos_info.js`, taxas de dez/2026: revisar de tempos em tempos).
- ✅ Conferir todos os saldos de uma vez (pro JF refazer o controle depois de dias sem anotar).
- ✅ Servidor: CDI pela BrasilAPI no ar (17/12). O servidor agora publica sozinho pelo GitHub (Actions "Servidor no ar") a cada mudança em `servidor/` na `main`; o JF também pode rodar pelo celular (Run workflow).
- ✅ 3.1.2.1 (18/12): botão "Recarregar" no cartão de transporte em Contas.
- ✅ 3.1.2.2 (18/12): Will Bank foi liquidado pelo BC em 21/01/2026: o app avisa (Chat e Contas). Caixa e Banestes continuam sem taxa de cofrinho confirmada (nada novo na pesquisa de 18/12).

## Ideias do AI Studio (JF, 16/12) — pra rodada de quinta 17/12 (18h) e sexta

Vereditos completos em `revisoes/2026-12-16_aistudio_vereditos.md`. Entram, nesta ordem:
1. ✅ 3.0 (16/12): lembrete de backup a cada 30 dias, só pra quem usa sem conta.
2. ✅ 3.0.1 (16/12): ➕ Lançar travado sem conta: "Começar com a carteira", com o valor que tem nela.
3. ✅ 3.0.3 (16/12): Início com "Contas pra pagar" (atrasada, vence hoje, vence amanhã) e botão "Paguei".
4. ✅ 3.0.4 (16/12): compromisso "toda semana" e "a cada 15 dias" (já era o item 1 do Mercado Pago, abaixo).
5. ✅ 3.0.5 (16/12): todos os `prompt()` (14) e `confirm()` (30) viraram a janela do app (`js/pergunta.js`).
6. ✅ 3.0.6 (16/12): "De novo?" no ➕ Lançar: até 4 gastos repetidos (3+ vezes em 60 dias) preenchem tudo menos o valor.
7. ✅ 3.0.7 (16/12): "Tenho reserva?" no Chat: conta só o que sai em até 1 dia, diz o prazo do resto e deixa de fora a garantia do cartão (o cofrinho ligado ao limite).
- Não entram: pausar avatar (já existe desde 13/11), proxy local (não precisa). Depois: busca geral, senha/biometria,
  dividir os arquivos grandes aos poucos.

## Saldo em app e pagamento em duas partes (JF, 13/12) — ✅ tudo feito no mesmo dia (2.9.9.4 e 2.9.9.5)

- ✅ 2.9.9.4: tipo "Saldo em app", grupo de apps na lista de bancos, pagamento em partes pelo Chat (com o mesmo
  `grupoPagamento`), pergunta quando as contas não batem ou faltam os valores.
- ✅ 2.9.9.5: "Pagou de dois jeitos?" no ➕ Lançar, apagar uma parte pergunta das outras, etiqueta "➗ parte de" na
  lista, reembolso com "Voltou pra onde?" (o saldo do app), gift card/recarga = transferência pro app, formiguinha.
- Ideia pra depois (não pedida): o print do estorno do iFood já sugerir o saldo do app como destino.


Ideia do JF: o iFood tem saldo (estorno, gift card) e ele pagou um lanche com Pix do Inter + R$ 1 do saldo do iFood.
Vale pra Uber, tag de pedágio (Sem Parar, Veloe, C6 Tag), Mercado Pago, gift card etc.

1. **Saldo em app** (tipo de conta novo, ao lado de corrente, poupança e cofrinho): "Saldo do iFood", "Saldo da Uber",
   "Tag do pedágio". Conta no patrimônio, mas o C.A.O.S. não chama de reserva (só dá pra gastar naquele app).
   Estorno que vira saldo no app entra nele (não na conta do banco). Gift card comprado = transferência do banco pro app.
2. **Pagamento em duas partes**: um gasto só, com até 3 partes (cada uma com a sua conta ou cartão e o valor). No chat:
   "gastei 20 no iFood, 19 no Pix do Inter e 1 do saldo do iFood" → uma proposta com as duas partes; se a pessoa só disser
   "paguei com Inter e saldo do iFood" sem os valores, ele pergunta quanto foi de cada. No Lançar: "+ outra forma de
   pagamento". Cada parte mexe só no saldo (ou na fatura) dela; a categoria e os gráficos contam o gasto uma vez.
   Modelo: gastos-irmãos ligados por `grupoPagamento` (menos risco que mudar o gasto inteiro); apagar um pergunta se apaga
   as outras partes.

## Estorno, cofrinho e PicPay (JF, 11/12 à tarde)

- ✅ 2.9.9.1: estorno/reembolso e "Reserva programada" no print, "Foi reembolsado" no lápis, reembolsos na
  Retrospectiva, glossário com os cofrinhos do PicPay. ✅ Servidor publicado em 17/12 (campos `estornos` e `cofrinho` no ar).
- Esperando: o JF vai olhar o Mercado Pago e o C6 atrás de mais coisa útil.
- ✅ 2.9.9.2 (documento do Mercado Pago): 5 termos no glossário, "cashback tem limite?", conta do Meli+.
- Do Mercado Pago, pra dezembro (decisão do Wally, em ordem):
  1. ✅ 3.0.4: Repetição **semanal e quinzenal** (antes só mensal): a reserva por frequência do MP é diária/semanal/quinzenal/mensal.
  2. ✅ 3.0.9.1: **Reserva por gasto**: a pessoa diz "guardo R$ 5 a cada gasto" e o C.A.O.S. mostra quanto isso deu no mês e propõe a
     transferência pro cofrinho (proposta, nunca automático).
  3. ✅ 3.1.6.3 (01/01): **Retirada com rendimento descontado** (Cofrinho Mercado Livre): no print, "Rendimento descontado" não é gasto.
  4. ✅ 3.0.7: (C6 e Inter, 12/12) **Dinheiro em garantia**: marcar numa conta ou cofrinho "está preso como garantia do cartão"
     (C6 Limite Garantido, Inter Poupança Mais Limite, PicPay Cofrinho do Cartão); o C.A.O.S. não conta como reserva livre.
  5. ✅ (2.8.5 + 3.0.7) (C6 e Inter) **Prazo de resgate do investimento** (D+0, D+1, D+30) na ficha do investimento, pra dizer o que dá
     pra usar numa emergência.
  6. ✅ 3.0.9.1: (C6) **Busca geral** no app (gasto, conta, compromisso pelo nome).
  - Já existia: pagamento de fatura e "Inclusão de Pagamento" fora dos gastos, IOF à parte, compra em dólar pelo valor em
    reais, olhinho que esconde os valores no Início.
  - Não entra: vitrine de empréstimo, seguro e consórcio (oferta não é dívida e não é papel do C.A.O.S.); fazer Pix de verdade
    (precisa de integração com banco); extrato de carbono como função (fica só a explicação no glossário).
  - Não entra: score de crédito (a Carteira não tem dado pra calcular nota) e vitrine de ofertas (não é o papel do C.A.O.S.).
- Ideia pra depois: rendimento do cofrinho que aparece no extrato ("Rendimentos +R$ 0,04") entrar sozinho no cofrinho.

## Janela de sexta 11/12: o que foi ao ar (2.9.1 a 2.9.9)

- ✅ Exposição ao crédito (2.9.1), aviso antes de salvar (2.9.2), Retrospectiva do Mês (2.9.3), simulador com o limite
  do cartão (2.9.4), Olho no Futuro (2.9.5), Palavra do Dia (2.9.6), Por Que Comprei? (2.9.7), Óleo no Radar (2.9.8),
  Noções de Carro (2.9.9). Achados do GPT de 11/12: todos resolvidos.
- Repaginada: o que sobra está travado (missões e toque no dia da ofensiva: `OFENSIVA_DESLIGADA`, decisão da Anne;
  **25/12: as Missões da semana estão prontas num rascunho sem publicar (PR #507), esperando o ok do JF**;
  sons ficam desligados de fábrica; personalidade nova precisa do núcleo e do ok do JF).
- **Selic/CDI no app:** precisa de uma fonte que aceite chamada do Cloudflare (o BCB recusa); por enquanto o glossário
  manda conferir no site do Banco Central.

## Avatar mais vivo e fluido (JF, 08/12: "mais pra frente")

- O JF quer o avatar se mexendo com mais fluidez e trocando os rostinhos, mais vivo. A travada foi resolvida na 2.8.1.1
  (acessórios escondidos parados, laço mais leve, retratos do Chat menores). O que ainda pesa, pra essa rodada: as 9
  partículas que giram em volta mudam o `transform` do SVG a cada quadro (repinta o avatar inteiro, com o brilho neon); o
  Início sem avatar fica ~48 quadros/s e com ele ~35-45 (CPU 4x mais lenta). Ideia: partículas num canvas ou em camada
  própria. O avatar.js vem do Perfil: conversar com o Code (recado de 08/12).

## Pausa de novembro (JF, 20/11): até 03/12, só o necessário

- O JF pegou um projeto do serviço. Na Carteira, só erro que atrapalha quem usa ou pedido urgente; o resto é anotado aqui.
- Fica pra dezembro (a partir de quinta 03/12): conta Pessoal × Empresa (etapas 1 a 3 e sincronia no ar, 2.4.1 e 2.5.0, 04/12; **falta o JF publicar o servidor** pra Empresa sincronizar); "Vida e datas" (presentes, família, conquistas,
  carteira digital, avatares de data); "rendeu desde que atualizou" (CDI) e os pedidos do André.
- **Bancos sem digitar (JF, 04/12):** Open Finance direto custa caro hoje (Pluggy a partir de uns R$ 2.500/mês,
  Belvo uns US$ 1.000/mês, preços de terceiros, sob consulta) e pede contrato e cuidado de LGPD. Recomendação do Wally:
  primeiro **importar o extrato (OFX/CSV)** que o app do banco exporta, de graça e sem dado saindo do aparelho; o
  C.A.O.S. sugere a categoria e a pessoa confirma. Open Finance fica pra quando houver muita gente usando. **Importar extrato feito na 2.5.3** (ok do JF em 04/12; bancos dele: C6, Mercado Pago, PicPay, Inter, Banestes). Falta: conferir com um arquivo de verdade de cada banco (no aparelho do JF, sem subir pro repositório) e, se algum só soltar PDF, ler PDF.
- Do correio do Code (lido em 04/12; o resto já está feito, ver `correio/para_o_wally/lidos/`):
  - **Balão do Chat com o avatar no lugar do rostinho** (núcleo 2.0.7: "dois rostos ao mesmo tempo fica confuso"), com o
    rosto variando entre 3 formas da emoção enquanto fala (`CAOS_ROSTOS_DA_EMO` no recado). Mexe na tela: fazer com print.
  - **Datas pontuais** (Povos Indígenas, Orgulho Nerd, Professor, Consciência Negra só com o Sankofa): as formas já vieram
    com o avatar; falta decidir se a Carteira usa fora da temporada.
  - **`js/caos/categorias.js`** (sinônimos e tipo de lugar num arquivo só, como o Perfil): arrumação, sem pressa.
- Anotados durante a pausa (sem código):
  - ~~**Categorias novas, de 20 pra 25**~~ (feito na 2.3.7, 04/12: Banco e taxas, Veículo, Impostos, Doações e dízimo, Filhos e família).
  - **Quilometragem do carro: troca de óleo e revisões (JF, 30/11; ~~itens 1, 5 e 6 e o km de hoje feitos na 2.3.9, e o 9 (lembrete do óleo) na 2.3.9.1, 04/12; 2 e 4 (aviso nos Alertas, pelo km e pela data, com o custo da última troca) na 2.9.8, 11/12~~; falta 3, 7, 8, 10, 11 e a calibragem no lembrete; começar na quinta 03/12, junto com a conta Pessoal ×
    Empresa).** "Troquei o óleo do carro" → além das perguntas de sempre (quanto, como pagou), ele pergunta **com quantos km**
    ("57.400"), guarda e calcula a próxima: óleo comum a cada ~5.000 km ou 6 meses, sintético ~10.000 km ou 12 meses (o
    certo é o do manual; ele pergunta uma vez qual óleo/intervalo e usa o que a pessoa disser). Depois:
    1. "Quando troco o óleo?" → "Trocou com 57.400; a próxima perto de 62.400 km (ou em maio, o que vier primeiro)".
    2. Abastecendo ou pela conversa, quando a pessoa disser o km de hoje, ele avisa se falta pouco (até 500 km) e põe a
       troca no planejamento do mês (custo pela última troca).
    3. O mesmo pra revisão, pneu, correia, filtro e alinhamento (cada um com o seu intervalo), num "caderno do carro"
       (fica em `meta`, sincroniza junto; a moto também).
    4. Lembrete pela data quando a pessoa não informar km (6 meses), pra não depender de ela lembrar.
    Base que já existe: `SERVICO_VEICULO`, o avatar Faz-Tudo e o km por litro (2.4.6).
    5. **Completar × trocar (JF, 30/11: "eu não sei a diferença"):** "coloquei óleo"/"completei o óleo" é só repor o nível
       (não zera a contagem); "troquei o óleo" é tirar o velho e pôr novo (com o filtro de óleo, de preferência). Ele pergunta
       qual dos dois quando não ficar claro, e só a troca recomeça a conta dos km.
    6. **Etiqueta da última troca:** a pessoa pode contar o que está anotado no carro (data, km da troca, km do próximo
       serviço, óleo usado, filtros) e ele guarda como ponto de partida. Exemplo inventado: troca com 22.000 km, próximo
       serviço com 32.000; se o carro já está com 57.000, ele avisa com calma que passou bem do prazo e sugere levar a um
       mecânico de confiança, com o custo médio pra já pôr no planejamento.
    7. ✅ (2.9.9, 11/12: 10 termos novos no glossário) **Noções básicas de carro (JF: "isso ajuda a entender quanto o carro gasta")**: entram no glossário e no Chat, curtas
       e sem jargão: completar × trocar óleo, o que é 5W30, filtro de óleo/ar/combustível, revisão, alinhamento ×
       balanceamento, calibragem, correia dentada, IPVA × licenciamento × seguro, e "quanto custa manter um carro por mês".
       Sempre puxando pro dinheiro (quanto custa, de quanto em quanto tempo, o que acontece se atrasar) e lembrando que o
       manual e o mecânico mandam.
    8. **Higienização (JF, 30/11):** lavagem, aspiração, polimento já caem em Transporte (2.3.6.16). Falta: quando aparecer
       pela 2ª vez, perguntar se é de rotina ("toda semana, a cada 15 dias, todo mês, a cada 2 meses?") e virar compromisso
       que se repete. Avatar próprio: não precisa (o Faz-Tudo cobre carro; o JF achou opcional).
    9. **Lembrete de conferir o óleo (JF, 30/11):** depois de uma troca ou de completar, ele oferece: "quer um lembrete
       semanal pra dar uma olhadinha no nível do óleo? Que tal toda quarta?" (a pessoa escolhe o dia; dá pra desligar).
       Mesmo jeito pra calibragem dos pneus. Usa os lembretes que já existem (push vazio).
    10. **Tudo que é veículo (carro, moto, bicicleta):** alinhamento, balanceamento, aro, freio, câmbio/marcha, corrente,
       pneu, câmara de ar, suspensão, bateria. As categorias já caem em Transporte (2.3.6.17); falta o "caderno" guardar o
       que foi feito e quando, e a explicação curta de cada peça no glossário (pra todas as idades).
    11. **Criança ajudando os pais (JF, 30/11: "meu pai trocou o óleo do carro, quero ajudar ele a lembrar"):** com criança
       (faixa etária do perfil), ele não anota como gasto dela: vira "anotação pra família" e ele ensina a perguntar,
       passo a passo ("pergunta pro seu pai: quanto custou? ele trocou ou completou? com quantos km?"). Vale pra qualquer
       aviso (conta, remédio, vacina, óleo). A criança nunca vê dinheiro dos pais que eles não mostrarem.
  - **Vacinação e saúde (JF, 30/11: "não quero que vire boletim, mas um parceiro completo"):** "me vacinei" → contra o quê?
    teve remédio receitado? quer anotar algum gasto? (vacina já cai em Saúde, 2.3.6.16). Guardar a vacina e a data num
    "caderno de saúde" curto, sem virar prontuário, e lembrar de dose de reforço quando a pessoa disser a data. Dado
    sensível: fica só no aparelho/conta da pessoa (já é assim) e nunca vai pra IA.
  - **Avatares de data (JF, 30/11):** Natal, Ano Novo, Halloween, Dia das Crianças, Festa Junina, Dia dos Namorados. O JF
    vai pedir ao Code (ele cuida dos avatares no Perfil); quando vierem, a Carteira usa os mesmos nas datas do núcleo.
  - **C.A.O.S. único, etapa 1 (Code, 26/11; conversar com o JF depois de 03/12):** um "pacote" com o que é igual nos dois
    (núcleo, leis, emoções e a receita da voz), no formato `CaosPacote` (como o `CaosAvatar`), uma cópia em cada projeto
    com teste de versão. Começar pela voz: hoje a `VOZ_EMOCOES`/`vozSsml` está duplicada no servidor do Perfil e no
    `servidor/voz.js` daqui. Repositório próprio (`caos-jf`) só se o JF quiser.
  - **Deploy do servidor (lembrar o JF):** a voz nova (2.3.6.9) já funciona sem ele, mas o deploy descarta as falas antigas
    guardadas no servidor (`VOZ_SSML_VERSAO` 2).
  - **Pílulas do C.A.O.S. (JF, 22/11, vídeo "PARCELAR sem juros pode ser uma ARMADILHA??", canal Curiosfera):** ensinar
    como os shorts de finanças: começa com uma pergunta que fisga ("parcelar sem juros é armadilha?"), resolve em 3 ou 4
    frases com um exemplo de número e fecha com a lição. Ideia do Wally: "pílula" curta no Início ou no Chat ("me ensina
    algo"), de vez em quando, ligada ao que a pessoa acabou de fazer (parcelou? vem a pílula do parcelamento). Sem IA, tudo
    escrito à mão, em lista de 0 ou 5. O "vale a pena parcelar?" que já existe pode ganhar esse formato.
  - **Ícone dos bancos (JF, 23/11):** hoje cada banco é um quadradinho com a cor dele e a sigla (44 bancos em
    `js/cores.js`). Logo oficial não entra: é marca registrada, o código é público, e baixar arquivo do banco foge do
    "offline, sem nada de fora". Veredito do Wally: em dezembro, desenhar **monogramas parecidos com o jeito de cada banco**
    (a letra e o formato que a gente bate o olho e reconhece: o "itaú" minúsculo no quadrado laranja, o "BB" no amarelo, o
    "S" vermelho do Santander, a chama da Caixa em traço simples…), feitos à mão em SVG, sem copiar o logo.
  - **Análise do Gemini do mesmo vídeo (22/11) e veredito do Wally:** o vídeo fala de 4 pontos: a ilusão da parcela pequena,
    o orçamento travado por várias parcelas, o desconto à vista embutido no "sem juros" e 3 perguntas antes de parcelar
    (preciso? cabe? sobra pra imprevisto?). Veredito: **entra em dezembro, nos dois lugares, aproveitando o que já existe**:
    1. ✅ 3.1.6.4 (01/01, no Chat) e 3.1.6.7 (no Lançar): **Na hora de lançar** um parcelado (Chat ou Lançar): só quando pesa (compra alta, ou parcelas do mês passando de uns
       30% da renda), ele faz as 3 perguntas já com os números do mês, sem sermão. Base: o "vale a pena parcelar?" e o
       `faturasFuturas` (2.3.5.10).
    2. ✅ já coberto pelo Olho no Futuro (2.9.5, barra de % da renda em 📅 Mês): **Termômetro de parcelas** em Mês/Contas: quanto da renda dos próximos meses já está preso em parcela (já temos as
       próximas faturas mês a mês). Painel novo inteiro não: fica pesado e repete o que o cartão já mostra.
    3. À vista com desconto × parcelado: o "vale a pena parcelar?" já compara; ganha a frase do custo de abrir mão do desconto.
  - **Parcelado do próprio banco ou loja, e pagamento em duas partes (JF, 25/11), pra dezembro.** Já entrou na 2.3.6.8: a
    compra em duas partes ("2313 no saldo e 3x de 87,70 no parcelado") vira dois lançamentos. Na 2.3.6.11 entraram as
    categorias de plano de saúde, seguro, funerário e carnê. **Falta (dezembro):**
    1. **Saber quem parcela sem cartão** (pesquisa do Wally, 25/11, fontes: Serasa, Ecarts, iDinheiro, Mobills; taxas mudam,
       conferir no app de cada um antes de pôr número em fala): Mercado Pago (Linha de Crédito / Mercado Crédito, até 18x,
       uns 3,9% a 9% ao mês), Shopee (SParcelado, até 12x, 1ª parcela em até 40 dias), PicPay (Pix parcelado, até 24x com
       o PicPay Card), Pagaleve (Pix parcelado em loja parceira), Santander ("Divide o Pix", até 12x, 1ª em até 59 dias),
       Inter (Pix no Crédito Inter, até 18x), Itaú, Nubank e BB (Pix parcelado no cartão), Magalu (Carnê Digital MagaluPay,
       até 24x), Casas Bahia (Carnê Digital, 24 a 30x). Todos com juros e IOF, menos promoção de loja.
    2. ~~"Quando vence a 1ª parcela?" e cada parcela como conta a pagar com lembrete~~ (feito na 2.3.6.12, JF: "você já
       começou"). Na 2.3.6.13: "eu parcelei" (acha nos lançamentos), juros e o crediário em Contas. Falta: parcela com
       valor diferente da 1ª (IOF), cheque pré-datado (vira conta na data) e a mesma pergunta na compra nova só parcelada
       ("comprei em 3x de 100 no carnê" sem crediário cadastrado). **01/01 (3.1.8):** o valor saía errado (R$ 3,00) e foi corrigido; o carnê não pergunta mais do limite. Falta: IOF na parcela e cheque pré-datado.
    3. ✅ já feito na 2.3.6.13 (`textoJuros`, aviso acima de 3% ao mês): **Conferir juros:** com o total à vista e as parcelas ele mostra quanto de juros saiu (o `lerParcelamento` já faz a
       conta) e, se passar de uns 3% ao mês, avisa sem sermão.
    4. ✅ 3.1.6.5 (01/01): Shopee, C&A, Casas Bahia, Pernambucanas e Marisa com cor e sigla. **Cartão de loja** (Shopee, Magalu, Renner, C&A, Riachuelo, Casas Bahia): cadastrar como cartão já funciona pelo nome;
       ver se entram cor e sigla em `js/cores.js`.
    5. ✅ (a sugestão de conta fixa já vinha desde a 2.3.6.11; o "não pode atrasar" no planejamento entrou na 3.1.6.6, 01/01) **Proteção** (plano de saúde, seguro, funerário): sugerir cadastrar como conta fixa quando aparecer pela 1ª vez, e no
       planejamento lembrar que é o que "não pode atrasar" (cobertura cai).

## Janela de sexta, 20/11

- Feito: entrada prevista com Editar e Apagar (2.3.6.2); "guardar a cada compra" na data do gasto e teste do jogo no
  crédito (2.3.6.3); busca do extrato por forma de pagamento (2.3.6.4).
- Próximo: (mudou em 20/11, ver "Pausa de novembro") conta Pessoal × Empresa e "Vida e datas" em dezembro (plano em
  `docs/Ideias.md`, itens 2, 3, 5, 6, 7, 8 e 9).
- Pergunta pro Code (correio de 20/11): separar o mapa de categorias do `conversa.js`.

## Aberto em 17/11 (madrugada)

- **Conta da empresa (ideia do JF, 17/11):** alternar entre espaço Pessoal e Empresa. Plano em etapas em `docs/Ideias.md`
  (fim do arquivo). **Ok do JF:** começa quinta 26/11 às 16h, todas as etapas, sem perguntar.
- Voz natural no iPhone: resolvido (print do JF, 17/11: "Funcionando: a voz MAI").
- **Voz natural ainda robótica no iPhone:** o JF manda o print do "Testar a voz" (Ajustes → C.A.O.S.). A 2.1.8.1 já
  destrava o áudio em todo toque (suspeita forte). Se continuar, o print diz se é chave, região, teto ou som travado.
- **Revisões:** blocos pro Gemini em `docs/revisoes/para_gemini_2026-11-17/` (o JF manda os 10 arquivos separados) e
  roteiro pro GPT em `correio/para_o_gpt/2026-11-17_roteiro_debug.md` (iPhone 11, 13 e 15, claro e escuro).
- **Code:** aplicar o núcleo 1.6.0 + 1.7.0 + 1.8.0 no Perfil (JFSouza77/Projeto_Perfil_JF#219); recado do dia em
  `correio/para_o_code/2026-11-17_resumo_do_dia.md`.
- ~~"Guardar a cada compra" segue a data do gasto ao editar~~ Feito em 20/11 (2.3.6.3).

## Recado do Code: Novidades e revisão (16/11)

- Feito: itens das 3 Novidades mais novas reescritos explicando onde fica e como usa; teste que reprova item curto e título
  repetido nas 3 mais novas.
- Combinado daqui pra frente: ajuste pequeno não abre versão (entra na aberta); versão nova só quando enche ou muda o assunto.
- Feito em 16/11 (o JF pediu já): `js/app.js` dividido em `js/estado.js` e `js/telas/`; campo `ate` nas Novidades e
  `docs/Novidades_Rascunho.md`. Próximo passo possível: ajudantes de tela (`ic`, `toast`…) num `js/ui.js` (perguntei ao Code).

## Depois da 2.1.0 (15/11)

- ~~Entrada prevista: ainda não dá pra editar ou apagar~~ Feito em 20/11 (2.3.6.2): lápis e lixeira ao lado do Recebi.
- ~~Gasto de jogo: "foi no crédito?"~~ Conferido em 20/11: o "Pagou como?" já fecha no cartão; `tests/jogo_credito.test.js` segura.
- Opinião da Anne: o JF manda quando tiver (sem previsão). **Não perguntar de novo** (JF, 16/11).

## IA online: travas de crédito (15/11)

No ar no app e no servidor (o JF publicou em 16/11). Pra afrouxar ou
apertar, é só mudar os números no `servidor/wrangler.toml` (IA_LIMITE_DIA, IA_TETO_DIA, IA_TETO_MES, BUSCA_TETO_DIA,
IA_MODELO_CONVERSA) e no app (`IA_POR_DIA` em `js/app.js`).

## Teste da Anne, parte 4 (15/11)

Entrou como ajuste da 2.0.9: barra nova, alertas no topo, Mês que abre, Bancos num quadradinho, Glossário, calculadora
em Contas, leis e linha do tempo em Ajustes, abertura com o nome em cima. Saíram da tela o orçamento de hoje e a ofensiva.

Resolvido em 15/11 (ideias do Code, ok do JF): a ofensiva virou o "fato da semana" do C.A.O.S.; o orçamento virou
"Dá pra gastar R$ X até o salário" no Início, e o orçamento por lugar fica opcional (ele sugere quando uma categoria pesa).

## Teste da Anne (14/11): o que já entrou e o que falta

Entrou na 2.0.5 Mais Simples: blocos que abrem e fecham (Início, Mês, Contas), "Comece por aqui", saldo escondido com
o olhinho, banco → contas → conta por dentro, Estilo do app (Atual, Limpo, Direto), letra maior e menos cor.

Falta:
1. **Notícias do dia:** no ar no app e no servidor (o JF publicou em 16/11). Custo estimado: modelo barato, 2 buscas por vez,
   2 vezes por dia, teto de 62 rodadas por mês: uns US$ 1,30 a 2 por mês. Desligar: `NOTICIAS_LIGADAS = "0"`.
2. **Estilo "Atual" repaginado:** o JF e a Anne veem a 2.0.5 e dizem o que ainda acham fliperama.
3. **Lançar e Ajustes em blocos:** mesmo jeito do Início, se a Anne aprovar.

## Pra amanhã (14/11, com o JF): deixar o projeto 100% sozinho

Feito em 14/11 de madrugada (2.0.4 Parceiro): apelido de amigo, xingamento + pergunta, glossário colorido, avatar grande
que abre ao tocar, login na abertura e "Entrar como JF".

**Servidor (no ar: `carteira-jf.caos-financas.workers.dev`):** conta e sincronização ✅, mercado ✅, IA online ✅ (chave
pré-paga), selo de criador `jf` ✅, humores da IA ✅ (deploy de 13/11 à noite).
Deploy de 17/11 (JF): regra do combustível na IA e 5 moedas novas (iene, dólar canadense, franco suíço, yuan, rublo). As moedas
aparecem na próxima atualização do mercado (dia útil, depois das 10h05). Deploy de 17/11 à tarde (JF): regra do foco "Só finanças" na IA. Falta o JF confirmar a voz no iPhone ("Testar a voz").

1. **Conferência rápida (JF, 2 min):** `/saude` com `"ia":true`; Sair e entrar de novo como **JF** (nome maiúsculo +
   selo); perguntar "quem te criou?"; mudar o humor pra Ácido se quiser a zoeira.
2. **Voz mais natural:** o Code respondeu (`correio/para_o_wally/lidos/2026-11-14_como_e_a_voz_do_perfil.md`): Azure
   Speech pelo Worker (`pt-BR-AntonioNeural`, grátis até 500 mil letras/mês), rota `POST /voz` com cache e teto do mês,
   voz do aparelho como reserva. Plano: copiar o desenho no nosso Worker; o JF põe `AZURE_SPEECH_KEY` e
   `AZURE_SPEECH_REGION` com `npx.cmd wrangler secret put` (pode ser a mesma chave do Perfil, dividindo o teto).
3. **Lembretes do iPhone (VAPID):** `node ferramentas/gerar_vapid.js` → chave pública no `wrangler.toml`, privada com
   `npx.cmd wrangler secret put VAPID_PRIVATE_JWK`; trocar o `VAPID_CONTATO` (hoje é um endereço de exemplo).
4. **Corrigir os lançamentos errados antigos** (JF): R$ 12.450 em Lazer e a entrada de R$ 146.486, em Lançar → Últimos
   lançamentos.
5. **Matemática do C.A.O.S.:** ✅ frações, potência e raiz (3.1.8.2, 01/01). Falta: log e fatoração (a básica e a porcentagem já existem).
6. **Esperando o Code:** o número da "segura" do estabilizador e o núcleo 1.4.1 ("ganhei corpo, primeiro na Carteira").
7. **Rodada grande que continua aberta:** contas em outras moedas, cripto, Imposto de Renda, Dica do Dia e a
   organização do código em 6 etapas.

## Bugs que o JF está caçando (13/11 à tarde): os 3 primeiros corrigidos em 13/11 à noite

1. **Ajustes → Lembretes (UI):** a caixa do horário (20:30) passa da borda direita do cartão. O checkbox, o "Desligado." e o
   "Testar notificação" ficam soltos, sem espaçamento nem alinhamento. Provável causa: `input[type=time]` com largura
   fixa no iPhone. Arrumar junto com uma revisão do card.
2. **Botão "Me ajuda":** encolhe pro "?" quando rola a tela e volta a crescer quando para. Isso incomoda o JF: tem que ter
   **um formato só**. Pedido junto:
   - **dá pra arrastar:** segurar e arrastar pra qualquer canto, e o app lembra onde ficou;
   - **toque rápido abre um menuzinho de ajuda rápida**, com perguntas prontas que já abrem a conversa do C.A.O.S. com
     aquela pergunta.
3. **Microfone não funciona:** o C.A.O.S. não consegue ouvir o que o JF fala (confirmado por ele). O
   `js/voz.js` não mudou desde 12/11. Suspeita: o iPhone bloqueia o ditado do navegador no app instalado na tela
   inicial. Investigar:
   - conferir a permissão do microfone;
   - mostrar um erro claro em vez de não fazer nada;
   - plano B: ditado pelo teclado do iPhone (o microfone do próprio teclado).

## Do Code (13/11 à noite, pra rodada grande)

- ~~**Fonte de título Baloo 2**~~ (feito em 13/11, 2.0.1) (a mesma do Perfil, "marca JF"): arquivos em `correio/para_o_wally/lidos/anexos/fontes/`
  (com a licença OFL). Embutida pra funcionar offline. Vai nos títulos, nos valores grandes em R$ e no botão principal; o
  texto corrido continua na fonte do sistema.
- **Cores:** (a paleta das categorias entrou em 13/11, 2.0.1) o JF quer variedade, sem carnaval. Cada cor tem um significado fixo e não entra cor só de enfeite. Na
  categoria, o ícone vai na cor dela; a paleta conferida está no recado `lidos/2026-11-13_respostas_da_rodada.md`.
- **Cabeçalho igual em todas as telas** (ideia do Code). O **"Me ajuda" NÃO vai pro cabeçalho**: vale o que o JF
  definiu (bug 2 acima: um formato só, dá pra arrastar, toque abre o menu de ajuda rápida). Pedido do JF vem antes do Code.
- **Organizar o código como o Perfil:** 6 etapas, uma por PR, sem mudar comportamento:
  1. `js/estado.js`;
  2. uma tela por arquivo;
  3. `js/ui/`;
  4. motor por assunto;
  5. `js/dados/`;
  6. CSS por área.

  Regra nova do JF: código comentado com o **porquê**.
- **Marca JF:** o Code escreve o `docs/Marca_JF.md` (igual nos dois projetos) e eu completo com o lado da Carteira.
  Ideias dele:
  - abertura com a versão;
  - moldura neon nos momentos especiais;
  - títulos do mês ("Rei do Delivery");
  - medalhas;
  - "Menos movimento" e "Modo Batata" com o mesmo nome dos dois lados.
- ~~**Estabilizador das emoções**~~ (feito em 13/11, C.A.O.S. 2.0.7) (margem 2, 3 falas, saída 2,2), pra o rosto não piscar.
- **Dias da semana:** só sexta e segunda, 1 vez por semana, com 40% de chance.
- **"Paguei a fatura":** botão de confirmar e depois aviso com "Desfazer".

## Próxima rodada grande (pedidos do JF, 13/11)

- ~~**Avatares animados do C.A.O.S.**~~ (feito em 13/11 à noite, 2.0.2: 44 formas) no lugar dos rostinhos (os rostinhos ficam só quando precisar, pra não poluir).
  Os avatares são do Wally (rascunho de 06/11, com 35 formas, mandado ao Perfil quando o Code tinha pedido só 3); entraram no app em 13/11.
  - Criar mais avatares onde fizer sentido, por exemplo **"espantado"** (o rosto saiu em 13/11, 2.0.1; falta o avatar animado): o susto com um valor absurdo, tipo "R$ 17 mil
    na Cacau Show?". Ele reage ao "valor fora do normal".
  - O que for traço dele vai pro núcleo, com o ok do JF e aviso ao Code.
- **Contas em outras moedas (ideia do JF, 13/11):** conta global em dólar ou euro (C6 em dólar e euro, Inter em dólar,
  PicPay em dólar e euro desde nov/2025) e o **Meli Dólar** do Mercado Pago. O Meli Dólar é uma stablecoin, uma moeda
  digital (cripto) atrelada ao dólar, comprada com o saldo em reais dentro do app; não é conta bancária e não serve pra
  pagar no exterior.
  - **Plano:** campo `moeda` na conta (BRL, USD, EUR ou Meli Dólar), saldo guardado na moeda dela e mostrado
    "US$ 120,00 ≈ R$ 650,00 (cotação de dd/mm)".
  - **Cotação:** a do servidor (mercado, todo dia útil) quando estiver no ar; antes disso, a pessoa informa.
  - **Total em reais:** soma com a cotação do dia, avisando que é estimativa.
  - **Avisos:** saldo em moeda estrangeira não tem FGC; o Meli Dólar é cripto. O C.A.O.S. explica no glossário.
  - Lançar gasto em outra moeda fica pra depois.
- **Criptomoedas (JF, 13/11):** pra quem investe em cripto e não em banco ou ações. Já existe uma base: o tipo
  "Criptomoedas" nos investimentos, e o servidor do mercado já busca o Bitcoin.
  - **Carteira cripto:** quantidade de cada moeda × preço do dia = quanto vale hoje e quanto ganhou ou perdeu. Moedas
    mais conhecidas: Bitcoin, Ethereum, USDT/USDC (dólar digital), Solana, XRP e Meli Dólar. Precisa ser lista em
    múltiplo de 5, então completar até 10 na hora.
  - **Onde compra:** campo livre (PicPay, Mercado Pago, Nubank, corretora). Taxa e spread mudam: o app não afirma
    "aqui é mais barato"; pergunta e faz a conta com o que a pessoa trouxer, como no analista de ofertas.
  - **Preço do dia:** vem do servidor (mercado), junto com dólar e euro. Sem servidor, a pessoa informa.
  - **Jornal do C.A.O.S.:** entra uma linha de cripto ("Bitcoin subiu X% na semana") com a regra do mercado: é
    informação, não recomendação. Nunca chamar moeda de "mais rentável" nem dizer "vale comprar".
  - **Avisos:** cripto oscila muito, não tem FGC e golpe é comum ("rendimento garantido" é sinal de golpe). O
    glossário ganha Bitcoin, stablecoin, carteira (wallet) e exchange.
- **Layout pensado pra moedas e cripto** (planejar antes de codar):
  - **Contas:** o total em reais soma tudo (real + outras moedas pela cotação); cada banco mostra as contas em outra
    moeda com a bandeirinha (🇺🇸, 🇪🇺).
  - **Investimentos:** vira um cartão com abas: Renda fixa · Ações e fundos · Cripto.
  - **Início:** um cartão pequeno "Patrimônio" (contas + investimentos + cripto), aberto só se a pessoa tiver algo
    disso, pra não poluir.
  - **Jornal:** fica no Início, embaixo, e na conversa ("o que tem de notícia?").
- **Imposto de Renda (JF, 13/11):** o C.A.O.S. ensina o que é o IR e ajuda a fazer uma conta aproximada. Ele não
  declara por ninguém e a conta não é 100% precisa.
  - **Ensinar:** o que é o IR, quem precisa declarar, prazo, restituição, o que dá pra deduzir (saúde, educação,
    dependentes, previdência) e o que é isento.
  - **Calculadora aproximada:** renda do ano → base → faixa → imposto estimado. Usa a tabela do ano com a data e
    "confira na Receita Federal" (regra de governo, como já faz a Selic no glossário). As regras mudaram em 2025/2026
    (faixa de isenção maior): conferir na fonte oficial antes de codar e guardar a data da tabela.
  - **Pelos dados do app:** pode juntar as entradas do ano ("salário") e os gastos de saúde e educação como lembrete do
    que guardar de comprovante. Nada vai pra fora do aparelho.
- ~~**Deixar claro o que ele é (JF, 13/11): IA de bolso.**~~ Feito em 13/11 (C.A.O.S. 2.0.5, núcleo 1.4.0). Ele se
  apresenta como IA de bolso e, em pergunta de decisão (parcelar, qual comprar, investir), dá o lembrete curto 1 vez por
  assunto. Falta ligar no IR quando ele existir.
- ~~**Tela de carregamento**~~ Feito em 13/11 (2.0.1): abertura com a versão; com servidor e sem conta oferece "Entrar".

## Esperando o Code

- **"Segura" do estabilizador:** o Code manda o número do Perfil (a emoção que manda cai mais devagar).

- **Núcleo 1.6.0 no Perfil** (16/11, ok do JF): na Carteira já está; o Code aplica no Perfil (PR rascunho
  JFSouza77/Projeto_Perfil_JF#219, `docs/Da_Carteira/2026-11-16_nucleo_1.6.0.md`). Entrou o corpo (avatar) que esperava aqui embaixo.
- ~~**Núcleo 1.4.1?**~~ (o corpo entrou no 1.6.0) Marco "ganhei corpo (avatar), primeiro na Carteira" (ok do JF em 13/11) e a paciência:
  o JF deixou com o Code decidir se entra no núcleo (13/11; no Perfil não há conversa digitada, então pode ficar só na Carteira). Recados: `correio/para_o_code/2026-11-13_nucleo_corpo_e_paciencia.md` e `..._paciencia_decisao_do_jf.md`.

## Servidor (no ar desde 14/11)

- Endereço: `https://carteira-jf.caos-financas.workers.dev`, padrão no app pra todo mundo (conta, sincronização e mercado).
- Falta: chave da IA online (o JF cria e cola com `npx.cmd wrangler secret put ANTHROPIC_API_KEY`), lembretes do iPhone
  (VAPID) (o `CRIADOR_CONTAS = "jf"` já está no `wrangler.toml` desde 14/11).

## Esperando o JF

- ~~**Selo de criador**~~ feito em 14/11 (`CRIADOR_CONTAS = "jf"`).

- **Publicar o servidor juntos** (IA online, conta, push, mercado, Jornal). Passo a passo: `servidor/LEIA-ME.md`.
- Contar mais sobre ele pro C.A.O.S. zoar com mais assunto (sem dado pessoal sensível).

## Próxima rodada (sexta 13/11)

**Repaginada do AI Studio** (plano em `docs/Repaginada_AI_Studio.md`): fase 1 no computador feita (1.25); fase 2 feita na
madrugada de 13/11 (1.26 e 1.27: transferência, ritmo, barras, filtros, CSV, Cobrar, simulador, Estúdio, calendário da
ofensiva, editar lançamento). V2 do AI Studio (13/11 de manhã): 1.28 e 2.0 Alfa no ar (orçamento de hoje, gráficos
vivos, rosca neon, metas com anel, bancos com cores reais, exportar o mês, teste do macaco). Falta (11/12: Dica do Dia saiu como Palavra do Dia, 2.9.6; simulador melhorado na 2.9.4): rodada de falas/emoções/rostinhos (com o Code; núcleo só com ok do JF), toque no dia da
ofensiva, C.A.O.S. reagindo enquanto preenche, fase 1 no celular (cabeçalho com rostinho e 4 cartões), melhorias do
simulador e a fase 3. Hoje: GPT faz debug às 9h, 11h e 13h; servidor com o JF no almoço.

0. Núcleo único, parte 3: temperamento do dia, estabilizador e paciência (emoções 7 → 10 já foram, 1.20).
1. P12: revisão de cada tela, **depois** da repaginada que o JF vai trazer do Google AI Studio (12/11).
2. Professor de finanças, parte 2: mais termos (até 100), "olhar de cuidado" (farmácia, combustível, luz, apostas).
3. Relatório do mês em PDF (pela impressão do navegador) e passo final do primeiro acesso: cadastrar a 1ª conta.
5. Começar a quebrar o `app.js` em um arquivo por tela (com o Code revisando o plano).
6. Avatar: 10 formas principais (depois do teste do Code em 19/11, ou antes se o JF pedir).

## Depois do servidor


- **Sincronização ao mesmo tempo (achado do GPT):** o `/sync` lê, junta e grava o estado inteiro no KV; dois aparelhos
  sincronizando no mesmo segundo podem perder uma mudança. Plano: passar o estado da conta pra um Durable Object
  (serializa as gravações) quando o servidor estiver no ar e com gente usando.

- Jornal do C.A.O.S. (notícias 06h e 18h, fonte oficial + "o que muda pra você" calculado no aparelho).
- Comparar rendimento dos bancos pela IA; perguntas da fila.

## Corrigido na hora (12/11)

- Escuro por padrão (JF topou a ideia do Code); o claro e o "do aparelho" ficam em Acessibilidade.
- Parcelado no resumo do mês: o JF deixou com o Wally. Decisão: continua o valor todo no mês da compra (é quando a
  pessoa se comprometeu); as parcelas futuras aparecem no cartão. Rever se alguém reclamar.

- Aviso vazio aparecia como uma pílula em cima do botão Lançar (1.17).
- "Cabe no mês" sem renda dizia "sobram R$ 0,00" (1.17).
- "—" gigante na Sobra prevista virou frase (1.19).

## Ideias (com quem deu)

- JF: praieiro, entregador, onde foi o gasto (shopping/online), voz do C.A.O.S., "como prefere que eu fale com você".
- Gemini: Saúde da Carteira 0–1000 (🕒 depois da ofensiva rodar).
- Code do Perfil: categoria com ícone + cor, cabeçalho igual em todas as telas, neon só no botão principal.
