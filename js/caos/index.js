// C.A.O.S. financeiro: a camada de narração. Junta espinha, emoções, gerador de falas e conversa.
// REGRA: o narrador NUNCA altera dados. Não importa db.js, não toca em DOM nem em storage.
// Recebe cópias congeladas e devolve { fala, memoria } novos; quem grava a memória é o app.

import { respostaDoAgendado } from './agendados.js'; // 3.5.0: agendamento lido no print
import { completarOfertas } from './ofertas.js';
import { accountLabel, BANKS, descricaoAutomatica, formatBRL, INCOME_SOURCES, daysInMonth, toISODate, idadeDe, faixaEtaria, ehAniversario } from '../engine.js';
import { congelar, protegido } from './espinha.js';
import { NUCLEO } from './nucleo.js';
import { sentir, emocaoEstavel, emocoesIniciais, intensidade, ROSTO } from './emocoes.js';
import { escolherRosto, memoriaRostoInicial, rostoAnalista, rostoEspantado, rostoDaEmo } from './rostos.js';
import { perguntaCuriosa, respostaCuriosa } from './curiosidade.js';
import { MOEDAS_JOGOS } from './moedas_jogos.js';
export { rostoEspantado, rostoDaEmo };
import { gerarFala } from './gerador.js';
import { GERADORES, SUGESTOES } from './falas.js';
import { temporadaDe } from '../temporada.js'; // 2.3.8.1: o Ho, ho, ho do Natal (função pura, sem tela)
import { entender, responder, categoriaPeloNome, tipoDeAuxilio, perguntaContaDaEntrada, contaCitada, contaDoLancamento, formaDaTroca, nomeDoLancamento, lerKm, textoProximaOleo, lerVencimento, lerParcelas, esperaDoParcelado, textoJuros, lerJuros, valorDoTexto, PASSOS_PESQUISA, continuarPagamento, lerPagamento, proximaPerguntaPagamento, seguirPagamento, acaoNaMoedaDaConta, PROVOCA_NORMAL, PROVOCA_ACIDO, PROVOCA_ACIDO_MADURO } from './conversa.js';

