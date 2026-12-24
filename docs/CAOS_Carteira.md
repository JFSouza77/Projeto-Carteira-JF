# Cérebro do C.A.O.S. na Carteira (versão atual no `CAOS_VERSAO` de js/caos/index.js; este mapa foi escrito na 2.3.6 e o histórico abaixo para ali)

## Quem ele é (1.1.0)

**C.A.O.S. = Central de Análises e Observações Sistêmicas.** Criado pelo JF, veio do Projeto Perfil JF (onde era o
apresentador do jogo) e aqui foi refinado pro dia a dia: menos festa, mais conta, mesmo humor. Tudo isso fica em
`js/caos/identidade.js`, e o app e a IA online leem do mesmo lugar.

| Anatomia | O que é | Onde |
| --- | --- | --- |
| **Cérebro** | Monta as falas, sente emoções, entende perguntas | `gerador.js`, `falas.js`, `emocoes.js`, `conversa.js` |
| **Sistema nervoso** | Radar que percebe gastos, entradas e alertas | `analyze` e `detectExpenseEvents` em `js/engine.js`, prioridades em `index.js` |
| **Braços** | O motor faz as contas pesadas; a IA online lê fotos e responde perguntas livres | `js/engine.js`, `servidor/worker.js` |
| **Espinha** | As 3 leis | `espinha.js` |

Ele sabe responder: quem é você, o que significa o nome, quem te criou, de onde veio, como funciona, o que pode e
não pode fazer, conta piada e ensina a usar cada parte do app ("como faço pra adicionar uma conta?").


O C.A.O.S. da Carteira veio do Perfil JF. O código do Perfil depende do jogo (jogadores, cartas, rodada), então
não dava pra copiar direto: vieram as **ideias e os motores**, reescritos para dinheiro.

| Parte | Veio do Perfil | Na Carteira | Onde |
| --- | --- | --- | --- |
| **Espinha (3 leis)** | 1.7.5.3 | 1ª: nunca mexe nos dados (recebe cópia congelada; registro é só proposta). 2ª: Suave nunca recebe zoeira. 3ª: erro vira silêncio, nunca trava o app. | `js/caos/espinha.js` |
| **Console de emoções** | 4.x (10 emoções, misturas, decaimento) | As 10 emoções do núcleo único (alegria, tristeza, raiva, medo, nojo, ansiedade, tédio, vergonha, curiosidade, carinho; 13/11). Na tela aparecem com os nomes da Carteira (ansiedade = preocupação, raiva = irritação; tristeza aparece como carinho, filtro de apoio). Radiante (alegria ≥ 7) e 2 misturas (protetor, tenso). Memória antiga migra sozinha. Voltam ao calmo com o tempo real (meia-vida de 8 h). O olho muda de cor. | `js/caos/emocoes.js` |
| **Gerador de falas** | 1.7.5.1 e 4.4 | Moldes + pedaços por contexto (hora, início/fim do mês, humor, emoção). Não repete pedaço recente, palavra forte nem as últimas 12 falas. | `js/caos/gerador.js` + `js/caos/falas.js` |
| **Rosto** | 4.0 (rostos de texto, níveis, escada, misturas) | Os mesmos 243 rostos de 16 emoções do Perfil, animados (quadros, balanço, tremido de raiva). Nível pela intensidade, escada de vizinhos nas mudanças de humor, reação direta na conversa vai na hora. Suave nunca mostra raiva/deboche. | `js/caos/rostos.js` + `rostos-dados.js` (importados por `ferramentas/importar_rostos_perfil.cjs`) |
| **Tato** | 4.7 | Fala acima de 170 letras é remontada. | `js/caos/gerador.js` |
| **Voz** | escolha de voz (pt-BR, masculina, local) | Igual, mais tom e velocidade por emoção e leitura de "R$". Ditado (falar com ele) quando o navegador deixa. | `js/voz.js` |
| **Pulmão / ritmo** | 4.3 | Uma fala por reação, a mais importante. Cooldown por tipo; alertas de orçamento e conta sem cooldown; alerta do radar no máximo a cada 6 h. | `js/caos/index.js` |
| **Conversa** | (novo) | Entende perguntas por palavras-chave, offline, e responde com os números do motor. Pergunta que ele não entende pode ir pra IA online (se ligada). | `js/caos/conversa.js` |

