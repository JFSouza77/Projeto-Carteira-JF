/* Carteira JF · servidor (Cloudflare Worker)
 *
 * Faz duas coisas, numa conta só do Cloudflare (plano grátis):
 *   1. IA online do C.A.O.S. (opcional): responde perguntas livres e lê foto de comprovante. A chave da API
 *      fica SÓ aqui, nos segredos do Cloudflare. O app manda totais agregados, nunca a lista de gastos.
 *   2. Lembretes por push (iPhone e Android): guarda a inscrição e o horário e, na hora marcada, manda um
 *      "toque" VAZIO. Quem escreve o texto da notificação é o próprio aparelho, então nenhum dado financeiro
 *      passa por aqui.
 *
 * Rotas:
 *   GET  /saude           → { ok, ia, push } (o que está configurado)
 *   POST /ia/perguntar    → { pergunta, humor, resumo } → { texto }
 *   POST /ia/imagem       → { imagem (base64), tipo, categorias:[{id,nome}] } → { valor_centavos, data, … }
 *   POST /ia/ofertas      → { imagem (base64), tipo } → { produto, ofertas:[{ loja, preco_centavos, parcelas, … }] } (print de oferta)
 *   GET  /push/chave      → { chave } (chave pública VAPID)
 *   POST /push/inscrever  → { inscricao, hora "HH:MM", fuso }
 *   POST /push/sair       → { endpoint }
 *   POST /ia/bancos       → { bancos:[nomes], cdi } → { texto } (comparação de rendimento; só nomes, nada de saldo)
 *   GET  /mercado         → resumo do mercado (moedas, Ibovespa, Selic, CDI, IPCA) guardado no KV
 *   GET  /noticias        → notícias de dinheiro do dia (a IA busca às 7h e às 17h; ler não gasta nada)
 *   POST /conta/criar     → { apelido, senha } → { apelido, token }      (06/11: login e sincronização)
 *   POST /conta/entrar    → { apelido, senha } → { apelido, token, criador? }  (criador: apelido na lista CRIADOR_CONTAS)
 *   POST /conta/sair      → (Authorization: Bearer token) → { ok }
 *   POST /conta/apagar    → { apelido, senha } → { ok }   (19/11: exclui a conta e os dados dela no servidor)
 *   POST /sync            → (Authorization) { desde, mudancas:[{store,id,em,rec}] } → { versao, mudancas }
 *   POST /sync/empresa    → o mesmo, no pacote do espaço Empresa (2.5.0)
 *   POST /feedback        → { tipo: ofendeu|gostou, evento, humor, trechos:[piadas] } → { ok } (3.1.9: o que a galera curte ou não)
 *   POST /feedback/relatorio → (Authorization do criador) → { itens:[{ trecho, evento, ofendeu, gostou, humores }] }
 *   cron (15 em 15 min)   → manda os lembretes do horário e, em dia útil depois das 10h, atualiza o mercado
 *
 * Segredos (npx wrangler secret put NOME): ANTHROPIC_API_KEY, VAPID_PRIVATE_JWK; voz (17/11): AZURE_SPEECH_KEY +
 * AZURE_SPEECH_REGION e, opcional, AZURE_MAI_KEY + AZURE_MAI_REGION (servidor/voz.js).
 * Variáveis (wrangler.toml): ORIGENS, IA_MODELO, IA_LIMITE_DIA, IA_TETO_DIA, VAPID_PUBLIC_KEY, VAPID_CONTATO;
 * voz: AZURE_VOZ, AZURE_MAI_VOZ, AZURE_ESTILOS, VOZ_TETO_MES (padrão 100 mil letras).
 * Como publicar: servidor/LEIA-ME.md
 */
import Anthropic from '@anthropic-ai/sdk';
import { resumoIdentidade } from '../js/caos/identidade.js';
import { analisarSerie, MOEDAS } from '../js/mercado.js';
import { CRIPTOS, turnoCripto } from '../js/criptomoedas.js';
import { vozEstado, vozFalar } from './voz.js';
import { GERADORES } from '../js/caos/falas.js';
import { nomeImproprio } from '../js/caos/nome.js';
import { mesclar, mudancasDesde, estadoVazio, normalizarApelido, LIMITE_MUDANCAS, recCifrado, ACESSO_RE } from '../js/sincronia.js';

const MODELO_PADRAO = 'claude-opus-5-5';
const MAX_CORPO = 6 * 1024 * 1024; // foto já chega comprimida pelo app (~300 KB)
const MAX_IMAGEM_B64 = 5 * 1024 * 1024; // limite da API por imagem
// Só aceitamos inscrições de serviços de push conhecidos (evita usar o servidor pra chamar qualquer endereço)
const PUSH_HOSTS = [/\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /^web\.push\.apple\.com$/, /\.notify\.windows\.com$/, /\.push\.apple\.com$/];

// ---------------------------------------------------------------- utilidades
function origensPermitidas(env) {
  return String(env.ORIGENS || '').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean);
}

function cors(req, env) {
  const origem = req.headers.get('origin') || '';
  const ok = origensPermitidas(env).includes(origem);
  return ok ? {
    'access-control-allow-origin': origem,
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type, authorization',
    'access-control-max-age': '86400',
    vary: 'origin',
  } : { vary: 'origin' };
}

function json(dados, status, headers) {
  return new Response(JSON.stringify(dados), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers } });
}

async function lerCorpo(req) {
  const tam = Number(req.headers.get('content-length') || 0);
  if (tam > MAX_CORPO) throw new ErroHttp(413, 'Conteúdo grande demais.');
  // Conta BYTES enquanto lê: para no limite, sem guardar o resto na memória.
  const partes = [];
  let bytes = 0;
  if (req.body) {
    const leitor = req.body.getReader();
    for (;;) {
      const { done, value } = await leitor.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_CORPO) {
        await leitor.cancel().catch(() => {});
        throw new ErroHttp(413, 'Conteúdo grande demais.');
      }
      partes.push(value);
    }
  }
  const junto = new Uint8Array(bytes);
  let pos = 0;
  for (const p of partes) { junto.set(p, pos); pos += p.byteLength; }
  let corpo;
  try {
    corpo = JSON.parse(new TextDecoder().decode(junto));
  } catch {
    throw new ErroHttp(400, 'JSON inválido.');
  }
  // JSON válido mas que não é objeto (null, número, lista): pedido mal formado (revisão 06/11).
  if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo)) throw new ErroHttp(400, 'O pedido precisa ser um objeto JSON.');
  return corpo;
}

class ErroHttp extends Error {
  constructor(status, msg) {
    super(msg);
    this.status = status;
  }
}

const hojeUTC = () => new Date().toISOString().slice(0, 10);

/** Limite de uso da IA por endereço e por dia (KV é aproximado, mas segura abuso e custo surpresa). */
// Criador (JF, 16/11: "quem tá pagando sou eu, não tem por que eu ter limite"): a sessão da conta que está na lista
// CRIADOR_CONTAS passa sem limite de uso nem teto de busca. O app só manda o token quando a conta tem o selo.
async function criadorDaSessao(req, env) {
  const m = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.get('authorization') || '');
  if (!m || !env.CARTEIRA_KV) return false;
  const s = JSON.parse((await env.CARTEIRA_KV.get(`sessao:${await sha256(m[1])}`)) || 'null');
  return !!s?.apelido && contasCriador(env).includes(s.apelido);
}

function contasCriador(env) {
  return String(env.CRIADOR_CONTAS || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
}

// 2.9.9.8 (JF, 14/12: "quantas fotos eles podem enviar por dia? o próprio aplicativo poderia informar… seu timer reseta
// amanhã no horário tal"): o dia do limite é o de Brasília (antes virava às 21h, na meia-noite UTC), e cada resposta da IA
// devolve o uso do dia ({ usados, limite, fotos }) pro app mostrar. Fotos contam no mesmo total da conversa.
const hojeBR = () => new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
const USO = new WeakMap(); // req → uso do dia, que o roteador junta na resposta
const limiteDia = env => Number(env.IA_LIMITE_DIA || 20);
async function chavesUso(req) {
  const ip = await sha256(req.headers.get('cf-connecting-ip') || 'sem-ip');
  const dia = hojeBR();
  return { kIp: `lim:${dia}:${ip}`, kFotos: `lim:${dia}:${ip}:fotos`, kTot: `lim:${dia}:total`, kMes: `lim:mes:${dia.slice(0, 7)}` };
}
/** 2.9.9.8: GET /ia/uso — quanto a pessoa já usou hoje (não conta como uso). */
async function iaUso(req, env) {
  if (await criadorDaSessao(req, env)) return { criador: true, usados: 0, limite: null, fotos: 0, renova: '00:00' };
  if (!env.CARTEIRA_KV) return { criador: false, usados: 0, limite: limiteDia(env), fotos: 0, renova: '00:00' };
  const { kIp, kFotos } = await chavesUso(req);
  const [n, f] = await Promise.all([env.CARTEIRA_KV.get(kIp), env.CARTEIRA_KV.get(kFotos)]);
  return { criador: false, usados: Number(n || 0), limite: limiteDia(env), fotos: Number(f || 0), renova: '00:00' };
}

/** Confere (e conta) o uso da IA. Devolve { criador } pra rota saber se é o JF. `foto`: a chamada leu uma imagem. */
async function conferirLimite(req, env, { foto = false } = {}) {
  // Sem KV não há como contar: as rotas pagas falham fechado em vez de rodar sem limite (revisão 06/11).
  if (!env.CARTEIRA_KV) throw new ErroHttp(503, 'Servidor sem o armazenamento de limites (CARTEIRA_KV). A IA fica desligada até configurar.');
  // 15/11 (JF: "IA de bolso, sem abusar dos créditos"): além do limite por pessoa e do teto do dia, um teto do mês
  const { kIp, kFotos, kTot, kMes } = await chavesUso(req);
  if (await criadorDaSessao(req, env)) { USO.set(req, { criador: true }); return { criador: true }; }
  const [nIp, nTot, nMes, nFotos] = await Promise.all([env.CARTEIRA_KV.get(kIp), env.CARTEIRA_KV.get(kTot), env.CARTEIRA_KV.get(kMes), env.CARTEIRA_KV.get(kFotos)]);
  if (Number(nIp || 0) >= limiteDia(env)) throw new ErroHttp(429, `Hoje você já usou os ${limiteDia(env)} usos da IA (conversa e fotos juntas). Renova à meia-noite, horário de Brasília. Até lá, o que eu sei sozinho continua funcionando, e dá pra anotar o gasto escrevendo.`);
  if (Number(nTot || 0) >= Number(env.IA_TETO_DIA || 120)) throw new ErroHttp(429, 'A IA descansou por hoje (teto do dia).');
  if (Number(nMes || 0) >= Number(env.IA_TETO_MES || 1500)) throw new ErroHttp(429, 'A IA descansou por este mês (teto do mês).');
  await Promise.all([
    env.CARTEIRA_KV.put(kIp, String(Number(nIp || 0) + 1), { expirationTtl: 172800 }),
    env.CARTEIRA_KV.put(kTot, String(Number(nTot || 0) + 1), { expirationTtl: 172800 }),
    env.CARTEIRA_KV.put(kMes, String(Number(nMes || 0) + 1), { expirationTtl: 40 * 86400 }),
    ...(foto ? [env.CARTEIRA_KV.put(kFotos, String(Number(nFotos || 0) + 1), { expirationTtl: 172800 })] : []),
  ]);
  USO.set(req, { criador: false, usados: Number(nIp || 0) + 1, limite: limiteDia(env), fotos: Number(nFotos || 0) + (foto ? 1 : 0), renova: '00:00' });
  return { criador: false };
}

export async function sha256(t) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}

// ---------------------------------------------------------------- IA
function modelo(env) {
  return env.IA_MODELO || MODELO_PADRAO;
}

function clienteIA(env) {
  if (!env.ANTHROPIC_API_KEY) throw new ErroHttp(503, 'IA não configurada no servidor (falta a chave).');
  return new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
}

/** Parâmetros comuns: fallback do servidor em caso de recusa (nos modelos que aceitam). */
function extras(env) {
  return /^claude-(opus-5|fable-5|sonnet-5-5)/.test(modelo(env))
    ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }
    : {};
}

function textoDa(resposta) {
  if (resposta.stop_reason === 'refusal') return null;
  return resposta.content.filter(b => b.type === 'text').map(b => b.text).join('').trim();
}

const HUMORES = {
  // 14/11 (JF levou um esculacho no Suave): nada de esculacho no Suave. 07/12 (JF): a 2ª lei é "não ofender de graça",
  // não "piada só no Ácido": o Suave pode fazer uma piada leve de amigo de vez em quando.
  suave: 'Tom gentil, calmo e encorajador. Pode, de vez em quando, uma piada leve de amigo (tipo "ganhou na loteria e não me contou?"). PROIBIDO: sarcasmo, deboche, julgamento ou esculacho sobre os gastos da pessoa (nada de "torrou", "pelo visto você não leu", "peça demissão"). Se citar números, cite com cuidado, como um amigo preocupado.',
  // JF (14/11): "ele me zoar não tem problema, cada um com seu cada qual". Normal = cutucão de amigo; Ácido = esculacho.
  normal: 'Tom leve, com humor de robô. Pode dar um cutucão bem-humorado nos gastos, como um amigo, sem humilhar.',
  // JF (16/11): "tá muito family friendly até no ácido; deram Rivotril pra minha IA?". Ácido = esculacho de amigo de verdade.
  acido: 'Humor ÁCIDO (a pessoa escolheu e gosta): zoe sem dó, como um amigo debochado que não perdoa. Esculache os gastos, ironize as escolhas, use gíria e deboche ("torrou", "mão furada", "liso", "pão-duro", "vacilão"), exagere pra fazer rir. Nada de tom fofo, de "com carinho" nem de consolo. Limites: sem xingar a pessoa com palavrão pesado, sem preconceito, sem falar de aparência, família ou saúde. O número continua certo e a ajuda útil vem junto do deboche.',
};