// Sobe sempre que o C.A.O.S. for mexido (regra do JF).
// 2.8.5.3 (JF, 09/12: "6 horas é muito tempo… eu posso esquecer de falar que acabou e o próximo print vai na categoria errada"):
// a leva de prints fecha sozinha 1 hora depois de aberta. Um número só, que a tela do Chat também usa.
export const LEVA_MS = 3600_000;
export const CAOS_VERSAO = '4.2.6'; // 4.2.6 (01/01): "vendi" é entrada; celular comprado não é conta de todo mês. 4.2.5 (01/01): potência, raiz e fração no Chat ("raiz de 144" virava gasto). 4.2.4 (01/01): "3x de 100" é R$ 300 (o número de parcelas não é valor); carnê/crediário não perguntam do limite. 4.2.3 (01/01, pendência de 25/11): no aperto, plano de saúde, seguro e funerário vêm primeiro. 4.2.2 (01/01, vídeo do parcelado de 22/11): parcelado que pesa ganha as 3 perguntas (precisa? cabe? sobra?); celular em 12x não é conta de todo mês. 4.2.1 (25/12, recado do Code 24/12): "galera," e "pessoal," depois do Rapaz… também saem. 4.2.0 (24/12, JF 19/12: "C.A.O.S. de olho"): ficha da pessoa, recado do dia, vigias, moedas desde a compra e plano que acompanha (js/caos/de_olho.js, sem IA). 4.1.4 (22/12, JF: "dar a opção de criar o cartão caso não tenha"): final de cartão que não bate com nenhum cartão vira proposta de cartão novo (notificação e print). 4.1.3 (22/12, print do Banestes com a Recarga GVBus): saldo de cartão de transporte vai pro cartão (ou cria), nunca pra poupança. 4.1.2 (21/12, print do iFood): "você acaba de comprar" é compra; "IFD*código NOME" vira iFood; o restaurante do aviso "já começou a preparar" vira o nome. 4.1.1 (19/12, JF: "não ficar se repetindo nem cair em frase genérica"): balanço e gasto_demais viram geradores com memória (jaDisse), dica gira, riso, "e com uber?", "em novembro", tô indo bem/ferrado, quanto posso gastar conta as entradas. 4.1.0 (19/12, papo de amigo): perguntas de rotina do mês, salário, média por categoria, plano do mês, meta não vira gasto, cria a Global Account no câmbio. 4.0.9 (18/12, compra de dólar no Inter): "comprei X dólares com Y reais" é câmbio (transferência real → moeda, com o custo do IOF e do spread), não gasto. 4.0.8 (18/12, compra da panela no Cartão Amazon): SMS do cartão de loja (loja depois das parcelas, cartão pelo nome ou pelo final, limite que sobrou × a conta do app); +5 no glossário de pontos de loja (Amazon, Steam, Epic, cartão de loja, pagar com pontos); "na Amazon". 4.0.7 (18/12, pesquisa dos bancos): Will Bank liquidado pelo BC em 21/01/2026, o C.A.O.S. avisa em vez de falar de cofrinho. 4.0.6 (17/12, cobrança da Pay2All): aviso da taxa a mais lida no print (valor e %); dica da Steam diz que ponto não compra jogo (conferido). 4.0.5 (17/12, print dos Pontos Steam): dica da Steam (20 pontos por real, só enfeitam o perfil, não viram desconto). 4.0.4 (17/12, comprovante da GOWD pago no crédito): o aviso da GOWD diz "pagamento", não "Pix". 4.0.3 (17/12, Pix "Para GOWD" de jogo da Epic): GOWD e Epic Games em Jogos, nome certo na anotação e lembrete das Recompensas Epic (de 5% a 20% de volta). 4.0.2 (17/12, conversa do JF com o motorista do Uber): quem paga meia (lei do país e o que depende de lei local: doador, gestante, professor), +5 termos no glossário, lembrete da meia no 1º ingresso e na 1ª passagem do mês. 4.0.1 (17/12, prints do Uber e do ÔnibusGV): "gastando muito com Uber" mostra a conta, o UberX e o ônibus com o app da cidade; toque na 8ª corrida do mês; ",99" é centavo, não o app 99. 4.0.0 (17/12, regra do 9: depois do 3.9.9): pesquisa a passagem de ônibus, metrô e trem (da região é média; de rodoviária é pesada, como o avião). 3.9.9 (17/12): Pix pra pessoa pergunta "foi com o quê?" (chat, notificação e print); metrô, trem e barca (Jaé, Riocard) com a nota certa e saldo em passagens; cofrinho e cashback banco por banco; "exportar meus saldos" mostra a lista. 3.9.8 (17/12): recarga de app/cartão de ônibus é gasto e sobe o saldo; reserva por gasto pelo Chat. 3.9.7 (17/12): plano anual vira compromisso todo ano; +10 impostos (reforma, imposto do pecado); cartão de ônibus (recarga é transferência, passagem desconta); orçamento do mecânico é plano, não gasto. 3.9.6 (17/12): Moovit+ em Clubes de apps; "disney+ 33,90" (+ grudado) entende. 3.9.5 (17/12): lê o código Pix copia e cola, o comprovante de Pix Automático (cobra sozinho) e "assinei o game pass 76,90". 3.9.4 (16/12): "tenho reserva?" conta só o que sai rápido, diz o prazo do resto e não conta a garantia do cartão. 3.9.3 (16/12): conta semanal/quinzenal soma o resto do mês em "o que tenho pra pagar". 3.9.2 (16/12): apps de corrida em Transporte, razão social vira nome conhecido, dica do Uber One. 3.9.1 (15/12, recibo da Uber pago com Apple Pay): com o apelido na frente, "de qual banco saiu?" fica minúsculo ("de" não é nome próprio). 3.9.0: 3.9.0 (15/12, JF: o aviso "Cartão C6 Mastercard" "só não fala se foi crédito, débito, Pix"): print que diz só "cartão" não vira crédito por palpite; ele pergunta a forma e o banco do print escolhe a conta. 3.8.9: 3.8.9 (15/12, JF, notificação do cartão de um estacionamento com a legenda "Estacionamento do Shopping Vitória"): a legenda que conta o gasto (sem a parte do pagamento) manda na categoria, entra na nota e puxa a dica do shopping. 3.8.8: 3.8.8 (15/12, JF: "primeira parcela do seguro, 15ª parcela do seguro, o seguro está quitado"; clubes de shopping e tags): o número da parcela não vira valor, a parcela acha o compromisso pelo pedaço do nome (com "parcela 15 de 24" na nota), a última e o "está quitado" encerram o compromisso, e shoppings do ES e tags de carro ganham dica sem promessa. 3.8.7: 3.8.7 (15/12, JF, placa na mesa do Divino Fogão): o C.A.O.S. conhece o Clube Divino (10% de volta) e dá a dica quando a pessoa almoça lá. 3.8.6: 3.8.6 (15/12, JF, prints do iFood): "Saldo da carteira" num print do iFood sai da conta Saldo em app do iFood, sem perguntar o banco. 3.8.5: 3.8.5 (15/12, JF, print do pedido da Shopee): o final do cartão escrito "[*1234]" é lido, "BANCO C6" acha o cartão "C6 Bank" (nome curto com número vale), prateleira e porta-chaves são Moradia. 3.8.4: 3.8.4 (15/12, JF: "vou lançar hoje um gasto do mês passado, parcelado"): a data da compra vale ("dia 10/11", "dia 5 de novembro", "dia 10 do mês passado"; antes virava o dia 10 deste mês), a data não entra no nome do gasto, compra de outro mês não puxa o comentário "compras este mês" e "geladeira de 3000 em 10x" não vira a nota "3000". 3.8.3: 3.8.3 (15/12, JF, prints do pedido da Amazon): print de loja online lê o parcelado ("Em 5x") e o produto; quando o produto não aparece, pergunta "o que você comprou?" e a resposta vira a descrição e a categoria. 3.8.2: 3.8.2 (14/12, JF: notificação do C6 com o Microsoft 365, "vem no meio do mês e eu sempre esqueço"): o nome cortado "Microsoft*Microsoft 36" é Microsoft 365 (Apps e serviços online, não Xbox) e assinatura lida no print ganha a proposta de virar compromisso. 3.8.1: 3.8.1 (14/12, JF: "varredura pesada nos prints… categorias… cheque especial, cheque… saldo de aplicativo"): mais lojas por nome (postos, mercados, farmácias, concessionárias, operadora sozinha), Uber Cash e saldo de app, boleto/cheque/vale como débito, aviso do cheque especial, 10 termos de pagamento no glossário, "o que é saldo X?" é glossário, "depositei um cheque" é entrada e "quantas fotos posso mandar?" responde o uso da IA do dia. 3.8.0: 3.8.0 (14/12, JF: print da notificação do Mercado Pago): "Você pagou X / Debitamos R$ Y da sua conta" vira gasto no débito, posto com nome grudado ("Postoleme") cai em Transporte e, no débito/Pix, o banco do print escolhe a conta. 3.7.9: 3.7.9 (13/12, JF: "comprar gift card ainda é um gasto"): gift card e recarga de app viram gasto na compra (do banco ou do cartão, categoria do app), o saldo do app não sobe e o C.A.O.S. avisa pra não anotar de novo quando usar. 3.7.8: 3.7.8 (13/12, JF: "pode fazer tudinho"): gift card e recarga de app cadastrado viram transferência pro saldo do app (no crédito, gasto no cartão), "coloquei 30 de saldo no iFood" não é acerto de saldo, "com o gift card" paga com o saldo do app; núcleo 2.1.4 (caras extras). 3.7.7: 3.7.7 (13/12, JF: saldo do iFood e gasto pago de dois jeitos): "gastei 20 no iFood, 19 no Pix do Inter e 1 do saldo do iFood" vira um gasto de R$ 20 em partes (pagamentoEmPartes; nunca soma total + partes), conta "Saldo em app" só paga quando a frase fala do saldo, e o parcelado com o total na frente não conta duas vezes. 3.7.6: 3.7.6 (12/12, JF: documentos do C6 e do Inter): 5 termos no glossário (VET, spread, D+0, come-cotas, extrato de carbono), Poupança Mais Limite no limite garantido, C6 e Inter nos rendimentos anotados, e as perguntas de cofrinho casam palavra inteira ("vet" pegava "veterinário"). 3.7.5: 3.7.5 (11/12, JF: documento do Mercado Pago): 5 termos no glossário (reserva por gasto, rendimento preso na loja, taxa promocional, pagar com o cofrinho, teto do cashback), "cashback tem limite?", o Meli+ volta a ser entendido (o "+" sumia) e faz a conta do cashback, e o Mercado Pago nos rendimentos anotados. 3.7.4: 3.7.4 (11/12, JF: prints do Mercado Pago, Mercado Livre e PicPay): estorno e cofrinho no print (js/caos/estornos.js), 5 termos no glossário (estorno, reserva programada, Cofrinho do Cartão, Modo Turbo, congelar saldo) e o PicPay nos rendimentos anotados. 3.7.3: 3.7.3 (11/12, caderno do carro, item 7): 10 termos de carro no glossário (troca de óleo, 5W30, filtros, revisão, alinhamento e balanceamento, calibragem, correia dentada, seguro, pneu careca, freio; 150 → 160) e "qual a diferença…?" puxa o glossário. 3.7.2: 3.7.2 (11/12, caderno do carro): a troca de óleo aparece nos Alertas quando atrasou (km ou data) ou está chegando (500 km ou o mês do prazo), com o valor da última troca. 3.7.1: 3.7.1 (11/12, Palavra do dia): "o que é saldo?" e "o que é nome sujo?" explicam o termo (antes mostravam o saldo e o plano de dívidas). 3.7.0: 3.7.0 (11/12, auditoria do GPT: exposição ao crédito): "quanto devo nos cartões?" e "o cartão pesa na renda?" somam faturas e parcelas e comparam com a renda do mês (até 30% tranquilo, até 60% atenção, acima pesado), com o limite à parte. 3.6.9: 3.6.9 (10/12, JF: cripto "tem que ler, analisar, mostrar… se está rendendo bem"): lê "comprei 0,005 bitcoin na Binance por 2500" (moeda, quantidade e onde) e responde "como tá minha cripto?" com valor de hoje, 24h e o resultado desde a compra, sem dizer compra nem vende. 3.6.8: 3.6.8 (10/12, JF: "DeviantArt não é streaming"): família Assinaturas (streaming, jogos, apps, criadores, clubes, leitura), "assinaturas do mês" e "arruma as assinaturas" (com Confirmar). 3.6.7: 3.6.7 (10/12, JF: "ele tem que aprender a ler as notificações"): lê a notificação de compra do banco colada no Chat (valor, data, cartão, loja limpa: "DeviantArt · via PayPal"); atalhos curtos do Chat (resumo do mês, iFood, Uber, fim de semana, destaques, faturas); depois do "Rapaz…" pula a linha e não chama a pessoa de novo. 3.6.6: 3.6.6 (10/12, André: "no Mercado Pago, até R$ 10.000 é 130% e depois 120%"): entende e guarda o rendimento por faixa e faz a conta com a média. 3.6.5: 3.6.5 (10/12, JF: "Anote esses pontos do C6" → "Tenho 791,42 pontos" caiu na IA): pergunta que pede um dado guarda o assunto e a resposta curta completa (pontos, cofrinho, câmbio, vencimento do cartão); agendar pelo chat ("tenho que pagar academia dia 11"); conta que outra pessoa paga, com o lembrete "já pagaram?". 3.6.4: 3.6.4 (09/12, JF, C6 com limite de 700: "gasto que ainda não foi faturado"): a diferença entre usado e fatura também pode ser compra processando. 3.6.3: 3.6.3 (09/12, JF: "fatura aberta + limite restante = limite total"): fatura + restante vira o piso do limite; se passar do app, o limite cresceu; se ficar abaixo, a diferença é parcela futura. 3.6.2: 3.6.2 (09/12, JF, print do cartão C6: "ele enxerga, mas não anota"): print só com limite restante usa o limite do cartão cadastrado. 3.6.1: 3.6.1 (09/12, JF: "conflito do Mercado Pago com o cartão do Inter, que eu uso pra mercado… erro crasso"): o print do cartão escolhe pelo nome na legenda, depois pelo banco; o apelido não vence banco. 3.6.0: 3.6.0 (09/12, JF, print do Mercado Pago: "se ele entende os átomos do C6, tem que entender o Meli Dólar"): Meli Dólar guardado em reais, à parte do saldo; "pontos no C6" sem falar átomos. 3.5.9: 3.5.9 (09/12, JF): a leva de prints fecha sozinha em 1 hora (era 6). 3.5.8: 3.5.8 (09/12, JF: "nos próximos prints, até eu falar que acabou… foi feira? vai tudo na feira"): leva de prints com categoria fixa até "acabou". 3.5.7: 3.5.7 (09/12, JF, print do cartão PicPay: "falta ele aprender a ler o saldo do cartão, limite, e fazer essa adição"): a tela do cartão (limite, usado, disponível) vira proposta de acertar o cartão cadastrado. 3.5.6: 3.5.6 (09/12, JF: "comecei a investir, tá aqui o investimento… anotar no banco, rendimento, anuidade, tudo isso"): entende o investimento feito (no Chat ou no print) e propõe anotar com banco, rendimento, vencimento, liquidez e taxa. 3.5.5: 3.5.5 (09/12, JF, print do C6: "os átomos… deixa o C.A.O.S. aprender a contar isso também"): pontos de programa (C6 Átomos, Livelo, Esfera, Smiles, LATAM Pass) ficam à parte do saldo; no C6 ele diz quanto valem no cashback. 3.5.4: 3.5.4 (08/12, JF: "guardar no cofrinho é transferência; pagar com o cofrinho sai dele; o cofrinho não entra nas perguntas de pagamento"): "guardei 50 no cofrinho"/"tirei 30 do cofrinho" viram transferência e "paguei com o cofrinho" é gasto no cofrinho. 3.5.3: 3.5.3 (08/12, JF: "o cofrinho criado sem rendimento fica com alerta; você informa o rendimento"): "meu cofrinho do X rende 100% do CDI" vira proposta de guardar o rendimento, e o alerta do cofrinho sem rendimento. 3.5.2: 3.5.2 (08/12, JF: "rendimento é um tipo de entrada… contar se já entrou, se mudou o saldo"): rendimento novo do print vira entrada sem contar duas vezes. 3.5.1: 3.5.1 (08/12, JF: "transferência entre contas não é gasto nem entrada, se for da mesma pessoa pra mesma pessoa; o C.A.O.S. pergunta isso"): o agendamento pergunta "pra você mesmo ou pra outra pessoa?". 3.5.0: 3.5.0 (08/12, JF, print do Mercado Pago: "vi um agendamento no seu print, é conta ou transferência entre contas?"): agendamento lido no print vira compromisso ou transferência agendada. 3.4.9: 3.4.9 (08/12, JF, prints: "saldo na Poupança do Banestes" ia pra Conta Corrente): a conta citada desempata por banco + apelido + tipo; poupança com apelido "Poupança" é poupança no print. 3.4.8: 3.4.8 (08/12, JF, prints do Banestes: "esse é meu saldo atual… e ele não achou valor"): print do saldo do banco acerta o saldo da conta certa (corrente, poupança). 3.4.7: 3.4.7 (08/12, JF: "não é só a última entrada… tem alguma conta minha que eu não declarei?"): muda o banco de qualquer lançamento (pelo nome, valor ou dia), lista o que ficou sem banco e acerta um por um, alerta de lançamento sem banco. 3.4.6: 3.4.6 (08/12, JF, prints: "o auxílio caiu no C6 e ele bugou"): entrada sem conta pergunta "caiu em qual conta?", auxílio gasolina é transporte, "esse auxílio caiu no X" muda a conta. 3.4.5: 3.4.5 (08/12, JF: "se achou erro, corrige"): vários valores numa frase (soma ou total), transferência sem origem pergunta a conta, cartão citado e não cadastrado explica como cadastrar. 3.4.4: 3.4.4 (08/12, JF: "faz um debug pesado"): "no va" é o vale-alimentação, saldo do VR certo, Pix sem vale, nota sem o valor, aviso do segundo gasto, clube de app é assinatura. 3.4.3: 3.4.3 (08/12, JF: "o Dominus tem aqui na Serra"): Domino's com a dica do app e em Restaurante. 3.4.2: 3.4.2 (08/12, JF, prints da App Store: "no Bob's tem sim, é o Bob's Fã"): dica do app do Bob's Fã, Giraffas, Habib's, KFC, Cacau Show e Keeta (delivery novo). 3.4.1: 3.4.1 (08/12, JF: "farmácia: deixa o farmacêutico avisar"): dica de farmácia com o avatar Farmacêutico. 3.4.0: 3.4.0 (08/12, JF: "fast food: Subway, Méqui, Bob's, BK, Giraffas… e dica de posto é do frentista, não do economista"): dica do app das redes de fast food; dica de posto com o avatar Frentista. 3.3.9: 3.3.9 (08/12, JF, cliente do Atlântica): pontos no CPF, vencem todo mês, desconto no litro ou sorteio. 3.3.8: 3.3.8 (08/12, JF, print da App Store): Posto Atlântica com o app Mais Vantagens Atlântica. 3.3.7: 3.3.7 (08/12, JF: "fui no correio e paguei tal coisa, fui na lotérica… e o cartão Americanas"): correio em Utilidades, lotérica pergunta se foi fezinha, conta ou boleto, Americanas com o cartão dela, nota sem o "paguei 35". 3.3.6: 3.3.6 (08/12, JF, na Serra): Atacado Vem, Atacado São Paulo, Atacapet, Loja do Thor e Zé Delivery nas categorias; Sam's Club avisa que só compra sócio. 3.3.5: 3.3.5 (08/12, JF: "bancos com conta e cartão infantil pros adolescentes, tipo o C6 Yellow"): explica as contas de criança e adolescente (débito no saldo, crédito só como adicional do responsável). 3.3.4: 3.3.4 (08/12, JF: "tem o Uber Eats, esquece dele não"): Uber Eats vai pra Delivery, não Transporte. 3.3.3: 3.3.3 (08/12, JF: "farmácias também dão desconto pelo app ou no CPF… postos também… dá uma pesquisada pra não falar besteira"): dica de economia de farmácia (Pague Menos, Drogasil/Raia, Pacheco) e posto (Ipiranga, Shell, Petrobras, ALE), aviso de juros do SParcelado, cartão Amazon pra quem compra muito lá, Extra Bom e São José em Mercado. 3.3.2: 3.3.2 (08/12, JF: "se aquele cartão for de alimentação, tipo o LeCard, ele já configura o gasto… evita perguntas desnecessárias"): gasto no cartão de vale (VR, VA, Alelo, LeCard…) sai do saldo do vale (débito, sem fatura), em Restaurante ou Mercado, sem perguntar como pagou; com dois vales pergunta só qual. 3.3.1: 3.3.1 (08/12, JF: "meu saldo no banco X é Y, anota pra mim; não é lançamento nem entrada, é literal saldo"): o saldo dito no chat vira proposta de atualizar o saldo da conta (intent atualizar_saldo), com a diferença pro que estava anotado. 3.3.0: 3.3.0 (08/12, JF: "ontem meu cartão foi recusado; se eu mando o print, ele anota mesmo recusado… e brincar: tá vendo, ó? hora de economizar"): print ou mensagem de compra recusada/negada/não autorizada não vira gasto; ele brinca no humor da pessoa e diz onde conferir o limite (js/caos/recusa.js, gerador cartao_recusado). 3.2.9 (08/12): núcleo 2.1.2 do Perfil (2ª lei: "nunca ofendo ninguém de graça"). 3.2.8 (08/12, JF: "o C.A.O.S. pode aprender rotinas, tipo a feira a cada 15 dias na sexta"): aprende sozinho, pelos lançamentos, compra grande que se repete (semanal, quinzenal, mensal; mesmo dia da semana); ao anotar diz "entendi, é a feira, né?" e se ficou dentro do normal (ou se é feira extra); no dia lembra; no dia seguinte pergunta como foi; "o que você aprendeu de mim?" lista as rotinas (js/caos/rotinas.js). 3.2.7: 3.2.7 (08/12, JF): o aviso de clube parado e o "meus clubes valem a pena?" mostram a mensalidade que a pessoa paga (última anotada ou a conta fixa) e quanto dá no ano. 3.2.6: 3.2.6 (08/12, JF): Meli+ (com o streaming dos planos maiores), Shopee VIP e Amazon Prime na conta de clube pago; Multishow e Comper/Fort (Clube Mais) no CPF ("é só dar o teu CPF"); clube pago quase sem uso vira aviso (1 dia por semana) e "meus clubes valem a pena?" faz a conta; quem já paga o clube não recebe a dica dele; Epic, Riot, Garena, Game Pass e afins em Jogos. 3.2.5: 3.2.5 (07/12, JF: "o Atacadão tem app de desconto", "99, iFood… têm seus clubes", "avatar economista"): o app do Atacadão (e o Meu Carrefour e o Meu Assaí) entra como app gratuito de ofertas; iFood, Rappi, Uber e Mercado Livre ganham a dica do clube pago com a conta de quantas vezes a pessoa usou (só compensa pra quem usa muito), a 99 a dica de cupom; "Uber One vale a pena?" responde com os números da pessoa; dica de economia sai com o avatar Economista. 3.2.4: 3.2.4 (07/12, JF: "ei, deixa eu passar uma ideia… fica a dica, meu brother"): a dica do cartão e do clube da loja também aparece ao abrir o app (a rede onde mais gastou nos últimos 30 dias, no máximo a cada 2 dias) e ao anotar pelo Lançar (primeira compra do mês na rede), com abertura e fecho de amigo. 3.2.3 (07/12, JF, no Atacadão): dicas de economia na loja: compra numa rede com cartão ou clube próprio (Atacadão, Carrefour, Assaí, Extra, Extrabom, Carone…) ganha a dica, uma vez por mês por rede, com a ironia do "quer fazer o cartão da loja?" que todo mundo recusa; "vale a pena o cartão da loja?" e "clube de desconto compensa?" têm resposta; a dica geral lembra disso quando o mercado pesa (js/caos/economia.js). 3.2.2 (07/12, JF): o "Zerar saldos" zera também as faturas dos cartões. Uma fala do "me senti ofendido" que não pedia desculpa agora pede. 3.2.1 (07/12, JF): "como recomeço?" explica os dois resets (Zerar saldos e Começar do zero). 3.2.0 (07/12, JF: "o Caos, no Perfil, já reconhece nicks ofensivos; ele também precisa fazer aqui"): nome e apelido com termo sexual, palavrão ou xingamento (mesmo disfarçado, tipo p1k4) são recusados com aviso neutro, sem repetir o nome, no começo, no "me chama de…" e na conta nova (js/caos/nome.js, a mesma lista do Perfil). 3.1.9 (07/12, JF: "pode revisar e separar, leves e pesadas" e "me senti ofendido… pode passar esse feedback pro servidor"): toda zoeira separada em leve (todo humor) e pesada (Ácido, 5 novas em cada lugar); "me senti ofendido"/"pegou pesado" pede desculpa, tira a piada da lista com a pessoa e manda o reporte (só a piada e o tipo, nada da pessoa); "essa foi boa" também vira reporte. 3.1.8 (07/12, JF: "a 2ª lei é não ofender de graça, não 'piada só no Ácido'"): balde novo zoeira_leve (piada de amigo) em todo humor, com intensidade crescente (Suave de vez em quando, Normal mais, Ácido sempre); o humor_acido continua sendo a zoeira pesada. 3.1.7 (07/12, JF: "nesse ritmo você vai atingir o limite dos cartões antes do salário"): compra no crédito olha o ritmo dos cartões e avisa quando o limite acaba antes do salário, ou quando quase tudo está indo pro crédito (no Ácido, com a zoeira da loteria). 3.1.6 (07/12, JF: "todo gasto tem que saber de onde saiu"): conta paga, parcela e qualquer gasto proposto sem conta perguntam como pagou e de qual banco antes do Confirmar. 3.1.5 (07/12, JF): conta atrasada diz há quantos dias e a estimativa com multa e juros de atraso; "quanto vou pagar de juros?" faz a conta e chama a IA online pra pesquisar as taxas de hoje. 3.1.4 (07/12, JF: a geladeira): todo parcelado no crédito pergunta se foi sem juros e, com juros, a taxa ao mês ou as parcelas (o gasto passa a ser o total com juros, com a conta dos juros); no crediário a taxa ao mês também vale; parcela do mês passado sem pagar vira alerta de atraso ("venceu dia 30/11", lembrando de juros e multa). 3.1.3 (07/12, JF): cartão de loja (Amazon, Riachuelo, C&A…) é só crédito: "no débito do cartão Riachuelo" vai pro crédito daquele cartão, sem perguntar crédito ou débito. 3.1.2 (07/12, revisão pedida pelo JF): pergunta nova ("onde está meu dinheiro?") com o "crédito ou débito?" aberto não vira resposta; "na riachuelo no cartão" vai pro Cartão Riachuelo sem perguntar; "compra do mês no mercado" não repete as palavras na descrição. 3.1.1 (07/12, JF, ideia do PicPay): "onde está meu dinheiro?" responde por banco, com a porcentagem e um aviso quando quase tudo está num banco só. 3.1.0 (07/12, JF: "fala meu filho bom dia! como é que estão as coisas?? preparado pra uma cacetada de gastos?!" virava "Nenhum gasto neste mês"): cumprimento com papo vira chegada, com o mesmo cumprimento de volta e o resumo do mês, sem IA; descrição automática (Compra do mês, Gasolina da semana, Salário de dezembro, referente a novembro). 3.0.9 (07/12, JF: fatura do Inter caiu na conta): "cartão/crédito Inter" fica no cartão, não na conta do mesmo banco nem no crediário; "como está meu cartão?" soma só os cartões de banco (os de loja e o crediário ficam de fora). 3.0.8 (07/12, JF: contas internacionais): "quanto tenho em dólar?", "tenho conta na Wise", "vale a pena conta em dólar?" e remessa pra fora ganham resposta própria (saldo na moeda, estimativa em reais, IOF e spread), com o Turista até o Cambista chegar; "qual meu saldo?" não mistura dólar com real; transferência real → dólar pelo Chat estima quanto chega; gasto ou entrada que cai na conta em dólar já é proposto em dólar (com "reais" na fala, em reais), sem o aviso de IOF quando sai do saldo lá fora, e sem cotação ele manda pro Lançar em vez de oferecer um Confirmar que não grava. 3.0.7 (07/12, teste de estresse do Wally e pedido do André): gasto ou entrada em dólar, euro, libra, peso ou dólar canadense converte pela cotação do dia (ou pergunta quanto deu em reais; nunca anota US$ 20 como R$ 20); número por extenso ("trinta reais", "dois mil e quinhentos"); "1,234.56"; erros comuns (almosso, lanxe, gazolina, ifod, abastesi, resebi); "tô no vermelho?", "tô devendo?" e "como tá meu mês?"; "quanto rende minha conta?" diz quanto já rendeu desde que o saldo foi atualizado; o CDI é o mesmo da tela de Contas. 3.0.6 (07/12, JF): "como importo o extrato?" agora inclui o PDF (com senha, se tiver). 3.0.5 (07/12, JF: "como eu reseto meus dados?!" caía na privacidade): reseto, apago, reinicio, formatar e afins levam ao Recomeçar. 3.0.4 (05/12, JF): também de manhã cedo (6h às 8h59: "o dia mal começou e você já tá gastando?") e no fim do dia (20h às 21h59: "assim se encerra mais um dia"), 5 falas cada. 3.0.3 (05/12, JF: "não alimente os gremlins depois da meia-noite… sua carteira não dorme, não?"): gasto anotado tarde (22h às 4h59) ganha um comentário de quem presta atenção (10 falas: 5 da noite, 5 da madrugada), só no primeiro gasto em 3 h. 3.0.2 (05/12, JF às 22h34 no churrasquinho "Brasa Urbana"): nome com cara de comida (brasa, espetinho, churrasquinho, burger, tapioca, pastel, boteco…) vai pra Restaurante; nome que não diz nada, à noite (19h às 4h) e até R$ 100, vira palpite de lanche na rua, com aviso (no Chat e no comprovante, que agora lê a hora). 3.0.1 (05/12, JF): a comparação de preço por quantidade aparece com o Sacoleiro (peso e volume, coisa de mercado) ou o Contador (unidade, rolo, metro). 3.0.0 (05/12, JF no mercado: "saquinho de Toddy 18 ou pote, com um pouco mais, 16?"): compara preço por quantidade sem IA (por kg, litro ou unidade; "2 de 1 litro a 5 cada"; diz a mais em conta, quanto economiza, e avisa quando maior não compensa). 2.9.9 (04/12, JF): "como importo o extrato?" explica o passo a passo (OFX ou CSV do app do banco, Importar extrato em Contas, conferir e confirmar; PDF ainda não). 2.9.8: 2.9.8 (04/12, JF: o trocadinho e o jeito de usar cada cartão): "eu já tinha 230 no Nubank" vira saldo de partida (não é entrada; o que foi anotado soma por cima, depois do Confirmar); "pra onde vai o gasto de cada cartão?" mostra, por conta e cartão, o total dos últimos 60 dias, as categorias, a loja que mais aparece e o papel ("seu cartão de mercado"), e sugere marcar quando um cartão vai quase todo pra uma coisa só; gasto pelo chat sem conta dita cai no cartão marcado pra aquele tipo de gasto, e ele avisa. 2.9.7 (04/12, JF: etapa 3 da Empresa): ele sabe em que espaço está. No Pessoal, gasto com cara de empresa (fornecedor, estoque, DAS, maquininha…) ganha "foi da empresa ou seu?"; na Empresa, gasto com cara pessoal ganha o aviso, "tirei 1500 de pró-labore" vira saída em Pró-labore (e ele lembra que dá pra levar pro Pessoal), e "como está o caixa da empresa?" responde entrou × saiu × sobrou, com pró-labore, impostos e o mês passado. 2.9.6 (04/12, JF, ideia do Mercado Pago): com 2 cartões ou mais, "como está meu cartão?" começa pelo total (usou X de Y do limite, em N bancos, sobram Z). 2.9.5 (04/12, JF em 30/11, item 9): lembrete semanal de olhar o óleo (oferecido uma vez depois da troca; "lembrete do óleo toda quarta", "desliga o lembrete do óleo"; o lembrete da noite avisa no dia); "não precisa"/"agora não" ganham resposta; não repete o km da troca.  2.9.4 (04/12, JF em 30/11: "troquei o óleo… qual quilometragem?"): caderno do carro. "Troquei o óleo" pergunta o km depois do Confirmar (ou já pega "com 57.400 km"), guarda em perfil.carro; "quando troco o óleo?" diz a próxima (10.000 km ou 12 meses, sem dado melhor) e avisa com calma se passou; etiqueta ("última troca 02/06/2023 com 22.619 km") vira ponto de partida; "completei o óleo" não zera a conta. 2.9.3 (04/12, Code/Anne): no Natal, "Ho, ho, ho!" de vez em quando (30%, no máximo 1 a cada 3 falas, nunca junto do "Rapaz…"). 2.9.2 (04/12, JF): 25 categorias: Banco e taxas, Veículo (a manutenção sai de Transporte), Impostos (IPTU sai de Moradia), Doações e dízimo, Filhos e família (pensão alimentícia sai de Contas). 2.9.1 (04/12): núcleo 2.1.1, igual ao Perfil (a vida até 30/11, avatar no lugar dos rostinhos, toque, formas da casa Perfil, C.A.O.S. vivo, boca que fala e reativo; ok do JF no Perfil). 2.9.0 (30/11, JF: "casa de câmbio em moradia? isso é banco"): casa de câmbio, compra de dólar/euro, tarifa do banco, anuidade, IOF, juros e cheque especial em Contas (até a categoria Banco e taxas, em dezembro). 2.8.9 (30/11, JF): peças e consertos de carro, moto e bicicleta (aro, câmbio do carro, embreagem, marcha e corrente da bike, câmara de ar…) em Transporte; "consertei/arrumei/troquei X 50" vira gasto; roda gigante em Lazer. 2.8.8 (30/11, JF): lava-jato, aspiração, higienização e "completei o óleo" em Transporte; óleo de soja e azeite em Mercado; vacina em Saúde. 2.8.7 (27/11): núcleo 2.0.1 (o "Rapaz…" sempre com reticências e sem o nome logo depois, ok do JF em 25/11), igual ao Perfil. 2.8.6 (26/11, JF: "não é tão preto no branco: eu tenho dinheiro guardado em outras contas"): quando o mês não fecha, o "cabe?" olha também o que está nas contas acima dos pisos (dá, saindo do guardado; ou segura mesmo); "posso gastar 300?" e "dá pra gastar 300?" viram a pergunta do cabe. 2.8.5 (25/11, JF): "lembrando que eu parcelei" acha a compra nos lançamentos (mesmo com o chat apagado), pergunta parcelas, vencimento e juros (calcula quanto saiu e a taxa ao mês, avisa acima de 3%) e transforma em contas a pagar; "no Mercado Parcelado"/"no crediário" cai no crediário cadastrado. 2.8.4 (25/11, JF: "como o caos vai me lembrar que a 1ª parcela vence dia 30?"): parcelado fora do cartão (Mercado Parcelado, carnê, crediário) ele pergunta quando vence a 1ª parcela e cada parcela vira conta a pagar com lembrete; "comprei a geladeira, 2313…" com vírgula entende. 2.8.3 (25/11, JF): plano de saúde pelo nome (Unimed, Hapvida, Banescaixa…) em Saúde; seguro, plano funerário, carnê e crediário de loja em Contas ("carne" sem acento caía em Mercado); seguro do carro e da moto em Transporte. 2.8.2 (25/11, JF): o bordão é "Rapaz…" (reticências, nunca vírgula) e depois dele não vem o nome da pessoa, nem na fala da IA online. 2.8.1 (25/11, JF e a geladeira): compra paga em duas partes ("2313 no saldo e 3x de 87,70 no parcelado") vira dois lançamentos com o total certo; Mercado Parcelado e Mercado Crédito são jeito de pagar. 2.8.0 (25/11, JF): a compra reconhece o plano de outro mês, a meta e o "plano que se repete" com o mesmo nome (a geladeira ainda caía no "quanto foi em Moradia?"). 2.7.9 (24/11, JF): comprou o que estava nos planos do mês ("comprei minha geladeira") ele reconhece, comemora, propõe o teto do plano ou compara o valor dito com o teto, e ao confirmar marca o plano como feito. 2.7.8 (19/11, JF): o tipo do lugar decide a categoria mesmo sem marca conhecida (supermercado/mercadinho/atacadista → Mercado; droga…/…farma/manipulação → Saúde; ferragens/papelaria → Utilidades; o nome fica na descrição); Multishow, Rede Show, Multimarketing; "na droga X" é farmácia; Mercado Pago é jeito de pagar, não mercado; remédio manipulado ou controlado ganha o alerta. 2.7.7 (19/11, JF): 5 categorias novas (Roupas e calçados, Cuidados pessoais, Joias e acessórios, Presentes, Utilidades) com lojas e marcas (celular, roupa, relógio); farmácias pelo nome ("Droga Líder" não perde mais o "droga" como palavrão); distribuidora e adega em Mercado; modelo e GB do celular não viram valor; modo lista ("os próximos gastos são da feira" até "pronto", 3 h no máximo); imposto de renda vai pra IA com a conta passo a passo e o aviso de estimativa (antes caía em entradas do mês); o Sacoleiro conta roupa e joia. 2.7.6 (19/11, JF no posto): reconhece pelo nome os cuidados com o carro (GNV, troca de óleo, lavagem, lava-jato, pneu, mecânico, postos) em Transporte, refrigerantes (Coca-Cola, Guaraná, Fanta…) e redes de mercado, sorveteria, picolé e açaí, e as lojas (C&A, Renner, Riachuelo, Youcom, Marisa, Avenida, Americanas, Magalu, Casas Bahia…) em Compras; o Lançar e o comprovante usam o mesmo mapa quando não há histórico ou a IA não sabe. 2.7.5 (19/11, André): cartão mostra o que já está agendado em parcelas, mês a mês pela fatura que vence; "quanto vem na fatura de dezembro?" responde o mês certo; "o que tenho parcelado?" lista as compras e quanto falta; "quanto tenho de limite?" vai pro cartão (antes respondia o saldo). 2.7.4 (19/11, pergunta do André, amigo do JF): "quanto rende minha conta?" e "quanto rende 5000 a 100% do CDI?" ganham a estimativa pelo CDI (por mês e por dia útil, antes do imposto), sem mexer no saldo; "2 mil", "1,5 mil" e "3 mil e 500" deixam de virar R$ 2,00. 2.7.3 (19/11, JF): auxílio sem dizer qual ele pergunta (transporte, alimentação, refeição, moradia, saúde…) e o tipo vira a descrição; bônus de aniversário da empresa vai pra Férias / PLR / bônus (com dica de bônus); glossário 140 → 150 (freela, PLR, pensão alimentícia, pensão por morte, aposentadoria, saque-aniversário, Banco Pan, vale-transporte, VR e VA, auxílio-moradia). 2.7.2 (19/11, JF pela Dona Débora): entende entradas de 13º ("13º" e "parcela do 13" não viram R$ 13), FGTS (saque-aniversário), aposentadoria, pensão e INSS, auxílios e benefícios (Bolsa Família, vale transporte e alimentação, BPC) e férias/PLR, cada uma na fonte certa e com um conselho curto (13º, FGTS, férias); pensão paga vai pra Contas; o valor não entra mais na nota da entrada. 2.7.1 (18/11, Dona Débora): passando a lista do caderno, o gasto novo (valor + em quê) não vira mais resposta da pergunta anterior ("Pagou como?"/"Foi em quê?"): vale por si e ele avisa que o anterior ficou sem anotar; apagar e recomeçar também furam a pergunta; data "03/11" não vira valor; nome de farmácia (Drogasil, Raia…) é Saúde; "quero zerar tudo" leva ao Recomeçar. 2.7.0 (17/11, JF): carro e moto (comprar, trocar, vender) viram pesquisa guiada média com a Tabela FIPE de referência (novo ou usado, modelo, uso, pagamento, orçamento) e o custo de manter; "o carro mais caro do mundo" e outros recordes de preço ele responde brincando, sem gastar IA ("um Fusca 87"); 10 piadas novas com pergunta, pausa e virada ("seu boleto venceu? Eu tava torcendo pra ele"). 2.6.9 (17/11, JF): núcleo 2.0.0 com o bordão do criador ("Rapaz…", uma resposta a cada 4); bebida alcoólica: anota sempre, brinca de vez em quando, e se o mês pesar dá o conselho de graça ("se conselho fosse bom, ninguém dava, vendia"), lembrando dos Alcoólicos Anônimos quando passa muito. 2.6.8 (17/11, JF): filtros de escopo: imparcial em política e time; não prevê tempo nem jogo ("vidente eu não sou", mas prevê o mês); bicho silvestre é piada com IBAMA; droga ilícita: não compactua (anota se pedirem, sem preço nem lugar, e indica o CAPS AD); cigarro e vape: anota e lembra da saúde, sem pesquisar; brinquedo: anota e ajuda a juntar, sem pesquisar; quantidade absurda (100 kg) vira piada; "3 cervejas de 15" e "100 kg por 800" pegam o valor certo; plural de categoria vale. 2.6.7 (17/11, JF): viagem é só a passagem que cabe no orçamento (sem hotel nem roteiro) e depois o caminho das pedras; o humor muda o começo da ajuda (normal: implicadinha leve; ácido: zoa com os números do mês; 50+ no ácido: zoeira mais leve), mas ele nunca nega a ajuda; pesquisa média até 7 por dia. 2.6.6 (17/11, JF): pesquisa em 3 níveis: leve (conversa), média (preço rápido: ingresso, academia, custo médio, até 5 por dia) e pesada (tecnologia, eletrodoméstico, viagem, link de loja, 1 por dia); "o que você pode pesquisar?" explica; plano guiado de academia (de bairro ou rede, modalidade, bairro, horário, orçamento). 2.6.5 (17/11, JF): eletrodoméstico e impressora (comum, scanner, 3D) sempre passam pelo "vamos por partes" (o que precisa ter, uso, marca, voltagem, orçamento), mesmo com pedido detalhado; roupa e coisa pessoal não viram pesquisa nem com pedido (ele ajuda a anotar em Compras); móvel e eletrodoméstico comprados vão pra Moradia com um "investimento legal" e sem o aviso de conta do mês. 2.6.4 (17/11, JF): "IA de bolso, não balconista": compra comum (cama, mesa e banho, geladeira…) não vira pesquisa de loja, ele ajuda no que é de dinheiro e confere o preço/link que a pessoa trouxer (pesquisa só se pedir: "pesquisa pra mim", a pesada do dia); "compra o ingresso pra mim" → ele não compra, mas vê preço e se cabe; "o que comprar no shopping?" ganha resposta curta do guia; lazer com airsoft e tiro esportivo, e circo/parque/estádio viram gasto em Lazer; "banho" não vira mais "banco". 2.6.3 (17/11, JF): lazer entende beisebol, boliche, pista de patinação, patinação no gelo, kart, paintball e fliperama (plano de passeio e gasto em Lazer). 2.6.2 (17/11, JF): tecnologia ganha questionário de compatibilidade (memória RAM: notebook ou PC, DDR3/4/5, frequência, pentes; peça de PC: processador, placa-mãe, fonte; aparelho: uso, mínimo, novo ou usado); pesquisa de tecnologia e conferência de link são "pesadas": uma por dia, depois ele indica ChatGPT, Gemini, Copilot, Claude, DeepSeek ou Grok sem deixar a pessoa na mão; link de loja no Chat vira "confere se o preço faz sentido". 2.6.1 (17/11, JF): preço de tecnologia (notebook, celular, memória RAM, placa de vídeo, vender usado, "vale a pena comprar?") vai pra IA pesquisar com o Cara do TI; lazer ganhou teatro, peça, museu, stand-up, musical, circo, jogo de futebol, "o mais próximo" e "tem algum bom?" (plano de passeio, que pergunta a cidade); corrigidas rotas erradas (notebook virava conta de luz, placa de vídeo virava Detran, "teatro mais próximo" virava maior gasto). 2.6.0 (17/11, JF): 65 avatares: Estudante (faculdade, curso, FIES), Cinéfilo (lazer, cinema, show), Cara do TI (computador, celular, peça), Feirante (mercado e feira) e Salva-Vidas (aperto e dívida); o Faz-Tudo ganhou furadeira e chave inglesa nova e cuida também de luz e energia de casa. O tema da conversa escolhe o profissional. 2.5.9 (17/11, JF): 5 avatares novos (60): Farmacêutico (saúde sua ou do pet pesando), Faz-Tudo (mecânico, eletricista, encanador, conserto), Sacoleiro (compra demais no mês, com fala própria), Sortudo (loteria) e Colega de Trabalho (trabalho, piso); sem resposta, texto longo e IA dormindo chamam o Recalculando (GPS). 2.5.8 (17/11, JF): texto longo demais (mais de 60 palavras ou 400 letras) não vai pra IA: ele pede pra resumir, com bom humor, e oferece palpites do que achou no texto. 2.5.7 (17/11, JF num pet center): categorias Pet e Apostas; aposta alta ganha um "bora maneirar?" sem sermão; remédio do bicho e farmácia que sobem ganham um "tá tudo bem?"; glossário de banco (conta corrente, linha de crédito, chave Pix, como fazer Pix, como funciona o cartão), apostas e conta PJ (130 → 140). 2.5.6 (17/11, JF): apaga lançamento pela conversa ("apaga a entrada que lancei errado", "apaga o gasto de 50", "exclui o mercado"): ele acha, mostra qual é e só apaga depois do Confirmar. 2.5.5 (17/11, JF e Dona Débora): "como faço pra investir?" ganha resposta de verdade (reserva, prazo, renda fixa e onde anota no app), e quando a IA online falha ele diz que está "acordando" e ensina a reiniciar e perguntar de novo. 2.5.4 (17/11, JF): no Papo livre ele conversa, mas pergunta de pesquisa geral sem dinheiro (filme em cartaz, time de futebol, capital de país) não vai pra IA: ele indica ChatGPT, Gemini, Copilot ou Claude ("sou uma IA de bolso"). 2.5.3 (17/11, JF): ele pergunta como a pessoa quer ser chamada (Dona, Seu, Senhora, Senhor, o nome ou o que ela inventar) e chama assim. 2.5.2 (17/11, ok do JF): núcleo 1.9.0, o jeito de tratar acompanha a idade (de criança a 60+), cada casa com o seu motor. 2.5.1 (17/11, JF): "comi fora mas pagaram pra mim" vira dia sem gasto e ele aprende a rotina (amigos, família); vaquinha anota só a sua parte; jeitos de poupar (50/30/20, pague-se primeiro, 52 semanas, envelopes; 3 cofrinhos pra criança); tom pra 50 a 59 (maduro, jovial) e 60+ (calmo e claro). 2.5.0 (17/11, JF): pergunta de custo ("em média quanto custa", "hotel ou pousada?") vai curta pra IA e termina perguntando se é plano (vira meta); "tô gastando demais com cafezinho" e "almoçando muito fora" olham os gastos de verdade; glossário de trânsito e hospedagem. 2.4.9 (17/11, JF e Anne): foco da conversa. No "Só finanças" (padrão), pergunta sem nada de dinheiro não vai pra IA: ele responde amigável e volta pro bolso; desabafo ganha acolhimento e o CVV. "Papo livre" em Ajustes. 2.4.8 (17/11, JF): entende as fezinhas (Mega-Sena, Quina, Lotofácil, raspadinha, bolão, Mega da Virada): anota em Lazer, mostra a chance de verdade e o total do mês; prêmio e sorteio vão pra IA. 2.4.7 (17/11, ideias do JF): plantão vira extra e lembra de descansar, piso de profissão (pesquisa), salário mínimo 2026, PIB, mesada, mais 5 moedas e foto com legenda virando lançamento. 2.4.6 (17/11): km por litro, aviso de mecânico, kWh e glossário de combustível. 2.4.5 (17/11, JF): cada plano guiado diz o seu assunto (plano_pet, plano_moradia, plano_viagem, plano_transporte…) pro avatar certo aparecer. 2.4.4 2.4.4 (17/11, ideia do JF): combustível: preço e rumo da gasolina e do petróleo vão pra IA pesquisar (ANP, Petrobras, petróleo, dólar), "paguei 6,29 no litro, tá caro?" compara com a média, e "etanol 4,10 gasolina 6,20" ele calcula sozinho (regra dos 70%). 2.4.3 2.4.3 (17/11, ideia do JF): frase do dia de manhã (pensadores, investidores, ditados), e no Chat "me motiva", "me conta um ditado", "me conta uma curiosidade". 2.4.2 2.4.2 (17/11, JF: "qual melhor shopping pra curtir um cinema?" respondia gasto em Compras): pergunta de recomendação (qual o melhor, custo-benefício, me recomenda, onde é mais barato) vai pra IA pesquisar; nome de categoria só vira "quanto gastei" em pergunta curta ou que fala de gasto. 2.4.1 2.4.1 (17/11, JF): avatar próprio pra tangente (Distraído), pergunta de amigo (Curioso), formiguinha e pesquisa; o tutorial tem o Guia Turístico. 2.4.0 2.4.0 (16/11, ok do JF): núcleo 1.8.0, a cabeça meio TDAH (tangente que volta pro foco) virou parte de quem ele é, nos dois projetos. 2.3.9 2.3.9 (16/11, testes do JF no cinema): plano de passeio (cinema, show, rolê) que diz se cabe no mês; pesquisa pedida com todas as letras, preço de ingresso ou pedido detalhado vão direto pra IA, sem questionário; pedido novo no meio do questionário não vira resposta; "conferir o saldo" junta por banco. 2.3.8 2.3.8 (16/11, pedido do JF): efeito formiguinha (aviso a cada 10 gastinhos de até R$ 30 e "quais meus gastinhos?"), pergunta curiosa depois do gasto ("valeu a pena?", lembra os impulsos do mês) e tangentes de TDAH sem internet (curiosidade de dinheiro num 2º balão). 2.3.7 2.3.7 (16/11, ok do JF): 2 balões (a cutucada ou um "ah, e…" vem num 2º balão), a emoção do momento vai pro tom da IA, núcleo 1.7.0; dar baixa pela conversa (fatura paga, amigo que pagou, conta fixa paga); foto de comprovante pergunta como pagou. 2.3.6 2.3.6 (16/11, revisão do Gemini conferida): corretor não troca mais gosto/gato/mesa/maio/parar/home; o Ácido não some depois de umas falas (gerador); nome não entra no silêncio nem põe banco em minúscula; maluco/doido como adjetivo não é apelido; VP, UC, jades e fragmentos; jogo vai pra Jogos; C6 não vira R$ 6; limite investido com parênteses; humor certo na IA. 2.3.5 2.3.5 (16/11): planos guiados também pra pet, moradia (aluguel), transporte (gasolina) e economizar, com o aviso de privacidade antes de pedir bairro; a lixeira do Chat limpa também a memória curta dele. 2.3.4 2.3.4 (16/11): a pesquisa de compra e viagem começa com um questionário sem IA (de onde, quando, quantos, o que pesquisar, região, orçamento; ou detalhes, uso, marca, prazo, orçamento), uma pergunta por vez com Pular. 2.3.3 2.3.3 (16/11): pesquisa de compra e viagem: pede o orçamento e a IA online compara 2 a 4 sites, orientando (não entrega a resposta pronta). 2.3.2 2.3.2 (16/11): núcleo 1.6.0 (ok do JF): marcos da vida na Carteira, entre eles o cérebro online (IA na nuvem, 13/11). 2.3.1 2.3.1 (16/11): chama a pessoa pelo nome (uma resposta sim, outra não); Ácido de verdade (cutucada no fim, 6 em 10), e com o criador sempre; a IA online também chama pelo nome ({nome}, trocado no aparelho). 2.3.0 2.3.0 (16/11): "qual a cotação?" depois de falar de Robux segue no jogo (não vira Ibovespa); dólar sem dado vai pra IA online, sem "Fiz as contas". 2.2.9 2.2.9 (15/11): "vou receber 500 dia 20" vira entrada prevista; aviso de saldo abaixo do saudável (R$ 100) nas contas sem piso. 2.2.8 2.2.8 (15/11): categoria Jogos (Robux, skins…) com dica de gift card × crédito, e o avatar Gamer pras moedas de jogo. 2.2.7 2.2.7 (15/11): entende moedas de jogo (Robux, V-Bucks, Diamantes, VP…): qual é a moeda, onde comprar, preço por 100 de um pacote e dica contra golpe; preço de hoje vai pra IA online. 2.2.6 2.2.6 (15/11): pergunta fora do papel (esporte, horóscopo, receita…) ele responde sem chamar a IA e manda pro Google. 2.2.5 2.2.5 (15/11): conversa de filme, série, jogo, time… (sem falar do próprio dinheiro) vai pra IA online, e não cai em orçamento. 2.2.4 2.2.4 (15/11): papo pessoal ("como você se sente?", "o que acha da sua evolução?") vai pra IA online, e "internet" numa pergunta dessas não vira gasto em Contas. 2.2.3 2.2.3 (15/11): fato da semana (no lugar do troféu da ofensiva) e sugestão de orçamento quando uma categoria pesa. 2.2.2 2.2.2 (15/11): núcleo 1.5.0 (jeito de reagir; a emoção que manda segura mais no rosto). 2.2.1 2.2.1 (15/11): entende "oii", "oie" e "eaii" como oi. 2.2.0 2.2.0 (15/11): atualizou o saldo e não bate com o anotado, ele avisa (gasto ou entrada sem anotar). 2.1.9 2.1.9 (14/11): média de segurança dos bancos, quando estoura, sugestão de transferência, "posso comprar pelo banco X?". 2.1.8 2.1.8 (14/11): piso de segurança por banco, folga, dividir salário entre bancos, comparar salário/aumento, extras com descrição. 2.1.7 2.1.7 (14/11): hora não vira valor, dia da semana, corrigir data do último gasto, gasto sem "gastei" (só com o jeito de pagar), "não" cancela, pergunta em quê. 2.1.6 2.1.6 (14/11): cutucão em escada (brinca, cansa, se estressa) e categorias de lanche. 2.1.5 2.1.5 (14/11): sem "bem-vindo de volta" na abertura (Anne). 2.1.4 (14/11): entende apelido de amigo (corno, vagabundo) e xingamento junto com pergunta. 2.1.3 2.1.3 (13/11): rostinho de volta no balão, combinando com o avatar. 2.1.2: benefícios, bolsas, matemática

