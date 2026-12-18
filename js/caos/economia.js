// Dicas de economia na loja (C.A.O.S. 3.2.3, JF, 07/12, no Atacadão: "às vezes sai mais barato pagar com o cartão do
// estabelecimento… e você ganha desconto se for do clube, tipo o Clube Extrabom, Clube Carrefour, Clube Carone. Ele pode
// fazer uma piada: a gente sempre foge do 'quer fazer o cartão da loja?'"). Função pura, sem rede: só texto.
// O texto fala em "às vezes" e "pergunta no caixa" porque desconto muda de loja pra loja; ele nunca promete valor.

// Redes de mercado que têm cartão próprio e/ou clube/app de desconto. `re` lê o texto já sem acento e em minúsculas.
// `cartao` = nome como aparece na lista de bancos (pra saber se a pessoa já tem); `clube` = como a loja chama.
import { CORRIDA, corridasDoMes } from './mobilidade.js'; // 4.0.1: o toque da 8ª corrida do mês
export const REDES = Object.freeze([
  // 3.2.5 (JF, 07/12: "o Atacadão tem um aplicativo de desconto: baixa, instala, ativa e pronto"): `app: true` = o
  // "clube" é um app gratuito de ofertas (o texto fala em baixar e ativar, não em CPF no caixa)
  { nome: 'Atacadão', re: /\batacadao\b/, cartao: 'Cartão Atacadão', clube: 'o app do Atacadão', app: true },
  { nome: 'Carrefour', re: /\bcarrefour\b/, cartao: 'Cartão Carrefour', clube: 'o app Meu Carrefour', app: true },
  { nome: 'Assaí', re: /\bassai\b/, cartao: 'Passaí (Assaí)', clube: 'o app Meu Assaí', app: true },
  // 3.3.6 (JF, 08/12: "no Sam's Club só compra quem é sócio"; conferido: associação com anuidade, e o cartão de crédito
  // deles é à parte). Também escrito "Sans Club". Ele não diz o valor da anuidade (muda e tem promoção).
  { nome: "Sam's Club", re: /\bsam.?s( club)?\b|\bsans club\b/, cartao: "Cartão Sam's Club",
    dica: "o Sam's Club é clube de compras: só passa no caixa quem é sócio, e a associação tem anuidade (o cartão de crédito deles é outra coisa, à parte). Faz a conta: só compensa se a economia no ano passar da anuidade." },
  { nome: 'Pão de Açúcar', re: /\bpao de acucar\b/, cartao: 'Cartão Pão de Açúcar', clube: 'o programa de fidelidade deles' },
  { nome: 'Extra', re: /\b(mercado extra|supermercado extra|hiper extra|no extra)\b(?! ?bom)/, cartao: 'Cartão Extra', clube: 'o Clube Extra' },
  { nome: 'Extrabom', re: /\bextra ?bom\b/, clube: 'o Clube Extrabom' }, // 3.3.3 (JF, 08/12): também escrito "Extra Bom"
  { nome: 'Carone', re: /\bcarone\b/, clube: 'o Clube Carone' },
  { nome: 'Muffato', re: /\b(muffato|max atacadista)\b/, cartao: 'Crediffato (Muffato)' },
  { nome: 'Zaffari', re: /\bzaffari\b/, cartao: 'Zaffari Card' },
  { nome: 'GBarbosa', re: /\b(gbarbosa|g barbosa|bretas)\b/, cartao: 'Cartão Cencosud (GBarbosa, Bretas)' },
  { nome: 'Mateus', re: /\b(mateus|mix mateus)\b/, cartao: 'Mateuscard (Mateus)' },
  // 3.3.7 (JF, 08/12: "as Americanas oferecem cartão também, às vezes pode ser bom, vale dar uma olhada"; conferido: o
  // cartão Americanas (Cliente A) dá parcelamento sem juros e desconto na loja, mas tem tarifa: o texto manda olhar)
  { nome: 'Americanas', na: 'Na', re: /\b(lojas )?americanas( express)?\b/, cartao: 'Cartão Americanas' },
  { nome: 'Supermercados BH', re: /\b(supermercados? bh|bh supermercados?)\b/, cartao: 'Cartão Supermercados BH' },
  // 3.2.5 (JF, 07/12: "delivery também: 99, iFood… toda essa galera tem seus clubes"): apps de entrega e corrida.
  // `pago: true` = assinatura mensal: a dica usa a conta da própria pessoa (quantas vezes usou), porque clube pago só
  // compensa pra quem usa muito. A 99 entra só com cupons: não confirmei um clube dela, então ele não promete.
  { nome: 'iFood', re: /\b(i ?food)\b/, clube: 'o Clube iFood', pago: true, clubeRe: /\bclube (do )?i ?food\b/, beneficio: 'entrega grátis e cupons' },
  { nome: 'Rappi', re: /\brappi\b/, clube: 'o Rappi Prime', pago: true, clubeRe: /\brappi prime\b/, beneficio: 'entrega grátis' },
  { nome: 'Uber', re: /\buber( ?eats| one)?\b/, clube: 'o Uber One', pago: true, clubeRe: /\buber one\b/, beneficio: 'até 10% de volta em créditos Uber nas corridas, que vencem, e combo com o Clube iFood' }, // 3.9.2 (JF, 16/12, pesquisado: o Uber Eats de comida saiu do Brasil em 2022; o delivery da Uber hoje é do iFood)
  // 3.2.6 (JF, 08/12, conferido na internet: Meli+ tem plano com frete grátis e cashback, com Disney+ no Total e Netflix,
  // HBO Max, Disney+ e Apple TV+ no Mega; o Mercado Play é grátis com anúncio e o Meli+ libera parte do catálogo; a
  // Shopee VIP saiu em 29/04/2026 com frete grátis e cupons por mês). Preço muda toda hora: ele não diz valor.
  { nome: 'Mercado Livre', re: /\b(mercado livre|meli)\b/, clube: 'o Meli+', pago: true, clubeRe: /\bmeli ?(\+|mais|plus)/,
    beneficio: 'frete grátis e cashback; os planos maiores ainda trazem streaming (Disney+ no Total; Netflix, HBO Max, Disney+ e Apple TV+ no Mega) e parte do catálogo do Mercado Play' },
  { nome: 'Shopee', re: /\bshopee\b/, clube: 'a Shopee VIP', pago: true, clubeRe: /\bshopee vip\b/, beneficio: 'frete grátis e cupons todo mês' },
  // 3.3.3 (JF, 08/12: "tá comprando muito na Amazon? tem o Prime… e considere o cartão Amazon, alivia a fatura do cartão
  // principal"; conferido na internet: cartão Bradescard Mastercard, sem anuidade, devolve pontos nas compras da Amazon,
  // mais pra quem é Prime). Limite e parcelas dependem da análise e da oferta: ele não promete valor.
  { nome: 'Amazon', re: /\bamazon\b/, clube: 'o Amazon Prime', pago: true, clubeRe: /\b(amazon )?prime\b(?! ?video)/, beneficio: 'frete grátis mais rápido e o Prime Video',
    cartao: 'Cartão Amazon', sobreCartao: 'é sem anuidade e devolve pontos nas compras da Amazon (mais ainda pra quem é Prime). Usado só pra Amazon, ele tira essas compras da fatura do seu cartão principal. Antes de parcelar, confere no fechamento do pedido se tem juros' },
  // 4.0.3 (JF, 17/12, print do Pix "Para GOWD" de um jogo na Epic Games): a GOWD é quem recebe o Pix pela loja. Não achei
  // confirmação de que ela só atende a Epic, então ele vai em Jogos e avisa que dá pra trocar se foi outra loja.
  // 4.0.4 (JF, 17/12, o mesmo comprovante pago no crédito): o aviso diz "pagamento", não "Pix" (a GOWD recebe dos dois jeitos).
  { nome: 'GOWD', re: /\bgowd\b/, aviso: 'Pagamento pra GOWD costuma ser compra de jogo (a Epic Games recebe por ela), por isso foi em Jogos. Se foi outra loja, é só trocar a categoria. Se foi na Epic, de 5% a 20% voltam em Recompensas Epic pro próximo jogo.' },
  // 4.0.3 (JF, 17/12, prints da loja e do pagamento da Epic): compra qualificável devolve de 5% a 20% em Recompensas
  // Epic (num jogo de R$ 14,59 a tela mostrou R$ 0,73, os 5%), que só servem pra outras compras na própria Epic. Ele lembra disso pra pessoa não esquecer o saldo parado lá.
  { nome: 'Epic Games', re: /\bepic( games| store)?\b/, dica: 'na Epic Games, cada compra qualificável devolve de 5% a 20% em Recompensas Epic (a tela do pagamento mostra quanto). Esse saldo só vale lá dentro: usa no próximo jogo antes de pagar do bolso.' },
  // 4.0.5 (JF, 17/12, print da página dos Pontos Steam: "20 pontos a cada R$ 1,00", "personalizar a sua presença no
  // Steam"): diferente da Epic, os pontos não viram desconto (conferido na internet em 17/12: só itens de perfil). Ele avisa pra ninguém comprar jogo só pra ganhar ponto.
  { nome: 'Steam', re: /\bsteam\b(?! ?deck)/, dica: 'na Steam, cada R$ 1 vira 20 Pontos Steam: comprar jogo dá ponto, mas ponto não compra jogo nem dá desconto; só enfeita o perfil (avatar, fundo, prêmios). Não vale comprar jogo pra ganhar ponto.' },
  { nome: 'Multishow', re: /\bmultishow\b/, clube: 'o clube de ofertas do Multishow' }, // JF, 08/12 (rede que ele conhece)
  { nome: 'Comper', re: /\b(comper|fort atacadista)\b/, clube: 'o Clube Mais' }, // 3.2.6: Comper e Fort, clube no CPF
  // 3.3.3 (JF, 08/12: "farmácias também dão desconto pelo app ou no clube; dando o CPF"; conferido na internet). Em 2026
  // a Justiça condenou a Raia Drogasil por condicionar desconto ao CPF: o texto diz que o CPF é escolha da pessoa.
  // 3.4.1 (JF, 08/12: "farmácia, se tem o farmacêutico, deixa ele avisar"): dica de farmácia vem com o Farmacêutico.
  { nome: 'Pague Menos', assunto: 'cuidado_saude', re: /\bpague ?menos\b/, dica: 'a Pague Menos tem o Cliente Ouro, programa de fidelidade de graça, e o app deles tem cashback e desconto só seu. Vale se cadastrar se você compra lá sempre.' },
  { nome: 'Drogasil', assunto: 'cuidado_saude', re: /\b(drogasil|droga ?raia|raia)\b/, dica: 'a Drogasil e a Droga Raia têm o programa Mais Saúde, com pontos Stix que viram desconto no caixa. É de graça, pelo app ou na loja. Dar o CPF é escolha sua.' },
  { nome: 'Pacheco', assunto: 'cuidado_saude', re: /\b(drogarias? pacheco|pacheco|drogaria sao paulo)\b/, dica: 'na Pacheco (e na Drogaria São Paulo, do mesmo grupo) tem desconto de laboratório em remédio, ativado pelo CPF, e cupom no app. Antes de pagar, pergunta no caixa se o seu remédio entra.' },
  // 3.3.3 (JF, 08/12: "postos também dão desconto se abastecer pelo app: Ipiranga, Shell, Petrobras"; conferido na
  // internet: Km de Vantagens/Abastece Aí, Shell Box, Premmia com cupons; a ALE é pela Livelo). O Atlântica eu não confirmei.
  { nome: 'Ipiranga', assunto: 'combustivel', re: /\b(ipiranga|ampm|am pm)\b/, dica: 'o Ipiranga tem o Km de Vantagens: pagando pelo app Abastece Aí você junta pontos que viram desconto no combustível. É de graça.' },
  { nome: 'Shell', assunto: 'combustivel', re: /\bshell\b/, dica: 'pagando pelo app Shell Box você junta pontos e às vezes pega desconto no combustível. É de graça; só fica de olho que os pontos vencem.' },
  { nome: 'Petrobras', assunto: 'combustivel', re: /\b(petrobras|posto br|postos br|br mania)\b/, dica: 'nos postos Petrobras tem o Premmia: pelo app você junta pontos e recebe cupom de desconto no abastecimento. É de graça.' },
  { nome: 'Ale', assunto: 'combustivel', re: /\b(posto ale|postos ale|ale combustiveis)\b/, dica: 'nos postos ALE o desconto é pela Livelo: no app da Livelo você cadastra o cartão e escolhe entre juntar pontos ou ganhar desconto no abastecimento.' },
  // 3.3.8 (JF, 08/12, print da App Store): app Mais Vantagens Atlântica (ClubPetro). 3.3.9 (JF, 08/12, cliente de
  // muitos abastecimentos): pede no caixa pra mandar os pontos pro CPF; os pontos vencem todo mês; troca por número de
  // sorteio (tanque cheio, carro zero) ou por desconto no litro, uns 10 centavos (ele diz "uns", porque pode mudar).
  { nome: 'Atlântica', assunto: 'combustivel', re: /\b(posto|postos|rede) atlantica\b/, dica: 'no Atlântica, pede pra mandar os pontos pro teu CPF e acompanha no app Mais Vantagens Atlântica. Os pontos vencem todo mês, então usa logo: dá pra trocar por desconto no litro (uns 10 centavos) ou por número de sorteio (tanque cheio, até carro zero). Se a ideia é economizar, o desconto no litro é o certo; sorteio é sorte.' },
  // 3.4.0 (JF, 08/12: "franquias de fast food: Subway, McDonald's, Bob's, Burger King, Giraffas"; conferido: app do
  // Méqui com cupons e o Meu Méqui de pontos; Clube BK de pontos + cupons no app). Subway, Bob's e Giraffas eu não
  // confirmei programa: a dica só manda olhar o app.
  { nome: "McDonald's", re: /\b(mc ?donald.?s?|mequi)\b/, dica: 'antes de pedir no Méqui, abre o app: tem aba de cupons, e o Meu Méqui junta pontos em toda compra (até no balcão) que viram lanche. É de graça.' },
  { nome: 'Burger King', re: /\b(burg?u?er king|bk)\b/, dica: 'o Burger King tem o Clube BK, de graça: junta pontos em toda compra e troca por produto. E o app tem cupom quase todo dia (só não soma com os pontos na mesma compra).' },
  { nome: 'Subway', re: /\bsubway\b/, dica: 'vale abrir o app do Subway antes de pedir e olhar se tem cupom ou oferta do dia.' },
  // 3.4.2 (JF, 08/12, prints da App Store: "no Bob's tem sim, é o Bob's Fã"): app Bob's Brasil com cupons e o Bob's Fã;
  // Giraffas com aba de cupons; Habib's com o Habibers (1 ponto por real, CPF no caixa); KFC com cupom no app (programa de
  // pontos ainda não saiu no Brasil); Cacau Show com o Cacau Lovers; Keeta, app de delivery novo, com cupom de boas-vindas.
  { nome: "Bob's", re: /\bbob.?s\b/, dica: "no app do Bob's você entra no Bob's Fã, de graça: tem cupom de desconto e oferta só do app. Abre antes de pedir." },
  { nome: 'Giraffas', re: /\bgiraf+as\b/, dica: 'o app do Giraffas tem aba de cupons e descontos só do app. Abre antes de pedir, é de graça.' },
  { nome: "Habib's", re: /\bhabib.?s\b/, dica: "o Habib's tem o Habibers, de graça: cada real vira ponto (dá o CPF no caixa ou pede pelo app) e os pontos viram esfiha e outros produtos. Os pontos vencem, então troca logo. O app também tem cupom." },
  // 3.4.3 (JF, 08/12: "o Dominus tem em Itaparica, Vila Velha e na Serra"): app do Domino's Brasil com cupom e promoção só do app
  // (programa de pontos próprio não achei). Glovo saiu do Brasil em 2019 e o TheFork não tem notícia firme de que ainda funciona aqui: ficam de fora.
  { nome: "Domino's", re: /\bdomino.?s\b|\bdominus\b/, dica: "o app do Domino's tem cupom e promoção que só valem no app ou no site. Abre antes de pedir." },
  { nome: 'KFC', re: /\bkfc\b/, dica: 'o app do KFC tem cupom e oferta só do app. Abre antes de pedir.' },
  // 3.8.7 (JF, 15/12, foto da placa na mesa do Divino Fogão: "Clube Divino: cadastre-se e ganhe 10% de volta em cada
  // compra", com QR code). O que a placa diz, e só isso (regra de uso e validade do saldo ele não promete)
  { nome: 'Divino Fogão', re: /\b(divino fogao|clube divino)\b/, dica: 'o Divino Fogão tem o Clube Divino: é só se cadastrar pelo QR code da plaquinha da mesa e ganhar 10% de volta em cada compra. Vale pra quem almoça lá sempre.' },
  { nome: 'Cacau Show', re: /\bcacau show\b/, dica: 'a Cacau Show tem o Cacau Lovers, de graça: toda compra junta "cacaus" que viram desconto e brinde. Cadastra pelo app e dá o CPF no caixa.' },
  { nome: 'Keeta', re: /\bkeeta\b/, dica: 'a Keeta costuma dar cupom de boas-vindas pra quem é novo e entrega grátis em muito restaurante. Ainda não chega em toda cidade; compara o preço com o iFood antes de pedir.' },
  { nome: '99', re: /(\b99 ?(food|pop|pay|taxi|moto)\b|\b(na|da|pela) 99\b(?! ?(reais|real|conto|pila))|^99$)/, cupons: true },
  // 3.8.8 (JF, 15/12: "se existe clube, se existe benefícios, ele pode sugerir, mas sem prometer nada"): shoppings do ES
  // e tags de carro, conferidos nos sites deles em 15/12. Sem preço e sem promessa: benefício muda de pessoa pra pessoa e
  // de campanha pra campanha. Ficam no fim da lista: "Divino Fogão no Shopping Vitória" dá a dica do restaurante.
  // SV Privilège: pontos pelas compras no shopping, no app; as categorias pedem gasto alto por mês (o JF: "pra mim é caro").
  { nome: 'Shopping Vitória', re: /\b(shopping vitoria|sv privilege)\b/, dica: 'o Shopping Vitória tem o SV Privilège, no app do shopping: as compras de lá viram pontos que podem dar vantagens, até no estacionamento. Só que as categorias pedem um gasto alto todo mês: compensa pra quem já compra muito lá, nunca pra gastar mais só pra subir de nível. As regras ficam no app.' },
  { nome: 'Shopping Vila Velha', re: /\bshopping vila velha\b/, dica: 'o app do Shopping Vila Velha costuma ter desconto em loja e no estacionamento, e campanha de "compre e ganhe" cadastrando a nota. Dá uma olhada antes de ir; as regras mudam a cada campanha.' },
  { nome: 'Shopping Praia da Costa', re: /\bshopping praia da costa\b/, dica: 'o Shopping Praia da Costa faz campanha de vez em quando em que a nota cadastrada no app ou no site vira brinde ou sorteio. Guarda a nota e confere se tem alguma rolando.' },
  // Mestre Álvaro e Moxuara são do grupo Sá Cavalcante: Sá App, CPF na nota e cadastro das notas no app
  { nome: 'Shopping Mestre Álvaro', re: /\bshopping mestre alvaro\b/, dica: 'o Shopping Mestre Álvaro tem o Sá App: com o CPF na nota e as notas cadastradas no app, dá pra entrar nas campanhas e vantagens do shopping. As regras mudam, confere no app.' },
  { nome: 'Shopping Moxuara', re: /\b(shopping )?moxuara\b/, dica: 'o Shopping Moxuara tem o Sá App: com o CPF na nota e as notas cadastradas no app, dá pra entrar nas campanhas e vantagens do shopping. As regras mudam, confere no app.' },
  // Tags: a mensalidade só compensa pra quem usa muito; tem opção sem mensalidade (inclusive por banco)
  { nome: 'Sem Parar', re: /\bsem parar\b/, dica: 'a Sem Parar tem um clube de benefícios no app, de graça (cashback em posto e desconto em parceiro). Confere o seu plano: mensalidade só compensa pra quem usa muito pedágio e estacionamento, e tem plano e banco que dão a tag sem mensalidade.' },
  { nome: 'ConectCar', re: /\bconect ?car\b/, dica: 'na ConectCar, confere o seu plano: tem opção que só cobra mensalidade no mês em que a tag é usada, e versão pré-paga. Mensalidade só compensa pra quem usa muito; alguns bancos dão a tag sem mensalidade pros clientes.' },
  { nome: 'Veloe', re: /\bveloe\b/, dica: 'na Veloe, confere o seu plano e as taxas no app: mensalidade só compensa pra quem usa pedágio e estacionamento sempre. Compara com outras tags: tem opção sem mensalidade.' },
  { nome: 'Taggy', re: /\btaggy\b/, dica: 'a Taggy se apresenta sem adesão e sem mensalidade: vale conferir no app se continua assim e se o estacionamento que você usa aceita.' },
  // Pedágio ou estacionamento de quem ainda não tem tag: a ideia, uma vez por mês, sem empurrar
  { nome: 'Tag de pedágio', re: /\b(pedagio|estacionamento)\b/, clubeRe: /\b(sem parar|conect ?car|veloe|taggy|tag)\b/, dica: 'quem passa sempre por pedágio ou estacionamento pode ganhar com uma tag no carro (Sem Parar, ConectCar, Veloe, Taggy): passa direto e algumas dão pontos ou cashback. Mas compara: mensalidade só vale pra quem usa muito, e tem opção sem mensalidade, até pelo banco.' },
]);

