// 4.0.1 (JF, 17/12, com o print das categorias do Uber e o do app ÔnibusGV): "ele viu que você está gastando muito com
// Uber… dependendo do Uber que você pega, às vezes é melhor pegar o mais barato… às vezes vale a pena tentar o ônibus.
// Se mora na Grande Vitória, baixe o Moovit ou o ÔnibusGV… pras outras capitais, pesquisa qual serve pra cada uma."
// Puro: só lê as cópias dos dados, nunca grava (1ª lei da espinha).
import { formatBRL } from '../engine.js';

const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Corrida de app (Uber, 99, InDrive…) pela nota do gasto. */
export const CORRIDA = /\b(uber|99 ?(pop|moto|taxi)?|indrive|in drive|indriver|maxim|cabify|ubiz|pop move|lady driver|urbano norte|taxi)\b/;
// as categorias mais caras que a básica (no print do JF, 17/12: Comfort R$ 22,99, Prioridade R$ 20,98, UberX R$ 19,94)
const PREMIUM = /\b(comfort|confort|black|prioridade|priority|flash|premier|executivo|99 ?comfort|uber xl|xl)\b/;
const NOME_PREMIUM = { comfort: 'Comfort', confort: 'Comfort', black: 'Black', prioridade: 'Prioridade', priority: 'Prioridade', flash: 'Flash', premier: 'Premier', executivo: 'Executivo', xl: 'XL' };

// O app de ônibus de cada lugar. Só entra o que foi conferido (17/12): o ÔnibusGV pelo print do JF; o resto na internet.
// Em qualquer cidade, o Moovit e o Google Maps mostram as linhas.
export const APPS_ONIBUS = Object.freeze([
  { re: /\b(grande vitoria|vitoria|vila velha|serra|cariacica|viana|guarapari|transcol|gvbus|cartao gv|espirito santo)\b/, onde: 'Na Grande Vitória', apps: 'o ÔnibusGV e o Moovit' },
  { re: /\b(rio|rio de janeiro|niteroi|riocard|jae|sao goncalo)\b/, onde: 'No Rio', apps: 'o Cittamobi e o Moovit' },
  { re: /\b(sao paulo|sp|bilhete unico \(sp\)|cartao top|cartao bom)\b/, onde: 'Em São Paulo', apps: 'o Cadê o Ônibus? e o Moovit' },
  { re: /\b(brasilia|df|distrito federal|cartao mobilidade)\b/, onde: 'No DF', apps: 'o DF no Ponto e o Moovit' },
  { re: /\b(manaus)\b/, onde: 'Em Manaus', apps: 'o Cadê Meu Ônibus e o Moovit' },
]);
const APP_GERAL = 'Em qualquer cidade, o Moovit, o Cittamobi e o Google Maps mostram as linhas e, em muitas, a hora que o ônibus chega.';

/** O lugar da pessoa: pelo texto da pergunta ou pelo cartão de ônibus cadastrado. */
export function appDeOnibus(texto, accounts = []) {
  const fontes = [norm(texto), ...accounts.map(a => norm(`${a.bank || ''} ${a.nickname || ''}`))];
  for (const f of fontes) {
    const achou = APPS_ONIBUS.find(x => x.re.test(f));
    if (achou) return achou;
  }
  return null;
}

/** As corridas de app do mês: total, quantas, média e as categorias caras que aparecem nas notas. */
export function corridasDoMes(expenses = [], today) {
  const mes = String(today).slice(0, 7);
  const lista = expenses.filter(e => String(e.date).startsWith(mes) && CORRIDA.test(norm(e.note)));
  const total = lista.reduce((s, e) => s + (e.amountCents || 0), 0);
  const caras = lista.filter(e => PREMIUM.test(norm(e.note)));
  const nomes = [...new Set(caras.map(e => NOME_PREMIUM[(norm(e.note).match(PREMIUM) || [])[1]?.replace(/^99 ?/, '').replace(/^uber /, '')] || 'categoria mais cara'))];
  return { total, n: lista.length, media: lista.length ? Math.round(total / lista.length) : 0, caras: caras.reduce((s, e) => s + e.amountCents, 0), nCaras: caras.length, nomes };
}

/** A conversa "tô gastando muito com Uber": os números da pessoa, a categoria mais barata, o ônibus e o app da cidade. */
export function dicaDasCorridas({ expenses = [], accounts = [] } = {}, today, texto = '') {
  const c = corridasDoMes(expenses, today);
  const partes = [];
  partes.push(c.n
    ? `Nas corridas de app foram ${formatBRL(c.total)} neste mês: ${c.n === 1 ? '1 corrida' : `${c.n} corridas`}, média de ${formatBRL(c.media)}.`
    : 'Ainda não vi corrida de app anotada neste mês, mas fica a dica.');
  if (c.nCaras) {
    // no print (17/12) o UberX saiu uns 13% abaixo do Comfort no mesmo trajeto
    const economia = Math.round(c.caras * 0.13);
    partes.push(`Vi ${c.nomes.join(' e ')} nas suas notas: no mesmo trajeto, o UberX costuma sair mais barato (num exemplo, R$ 19,94 contra R$ 22,99 do Comfort). Nessas ${c.nCaras === 1 ? 'corrida' : `${c.nCaras} corridas`}, daria uns ${formatBRL(economia)} a menos.`);
  } else {
    partes.push('Não sei qual você costuma pegar: se for Comfort, Black ou Prioridade, o UberX (ou o 99Pop) costuma sair mais barato no mesmo trajeto. Preço "maior que o normal" também passa: às vezes esperar uns minutos resolve.');
  }
  partes.push('E às vezes vale o ônibus: uma corrida dessas costuma pagar mais de uma passagem.');
  const app = appDeOnibus(texto, accounts);
  partes.push(app ? `${app.onde}, ${app.apps} mostram a linha e a hora que o ônibus chega.` : `Na Grande Vitória, o ÔnibusGV e o Moovit ajudam. ${APP_GERAL}`);
  return partes.join('\n');
}