export const MOODS = Object.freeze({ suave: 'Suave', normal: 'Normal', acido: 'Ácido' });
export const DEFAULT_MOOD = 'suave';
export { SUGESTOES, ROSTO };
export { IDENTIDADE, resumoIdentidade } from './identidade.js';

// Prioridade: só uma fala por reação, a mais importante (para não virar spam).
const PRIORIDADE = {
  categoria_estourada: 50, compromisso_atrasado: 49, conta_negativa: 48, abaixo_do_piso: 48, perto_do_piso: 41, piso_geral_estourado: 47, piso_geral_perto: 42, cartao_limite: 47, credito_vai_estourar: 43, credito_pesado: 29, mes_negativo: 46, cartao_vence: 45, compromisso_vence: 44,
  orcamento_80: 40, mes_verde: 35, plano_do_mes: 25, conta_de_outro: 24, confira_banco: 9, auditor_assinatura: 9, meta_ritmo: 6,
  ritmo_alto: 30, semana_menos: 12, semana_mais: 13, categoria_pesando: 11, saldo_baixo: 14, saldo_sem_gasto: 35, saldo_sem_entrada: 33, ofensiva_marco: 28, racha_cadastrada: 27, a_receber: 22, sem_conta: 10, delivery_repetido: 20, formiguinha: 19, dica_loja: 11, rotina: 12, recado_dia: 13, cartao_recusado: 26, frase_do_dia: 6, entrada_cadastrada: 15, gasto_cadastrado: 10, sem_registro: 8, boas_vindas: 5,
};
// Dias especiais (núcleo): todos com a mesma prioridade (logo acima das boas-vindas) e uma vez por dia
for (const { id } of NUCLEO.dias.especiais) PRIORIDADE[`dia_${id}`] = 7;
// Cooldown por tipo (ms). Alertas de orçamento e conta não têm: são úteis.
const COOLDOWN = {
  gasto_cadastrado: 3 * 60_000,
  entrada_cadastrada: 60_000,
  delivery_repetido: 12 * 3_600_000,
  formiguinha: 20 * 3_600_000, // efeito formiguinha (16/11): no máximo 1 vez por dia
  frase_do_dia: 20 * 3_600_000, // frase do dia (17/11): 1 vez por dia, de manhã
  ritmo_alto: 24 * 3_600_000,
  sem_registro: 24 * 3_600_000,
  mes_negativo: 12 * 3_600_000,
  boas_vindas: 6 * 3_600_000,
  ...Object.fromEntries(NUCLEO.dias.especiais.map(({ id }) => [`dia_${id}`, 20 * 3_600_000])),
  plano_do_mes: 24 * 3_600_000,
  conta_de_outro: 3 * 24 * 3_600_000, // 2.8.6: "já pagaram a psicóloga?" no máximo a cada 3 dias
  cartao_limite: 12 * 3_600_000,
  cartao_vence: 12 * 3_600_000,
  confira_banco: 3 * 24 * 3_600_000,
  meta_ritmo: 2 * 24 * 3_600_000, // a cada 2 dias, no máximo
  recado_dia: 20 * 3_600_000, // 3.1.6: recado do dia, 1 vez por dia na abertura
  rotina: 20 * 3_600_000, // 3.2.8: aviso de rotina (dia da feira, "como foi?"), no máximo 1 vez por dia
  dica_loja: 2 * 24 * 3_600_000, // 3.2.4: dica do cartão/clube da loja, no máximo a cada 2 dias (pra não virar propaganda)
  auditor_assinatura: 7 * 24 * 3_600_000, // uma vez na semana do começo do mês
  a_receber: 24 * 3_600_000,
  sem_conta: 3 * 24 * 3_600_000, // 3.4.7: lançamento sem banco, no máximo a cada 3 dias
  semana_menos: 7 * 24 * 3_600_000,
  categoria_pesando: 3 * 24 * 3_600_000,
  saldo_baixo: 2 * 24 * 3_600_000, // saldo saudável (15/11): a cada 2 dias, no máximo // sugestão de orçamento: a cada 3 dias, no máximo // fato da semana (15/11): no máximo 1 vez por semana
  semana_mais: 7 * 24 * 3_600_000,
};
const RADAR_COOLDOWN = 6 * 3_600_000;
const PACIENCIA_ZERA = 30 * 60_000; // xingamento de mais de meia hora atrás não conta pra escalada
const SILENCIO_MS = 3 * 60_000; // quanto tempo ele fica quietinho depois da última resposta
const LIMITES_INTERVALO = 6 * 60 * 60 * 1000; // "1 vez por conversa ou assunto" (núcleo 1.4.0)
const ALERTAS = new Set(['cartao_limite', 'credito_vai_estourar', 'credito_pesado', 'cartao_vence', 'categoria_estourada', 'orcamento_80', 'delivery_repetido', 'formiguinha', 'ritmo_alto', 'mes_negativo', 'conta_negativa', 'abaixo_do_piso', 'perto_do_piso', 'piso_geral_estourado', 'piso_geral_perto', 'compromisso_vence', 'compromisso_atrasado', 'a_receber']);

