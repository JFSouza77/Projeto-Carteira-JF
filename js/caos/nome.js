// Nome impróprio (C.A.O.S. 3.2.0, JF, 07/12: "o Caos, no Perfil, já reconhece nicks que sejam ofensivos. Coisa que ele
// também precisa fazer aqui na Carteira"). Mesma regra do Perfil (C.A.O.S. 4.2, `nomeImproprio` em src/js/03-regras.js):
// nome com termo sexual, palavrão ou xingamento é recusado com aviso neutro, e ele nunca repete o nome.
// Confere sem acento, com troca de número por letra (p1k4) e letra repetida (piikaa). Função pura.

// Exceção pedida pelo JF no Perfil: "Carro Pika" (nick de um amigo liberado por ele), só esse nome exato.
// Um C.A.O.S. só: a mesma exceção vale aqui.
const NOME_EXCECOES = ['carro pika'];
const NOME_PROIBIDO_PALAVRA =
  /^(pica|picas|picao|picudo|picuda|pika|pikas|pikao|pikudo|pikuda|piroca|pirocao|pirocudo|rola|rolas|rolao|pau(zao|zudo)|cu|cus|cuzao|cuzinho|puta|putas|puto|putinha|putaria|foda|fodas|fode|foder|fodeu|fudendo|fuder|porra|caralho|caralhos|krl|crl|buceta|boceta|bct|xoxota|xereca|xota|xana|xavasca|perereca|grelo|siririca|punheta|bronha|boquete|gozo|gozar|gozei|gozada|tesao|tesuda|tesudo|sexo|sexy|sexual|transa|transar|anal|penis|vagina|porno|nude|nudes|xvideos|safada|safado|vadia|vagabunda|piranha|rapariga|prostituta|bundao|rabuda|peitao|peituda|mamada|chupa|chupada|chupeta|pinto|pintao|pintudo|bilau|binga|benga|jeba|cacete|caceta|trolha)$/;
// 3.2.0: além da lista do Perfil, os xingamentos que a Carteira já reconhece no chat (OFENSAS da conversa.js).
// Ninguém escolhe ser chamado de "idiota" ou "fdp" de verdade; e se escolher, o C.A.O.S. não repete (2ª lei).
const NOME_XINGAMENTO =
  /^(vsf|vtnc|tnc|fdp|vsfd|pnc|burro|burra|idiota|inutil|lixo|otario|otaria|babaca|imbecil|trouxa|arrombado|arrombada|retardado|retardada|estupido|estupida|jumento|anta|escroto|escrota|merda|bosta|desgraca|desgracado|desgracada|viado|viadinho|bicha|sapatao|macaco|macaca)$/;
const SOBRENOMES = ['pinto', 'rola'];
const NOME_PROIBIDO_TRECHO = /(piroc|bucet|bocet|xoxot|xerec|punhet|siriric|boquet|caralh|putari|porno|xvideo|pornhub|onlyfans|chupaper|chupapic|mamapic|pikaz|picaz|filhodaputa|filhadaputa|vaisefoder|tomarnocu)/;

function normalizar(n) {
  return String(n || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't')
    .replace(/@/g, 'a').replace(/\$/g, 's').replace(/!/g, 'i')
    .replace(/[^a-z\s]/g, ' ')
    .replace(/(.)\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/** true se o nome/apelido é ofensivo ou sexual. Pura. */
export function nomeImproprio(n) {
  // a exceção vale escrita com espaço, ponto ou sublinhado ("Carro Pika", "carro.pika"); compara antes de juntar
  // letra repetida, senão "carro" vira "caro"
  const base = String(n || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]+/g, ' ').trim();
  if (NOME_EXCECOES.includes(base)) return false;
  const t = normalizar(n);
  if (!t) return false;
  const palavras = t.split(' ');
  // 3.2.0: aqui a pessoa digita o nome de verdade, e "Pinto" e "Rola" também são sobrenome ("Maria Pinto"):
  // sozinhos são recusados (como no Perfil); dentro de um nome completo, passam.
  const proibida = w => (NOME_PROIBIDO_PALAVRA.test(w) && !(palavras.length > 1 && SOBRENOMES.includes(w))) || NOME_XINGAMENTO.test(w);
  if (palavras.some(proibida)) return true;
  return NOME_PROIBIDO_TRECHO.test(t.replace(/ /g, ''));
}

// Aviso neutro (igual ao Perfil: sem zoeira e sem repetir o nome), pra quem escolheu um nome que não passa.
export const AVISO_NOME_IMPROPRIO = 'Esse nome eu não vou usar. Me diz outro jeito de te chamar?';

// 3.7.0 (achado no teste da 2.9.1): na pergunta única "como quer que eu te chame?", quem responde com uma pergunta ou
// um pedido ("quanto devo nos cartões?", "gastei 30 no mercado") virava o apelido. Pergunta, número ou verbo de pedido
// no começo não é jeito de chamar: a conversa segue normal e o apelido fica como estava.
export function pareceConversa(t) {
  const s = String(t || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (!s) return false;
  if (/\?/.test(s) || /\d/.test(s)) return true;
  return /^(quanto|quantos|quantas|como|qual|quais|onde|quando|o que|oque|por que|porque|cade|me (mostra|diz|fala|ajuda)|mostra|gastei|paguei|recebi|comprei|anota|anote|lanca|lance|tenho|devo|quero|preciso|posso|ajuda)\b/.test(s);
}