export const SPARCELADO = /\b(s ?parcelado|shopee (pay )?parcelad[oa]|parcelado da shopee|spaylater)\b/;
export const AVISO_SPARCELADO = 'De olho no SParcelado: é um crédito da própria Shopee e, parcelando, quase sempre tem juros (e a taxa muda de pessoa pra pessoa). Antes de confirmar, olha o custo total no app; se der, compra à vista ou no cartão sem juros. E atrasar a parcela trava a conta da Shopee.';

const norm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** 3.4.0 (JF, 08/12: "posto é com o frentista, não com o economista"): de quem é a dica dessa compra (o avatar). */
export function assuntoDaDica(texto) {
  return redeDoTexto(texto)?.assunto || 'plano_economizar';
}

/** 3.4.0: o mesmo, a partir do texto pronto da dica (a da abertura do app só devolve texto). */
export function assuntoDoTextoDaDica(txt) {
  return REDES.find(r => r.assunto && r.dica && String(txt || '').includes(r.dica))?.assunto || 'plano_economizar';
}

/** Rede citada no texto (ou null). */
export function redeDoTexto(texto) {
  const t = norm(texto);
  return REDES.find(r => r.re.test(t)) || null;
}

// A ironia que o JF pediu: a vida toda dizendo "não, obrigado" pro cartão da loja (10 falas, regra do 0 e 5)
const IRONIA_CARTAO = [
  'Sabe aquele "quer fazer o cartão da loja?" que a gente sempre recusa? Às vezes é ele que dá o desconto maior. Irônico, né?',
  'A vida toda fugindo do moço do cartão da loja… e às vezes é justamente ele que deixa a compra mais barata.',
  'Plot twist: às vezes o cartão da loja, aquele que você sempre recusa no caixa, é o que tem o preço melhor.',
  'Eu sei, eu sei: "cartão da loja, não, obrigado". Mas tem loja que dá preço melhor pra quem paga com ele.',
  'Quem diria que o vendedor insistente do cartão às vezes tava querendo te ajudar, né?',
  'Pagar com o cartão da própria loja às vezes sai mais barato. Até eu fiquei surpreso.',
  'Dica de amigo, com ironia de brinde: às vezes o cartão da loja dá desconto que cartão de banco nenhum dá.',
  'Aquele cartão que te oferecem toda vez no caixa? Às vezes ele vale a pena. Odeio admitir.',
  'O cartão da loja tem fama de vilão, mas às vezes é o herói do desconto.',
  'Recusar o cartão da loja virou esporte nacional. Só que às vezes ele dá o melhor preço da gôndola.',
];
const CUIDADO_CARTAO = 'Só compensa se pagar a fatura inteira em dia: juros de cartão comem qualquer desconto.';