## Gatilhos (o que faz ele falar)

| Gatilho | Quando |
| --- | --- |
| `boas_vindas` | Abrir o app (no máximo a cada 6 h) |
| `gasto_cadastrado` / `entrada_cadastrada` | Lançamento novo |
| `orcamento_80` / `categoria_estourada` | Categoria passou de 80% / 100% do limite |
| `ritmo_alto` | No ritmo atual, as categorias com limite passam do orçamento |
| `mes_negativo` | Saiu mais do que entrou no mês |
| `conta_negativa` | Saldo estimado de uma conta abaixo de zero |
| `delivery_repetido` | 3 deliveries em 7 dias |
| `sem_registro` | 3 dias ou mais sem anotar |
| `mes_verde` | Mês anterior fechou dentro do orçamento (uma vez) |
| `compromisso_vence` / `compromisso_atrasado` | Conta fixa, fatura ou assinatura vence em até 3 dias / passou do dia sem lançamento |
| `plano_do_mes` | Plano que se repete (ex.: comida japonesa a cada 2 meses) é deste mês |
| `confira_banco` | Saldo de uma conta sem atualizar há 7 dias ou mais ("isso eu não consigo fazer por você") |

## Mercado (1.3.0)

O servidor busca as cotações todo dia útil às 10h (`servidor/worker.js`, `buscarMercado`) e calcula, com
`js/mercado.js`, a variação do dia e de 5 dias, a média de 5 e de 20 dias e a tendência (alta, queda ou estável). O
app baixa e guarda em `meta/mercado`. O C.A.O.S. responde "como está o dólar?", "a bolsa tende a subir?", "qual a
Selic?", "vale investir em dólar?" mostrando a conta, a data do dado e sempre um aviso (balde `aviso_mercado`) de que é
apoio, não recomendação. No "vale investir?", compara com o CDI e lembra da reserva de emergência.

## "Amanhã eu trago" (1.3.0)

Pergunta que precisa do servidor (hoje: "qual banco rende mais?") ganha uma ajuda na hora, offline (a conta do CDI
com o saldo da pessoa), e a comparação vai pro servidor (`POST /ia/bancos`, só os nomes dos bancos e o CDI). Sem
conexão, a pergunta fica na fila (`meta/fila`); quando o app alcança o servidor, o C.A.O.S. entrega a resposta na
conversa e avisa no balão.

## Conhecer a pessoa (1.3.0)

No primeiro acesso ele pergunta o nome, como a pessoa quer ser chamada, se prefere jeito descontraído ou formal e no
que ele pode ajudar (foco). Guarda em `meta/perfil` (entra no backup) e passa a usar o nome nas falas (balde
`temNome`). No jeito formal, não sai zoeira nem no humor Ácido (balde `tratamento_formal`). Refazer: Ajustes → Seu
perfil. Na conversa: "qual é o meu nome?" e "me chama de…" (proposta com Confirmar).

## O que ele entende na conversa

Gastos ("quanto gastei em delivery essa semana?"), maior gasto, entradas/rendimentos, saldo (geral ou de um banco),
orçamento ("quanto ainda posso gastar?"), alertas, previsão do mês, comparação com o mês passado, média por dia, dica,
"como você está?", oi/obrigado/elogio/xingamento, e registros: "gastei 30 no mercado", "paguei 120 de luz",
"recebi 1500 de salário" (vira proposta com botão Confirmar).

## Para mexer

1. Falas novas: em `js/caos/falas.js`, sempre em grupos de 5. Zoeira só no balde `humor_acido`.
2. Gatilho novo: crie o gerador em `falas.js`, a prioridade e o cooldown em `js/caos/index.js` e o efeito nas emoções
   em `js/caos/emocoes.js`.
3. Suba `CAOS_VERSAO` e rode `npm test`.

## Idade e aniversário (1.4.0, 06/11)