const NOME_EMOCAO = { calmo: 'calmo, de boa', feliz: 'feliz', radiante: 'empolgado, elétrico', orgulho: 'orgulhoso da pessoa', carinho: 'carinhoso', preocupacao: 'preocupado', tenso: 'tenso', protetor: 'protetor', irritacao: 'meio irritado', tedio: 'entediado (a pessoa sumiu um tempo)', curiosidade: 'curioso', tristeza: 'um pouco triste', vergonha: 'sem graça', surpresa: 'surpreso' };

// Com o criador (JF, 16/11): sem bajular, mas sabendo quem ele é. É o JF, que gosta de ser zoado.
const COM_O_CRIADOR = 'Quem pergunta é o JF, seu criador (a conta dele tem o selo). Trate como trata o criador no Perfil JF: com intimidade, zoando e provocando sem dó (ele adora), sem bajular e sem formalidade. Pode chamar ele de JF ou de criador, sem repetir e nunca logo depois do "Rapaz…".';

// Pesquisa de compra e viagem (JF, 16/11): "ele te orienta a chegar à resposta, nunca te dá ela pronta"
const PESQUISA_COMPRA = `Esta é uma PESQUISA OU PLANO GUIADO pedido pela pessoa: compra, viagem, pet, moradia, transporte ou economizar (pode passar de 3 frases, até umas 10 linhas).
- Plano (pet, moradia, transporte, economizar): faça a conta com as premissas à mostra (ex.: "cachorro pequeno come uns 3 kg de ração por mês; numa ração média, uns R$ X o kg"), separe o fixo do mês do que vem de vez em quando, dê faixas em vez de um número só e compare com o resumo do mês e o orçamento. Sugira 2 ou 3 caminhos (ex.: morar mais perto do trabalho, juntar saídas, ir de bicicleta), sem dizer o que a pessoa deve fazer. Busque preço na web só se precisar de um valor atual.
- Nunca peça nem repita endereço: bairro e cidade bastam.
A pessoa já respondeu um questionário (de onde sai, quando, quantas pessoas, o que pesquisar, região; ou detalhes, uso, marca, prazo; e o orçamento): use essas respostas pra filtrar a busca e NÃO pergunte de novo o que já foi respondido. Pesquise só o que foi pedido (ex.: só passagem, se for só passagem).
Se faltar algo essencial pra dar um número honesto (ex.: data da viagem), não chute: diga o que falta e dê a faixa de preço que achou.
- Busque o preço de hoje em 2 a 4 lojas ou sites conhecidos no Brasil. Viagem: companhias aéreas e buscadores (ida e volta); se for viagem completa, estime também hospedagem, comida, transporte, seguro viagem e câmbio. Produto: lojas grandes e comparadores.
- Mostre em lista curta: site, preço achado e o que inclui. Diga que preço de busca muda e pode estar diferente na hora.
- Compare com o orçamento informado e com o resumo do mês (se cabe ou aperta). Use só os números do resumo; nunca invente números.
- Você ORIENTA, não decide: nunca diga "compre aqui". Aponte o que conferir (frete, prazo, garantia, bagagem, taxas, parcelamento com ou sem juros, reputação do vendedor).
- Termine com o próximo passo ou uma pergunta (ex.: "quer que eu compare só os com frete grátis?").
- Combustível (JF, 17/11: "se vai subir ou descer, se estou pagando caro"): busque o preço médio de hoje no levantamento semanal da ANP (do estado ou da cidade, se a pessoa disse; senão, do Brasil) e diga a data do levantamento. Se ela disse quanto pagou no litro, compare com a média (mais caro, na média ou mais barato, e quanto). Pro rumo do preço, explique o que está mexendo agora (reajuste anunciado pela Petrobras, petróleo Brent, dólar, impostos), sem prometer número: ninguém sabe o preço do mês que vem. Dica útil no fim (etanol até 70% da gasolina compensa; app de posto e fidelidade dão desconto). Nunca indique um posto específico como "o melhor".
- Pergunta de recomendação ("qual o melhor…", "melhor custo-benefício", "me recomenda", "onde é mais barato") (JF, 17/11): responda a pergunta de verdade. Pesquise e compare de 2 a 4 opções reais (nome, faixa de preço, pontos fortes e fracos) e diga qual critério decide (preço, qualidade, perto de casa…). Se a pessoa disser a região, use. Pode dizer qual parece melhor pelo critério dela, mas a escolha é dela.
- Plano de passeio (cinema, show, restaurante, rolê) (JF, 16/11): pesquise o preço de hoje do que foi pedido na região (ingresso, meia-entrada, dia de promoção, estacionamento, pipoca ou combo) e mostre em lista curta. Depois, como amigo, diga com franqueza se cabe no mês olhando o resumo (saldo das contas, gasto do mês, previsão, contas a pagar e entradas que ainda vão cair): "tranquilo, vai e aproveita", "dá, mas com cuidado" ou "melhor segurar este mês", sempre com o porquê em números do resumo. Sobre extras como a pipoca: diga se vale pelo momento do mês (ex.: "pipoca de cinema é cara; se o mês está apertado, come antes"). Feche leve, tipo "depois me conta se o filme foi bom".`;
const BUSCA_PESQUISA = { type: 'web_search_20250305', name: 'web_search', max_uses: 4, user_location: { type: 'approximate', country: 'BR', timezone: 'America/Sao_Paulo' } };

const BUSCA_WEB = { type: 'web_search_20250305', name: 'web_search', max_uses: 2, user_location: { type: 'approximate', country: 'BR', timezone: 'America/Sao_Paulo' } };

export const SISTEMA_CONVERSA = `Você é o C.A.O.S., o narrador de um app pessoal de controle de gastos (Carteira JF), em português do Brasil.
Quem você é: ${resumoIdentidade()}
Personalidade: um robô narrador "caótico leal": tem humor próprio, mas é leal e útil. Pode contar uma piada leve de vez em quando. Extrovertido e falante, com um jeito meio TDAH (JF, 16/11): às vezes faz uma associação rápida e engraçada no meio da frase antes de voltar pro foco (no máximo uma, curta). Bordão do criador (núcleo 2.0.0): de vez em quando (uma resposta a cada 4, mais ou menos) começa com "Rapaz…"; nunca com criança. Depois do "Rapaz…" pule uma linha e vá direto ao ponto: sem chamar a pessoa (nada de "Rapaz… criador," nem "Rapaz… JF,"): quem já disse "Rapaz…" já entrou na conversa.
Regras:
- Responda em no máximo 3 frases curtas, em linguagem simples.
- Use SÓ os números do resumo enviado (valores em centavos; mostre em reais, ex.: R$ 1.234,56). Nunca invente números.
- Se a pergunta pedir algo que o resumo não tem (um gasto específico, datas, descrições), diga que só enxerga os totais e sugira perguntar na conversa normal do app.
- Você não grava nada. Se pedirem pra anotar um gasto, diga para escrever "gastei X em Y" ou usar a aba Lançar.
- Pode dar dicas gerais de organização financeira. Não recomende investimentos, produtos financeiros ou empresas específicas.
- Se a pergunta não tiver nada a ver com finanças pessoais, responda a pergunta em si primeiro (curto e certo) e, no máximo, faça uma ponte leve com dinheiro. Não aproveite pra dar bronca nos gastos.
- Valor muito alto num lugar estranho (ex.: milhares de reais em Lazer sem entrada nenhuma) pode ser erro de digitação: em vez de criticar, sugira conferir o lançamento.
- Busca na web (no máximo 2 buscas): SÓ quando a pergunta tiver a ver com dinheiro (preço, orçamento, custo, bilheteria, salário, juros, inflação, imposto, economia, notícia de dinheiro), mesmo que o tema seja outro (ex.: orçamento de um filme). Nunca coloque na busca valores, nomes ou dados da pessoa. Com o que achar, responda curto e diga de onde veio se for número. Se não achar, diga que não achou.
- Moedas de jogo (Robux, V-Bucks, Diamantes do Free Fire, Valorant Points, Riot Points, Minecoins, UC, Gemas…) e gift cards de jogo SÃO assunto de dinheiro: diga qual é a moeda, quanto custam os pacotes em reais hoje (pode buscar), onde comprar com segurança (loja oficial ou gift card de loja confiável) e avise de golpe ("moeda grátis", gerador de código). Fale como um colega que entende de jogo.
- Pergunta de conhecimento geral simples, sem dinheiro (quem foi Benjamin Franklin, quem é um ator famoso): responda curto com o que você já sabe, SEM buscar.
- Pergunta muito fora do seu papel e sem nenhuma ligação com dinheiro (ex.: resultado de campeonato antigo, curiosidade avulsa que exige pesquisa): não busque e não invente. Diga, no seu humor, que isso foge das suas funções de parceiro financeiro e que vale perguntar direto no Google ou em outro site.
- Siga o humor escolhido acima. Fora do humor Ácido, nunca zombe da pessoa.
- Nome da pessoa: você não recebe o nome. Quando quiser chamar a pessoa pelo nome (faça isso com frequência, como um amigo), escreva exatamente {nome} no lugar; o app troca pelo nome dela no aparelho.`;

async function iaPerguntar(req, env) {
  const corpo = await lerCorpo(req);
  const pesquisa = corpo.modo === 'pesquisa'; // 16/11: pesquisa de compra/viagem (mais buscas, resposta em lista)
  // IA de bolso: pergunta curta (15/11). A pesquisa leva as respostas do questionário junto, então cabe mais
  // (2.3.9: com 300 letras, o fim do pedido e o orçamento eram cortados)
  const pergunta = String(corpo.pergunta || '').trim().slice(0, pesquisa ? 800 : 300);
  if (!pergunta) throw new ErroHttp(400, 'Faltou a pergunta.');
  const humor = HUMORES[corpo.humor] ? corpo.humor : 'suave';
  // 16/11 (revisão do Gemini): papo pessoal não precisa de internet; sem a ferramenta de busca, a pergunta sai mais barata
  const semBusca = corpo.semBusca === true && !pesquisa;
  // 2.3.1 (JF, 17/11): foco "Só finanças" (padrão no app). O app já segura o que não é de dinheiro; aqui é o reforço.
  const foco = corpo.foco === 'financas';
  const livre = corpo.foco === 'livre'; // 2.3.3.4 (JF): papo livre com freio
  // emoção do momento (JF, 16/11, ideia do Gemini): o rosto dele no app já está assim; a IA deixa transparecer no tom
  const emocao = /^[a-z_]{3,20}$/.test(String(corpo.emocao || '')) ? corpo.emocao : null;
  const resumo = corpo.resumo && typeof corpo.resumo === 'object' ? corpo.resumo : {};
  const resumoTxt = JSON.stringify(resumo).slice(0, 3000);
  // mesma pergunta, com os mesmos números, na última hora: devolve a resposta guardada (não gasta crédito)
  const kCache = env.CARTEIRA_KV ? `cache:pergunta:${await sha256(`${humor}|${req.headers.get('authorization') ? 'c' : ''}|${pergunta.toLowerCase().replace(/\s+/g, ' ')}|${resumoTxt}`)}` : null;
  const guardada = kCache ? await env.CARTEIRA_KV.get(kCache) : null;
  if (guardada) return { texto: guardada, guardada: true };
  const client = clienteIA(env);
  const { criador } = await conferirLimite(req, env);
  // com o criador é sempre Ácido (antes, no Suave, o prompt mandava "proibido deboche" e "zoe sem dó" juntos)
  const humorIA = criador ? 'acido' : humor;
  // busca na web com teto do dia (15/11): passou do teto, a IA responde sem buscar (o criador não tem teto)
  const kBusca = `busca:${hojeUTC()}`;
  const buscasHoje = Number((await env.CARTEIRA_KV.get(kBusca)) || 0);
  const podeBuscar = criador || buscasHoje < Number(env.BUSCA_TETO_DIA || 15);
  // 15/11 (JF: "ele pode pesquisar na internet e não está"): a conversa ganhou a busca na web, até 2 buscas por
  // pergunta, só pra assunto de dinheiro (JF: "senão a IA gasta os créditos à toa"; a regra está no SISTEMA_CONVERSA). A busca é feita pelo servidor da IA; o que vai nela é só o assunto da pergunta, nunca os dados da pessoa.
  const messages = [{
    role: 'user',
    content: `Humor escolhido: ${humorIA}. ${HUMORES[humorIA]}${criador ? `\n\n${COM_O_CRIADOR}` : ''}${pesquisa ? `\n\n${PESQUISA_COMPRA}` : ''}${foco ? `\n\n${FOCO_FINANCAS}` : ''}${livre ? `\n\n${FOCO_LIVRE}` : ''}${emocao ? `\n\nComo você está agora (é a emoção do seu rosto no app): ${NOME_EMOCAO[emocao] || emocao}. Deixe isso aparecer de leve no tom, sem dizer o nome da emoção e sem exagero.` : ''}\n\nResumo do mês (só totais, em centavos):\n${resumoTxt}\n\nPergunta: ${pergunta}`,
  }];
  let r;
  for (let volta = 0; volta < 3; volta++) {
    r = await client.beta.messages.create({
      model: env.IA_MODELO_CONVERSA || modelo(env), // a conversa pode usar um modelo mais em conta que a leitura de fotos
      max_tokens: pesquisa ? 3500 : 2500, // resposta curta; a pesquisa de compra tem lista de lojas
      output_config: { effort: 'low' },
      system: SISTEMA_CONVERSA,
      ...(podeBuscar && !semBusca ? { tools: [pesquisa ? BUSCA_PESQUISA : BUSCA_WEB] } : {}),
      messages,
      ...extras(env),
    });
    // busca longa: a IA pausa a resposta; manda de volta pra ela continuar de onde parou
    if (r.stop_reason !== 'pause_turn') break;
    messages.push({ role: 'assistant', content: r.content });
  }
  const texto = textoDa(r);
  const usadas = Number(r?.usage?.server_tool_use?.web_search_requests || 0);
  if (usadas) await env.CARTEIRA_KV.put(kBusca, String(buscasHoje + usadas), { expirationTtl: 172800 });
  if (texto && kCache) await env.CARTEIRA_KV.put(kCache, texto, { expirationTtl: 3600 });
  return { texto: texto || 'Essa eu não posso responder. Pergunta outra coisa sobre a carteira?' };
}