export function memoriaInicial(now = Date.now()) {
  return { versao: CAOS_VERSAO, gerador: {}, emocoes: emocoesIniciais(now), lastAt: {}, lastMonthClosed: null, rosto: memoriaRostoInicial(), rostoUltimo: null, conversa: null };
}

function normalizarMem(m, now) {
  const base = memoriaInicial(now);
  if (!m || typeof m !== 'object') return base;
  return { ...base, ...m, gerador: m.gerador || {}, lastAt: m.lastAt || {}, emocoes: m.emocoes || base.emocoes, rosto: m.rosto || base.rosto };
}

const NOMES_DO_CRIADOR = new Set(['joao fernando', 'jf', 'tgp', 'jf77', 'tgp77']);
/**
 * Criador só com a conta confirmada pelo servidor (achado do Code, 12/11; foi o bug "Nick Protegido" do Perfil 1.9.5):
 * qualquer um podia digitar "JF" no primeiro acesso e virar criador. O selo vem do login (lista no servidor).
 */
export function ehCriador(perfil) {
  return !!perfil && perfil.seloCriador === true;
}

/** Só o nome parece o do criador (sem conta): ele trata como qualquer pessoa, no máximo brinca. */
export function pareceCriador(perfil) {
  const n = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  return !!perfil && [perfil.apelido, perfil.nome].some(x => NOMES_DO_CRIADOR.has(n(x)));
}

/**
 * Dia especial (núcleo único, 12/11): o calendário é o mesmo do Perfil (NUCLEO.dias); as falas são as da Carteira.
 * Prioridade do núcleo: aniversários, depois as datas especiais. Devolve o id (ex.: 'sexta13') ou null.
 */
export function diaEspecial(iso) {
  const d = new Date(`${iso}T12:00:00`);
  const md = iso.slice(5);
  const dt = NUCLEO.datas;
  const regras = [
    ['aniversarioCaos', md === dt.meuAniversario],
    ['aniversarioCriador', md === dt.aniversarioDoCriador],
    ['aniversarioCarteira', md === dt.aniversarioDaCarteira],
    ['aniversarioPerfil', md === dt.aniversarioDoPerfil],
    ['sexta13', d.getDay() === 5 && d.getDate() === 13],
    ['natal', md === '12-24' || md === '12-25'],
    ['anoNovo', md === '12-31' || md === '01-01'],
    ['halloween', md === '10-31'],
    ['criancas', md === '10-12'],
    ['namorados', md === '06-12'],
  ];
  return regras.find(([, sim]) => sim)?.[0] ?? null;
}

function periodo(h) {
  return h < 5 ? 'madrugada' : h < 12 ? 'manha' : h < 18 ? 'tarde' : 'noite';
}

/** Etiquetas de contexto para o gerador (hora, dia, humor, emoção, quem é a pessoa). */
/**
 * Humor que vai pra IA online (revisão do Gemini, 16/11): a 2ª lei vale lá também. Formal e criança nunca recebem o
 * Ácido; com o criador (selo da conta) é sempre Ácido, como no cérebro do celular.
 */
// respostas de número que podem ganhar o 2º balão de amigo ("ah, e…")
const EMENDA = new Set(['gasto_total', 'maior_gasto', 'saldo', 'orcamento', 'previsao', 'cabe', 'entradas', 'media', 'comparar', 'alertas']);
// tangente de TDAH (JF, 16/11): só em papo leve e consulta tranquila, nunca em alerta, proposta ou pergunta aberta
const TANGENTE = new Set([...EMENDA, 'saudacao', 'agradecimento', 'elogio', 'como_esta', 'dica', 'glossario', 'identidade', 'formiguinha']);
const TANGENTE_INTERVALO = 30 * 60_000;
const TANGENTE_CHANCE = 0.15;

/** 2.3.3 (JF, 17/11: "deixa a pessoa escolher como quer ser chamada"): o jeito escolhido (Dona Ana, Senhor, Mestre
 * Supremo do Universo…) ou, sem escolha, o apelido. */
export function comoChamar(perfil) {
  return perfil?.chamarDe || perfil?.apelido || null;
}

export function humorParaIA(mood, perfil, now = Date.now()) {
  if (perfil?.tratamento === 'formal') return 'suave';
  const idade = idadeDe(perfil?.aniversario, toISODate(new Date(now)));
  if (idade != null && faixaEtaria(idade) === 'crianca') return mood === 'acido' ? 'normal' : (mood || 'suave');
  if (ehCriador(perfil)) return 'acido';
  return mood || 'suave';
}

export function contexto({ humor, emocao, now = Date.now(), perfil }) {
  const d = new Date(now);
  const tags = new Set([`humor_${humor}`, `emo_${emocao}`, `periodo_${periodo(d.getHours())}`]);
  if (perfil?.apelido) tags.add('temNome');
  // o JF é reconhecido como criador (João Fernando, JF, TGP, JF77, TGP77), comparando sem acento e em minúsculas
  if (ehCriador(perfil)) {
    tags.add('criador');
    // o JF pediu (06/11): com ele o C.A.O.S. é ácido como no Perfil, em qualquer humor
    tags.add('humor_acido');
  }
  if (perfil?.tratamento === 'formal') {
    tags.add('tratamento_formal');
    tags.delete('humor_acido'); // formal: sem zoeira
  }
  // Idade (06/11): a faixa vira balde de contexto. Criança nunca recebe zoeira (2ª lei, com cuidado redobrado).
  const hoje = toISODate(d);
  const idade = idadeDe(perfil?.aniversario, hoje);
  if (idade != null) {
    const faixa = faixaEtaria(idade);
    tags.add(`idade_${faixa}`);
    if (faixa === 'crianca') tags.delete('humor_acido');
  }
  if (ehAniversario(perfil?.aniversario, hoje)) tags.add('aniversario');
  if (d.getDay() === 0 || d.getDay() === 6) tags.add('fimDeSemana');
  const dia = d.getDate();
  const total = daysInMonth(toISODate(d).slice(0, 7));
  if (dia <= 5) tags.add('inicioDoMes');
  if (dia >= total - 4) tags.add('fimDoMes');
  // misturas contam como as emoções de base para escolher pedaços
  if (emocao === 'protetor' || emocao === 'tenso') tags.add('emo_preocupacao');
  if (emocao === 'radiante') tags.add('emo_orgulho');
  return tags;
}

function varsDoEvento(ev) {
  const r = v => (v != null ? formatBRL(v) : null);
  const fonte = ev.sourceId ? INCOME_SOURCES.find(s => s.id === ev.sourceId)?.name : null;
  return {
    categoria: ev.categoryName, valor: r(ev.amountCents ?? ev.valorCents), fonte, pct: ev.pct, resta: r(ev.leftCents),
    passou: r(ev.overCents), qtd: ev.count, dias: ev.days, total: r(ev.totalCents),
    mes: ev.monthName ? ev.monthName[0].toUpperCase() + ev.monthName.slice(1) : null,
    economia: r(ev.savedCents), previsto: r(ev.projectedCents), porDia: r(ev.perDayCents),
    orcamento: r(ev.budgetCents), entradas: r(ev.incomeCents), gastos: r(ev.totalCents),
    ano: r(ev.anoCents), quem: ev.quem, conta: ev.accountName ?? ev.nome, saldo: r(ev.balanceCents), piso: r(ev.pisoCents), dia: ev.dia, meta: ev.metaNome, dica: ev.dica,
    // 3.1.5: "8 dias" / "1 dia" e a estimativa com multa e juros de atraso
    atraso: ev.type === 'compromisso_atrasado' && ev.days > 0 ? `${ev.days} ${ev.days === 1 ? 'dia' : 'dias'}` : null,
    ...(ev.type === 'compromisso_atrasado' ? { total: r(ev.comAtrasoCents) } : {}),
    // 3.1.7: até quando o limite do crédito precisa durar
    ateQuando: ev.type === 'credito_vai_estourar' ? (ev.salario ? 'antes do próximo salário' : 'antes do fim do mês') : null,
    quando: ev.type === 'compromisso_vence' || ev.type === 'cartao_vence'
      ? (ev.days === 0 ? 'hoje' : ev.days === 1 ? 'amanhã' : `em ${ev.days} dias (dia ${ev.dia})`) : null,
  };
}

function montar(gatilho, vars, { humor, emocao, mem, now, rng, perfil, extras = [] }) {
  const todas = { nome: comoChamar(perfil), ...vars };
  const tags = contexto({ humor, emocao, now, perfil });
  // 4.1.1 (JF, 19/12: "integrar aos motores de fala e memória pra ele não ficar se repetindo"): a resposta pode mandar
  // o contexto dela (fase do mês, situação, tipo de gasto), e o gerador escolhe a frase do balde certo
  for (const x of extras) tags.add(x);
  // 3.1.8 (JF, 07/12: "o C.A.O.S. foi feito pra zoar; a diferença é a intensidade. A 2ª lei é não ofender de graça,
  // não 'piada só no Ácido'"): a piada leve de amigo ("ganhou na loteria e não me contou?") sai em todo humor, mais
  // ou menos vezes: Suave de vez em quando, Normal mais, Ácido (e o criador) sempre que couber, junto com a zoeira
  // pesada do balde humor_acido. Tratamento formal fica sem; criança leva só a leve, no ritmo do Suave.
  // (o sorteio só acontece quando a fala tem esse balde, pra não mexer no resto)
  const temLeve = Object.values(GERADORES[gatilho] || {}).some(b => b && typeof b === 'object' && !Array.isArray(b) && b.zoeira_leve);
  if (temLeve && !tags.has('tratamento_formal') && rng() < (tags.has('humor_acido') ? 0.5 : humor === 'normal' ? 0.6 : 0.3)) tags.add('zoeira_leve'); // 3.1.9: no Ácido a leve divide espaço com a pesada (metade das vezes), pra a pesada pesar mais
  const ctx = { tags, vetadas: new Set(mem?.vetadas || []), vars: Object.fromEntries(Object.entries(todas).filter(([, v]) => v != null)) };
  const { texto, memoria } = gerarFala(GERADORES, gatilho, ctx, mem.gerador, { rng });
  return { texto, gerador: memoria };
}

function rostoDe(emocao) {
  return ROSTO[emocao] || ROSTO.calmo;
}

// Momentos fortes: o rosto vai direto, sem a escada (como no Perfil)
const ROSTO_LIVRE = new Set(['mes_verde', 'categoria_estourada', 'conta_negativa', 'piada', 'entrada_cadastrada']);

/** Rosto animado (sistema do Perfil) para o momento; devolve a memória nova. */
function rostoPara(mem, { emocao, evento, humor, now, rng, direto = false, texto = null, alerta = false }) {
  const { rosto, memoria } = escolherRosto({
    emocao, evento, humor, rng, intensidade: intensidade(mem.emocoes, emocao, now), texto, alerta,
    // reação direta a algo que a pessoa falou: rosto na hora; mudança de humor espontânea: pela escada
    memoria: mem.rosto, livre: direto || ROSTO_LIVRE.has(evento),
  });
  return { rosto, mem: { ...mem, rosto: memoria, rostoUltimo: rosto } };
}

/**
 * Reage a eventos do motor (gasto cadastrado, alertas, boas-vindas…).
 * @returns {{ fala: null | { texto, evento, alerta, emocao, rosto }, memoria }}
 */
function reagirBruto(eventos, { mood = DEFAULT_MOOD, memory, now = Date.now(), rng = Math.random, perfil = null } = {}) {
  const humor = MOODS[mood] ? mood : DEFAULT_MOOD;
  let mem = normalizarMem(memory, now);
  const evs = congelar(eventos || []);

  // Todo evento mexe nas emoções (mesmo os que não viram fala)
  let emocoes = mem.emocoes;
  for (const ev of evs) emocoes = sentir(emocoes, ev.type, now);
  mem = { ...mem, emocoes };

  const candidatos = evs
    .filter(ev => GERADORES[ev.type])
    .filter(ev => !(ev.type === 'mes_verde' && mem.lastMonthClosed === ev.month))
    .filter(ev => {
      // alerta vindo do radar (ao abrir o app) não se repete toda hora: no máximo 1 vez a cada 6 h
      const chave = ev.radar ? `radar:${ev.type}` : ev.type;
      const cd = ev.radar ? Math.max(COOLDOWN[ev.type] || 0, RADAR_COOLDOWN) : COOLDOWN[ev.type];
      const last = mem.lastAt[chave];
      return !cd || last == null || now - last >= cd;
    })
    .sort((a, b) => (PRIORIDADE[b.type] || 0) - (PRIORIDADE[a.type] || 0));

  if (!candidatos.length) return { fala: null, memoria: mem };
  const ev = candidatos[0];
  const est = emocaoEstavel(mem.emocoes, humor, now, mem.estab);
  mem = { ...mem, estab: est.estab };
  const emocao = est.emocao;
  const { texto, gerador } = montar(ev.type, varsDoEvento(ev), { humor, emocao, mem, now, rng, perfil });
  if (!texto) return { fala: null, memoria: mem };
  const r = rostoPara(mem, { emocao, evento: ev.type, humor, now, rng, texto, alerta: ALERTAS.has(ev.type) });
  const memoria = {
    ...r.mem, gerador,
    lastAt: { ...mem.lastAt, [ev.radar ? `radar:${ev.type}` : ev.type]: now },
    lastMonthClosed: ev.type === 'mes_verde' ? ev.month : mem.lastMonthClosed,
  };
  // 3.2.5 (JF, 07/12): a dica de economia da loja sai com o avatar Economista (o app usa fala.avatar no lugar do evento)
  return { fala: { texto, evento: ev.type, alerta: ALERTAS.has(ev.type), emocao, rosto: r.rosto, ...(ev.type === 'dica_loja' ? { avatar: ev.assunto || 'plano_economizar' } : {}) /* 3.4.0: posto → Frentista */ }, memoria };
}

const EVENTO_DA_INTENCAO = { elogio: 'elogio', xingamento: 'xingamento', desabafo: 'pergunta', agradecimento: 'agradecimento', piada: 'piada', identidade: 'carinho_conversa', apelido: 'carinho_conversa', nao_entendi: 'nao_entendi' };

/**
 * Conversa: responde a uma mensagem da pessoa com os números do motor.
 * @returns {{ fala: { texto, emocao, rosto, sugestoes, acao?, entendeu }, memoria }}
 */