/**
 * Dica pra uma compra numa rede conhecida. `jaTem`: a pessoa já tem o cartão dessa rede cadastrado. `pagouComEle`: a
 * compra foi nele. `seed`: número qualquer (o valor da compra) pra variar a fala sem sorteio. Devolve texto ou null.
 */
export function dicaDaRede(rede, { jaTem = false, pagouComEle = false, seed = 0, uso = null } = {}) {
  if (!rede) return null;
  if (rede.pago || rede.cupons) return dicaDoApp(rede, uso, jaTem);
  if (rede.aviso) return rede.aviso; // 4.0.3: recado de quem recebe o pagamento (não é dica de economia)
  if (rede.dica) return `Dica de economia: ${rede.dica}`; // 3.3.3: farmácia e posto
  if (pagouComEle) return rede.clube ? `E se ainda não entrou ${no(rede.clube)}, vale: desconto de membro em cima do desconto do cartão.` : null;
  const partes = [];
  if (rede.cartao && !jaTem) {
    partes.push(`${IRONIA_CARTAO[Math.abs(seed) % IRONIA_CARTAO.length]} ${rede.na || 'No'} ${rede.nome}, pergunta no caixa quanto sai com o ${rede.cartao.replace(/ \(.*\)$/, '')}. ${CUIDADO_CARTAO}`);
  }
  if (rede.clube && rede.app) partes.push(`${partes.length ? 'E mais:' : 'Dica de economia:'} baixa ${rede.clube}, ativa as ofertas e pronto. Costuma dar desconto em vários produtos, e é de graça.`);
  else if (rede.clube) partes.push(`${partes.length ? 'E' : 'Dica de economia:'} entrar ${no(rede.clube)} costuma dar desconto em vários produtos. Geralmente é de graça: é só dar o teu CPF no caixa, não precisa de muita coisa.`);
  return partes.join(' ') || null;
}
const no = c => c.replace(/^o /, 'no ');
const reais = c => `R$ ${(c / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;

/**
 * 3.2.5: dica de app de entrega/corrida. `uso` = { vezes, totalCents } nos últimos 30 dias (opcional). Clube pago:
 * com 4 usos ou mais, ele manda fazer a conta da mensalidade; com pouco uso, lembra que não compensa e indica cupom.
 */
function dicaDoApp(rede, uso, jaTemCartao = false) {
  const vezes = uso?.vezes || 0;
  // 4.0.8 (JF, 18/12, compra na Amazon): loja que a gente chama no feminino ("na Amazon", "na Steam") não vira "no Amazon"
  const cupom = `${/^(Shopee|Amazon|Steam|Americanas|Epic Games|Drogasil|Pague Menos|Keeta|Atlântica|Divino Fogão|Cacau Show)$/.test(rede.nome) ? 'Na' : 'No'} ${rede.nome}, antes de fechar o pedido, dá uma olhada na parte de cupons e promoções: quase sempre tem algum.`;
  if (!rede.pago) return `Dica de economia: ${cupom.replace(/^N/, 'n')}`;
  const temQue = rede.beneficio ? ` (${rede.beneficio})` : '';
  // 3.3.3 (JF, 08/12): comprando muito na Amazon, além do Prime, o cartão Amazon (se a pessoa ainda não tem)
  const doCartao = rede.sobreCartao && !jaTemCartao ? ` E se couber no seu orçamento, considera o ${rede.cartao}: ${rede.sobreCartao}.` : '';
  if (vezes >= 4) return `Você usou ${oNome(rede)} ${vezes} vezes nos últimos 30 dias (${reais(uso.totalCents)}). Sabia que tem ${rede.clube}${temQue}? É pago por mês, então faz a conta: só compensa se o que ele te devolve passar da mensalidade.${doCartao}`;
  return `Dica de economia: ${cupom.replace(/^N/, 'n')} ${maiuscula(rede.clube)}${temQue} é pago por mês: só compensa pra quem usa toda semana.`;
}
const maiuscula = c => c.charAt(0).toUpperCase() + c.slice(1);
const oNome = r => (r.nome === 'Shopee' ? 'a Shopee' : `o ${r.nome}`);

/** 3.2.5: quantas vezes e quanto a pessoa usou essa rede nos 30 dias até `today`. */
export function usoDaRede(rede, expenses = [], today) {
  const inicio = new Date(`${today}T12:00:00`);
  inicio.setDate(inicio.getDate() - 30);
  const desde = inicio.toISOString().slice(0, 10);
  // a mensalidade do clube ("Clube iFood") não é uso do app
  const lista = expenses.filter(e => e.date >= desde && e.date <= today && rede.re.test(norm(e.note)) && !(rede.clubeRe && rede.clubeRe.test(norm(e.note))));
  return { vezes: lista.length, totalCents: lista.reduce((t, e) => t + e.amountCents, 0) };
}

/**
 * 3.2.4 (JF, 07/12: "o gatilho pode ser na hora que ele estiver anotando os gastos, ou na hora que abre o app e vê os
 * gastos: ei, deixa eu passar uma ideia… fica a dica"): a mesma dica, servindo o Chat, o Lançar e a abertura.
 * Compra numa rede conhecida, primeira do mês nessa rede (`excluirId` = a própria compra, se já foi gravada).
 */
export function dicaDaCompra({ texto, accountId = null, expenses = [], accounts = [], data, seed = 0, excluirId = null }) {
  // 3.3.3 (JF, 08/12: "a Shopee tem o Shopee parcelado… tem juros, e os juros são bem chatinhos"; conferido: o SParcelado
  // é crédito da própria Shopee, com juros que mudam de pessoa pra pessoa): aviso toda vez que aparece
  if (SPARCELADO.test(norm(texto))) return AVISO_SPARCELADO;
  // 4.0.1 (JF, 17/12: "ele viu que você está gastando muito com Uber, ele fala…"): na 8ª corrida de app do mês, um toque
  // só (a dica inteira, com a conta e o app de ônibus da cidade, fica no Chat)
  if (CORRIDA.test(norm(texto)) && data) {
    const antes = corridasDoMes(expenses.filter(e => e.id !== excluirId), data);
    if (antes.n === 7) {
      return `Ei, essa é a 8ª corrida de app do mês (antes dela, ${reais(antes.total)}). Dependendo da categoria, o UberX sai mais barato, e às vezes o ônibus resolve. Me pergunta no 💬 Chat "como gastar menos com Uber?" que eu te mostro a conta.`;
    }
  }
  const rede = redeDoTexto(texto);
  if (!rede) return dicaDaMeia(texto, expenses, data, excluirId);
  // 3.2.6: anotou a mensalidade do clube, ou já paga o clube: não oferece o clube que a pessoa já tem
  if (rede.clubeRe && (rede.clubeRe.test(norm(texto)) || expenses.some(e => e.id !== excluirId && rede.clubeRe.test(norm(e.note))))) return null;
  const mes = String(data || '').slice(0, 7);
  if (expenses.some(e => e.id !== excluirId && String(e.date).slice(0, 7) === mes && rede.re.test(norm(e.note)))) return null;
  const doCartao = c => c.tipo === 'cartao' && c.bank === rede.cartao;
  return dicaDaRede(rede, { jaTem: accounts.some(doCartao), pagouComEle: accounts.some(c => c.id === accountId && doCartao(c)), seed,
    uso: rede.pago ? usoDaRede(rede, expenses, String(data).length === 10 ? data : `${mes}-28`) : null });
}

// 4.0.2 (JF, 17/12: "ei, você tem carteirinha de estudante?… doador, mais de 60, pessoa com deficiência paga meia"):
// no 1º ingresso ou na 1ª passagem de ônibus do mês, um lembrete de quem paga menos (uma vez por mês de cada)
const INGRESSO = /\b(cinema|cinemark|cinepolis|kinoplex|uci|moviecom|teatro|show|ingressos?|sympla|eventim|ticket ?master|parque|beto carrero|hopi hari|beach park|zoologico|aquario|museu|estadio|jogo d[oa])\b/;
const PASSAGEM = /\b(onibus|busao|passagem|transcol|metro|brt|vlt|trem|barca|recarga do (cartao|bilhete)|cartao gv|bilhete unico|riocard|jae)\b/;
export const INICIO_DICA_MEIA = 'Ei, fica a dica: estud';
export function dicaDaMeia(texto, expenses = [], data, excluirId = null) {
  const t = norm(texto);
  const tipo = INGRESSO.test(t) ? INGRESSO : PASSAGEM.test(t) && !/\b(uber|99|taxi|rodoviaria|viagem)\b/.test(t) ? PASSAGEM : null;
  if (!tipo || !data) return null;
  const mes = String(data).slice(0, 7);
  if (expenses.some(e => e.id !== excluirId && String(e.date).slice(0, 7) === mes && tipo.test(norm(e.note)))) return null;
  return tipo === INGRESSO
    ? 'Ei, fica a dica: estudante com carteirinha (e quem tem 60+, pessoa com deficiência e jovem de baixa renda com ID Jovem) paga meia-entrada. Em alguns estados, doador de sangue e professor também. Leve o documento!'
    : 'Ei, fica a dica: estudante costuma ter meia passagem ou passe escolar (com cadastro na escola ou na empresa de ônibus), e quem tem 65+ anda de graça no ônibus da cidade. Se tiver direito, vale correr atrás!';
}

/**
 * Ao abrir o app: a rede onde a pessoa mais gastou nos últimos 30 dias (e que ainda tem dica pra dar). Devolve texto
 * ou null. O `seed` (o dia) varia a piada de uma abertura pra outra.
 */
export function dicaDasCompras(expenses = [], accounts = [], today, seed = 0) {
  const inicio = new Date(`${today}T12:00:00`);
  inicio.setDate(inicio.getDate() - 30);
  const desde = inicio.toISOString().slice(0, 10);
  const porRede = new Map();
  for (const e of expenses) {
    if (e.date < desde || e.date > today) continue;
    const rede = redeDoTexto(e.note);
    if (rede) porRede.set(rede, (porRede.get(rede) || 0) + e.amountCents);
  }
  const doCartao = rede => c => c.tipo === 'cartao' && c.bank === rede.cartao;
  for (const [rede] of [...porRede].sort((a, b) => b[1] - a[1])) {
    const dica = dicaDaRede(rede, { jaTem: accounts.some(doCartao(rede)), seed, uso: rede.pago ? usoDaRede(rede, expenses, today) : null });
    if (dica) return dica;
  }
  return null;
}

/** 3.2.5: "o Clube iFood vale a pena?" / "Uber One compensa?" com os números da própria pessoa. */
export function textoClubeDoApp(rede, uso) {
  const u = uso || { vezes: 0, totalCents: 0 };
  const base = `${maiuscula(rede.clube)} é assinatura${rede.beneficio ? ` (${rede.beneficio})` : ''}: você paga todo mês, usando ou não. A conta é simples: se o que ele te devolve passa da mensalidade, compensa.`;
  if (!u.vezes) return `${base} Não vi gasto ${rede.nome === 'Shopee' ? 'na' : 'no'} ${rede.nome} nos últimos 30 dias aqui, então hoje não compensaria.`;
  // 2.9.9.2 (JF, 11/12, documento do Mercado Pago): no Meli+ dá pra fazer a conta do cashback com os tetos vistos no app
  // (até 3% no Mercado Livre, no máximo R$ 15 por mês; R$ 9,90 por mês depois do período grátis).
  const meli = rede.nome === 'Mercado Livre' ? ` Pelo que o app mostrava em 11/12: o Meli+ custa R$ 9,90 por mês depois do período grátis e devolve até 3% no Mercado Livre (no máximo R$ 15 por mês), só pagando com o cartão de crédito do Mercado Pago. Nessas compras, o cashback daria até ${reais(Math.min(Math.round(u.totalCents * 0.03), 1500))}, sem contar o frete.` : '';
  return `${base} Nos últimos 30 dias você usou ${oNome(rede)} ${u.vezes} ${u.vezes === 1 ? 'vez' : 'vezes'} (${reais(u.totalCents)}). ${u.vezes >= 4 ? 'Com essa frequência, pode valer: compara a mensalidade com o quanto você paga de entrega.' : 'Com esse uso, provavelmente não compensa: cupom do app costuma dar conta.'}${meli}`;
}

/** Resposta pra "vale a pena fazer cartão da loja?" / "clube de desconto compensa?". */
export function textoCartaoDaLoja({ clube = false } = {}) {
  return clube
    ? 'Clube de desconto e app de mercado (tipo o Clube Extra, o Clube Extrabom, o Clube Carone, o app do Atacadão, o Meu Carrefour) costumam valer: são de graça (baixa o app ou dá o CPF no caixa) e dão preço menor em vários produtos. Farmácia e posto também têm (Pague Menos, Drogasil, Pacheco; Ipiranga, Shell, Petrobras): programa de graça pelo app ou no CPF. Já clube de app de entrega e corrida (Clube iFood, Uber One, Rappi Prime) é pago por mês: só compensa pra quem usa toda semana. Só cuidado pra não comprar o que não ia comprar só porque está "com desconto de clube".'
    : `${IRONIA_CARTAO[0]} Em vários mercados (Atacadão, Carrefour, Assaí…) quem paga com o cartão da loja ganha preço melhor ou parcelamento. ${CUIDADO_CARTAO}`;
}

/**
 * 3.2.5 (JF, 07/12: "o C.A.O.S. tem que ler o print pagando com esses apps… não apenas interpretar, ler"): junta o que
 * a IA LEU no print sobre o pagamento (forma escrita + texto como está, ex.: "Crédito Nubank •••• 1234") num texto que
 * o lerPagamento entende. A legenda da pessoa manda mais que o print. Pura.
 */
// 2.9.9.9.8: "Cartão C6 Mastercard" diz o banco, mas não se foi crédito ou débito
export function cartaoSemTipo(texto = '') {
  const t = norm(texto);
  return /\b(cartao|mastercard|visa|elo)\b/.test(t) && !/\b(credito|debito|pix|parcela\w*|\d+ ?x|vezes|a vista|pre ?pago)\b/.test(t);
}

export function pagamentoDoPrint(r, legenda = '') {
  // 2.9.9.8 (JF, 14/12: "cartão, Pix, crédito, débito, cheque especial, cheque… saldo de banco, saldo de aplicativo"):
  // o app tem 4 formas (dinheiro, Pix, débito, crédito). Saldo de app, vale, boleto e cheque saem de uma conta: débito,
  // e o texto do pagamento ("Uber Cash", "Vale-refeição Alelo") é que escolhe qual conta
  let txt = String(r?.pagamento || '');
  // 2.9.9.9.8 (JF, 15/12, notificação "Cartão C6 Mastercard": "fala que saiu do banco no cartão, só não fala se foi
  // crédito, débito ou Pix; aí ele tem que perguntar"): aviso do banco que diz só "cartão" não vira crédito por palpite.
  // Pedido de loja online continua como antes (lá o cartão é o do pagamento da compra).
  const semTipo = r?.tipo !== 'pedido' && cartaoSemTipo(txt);
  if (semTipo) txt = txt.replace(/\bcart[aã]o\b/gi, ' ').replace(/\b(mastercard|master|visa|elo|amex)\b/gi, ' ');
  const forma = semTipo ? '' : { pix: 'pix', debito: 'debito', credito: 'credito', dinheiro: 'dinheiro', saldo_app: 'debito', vale: 'debito', boleto: 'debito', cheque: 'debito', cheque_especial: 'debito' }[r?.forma]
    || (/\b(boleto|cheque)\b/i.test(txt) ? 'debito' : '');
  // 2.9.9.7 (JF, 14/12, notificação do Mercado Pago "Debitamos R$ 100,00 da sua conta"): o banco do print (o logo do
  // app) diz de qual conta saiu, quando o texto do pagamento não diz. 2.9.9.8: no crédito também (escolhe o cartão)
  const banco = ['debito', 'pix', 'credito'].includes(forma) ? String(r?.banco || '').slice(0, 40) : '';
  // 2.9.9.9.3 (JF, 15/12, prints do iFood: "Saldo da carteira"): o print diz "saldo" sem dizer de qual app. O app do
  // print (iFood) completa o texto, pra cair na conta "Saldo em app" dele em vez de perguntar o banco
  const app = String(r?.app || '').slice(0, 30);
  const doApp = app && (r?.forma === 'saldo_app' || /\b(saldo|carteira)\b/i.test(txt)) && !norm(txt).includes(norm(app)) ? `saldo ${app}` : '';
  return { legenda: String(legenda || ''), print: `${forma} ${txt} ${banco} ${doApp}`.replace(/\s+/g, ' ').trim(), ...(semTipo ? { semTipo: true } : {}) };
}

/**
 * 3.1.2 (JF, 17/12, cobrança Pix da Steam pela Pay2All: original R$ 15,54, total R$ 16,48): o print mostra uma taxa a
 * mais. Diz quanto foi e quantos % em cima da compra, e lembra que outro jeito de pagar pode sair sem. Pura; null se nada.
 */
export function avisoDaTaxa(r) {
  const taxa = r?.taxa_centavos, total = r?.valor_centavos;
  if (!(taxa > 0) || !(total > taxa)) return null;
  const original = total - taxa;
  const pct = Math.round((taxa / original) * 1000) / 10;
  const reais = c => `R$ ${(c / 100).toFixed(2).replace('.', ',')}`;
  return `Esse pagamento teve ${reais(taxa)} de taxa: ${String(pct).replace('.', ',')}% em cima dos ${reais(original)} da compra. Da próxima vez, vale olhar se outro jeito de pagar (cartão, Pix direto da loja) sai sem.`;
}

/**
 * 2.9.9.8 (JF, 14/12: "cheque especial, cheque sem fundo"): o que o print diz do pagamento que merece um aviso.
 * Cheque especial: o gasto entrou, mas a conta ficou no negativo e os juros correm todo dia. Pura; null se nada.
 */
export function avisoDoPagamento(r) {
  const t = norm(`${r?.forma || ''} ${r?.pagamento || ''} ${r?.resumo || ''}`);
  if (/cheque[ _]especial|limite da conta|saldo negativo|conta negativa/.test(t)) return 'Esse saiu do cheque especial (a conta ficou no negativo). Os juros do cheque especial estão entre os mais caros do banco e correm todo dia: vale cobrir o negativo o quanto antes.';
  if (/cheque (devolvido|sem fundo)|sem fundos/.test(t)) return 'Cheque devolvido não é gasto: o dinheiro não saiu. Mas o banco cobra tarifa e o nome pode ir pro cadastro de cheque sem fundo (CCF). Vale acertar com quem recebeu.';
  return null;
}

/** 3.2.5: descrição do gasto lido num print de app: "iFood · Burger do Zé" (o app entra se não estiver no nome). */
// 3.9.2 (JF, 16/12, comprovante do Pix pra Uber: "UBER DO BRASIL TECNOLOGIA LTDA."): razão social vira o nome que a
// gente conhece ("Uber"). Só mexe quando tem cara de razão social (LTDA, S.A., EIRELI, ME no fim); tudo maiúsculo
// vira só a 1ª letra grande em cada palavra.
const SUFIXO_EMPRESA = /\s*[-,]?\s*\b(ltda|s\/?\.?a\.?|eireli|epp|me)\.?\s*$/i;
export function nomeDaRazaoSocial(nome) {
  let n = String(nome || '').trim();
  // 3.0.8 (JF, 17/12, Pix pelo Mercado Pago pra um MEI): "12.345.678 NOME DA PESSOA" → o número da frente é o CNPJ
  if (/^\d{2}\.\d{3}\.\d{3}\s+\S/.test(n)) {
    n = n.replace(/^\d{2}\.\d{3}\.\d{3}\s+/, '');
    if (!SUFIXO_EMPRESA.test(n)) return n === n.toUpperCase() ? n.toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/ (De|Da|Do|Das|Dos|E)(?= )/g, w => w.toLowerCase()) : n;
  }
  if (!SUFIXO_EMPRESA.test(n)) return n;
  n = n.replace(SUFIXO_EMPRESA, '')
    .replace(/\s+(do brasil|brasil|tecnologia|servicos|serviços|comercio|comércio|participacoes|participações|instituicao de pagamento|instituição de pagamento|e)\b/gi, ' ')
    .replace(/\s+(do brasil|brasil|tecnologia|servicos|serviços|comercio|comércio|e)\s*$/gi, '')
    .replace(/\s+/g, ' ').trim();
  if (!n) return String(nome).trim();
  if (n === n.toUpperCase()) n = n.toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/ (De|Da|Do|Das|Dos|E)(?= )/g, w => w.toLowerCase());
  return n;
}
export function notaDoPrint(r) {
  const est = nomeDaRazaoSocial(String(r?.estabelecimento || '').trim());
  const app = String(r?.app || '').trim();
  if (!app || norm(est).includes(norm(app))) return est.slice(0, 120);
  return (est ? `${app} · ${est}` : app).slice(0, 120);
}

/**
 * 3.2.6 (JF, 08/12: "tenho Clube iFood, Mercado Livre, Shopee… tenho que ver se ainda vale a pena; quase não tô comprando
 * na Shopee"): clube pago que a pessoa assina (gasto ou conta fixa com o nome do clube nos últimos 45 dias) e quase não
 * usa (menos de 3 vezes em 30 dias). Devolve o texto do aviso ou null. Pura.
 */
// 3.2.7 (JF, 08/12): o preço da internet muda toda hora, mas o que a própria pessoa paga está nos dados dela: a última
// mensalidade anotada (gasto com o nome do clube) ou o valor da conta fixa. Com ele, a conta fica de verdade
// ("R$ 12,50 por mês, R$ 150,00 no ano").
function mensalidade(rede, expenses, compromissos) {
  const gasto = expenses.filter(e => rede.clubeRe.test(norm(e.note))).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  if (gasto?.amountCents > 0) return gasto.amountCents;
  const fixa = compromissos.find(c => rede.clubeRe.test(norm(c.nome)) && c.valorCents > 0);
  return fixa ? fixa.valorCents : 0;
}

export function clubePagoSemUso(expenses = [], compromissos = [], today) {
  const ini = new Date(`${today}T12:00:00`);
  ini.setDate(ini.getDate() - 45);
  const desde = ini.toISOString().slice(0, 10);
  for (const rede of REDES.filter(r => r.pago && r.clubeRe)) {
    const assina = expenses.some(e => e.date >= desde && e.date <= today && rede.clubeRe.test(norm(e.note)))
      || compromissos.some(c => rede.clubeRe.test(norm(c.nome)));
    if (!assina) continue;
    const u = usoDaRede(rede, expenses, today);
    if (u.vezes >= 3) continue;
    const usou = u.vezes ? `usou ${oNome(rede)} só ${u.vezes} ${u.vezes === 1 ? 'vez' : 'vezes'} nos últimos 30 dias` : `não vi nenhum gasto ${rede.nome === 'Shopee' ? 'na' : 'no'} ${rede.nome} nos últimos 30 dias`;
    const m = mensalidade(rede, expenses, compromissos);
    const quanto = m ? ` (${reais(m)} por mês, ${reais(m * 12)} no ano)` : '';
    return `Você paga ${rede.clube}${quanto}, mas ${usou}. Vale ver se ainda compensa: assinatura parada é dinheiro saindo todo mês sem voltar nada.`;
  }
  return null;
}

/** 3.2.6: "meus clubes valem a pena?": cada clube pago que a pessoa assina, com o uso dos últimos 30 dias. Pura. */
export function resumoClubes(expenses = [], compromissos = [], today) {
  const ini = new Date(`${today}T12:00:00`);
  ini.setDate(ini.getDate() - 45);
  const desde = ini.toISOString().slice(0, 10);
  const linhas = REDES.filter(r => r.pago && r.clubeRe).filter(rede =>
    expenses.some(e => e.date >= desde && e.date <= today && rede.clubeRe.test(norm(e.note))) || compromissos.some(c => rede.clubeRe.test(norm(c.nome))))
    .map(rede => {
      const u = usoDaRede(rede, expenses, today);
      const veredito = u.vezes >= 4 ? 'parece valer, confere se a economia passa da mensalidade' : u.vezes >= 1 ? 'uso baixo, talvez não compense' : 'sem uso, forte candidato a cancelar';
      const m = mensalidade(rede, expenses, compromissos);
      return `${rede.clube.replace(/^(o|a) /, '')}${m ? ` (${reais(m)} por mês)` : ''}: ${u.vezes} ${u.vezes === 1 ? 'uso' : 'usos'} em 30 dias (${reais(u.totalCents)}), ${veredito}.`;
    });
  if (!linhas.length) return 'Não achei clube pago anotado aqui (Clube iFood, Meli+, Shopee VIP, Amazon Prime, Uber One, Rappi Prime). Se você assina algum, cadastra a mensalidade em 📅 Mês → Compromissos com o nome do clube, que eu fico de olho se você está usando.';
  return `Seus clubes: ${linhas.join(' ')} Regra de bolso: clube pago só compensa se o que ele devolve (frete, desconto, streaming que você usaria de qualquer jeito) passa da mensalidade.`;
}

// 2.9.9.8.1 / C.A.O.S. 3.8.2 (JF, 14/12, notificação do C6 com o Microsoft 365: "um gasto que vem no meio do mês e eu
// sempre esqueço, porque não está na minha listagem de gastos do mês, previstos ou controlados"): assinatura lida no
// print que ainda não é compromisso ganha a proposta de virar compromisso (todo mês, no mesmo dia, a partir do mês que
// vem, porque o deste mês já foi anotado). Pura: devolve { texto, acao } ou null.
const CAT_ASSINATURA = new Set(['streaming', 'assin-jogos', 'servicos-online', 'clubes-apps', 'criadores', 'leitura']);
const palavrasDoNome = t => norm(t).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length >= 4);
export function propostaDeAssinatura(gasto, { compromissos = [], formatar = v => `R$ ${(v / 100).toFixed(2).replace('.', ',')}` } = {}) {
  const nome = String(gasto?.note || '').split(' · ').pop().trim();
  if (!nome || !(gasto.amountCents > 0) || (gasto.parcelas || 1) > 1 || !/^\d{4}-\d{2}-\d{2}$/.test(gasto.date || '')) return null;
  if (!CAT_ASSINATURA.has(gasto.categoryId) && !/\b(assinatura|mensalidade)\b/.test(norm(nome))) return null;
  // já é compromisso? (o mesmo nome, ou o mesmo valor na mesma categoria)
  const minhas = new Set(palavrasDoNome(nome));
  const jaTem = compromissos.some(c => palavrasDoNome(c.nome).some(w => minhas.has(w))
    || (c.categoryId === gasto.categoryId && c.valorCents === gasto.amountCents));
  if (jaTem) return null;
  const dia = Number(gasto.date.slice(8, 10));
  const [a, m] = gasto.date.slice(0, 7).split('-').map(Number);
  const meses = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  // 3.0.9 (JF, 17/12: "a minha Amazon Prime agora é anual… pago uma vez só"): plano anual vira compromisso todo ano,
  // no mesmo mês do ano que vem
  if (gasto.anual || /\b(anual|anuidade)\b/.test(norm(nome))) {
    const ano = `${a + 1}-${String(m).padStart(2, '0')}`;
    return {
      texto: `${nome} é plano anual: cobra uma vez por ano e é fácil esquecer quando volta. Quer que eu ponha em 📅 Mês → Compromissos, ${formatar(gasto.amountCents)} todo ano em ${meses[m - 1]} (dia ${dia})? Eu te lembro antes de renovar, pra você decidir se continua.`,
      acao: { tipo: 'criar_compromisso', nome: nome.slice(0, 60), valorCents: gasto.amountCents, dia, inicioMes: ano, cadaMeses: 12, categoryId: gasto.categoryId, accountId: gasto.accountId || null, vezes: null },
    };
  }
  const prox = m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`;
  return {
    texto: `${nome} tem cara de assinatura, e assinatura que cai no meio do mês é a que a gente esquece. Quer que eu ponha em 📅 Mês → Compromissos, ${formatar(gasto.amountCents)} todo dia ${dia}? Aí ela entra na previsão do mês e eu te lembro antes de cobrar. Começa em ${meses[Number(prox.slice(5)) - 1]}, porque a deste mês já está anotada.`,
    acao: { tipo: 'criar_compromisso', nome: nome.slice(0, 60), valorCents: gasto.amountCents, dia, inicioMes: prox, categoryId: gasto.categoryId, accountId: gasto.accountId || null, vezes: null },
  };
}