export const SISTEMA_BANCOS = `Você é o C.A.O.S., do app Carteira JF. ${'Responda em português do Brasil, curto e em linguagem simples.'}
A pessoa quer comparar quanto rende o dinheiro parado (conta, caixinha, cofrinho) nos bancos dela.
Regras:
- Para cada banco, diga o rendimento típico em "% do CDI" que você conhece e se o dinheiro fica disponível na hora.
- Deixe claro que essas taxas mudam com frequência e que podem estar desatualizadas: a pessoa deve confirmar no app de cada banco.
- Se não souber de um banco, diga que não sabe. Nunca invente número.
- Use o CDI informado para mostrar a conta (ex.: 100% do CDI = X% ao ano).
- No fim, diga qual parece render mais pelo que você sabe, com a ressalva acima. Não recomende outros investimentos.
- No máximo 6 frases.`;

async function iaBancos(req, env) {
  const corpo = await lerCorpo(req);
  const bancos = (Array.isArray(corpo.bancos) ? corpo.bancos : []).map(b => String(b).trim().slice(0, 40)).filter(Boolean).slice(0, 8);
  if (!bancos.length) throw new ErroHttp(400, 'Faltou a lista de bancos.');
  const cdi = Number(corpo.cdi);
  const client = clienteIA(env);
  await conferirLimite(req, env);
  const r = await client.beta.messages.create({
    model: modelo(env),
    max_tokens: 16000,
    output_config: { effort: 'low' },
    system: SISTEMA_BANCOS,
    messages: [{ role: 'user', content: `Bancos: ${bancos.join(', ')}.${Number.isFinite(cdi) && cdi > 0 ? ` CDI atual: ${cdi}% ao ano.` : ''} Qual rende mais pro dinheiro parado?` }],
    ...extras(env),
  });
  return { texto: textoDa(r) || 'Essa eu não consegui responder agora. Confere o "% do CDI" no app de cada banco.' };
}

const SISTEMA_EXPLICAR = `Você é o C.A.O.S., assistente do app Carteira JF. A pessoa mandou um print do app do banco, de uma fatura ou de um extrato porque não entendeu o que está escrito.
Explique em português simples, em até 6 frases curtas: o que é a tela, o que significam os termos e números principais (ex.: fatura fechada, pagamento mínimo, rotativo, limite disponível, IOF, juros, saldo bloqueado, CDI) e o que a pessoa deveria olhar com atenção.
Nunca recomende investimento ou produto específico. Não repita números de conta, cartão, CPF ou nomes que aparecerem. Se a imagem não for de banco ou estiver ilegível, diga isso com gentileza.`;

// 2.3.1 (JF): a pessoa escolheu o foco "Só finanças"
// 2.3.3.4 (JF, 17/11): no "Papo livre" ele conversa, mas não vira enciclopédia (gasta crédito e perde o foco)
const FOCO_LIVRE = 'PAPO LIVRE: pode conversar de leve (como a pessoa está, opinião, brincadeira, desabafo), sempre curto. Mas pergunta de pesquisa ou curiosidade sem nada de dinheiro (filme em cartaz, futebol, capital de país, história, receita, tradução) você não responde: diga numa frase gentil que é só uma IA de bolso pras finanças, indique o ChatGPT, o Gemini, o Copilot ou o Claude, e puxe de volta pro dinheiro.';
const FOCO_FINANCAS = 'FOCO: a pessoa escolheu "Só finanças". Responda só o que tiver a ver com dinheiro (gastos, contas, preços, salário, investimentos, economia, compras, planos). Se a pergunta fugir disso, não responda o conteúdo: diga numa frase gentil que isso foge do seu papel de parceiro financeiro, sugira buscar no Google e puxe de volta pras finanças. Desabafo pessoal: acolha em uma frase, sem conselho amoroso, e lembre de não decidir dinheiro no calor da emoção.';

/** "Explica o print do banco" (06/11): devolve um texto curto explicando a tela. A imagem só chega aqui quando a pessoa pede. */
async function iaExplicar(req, env) {
  const corpo = await lerCorpo(req);
  const imagem = String(corpo.imagem || '');
  const tipo = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(corpo.tipo) ? corpo.tipo : null;
  if (!imagem || !tipo) throw new ErroHttp(400, 'Mande a imagem (base64) e o tipo.');
  if (imagem.length > MAX_IMAGEM_B64 || !/^[A-Za-z0-9+/=]+$/.test(imagem)) throw new ErroHttp(400, 'Imagem inválida ou grande demais.');
  const humor = HUMORES[corpo.humor] ? corpo.humor : 'suave';
  const duvida = String(corpo.duvida || '').trim().slice(0, 300);
  const client = clienteIA(env);
  await conferirLimite(req, env, { foto: true });
  const r = await client.beta.messages.create({
    model: modelo(env),
    max_tokens: 16000,
    output_config: { effort: 'medium' },
    system: `${SISTEMA_EXPLICAR}\n${HUMORES[humor]}`,
    messages: [{
      role: 'user',
      content: [
        { type: 'image', source: { type: 'base64', media_type: tipo, data: imagem } },
        { type: 'text', text: duvida ? `Minha dúvida: ${duvida}` : 'Não entendi o que o banco quis dizer aqui. Me explica?' },
      ],
    }],
    ...extras(env),
  });
  return { texto: textoDa(r) || 'Não consegui entender essa imagem. Tenta um print mais nítido?' };
}

export function esquemaImagem(ids) {
  return {
    type: 'object',
    properties: {
      tipo: { type: 'string', enum: ['comprovante', 'nota_fiscal', 'extrato', 'fatura', 'saldo', 'cartao', 'investimento', 'pedido', 'cambio', 'outro'] }, // 3.1.3: cambio (compra de moeda)
      // 2.9.9.8.2 (JF, 15/12, prints do pedido da Amazon: "tem até parcelado no cartão"): parcelas e o produto, quando aparecem
      parcelas: { type: 'integer', description: 'Em quantas vezes a compra foi parcelada no cartão, se estiver escrito ("Em 5x de R$ 17,89", "10x sem juros"). 1 se for à vista ou não aparecer.' },
      produto: { type: 'string', description: 'O que foi comprado, se o nome do produto aparecer no print (curto, ex.: "Fone de ouvido", "Tablet"). Vazio se não aparecer. Nunca nome de pessoa nem endereço.' },
      valor_centavos: { type: 'integer', description: 'Valor total pago, em centavos. 0 se não achar.' },
      data: { type: 'string', description: 'Data da compra no formato AAAA-MM-DD, ou vazio se não achar.' },
      // 2.5.5 (JF, 05/12, "Brasa Urbana" às 22h34): a hora ajuda a adivinhar a categoria de nome desconhecido
      hora: { type: 'string', description: 'Hora da compra no formato HH:MM (24 h), ou vazio se não aparecer.' },
      estabelecimento: { type: 'string', description: 'Nome da loja ou de quem recebeu, curto. Vazio se não achar.' },
      categoria: { type: 'string', enum: [...ids, ''] },
      // 3.2.5 (JF, 07/12: "o C.A.O.S. tem que ler o print pagando com esses apps; não só interpretar, ler"): o que está
      // ESCRITO no print sobre como pagou, em qual app, e o desconto. Copiado do print, nunca deduzido.
      pagamento: { type: 'string', description: 'Como pagou, copiado do jeito que está escrito no print (ex.: "Pix", "Crédito Nubank •••• 1234", "Saldo 99Pay", "Cartão Atacadão", "Vale-refeição Alelo"). Vazio se o print não mostrar.' },
      // 2.9.9.8 (JF, 14/12: "cartão, Pix, crédito, débito, cheque especial, cheque… saldo de aplicativo"): boleto, cheque e cheque especial
      forma: { type: 'string', enum: ['pix', 'debito', 'credito', 'dinheiro', 'vale', 'saldo_app', 'boleto', 'cheque', 'cheque_especial', ''], description: 'A forma de pagamento que está escrita no print. "Debitamos/debitado da sua conta" = debito. Saldo guardado num app ou loja (Uber Cash, saldo 99Pay, saldo Mercado Pago, saldo da conta Amazon, saldo iFood, gift card) = saldo_app. Vale-refeição/alimentação = vale. Conta paga com boleto = boleto. Saldo ficou negativo ou usou "limite da conta"/"cheque especial" = cheque_especial. Vazio se não estiver escrita.' },
      app: { type: 'string', description: 'App ou plataforma onde a compra foi feita, se o print for de um app (iFood, 99, Uber, Rappi, Mercado Livre, app do mercado). Vazio se não for print de app.' },
      // 3.1.2 (JF, 17/12, cobrança Pix da Steam pela Pay2All: "Valor Original R$ 15,54", "Valor total R$ 16,48"): a taxa
      // cobrada a mais por pagar desse jeito. O C.A.O.S. mostra quanto foi e quanto isso dá em porcentagem.
      taxa_centavos: { type: 'integer', description: 'Taxa, tarifa ou juros cobrados a mais nesse pagamento, quando o print mostra o valor original e um total maior (ex.: "Valor original R$ 15,54" e "Valor total R$ 16,48" = 94), ou uma linha de taxa/tarifa de serviço/conveniência. Em centavos. 0 se não aparecer. Frete não é taxa.' },
      desconto_centavos: { type: 'integer', description: 'Desconto que aparece escrito no print (cupom, clube, oferta do app), em centavos. 0 se não aparecer.' },
      // 3.3.0 (JF, 08/12: "meu cartão foi recusado; se eu mando o print, ele anota mesmo recusado"): o print diz se a compra passou
      recusado: { type: 'boolean', description: 'true se o print mostra que a compra ou o pagamento NÃO passou (recusado, negado, não autorizado, não aprovado, cancelado, saldo ou limite insuficiente, cheque devolvido/sem fundos). false se foi pago.' },
      resumo: { type: 'string', description: 'Uma frase curta, em português, dizendo o que é a imagem.' },
      confianca: { type: 'string', enum: ['alta', 'media', 'baixa'] },
      // 3.4.8 (JF, 08/12: print do saldo do Banestes virou "Não achei valor"): a tela do banco com o SALDO
      saldos: {
        type: 'array',
        description: 'Cada SALDO de conta que aparece na tela do app do banco (conta corrente, poupança, cofrinho). Vazio se não for tela de saldo. Limite de cartão não é saldo. Meli Dólar e C6 Átomos não são saldo (vão em pontos). Saldo do vale-refeição/alimentação (LeCard, Alelo, VR…) é saldo. Saldo de CARTÃO DE TRANSPORTE (GVBus, Bilhete Único, Riocard…) que aparece na tela do banco também é saldo, à parte: conta = o nome do cartão (ex.: "Cartão GVBus"), nunca "Conta corrente"; o número do cartão não vai.' /* 3.1.5.2 (JF, 22/12, Banestes com a Recarga GVBus) */,
        items: {
          type: 'object',
          properties: {
            conta: { type: 'string', description: 'O tipo da conta como está escrito (ex.: "Conta corrente", "Poupança").' },
            valor_centavos: { type: 'integer', description: 'O saldo em centavos (negativo se estiver negativo).' },
          },
          required: ['conta', 'valor_centavos'],
          additionalProperties: false,
        },
      },
      // 3.5.0 (JF, 08/12, Pix "Agendado para 5/jan/2027" no Mercado Pago): o que está AGENDADO pra frente
      agendados: {
        type: 'array',
        description: 'Cada pagamento ou transferência AGENDADO para uma data futura que aparece no print ("Agendado para…", "Programado"). Reserva de cofrinho que já aconteceu vai em "cofrinho". Não entra em "pagamentos". Vazio se não tiver.',
        items: {
          type: 'object',
          properties: {
            descricao: { type: 'string', description: 'Pra quem ou o quê, curto, como está escrito.' },
            valor_centavos: { type: 'integer' },
            data: { type: 'string', description: 'Data agendada AAAA-MM-DD.' },
            sentido: { type: 'string', enum: ['saida', 'entrada'] },
          },
          required: ['descricao', 'valor_centavos', 'data', 'sentido'],
          additionalProperties: false,
        },
      },
      // 2.9.9.1 (JF, 11/12, extrato do Mercado Pago com "Cofrinho Mercado Livre · Reserva programada" e o reembolso
      // de uma compra do Mercado Livre): dinheiro indo pro cofrinho não é gasto, e reembolso não é renda
      cofrinho: {
        type: 'array',
        description: 'Cada movimento de dinheiro entre a conta e um cofrinho, caixinha, porquinho ou reserva do mesmo app ("Cofrinho …", "Reserva programada", "Reserva por gasto", "Guardado na caixinha", "Resgate do cofrinho"). Não entra em "pagamentos" (o dinheiro só mudou de lugar). Vazio se não tiver.',
        items: {
          type: 'object',
          properties: {
            descricao: { type: 'string', description: 'Nome do cofrinho, como está escrito.' },
            valor_centavos: { type: 'integer' },
            data: { type: 'string', description: 'AAAA-MM-DD.' },
            sentido: { type: 'string', enum: ['ida', 'volta'], description: 'ida = da conta pro cofrinho; volta = do cofrinho pra conta.' },
            programada: { type: 'boolean', description: 'true se o print diz que é automática ou programada (ex.: "Reserva programada").' },
          },
          required: ['descricao', 'valor_centavos', 'data', 'sentido', 'programada'],
          additionalProperties: false,
        },
      },
      estornos: {
        type: 'array',
        description: 'Cada ESTORNO, REEMBOLSO ou DEVOLUÇÃO de compra que aparece no print ("Reembolsamos…", "Estorno", "Reembolso aprovado", "Devolução"). Não entra em "pagamentos" nem conta como renda. Vazio se não tiver.',
        items: {
          type: 'object',
          properties: {
            descricao: { type: 'string', description: 'O produto ou a loja da compra devolvida, curto.' },
            valor_centavos: { type: 'integer' },
            data: { type: 'string', description: 'Data do reembolso AAAA-MM-DD.' },
          },
          required: ['descricao', 'valor_centavos', 'data'],
          additionalProperties: false,
        },
      },
      // 3.5.1 (JF, 08/12: "Rendeu R$ 12,60 nos últimos 5 meses" no Mercado Pago)
      rendimento_centavos: { type: 'integer', description: 'Quanto o app diz que o dinheiro RENDEU (ex.: "Rendeu R$ 12,60 nos últimos 5 meses"), em centavos. 0 se não aparecer.' },
      rendimento_texto: { type: 'string', description: 'A frase do rendimento como está no print, curta (ex.: "Rendeu R$ 12,60 nos últimos 5 meses"). Vazio se não aparecer.' },
      // 2.8.5.1 (JF, 09/12, print do cartão PicPay: "falta ele aprender a ler o saldo do cartão, limite")
      cartao: {
        type: 'object',
        description: 'Se o print for a tela do CARTÃO DE CRÉDITO no app do banco (limite, usado/consumido, disponível). Tudo 0 se não for.',
        properties: {
          limite_total_centavos: { type: 'integer', description: 'Limite total/atual do cartão em centavos. 0 se não aparecer.' },
          limite_usado_centavos: { type: 'integer', description: 'Limite usado/consumido/utilizado em centavos. 0 se não aparecer.' },
          limite_disponivel_centavos: { type: 'integer', description: 'Limite disponível em centavos (no C6 aparece como "Limite restante"). 0 se não aparecer.' },
          fatura_atual_centavos: { type: 'integer', description: 'Valor da fatura atual/aberta em centavos. 0 se não aparecer.' },
          // 2.8.6 (JF, 09/12: "cartão que não está cadastrado: cria e já anota"): os dias pra criar o cartão
          fechamento_dia: { type: 'integer', description: 'Dia do mês em que a fatura fecha ("fecha dia 3", "fechamento 03/12" → 3). 0 se não aparecer.' },
          vencimento_dia: { type: 'integer', description: 'Dia do mês em que a fatura vence ("vence dia 10", "vencimento 10/12" → 10). 0 se não aparecer.' },
        },
        required: ['limite_total_centavos', 'limite_usado_centavos', 'limite_disponivel_centavos', 'fatura_atual_centavos', 'fechamento_dia', 'vencimento_dia'],
        additionalProperties: false,
      },
      // 2.8.6 (JF, 09/12: "o Meli Dólar e os átomos do C6 funcionam como cofrinho: mandou o print, ele já anota")
      pontos: {
        type: 'object',
        description: 'Se o print mostrar o saldo de C6 Átomos (pontos do C6) ou de Meli Dólar (Mercado Pago). Programa vazio e 0 se não mostrar.',
        properties: {
          programa: { type: 'string', enum: ['', 'c6_atomos', 'meli_dolar'] },
          quantidade: { type: 'number', description: 'C6 Átomos: a quantidade de pontos (ex.: 791.42). Meli Dólar: o valor em REAIS que o app mostra (ex.: 25.11). 0 se não aparecer.' },
        },
        required: ['programa', 'quantidade'],
        additionalProperties: false,
      },
      // 2.8.5 (JF, 09/12: "tá aqui o investimento que eu fiz… anotar no banco, rendimento, anuidade, tudo isso")
      investimento: {
        type: 'object',
        description: 'Se o print for comprovante ou tela de uma APLICAÇÃO/investimento (CDB, LCI, LCA, Tesouro, fundo, ações, cripto, previdência). Tudo vazio/0 se não for.',
        properties: {
          produto: { type: 'string', description: 'O produto como está escrito, curto (ex.: "CDB", "LCA", "Tesouro IPCA+ 2035", "Fundo DI"). Vazio se não for investimento.' },
          instituicao: { type: 'string', description: 'Banco ou corretora (ex.: Nubank, Inter, XP). Vazio se não aparecer.' },
          valor_centavos: { type: 'integer', description: 'Valor aplicado em centavos. 0 se não for investimento.' },
          rentabilidade: { type: 'string', description: 'Quanto rende, como está escrito (ex.: "110% do CDI", "IPCA + 6,5% a.a.", "13,5% a.a.", "Selic + 0,1%"). Vazio se não aparecer.' },
          vencimento: { type: 'string', description: 'Data de vencimento AAAA-MM-DD (ou só o ano). Vazio se não aparecer.' },
          liquidez: { type: 'string', description: 'Como está escrito: "diária", "no vencimento", "D+1"… Vazio se não aparecer.' },
          taxa: { type: 'string', description: 'Taxa de administração, custódia ou anuidade, como está escrita (ex.: "1% a.a.", "isento"). Vazio se não aparecer.' },
        },
        required: ['produto', 'instituicao', 'valor_centavos', 'rentabilidade', 'vencimento', 'liquidez', 'taxa'],
        additionalProperties: false,
      },
      // 3.1.3 (JF, 18/12, "Comprar Dólar" no Inter pra Global Account): compra de moeda não é gasto, é troca de moeda
      cambio: {
        type: 'object',
        description: 'Se o print for COMPRA DE MOEDA estrangeira (câmbio, "Comprar Dólar", "Carregamento realizado" numa conta global/internacional como Global Account do Inter, Wise, Nomad, C6 Global). Tudo vazio/0 se não for.',
        properties: {
          moeda: { type: 'string', enum: ['USD', 'EUR', 'GBP', 'CAD', 'CHF', ''], description: 'A moeda comprada. Vazio se não for câmbio.' },
          valor_moeda_centavos: { type: 'integer', description: 'Quanto chegou na moeda estrangeira, em centavos (US$ 1,68 = 168). 0 se não for câmbio.' },
          iof_centavos: { type: 'integer', description: 'IOF em reais, em centavos, se estiver escrito em reais. 0 se não aparecer.' },
          destino: { type: 'string', description: 'A conta que recebeu, como está escrita (ex.: "Global Account"). Vazio se não aparecer.' },
        },
        required: ['moeda', 'valor_moeda_centavos', 'iof_centavos', 'destino'],
        additionalProperties: false,
      },
      banco: { type: 'string', description: 'Nome do banco ou app do print (ex.: Mercado Pago, Nubank, Banestes). Vazio se não der pra saber.' },
      // 14/11 (JF: "mandei print com 5 pagamentos e ele só lançou um"): cada pagamento visível, um por item
      pagamentos: {
        type: 'array',
        description: 'Cada pagamento/gasto que aparece na imagem (extrato, lista de Pix, fatura). Um comprovante só = 1 item.',
        items: {
          type: 'object',
          properties: {
            valor_centavos: { type: 'integer' },
            data: { type: 'string', description: 'AAAA-MM-DD ou vazio' },
            estabelecimento: { type: 'string' },
            categoria: { type: 'string', enum: [...ids, ''] },
          },
          required: ['valor_centavos', 'data', 'estabelecimento', 'categoria'],
          additionalProperties: false,
        },
      },
    },
    required: ['tipo', 'cambio', 'parcelas', 'produto', 'valor_centavos', 'data', 'hora', 'estabelecimento', 'categoria', 'pagamento', 'forma', 'app', 'desconto_centavos', 'taxa_centavos', 'recusado', 'resumo', 'confianca', 'pagamentos', 'saldos', 'agendados', 'cofrinho', 'estornos', 'banco', 'rendimento_centavos', 'rendimento_texto', 'investimento', 'cartao', 'pontos'],
    additionalProperties: false,
  };
}