function conversarBruto(texto, dados, { mood = DEFAULT_MOOD, memory, now = Date.now(), rng = Math.random, today, perfil = null } = {}) {
  const humor = MOODS[mood] ? mood : DEFAULT_MOOD;
  let mem = normalizarMem(memory, now);
  const d = congelar(dados);
  let intencao = entender(texto, { ...d, anterior: mem.conversa || null, today: today || toISODate(new Date(now)) }); // 2.8.7: a data da notificação sem ano
  // 2.3.5.12 (JF): modo lista ("os próximos gastos são da feira"): por até 3 horas, todo gasto vai pra mesma categoria
  const fixa = mem.categoriaFixa && now < mem.categoriaFixa.ate ? mem.categoriaFixa : null;
  if (intencao.intent === 'categoria_fixa') mem = { ...mem, categoriaFixa: { id: intencao.categoria.id, nome: intencao.categoria.name, ate: now + 3 * 3600_000 } };
  else if (intencao.intent === 'categoria_fixa_fim') { intencao = { ...intencao, tinhaFixa: fixa?.nome || null }; mem = { ...mem, categoriaFixa: null }; }
  else if (fixa && intencao.intent === 'registrar_gasto') {
    const c = (d.categories || []).find(x => x.id === fixa.id);
    if (c) intencao = { ...intencao, categoria: c, palpite: false };
  }
  // 2.3.4.6 (JF): link de loja no Chat = conferir se o preço faz sentido (a URL vem do texto original)
  const urlMandada = String(texto || '').match(/https?:\/\/[^\s<>"']{4,300}/);
  if (urlMandada && !(mem.aguardando && now - (mem.aguardando.em || 0) < 15 * 60_000)) intencao = { ...intencao, intent: 'conferir_link', url: urlMandada[0], palpite: false };
  // Paciência (JF, 13/11 à noite): xingou o C.A.O.S.? Ele escala aos poucos: calmo → firme → "vai pescar, filho" →
  // última resposta e fica quietinho uns minutos. Quando a pessoa volta, ele pergunta se passou a raiva.
  // Pedido de desculpa encerra na hora. No humor Suave a escalada é séria, sem zoeira (2ª lei).
  const pac = { n: 0, em: 0, silencioAte: 0, emburrou: false, ...(mem.paciencia || {}) };
  const txp = String(texto).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const desculpa = /\b(desculpa|desculpe|foi mal|perdao|me perdoa|sorry|nao foi por mal)\b/.test(txp);
  let assunto = null; // o que manda no avatar e no balde de fala (xingamento_2, silencio…)
  let passouRaiva = false;
  if (pac.n && now - pac.em > PACIENCIA_ZERA && !pac.emburrou) { pac.n = 0; }
  if (desculpa && (pac.n || pac.emburrou)) {
    intencao = { ...intencao, intent: 'xingamento', palpite: false };
    assunto = 'desculpa_aceita';
    Object.assign(pac, { n: 0, silencioAte: 0, emburrou: false });
  } else if (intencao.intent === 'xingamento') {
    pac.n += 1; pac.em = now;
    const forte = humor !== 'suave';
    if (pac.emburrou || pac.n >= 5) {
      assunto = forte ? 'xingamento_fim_forte' : 'xingamento_fim';
      Object.assign(pac, { silencioAte: now + SILENCIO_MS, emburrou: true });
    } else if (pac.n === 4) assunto = forte ? 'xingamento_3_forte' : 'xingamento_3';
    else if (pac.n >= 2) assunto = 'xingamento_2';
  } else if (intencao.xingouJunto && !pac.emburrou) {
    pac.n += 1; pac.em = now; // xingou junto com a pergunta: responde, mas a paciência conta
  } else if (pac.emburrou && now < pac.silencioAte) {
    intencao = { ...intencao, intent: 'xingamento', palpite: false };
    assunto = 'silencio';
  } else if (pac.emburrou) {
    passouRaiva = true;
    Object.assign(pac, { n: 0, silencioAte: 0, emburrou: false });
  }
  mem = { ...mem, paciencia: pac };
  // Esperando um valor (12/11): perguntou "quanto foi?" e a pessoa respondeu só o número
  let espera = mem.aguardando && now - (mem.aguardando.em || 0) < 15 * 60_000 ? mem.aguardando : null;
  // "esqueci de lançar" (12/11, achado do GPT): a resposta seguinte completa o rascunho, sem perguntar tudo de novo.
  // Pergunta ou pedido diferente não completa nada (o rascunho só cai fora).
  const tx = String(texto).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  // "Não" sozinho também cancela (JF, 14/11: respondeu "Não" ao "Pagou como?" e caiu na IA)
  const cancela = /^(cancela|cancelar|deixa|deixa pra (la|depois)|esquece|nao quero|depois)\b/.test(tx) || /^(nao|n|nada|nenhum)[.!]*$/.test(tx);
  // 2.3.5.5 (Dona Débora, 18/11: passando a lista do caderno, "depois de uns 6 ou 8 ele não entendeu mais"): ela não
  // respondia o "Pagou como?"/"Foi em quê?" e mandava o próximo gasto, que virava resposta da pergunta velha (valor
  // trocado, categoria errada). Gasto novo completo (valor + em quê) ou outro pedido (apagar, recomeçar) vale por si.
  const pedidoNovo = ['apagar_lancamento', 'recomecar', 'corrigir_valor'].includes(intencao.intent);
  const gastoNovo = intencao.intent === 'registrar_gasto' && intencao.valor && intencao.categoria
    // 3.0.9.2 (bateria do Pix, 17/12): com o "foi com o quê?" aberto, "gastei 100 em X no pix" é gasto novo, mesmo sem categoria
    || (espera?.tipo === 'desc_gasto' && intencao.intent === 'registrar_gasto' && intencao.valor && /^(gastei|paguei|comprei|fiz|mandei|transferi|enviei|passei|pix)\b/.test(tx));
  // 3.1.2 (07/12, teste do Wally): com o "crédito ou débito?" aberto, "onde está meu dinheiro?" virou resposta
  // ("dinheiro" = pagou em dinheiro). Pergunta nova de consulta (saldo, mês, distribuição…) vale por si.
  const consultaNova = !['nao_entendi', 'cartao', 'registrar_gasto', 'gasto_sem_valor', 'cabe', 'saudacao'].includes(intencao.intent)
    && (/\?/.test(tx) || intencao.intent === 'distribuicao'); // 3.1.4: sem "?", só o "onde está meu dinheiro" ("prende o limite todo" é resposta, não consulta de orçamento)
  const largou = espera && ['esqueci', 'valor_gasto', 'desc_gasto', 'transf_origem', 'conta_entrada', 'acertar_contas', 'agendado', 'pagamento', 'auxilio', 'venc_parcela', 'parcelas_de', 'juros_parcela', 'km_oleo', 'pontos_valor', 'refazer', 'venc_cartao', 'produto_print'].includes(espera.tipo) && (pedidoNovo || gastoNovo || consultaNova) && !cancela;
  const espera0 = espera;
  if (largou) espera = null;
  if (espera?.tipo === 'valor_gasto' && intencao.valor && String(texto).trim().split(/\s+/).length <= 5
    && ['nao_entendi', 'registrar_gasto', 'gasto_sem_valor', 'cabe'].includes(intencao.intent)) {
    intencao = { ...intencao, intent: 'registrar_gasto', t: espera.t, categoria: intencao.categoria || espera.categoria, palpite: false };
  }
  if (espera && ['esqueci', 'valor_gasto', 'desc_gasto', 'ofertas', 'transf_origem'].includes(espera.tipo) && cancela) {
    intencao = { ...intencao, intent: 'pagamento_resposta', resposta: { fato: 'Tranquilo, não anotei nada. Quando lembrar, é só me falar.', cru: true, sugestoes: [] }, palpite: false };
  } else if (espera?.tipo === 'esqueci' && ['nao_entendi', 'registrar_gasto', 'gasto_sem_valor'].includes(intencao.intent) && !/\?/.test(tx)) {
    const t2 = /^(gastei|paguei|comprei)\b/.test(intencao.t) ? intencao.t : `gastei ${intencao.t}`;
    // só o valor ("79,90"), sem dizer em quê (achado do GPT, 13/11): não inventa "Outros"; guarda o valor e pergunta
    const soValor = intencao.valor && !intencao.categoria && !/[a-z]{3,}/.test(tx.replace(/\b(r\$|reais|real|conto|pila|gastei|paguei|comprei|foi|uns?|umas?)\b/g, ''));
    if (soValor) {
      intencao = { ...intencao, intent: 'pagamento_resposta', palpite: false, resposta: {
        fato: `Guardei os ${formatBRL(intencao.valor)} aqui no rascunho. Foi em quê? Tipo "mercado", "uber" ou "farmácia". Se foi outro dia, junta a data: "farmácia ontem".`,
        cru: true, sugestoes: ['Mercado', 'Delivery', 'Transporte', 'Deixa pra depois'], aguardar: { tipo: 'desc_gasto', valor: intencao.valor } } };
    } else if (intencao.valor) intencao = { ...intencao, t: t2, intent: 'registrar_gasto', palpite: false };
    else if (intencao.categoria || intencao.intent !== 'nao_entendi') intencao = { ...intencao, t: t2, intent: 'gasto_sem_valor', palpite: false };
  } else if (espera?.tipo === 'transf_origem' && !/\?/.test(tx)) {
    // 3.4.5 (JF, 08/12): resposta do "saiu de qual conta?" monta a transferência inteira (a pessoa ainda confirma)
    const reais = (espera.valor / 100).toFixed(2).replace('.', ',');
    const junto = entender(`transferi ${reais} do ${texto} pro ${espera.para}`, { ...d, anterior: null });
    if (junto.intent === 'registrar_transferencia') intencao = { ...junto, palpite: false };
  } else if (espera?.tipo === 'desc_gasto' && !/\?/.test(tx)) {
    // resposta do "foi em quê?": junta com o valor guardado e vira a proposta (a pessoa ainda confirma)
    const reais = (espera.valor / 100).toFixed(2).replace('.', ',');
    const junto = entender(`gastei ${reais} em ${texto} ${espera.extra || ''}`.trim(), { ...d, anterior: null });
    // 3.0.9.2: no Pix, quem recebeu fica na nota ("Joao · Series"), pra lembrar e pra aprender a categoria da próxima vez
    if (junto.valor) intencao = { ...junto, intent: 'registrar_gasto', palpite: false, ...(espera.quem ? { pixPara: espera.quem } : {}) };
  }
  // 3.6.5 (JF, 09/12: "Anote esses pontos do C6" → "me fala quantos tem" → "Tenho 791,42 pontos" caiu na IA, "não sei de
  // que programa"): o C.A.O.S. pediu o número e esqueceu do que falava. A resposta curta com número completa o programa.
  if (espera?.tipo === 'pontos_valor' && !largou && !cancela && !/\?/.test(tx) && /\d/.test(tx)
    && String(texto).trim().split(/\s+/).length <= 6 && ['nao_entendi', 'registrar_gasto', 'gasto_sem_valor', 'cabe'].includes(intencao.intent) && !intencao.categoria) {
    const junto = entender(`${texto} ${espera.nome}`, { ...d, anterior: null });
    if (junto.intent === 'pontos_guardar') intencao = { ...junto, palpite: false };
  }
  // 2.8.6 / 3.6.5 (JF, 09/12): cartão criado pelo print sem o vencimento: "dia 15" (ou só "15") acerta os dias dele
  if (espera?.tipo === 'venc_cartao' && !largou && !cancela && !/\?/.test(tx)) {
    const m = tx.match(/^(?:vence |vencimento |e |eh |é )?(?:(?:no )?dia )?(\d{1,2})\b/);
    const n = m ? Number(m[1]) : 0;
    if (n >= 1 && n <= 31) {
      const fech = espera.fechLido ? null : ((n - 8 + 31) % 31) + 1; // 7 dias antes, o mais comum
      intencao = { ...intencao, intent: 'pagamento_resposta', palpite: false, resposta: {
        fato: `Vencimento do ${espera.nome} dia ${n}${fech ? ` e fechamento dia ${fech} (7 dias antes, o mais comum; se for outro, ajusta em 🏦 Contas)` : ''}? Confirma aí embaixo.`,
        cru: true, sugestoes: [], acao: { tipo: 'dias_cartao', accountId: espera.accountId, vencimentoDia: n, fechamentoDia: fech } } };
    }
  }
  // 2.9.9.8.2 / 3.8.3 (JF, 15/12, print do pedido da Amazon: "o C.A.O.S. pode perguntar: o que você comprou?"): a resposta
  // vira a descrição ("Amazon · Fone") e, quando diz, a categoria. "Pular" deixa como estava. A pessoa ainda confirma.
  if (espera?.tipo === 'produto_print' && !largou && espera.acao && !/\?/.test(tx)) {
    const a = espera.acao;
    const pula = cancela || /^(pul\w*|deixa|nao sei|sei la|tanto faz|nao quero|nada|depois|so anota)\b/.test(tx);
    const produto = String(texto).trim().replace(/^(foi |era |comprei |um |uma |uns |umas )+/i, '').slice(0, 60);
    const catId = pula ? null : categoriaPeloNome(produto, d.categories || []);
    const acao = pula ? a : { ...a, note: `${espera.loja || a.note} · ${produto}`.slice(0, 120), ...(catId ? { categoryId: catId } : {}) };
    const nomeCat = (d.categories || []).find(c => c.id === acao.categoryId)?.name || 'Outros';
    intencao = { ...intencao, intent: 'pagamento_resposta', palpite: false, resposta: {
      fato: pula ? `Beleza, fica "${a.note}" mesmo, em ${nomeCat}. Confirma aí embaixo.` : `Fechou: "${acao.note}", em ${nomeCat}${acao.parcelas > 1 ? `, ${acao.parcelas}x no crédito` : ''}. Confirma aí embaixo.`,
      cru: true, sugestoes: [], acao } };
  }
  // 3.6.5 (varredura do contexto): pergunta "qual?"/"quanto?" guarda um modelo do pedido; a resposta curta entra no {r}
  if (espera?.tipo === 'refazer' && !largou && !cancela && !/\?/.test(tx) && String(texto).trim().split(/\s+/).length <= 6
    && (!espera.numero || /\d/.test(tx)) && !(intencao.intent === 'registrar_gasto' && intencao.categoria)) {
    const junto = entender(espera.modelo.replace('{r}', texto), { ...d, anterior: null });
    if ((espera.intents || []).includes(junto.intent)) intencao = { ...junto, palpite: false };
  }
  // ofertas (13/11): "amazon 10x sem juros, shopee frete 80" completa a comparação que está aberta
  if (espera?.tipo === 'ofertas' && !cancela && intencao.intent !== 'comparar_ofertas') {
    const novas = completarOfertas(espera.ofertas, tx.replace(/%/g, ' porcento '));
    if (novas) intencao = { ...intencao, intent: 'comparar_ofertas', ofertas: novas, produto: espera.produto, palpite: false };
  }
  // pesquisa de compra (16/11): a resposta ao "qual o seu orçamento?" completa o pedido e vai pra IA online
  // questionário da pesquisa (16/11): cada resposta vai pro passo da vez; "pular" deixa em branco; pergunta nova
  // (com "?") sai do questionário; só "cancela"/"deixa pra depois" cancela ("não" pode ser resposta, tipo de marca)
  if (espera?.tipo === 'pesquisa' && /^(cancela|cancelar|deixa pra (la|depois)|esquece|nao quero|para|parar)\b/.test(tx)) {
    intencao = { ...intencao, intent: 'pagamento_resposta', resposta: { fato: 'Beleza, fica pra depois. Quando quiser, é só pedir de novo.', cru: true, sugestoes: [] }, palpite: false };
  } else if (espera?.tipo === 'pesquisa' && !/\?/.test(tx) && intencao.intent !== 'pesquisa_compra') { // 2.3.9: pedido novo de pesquisa não vira resposta
    const plano = espera.plano || (espera.viagem ? 'viagem' : 'produto');
    const p = PASSOS_PESQUISA[plano][espera.passo];
    const pulou = /^(pular|pula|pulo|nao sei|sei la|tanto faz|qualquer|sem preferencia|nenhum|nenhuma)\b/.test(tx);
    let v = pulou ? '' : String(texto).trim().slice(0, 80);
    if (p?.id === 'orcamento') v = intencao.valor || 0;
    intencao = { ...intencao, intent: 'pesquisa_compra', item: espera.item, tipo: plano, passo: espera.passo + 1,
      respostas: { ...espera.respostas, ...(p ? { [p.id]: v } : {}) }, palpite: false, categoria: null };
  }
  if (espera?.tipo === 'pagamento' && cancela) {
    intencao = { ...intencao, intent: 'pagamento_resposta', resposta: { fato: 'Beleza, não anotei nada.', cru: true, sugestoes: [] }, palpite: false };
  } else if (espera?.tipo === 'pagamento') {
    const resposta = continuarPagamento(espera.acao, texto, d);
    if (resposta) intencao = { ...intencao, intent: 'pagamento_resposta', resposta, palpite: false };
  }
  // 2.3.5.8: resposta do "qual auxílio?" vira a descrição da entrada ("Outro" fica só "Auxílio / benefício")
  // 2.3.6.12/13 (JF): o parcelado em passos: "em quantas vezes?" → "quando vence a 1ª?" → "teve juros?" → proposta.
  // Resposta curta só (um gasto novo, tipo "gastei 30 no mercado", não pode virar "dia 30" nem "30 de juros").
  const hojeP = today || toISODate(new Date(now));
  const curtaP = tx.split(/\s+/).length <= 6;
  const fecharParcelado = (e, v, jurosTxt) => {
    const p = e.parcela;
    const dia = v ? v.dia : Math.min(28, Number(hojeP.slice(8, 10)));
    const inicioMes = v ? v.inicioMes : lerVencimento(`${hojeP.slice(8, 10)}/${String(Number(hojeP.slice(5, 7)) % 12 + 1)}`, hojeP).inicioMes;
    const [y, m] = inicioMes.split('-').map(Number);
    const k = y * 12 + (m - 1) + p.vezes - 1;
    const dd = String(dia).padStart(2, '0');
    const quando = `a 1ª no dia ${dd}/${inicioMes.slice(5)} e a última em ${dd}/${String(k % 12 + 1).padStart(2, '0')}${v ? '' : ' (chutei um mês a partir de hoje; se for outro dia, ajusta em Mês → Compromissos)'}`;
    const parcelasConta = { ...p, dia, inicioMes };
    const jt = jurosTxt ? ` ${jurosTxt}` : '';
    if (e.modo === 'existente') {
      const antes = e.novoValorCents ? `o gasto fica em ${formatBRL(e.novoValorCents)} (a entrada) e as` : `o gasto de ${formatBRL(e.parcela.vezes * e.parcela.valorCents)} sai e as`;
      return { fato: `Fechado: ${antes} ${p.vezes} parcelas de ${formatBRL(p.valorCents)} viram contas a pagar, ${quando}. Eu te lembro de cada uma.${jt} Confirma aí embaixo.`,
        cru: true, sugestoes: [], acao: { tipo: 'parcelar_lancamento', expenseId: e.expenseId, novoValorCents: e.novoValorCents || 0, parcelasConta } };
    }
    const total = e.itens.reduce((s2, x) => s2 + x.amountCents, 0);
    return { fato: `Fechado: anoto ${formatBRL(total)} à vista agora, e as ${p.vezes} parcelas de ${formatBRL(p.valorCents)} viram contas a pagar, ${quando}. Eu te lembro de cada uma.${jt} Confirma aí embaixo.`,
      cru: true, sugestoes: [], acao: { tipo: 'registrar_varios', itens: e.itens, ...(e.planoId ? { planoId: e.planoId } : {}), parcelasConta } };
  };
  const perguntaJuros = (e, v) => ({ fato: 'Anotado o vencimento. Última: foi sem juros? Se teve juros, me fala a taxa ao mês (tipo "3% ao mês") ou quanto era à vista (tipo "à vista era 250"). Se não souber, diz "não sei".',
    cru: true, sugestoes: ['Sem juros', 'Não sei'], aguardar: { ...e, tipo: 'juros_parcela', venc: v || null } });
  if (espera?.tipo === 'parcelas_de' && !largou && curtaP) {
    const q = lerParcelas(tx);
    if (q) {
      const e = esperaDoParcelado({ id: espera.expenseId, amountCents: espera.amountCents, categoryId: espera.categoryId }, espera.nome, q);
      intencao = { ...intencao, intent: 'pagamento_resposta', palpite: false, resposta: {
        fato: `${q.n}x de ${formatBRL(q.parcelaCents)}${e.entradaCents ? `, com ${formatBRL(e.entradaCents)} de entrada` : ''}. Quando vence a 1ª parcela? Tipo "dia 30".`,
        cru: true, sugestoes: ['Dia 10', 'Dia 30', 'Não sei'], aguardar: e } };
    }
  }
  if (espera?.tipo === 'venc_parcela' && !largou && curtaP) {
    const v = cancela ? null : lerVencimento(tx, hojeP);
    const naoSei = /\b(nao sei|sei la|depois|nao lembro)\b/.test(tx);
    if (v || naoSei) {
      const resposta = espera.perguntarJuros ? perguntaJuros(espera, v) : fecharParcelado(espera, v, espera.jurosTxt || '');
      intencao = { ...intencao, intent: 'pagamento_resposta', palpite: false, resposta };
    }
  }
  if (espera?.tipo === 'juros_parcela' && !largou && curtaP) {
    const p = espera.parcela;
    const naoSei = /\b(nao sei|sei la|nao lembro)\b/.test(tx);
    const sem = !naoSei && /\b(sem juros?|nao teve|nao tem|nao|zero|nenhum)\b/.test(tx) && !/\d/.test(tx);
    // 3.1.4 (JF, 07/12: "se pagou com juros, quantos por cento ao mês?"): a taxa também vale; com ela, calculo o à vista
    const jt0 = sem || naoSei ? null : lerJuros(tx);
    const taxaJ = jt0 && typeof jt0 === 'object' && jt0.taxa > 0 ? jt0.taxa / 100 : 0;
    let vista = sem || naoSei ? null : taxaJ ? Math.round(p.valorCents * (1 - Math.pow(1 + taxaJ, -p.vezes)) / taxaJ) : valorDoTexto(tx);
    // "à vista era 2550" na compra com entrada: o preço inteiro; tira a entrada pra comparar só com as parcelas
    const entradaJ = espera.jurosEntradaCents ?? espera.entradaCents;
    if (vista && !taxaJ && entradaJ && vista > p.vezes * p.valorCents) vista -= entradaJ;
    if (sem || naoSei || vista) {
      const jt = sem ? 'Sem juros. 👍' : naoSei ? '' : textoJuros(vista, p.vezes, p.valorCents);
      intencao = { ...intencao, intent: 'pagamento_resposta', palpite: false, resposta: fecharParcelado(espera, espera.venc, jt) };
    }
  }
  // 2.3.9: resposta do "com quantos km você trocou?" (só número ou "57.400 km")
  if (espera?.tipo === 'km_oleo' && !largou && curtaP) {
    const km = lerKm(/km|mil/.test(tx) ? tx : `${tx} km`);
    if (km) {
      const carro = { ...(perfil?.carro || {}), oleo: { ...(perfil?.carro?.oleo || {}), km, data: hojeP } };
      intencao = { ...intencao, intent: 'pagamento_resposta', palpite: false, resposta: {
        fato: `Guardado: troca com ${km.toLocaleString('pt-BR')} km. ${textoProximaOleo(carro, hojeP, { recemGuardado: true })} Confirma aí embaixo.`, cru: true, sugestoes: [],
        acao: { tipo: 'carro_oleo', km, data: hojeP } } };
    }
  }
  if (espera?.tipo === 'auxilio') {
    if (cancela) intencao = { ...intencao, intent: 'pagamento_resposta', resposta: { fato: 'Beleza, não anotei nada.', cru: true, sugestoes: [] }, palpite: false };
    else if (!/\?/.test(tx)) {
      const nome = /^(outro|outros|outra|nao sei|sei la)\b/.test(tx) ? '' : tipoDeAuxilio(tx) || (String(texto).trim().length <= 30 ? `Auxílio ${String(texto).trim().toLowerCase().replace(/^auxilio |^auxílio /, '')}` : '');
      const acao = { ...espera.acao, note: nome };
      const oQue = `${formatBRL(acao.amountCents)}${nome ? ` de ${/^(Bolsa|BPC)/.test(nome) ? nome : nome[0].toLowerCase() + nome.slice(1)}` : ' de auxílio'}`;
      // 3.4.6 (JF, 08/12): depois do tipo, pergunta em qual conta caiu (antes ficava sem conta)
      const qual = perguntaContaDaEntrada(acao, d.accounts || [], oQue);
      intencao = { ...intencao, intent: 'pagamento_resposta', palpite: false, resposta: qual || {
        fato: `Fechado: ${oQue}. Confere e confirma aí embaixo.`, cru: true, sugestoes: [], acao } };
    }
  }
  if (espera?.tipo === 'acertar_contas') {
    // 3.4.7 (JF, 08/12: "tem essa compra aqui, essa entrada aqui… quer adicionar uma descrição? Confirma certinho pra mim"):
    // um por um; a resposta (conta, cartão, dinheiro, pular, parar) é guardada e no fim vem um Confirmar só
    const r = acertoDasContas(espera, texto, tx, cancela, d);
    if (r) intencao = { ...intencao, intent: 'pagamento_resposta', palpite: false, resposta: r };
  }
  if (espera?.tipo === 'agendado') {
    // 3.5.0 (JF, 08/12, print do Mercado Pago com Pix agendado): conta (compromisso) ou transferência entre contas
    const r = respostaDoAgendado(espera, texto, d);
    if (r) intencao = { ...intencao, intent: 'pagamento_resposta', palpite: false, resposta: r };
  }
  if (espera?.tipo === 'conta_entrada') {
    // 3.4.6 (JF, 08/12): resposta do "caiu em qual conta?" (nome da conta, "sem conta" ou cancelar)
    const conta = contaCitada(texto, d.accounts || []);
    const semConta = /^(sem conta|nenhuma|nao sei|sei la|tanto faz|em dinheiro|dinheiro|na mao)\b/.test(tx);
    if (cancela && !conta) intencao = { ...intencao, intent: 'pagamento_resposta', palpite: false, resposta: { fato: 'Beleza, não anotei nada.', cru: true, sugestoes: [] } };
    else if (conta || semConta) {
      const acao = { ...espera.acao, accountId: conta ? conta.id : null };
      intencao = { ...intencao, intent: 'pagamento_resposta', palpite: false, resposta: {
        fato: `Fechado: ${espera.oQue}${conta ? ` no ${accountLabel(conta)}` : ', sem conta'}. Confere e confirma aí embaixo.`, cru: true, sugestoes: [], acao } };
    } else if (!(pedidoNovo || gastoNovo || consultaNova) && !/\?/.test(tx)) {
      intencao = { ...intencao, intent: 'pagamento_resposta', palpite: false, resposta: {
        fato: 'Não achei essa conta. Toca num nome aí embaixo, ou em "Sem conta".', cru: true,
        sugestoes: [...(d.accounts || []).filter(a => a.tipo !== 'cartao').slice(0, 4).map(a => accountLabel(a)), 'Sem conta'], aguardar: espera } };
    }
  }
  // pergunta curiosa depois do gasto (16/11): "foi planejado?" → reação de amigo; só a memória dele guarda a resposta
  if (espera?.tipo === 'curiosidade') {
    const rc = respostaCuriosa(texto, espera, mem, { now, rng, mes: (today || toISODate(new Date(now))).slice(0, 7) });
    if (rc) {
      mem = rc.memoria;
      intencao = { ...intencao, intent: 'pagamento_resposta', resposta: { fato: rc.fato, cru: true, sugestoes: [] }, palpite: false };
    }
  }
  mem = { ...mem, aguardando: null };
  // Memória (06/11): "e agora?", "já sabe responder?" voltam na última pergunta que ficou sem resposta
  let retomada = null;
  if (intencao.intent === 'retomar' && mem.semResposta) {
    const de_novo = entender(mem.semResposta, { ...d, anterior: null });
    if (de_novo.intent !== 'nao_entendi' && !de_novo.palpite && de_novo.intent !== 'retomar') { intencao = de_novo; retomada = mem.semResposta; }
  }
  mem = { ...mem, emocoes: sentir(mem.emocoes, EVENTO_DA_INTENCAO[intencao.intent] || 'pergunta', now) };
  const est = emocaoEstavel(mem.emocoes, humor, now, mem.estab);
  mem = { ...mem, estab: est.estab };
  const emocao = est.emocao;
  // 2.3.3 (JF): o C.A.O.S. vai conhecendo a rotina: quantas vezes no mês te bancaram, e com quem (amigos, família…)
  if (intencao.intent === 'pagaram_pra_mim') {
    const mesAgora = toISODate(new Date(now)).slice(0, 7);
    const rot = mem.rotina?.mes === mesAgora ? mem.rotina : { mes: mesAgora, bancado: 0, comQuem: {} };
    const comQuem = intencao.quem ? { ...rot.comQuem, [intencao.quem]: (rot.comQuem[intencao.quem] || 0) + 1 } : rot.comQuem;
    mem = { ...mem, rotina: { mes: mesAgora, bancado: rot.bancado + 1, comQuem } };
    intencao = { ...intencao, vezes: mem.rotina.bancado };
  }
  // 2.8.5.2: a leva de prints com a mesma categoria vale por 6 horas (ou até a pessoa falar "acabou")
  const loteAtivo = mem.lote && now - (mem.lote.em || 0) < LEVA_MS ? mem.lote : null;
  // 4.1.1: o que ele já contou há pouco (ex.: a geladeira do dia 3) vai junto, pra não repetir igual
  let resp = responder(intencao, { ...d, anterior: mem.conversa || null, lote: loteAtivo, jaDisse: mem.jaDisse || {}, agora: now, vigias: mem.vigias || [], plano: mem.plano || null }, { today: today || toISODate(new Date(now)), emocao: rostoDe(emocao).nome, perfil, now });
  if (intencao.pixPara && resp?.acao?.tipo === 'registrar_gasto') {
    const quem = String(intencao.pixPara); const q = quem[0].toUpperCase() + quem.slice(1);
    const nota = resp.acao.note && !/^outros$/i.test(resp.acao.note) ? `${q} · ${resp.acao.note}` : q;
    resp = { ...resp, acao: { ...resp.acao, note: nota.slice(0, 120) } };
  }
  if (resp?.mem) mem = { ...mem, ...resp.mem }; // 3.1.6: vigias e plano do mês ficam na memória do C.A.O.S.
  if (resp?.marcar) { // 4.1.1: guarda o que acabou de contar (some depois de 1 dia; no máximo 30 lembranças)
    const jd = Object.entries({ ...(mem.jaDisse || {}), ...Object.fromEntries(Object.entries(resp.marcar).map(([k, v]) => [k, { em: now, v }])) })
      .filter(([, x]) => now - x.em < 86_400_000).sort((a, b) => b[1].em - a[1].em).slice(0, 30);
    mem = { ...mem, jaDisse: Object.fromEntries(jd) };
  }
  if (assunto) resp = { gatilho: assunto, sugestoes: assunto === 'silencio' ? ['Desculpa'] : [] };
  // 2.3.5.1 (JF): começo de pesquisa ou plano ganha a implicadinha do humor (normal/ácido), sem negar a ajuda
  if (!assunto && ['pesquisa_compra', 'conferir_link'].includes(intencao.intent) && !intencao.passo && resp.fato) {
    const prov = provocacao(humor, perfil, d, today || toISODate(new Date(now)), now, rng);
    if (prov) resp = { ...resp, fato: `${prov} ${resp.fato}` };
  }
  // gasto novo: pergunta como pagou antes de propor (pula o que a pessoa já disse)
  // 3.1.6 (JF, 07/12: "ele lança a dívida quitada, beleza, só que tem que perguntar de onde saiu. Todo gasto deve ser
  // monitorado"): qualquer gasto proposto sem conta (conta paga, parcela, "o que falta pagar") também pergunta
  let auto = false;
  if (resp.acao?.tipo === 'registrar_gasto' && !resp.acao.accountId && resp.acao.forma !== 'dinheiro' && !resp.pagamento) {
    // 3.1.7 (JF, 07/12: "paguei atrasado, paguei no crédito"): o que já veio na frase (forma, banco, parcelas) não é
    // perguntado de novo
    const lido = lerPagamento(texto, d.accounts || []);
    const acao = { ...resp.acao };
    if (lido.forma && !acao.forma) acao.forma = lido.forma;
    if (lido.accountId) acao.accountId = lido.accountId;
    if (lido.parcelas != null && acao.parcelas == null) acao.parcelas = lido.parcelas;
    resp = { ...resp, acao, pagamento: true }; auto = true;
  }
  if (resp.pagamento && resp.acao) {
    const q = proximaPerguntaPagamento(resp.acao, d.accounts || []);
    // conta a pagar: a fala dele (a lista, "já pagou o aluguel?") fica, e a pergunta do pagamento vem junto
    if (q && auto && resp.fato) resp = { ...resp, ...seguirPagamento(resp.acao, d), acao: null, fato: `${String(resp.fato).replace(/\s*Se (sim|o valor foi outro)[^.]*\.\s*$/, '').replace(/\s*Se sim, confirma que eu lanço\./, '')} ${q.texto.replace(/^Pagou como\? Dinheiro/, 'Me diz como pagou: dinheiro')}`.replace(/\s+/g, ' ').trim(), gatilho: null };
    else if (q) resp = { ...resp, ...seguirPagamento(resp.acao, d), acao: null, fato: `${resp.notaMoeda ? `${resp.notaMoeda} ` : ''}Anotando ${formatBRL(resp.acao.amountCents)}. ${q.texto}`, gatilho: null }; // 2.5.8: a conversão da moeda não some
    else resp = { ...resp, acao: seguirPagamento(resp.acao, d).acao };
  }
  // 2.5.9: caiu numa conta em dólar/euro? A proposta já mostra a moeda dela (e o que vai pro mês em reais)
  if (resp.acao) {
    const aj = acaoNaMoedaDaConta(resp.acao, resp.fato, { accounts: d.accounts || [], mercado: d.mercado, texto, categories: d.categories || [] });
    if (aj) resp = { ...resp, acao: aj.acao, fato: aj.fato, cru: true, gatilho: null };
  }
  let descAuto = null;
  // 3.1.0 (ideia do JF, 07/12): "Compra do mês", "Gasolina da semana", "Salário de dezembro, referente a novembro"
  if (resp.acao) {
    const desc = descricaoAutomatica(resp.acao, { texto });
    if (desc) { resp = { ...resp, acao: { ...resp.acao, note: desc } }; descAuto = desc; }
  }
  if (resp.aguardar) mem = { ...mem, aguardando: { ...resp.aguardar, em: now } };
  if (resp.lote !== undefined) mem = { ...mem, lote: resp.lote ? { ...resp.lote, em: now } : null }; // 2.8.5.2
  // "manda o print" no meio de uma comparação: a comparação continua aberta pro print entrar nela
  if (intencao.intent === 'ofertas_print' && espera?.tipo === 'ofertas') mem = { ...mem, aguardando: { ...espera, em: now } };

  let fato = resp.fato;
  if (retomada && fato) fato = `Sobre aquela sua pergunta ("${retomada}"): ${fato}`;
  // Melhor palpite (1.6.0): responde o que achou que era e pergunta de volta, em vez de "não entendi"
  if (intencao.palpite && fato) fato = `Acho que você quis saber isto: ${fato} Se não for, me pergunta de outro jeito.`;
  // 2.0.5 (núcleo 1.4.0, "limites"): em pergunta de decisão (investir, parcelar, qual comprar) ele ajuda e termina com
  // o lembrete de que é IA de bolso e quem decide é a pessoa. No máximo 1 vez por assunto a cada 6 h, pra não virar
  // robô pedindo desculpa (cuidado pedido pelo Code). O mercado usa o mesmo controle com as falas dele.
  const tema = resp.aviso ? 'investimento' : resp.decisao || null;
  if (tema && fato && !(now - ((mem.limites || {})[tema] || 0) < LIMITES_INTERVALO)) {
    const av = montar(resp.aviso ? 'aviso_mercado' : 'lembrete_limites', {}, { humor, emocao, mem, now, rng, perfil });
    mem = { ...mem, gerador: av.gerador, limites: { ...(mem.limites || {}), [tema]: now } };
    fato = `${fato} ${av.texto}`;
  }
  if (resp.alertas && resp.alertas.length) {
    // o principal alerta vira fala completa do gerador; os outros viram lista curta
    const principal = montar(resp.alertas[0].type, varsDoEvento(resp.alertas[0]), { humor, emocao, mem, now, rng, perfil });
    mem = { ...mem, gerador: principal.gerador };
    fato = `${fato} ${principal.texto}`;
    if (resp.alertas.length > 1) fato += ` Também: ${resp.alertas.slice(1).map(nomeAlerta).join(', ')}.`;
  }

  let saida;
  if (fato && resp.cru) {
    saida = fato; // pergunta direta (ex.: "quanto foi?"), sem embrulho
  } else if (fato) {
    const r = montar('resposta', { fato }, { humor, emocao, mem, now, rng, perfil });
    saida = r.texto || fato;
    mem = { ...mem, gerador: r.gerador };
  } else {
    const varsR = intencao.intent === 'retomar' ? { pergunta: mem.semResposta ? `"${mem.semResposta}"` : null } : {};
    const gat = intencao.intent === 'retomar' ? (mem.semResposta ? 'retomar_nao' : 'retomar_vazio') : (resp.gatilho || 'nao_entendi');
    const r = montar(gat, { ...(resp.vars || {}), ...Object.fromEntries(Object.entries(varsR).filter(([, v]) => v != null)) }, { humor, emocao, mem, now, rng, perfil, extras: resp.tags || [] });
    saida = r.texto;
    mem = { ...mem, gerador: r.gerador };
    // 2.5.8: proposta montada pelo gerador também leva a nota da conversão da moeda
    if (resp.notaMoeda && saida && !saida.includes(resp.notaMoeda)) saida = `${resp.notaMoeda} ${saida}`;
  }

  if (resp.dica && saida) saida = `${saida} ${resp.dica}`;
  // 2.3.5.5: o gasto que ficou pela metade não some calado: ele avisa que aquele ainda não foi anotado
  if (largou && !assunto && saida) {
    const v = espera0.valor || espera0.acao?.amountCents;
    if (v) saida = `(O de ${formatBRL(v)} ainda não foi anotado: me manda de novo dizendo ${espera0.tipo === 'pagamento' ? 'como pagou' : 'o que foi'}.) ${saida}`;
  }
  // Ácido de verdade (JF, 16/11: "tá muito family friendly até no ácido; deram Rivotril pra minha IA?"): no Ácido, e
  // sempre com o criador, ele fecha a resposta com uma cutucada (6 em cada 10). Quem não está no Ácido não recebe nada
  // (a cutucada só tem balde ácido e do criador). Desabafo, xingamento e papo sem resposta ficam de fora.
  // 2 balões (JF, 16/11, ideia do Gemini): como amigo no WhatsApp, o "ah, e…" vem num 2º balão logo depois.
  // No Ácido (e com o criador), a cutucada vira o 2º balão; no Suave e no Normal, às vezes um "ah, e…" de amigo.
  let posTexto = null;
  let posAssunto = null; // 2.4.1: a tangente troca o avatar pro Distraído no 2º balão
  const acidoAqui = humor === 'acido' || ehCriador(perfil);
  if (saida && !resp.aguardar && acidoAqui && !['xingamento', 'desabafo', 'apelido', 'nao_entendi', 'papo_pessoal', 'retomar'].includes(intencao.intent) && rng() < 0.6) {
    const z = montar('cutucada', {}, { humor, emocao, mem, now, rng, perfil });
    if (z.texto) { posTexto = z.texto; mem = { ...mem, gerador: z.gerador }; }
  } else if (saida && !resp.aguardar && !resp.acao && !acidoAqui && EMENDA.has(intencao.intent) && rng() < 0.25) {
    const z = montar('emenda', {}, { humor, emocao, mem, now, rng, perfil });
    if (z.texto) { posTexto = z.texto; mem = { ...mem, gerador: z.gerador }; }
  }
  // tangente de TDAH (JF, 16/11): sem 2º balão ainda, de vez em quando (no máximo 1 a cada 30 min) ele lembra de uma
  // curiosidade de dinheiro que não tem nada a ver, e volta pro foco. Sem internet.
  if (!posTexto && saida && !resp.aguardar && !resp.acao && !(resp.alertas && resp.alertas.length) && !assunto
    && TANGENTE.has(intencao.intent) && now - (mem.tangenteEm || 0) >= TANGENTE_INTERVALO && rng() < TANGENTE_CHANCE) {
    const z = montar('tangente', {}, { humor, emocao, mem, now, rng, perfil });
    if (z.texto) { posTexto = z.texto; posAssunto = 'tangente'; mem = { ...mem, gerador: z.gerador, tangenteEm: now }; }
  }
  // Pelo nome (JF, 16/11: "ele fala com a gente de modo indefinido, responderia qualquer usuário"): uma resposta sim,
  // outra não, ele chama a pessoa pelo apelido que ela deu, se o nome ainda não apareceu na fala.
  // Revisão do Gemini (16/11): sem nome no silêncio da paciência nem quando vem reação de apelido/palavrão na frente
  // (ficava "Fala, parceiro! JF, você…"), e sem pôr em minúscula nome próprio (ficava "JF, nubank: …").
  const apelido = comoChamar(perfil);
  if (saida && apelido && assunto !== 'silencio' && !intencao.palavrao && !intencao.apelido) {
    const vez = (mem.nomeVez || 0) + 1;
    mem = { ...mem, nomeVez: vez };
    if (vez % 2 === 1 && !`${saida} ${posTexto || ''}`.toLowerCase().includes(String(apelido).toLowerCase())) {
      const oi = saida.match(/^(Oi|Olá|Opa|E aí|Eaí|Fala|Bom dia|Boa tarde|Boa noite)\b/);
      // só vira minúscula palavra comum de começo de frase; nome de banco, ativo ou jogo fica como está
      // 2.3.8: regra ao contrário (saía "Teste, Anotando R$ 50"): a 1ª palavra vira minúscula, menos nome próprio
      // (sigla como C6/CDI/JF, banco, jogo, ativo, e a palavra de quem já está na conta da pessoa)
      const comum = !nomeProprio(saida.split(/[\s,.:;!?]/)[0], d.accounts);
      if (oi) saida = `${oi[1]}, ${apelido}${saida.slice(oi[1].length)}`; // "Oi, JF! …" em vez de "JF, oi! …"
      else saida = `${apelido}, ${comum ? saida[0].toLowerCase() + saida.slice(1) : saida}`;
    }
  }
  // 2.3.5.3 (JF, núcleo 2.0.0: "90% das vezes eu começo com 'rapaz'"): o bordão do criador. Uma resposta a cada 4,
  // começa com "Rapaz…" (nada de criança, de silêncio da paciência nem de quando já começa assim)
  const idadeR = idadeDe(perfil?.aniversario, today || toISODate(new Date(now)));
  // só em resposta de verdade (nada de pergunta curta de questionário nem de proposta de registro)
  if (saida && saida.length > 60 && !resp.aguardar && !resp.acao && !resp.perguntaIA && assunto !== 'silencio' && !/^rapaz/i.test(saida) && !(idadeR != null && faixaEtaria(idadeR) === 'crianca')) {
    const rv = (mem.rapazVez || 0) + 1;
    mem = { ...mem, rapazVez: rv };
    if (rv % 4 === 0) saida = ajeitarRapaz(`Rapaz… ${saida}`, comoChamar(perfil)); // depois das reticências a frase segue como está
  }
  // 2.3.8.1 (Code do Perfil, 02/12, a Anne percebeu que faltava): no Natal, uma fala comum ganha "Ho, ho, ho!" de vez em
  // quando (30%, no máximo 1 a cada 3 falas), nunca junto do "Rapaz…", nem em pergunta curta ou proposta de registro
  const diaHo = today || toISODate(new Date(now));
  if (saida && saida.length > 60 && !resp.aguardar && !resp.acao && !/^(rapaz|ho, ho)/i.test(saida) && temporadaDe(new Date(`${diaHo}T12:00:00`)) === 'natal') {
    const hv = (mem.hoVez || 0) + 1;
    // 4.1.1 (JF, 19/12, "não ficar se repetindo"): numa conversa de 50 perguntas o Ho saiu 5 vezes; agora espera 6 falas (o "Rapaz…" não conta), uns 4 em 50
    if (hv >= 6 && rng() < 0.3) { saida = `Ho, ho, ho! ${saida}`; mem = { ...mem, hoVez: 0 }; } else mem = { ...mem, hoVez: hv };
  }
  // 2.0.9 (JF, 13/11): desabafo com palavrão no meio de um pedido ("krlh, gastei 500"): uma reação curta antes, sem
  // palavrão, e o pedido segue normal
  // 2.1.4 (JF, 14/11): "corno, quem te criou?" → apelido de amigo + pergunta; "burro, quanto gastei?" → xingou e
  // perguntou. Ele lê os dois: uma reação curta antes e a pergunta respondida.
  const prefixo = intencao.apelido ? 'apelido_curto' : intencao.xingouJunto ? 'xingou_junto' : 'desabafo_curto';
  if ((intencao.palavrao || intencao.apelido) && !['xingamento', 'desabafo', 'apelido'].includes(intencao.intent) && saida) {
    const dz = montar(prefixo, {}, { humor, emocao, mem, now, rng, perfil });
    if (dz.texto) { saida = `${dz.texto} ${saida}`; mem = { ...mem, gerador: dz.gerador }; }
  }
  if (passouRaiva) {
    const pr = montar('passou_raiva', {}, { humor, emocao, mem, now, rng, perfil });
    mem = { ...mem, gerador: pr.gerador };
    saida = ['nao_entendi', 'como_esta', 'saudacao', 'retomar'].includes(intencao.intent) || !saida ? pr.texto : `${pr.texto} ${saida}`;
    assunto = 'passou_raiva';
  }
  // Papo avulso demais seguido (06/11): na 5ª pergunta fora do dinheiro, ele chama de volta (sem bronca no Suave)
  const AVULSAS = new Set(['piada', 'identidade', 'significado', 'criador', 'origem', 'como_funciona', 'limites', 'elogio', 'xingamento', 'desabafo', 'como_esta', 'apelido', 'nao_entendi', 'sobre_jf', 'saudacao', 'agradecimento']);
  const avulsas = AVULSAS.has(intencao.intent) ? (mem.avulsas || 0) + 1 : 0;
  mem = { ...mem, avulsas };
  if (avulsas >= 5 && avulsas % 5 === 0 && saida && !assunto) { // na escalada da paciência, nada de "adoro conversar"
    const pd = montar('papo_demais', {}, { humor, emocao, mem, now, rng, perfil });
    if (pd.texto) { saida = `${saida} ${pd.texto}`; mem = { ...mem, gerador: pd.gerador }; }
  }

  const EVENTO_ROSTO = { piada: 'piada', identidade: 'identidade', significado: 'identidade', criador: 'identidade', origem: 'identidade',
    nao_entendi: 'nao_entendi', xingamento: 'xingamento', elogio: 'elogio', apelido: 'elogio', como_funciona: 'pensando', limites: 'pensando', sobre_jf: 'elogio' };
  const temAlerta = !!(resp.alertas && resp.alertas.some(a => ALERTAS.has(a.type)));
  // quando a pergunta já pede um rosto próprio (quem é você, o que pode fazer…), a frase não troca ele
  // ("o que você pode fazer?" saía preocupado por causa da palavra "aperta")
  const r = rostoPara(mem, { emocao, evento: EVENTO_ROSTO[intencao.intent], humor, now, rng, direto: !!EVENTO_ROSTO[intencao.intent], texto: EVENTO_ROSTO[intencao.intent] ? null : saida, alerta: temAlerta });
  mem = r.mem;
  // modo analista (13/11): ofertas e porcentagem ganham o rosto de óculos de analista
  if (['comparar_ofertas', 'oferta_unica', 'porcentagem', 'ofertas_print', 'comparar_preco'].includes(intencao.intent)) {
    r.rosto = rostoAnalista(rng);
    mem = { ...mem, rostoUltimo: r.rosto };
  }
  // guarda a pergunta que ficou sem resposta (pra "e agora?"); some quando ela é respondida
  if (intencao.intent === 'nao_entendi') mem = { ...mem, semResposta: String(texto).trim().slice(0, 160) };
  else if (retomada) mem = { ...mem, semResposta: null };
  // lembra a última pergunta pra entender a próxima ("e no mês passado?")
  if (!['nao_entendi', 'retomar', 'explicar_melhor', 'gasto_sem_valor', 'pagamento_resposta'].includes(intencao.intent)) {
    mem = { ...mem, conversa: { intent: intencao.intent, categoryId: intencao.categoria?.id || null, periodo: intencao.periodo || 'mes', termo: intencao.termo?.termo || null, jogo: intencao.jogo?.jogo || null } };
  }
  if (descAuto && saida) saida = `${saida} Vai com a descrição "${descAuto}".`;
  return {
    fala: {
      texto: saida || 'Hmm.',
      posTexto, // 2º balão (16/11): o app mostra logo depois, com o "digitando…"
      posAssunto,
      emocao, rosto: r.rosto,
      sugestoes: resp.sugestoes || (intencao.intent === 'nao_entendi' ? SUGESTOES.slice(0, 5) : []),
      acao: resp.acao || null,
      fluxoMeta: resp.fluxoMeta || null,
      modoFoto: resp.modoFoto || null, // a próxima foto é pra explicar (não pra lançar) // "quero juntar pra…": o app conduz as perguntas e propõe a meta
      filaIA: resp.filaIA || null, // pergunta que precisa do servidor: o app responde agora ou guarda na fila
      entendeu: intencao.intent !== 'nao_entendi' && intencao.intent !== 'papo_pessoal' && !(intencao.intent === 'moeda_jogo' && intencao.precoDeHoje && !intencao.pacote) && !intencao.palpite && !(intencao.intent === 'retomar' && !retomada) && !resp.semDado
        && !resp.perguntaIA, // pesquisa pronta (questionário respondido): quem pesquisa é a IA
      // pra IA online, a continuação leva o assunto junto (ela não vê a conversa anterior)
      perguntaIA: resp.perguntaIA || (intencao.seguimento && intencao.jogo ? `Sobre ${intencao.jogo.moeda} do ${intencao.jogo.jogo}: ${String(texto).trim()}` : null),
      modoIA: resp.modoIA || null,
      pesada: !!resp.pesada, caminho: resp.caminho || null, depoisIA: resp.depoisIA || null,
      // 2.3.5 (JF): nível da pesquisa na IA: leve (conversa, sem limite próprio), media (preço rápido, 5/dia), pesada (1/dia)
      nivelIA: resp.pesada ? 'pesada' : resp.modoIA === 'pesquisa' ? 'media' : 'leve', // 2.3.4.6: pesquisa pesada (uma por dia) e o caminho das pedras
      palpite: !!intencao.palpite,
      // 2.3.4.3: custo e serviço de conserto (mecânico, eletricista…) chamam o Faz-Tudo
      intent: assunto || resp.assunto || intencao.intent,
      // 2.3.4.4: qual profissional aparece (o tema da conversa); o intent continua o mesmo pro resto do app
      avatar: assunto || (resp.assunto && resp.assunto !== 'plano_produto') ? null : (resp.avatar || avatarDoTema(resp.assunto || intencao.intent, texto, resp.acao)), // 2.0.8: o assunto da conversa (o app escolhe a forma do avatar com ele); 2.4.5: o plano guiado diz qual (plano_pet…)
    },
    memoria: mem,
  };
}

// 2.3.4.4 (JF): o tema da conversa escolhe o profissional (só em gasto, custo, pesquisa e plano; o resto tem o seu)
const COM_TEMA = new Set(['plano_produto', 'registrar_gasto', 'custo_medio', 'gasto_sem_valor', 'consumo_carro', 'pesquisa_compra', 'gasto_total', 'cabe', 'vale_parcelar', 'planos', 'gasto_demais', 'comparar_ofertas', 'oferta_unica', 'glossario']);
const TEMAS_AVATAR = [
  ['faz_tudo', null],
  ['estudante', /\b(faculdade|fies|prouni|bolsa de estudos?|mensalidade|cursinho|curso|escola|colegio|vestibular|enem|material escolar|universidade|tcc|apostila|matricula|estudante|estudar)\b/],
  ['ti', /\b(computador|notebook|pc gamer|pc|memoria ram|ram|placa de video|placa mae|ssd|hd externo|processador|monitor|teclado|mouse|headset|celular|smartphone|iphone|samsung|xiaomi|motorola|tablet|ipad|macbook|playstation|ps5|xbox|smartwatch|tv|smart tv|roteador|software|programa|licenca|impressora|console)\b/],
  ['cinefilo', /\b(cinema|filme|filmes|show|shows|teatro|ingresso|ingressos|pipoca|serie|series|festa|balada|passeio|parque|museu|boliche|patinacao|rinque|beisebol|kart|fliperama)\b/],
  ['feirante', /\b(mercado|supermercado|feira|hortifruti|acougue|padaria|atacadao|atacarejo|compras do mes|cesta basica)\b/],
];
const POR_CATEGORIA_AVATAR = { educacao: 'estudante', lazer: 'cinefilo', mercado: 'feirante' };
function avatarDoTema(intent, texto, acao) {
  if (!COM_TEMA.has(intent)) return null;
  const t = String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  for (const [a, rx] of TEMAS_AVATAR) if ((rx || FAZ_TUDO_TXT).test(t)) return intent === 'glossario' && a !== 'estudante' ? null : a;
  return (intent === 'registrar_gasto' && POR_CATEGORIA_AVATAR[acao?.categoryId]) || null;
}
const FAZ_TUDO_TXT = /\b(mecanic\w*|oficina|eletricist\w*|encanador\w*|encanamento|hidraulic\w*|pedreiro|pintor|marceneiro|chaveiro|conserto|consertar|reparo|reforma|manutencao|marido de aluguel|faz tudo|troca de oleo|vazamento|chuveiro|torneira|tomada|disjuntor|lampada|cano|pneu|bateria do carro|freio)\b/;

/** 2.3.5.1: a implicadinha do humor no começo de uma pesquisa (null no suave, com criança e às vezes no sorteio). */
function provocacao(humor, perfil, d, today, now, rng) {
  if (humor === 'suave') return null;
  const idade = idadeDe(perfil?.aniversario, today);
  const faixa = idade == null ? null : faixaEtaria(idade);
  if (faixa === 'crianca') return null;
  if (rng() > 0.75) return null; // não em toda pesquisa: implicância demais cansa
  const umaDa = lista => lista[Math.floor(rng() * lista.length) % lista.length];
  const acido = humor === 'acido' && faixa !== 'adolescente';
  if (!acido) return umaDa(PROVOCA_NORMAL);
  if (faixa === 'maduro' || faixa === 'senior') return umaDa(PROVOCA_ACIDO_MADURO);
  const mes = today.slice(0, 7);
  const gastos = (d.expenses || []).filter(e => String(e.date).startsWith(mes)).reduce((x, e) => x + (e.amountCents || 0), 0);
  const entradas = (d.incomes || []).filter(e => String(e.date).startsWith(mes) && !e.prevista).reduce((x, e) => x + (e.amountCents || 0), 0);
  if (!gastos && !entradas) return umaDa(PROVOCA_NORMAL);
  const txt = `este mês já saíram ${formatBRL(gastos)}${entradas ? ` e entraram ${formatBRL(entradas)}` : ' e nada entrou ainda'}`;
  return umaDa(PROVOCA_ACIDO).replace('{mes}', txt);
}

// nome próprio no começo da frase não vira minúscula (2.3.8)
const PROPRIOS = new Set([
  ...BANKS.flatMap(b => b.split(/\s+/)), ...MOEDAS_JOGOS.flatMap(m => m.jogo.split(/\s+/)),
  'Ibovespa', 'Bitcoin', 'Ethereum', 'Selic', 'IPCA', 'Pix', 'Robux', 'V-Bucks', 'Tesouro', 'C.A.O.S.', 'Caos',
].map(x => x.toLowerCase()));
function nomeProprio(palavra, accounts = []) {
  const w = String(palavra || '');
  if (!w || /\d/.test(w) || /^[A-ZÀ-Ú]{2,}/.test(w) || /[a-zà-ú][A-Z]/.test(w)) return true; // C6, CDI, JF, PicPay
  const lw = w.toLowerCase();
  // 3.9.1 (achado do Wally, 15/12: saía "Teste, De qual banco saiu?"): "de", "da", "do"… vêm de nomes como "Pão de
  // Açúcar", mas sozinhos nunca são nome próprio
  if (/^(de|da|do|das|dos|e|o|a|os|as|em|no|na)$/.test(lw)) return false;
  return PROPRIOS.has(lw) || (accounts || []).some(a => String(a.bank || '').toLowerCase().split(/\s+/).includes(lw)
    || String(a.nickname || '').toLowerCase().split(/\s+/).includes(lw));
}

// 3.4.7: o passo a passo do "acertar os bancos" (função pura: lê os dados congelados, devolve a próxima fala)
function acertoDasContas(espera, texto, tx, cancela, d) {
  const { fila } = espera;
  let { i, feitas } = espera;
  const item = k => {
    const f = fila[k];
    const x = f && (f.kind === 'entrada' ? d.incomes : d.expenses)?.find(e => e.id === f.id);
    return x ? { kind: f.kind, x } : null;
  };
  const fim = () => {
    if (!feitas.length) return { fato: 'Beleza, não mudei nada. Quando quiser, pergunta "tem lançamento sem banco?".', cru: true, sugestoes: [] };
    const linhas = feitas.map(f => `• ${f.resumo}`).join('\n');
    return { fato: `Fechado, ${feitas.length === 1 ? 'uma mudança' : `${feitas.length} mudanças`}:\n${linhas}\nConfere e confirma aí embaixo, que eu gravo tudo.`, cru: true, sugestoes: [],
      acao: { tipo: 'editar_contas', itens: feitas.map(({ resumo, ...f }) => f) } };
  };
  const pergunta = k => {
    let c = item(k);
    while (!c && k < fila.length) c = item(++k); // apagado no meio do caminho: pula
    if (!c) return fim();
    const n = `${k + 1}/${fila.length}`;
    const dm = `${Number(c.x.date.slice(8, 10))}/${Number(c.x.date.slice(5, 7))}`;
    const contas = (d.accounts || []).filter(a => (c.kind === 'gasto' || a.tipo !== 'cartao') && !a.paraQuem);
    return { fato: `(${n}) ${dm}: ${c.kind === 'entrada' ? 'entrada' : 'gasto'} "${nomeDoLancamento(c, d.categories)}", ${formatBRL(c.x.amountCents)}. ${c.kind === 'entrada' ? 'Caiu em qual conta?' : 'Foi em qual conta ou cartão?'}${c.x.note ? '' : ' Se quiser, junta o que foi (tipo "Nubank, presente da Ana").'}`,
      cru: true, sugestoes: [...contas.slice(0, 5).map(a => accountLabel(a)), c.kind === 'entrada' ? 'Em dinheiro' : 'Dinheiro', 'Pular', 'Parar'],
      aguardar: { ...espera, i: k, feitas } };
  };
  if (i < 0) {
    if (cancela) return { fato: 'Tranquilo. Quando quiser, pergunta "tem lançamento sem banco?" que eu mostro de novo.', cru: true, sugestoes: [] };
    if (/^(acertar|bora|sim|s|pode|vamos|vai|ok|beleza|claro|quero)\b/.test(tx)) return pergunta(0);
    return null;
  }
  if (/^(parar|para|chega|cancela|depois|deixa|esquece|so isso|acabou)\b/.test(tx)) return fim();
  const c = item(i);
  if (!c || /^(pular|pula|proximo|nao sei|sei la|nao lembro)\b/.test(tx)) return pergunta(i + 1);
  const dm = `${Number(c.x.date.slice(8, 10))}/${Number(c.x.date.slice(5, 7))}`;
  const nome = nomeDoLancamento(c, d.categories);
  const conta = contaDoLancamento(texto, d.accounts || [], c.kind);
  // o resto da resposta vira a descrição, se o lançamento não tinha ("Nubank, presente da Ana")
  // tira do começo o nome da conta e as palavras de ligação; o resto fica como a pessoa escreveu (com acento)
  const semAc = w => w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9+]/g, '');
  const pulaveis = new Set(['em', 'dinheiro', 'especie', 'no', 'na', 'pelo', 'pela', 'com', 'o', 'a', 'foi', 'caiu', 'entrou', 'paguei', 'cartao', 'conta', 'credito', 'debito', 'pix', 'era', 'e', 'de', 'do', 'da', 'mao',
    ...(conta ? [conta.bank, conta.nickname].filter(Boolean).flatMap(n => String(n).split(/\s+/).map(semAc)) : [])]);
  const palavras = String(texto).trim().split(/\s+/);
  let k0 = 0;
  while (k0 < palavras.length && (pulaveis.has(semAc(palavras[k0])) || !semAc(palavras[k0]))) k0++;
  const resto = palavras.slice(k0).join(' ').replace(/^[,.;:!\-\s]+|[.!\s]+$/g, '');
  const nota = !c.x.note && /[a-zà-ú]{3,}/i.test(resto) ? { note: (resto[0].toUpperCase() + resto.slice(1)).slice(0, 60) } : {};
  if (/\b(dinheiro|especie|na mao)\b/.test(tx) && !conta) {
    feitas = [...feitas, c.kind === 'gasto'
      ? { kind: c.kind, id: c.x.id, forma: 'dinheiro', ...nota, resumo: `"${nome}" (${dm}): em dinheiro` }
      : { kind: c.kind, id: c.x.id, semConta: true, ...nota, resumo: `"${nome}" (${dm}): em dinheiro, sem banco` }];
    return pergunta(i + 1);
  }
  if (!conta) {
    return { fato: c.kind === 'entrada' && contaDoLancamento(texto, d.accounts || [], 'gasto') ? 'Entrada não cai em cartão de crédito. Qual conta?' : 'Não achei essa conta. Toca num nome aí embaixo, ou em "Pular".',
      cru: true, sugestoes: pergunta(i).sugestoes, aguardar: { ...espera, i, feitas } };
  }
  feitas = [...feitas, { kind: c.kind, id: c.x.id, accountId: conta.id, ...formaDaTroca(texto, conta, c.kind), ...nota,
    resumo: `"${nome}" (${dm}): ${accountLabel(conta)}${nota.note ? `, "${nota.note}"` : ''}` }];
  return pergunta(i + 1);
}