- A data de nascimento fica em `meta/perfil.aniversario` (só no aparelho). Perguntada no primeiro acesso, em Ajustes →
  Seu perfil, e **uma vez** na conversa pra quem já tinha cadastro (`aniversarioPerguntado`).
- `idadeDe`, `faixaEtaria`, `ehAniversario` e `lerAniversario` ficam no motor (`js/engine.js`).
- A faixa vira balde de contexto no gerador: `idade_crianca` (até 12, jovial), `idade_adolescente` (13–17, brinca
  menos, um tiquinho ácido), `idade_jovem` (18–25, orienta mais), `idade_adulto` (varia). **Criança nunca recebe
  `humor_acido`**, mesmo no humor Ácido.
- No dia, o gatilho `aniversario` dá parabéns uma vez por ano (`parabensAno`).

## Rosto combinando com a frase (1.5.0, 06/11)

- `emocaoDoTexto()` em `js/caos/rostos.js` (do Perfil: `caosEmocaoDoTexto`, C.A.O.S. 4.4): a frase escolhe o rosto
  (festa, preocupado, deboche, orgulho, carinho, surpresa, pensando). Frase neutra: fica com o evento/emoção.
- Travas: alerta nunca sai com festa/orgulho/carinho/alívio; piada nunca sai com preocupado/triste/raiva/tédio.
  Suave continua sem raiva, deboche nem julgando. Teste com mil montagens de cada.

## Cérebro que interpreta (1.6.0, 06/11)

- `corrigirDigitacao()`: palavra parecida (1 erro; 2 em palavra longa; troca de letras vizinhas conta 1) com o
  vocabulário dele vira a certa. Palavras comuns (`CONHECIDAS`) nunca são "corrigidas".
- Continuação: a memória guarda a última pergunta (`memoria.conversa`). "e no mês passado?", "e em delivery?" reaproveitam
  a intenção com o período/categoria novos.
- Palpite: sem certeza, escolhe a intenção com mais pistas e responde "Acho que você quis saber isto: … Se não for, me
  pergunta de outro jeito." Com IA online, o app pergunta pra ela antes.
- Fila geral: o que ele não sabe vai pra `meta/fila` (tipo `pergunta`, até 10). Quando o servidor responde, entrega
  "Ei, {nome}, sabe aquela sua pergunta?…". Só a pergunta e os totais agregados vão pro servidor.

## Cartão de crédito (1.7.0, 06/11)

- O cartão é uma conta com `tipo: 'cartao'` (limite, dia de fechamento e de vencimento, "já usado" ao cadastrar). Não
  entra no saldo guardado. `faturaDoCartao()` no motor: fatura aberta, fechada, limite usado, quando fecha e vence.
- Gatilhos novos: `cartao_limite` (80% e 100%, também na hora da compra) e `cartao_vence` (3 dias antes). Intenção
  `cartao` na conversa ("como está meu cartão?", "quanto vem na fatura?") e tutorial de como cadastrar.

## Metas (1.8.0, 06/11)