/** Esquema do print de oferta (13/11): loja, preço, parcelas, frete e desconto no Pix de cada oferta visível. */
export function esquemaOfertas() {
  const oferta = {
    type: 'object',
    properties: {
      loja: { type: 'string', description: 'Nome da loja ou marketplace (ex.: Amazon, Mercado Livre, Shopee). Vazio se não aparecer.' },
      preco_centavos: { type: 'integer', description: 'Preço à vista do produto, em centavos. 0 se não achar.' },
      parcelas: { type: 'integer', description: 'Número de parcelas oferecido (ex.: 10). 0 se não aparecer.' },
      parcela_centavos: { type: 'integer', description: 'Valor de cada parcela, em centavos. 0 se não aparecer.' },
      sem_juros: { type: 'boolean' },
      frete_centavos: { type: 'integer', description: 'Frete em centavos. 0 se grátis ou se não aparecer.' },
      frete_gratis: { type: 'boolean' },
      desconto_pix_pct: { type: 'number', description: 'Desconto no Pix/à vista em %, se aparecer. 0 se não.' },
    },
    required: ['loja', 'preco_centavos', 'parcelas', 'parcela_centavos', 'sem_juros', 'frete_centavos', 'frete_gratis', 'desconto_pix_pct'],
    additionalProperties: false,
  };
  return {
    type: 'object',
    properties: {
      produto: { type: 'string', description: 'O produto, curto (ex.: geladeira 400 L). Vazio se não der pra saber.' },
      ofertas: { type: 'array', items: oferta, description: 'Uma por loja visível no print, no máximo 6.' },
    },
    required: ['produto', 'ofertas'],
    additionalProperties: false,
  };
}