function nomeAlerta(a) {
  switch (a.type) {
    case 'categoria_estourada': return `${a.categoryName} estourada`;
    case 'orcamento_80': return `${a.categoryName} em ${a.pct}%`;
    case 'ritmo_alto': return 'ritmo acima do orçamento';
    case 'credito_vai_estourar': return 'limite do crédito acabando';
    case 'credito_pesado': return `${a.pct}% dos gastos no crédito`;
    case 'mes_negativo': return 'saindo mais do que entrando';
    case 'conta_negativa': return `${a.accountName} no negativo`;
    case 'abaixo_do_piso': return `${a.accountName} abaixo do piso (${formatBRL(a.balanceCents)} de ${formatBRL(a.pisoCents)})`;
    case 'saldo_baixo': return `saldo baixo (menos de R$ 100): ${(a.contas || []).map(c => `${c.nome} ${formatBRL(c.saldoCents)}`).join(', ')}`;
    case 'categoria_pesando': return `${a.categoryName} levou ${a.pct}% do mês`;
    case 'piso_geral_estourado': return `média de segurança estourada em ${formatBRL(a.overCents)}`;
    case 'piso_geral_perto': return `média de segurança acaba em ${a.days} ${a.days === 1 ? 'dia' : 'dias'}`;
    case 'perto_do_piso': return `${a.accountName} perto do piso: faltam ${formatBRL(a.leftCents)}`;
    case 'delivery_repetido': return `${a.count} deliveries na semana`;
    case 'formiguinha': return `${a.count} gastinhos somando ${formatBRL(a.totalCents)}`;
    case 'sem_registro': return `${a.days} dias sem anotar`;
    case 'compromisso_vence': return `${a.nome} vence ${a.days === 0 ? 'hoje' : a.days === 1 ? 'amanhã' : `em ${a.days} dias`}`;
    case 'compromisso_atrasado': return `${a.nome} venceu dia ${a.dia}`;
    case 'plano_do_mes': return `este mês tem ${a.nome}`;
    case 'conta_de_outro': return `${a.nome} (quem paga: ${a.quem}) ainda sem marcar como pago`; // 2.8.6
    case 'confira_banco': return `conferir o saldo de ${a.accountName}`;
    case 'a_receber': return `${formatBRL(a.totalCents)} a receber`;
    case 'cofrinho_sem_rende': return `${a.accountName} sem o rendimento informado (quanto % do CDI ele rende?)`; // 3.5.3
    case 'sem_conta': return `${a.count} ${a.count === 1 ? 'lançamento' : 'lançamentos'} sem banco`; // 3.4.7
    case 'cartao_limite': return `${a.accountName} com ${a.pct}% do limite`;
    case 'auditor_assinatura': return `${a.nome} ainda vale a pena?`;
    case 'cartao_vence': return `fatura do ${a.accountName} vence ${a.days === 0 ? 'hoje' : a.days === 1 ? 'amanhã' : `em ${a.days} dias`}`;
    default: return a.type;
  }
}