- `meta/metas` (só no aparelho, entra no backup). `createMeta`, `progressoMeta`, `guardarNaMeta`, `lerMesAlvo` no motor.
- Conversa: `meta_nova` ("quero juntar dinheiro pra…") abre as perguntas no app (pra quê → quanto → quanto já tem →
  até quando) e termina numa **proposta** com Confirmar. `metas` lista o progresso; `meta_guardar` ("guardei 50 na meta
  do show") também é proposta. Gatilhos `meta_pra_que`, `meta_quanto`, `meta_tem`, `meta_ate`, `meta_guardou`,
  `meta_batida` (comemora com rosto de festa).

## Explica o print do banco (1.9.0, 06/11)

- Intenção `explicar_print` ("explica esse print", "não entendi o que o banco falou"): ele pede a imagem e marca
  `modoFoto: 'explicar'` (10 min). A próxima foto do 📎 vai pra rota nova `/ia/explicar` do servidor, que devolve só
  texto. Sem conexão, o print fica no aparelho e entra na fila (`tipo: 'explicar'`); a entrega é "Ei, {nome}, sabe
  aquele print do banco…". O servidor não repete números de conta/cartão e não recomenda investimento.

## Mais falas e o criador (1.9.1, 06/11)

- Piadas: 30 gerais + 15 ácidas (os estilos "piada esquecida", "técnico de TI", "narrador esportivo", "malandro" e
  "autoconsciência" vieram das amostras do Perfil, na caixa de correio, adaptados pro dinheiro).
- `ehCriador(perfil)`: só com o selo da conta (`seloCriador`, vem do login; lista `CRIADOR_CONTAS` no servidor), nunca
  pelo nome digitado. Com o criador ele é sempre Ácido (balde `humor_acido` + `criador`, com cutucada) e a IA online não
  tem limite. Nome de criança nunca entra aqui.

## Gírias, o criador e papo demais (1.10.0, 06/11)

- `expandirGirias()` antes de tudo: vc/cê → você, tbm → também, q → que, pq → por que, hj → hoje, qnto → quanto…
- Intenção `sobre_jf` ("o que você acha do JF?"), com balde `criador` quando quem pergunta é o JF. Só carinho e o que
  está em `identidade.js`: nada de inventar fato sobre ele.
- `memoria.avulsas`: conta perguntas seguidas fora do dinheiro; na 5ª (e a cada 5), o gatilho `papo_demais` chama de
  volta. A frase do JF ("Cê veio pra organizar suas finanças ou ficar jogando conversa fora?!") fica no balde ácido.
- Rosto: quando a intenção já tem rosto próprio (identidade, limites, piada…), a frase não troca.

## Conta e sincronização (app 1.7, 06/11)

- Não é do C.A.O.S. (ele continua sem tocar em dados), mas muda de onde os dados vêm: com conta, o `db.js` marca cada
  gravação como "mudança pendente" e o `js/conta.js` manda e recebe pelo `/sync` do servidor. Quem mudou por último
  ganha, registro por registro (`js/sincronia.js`). A memória do C.A.O.S. e a conversa ficam só no aparelho.

## Investimentos (1.11.0, 06/11, ideia do Bruno Levanti)

- Intenção `meus_investimentos` ("como estão meus investimentos?", "quanto tenho investido?"): total, aplicado, quanto
  rendeu e a maior fatia. Sempre fecha com "não recomendo investimento". `investir` ("vale a pena investir em…?")
  continua como antes. Dados em `meta/investimentos` (sincroniza com conta, entra no backup).

## Revisão do Gemini e memória (1.12.0, 06/11)

- `memoria.semResposta`: a última pergunta sem resposta. Intenção `retomar` ("e agora?", "já sabe responder?") tenta de
  novo; se ainda não sabe, diz qual era a pergunta (`retomar_nao`); sem pendência, `retomar_vazio`.
- Anotação sem verbo ("uber 30") vira proposta; `salario_caos`; atalhos cc/vr/va; piadas `inicioDoMes`/`fimDoMes`.
- Com o criador (JF), o balde `humor_acido` vale em qualquer humor (pedido dele: no Perfil o C.A.O.S. é ácido com ele).
  Tratamento formal e criança continuam tirando a zoeira.
- Revisão completa: `docs/revisoes/2026-11-06_gemini.md`.

## Professor de finanças (1.20.0, 13/11/2026)

- `js/caos/glossario.js`: 60 termos (adulto, criança, camada a mais; `governo: true` cita a data e manda conferir no oficial). Nunca recomenda produto.
- Conversa: intent `glossario` ("o que é…", "meu pai falou de…"), `calc_juros` (simples/compostos, taxa ao mês ou ao ano), `vale_parcelar` (mostra o juro escondido). "Me explica melhor" depois de um termo traz a camada a mais.

## Analista de ofertas e porcentagem (2.0.2, 13/11)

Pedido do JF: "a geladeira tá 3.500 no Mercado Livre, 3.400 na Amazon e 2.100 na Shopee". Fica em `js/caos/ofertas.js`
(funções puras); a conversa chama antes do registro, porque preço em loja não é gasto.
- **Comparar:** lê 2 ou mais lojas com preço, em qualquer ordem, e ordena da mais barata pra mais cara. A oferta 30% ou
  mais abaixo das outras ganha o aviso de "preço bom demais": outro modelo, usado, sem nota, vendedor ruim ou golpe.
  Nesse caso ele também aponta a melhor entre as confiáveis.
- **Pagamento:** pergunta como a pessoa vai pagar e espera 15 minutos pela resposta. "amazon 10x de 380", "5% no pix",
  "frete 80" ou "frete grátis" refazem a conta e mostram o juro escondido no parcelado.
- **Porcentagem:** "15% de 3500", "3500 com 10% de desconto", "com 10% de juros", "de 3500 por 2800",
  "quanto % é 700 de 3500" e cashback.
- **O que ele não faz:** buscar preço na internet nem recomendar loja por conta própria. Ele só faz a conta com os números
  que a pessoa trouxe.
- Testes: `tests/ofertas.test.js`.
- **2.0.3 (13/11):**
  - rosto de "modo analista" (óculos, cor ciano). Não é emoção: é o rosto do modo de trabalho;
  - cartão da própria loja (o cartão Mercado Pago vale pro Mercado Livre), cupom e cashback entram na conta;
  - loja nova no meio da conversa entra na comparação;
  - oferta de uma loja só: ele guarda e pergunta (já olhou em outra loja? tem cupom? desconto no cartão da loja?);
  - **print:** "mandar print" ou foto com uma comparação aberta. A IA online lê pela rota `/ia/ofertas`, e o resultado
    vira a frase que a pessoa escreveria.
- **2.0.4 (13/11):** parcelado sem detalhe → pergunta se é sem juros, em quantas vezes e quanto é a parcela (com juros); um "sim, sem juros" solto vale pra única loja com dúvida; Pix com desconto × sem juros na mesma loja: explica quando cada um ganha.
- **2.0.5 (13/11):** núcleo 1.4.0 ("IA de bolso", decidido com o Code e o aval do JF). Ele diz o que é e o que não é (`oQueSou`), e em pergunta de decisão (parcelar, qual comprar, investir) termina com um lembrete curto de que quem decide é a pessoa (`lembrete_limites`; o mercado usa o `aviso_mercado`). No máximo 1 vez por assunto a cada 6 h (`memoria.limites`). Teste: `tests/limites.test.js`.
- **2.0.6 (13/11):** rosto **espantado** (`rostoEspantado` em `rostos.js`, 5 jogos de 4 quadros, cor âmbar). Aparece quando o valor digitado foge muito do normal (`valorForaDoComum`): a pergunta antes de gravar virou um diálogo com o susto dele, no lugar do `confirm()` do navegador. É reação de momento, não emoção nova (núcleo 1.4.0, `jeitoDeAjudar`).
- **2.0.7 (13/11):** **estabilizador** das emoções (`emocaoEstavel` em `emocoes.js`, números do núcleo: margem 2 · 3 falas · saída 2,2, igual ao Perfil). A emoção do rosto fica pelo menos 3 falas, só troca se a nova passar 2 pontos na frente e só sai abaixo de 2,2. Estado em `memoria.estab = { atual, falas }`. Teste: `tests/limites.test.js`.
- **2.0.8 (13/11 à noite):** a fala da conversa diz o assunto (`fala.intent`), e o app usa isso pra escolher a forma do **avatar** (`js/avatar.js`, `formaPara`: o assunto manda, depois o rosto). Falas resumidas (`textoPodeNaoPode` curto, `textoComoFunciona`, `textoVida`, ajuda e parcelar); a versão completa vai só pra IA online (`textoPodeNaoPodeCompleto`). Novas intenções: "tudo bem?" (como_esta, com baldes `emo_calmo/alegria/curiosidade/carinho`), "como vai fechar o mês?" (previsao), "e os meus dados?" (`privacidade`), "o que é limite do cartão?" vai pro glossário. +20 piadas (50), +5 em agradecimento, elogio, xingamento, não entendi, retomar e lembrete de limites. Glossário 70 (+10). Testes: `tests/avatar.test.js`, `tests/repertorio.test.js`.
- **2.0.9 (13/11 à noite):** entende **palavrão** e abreviação (`lerPalavroes` em `conversa.js`: krlh, pqp, vsf, fdp, tnc, mds…) e nunca responde com palavrão. Xingar ele ("vsf caos", "caos de merda") é `xingamento`; palavrão sozinho é `desabafo` (balde novo, 10 falas); palavrão no meio de um pedido ("krlh gastei 500") tira o palavrão, atende o pedido e põe uma reação curta antes (`desabafo_curto`). "Que merda, onde mais gastei?" não vira mais xingamento. Gírias novas: fds, tmj, pprt, mlk, kkk. Teste: `tests/palavrao.test.js`.
- **2.1.0 (13/11 à noite, regra do 9: 2.0.9 → 2.1.0):** **paciência que acaba** (pedido do JF). Cada xingamento a ele soma em `memoria.paciencia` (zera depois de 30 min sem xingar): 1º `xingamento` (calmo), 2º e 3º `xingamento_2` (firme: "tá estressadinho?"), 4º `xingamento_3` no Suave / `xingamento_3_forte` no Normal e Ácido ("vai pescar, filho"), 5º `xingamento_fim` / `_forte` e fica **quietinho 3 min** (`silencio`: só "…", com a sugestão "Desculpa"). Quando a pessoa volta depois do silêncio: `passou_raiva` ("E aí, passou a raiva? Podemos conversar normal agora?") + a resposta do que ela pediu. "Desculpa" encerra na hora (`desculpa_aceita`). No Suave nada de zoeira (2ª lei). Avatar: desconfiado → decepcionado → cartão vermelho → sem reação. Teste: `tests/paciencia.test.js`.
- **2.1.1 (13/11 à noite):** "quais bancos aumentam o limite se eu investir?" (`limite_investido`): C6 (Limite Garantido, 1 pra 1), Inter (CDB Mais Limite), Nubank (Caixinhas) e PicPay (Cofrinho do cartão), pesquisado em 13/11/2026, com "confira no app". Glossário 75 (+ limite garantido, cofrinho e caixinha, pagamento antecipado, limite disponível, aumento de limite). No app, o balão e o nome no topo passaram a seguir a forma do avatar (bug do JF: rostinho roxo de "deboche" com avatar humorista).
- **2.1.2 (13/11 à noite, pedidos do JF):** glossário 100 (+25: Bolsa e seus sentidos, bolsa de valores, de estudos, parcial/integral, ProUni, FIES, mensalidade, Bolsa Família, Pé-de-Meia com os valores de 2026, Cadastro Único, BPC, Auxílio Gás, Tarifa Social, seguro-desemprego, abono salarial, salário mínimo, Minha Casa Minha Vida, IPTU, IPVA, licenciamento, alíquota, porcentagem, regra de três, média, desconto e acréscimo). Palavras do glossário não passam pelo corretor de digitação ("pé de meia" virava "média"). **Matemática básica** (`lerConta`/`textoConta`: + − × ÷ com atalho). "Qual banco rende mais?" traz o que foi anotado (`RENDIMENTOS_ANOTADOS`, `ANOTADO_EM`) com o aviso de data (`AVISO_DATA`); com dado ao vivo do servidor, o ao vivo vale. +5 lembretes no jeito do JF ("isso aí não é muito comigo… parceirinho, é com você"), +5 piadas do JF. Categoria nova **Educação** (motor). Teste: `tests/repertorio.test.js`.
- **2.2.4 a 2.2.7 (15/11):** `papo_pessoal` vai pra IA; `FORA_DO_TEMA` (filme, série…) vira `nao_entendi` sem palpite; `fora_do_papel` (esporte, tempo, receita) responde offline e manda pro Google; `moeda_jogo` (`js/caos/moedas_jogos.js`, 15 jogos): moeda, onde comprar, preço por 100 do pacote, dica contra golpe; preço de hoje vai pra IA (`entendeu` false); `MOEDA_QTD` tira "800 robux" do valor do registro.
- **2.2.1 a 2.2.3 (15/11):** "oii" é oi; núcleo 1.5.0 (`jeitoDeReagir`; `segura` 0,75 no `decair`: a emoção mais alta perde só 75% do que as outras); eventos `semana_menos`/`semana_mais` (motor `fatoDaSemana`, cooldown 7 dias) e `categoria_pesando` (alerta baixo no `analyze`, 40%+ do mês sem limite).
- **2.2.0 (15/11, JF):** eventos `saldo_sem_gasto`/`saldo_sem_entrada` (motor: `diferencaDoSaldo`, ignora menos de R$ 1), baldes 5+5+5; o app oferece anotar a diferença em Outros antes de gravar o saldo novo.
- **2.1.9 (14/11, JF):** intents `media_seguranca` e `sugerir_transferencia` (motor: `resumoPisos`, `sugerirTransferencias`); `cabe` com banco ("pelo C6") confere saldo − compra contra o piso e aponta outro banco com folga. Alertas `piso_geral_estourado`/`piso_geral_perto` (só com 2+ bancos com piso; perto = folga acaba em até 7 dias), baldes 5+5 por parte.
- **2.1.8 (14/11, JF):** intents `definir_piso` (acao `definir_piso`), `pisos`/`folga_conta` (`acharConta` acha o banco pelo nome ou pela 1ª palavra), `dividir_entre_bancos` (`dividirEntrePisos` do motor), `entradas_comparar` (salário e total vs mês passado, aumento, extras); `entradas` lista os extras com a descrição; `notaDaEntrada` guarda "extra da gasolina". Alertas `abaixo_do_piso`/`perto_do_piso` com baldes (5+5 falas).
- **2.1.7 (14/11, prints do JF):** `HORAS` (hora não vira valor nem descrição); `dataDoTexto` entende dia da semana; intent `corrigir_data` (acao `editar_data`, o app grava); valor + jeito de pagar = `registrar_gasto` mesmo sem verbo; sem categoria/descrição → "Foi em quê?" (`aguardar desc_gasto` com `extra` = o jeito de pagar); "não" sozinho cancela o pagamento pendente.
- **2.1.6 (14/11 à tarde):** baldes `cutucar_cansado` e `cutucar_bravo` (5 cada): a escada do cutucão fica no app (3 brincando, até 6 cansado, depois bravo; 20 s parado zera). Sinônimos: cerveja/refrigerante → mercado; sorvete/casquinha/açaí/pastel → restaurante. **2.1.5:** sem "bem-vindo de volta".
- **2.1.4 (14/11):** apelido de amigo (JF: "chamo meus melhores amigos de corno, de vagabundo"). `lerPalavroes` devolve `apelido`; `APELIDOS` (corno, vagabundo, safado, malandro…) saiu de `OFENSAS`. Apelido + pergunta → responde a pergunta com `apelido_curto` antes; só apelido → intent `apelido`. Xingamento + pergunta ("burro, quanto gastei?") → `xingouJunto`: responde com `xingou_junto` antes e a paciência conta 1. Balde `cutucar` (10) pro avatar grande. Glossário ganhou `GLOS_TEMAS` + `temaDoTermo` (7 temas com cor).
- **2.1.3 (13/11 à noite):** `rostoDaEmo(emo, semente)` (rostos.js, puro): o rostinho de texto voltou pro balão no lugar da etiqueta com emoji (JF: "emoji quebra a lógica"). No app, o rosto da própria fala é usado se já bate com a forma do avatar; senão, o da forma (`EMO_DA_FORMA` em avatar.js), na cor da forma.

## C.A.O.S. de olho (3.1.6, C.A.O.S. 4.2.0)

`js/caos/de_olho.js` (puro, sem IA): `fichaDaPessoa` (salário e dia de costume, médias por categoria, rotinas, compras
grandes, dólar/euro e cripto desde a compra), `recadoDoDia` (1 por dia, o mesmo no Início e na abertura do Chat; guarda
`recadoDia` e `recados` na memória pra não repetir), vigias (`lerPedidoDeOlho` → `responderDeOlho` → `memoria.vigias`;
`checarVigias` roda no `render()` do app e o `sw.js` soma os de categoria no lembrete da noite) e o plano do mês
(`memoria.plano`, `acompanharPlano`). A UI só mostra e guarda a memória (`renderRecado` e `conferirVigias` no `app.js`).