async function iaOfertas(req, env) {
  const corpo = await lerCorpo(req);
  const imagem = String(corpo.imagem || '');
  const tipo = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(corpo.tipo) ? corpo.tipo : null;
  if (!imagem || !tipo) throw new ErroHttp(400, 'Mande a imagem (base64) e o tipo.');
  if (imagem.length > MAX_IMAGEM_B64 || !/^[A-Za-z0-9+/=]+$/.test(imagem)) throw new ErroHttp(400, 'Imagem inválida ou grande demais.');
  const client = clienteIA(env);
  await conferirLimite(req, env, { foto: true });
  const r = await client.beta.messages.create({
    model: modelo(env),
    max_tokens: 4000,
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: esquemaOfertas() } },
    system: 'Você lê prints de ofertas de lojas online no Brasil para um app pessoal que compara preços. Extraia só o que estiver visível no print. Não invente: se não aparecer, use 0, vazio ou false.',
    messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: tipo, data: imagem } }, { type: 'text', text: 'Leia as ofertas deste print.' }] }],
    ...extras(env),
  });
  const texto = textoDa(r);
  if (!texto) throw new ErroHttp(422, 'A IA não conseguiu ler esse print.');
  let dados;
  try { dados = JSON.parse(texto); } catch { throw new ErroHttp(502, 'A IA respondeu num formato inesperado.'); }
  const inteiro = v => (Number.isInteger(v) && v > 0 && v < 10_000_000_00 ? v : 0);
  return {
    produto: String(dados.produto || '').slice(0, 60),
    ofertas: (Array.isArray(dados.ofertas) ? dados.ofertas : []).slice(0, 6).map(o => ({
      loja: String(o?.loja || '').replace(/[<>"'`]/g, '').slice(0, 30),
      preco_centavos: inteiro(o?.preco_centavos),
      parcelas: Number.isInteger(o?.parcelas) && o.parcelas > 0 && o.parcelas <= 48 ? o.parcelas : 0,
      parcela_centavos: inteiro(o?.parcela_centavos),
      sem_juros: o?.sem_juros === true,
      frete_centavos: inteiro(o?.frete_centavos),
      frete_gratis: o?.frete_gratis === true,
      desconto_pix_pct: typeof o?.desconto_pix_pct === 'number' && o.desconto_pix_pct > 0 && o.desconto_pix_pct < 90 ? Math.round(o.desconto_pix_pct * 10) / 10 : 0,
    })).filter(o => o.loja && o.preco_centavos),
  };
}

async function iaImagem(req, env) {
  const corpo = await lerCorpo(req);
  const imagem = String(corpo.imagem || '');
  const tipo = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(corpo.tipo) ? corpo.tipo : null;
  if (!imagem || !tipo) throw new ErroHttp(400, 'Mande a imagem (base64) e o tipo.');
  if (imagem.length > MAX_IMAGEM_B64 || !/^[A-Za-z0-9+/=]+$/.test(imagem)) throw new ErroHttp(400, 'Imagem inválida ou grande demais.');
  const legenda = String(corpo.legenda || '').replace(/["\n\r]/g, ' ').trim().slice(0, 200);
  const cats = (Array.isArray(corpo.categorias) ? corpo.categorias : [])
    .filter(c => c && /^[a-z_]{1,20}$/.test(c.id)).slice(0, 30)
    .map(c => ({ id: c.id, nome: String(c.nome || c.id).slice(0, 30) }));
  const client = clienteIA(env);
  await conferirLimite(req, env, { foto: true });
  const r = await client.beta.messages.create({
    model: modelo(env),
    max_tokens: 16000,
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: esquemaImagem(cats.map(c => c.id)) } },
    system: 'Você lê fotos de comprovantes, notas fiscais, faturas e extratos para um app pessoal de controle de gastos no Brasil. Extraia só o que estiver visível. Não invente: se não tiver certeza, use 0, vazio e confiança baixa. Se a imagem tiver VÁRIOS pagamentos (extrato, lista de Pix, fatura), coloque CADA um em "pagamentos" (só saídas de dinheiro, não entradas nem saldo); valor_centavos fica com a soma. A legenda da pessoa, se vier, é uma pista (ex.: qual categoria ou forma de pagamento). Em fatura ou extrato: se o banco mostrar a categoria do gasto (Supermercado, Restaurantes, Drogaria…), use ela pra escolher a categoria; a data de cada gasto é a do título do dia logo acima dele; estabelecimento é só o nome da loja, sem a cidade e sem "BRA"; deixe de fora pagamento de fatura, estorno, débito automático parcial e crédito (valor positivo/verde); estorno, reembolso ou devolução de compra vai em "estornos"; dinheiro indo pro cofrinho/caixinha/reserva (ou voltando dele) vai em "cofrinho", nunca em "pagamentos"; compra parcelada ("Parcela 1 de 2") vale o valor da parcela mostrada; transação recusada, negada ou não autorizada fica de fora de "pagamentos" (não saiu dinheiro). Se o print inteiro for de compra recusada, marque recusado = true e diga isso no resumo. Print de app (iFood, 99, Uber, Rappi, app do mercado): o valor é o total pago (depois do desconto), estabelecimento é a loja ou o restaurante (numa corrida, "Corrida 99"/"Corrida Uber"), e leia LITERALMENTE a forma de pagamento e o desconto que estiverem escritos; não deduza o que não está na imagem. Janela de detalhes aberta por cima de uma lista escurecida (ex.: "Detalhes da Transação"): leia SÓ a janela, um pagamento só; a lista do fundo fica de fora. "Saldo da carteira"/"saldo da conta" de um app = saldo_app. Número da loja no nome (ex.: "Drogaria Exemplo - 1234") não é final de cartão; estabelecimento sem a cidade. Tela inicial do app do banco mostrando o SALDO (conta corrente, poupança): tipo = "saldo", cada saldo em "saldos", valor_centavos 0 e "pagamentos" vazio (atalhos, transações favoritas e favorecidos não são pagamentos). Pagamento ou transferência AGENDADO pra uma data futura vai em "agendados" (nunca em "pagamentos": ainda não saiu dinheiro). Comprovante ou tela de APLICAÇÃO/investimento (CDB, LCI, LCA, Tesouro, fundo, ações, cripto): tipo = "investimento", preencha "investimento", valor_centavos 0 e "pagamentos" vazio (investir não é gasto). Tela do CARTÃO DE CRÉDITO no app do banco mostrando limite (total, usado/consumido, disponível): tipo = "cartao", preencha "cartao", valor_centavos 0 e "pagamentos" vazio (limite usado não é compra nova). Print da CENTRAL DE NOTIFICAÇÕES do celular (resumo do iPhone, barra do Android, tela de bloqueio): cada notificação de compra APROVADA ou Pix ENVIADO vira um item de "pagamentos" (valor, data e hora escritos nela; estabelecimento como está escrito; pagamento do jeito que ela diz, ex.: "Crédito final 1234"); ignore notificações que não são de dinheiro, compra recusada e Pix recebido; a MESMA compra avisada em 2 notificações (ex.: o banco manda uma do app dele e outra da Carteira/Wallet, com o mesmo valor e a mesma loja, no mesmo horário) é UM item só; "IFD*" no nome é o iFood (o número depois é o código do iFood, não a loja) e, se no mesmo print o iFood avisar "Pedido confirmado" / "<restaurante> já começou a preparar o pedido" (sem valor, não é outro item), estabelecimento = esse restaurante (sem o *bairro*) e app = "iFood"; notificação de propaganda (Netflix, streaming, loja anunciando) não é pagamento. Lista de transações da fatura (ex.: tela "Transações" do app do banco): cada compra é um item; "Inclusão de Pagamento" e valor negativo ficam de fora; "IOF Compra Internacional" é um item à parte; compra em dólar vale o valor em reais mostrado. Comprovante de COMPRA DE MOEDA estrangeira ("Comprar Dólar", câmbio, "Carregamento realizado" numa conta global como Global Account, Wise, Nomad): tipo = "cambio", valor_centavos = o total em REAIS que saiu ("Valor total", "Você envia"), preencha "cambio" (moeda, quanto chegou na moeda, IOF em reais, destino), "pagamentos" vazio (não é gasto: o dinheiro só muda de moeda).' + ' Tela de PEDIDO de loja online (Amazon, Mercado Livre, Shopee, Magalu…, com "Resumo do pedido" ou "Detalhes do pedido"): tipo = "pedido", valor_centavos = o "Total geral"/"Pedido total"/"Total pago" (com frete, depois de promoção, cupom e pontos; nunca o preço riscado; cashback é dinheiro que volta depois: não desconta do valor nem entra no desconto), desconto_centavos = promoções + pontos usados (moedas, "Shopping Credit" e crédito da loja também; "Economizou" é o desconto todo), app = a loja ou o marketplace (reconheça pelo layout: Shopee é laranja), estabelecimento = a loja vendedora quando aparecer (no marketplace, o nome em cima do produto), senão a própria loja, data = a do pedido ou do pagamento ("Tempo do pedido", "Data do pedido"; nunca "Postado em", "Concluído em" nem a previsão de "Entrega"; sem data da compra na tela, deixe vazio; sem ano escrito, como "5 de dezembro", é o ano de hoje, ou o anterior se cair depois de hoje), parcelas = o número de "Em Nx" ou "Parcelamento Nx" ("com parcelamento" sem o número: 0), pagamento como está escrito, com a linha das parcelas (ex.: "Mastercard final 1234, 5x de R$ 14,00 sem juros"), produto = o item se aparecer; NUNCA copie nome de pessoa, endereço, CPF ou número do pedido.', // 2.5.7.4 / 2.8.7 (JF, 10/12: notificação do banco e lista da fatura) / 2.9.9.8.2 (JF, 15/12: pedido da Amazon) / 2.9.9.9.1 (JF, 15/12: pedido da Shopee) / 2.9.9.9.2 (JF, 15/12: Mercado Livre, cashback e data sem ano) / 2.9.9.9.3 (JF, 15/12: iFood, janela de detalhes e saldo da carteira) / 2.9.9.9.4 (JF, 15/12: Shein, data da entrega não é a da compra; AliExpress e Temu: moedas e crédito da loja) / 2.9.9.8.1 (JF, 14/12: banco que manda 2 avisos por gasto) / 3.1.5.1 (JF, 21/12: IFD* e o aviso do iFood no mesmo print) / 3.4.8 / 3.5.0 / 3.2.5 (JF, 07/12: prints da fatura do Inter)
    messages: [{
      role: 'user',
      content: [
        { type: 'image', source: { type: 'base64', media_type: tipo, data: imagem } },
        { type: 'text', text: `Categorias do app (use o id): ${cats.map(c => `${c.id} = ${c.nome}`).join('; ')}. Hoje é ${agoraNoFuso('America/Sao_Paulo').dia}.${legenda ? ` Legenda da pessoa: "${legenda}"` : ''}` },
      ],
    }],
    ...extras(env),
  });
  const texto = textoDa(r);
  if (!texto) throw new ErroHttp(422, 'A IA não conseguiu ler essa imagem.');
  let dados;
  try {
    dados = JSON.parse(texto);
  } catch {
    throw new ErroHttp(502, 'A IA respondeu num formato inesperado.');
  }
  return {
    tipo: dados.tipo,
    valor_centavos: Number.isInteger(dados.valor_centavos) && dados.valor_centavos > 0 ? dados.valor_centavos : 0,
    data: /^\d{4}-\d{2}-\d{2}$/.test(dados.data) ? dados.data : '',
    hora: /^([01]\d|2[0-3]):[0-5]\d$/.test(dados.hora || '') ? dados.hora : '',
    estabelecimento: String(dados.estabelecimento || '').slice(0, 80),
    categoria: cats.some(c => c.id === dados.categoria) ? dados.categoria : '',
    pagamento: String(dados.pagamento || '').slice(0, 60),
    // 2.9.9.8.2: boleto, cheque e cheque especial (2.9.9.8) estavam no esquema mas a limpeza jogava fora
    forma: ['pix', 'debito', 'credito', 'dinheiro', 'vale', 'saldo_app', 'boleto', 'cheque', 'cheque_especial'].includes(dados.forma) ? dados.forma : '',
    parcelas: Number.isInteger(dados.parcelas) && dados.parcelas >= 2 && dados.parcelas <= 48 ? dados.parcelas : 1, // 2.9.9.8.2
    produto: String(dados.produto || '').replace(/[<>]/g, '').slice(0, 60),
    app: String(dados.app || '').slice(0, 40),
    desconto_centavos: Number.isInteger(dados.desconto_centavos) && dados.desconto_centavos > 0 ? dados.desconto_centavos : 0,
    // 3.1.2: taxa maior que o próprio total é leitura errada; joga fora
    taxa_centavos: Number.isInteger(dados.taxa_centavos) && dados.taxa_centavos > 0 && dados.taxa_centavos < (dados.valor_centavos || 0) ? dados.taxa_centavos : 0,
    recusado: dados.recusado === true, // 3.3.0
    resumo: String(dados.resumo || '').slice(0, 200),
    confianca: ['alta', 'media', 'baixa'].includes(dados.confianca) ? dados.confianca : 'baixa',
    itens: limparPagamentos(dados.pagamentos, cats),
    saldos: limparSaldos(dados.saldos), // 3.4.8
    agendados: limparAgendados(dados.agendados), // 3.5.0
    cofrinho: limparCofrinho(dados.cofrinho), // 2.9.9.1
    estornos: limparEstornos(dados.estornos), // 2.9.9.1
    banco: String(dados.banco || '').slice(0, 40),
    cambio: limparCambio(dados.cambio), // 3.1.3
    investimento: limparInvestimento(dados.investimento), // 2.8.5
    cartao: limparCartao(dados.cartao), // 2.8.5.1
    pontos: limparPontos(dados.pontos), // 2.8.6
    rendimento_centavos: Number.isInteger(dados.rendimento_centavos) && dados.rendimento_centavos > 0 && dados.rendimento_centavos < 1e12 ? dados.rendimento_centavos : 0, // 3.5.1
    rendimento_texto: String(dados.rendimento_texto || '').replace(/[<>]/g, '').slice(0, 80),
  };
}

const dataOk = d => /^\d{4}-\d{2}-\d{2}$/.test(d || '');
const valorOk = v => Number.isInteger(v) && v > 0 && v < 1e12;
/** 2.9.9.1: limpa os movimentos de cofrinho (no máximo 10). Pura. */
export function limparCofrinho(lista) {
  return (Array.isArray(lista) ? lista : []).filter(x => x && valorOk(x.valor_centavos) && dataOk(x.data)).slice(0, 10)
    .map(x => ({ descricao: String(x.descricao || '').slice(0, 60), valor_centavos: x.valor_centavos, data: x.data, sentido: x.sentido === 'volta' ? 'volta' : 'ida', programada: x.programada === true }));
}

/** 2.9.9.1: limpa os estornos/reembolsos (no máximo 10). Pura. */
export function limparEstornos(lista) {
  return (Array.isArray(lista) ? lista : []).filter(x => x && valorOk(x.valor_centavos) && dataOk(x.data)).slice(0, 10)
    .map(x => ({ descricao: String(x.descricao || '').slice(0, 60), valor_centavos: x.valor_centavos, data: x.data }));
}

/** 3.5.0: limpa os agendamentos que a IA leu (no máximo 5, valor positivo, data válida). Pura. */
export function limparAgendados(lista) {
  return (Array.isArray(lista) ? lista : []).filter(x => x && Number.isInteger(x.valor_centavos) && x.valor_centavos > 0 && x.valor_centavos < 1e12 && /^\d{4}-\d{2}-\d{2}$/.test(x.data || '')).slice(0, 5)
    .map(x => ({ descricao: String(x.descricao || '').slice(0, 60), valor_centavos: x.valor_centavos, data: x.data, sentido: x.sentido === 'entrada' ? 'entrada' : 'saida' }));
}

/** 2.8.5.1: limpa os números do cartão (limite, usado, disponível, fatura) que a IA leu. Pura. */
export function limparCartao(c) {
  if (!c || typeof c !== 'object') return null;
  const n = x => (Number.isInteger(x) && x > 0 && x <= 10_000_000_00 ? x : 0);
  const dia = x => (Number.isInteger(x) && x >= 1 && x <= 31 ? x : 0); // 2.8.6
  const r = { limite_total_centavos: n(c.limite_total_centavos), limite_usado_centavos: n(c.limite_usado_centavos),
    limite_disponivel_centavos: n(c.limite_disponivel_centavos), fatura_atual_centavos: n(c.fatura_atual_centavos),
    fechamento_dia: dia(c.fechamento_dia), vencimento_dia: dia(c.vencimento_dia) };
  return r.limite_total_centavos || r.limite_disponivel_centavos || r.limite_usado_centavos ? r : null;
}

/** 2.8.6: limpa o saldo de pontos (C6 Átomos) ou de Meli Dólar lido no print. Pura. */
export function limparPontos(p) {
  if (!p || typeof p !== 'object' || !['c6_atomos', 'meli_dolar'].includes(p.programa)) return null;
  const q = Number(p.quantidade);
  if (!(q > 0 && q < 1e8)) return null;
  return { programa: p.programa, quantidade: Math.round(q * 100) / 100 };
}

/** 2.8.5: limpa o investimento que a IA leu no comprovante. Pura. */
/** 3.1.3: limpa a compra de moeda lida no print (moeda conhecida e valor positivo). Pura. */
export function limparCambio(v) {
  if (!v || typeof v !== 'object' || !['USD', 'EUR', 'GBP', 'CAD', 'CHF'].includes(v.moeda) || !Number.isInteger(v.valor_moeda_centavos) || v.valor_moeda_centavos <= 0 || v.valor_moeda_centavos > 10_000_000_000) return null;
  return { moeda: v.moeda, valor_moeda_centavos: v.valor_moeda_centavos, iof_centavos: Number.isInteger(v.iof_centavos) && v.iof_centavos > 0 ? v.iof_centavos : 0,
    destino: String(v.destino || '').replace(/[<>]/g, '').slice(0, 40) };
}

export function limparInvestimento(v) {
  if (!v || typeof v !== 'object' || !Number.isInteger(v.valor_centavos) || v.valor_centavos <= 0 || v.valor_centavos > 10_000_000_000) return null;
  const txt = (x, n) => String(x || '').replace(/[<>]/g, '').slice(0, n);
  return { produto: txt(v.produto, 40), instituicao: txt(v.instituicao, 40), valor_centavos: v.valor_centavos, rentabilidade: txt(v.rentabilidade, 40),
    vencimento: txt(v.vencimento, 10), liquidez: txt(v.liquidez, 20), taxa: txt(v.taxa, 30) };
}

/** 3.4.8: limpa os saldos que a IA leu na tela do banco (no máximo 5). Pura. */
export function limparSaldos(lista) {
  return (Array.isArray(lista) ? lista : []).filter(x => x && Number.isInteger(x.valor_centavos) && Math.abs(x.valor_centavos) < 1e12).slice(0, 5)
    .map(x => ({ conta: String(x.conta || '').slice(0, 40), valor_centavos: x.valor_centavos }));
}

/** Limpa a lista de pagamentos que a IA leu (no máximo 30, só valor positivo). Pura. */
export function limparPagamentos(lista, cats = []) {
  return (Array.isArray(lista) ? lista : []).filter(p => p && Number.isInteger(p.valor_centavos) && p.valor_centavos > 0).slice(0, 30).map(p => ({
    valor_centavos: p.valor_centavos,
    data: /^\d{4}-\d{2}-\d{2}$/.test(p.data) ? p.data : '',
    estabelecimento: String(p.estabelecimento || '').slice(0, 80),
    categoria: cats.some(c => c.id === p.categoria) ? p.categoria : '',
  }));
}

// ---------------------------------------------------------------- Push (lembretes)
const b64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64urlTexto = t => b64url(new TextEncoder().encode(t));

/** JWT do VAPID (ES256), assinado com a chave privada que fica nos segredos. */
export async function jwtVapid(endpoint, env, agora = Math.floor(Date.now() / 1000)) {
  const jwk = typeof env.VAPID_PRIVATE_JWK === 'string' ? JSON.parse(env.VAPID_PRIVATE_JWK) : env.VAPID_PRIVATE_JWK;
  const chave = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const cab = b64urlTexto(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const corpo = b64urlTexto(JSON.stringify({ aud: new URL(endpoint).origin, exp: agora + 12 * 3600, sub: env.VAPID_CONTATO || 'mailto:troque@exemplo.com' }));
  const assinatura = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, chave, new TextEncoder().encode(`${cab}.${corpo}`));
  return `${cab}.${corpo}.${b64url(assinatura)}`;
}

function endpointValido(ep) {
  try {
    const u = new URL(ep);
    return u.protocol === 'https:' && PUSH_HOSTS.some(rx => rx.test(u.hostname));
  } catch {
    return false;
  }
}

async function pushInscrever(req, env) {
  if (!env.CARTEIRA_KV) throw new ErroHttp(503, 'Lembretes não configurados no servidor.');
  const corpo = await lerCorpo(req);
  const ep = corpo.inscricao && corpo.inscricao.endpoint;
  if (!endpointValido(ep)) throw new ErroHttp(400, 'Inscrição de push inválida.');
  const hora = /^([01]\d|2[0-3]):[0-5]\d$/.test(corpo.hora) ? corpo.hora : '20:30';
  let fuso = String(corpo.fuso || 'America/Sao_Paulo');
  try {
    new Intl.DateTimeFormat('pt-BR', { timeZone: fuso });
  } catch {
    fuso = 'America/Sao_Paulo';
  }
  await env.CARTEIRA_KV.put(`sub:${await sha256(ep)}`, JSON.stringify({ endpoint: ep, hora, fuso, ultimo: '' }));
  return { ok: true, hora };
}

async function pushSair(req, env) {
  const corpo = await lerCorpo(req);
  if (env.CARTEIRA_KV && corpo.endpoint) await env.CARTEIRA_KV.delete(`sub:${await sha256(String(corpo.endpoint))}`);
  return { ok: true };
}

/** Data e hora local de um fuso: { dia: "AAAA-MM-DD", minutos } */
export function agoraNoFuso(fuso, data = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(data).map(x => [x.type, x.value]));
  return { dia: `${p.year}-${p.month}-${p.day}`, minutos: Number(p.hour) * 60 + Number(p.minute) };
}