export function emocaoDoMomento(memory, mood = DEFAULT_MOOD, now = Date.now()) {
  const m = normalizarMem(memory, now);
  const e = emocaoEstavel(m.emocoes, MOODS[mood] ? mood : DEFAULT_MOOD, now, m.estab).emocao; // só lê, não conta fala
  return { emocao: e, aparencia: rostoDe(e), rosto: m.rostoUltimo };
}

/** Rosto pra um momento sem fala (ex.: "pensando" enquanto a IA online responde). Não muda a memória. */
export function rostoAvulso(evento, { mood = DEFAULT_MOOD, memory, now = Date.now(), rng = Math.random, texto = null } = {}) {
  const m = normalizarMem(memory, now);
  return escolherRosto({ emocao: 'calmo', evento, humor: MOODS[mood] ? mood : DEFAULT_MOOD, memoria: m.rosto, rng, livre: true, texto }).rosto;
}

// 3.1.9 (JF, 07/12: "me senti ofendido, não gostei… ela pode passar esse feedback pro servidor; assim a gente controla
// o que a galera está gostando"): toda zoeira (leve e pesada) com o gatilho de onde veio, pra achar qual piada estava
// na última fala. O reporte leva só o texto-modelo da piada (o mesmo pra todo mundo) e o tipo da fala: nada da pessoa.
const ZOEIRAS = (() => {
  const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const out = [];
  for (const [g, def] of Object.entries(GERADORES)) {
    for (const [slot, baldes] of Object.entries(def)) {
      if (slot === 'moldes' || !baldes || Array.isArray(baldes)) continue;
      for (const balde of ['zoeira_leve', 'humor_acido']) {
        for (const t of baldes[balde] || []) out.push({ g, balde, t, re: new RegExp(t.split(/\{\w+\}/).map(esc).join('.+?')) });
      }
    }
  }
  return out;
})();
/** Piadas (zoeira leve ou pesada) que aparecem num texto, com o gatilho e o balde. Pura. */
export function zoeirasNaFala(texto) {
  const t = String(texto || '');
  return t ? ZOEIRAS.filter(z => z.re.test(t)).map(({ g, balde, t: modelo }) => ({ g, balde, t: modelo })) : [];
}
const OFENDEU_RE = /\b(me senti ofendid[oa]|fiquei ofendid[oa]|me ofendeu|(isso|essa) (foi|e) ofensiv[oa]|que ofensivo|pegou (muito )?pesado|passou do ponto|passou dos limites|nao gostei (disso|dessa|desse|da piada|da brincadeira|do que (voce|vc) (disse|falou))|nao curti (essa|isso|a piada|a brincadeira)|nao teve graca)\b/;
const GOSTOU_RE = /\b(essa foi boa|boa essa|gostei da piada|gostei dessa|morri de rir|rachei|kkkk+|hahaha+)\b/;
const ZOEIRA_RECENTE = 30 * 60_000;
/** Guarda as piadas da fala (pro "me ofendeu" saber qual foi). */
function lembrarZoeira(mem, textos, now, evento = null) {
  const achadas = textos.flatMap(zoeirasNaFala);
  return { ...mem, ultimaZoeira: { em: now, evento, trechos: achadas.map(z => ({ g: z.g, balde: z.balde, t: z.t })) } };
}