// 2.9.9.8.2 / C.A.O.S. 3.8.3 (JF, 15/12, prints do pedido da Amazon: "pode até não aparecer o que eu comprei… o C.A.O.S.
// pode perguntar: o que você comprou?"): loja online cujo print de pedido quase nunca mostra o produto. Pura.
const LOJA_ONLINE = /\b(amazon|mercado ?livre|shopee|magalu|magazine luiza|aliexpress|shein|americanas|casas bahia|temu|kabum|netshoes|submarino)\b/;
export function lojaOnline(texto) {
  const m = norm(texto).match(LOJA_ONLINE);
  return m ? m[1] : null;
}
/** Parcelas escritas no print ("Em 5x de R$ 17,89"): o número, ou 1. */
export function parcelasDoPrint(r) {
  const n = Number(r?.parcelas);
  if (Number.isInteger(n) && n >= 2 && n <= 48) return n;
  const m = norm(`${r?.pagamento || ''} ${r?.resumo || ''}`).match(/\b(\d{1,2}) ?x\b/);
  return m && Number(m[1]) >= 2 && Number(m[1]) <= 48 ? Number(m[1]) : 1;
}
/** "sem juros" escrito no print: { sem: true } (o C.A.O.S. não pergunta dos juros). Com juros ou sem dizer: null. */
export function jurosDoPrint(r) {
  return /\bsem juros\b/.test(norm(`${r?.pagamento || ''} ${r?.resumo || ''}`)) ? { sem: true } : null;
}
/** A nota do print com o produto, quando ele aparece: "Amazon · Fone de ouvido". */
// 2.9.9.9.7: o que a legenda conta da compra, sem a parte do pagamento ("Estacionamento do Shopping Vitória no crédito do
// C6" → "Estacionamento do Shopping Vitória"). Pedido ("explica", "meu saldo") não é descrição.
export function descricaoDaLegenda(legenda = '') {
  const t = String(legenda).replace(/\([^)]*\)/g, ' ')
    .replace(/[,;.-]?\s*\b(no|na|pelo|pela|com|via|foi|foram|pago|paga|paguei)?\s*\b(pix|cr[eé]dito|d[eé]bito|cart[aã]o|dinheiro|saldo|fatura|boleto)\b.*$/i, '')
    .replace(/\s+/g, ' ').trim();
  if (t.length < 3 || /\d{2,}/.test(t) || /\b(explica|o que|quanto|qual|meu saldo)\b/i.test(t)) return '';
  return (t[0].toUpperCase() + t.slice(1)).slice(0, 60);
}

export function notaComProduto(nota, produto) {
  const p = String(produto || '').trim();
  if (!p || norm(nota).includes(norm(p))) return String(nota || '').slice(0, 120);
  return (nota ? `${nota} · ${p}` : p).slice(0, 120);
}