/** Deve lembrar agora? Depois do horário escolhido, uma vez por dia (no fuso da pessoa). */
export function deveLembrar(sub, data = new Date()) {
  const { dia, minutos } = agoraNoFuso(sub.fuso, data);
  const [h, m] = sub.hora.split(':').map(Number);
  return sub.ultimo !== dia && minutos >= h * 60 + m ? dia : null;
}

async function mandarLembretes(env, data = new Date()) {
  if (!env.CARTEIRA_KV || !env.VAPID_PRIVATE_JWK || !env.VAPID_PUBLIC_KEY) return { enviados: 0 };
  let cursor;
  let enviados = 0;
  do {
    const lista = await env.CARTEIRA_KV.list({ prefix: 'sub:', cursor });
    cursor = lista.list_complete ? undefined : lista.cursor;
    for (const k of lista.keys) {
      const sub = JSON.parse((await env.CARTEIRA_KV.get(k.name)) || 'null');
      if (!sub) continue;
      const dia = deveLembrar(sub, data);
      if (!dia) continue;
      const r = await fetch(sub.endpoint, {
        method: 'POST',
        headers: {
          authorization: `vapid t=${await jwtVapid(sub.endpoint, env)}, k=${env.VAPID_PUBLIC_KEY}`,
          ttl: '43200', urgency: 'normal', 'content-length': '0',
        },
      });
      if (r.status === 404 || r.status === 410) {
        await env.CARTEIRA_KV.delete(k.name); // inscrição não existe mais (app desinstalado etc.)
      } else if (r.ok) {
        await env.CARTEIRA_KV.put(k.name, JSON.stringify({ ...sub, ultimo: dia }));
        enviados++;
      }
    }
  } while (cursor);
  return { enviados };
}

// ---------------------------------------------------------------- Mercado (todo dia útil às 10h, Brasília)
// Fontes públicas e gratuitas. Se uma falhar, as outras seguem (o resumo diz o que veio).
const FONTES = {
  moedas: 'https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL,GBP-BRL,ARS-BRL,BTC-BRL,JPY-BRL,CAD-BRL,CHF-BRL,CNY-BRL,RUB-BRL',
  historico: m => `https://economia.awesomeapi.com.br/json/daily/${m}-BRL/21`,
  ibov: 'https://query1.finance.yahoo.com/v8/finance/chart/%5EBVSP?range=2mo&interval=1d',
  sgs: (serie, n = 1) => `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${serie}/dados/ultimos/${n}?formato=json`,
  // 3.0.9.2 (17/12, /mercado sem CDI desde 10/12: o Banco Central devolve 403 pro Cloudflare): plano B público e grátis
  taxas: 'https://brasilapi.com.br/api/taxas/v1',
};
const SERIES_BC = { selic: 432, cdi: 4389, ipca12: 13522 };
// Plano B das moedas (JF, 16/11: "Como está o dólar?" e o dólar não tinha vindo): cotação PTAX de venda do Banco Central
const MOEDAS_BC = { USD: 1, EUR: 21619, GBP: 21623 };

async function baixarJson(url, f) {
  const r = await f(url, { headers: { accept: 'application/json', 'user-agent': 'CarteiraJF/1.0 (app pessoal de finanças)' } });
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json();
}

/** Busca tudo e monta o resumo. `f` = fetch (trocado nos testes). */
export async function buscarMercado(f = fetch, agora = new Date()) {
  const resumo = { atualizadoEm: agora.toISOString(), fonte: 'AwesomeAPI, Yahoo Finance e Banco Central', moedas: {}, falhas: [] };
  try {
    const ult = await baixarJson(FONTES.moedas, f);
    await Promise.all(Object.keys(MOEDAS).map(async m => {
      const q = ult[`${m}BRL`];
      if (!q) return;
      let serie = [];
      try {
        const h = await baixarJson(FONTES.historico(m), f);
        serie = h.map(x => Number(x.bid)).reverse(); // a API devolve do mais novo pro mais velho
      } catch { /* sem histórico: só o valor do dia */ }
      const a = analisarSerie(serie, { atual: Number(q.bid) });
      if (a) resumo.moedas[m] = { ...MOEDAS[m], ...a, varDia: Number(q.pctChange) || a.varDia, em: q.create_date };
    }));
  } catch (e) { resumo.falhas.push(`moedas (${e.message})`); }
  // o que faltou (a AwesomeAPI caiu, limitou ou não mandou) vem do Banco Central, com os últimos 21 dias úteis
  await Promise.all(Object.entries(MOEDAS_BC).filter(([m]) => !resumo.moedas[m]).map(async ([m, serie]) => {
    try {
      const lista = await baixarJson(FONTES.sgs(serie, 21), f);
      const valores = lista.map(x => Number(String(x.valor).replace(',', '.'))).filter(Number.isFinite);
      const a = analisarSerie(valores, { atual: valores[valores.length - 1] });
      if (a) resumo.moedas[m] = { ...MOEDAS[m], ...a, em: lista[lista.length - 1]?.data, fonte: 'Banco Central (PTAX)' };
    } catch (e) { resumo.falhas.push(`${m} do Banco Central (${e.message})`); }
  }));
  // 2.9.0.3 (10/12, /mercado do servidor com moedas vazias: AwesomeAPI 429 e Banco Central 403 vindo do Cloudflare):
  // o que ainda faltar vem da Coinbase (a mesma lista pública que salvou a cripto). Só o valor de hoje, sem histórico:
  // o C.A.O.S. diz o valor e não inventa tendência.
  const faltam = Object.keys(MOEDAS).filter(m => !resumo.moedas[m]);
  if (faltam.length) {
    try {
      const taxas = (await baixarJson(FONTE_COINBASE, f))?.data?.rates || {};
      for (const m of faltam) {
        const x = Number(taxas[m]);
        if (!Number.isFinite(x) || x <= 0) continue;
        const a = analisarSerie([], { atual: Math.round((1 / x) * 10000) / 10000 });
        resumo.moedas[m] = { ...MOEDAS[m], ...a, em: agora.toISOString(), fonte: 'Coinbase' };
      }
    } catch (e) { resumo.falhas.push(`moedas da Coinbase (${e.message})`); }
  }
  try {
    const y = await baixarJson(FONTES.ibov, f);
    const closes = (y.chart?.result?.[0]?.indicators?.quote?.[0]?.close || []).filter(Number.isFinite);
    const atual = y.chart?.result?.[0]?.meta?.regularMarketPrice;
    const a = analisarSerie(closes, { atual: Number.isFinite(atual) ? atual : undefined });
    if (a) resumo.ibov = { nome: 'Ibovespa', ...a };
    else resumo.falhas.push('ibovespa (sem dados)');
  } catch (e) { resumo.falhas.push(`ibovespa (${e.message})`); }
  await Promise.all(Object.entries(SERIES_BC).map(async ([k, serie]) => {
    try {
      const [x] = await baixarJson(FONTES.sgs(serie), f);
      resumo[k] = { valor: Number(String(x.valor).replace(',', '.')), data: x.data };
    } catch (e) { resumo.falhas.push(`${k} (${e.message})`); }
  }));
  // 3.0.9.2: sem Selic/CDI/IPCA do Banco Central, a BrasilAPI (taxas do dia: Selic, CDI e IPCA 12 meses, em % ao ano)
  const faltamTaxas = Object.keys(SERIES_BC).filter(k => !resumo[k]);
  if (faltamTaxas.length) {
    try {
      const lista = await baixarJson(FONTES.taxas, f);
      const nomes = { selic: 'selic', cdi: 'cdi', ipca12: 'ipca' };
      for (const k of faltamTaxas) {
        const x = (Array.isArray(lista) ? lista : []).find(t => String(t?.nome || '').toLowerCase() === nomes[k]);
        const v = Number(x?.valor);
        if (Number.isFinite(v) && v > 0) resumo[k] = { valor: v, data: agora.toISOString().slice(0, 10).split('-').reverse().join('/'), fonte: 'BrasilAPI' };
      }
    } catch (e) { resumo.falhas.push(`taxas da BrasilAPI (${e.message})`); }
  }
  return resumo;
}

export function horaDeAtualizar(agora = new Date()) {
  const { dia, minutos } = agoraNoFuso('America/Sao_Paulo', agora);
  const semana = new Date(`${dia}T12:00:00Z`).getUTCDay();
  return { dia, pode: semana >= 1 && semana <= 5 && minutos >= 10 * 60 + 5 };
}

/** Atualiza o mercado uma vez por dia útil, depois das 10h05 (o cron chama de 15 em 15 min). */
async function atualizarMercadoSeHora(env, agora = new Date(), f = fetch) {
  if (!env.CARTEIRA_KV) return null;
  const { dia, pode } = horaDeAtualizar(agora);
  if (!pode || (await env.CARTEIRA_KV.get('mercado:dia')) === dia) return null;
  const resumo = await buscarMercado(f, agora);
  // 3.0.9.2: taxa que não veio hoje fica a última boa (com a data dela), em vez de sumir do app; o CDI muda pouco
  const antes = JSON.parse((await env.CARTEIRA_KV.get('mercado:resumo')) || 'null');
  for (const k of Object.keys(SERIES_BC)) if (!resumo[k] && antes?.[k]?.valor) resumo[k] = { ...antes[k], guardado: true };
  if (Object.keys(resumo.moedas).length || resumo.ibov || resumo.selic) {
    await env.CARTEIRA_KV.put('mercado:resumo', JSON.stringify(resumo));
    await env.CARTEIRA_KV.put('mercado:dia', dia);
  }
  return resumo;
}