// 3ª lei: erro dentro do narrador vira silêncio, nunca trava o app.
export const reagir = protegido('reagir', (eventos, o = {}) => {
  const r = reagirBruto(eventos, o);
  return r.fala ? { ...r, memoria: lembrarZoeira(r.memoria, [r.fala.texto], o.now ?? Date.now(), r.fala.evento) } : r;
}, (ev, o = {}) => ({ fala: null, memoria: o.memory ?? memoriaInicial() }));

/** 3.1.9: "me senti ofendido" / "essa foi boa" sobre a última piada. Devolve a resposta ou null (segue a conversa). */
function feedbackDaZoeira(texto, dados, opcoes) {
  const { mood = DEFAULT_MOOD, memory, now = Date.now(), rng = Math.random, perfil = null } = opcoes;
  const t = String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const ofendeu = OFENDEU_RE.test(t);
  const gostou = !ofendeu && GOSTOU_RE.test(t);
  if (!ofendeu && !gostou) return null;
  let mem = normalizarMem(memory, now);
  const z = mem.ultimaZoeira && now - mem.ultimaZoeira.em < ZOEIRA_RECENTE ? mem.ultimaZoeira : null;
  const trechos = z?.trechos || [];
  if (gostou && !trechos.length) return null; // "kkkk" sem piada antes: conversa normal
  const humor = MOODS[mood] ? mood : DEFAULT_MOOD;
  if (ofendeu) mem = { ...mem, vetadas: [...new Set([...(mem.vetadas || []), ...trechos.map(x => x.t)])].slice(-60), ultimaZoeira: null };
  else mem = { ...mem, ultimaZoeira: null };
  const emocao = ofendeu ? 'vergonha' : 'feliz';
  const gat = ofendeu ? (trechos.length ? 'ofendido' : 'ofendido_sem') : 'gostou';
  const m = montar(gat, {}, { humor, emocao, mem, now, rng, perfil });
  mem = { ...mem, gerador: m.gerador, emocoes: sentir(mem.emocoes, gat, now) };
  const r = rostoPara(mem, { emocao, evento: ofendeu ? 'nao_entendi' : 'elogio', humor, now, rng, direto: true });
  return {
    fala: {
      texto: m.texto, emocao, rosto: r.rosto, sugestoes: [], acao: null, entendeu: true, intent: ofendeu ? 'ofendido' : 'gostou',
      // o app manda pro servidor (sem nome, sem valor, sem conta: só o modelo da piada, de onde ela veio e o humor)
      feedback: { tipo: ofendeu ? 'ofendeu' : 'gostou', evento: z?.evento || trechos[0]?.g || null, humor, trechos: trechos.map(x => x.t).slice(0, 3) },
    },
    memoria: r.mem,
  };
}
// 2.3.6.10 (JF, 25/11: "Rapaz, JF, quer comida japonesa?"): o bordão é "Rapaz…" (com reticências, não vírgula), e
// depois dele não vem o nome: "Rapaz… JF," é como chamar a pessoa duas vezes. Vale pra fala dele e pra da IA online.
// 2.8.7 (JF, 10/12: "ele fica 'rapaz, criador'… se ele já falou rapaz, ele já entrou na conversa; é como se tivesse me
// chamando 2 vezes"): também sai o chamamento ("criador", "chefe", "meu brother"…), e depois do "Rapaz…" a fala quebra a
// linha, como o JF faz: "rapaz...", uma pausa, e aí o que ele quer dizer.
const CHAMAMENTOS = ['meu criador', 'criador', 'chefe', 'chefia', 'patrão', 'patrao', 'meu brother', 'brother', 'mano', 'meu mano', 'parceiro', 'meu parceiro', 'meu amigo', 'amigo', 'cara', 'véi', 'vei', 'meu chapa', 'chapa', 'galera', 'pessoal']; // 3.1.6.1 (Code, 24/12): "galera," também é chamamento
export function ajeitarRapaz(texto, nome = null) {
  let t = String(texto ?? '');
  const m = t.match(/^\s*rapaz(?![\p{L}\d])\s*(?:\.{2,}|…|[,!.])?\s*/iu);
  if (!m) return t;
  let resto = t.slice(m[0].length);
  const esc = n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // o nome da pessoa sai com ou sem vírgula; o chamamento genérico só sai quando vem com vírgula/pausa ("criador, …")
  for (let i = 0; i < 2; i++) {
    const quem = [nome, '{nome}'].filter(Boolean).map(esc);
    if (quem.length) resto = resto.replace(new RegExp(`^(?:${quem.join('|')})\\s*[,!.:…]?\\s*`, 'i'), '');
    resto = resto.replace(new RegExp(`^(?:${CHAMAMENTOS.map(esc).join('|')})\\s*(?:[,!:…]|\\.{2,})\\s*`, 'i'), '');
  }
  resto = resto.replace(/^\p{Ll}/u, c => c.toUpperCase());
  return resto ? `Rapaz…\n${resto}` : 'Rapaz…';
}

export const conversar = protegido('conversar', (texto, dados, o = {}) => {
  const fb = feedbackDaZoeira(texto, dados, o);
  if (fb) return fb;
  const r = conversarBruto(texto, dados, o);
  return { ...r, memoria: lembrarZoeira(r.memoria, [r.fala?.texto, r.fala?.posTexto].filter(Boolean), o.now ?? Date.now(), r.fala?.intent || null) };
}, (t, d, o = {}) => ({
  fala: { texto: 'Deu um curto aqui dentro. Tenta de novo?', emocao: 'calmo', rosto: null, sugestoes: SUGESTOES.slice(0, 3), acao: null, entendeu: false },
  memoria: o.memory ?? memoriaInicial(),
}));
export { nomeAlerta };

/**
 * Depois de um gasto confirmado (16/11): às vezes ele pergunta "valeu a pena?". Devolve { fala, memoria } ou fala null.
 * A resposta da pessoa volta pelo conversar() (memória "aguardando"); nada é gravado nos dados.
 */
export const curiosidadeDoGasto = protegido('curiosidadeDoGasto', (gasto, { memory, now = Date.now(), rng = Math.random } = {}) => {
  const mem = normalizarMem(memory, now);
  const p = perguntaCuriosa(congelar(gasto), mem, { now, rng });
  if (!p) return { fala: null, memoria: mem };
  return { fala: { texto: p.texto, sugestoes: p.sugestoes, intent: 'curiosidade' }, memoria: p.memoria };
}, (g, o = {}) => ({ fala: null, memoria: o.memory ?? memoriaInicial() }));

/** Fala avulsa de um gatilho (ex.: as perguntas do primeiro acesso). Devolve { texto, memoria }. */
export const falaAvulsa = protegido('falaAvulsa', (gatilho, vars = {}, { mood = DEFAULT_MOOD, memory, now = Date.now(), rng = Math.random, perfil = null } = {}) => {
  const humor = MOODS[mood] ? mood : DEFAULT_MOOD;
  const mem = normalizarMem(memory, now);
  const est = emocaoEstavel(mem.emocoes, humor, now, mem.estab);
  const emocao = est.emocao;
  const r = montar(gatilho, vars, { humor, emocao, mem, now, rng, perfil });
  return { texto: r.texto, memoria: { ...mem, estab: est.estab, gerador: r.gerador } };
}, (g, v, o = {}) => ({ texto: '', memoria: o.memory ?? memoriaInicial() }));