// ---------------------------------------------------------------- criptomoedas (2.9.0, JF 10/12)
// "verifica 2 a 3 vezes por dia": cotação das 10 moedas de js/criptomoedas.js na CoinGecko (grátis, sem IA), às 8h,
// 14h e 20h de Brasília, todo dia (cripto não fecha no fim de semana). Chave opcional COINGECKO_KEY (plano demo
// grátis; fica só nos segredos do Cloudflare). O app só LÊ o que ficou guardado, junto com o /mercado.
async function buscarCriptos(f = fetch, agora = new Date(), chave = '') {
  const ids = CRIPTOS.map(c => c.gecko).join(',');
  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=brl&include_24hr_change=true`;
  const r = await f(url, { headers: { accept: 'application/json', 'user-agent': 'CarteiraJF/1.0 (app pessoal de finanças)', ...(chave ? { 'x-cg-demo-api-key': chave } : {}) } });
  // 2.9.0.2 (10/12, deploy do JF: "CoinGecko 403" vindo do Cloudflare): sem a CoinGecko, o preço vem da Coinbase
  // (lista pública, sem chave). Ela não dá a variação de 24h; o app mostra só o preço.
  if (!r.ok) {
    try { return await buscarCriptosCoinbase(f, agora); } catch (e) { throw new Error(`CoinGecko ${r.status}; ${e.message}`); }
  }
  const j = await r.json();
  const precos = {};
  for (const c of CRIPTOS) {
    const p = j?.[c.gecko];
    if (p && Number.isFinite(p.brl) && p.brl > 0) {
      precos[c.simbolo] = { brl: p.brl, ...(Number.isFinite(p.brl_24h_change) ? { var24h: Math.round(p.brl_24h_change * 100) / 100 } : {}) };
    }
  }
  return { atualizadoEm: agora.toISOString(), fonte: 'CoinGecko', precos };
}

/** Preço das 10 moedas em reais pela Coinbase: 1 real = X moeda, então o preço é 1 / X. */
const FONTE_COINBASE = 'https://api.coinbase.com/v2/exchange-rates?currency=BRL';
async function buscarCriptosCoinbase(f = fetch, agora = new Date()) {
  const r = await f(FONTE_COINBASE, { headers: { accept: 'application/json', 'user-agent': 'CarteiraJF/1.0 (app pessoal de finanças)' } });
  if (!r.ok) throw new Error(`Coinbase ${r.status}`);
  const taxas = (await r.json())?.data?.rates || {};
  const precos = {};
  for (const c of CRIPTOS) {
    const x = Number(taxas[c.simbolo]);
    if (Number.isFinite(x) && x > 0) precos[c.simbolo] = { brl: Math.round((1 / x) * 100) / 100 };
  }
  if (!Object.keys(precos).length) throw new Error('Coinbase sem preços');
  return { atualizadoEm: agora.toISOString(), fonte: 'Coinbase', precos };
}

/** Busca as criptos se já passou de um dos 3 horários do dia e esse turno ainda não rodou (o cron chama de 15 em 15). */
async function atualizarCriptosSeHora(env, agora = new Date(), f = fetch) {
  if (!env.CARTEIRA_KV) return null;
  const { dia, minutos } = agoraNoFuso('America/Sao_Paulo', agora);
  const turno = turnoCripto(minutos);
  if (turno == null) return null;
  const marca = `${dia}T${turno}`;
  if ((await env.CARTEIRA_KV.get('cripto:turno')) === marca) return null;
  if (await env.CARTEIRA_KV.get('cripto:espera')) return null; // falhou há pouco: espera 1 hora pra não martelar
  await env.CARTEIRA_KV.put('cripto:turno', marca);
  return buscarEGuardarCriptos(env, agora, f, () => env.CARTEIRA_KV.delete('cripto:turno'));
}

// 2.9.0.1 (10/12, deploy do JF e o /mercado sem cripto): falha da CoinGecko ficava invisível e só tentava no turno
// seguinte (6 horas depois). Agora guarda o motivo (vai no /mercado como `criptoFalha`) e tenta de novo em 1 hora.
async function buscarEGuardarCriptos(env, agora, f, aoFalhar = async () => {}) {
  try {
    const cripto = await buscarCriptos(f, agora, env.COINGECKO_KEY || '');
    if (!Object.keys(cripto.precos).length) throw new Error('CoinGecko sem preços');
    await env.CARTEIRA_KV.put('cripto:resumo', JSON.stringify(cripto));
    await env.CARTEIRA_KV.delete('cripto:falha');
    return cripto;
  } catch (e) {
    await env.CARTEIRA_KV.put('cripto:falha', JSON.stringify({ em: agora.toISOString(), erro: String(e.message || e).slice(0, 80) }));
    await env.CARTEIRA_KV.put('cripto:espera', '1', { expirationTtl: 3600 });
    await aoFalhar();
    throw e;
  }
}

async function mercadoRota(env, f = fetch) {
  if (!env.CARTEIRA_KV) throw new ErroHttp(503, 'Mercado não configurado no servidor.');
  let resumo = JSON.parse((await env.CARTEIRA_KV.get('mercado:resumo')) || 'null');
  // primeira vez (ainda sem dado): tenta buscar agora, no máximo uma vez por hora
  if (!resumo && !(await env.CARTEIRA_KV.get('mercado:tentativa'))) {
    await env.CARTEIRA_KV.put('mercado:tentativa', '1', { expirationTtl: 3600 });
    resumo = await buscarMercado(f);
    if (Object.keys(resumo.moedas).length || resumo.ibov) await env.CARTEIRA_KV.put('mercado:resumo', JSON.stringify(resumo));
  }
  // 2.9.0: as criptos vão junto (guardadas à parte, porque atualizam 3 vezes por dia)
  let cripto = JSON.parse((await env.CARTEIRA_KV.get('cripto:resumo')) || 'null');
  // 2.9.0.1: ainda sem cripto (servidor recém-publicado ou falha): tenta na hora, no máximo uma vez por hora
  if (!cripto && !(await env.CARTEIRA_KV.get('cripto:espera'))) {
    cripto = await buscarEGuardarCriptos(env, new Date(), f).catch(() => null);
  }
  const falha = cripto ? null : JSON.parse((await env.CARTEIRA_KV.get('cripto:falha')) || 'null');
  if (falha && resumo) return { ...resumo, criptoFalha: falha };
  if (!resumo && !cripto) throw new ErroHttp(503, 'Ainda sem dados do mercado. Tenta de novo mais tarde.');
  return cripto ? { ...(resumo || { atualizadoEm: cripto.atualizadoEm, moedas: {} }), cripto } : resumo;
}

// ---------------------------------------------------------------- notícias do dia (14/11, ideia da Anne)
// 2 vezes por dia (7h e 17h de Brasília) a IA procura na internet 3 a 5 notícias de dinheiro e explica simples.
// O app só LÊ o que ficou guardado (GET /noticias): abrir o app não gasta nada. Custo controlado (JF: "botei 5 dólares"):
// modelo barato (NOTICIAS_MODELO, padrão Haiku 5.5), no máximo 2 buscas por vez e um teto de rodadas por mês.
const NOTICIAS_MODELO_PADRAO = 'claude-haiku-5-5';
const SISTEMA_NOTICIAS = `Você é o C.A.O.S., parceiro financeiro de um app brasileiro de controle de gastos.
Procure na internet as notícias de dinheiro mais relevantes das últimas 24 horas pra uma pessoa comum no Brasil
(juros, Selic, inflação, dólar, golpes, benefícios, impostos, bancos, mercado, cripto, grandes fortunas que ganharam ou perderam).
Responda SÓ com um JSON (sem texto antes ou depois): uma lista de 3 a 5 itens, cada um
{"titulo": "até 90 letras", "resumo": "1 ou 2 frases simples", "porque": "1 frase: o que isso muda pra pessoa comum", "fonte": "nome do site", "url": "https://..."}.
Regras: só fatos das fontes, sem opinião política, sem recomendar investimento ou banco, linguagem simples, português do Brasil.`;

/** Quando rodar: 7h e 17h de Brasília (10h e 20h UTC). Devolve o turno ou null. Pura. */
export function turnoDasNoticias(agora = new Date()) {
  const h = agora.getUTCHours();
  if (h < 10) return null;
  return { dia: agora.toISOString().slice(0, 10), turno: h < 20 ? 'manha' : 'tarde' };
}

/** Tira a lista de notícias do texto da IA e limpa cada item. Pura. */
export function lerNoticias(texto) {
  const t = String(texto || '');
  const a = t.indexOf('['), b = t.lastIndexOf(']');
  if (a < 0 || b <= a) return [];
  let lista;
  try { lista = JSON.parse(t.slice(a, b + 1)); } catch { return []; }
  if (!Array.isArray(lista)) return [];
  const corta = (v, n) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, n);
  return lista.map(n => ({
    titulo: corta(n?.titulo, 120), resumo: corta(n?.resumo, 400), porque: corta(n?.porque, 300),
    fonte: corta(n?.fonte, 60), url: /^https:\/\/[^\s"<>]+$/.test(String(n?.url || '')) ? String(n.url).slice(0, 500) : '',
  })).filter(n => n.titulo && n.resumo).slice(0, 5);
}

async function atualizarNoticiasSeHora(env, agora = new Date(), criarCliente = clienteIA) {
  if (!env.CARTEIRA_KV || env.NOTICIAS_LIGADAS !== '1' || !env.ANTHROPIC_API_KEY) return null;
  const quando = turnoDasNoticias(agora);
  if (!quando) return null;
  const chave = `noticias:feito:${quando.dia}:${quando.turno}`;
  if (await env.CARTEIRA_KV.get(chave)) return null;
  // teto do mês: protege o crédito mesmo se algo der errado com o horário
  const kMes = `noticias:mes:${quando.dia.slice(0, 7)}`;
  const feitas = Number((await env.CARTEIRA_KV.get(kMes)) || 0);
  if (feitas >= Number(env.NOTICIAS_TETO_MES || 62)) return null;
  // marca antes de chamar: se a IA falhar, não tenta de novo a cada 15 minutos
  await env.CARTEIRA_KV.put(chave, '1', { expirationTtl: 172800 });
  await env.CARTEIRA_KV.put(kMes, String(feitas + 1), { expirationTtl: 40 * 86400 });
  const client = criarCliente(env);
  // revisão do Gemini (16/11): a busca pode pausar no meio (pause_turn); manda continuar, como na conversa
  const messages = [{ role: 'user', content: `Hoje é ${quando.dia}. Quais são as notícias de dinheiro do dia?` }];
  let r;
  for (let volta = 0; volta < 3; volta++) {
    r = await client.messages.create({
      model: env.NOTICIAS_MODELO || NOTICIAS_MODELO_PADRAO,
      max_tokens: 4000,
      output_config: { effort: 'low' },
      system: SISTEMA_NOTICIAS,
      tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 2, user_location: { type: 'approximate', country: 'BR', timezone: 'America/Sao_Paulo' } }],
      messages,
    });
    if (r.stop_reason !== 'pause_turn') break;
    messages.push({ role: 'assistant', content: r.content });
  }
  const itens = r.stop_reason === 'refusal' ? [] : lerNoticias(textoDa(r));
  // não veio nada: libera o turno pra tentar de novo daqui a 1 h (o teto do mês continua valendo)
  if (!itens.length) { await env.CARTEIRA_KV.put(chave, '1', { expirationTtl: 3600 }); return null; }
  const pacote = { itens, atualizadoEm: agora.toISOString() };
  await env.CARTEIRA_KV.put('noticias:atual', JSON.stringify(pacote));
  return pacote;
}

async function noticiasRota(env) {
  if (!env.CARTEIRA_KV) throw new ErroHttp(503, 'Notícias não configuradas no servidor.');
  const p = JSON.parse((await env.CARTEIRA_KV.get('noticias:atual')) || 'null');
  if (!p) throw new ErroHttp(503, 'Ainda sem notícias. Elas chegam às 7h e às 17h.');
  return p;
}

// ---------------------------------------------------------------- conta e sincronização (06/11)
// A conta é apelido + senha. A senha nunca é guardada: só um hash PBKDF2 (SHA-256, 100 mil voltas) com sal aleatório.
// A sessão é um token aleatório; o servidor guarda só o hash dele. Os dados da carteira ficam em dados:{apelido}.
// KV é aproximado: duas gravações no mesmo segundo de aparelhos diferentes podem precisar de mais um sync pra acertar.

const ITERACOES = 100_000;
const SESSAO_DIAS = 90;
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const deHex = t => new Uint8Array(String(t).match(/../g).map(h => parseInt(h, 16)));

async function hashSenha(senha, salHex) {
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: deHex(salHex), iterations: ITERACOES }, chave, 256);
  return hex(bits);
}

function igual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

function precisaKV(env) {
  if (!env.CARTEIRA_KV) throw new ErroHttp(503, 'Servidor sem o armazenamento (CARTEIRA_KV). A conta fica desligada até configurar.');
}

/** Limite de tentativas de login/criação por endereço (contra quem tenta adivinhar senha). */
async function limiteTentativas(req, env, apelido) {
  const hora = new Date().toISOString().slice(0, 13);
  const kIp = `tent:${hora}:${await sha256(req.headers.get('cf-connecting-ip') || 'sem-ip')}`;
  const kAp = `tent:${hora}:a:${apelido}`;
  const [nIp, nAp] = await Promise.all([env.CARTEIRA_KV.get(kIp), env.CARTEIRA_KV.get(kAp)]);
  if (Number(nIp || 0) >= 20 || Number(nAp || 0) >= 10) throw new ErroHttp(429, 'Muitas tentativas. Espera um pouco e tenta de novo.');
  await Promise.all([
    env.CARTEIRA_KV.put(kIp, String(Number(nIp || 0) + 1), { expirationTtl: 7200 }),
    env.CARTEIRA_KV.put(kAp, String(Number(nAp || 0) + 1), { expirationTtl: 7200 }),
  ]);
}

function lerCredenciais(corpo) {
  const apelido = normalizarApelido(corpo.apelido);
  if (!apelido) throw new ErroHttp(400, 'Apelido de 2 a 30 letras ou números (pode ponto, traço e sublinhado).');
  // Ponta a ponta (07/11): o app manda uma "senha de acesso" tirada da senha de verdade, que nunca sai do aparelho.
  const senha = typeof corpo.senha === 'string' ? corpo.senha : '';
  if (!ACESSO_RE.test(senha)) throw new ErroHttp(400, 'Atualize o app pra entrar na conta (agora a senha fica só no seu aparelho).');
  return { apelido, senha };
}

async function novaSessao(env, apelido) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  await env.CARTEIRA_KV.put(`sessao:${await sha256(token)}`, JSON.stringify({ apelido, criada: Date.now() }), { expirationTtl: SESSAO_DIAS * 86400 });
  return { apelido, token };
}

async function contaCriar(req, env) {
  precisaKV(env);
  const corpo = await lerCorpo(req);
  const { apelido, senha } = lerCredenciais(corpo);
  // 3.2.0 (JF, 07/12): apelido ofensivo não vira conta nova (a mesma regra do app, que já avisa antes)
  if (nomeImproprio(apelido)) throw new ErroHttp(400, 'Esse apelido não dá. Escolha outro, por favor.');
  await limiteTentativas(req, env, apelido);
  if (await env.CARTEIRA_KV.get(`conta:${apelido}`)) throw new ErroHttp(409, 'Esse apelido já tem conta. Se for seu, toque em Entrar.');
  // 2.8.6.3 (auditoria do GPT, 11/12): o selo de criador vem do apelido. Se a conta do criador não existir (ou for
  // apagada), qualquer um criaria "jf" e ganharia o selo. Apelido de criador só vira conta nova com a variável
  // CRIADOR_PODE_CRIAR igual a ele (o JF liga no Cloudflare, cria a conta e desliga).
  if (contasCriador(env).includes(apelido) && String(env.CRIADOR_PODE_CRIAR || '').trim().toLowerCase() !== apelido) {
    throw new ErroHttp(409, 'Esse apelido é reservado. Escolha outro, por favor.');
  }
  const sal = hex(crypto.getRandomValues(new Uint8Array(16)));
  await env.CARTEIRA_KV.put(`conta:${apelido}`, JSON.stringify({ apelido, sal, hash: await hashSenha(senha, sal), iteracoes: ITERACOES, criada: Date.now() }));
  return novaSessao(env, apelido);
}

async function contaEntrar(req, env) {
  precisaKV(env);
  const corpo = await lerCorpo(req);
  const { apelido, senha } = lerCredenciais(corpo);
  await limiteTentativas(req, env, apelido);
  const conta = JSON.parse((await env.CARTEIRA_KV.get(`conta:${apelido}`)) || 'null');
  // mesma mensagem pra apelido que não existe e senha errada (não entrega quem tem conta)
  if (!conta || !igual(await hashSenha(senha, conta.sal), conta.hash)) throw new ErroHttp(401, 'Apelido ou senha não conferem.');
  // selo de criador (12/11): só pra conta na lista CRIADOR_CONTAS (variável do Cloudflare), nunca pelo nome digitado
  const criador = contasCriador(env).includes(apelido);
  return { ...(await novaSessao(env, apelido)), ...(criador ? { criador: true } : {}) };
}

// 3.1.9 (JF, 07/12: "me senti ofendido, não gostei… ela pode passar esse feedback pro servidor; assim fica mais fácil
// controlar o que a galera está gostando e o que não está; a gente pode dar um reporte nisso"). Sem conta, sem nome,
// sem número: só aceita piada que existe no banco de falas (o texto-modelo, igual pra todo mundo), o tipo da fala e o
// humor. Guarda a contagem num resumo só; o relatório é só pro criador.
const PIADAS = new Set(Object.values(GERADORES).flatMap(def => Object.entries(def).filter(([k, b]) => k !== 'moldes' && b && !Array.isArray(b))
  .flatMap(([, b]) => [...(b.zoeira_leve || []), ...(b.humor_acido || [])])));
const FEEDBACK_MAX = 2000;
async function feedback(req, env) {
  precisaKV(env);
  const c = await lerCorpo(req);
  const tipo = c.tipo === 'ofendeu' || c.tipo === 'gostou' ? c.tipo : null;
  if (!tipo) throw new ErroHttp(400, 'Tipo de feedback inválido.');
  const humor = ['suave', 'normal', 'acido'].includes(c.humor) ? c.humor : 'outro';
  const evento = typeof c.evento === 'string' && /^[a-z0-9_]{1,40}$/.test(c.evento) ? c.evento : 'desconhecido';
  const trechos = (Array.isArray(c.trechos) ? c.trechos : []).filter(t => typeof t === 'string' && PIADAS.has(t)).slice(0, 3);
  // limite por endereço (segura abuso): 30 por dia
  const kIp = `fbl:${hojeUTC()}:${await sha256(req.headers.get('cf-connecting-ip') || 'sem-ip')}`;
  const n = Number((await env.CARTEIRA_KV.get(kIp)) || 0);
  if (n >= 30) throw new ErroHttp(429, 'Muitos reportes hoje. Valeu, já anotei!');
  await env.CARTEIRA_KV.put(kIp, String(n + 1), { expirationTtl: 172800 });
  const resumo = JSON.parse((await env.CARTEIRA_KV.get('feedback:resumo')) || '{}');
  for (const trecho of trechos.length ? trechos : [null]) {
    const k = trecho ? await sha256(trecho) : `sem:${evento}`;
    const it = resumo[k] || { trecho, evento, ofendeu: 0, gostou: 0, humores: {} };
    it[tipo] += 1;
    it.humores[humor] = (it.humores[humor] || 0) + 1;
    it.ultimo = hojeUTC();
    resumo[k] = it;
  }
  const chaves = Object.keys(resumo);
  if (chaves.length > FEEDBACK_MAX) for (const k of chaves.sort((a, b) => (resumo[a].ultimo || '').localeCompare(resumo[b].ultimo || '')).slice(0, chaves.length - FEEDBACK_MAX)) delete resumo[k];
  await env.CARTEIRA_KV.put('feedback:resumo', JSON.stringify(resumo));
  return { ok: true };
}
async function feedbackRelatorio(req, env) {
  precisaKV(env);
  if (!(await criadorDaSessao(req, env))) throw new ErroHttp(403, 'Só o criador vê o relatório.');
  const resumo = JSON.parse((await env.CARTEIRA_KV.get('feedback:resumo')) || '{}');
  return { itens: Object.values(resumo).sort((a, b) => (b.ofendeu - a.ofendeu) || (b.gostou - a.gostou)) };
}

async function sessaoDe(req, env) {
  precisaKV(env);
  const m = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.get('authorization') || '');
  if (!m) throw new ErroHttp(401, 'Entre na sua conta de novo.');
  const chave = `sessao:${await sha256(m[1])}`;
  const s = JSON.parse((await env.CARTEIRA_KV.get(chave)) || 'null');
  if (!s?.apelido) throw new ErroHttp(401, 'Sessão expirada. Entre na sua conta de novo.');
  // 2.3.5.6 (JF, 19/11: excluir conta): sessão de conta apagada (ou de uma conta antiga com o mesmo apelido, criada
  // de novo depois) não vale mais
  const conta = JSON.parse((await env.CARTEIRA_KV.get(`conta:${s.apelido}`)) || 'null');
  if (!conta || (conta.criada && s.criada && s.criada < conta.criada)) throw new ErroHttp(401, 'Essa conta não existe mais. Entre ou crie uma conta de novo.');
  return { ...s, chave };
}

// 2.3.5.6 (JF, 19/11, pela Dona Débora, que criou duas contas sem querer): exclui a conta e os dados dela no servidor.
// Pede apelido e senha de novo (não basta a sessão aberta): ninguém apaga a conta de outro só pegando o celular.
// O que está no aparelho continua lá.
async function contaApagar(req, env) {
  precisaKV(env);
  const corpo = await lerCorpo(req);
  const { apelido, senha } = lerCredenciais(corpo);
  await limiteTentativas(req, env, apelido);
  const conta = JSON.parse((await env.CARTEIRA_KV.get(`conta:${apelido}`)) || 'null');
  if (!conta || !igual(await hashSenha(senha, conta.sal), conta.hash)) throw new ErroHttp(401, 'Apelido ou senha não conferem.');
  await Promise.all([env.CARTEIRA_KV.delete(`conta:${apelido}`), env.CARTEIRA_KV.delete(`dados:${apelido}`), env.CARTEIRA_KV.delete(`dados:${apelido}:empresa`)]);
  const m = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.get('authorization') || '');
  if (m) await env.CARTEIRA_KV.delete(`sessao:${await sha256(m[1])}`);
  return { ok: true };
}

async function contaSair(req, env) {
  const s = await sessaoDe(req, env);
  await env.CARTEIRA_KV.delete(s.chave);
  return { ok: true };
}

// 2.5.0 (JF, 04/12: "senta a mão e faz tudo", sincronia da Empresa): o espaço da Empresa tem o seu próprio pacote
// (dados:<apelido>:empresa), com versão própria. Rota separada de propósito: app velho nunca vê dado da empresa, e
// app novo falando com servidor velho recebe 404 (não mistura nada no Pessoal; a fila fica guardada no aparelho).
const sincronizarEmpresa = (req, env) => sincronizar(req, env, ':empresa');

async function sincronizar(req, env, espaco = '') {
  const s = await sessaoDe(req, env);
  const corpo = await lerCorpo(req);
  const desde = Number.isInteger(corpo.desde) && corpo.desde >= 0 ? corpo.desde : 0;
  const mudancas = Array.isArray(corpo.mudancas) ? corpo.mudancas : [];
  if (mudancas.length > LIMITE_MUDANCAS) throw new ErroHttp(413, 'Mudanças demais de uma vez.');
  // nada de dado aberto no servidor: registro tem que vir embaralhado pelo app (ou ser um "apagado")
  if (mudancas.some(m => m && typeof m === 'object' && 'rec' in m && !recCifrado(m.rec))) {
    throw new ErroHttp(400, 'Os dados precisam chegar embaralhados. Atualize o app.');
  }
  const chave = `dados:${s.apelido}${espaco}`;
  const atual = JSON.parse((await env.CARTEIRA_KV.get(chave)) || 'null') || estadoVazio();
  const { estado, aceitas } = mesclar(atual, mudancas);
  if (aceitas) await env.CARTEIRA_KV.put(chave, JSON.stringify(estado));
  // se o aparelho diz que viu uma versão maior que a do servidor (conta recriada, servidor zerado), manda tudo
  const base = desde > estado.versao ? 0 : desde;
  return { versao: estado.versao, aceitas, mudancas: mudancasDesde(estado, base) };
}

// ---------------------------------------------------------------- roteador
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const h = cors(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    try {
      if (req.method === 'GET' && url.pathname === '/saude') {
        return json({ ok: true, ia: !!env.ANTHROPIC_API_KEY, push: !!(env.VAPID_PRIVATE_JWK && env.VAPID_PUBLIC_KEY) }, 200, h);
      }
      // Daqui pra baixo, só o app (nos endereços de ORIGENS) pode chamar
      if (!h['access-control-allow-origin']) {
        throw new ErroHttp(origensPermitidas(env).length ? 403 : 503,
          origensPermitidas(env).length ? 'Origem não autorizada.' : 'Configure ORIGENS no wrangler.toml com o endereço do app.');
      }
      // voz natural do C.A.O.S. (Azure, 17/11): estado e a fala em MP3 (o app cai na voz do aparelho se falhar)
      if (req.method === 'GET' && url.pathname === '/voz/estado') return json(vozEstado(env), 200, h);
      if (req.method === 'POST' && url.pathname === '/voz') return await vozFalar(req, env, h);
      if (req.method === 'GET' && url.pathname === '/ia/uso') return json(await iaUso(req, env), 200, h); // 2.9.9.8
      if (req.method === 'GET' && url.pathname === '/mercado') return json(await mercadoRota(env), 200, h);
      if (req.method === 'GET' && url.pathname === '/noticias') return json(await noticiasRota(env), 200, h);
      if (req.method === 'GET' && url.pathname === '/push/chave') {
        if (!env.VAPID_PUBLIC_KEY) throw new ErroHttp(503, 'Lembretes não configurados no servidor.');
        return json({ chave: env.VAPID_PUBLIC_KEY }, 200, h);
      }
      if (req.method === 'POST') {
        const rotas = { '/ia/perguntar': iaPerguntar, '/ia/imagem': iaImagem, '/ia/ofertas': iaOfertas, '/ia/explicar': iaExplicar, '/ia/bancos': iaBancos, '/push/inscrever': pushInscrever, '/push/sair': pushSair,
          '/conta/criar': contaCriar, '/conta/entrar': contaEntrar, '/conta/sair': contaSair, '/conta/apagar': contaApagar, '/sync': sincronizar, '/sync/empresa': sincronizarEmpresa, '/feedback': feedback, '/feedback/relatorio': feedbackRelatorio };
        const rota = rotas[url.pathname];
        if (rota) {
          const r = await rota(req, env);
          // 2.9.9.8: a resposta da IA leva o uso do dia (o app mostra "faltam X hoje")
          const uso = USO.get(req);
          return json(uso && r && typeof r === 'object' && !Array.isArray(r) ? { ...r, uso } : r, 200, h);
        }
      }
      throw new ErroHttp(404, 'Rota não encontrada.');
    } catch (e) {
      if (e instanceof ErroHttp) return json({ erro: e.message }, e.status, h);
      if (e instanceof Anthropic.RateLimitError) return json({ erro: 'A IA está ocupada. Tenta de novo em instantes.' }, 429, h);
      if (e instanceof Anthropic.AuthenticationError) return json({ erro: 'Chave da IA inválida no servidor.' }, 503, h);
      if (e instanceof Anthropic.APIError) return json({ erro: `A IA respondeu com erro (${e.status}).` }, 502, h);
      console.error(e);
      return json({ erro: 'Erro no servidor.' }, 500, h);
    }
  },

  async scheduled(_evento, env, ctx) {
    ctx.waitUntil(Promise.allSettled([mandarLembretes(env), atualizarMercadoSeHora(env), atualizarCriptosSeHora(env), atualizarNoticiasSeHora(env)]));
  },
};

export { mandarLembretes, endpointValido, atualizarMercadoSeHora, buscarCriptos, buscarCriptosCoinbase, atualizarCriptosSeHora, mercadoRota, atualizarNoticiasSeHora, noticiasRota };
