// Motor: regras, cálculos e detecção de eventos.
// Funções puras: sem DOM, sem IndexedDB. Quem grava é o app.js via db.js.

export const DEFAULT_CATEGORIES = Object.freeze([
  { id: 'mercado', name: 'Mercado', emoji: '🛒', budgetCents: 0 },
  { id: 'delivery', name: 'Delivery', emoji: '🛵', budgetCents: 0 },
  { id: 'restaurante', name: 'Restaurante', emoji: '🍽️', budgetCents: 0 },
  { id: 'transporte', name: 'Transporte', emoji: '🚗', budgetCents: 0 },
  { id: 'moradia', name: 'Moradia', emoji: '🏠', budgetCents: 0 },
  { id: 'contas', name: 'Contas', emoji: '💡', budgetCents: 0 },
  { id: 'saude', name: 'Saúde', emoji: '💊', budgetCents: 0 },
  { id: 'pet', name: 'Pet', emoji: '🐾', budgetCents: 0 }, // 2.3.4 (JF, num pet center): ração, petshop, veterinário, remédio do bicho
  { id: 'lazer', name: 'Lazer', emoji: '🎟️', budgetCents: 0 },
  { id: 'apostas', name: 'Apostas', emoji: '🎲', budgetCents: 0 }, // 2.3.4 (JF): bets, cassino, poker, jogo do bicho, cavalos (a fezinha de loteria continua em Lazer)
  { id: 'jogos', name: 'Jogos', emoji: '🎮', budgetCents: 0 }, // 15/11 (JF): moedas e gastos de jogo (Robux, V-Bucks, skins…)
  { id: 'streaming', name: 'Streaming', emoji: '📺', budgetCents: 0 },
  // 2.8.8 (JF, 10/12: "DeviantArt não é streaming… se cair tudo em streaming vira bagunça"): a família Assinaturas.
  // Streaming fica com filme, série e música; o resto da mensalidade ganha casa própria. 30 categorias (regra do 0 ou 5)
  { id: 'assin-jogos', name: 'Assinaturas de jogos', emoji: '🕹️', budgetCents: 0 },
  { id: 'servicos-online', name: 'Apps e serviços online', emoji: '☁️', budgetCents: 0 },
  { id: 'criadores', name: 'Criadores e comunidades', emoji: '🎨', budgetCents: 0 },
  { id: 'clubes-apps', name: 'Clubes de apps', emoji: '🎫', budgetCents: 0 },
  { id: 'leitura', name: 'Leitura e notícias', emoji: '📰', budgetCents: 0 },
  { id: 'compras', name: 'Compras', emoji: '🛍️', budgetCents: 0 },
  // 2.3.5.12 (JF, 19/11: "categoria utilidades… marcas de roupa, de relógio… é refinamento"): 5 categorias (20, regra do 0 ou 5)
  { id: 'roupas', name: 'Roupas e calçados', emoji: '👕', budgetCents: 0 },
  { id: 'beleza', name: 'Cuidados pessoais', emoji: '💇', budgetCents: 0 },
  { id: 'joias', name: 'Joias e acessórios', emoji: '💍', budgetCents: 0 },
  { id: 'presentes', name: 'Presentes', emoji: '🎁', budgetCents: 0 },
  { id: 'utilidades', name: 'Utilidades', emoji: '🔧', budgetCents: 0 },
  { id: 'educacao', name: 'Educação', emoji: '🎓', budgetCents: 0 },
  // 2.3.7 (JF, 30/11: "casa de câmbio é área de banco"; aprovadas as 5 em 30/11): 25 categorias (regra do 0 ou 5)
  { id: 'banco', name: 'Banco e taxas', emoji: '🏦', budgetCents: 0 },
  { id: 'veiculo', name: 'Veículo', emoji: '🛠️', budgetCents: 0 },
  { id: 'impostos', name: 'Impostos', emoji: '🧾', budgetCents: 0 },
  { id: 'doacoes', name: 'Doações e dízimo', emoji: '🤲', budgetCents: 0 },
  { id: 'familia', name: 'Filhos e família', emoji: '👨‍👩‍👧', budgetCents: 0 }, // 13/11 (JF): faculdade, curso, escola, material
  { id: 'outros', name: 'Outros', emoji: '📦', budgetCents: 0 },
].map(c => Object.freeze(c)));

// 2.5.0 (JF, 17/11 e 04/12: "conta pessoal × empresa", etapa 2): o espaço da Empresa nasce com categorias de empresa
// (15, regra do 0 ou 5). Ids que já existem no Pessoal (moradia, contas, impostos, banco, transporte, mercado, outros)
// foram reaproveitados de propósito: o C.A.O.S. já reconhece "aluguel", "luz", "DAS", "taxa", "Uber" por eles.
export const CATEGORIAS_EMPRESA = Object.freeze([
  { id: 'fornecedores', name: 'Fornecedores e estoque', emoji: '🚚', budgetCents: 0 },
  { id: 'moradia', name: 'Aluguel e condomínio', emoji: '🏬', budgetCents: 0 },
  { id: 'contas', name: 'Luz, água e internet', emoji: '💡', budgetCents: 0 },
  { id: 'folha', name: 'Funcionários', emoji: '👷', budgetCents: 0 },
  { id: 'prolabore', name: 'Pró-labore', emoji: '🧑‍💼', budgetCents: 0 },
  { id: 'impostos', name: 'Impostos e DAS', emoji: '🧾', budgetCents: 0 },
  { id: 'banco', name: 'Banco, taxas e maquininha', emoji: '🏦', budgetCents: 0 },
  { id: 'transporte', name: 'Transporte e frete', emoji: '🚗', budgetCents: 0 },
  { id: 'marketing', name: 'Marketing e anúncios', emoji: '📣', budgetCents: 0 },
  { id: 'equipamentos', name: 'Equipamentos', emoji: '🖥️', budgetCents: 0 },
  { id: 'servicos', name: 'Contador e sistemas', emoji: '🧑‍💻', budgetCents: 0 },
  { id: 'material', name: 'Material e escritório', emoji: '🗂️', budgetCents: 0 },
  { id: 'manutencao', name: 'Manutenção', emoji: '🛠️', budgetCents: 0 },
  { id: 'mercado', name: 'Alimentação', emoji: '🥪', budgetCents: 0 },
  { id: 'outros', name: 'Outros', emoji: '📦', budgetCents: 0 },
].map(c => Object.freeze(c)));

// 2.8.8 (JF, 10/12: "entra a categoria assinaturas… dentro tem streaming, games, serviços online"): família de
// categorias. Vai pelo id (não fica gravada na categoria), então vale também pra quem já tinha o Streaming guardado.
export const GRUPOS_CATEGORIA = Object.freeze({
  assinaturas: Object.freeze({ nome: 'Assinaturas', emoji: '🔁', ids: Object.freeze(['streaming', 'assin-jogos', 'servicos-online', 'criadores', 'clubes-apps', 'leitura']) }),
});
/** 2.8.8: a família da categoria ('assinaturas') ou null. */
export function grupoDaCategoria(id) {
  for (const [g, def] of Object.entries(GRUPOS_CATEGORIA)) if (def.ids.includes(id)) return g;
  return null;
}
/**
 * 2.8.8: junta as linhas do mês (summarizeMonth().rows com gasto) por família, pra mostrar "Assinaturas" com as de dentro.
 * Devolve [{ grupo?, id, name, spentCents, filhos? }], da maior pra menor. Só soma; não grava nada.
 */
export function linhasPorFamilia(rows) {
  const out = [], grupos = new Map();
  for (const r of rows.filter(x => x.spentCents > 0)) {
    const g = grupoDaCategoria(r.id);
    if (!g) { out.push(r); continue; }
    if (!grupos.has(g)) { const item = { grupo: g, id: g, name: GRUPOS_CATEGORIA[g].nome, emoji: GRUPOS_CATEGORIA[g].emoji, spentCents: 0, filhos: [] }; grupos.set(g, item); out.push(item); }
    const item = grupos.get(g); item.spentCents += r.spentCents; item.filhos.push(r);
  }
  for (const item of grupos.values()) item.filhos.sort((a, b) => b.spentCents - a.spentCents);
  return out.sort((a, b) => b.spentCents - a.spentCents);
}

/** 2.5.0: categorias de fábrica de cada espaço. */
export const categoriasDoEspaco = espaco => (espaco === 'empresa' ? CATEGORIAS_EMPRESA : DEFAULT_CATEGORIES);

export const ALERT_RATIO = 0.8;
export const DELIVERY_WINDOW_DAYS = 7;
export const DELIVERY_REPEAT_COUNT = 3;
// Efeito formiguinha (JF, 16/11): gastinhos de até R$ 30 que, somados, pesam. A cada 10 no mês, o C.A.O.S. avisa.
export const FORMIGA_LIMITE_CENTS = 3000;
export const FORMIGA_PASSO = 10;

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** Centavos -> "R$ 12,50" */
export function formatBRL(cents) {
  return brl.format((cents || 0) / 100);
}

/**
 * Texto digitado -> centavos inteiros. Aceita "12", "12,5", "12,50", "1.234,56", "R$ 9,90", "12.50".
 * Retorna null se inválido ou <= 0.
 */
export function parseAmount(input) {
  if (typeof input === 'number') return Number.isFinite(input) && input > 0 ? Math.round(input * 100) : null;
  if (typeof input !== 'string') return null;
  let s = input.replace(/R\$|\s/gi, '');
  if (!/^[\d.,]+$/.test(s)) return null;
  // 2.5.8 (teste de estresse): "1,234.56" (teclado americano) virava R$ 1,23; com os dois sinais, o último é o decimal
  if (s.includes(',') && s.includes('.') && s.lastIndexOf('.') > s.lastIndexOf(',') && /\.\d{1,2}$/.test(s)) {
    s = s.replace(/,/g, '');
  } else if (s.includes(',')) {
    if ((s.match(/,/g) || []).length > 1) return null; // "1,2,3" não é número
    s = s.replace(/\./g, '').replace(',', '.');
  } else if ((s.match(/\./g) || []).length > 1 || /\.\d{3}$/.test(s)) {
    s = s.replace(/\./g, ''); // "1.234" = mil e pouco, não 1,234
  }
  const n = Number(s);
  // 2.5.8: acima de R$ 10 bilhões é engano de digitação (e passaria do inteiro seguro com mais uns zeros)
  if (!Number.isFinite(n) || n <= 0 || n > 1e10) return null;
  return Math.round(n * 100);
}

const pad = n => String(n).padStart(2, '0');

/** Data local -> "YYYY-MM-DD" */
export function toISODate(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function monthKey(isoDate) {
  return isoDate.slice(0, 7);
}

/** "2026-01" + -1 -> "2025-12" */
export function shiftMonth(key, delta) {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro',
  'outubro', 'novembro', 'dezembro'];

export function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  return `${MONTHS[m - 1]} de ${y}`;
}

function isValidISODate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/** Valida e monta um gasto novo. Lança Error com mensagem para o usuário se algo estiver errado. */
// Como pagou (P8, vistoria do JF 12/11): dinheiro, Pix, débito ou crédito (à vista ou parcelado)
export const FORMAS_PAGAMENTO = Object.freeze({ dinheiro: '💵 Dinheiro', pix: '⚡ Pix', debito: '💳 Débito', credito: '💳 Crédito' });
// parcelado no crédito: "total" = o banco prende o valor todo no limite e solta a cada parcela paga;
// "parcela" = só a parcela do mês ocupa o limite
export const MODOS_LIMITE = Object.freeze({ total: 'Prende o valor todo no limite', parcela: 'Só a parcela do mês ocupa o limite' });

// 2.9.7 (repaginada do AI Studio, fase 3: "gasto emocional, com cuidado: 1 toque, opcional, nunca julga"): por que comprou
export const MOTIVOS_GASTO = Object.freeze({
  precisava: '✅ Precisava', vontade: '😋 Vontade', impulso: '⚡ Impulso', cansaco: '😮‍💨 Cansaço ou estresse', presente: '🎁 Presente',
});

export function createExpense({ amountCents, categoryId, note = '', date, accountId = null, imageId = null, compromissoId = null, forma = null, parcelas = 1, limiteModo = 'total', motivo = null, grupoPagamento = null, creditaId = null, prePago = false }, { categories, now = new Date(), id } = {}) {
  if (!Number.isInteger(amountCents) || amountCents <= 0) throw new Error('Valor inválido.');
  if (forma != null && !FORMAS_PAGAMENTO[forma]) throw new Error('Como você pagou?');
  if (!(Number.isInteger(parcelas) && parcelas >= 1 && parcelas <= 24)) throw new Error('Parcelas: de 1 a 24.');
  if (parcelas > 1 && forma !== 'credito') throw new Error('Só dá pra parcelar no crédito.');
  if (!MODOS_LIMITE[limiteModo]) throw new Error('Como o parcelado ocupa o limite?');
  if (amountCents > 100_000_000_00) throw new Error('Valor alto demais. Confere aí.');
  if (categories && !categories.some(c => c.id === categoryId)) throw new Error('Escolha uma categoria.');
  if (motivo != null && !MOTIVOS_GASTO[motivo]) throw new Error('Motivo inválido.');
  if (grupoPagamento != null && !/^[A-Za-z0-9_-]{1,64}$/.test(grupoPagamento)) throw new Error('Pagamento dividido inválido.');
  const day = date || toISODate(now);
  if (!isValidISODate(day)) throw new Error('Data inválida.');
  return {
    id: id || newId(),
    amountCents,
    categoryId,
    note: String(note).trim().slice(0, 120),
    date: day,
    month: monthKey(day),
    accountId: accountId || null,
    imageId: imageId || null,
    compromissoId: compromissoId || null,
    forma: forma || null,
    parcelas,
    limiteModo: parcelas > 1 ? limiteModo : 'total',
    createdAt: now.getTime(),
    ...(motivo ? { motivo } : {}), // 2.9.7: só aparece quando a pessoa escolheu
    // 2.9.9.4 (JF, 13/12: "paguei 19 no Pix do Inter e 1 do saldo do iFood"): as partes de UM gasto pago de dois jeitos
    // dividem o mesmo id de grupo. Cada parte é um lançamento com o seu valor; a soma das partes é o gasto (nunca o dobro).
    ...(grupoPagamento ? { grupoPagamento } : {}),
    // 3.0.9.1 (JF, 17/12: "eu comprar algo pra me dar saldo em outro lugar é um gasto… e ao mesmo tempo conta como
    // saldo"): a recarga (cartão de ônibus, gift card, saldo de app) é gasto de quem pagou E vira saldo na conta do app.
    ...(creditaId ? { creditaId: String(creditaId) } : {}),
    // ...e o que sai desse saldo depois (a passagem, a compra com o gift card) só desconta do saldo: já contou na recarga
    ...(prePago ? { prePago: true } : {}),
  };
}

/** Parcelas de um gasto: [{ k, date, valorCents }]. A 1ª leva o centavo que sobra da divisão. */
export function parcelasDe(e) {
  const n = e.parcelas > 1 ? e.parcelas : 1;
  const base = Math.floor(e.amountCents / n);
  return Array.from({ length: n }, (_, k) => {
    const mes = shiftMonth(e.date.slice(0, 7), k);
    return { k, date: k ? diaDoMes(mes, Number(e.date.slice(8, 10))) : e.date, valorCents: k ? base : e.amountCents - base * (n - 1) };
  });
}

/**
 * 3.8.4 / app 2.9.9.8.3 (JF, 15/12: "vou lançar hoje um gasto do mês passado, parcelado… todo dia tal, até finalizar as
 * parcelas, será debitado; já tem que considerar como limite comprometido"): as parcelas que ainda vão cair (data depois
 * de hoje) e quanto elas somam. Só lê; null se não é parcelado.
 */
export function parcelasQueFaltam(e, today = toISODate()) {
  if (!(e?.parcelas > 1)) return null;
  const todas = parcelasDe(e);
  const faltam = todas.filter(p => p.date > today);
  return {
    total: todas.length, valorParcelaCents: todas[todas.length - 1].valorCents, jaCairam: todas.length - faltam.length,
    faltam: faltam.length, faltamCents: faltam.reduce((s, p) => s + p.valorCents, 0),
    proxima: faltam[0]?.date || null, ultima: todas[todas.length - 1].date,
  };
}

export function newId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// ---------- Rachadinha (07/11): conta dividida com amigos ----------
// O gasto guarda o total (é o que saiu da conta ou do cartão) e `racha`: [{ id, nome, valorCents, recebidoEm }].
// No orçamento, nas categorias e na previsão conta só a MINHA parte; o resto é "a receber".
export const RACHA_MAX_PESSOAS = 20;

/** Quanto do gasto é meu de verdade (total menos a parte dos amigos). */
export function valorProprio(e) {
  // 3.0.9.1: gasto pago com saldo pré-pago (recarga já contada como gasto) não pesa de novo no que você gastou
  if (e?.prePago) return 0;
  // 2.9.9.1 (JF, 11/12, reembolso do Mercado Livre): compra reembolsada (estornada) deixa de pesar no que você gastou
  const volta = estornoDe(e);
  if (!e || !Array.isArray(e.racha) || !e.racha.length) return Math.max(0, (e?.amountCents ?? 0) - volta);
  const dos = e.racha.reduce((s, p) => s + (p.valorCents || 0), 0);
  return Math.max(0, e.amountCents - dos - volta);
}

/**
 * 2.9.9.1 (JF, 11/12: "ele tem que entender estorno e reembolso, caso algo assim apareça no extrato do mês"): o
 * estorno fica guardado na própria compra (`estorno: { valorCents, data }`), como a rachadinha. A compra continua
 * na lista (com a marca), sai das contas do que você gastou, e o dinheiro volta pra conta na data do estorno.
 */
export function estornoDe(e) {
  return e && e.estorno && Number.isInteger(e.estorno.valorCents) ? e.estorno.valorCents : 0;
}

/** Marca a compra como reembolsada (tudo ou uma parte). Devolve uma cópia nova. Pura. */
export function marcarEstorno(e, valorCents, data, contaId = null) {
  if (!e) throw new Error('Não achei a compra.');
  if (!Number.isInteger(valorCents) || valorCents <= 0) throw new Error('Valor do estorno inválido.');
  if (valorCents > e.amountCents) throw new Error('O estorno é maior que a compra. Confere o valor.');
  if (!isValidISODate(data || '')) throw new Error('Data do estorno inválida.');
  // 2.9.9.5 (JF, 13/12: "o iFood tem saldo… recebido de estorno"): o reembolso pode voltar pra outra conta (o saldo do
  // app), não pra de onde saiu. Sem contaId, volta pra conta da compra.
  const outra = contaId && contaId !== e.accountId ? { contaId } : {};
  return { ...e, estorno: { valorCents, data: data < e.date ? e.date : data, ...outra } };
}

/** 2.9.9.5: pra qual conta o reembolso voltou (a escolhida, ou a da compra). */
export const contaDoEstorno = e => (e?.estorno ? e.estorno.contaId || e.accountId || null : null);

/**
 * 2.9.9.5 (JF, 13/12): as partes de um gasto pago de mais de um jeito (mesmo `grupoPagamento`), em ordem de criação.
 * Gasto sem grupo devolve só ele. Pura.
 */
export function partesDoPagamento(expenses, e) {
  if (!e?.grupoPagamento) return e ? [e] : [];
  return expenses.filter(x => x.grupoPagamento === e.grupoPagamento).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0) || String(a.id).localeCompare(String(b.id)));
}

/** Tira a marca de estorno (desfazer). Devolve uma cópia nova. */
export function tirarEstorno(e) {
  const { estorno, ...resto } = e || {};
  return resto;
}

const normEst = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ');
/**
 * Qual compra anotada esse estorno devolve? Procura até 120 dias antes, sem estorno ainda, com valor igual (ou
 * maior, se o nome bate: estorno de parte). O nome da loja ou do produto desempata. Devolve a compra ou null.
 */
export function compraDoEstorno(expenses = [], { valorCents, data, descricao = '' } = {}) {
  if (!Number.isInteger(valorCents) || valorCents <= 0 || !isValidISODate(data || '')) return null;
  const de = toISODate(new Date(new Date(`${data}T12:00:00`).getTime() - 120 * 86400000));
  const palavras = normEst(descricao).split(/\s+/).filter(w => w.length >= 4);
  const bate = e => { const n = normEst(e.note); return palavras.filter(w => n.includes(w)).length; };
  const cands = expenses.filter(e => !e.estorno && e.date >= de && e.date <= data
    && (e.amountCents === valorCents || (e.amountCents > valorCents && bate(e) > 0)));
  return cands.sort((a, b) => (bate(b) - bate(a)) || ((b.amountCents === valorCents) - (a.amountCents === valorCents)) || b.date.localeCompare(a.date))[0] || null;
}

/**
 * Divide um total igualmente entre mim e os nomes. Cada amigo paga a parte inteira em centavos; a sobra do
 * arredondamento fica comigo. Ex.: R$ 182,00 entre mim e 3 amigos → cada um R$ 45,50.
 */
export function dividirIgual(totalCents, nomes, { now = Date.now() } = {}) {
  const lista = (nomes || []).map(n => String(n).trim().slice(0, 40)).filter(Boolean);
  if (!Number.isInteger(totalCents) || totalCents <= 0) throw new Error('Valor inválido.');
  if (!lista.length) throw new Error('Diga com quem você vai dividir.');
  if (lista.length > RACHA_MAX_PESSOAS) throw new Error(`Dá pra dividir com até ${RACHA_MAX_PESSOAS} pessoas.`);
  const parte = Math.floor(totalCents / (lista.length + 1));
  if (parte <= 0) throw new Error('Valor pequeno demais pra dividir.');
  return lista.map((nome, i) => ({ id: `r${now.toString(36)}${i}`, nome, valorCents: parte, recebidoEm: null }));
}

/** "Ana", "Ana e Bia", "Ana, Bia e Caio", "Ana, Bia, Caio e mais gente". */
export function juntarNomes(nomes) {
  const l = [...new Set(nomes)];
  if (l.length > 3) return `${l.slice(0, 3).join(', ')} e mais gente`;
  return l.length <= 1 ? (l[0] || '') : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`;
}

/** Tudo que ainda falta receber, do mais antigo pro mais novo. */
export function aReceber(expenses) {
  const itens = [];
  for (const e of expenses) {
    if (!Array.isArray(e.racha)) continue;
    for (const p of e.racha) {
      if (!p.recebidoEm) itens.push({ expenseId: e.id, pessoaId: p.id, nome: p.nome, valorCents: p.valorCents, date: e.date, note: e.note || '', categoryId: e.categoryId });
    }
  }
  itens.sort((a, b) => a.date.localeCompare(b.date));
  return { itens, totalCents: itens.reduce((s, x) => s + x.valorCents, 0) };
}

/**
 * Texto pronto pra cobrar um amigo no WhatsApp (fase 2 da repaginada, 13/11). Educado, com valor e data.
 * `item` é um item de `aReceber`.
 */
export function mensagemCobranca(item) {
  const [, m, d] = item.date.split('-');
  const doQue = item.note ? `da sua parte em "${item.note}"` : 'da sua parte da nossa conta';
  return `Oi, ${item.nome}! Passando pra lembrar ${doQue} (${d}/${m}): ${formatBRL(item.valorCents)}. Pode mandar no Pix quando der. Valeu!`;
}

/** Marca a parte de um amigo como recebida. Devolve uma cópia nova do gasto. */
/**
 * O amigo pagou a parte dele. `contaId`: em qual conta o dinheiro caiu (rachadinha no cartão, 13/11, achado do Gemini):
 * o gasto foi no crédito, mas o Pix do amigo cai numa conta corrente. Sem `contaId`, volta pra conta do próprio gasto.
 */
export function marcarRecebido(expense, pessoaId, now = Date.now(), contaId = null) {
  if (!Array.isArray(expense.racha) || !expense.racha.some(p => p.id === pessoaId)) throw new Error('Não achei essa parte.');
  return { ...expense, racha: expense.racha.map(p => (p.id === pessoaId ? { ...p, recebidoEm: now, ...(contaId ? { contaId } : {}) } : p)) };
}

// ---------- Ofensiva (07/11): dias seguidos anotando ----------
const diaLocal = ms => toISODate(new Date(ms));
function diaAnterior(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return toISODate(new Date(y, m - 1, d - 1));
}

/**
 * Dias seguidos em que a pessoa usou o app pra anotar (gasto ou entrada criados naquele dia, ou "hoje não gastei").
 * A ofensiva continua viva se o último dia foi hoje ou ontem. Devolve { dias, hojeFeito, recorde }.
 */
function diasAnotados({ expenses = [], incomes = [], diasSemGasto = [] }) {
  const dias = new Set();
  for (const x of [...expenses, ...incomes]) if (Number.isFinite(x.createdAt)) dias.add(diaLocal(x.createdAt));
  for (const d of diasSemGasto) if (isValidISODate(d)) dias.add(d);
  return dias;
}

export function ofensiva(dados, today = toISODate()) {
  const dias = diasAnotados(dados);
  const hojeFeito = dias.has(today);
  let cursor = hojeFeito ? today : diaAnterior(today);
  let atual = 0;
  while (dias.has(cursor)) { atual++; cursor = diaAnterior(cursor); }
  // recorde: maior sequência em todo o histórico
  let recorde = 0;
  for (const d of dias) {
    if (dias.has(diaAnterior(d))) continue; // só começa a contar no primeiro dia de cada sequência
    let n = 0, c = d;
    while (dias.has(c)) { n++; const [y, m, dd] = c.split('-').map(Number); c = toISODate(new Date(y, m - 1, dd + 1)); }
    if (n > recorde) recorde = n;
  }
  return { dias: atual, hojeFeito, recorde: Math.max(recorde, atual) };
}

/**
 * Calendário da ofensiva (fase 2 da repaginada, 13/11): os últimos `n` dias (28 = 4 semanas), do mais antigo pro hoje.
 * Cada dia: { data, anotado, semGasto (marcou "hoje não gastei"), hoje }.
 */
export function calendarioOfensiva(dados, today = toISODate(), n = 28) {
  const dias = diasAnotados(dados);
  const sem = new Set((dados.diasSemGasto || []).filter(isValidISODate));
  const out = [];
  let d = today;
  for (let i = 0; i < n; i++) { out.unshift({ data: d, anotado: dias.has(d), semGasto: sem.has(d), hoje: i === 0 }); d = diaAnterior(d); }
  return out;
}

/**
 * Fato útil da semana (15/11, no lugar do troféu da ofensiva; ideia do Code): compara os últimos 7 dias com os 7
 * anteriores. Só fala se as duas semanas tiverem gasto anotado em pelo menos 3 dias e a diferença for de R$ 10 ou mais.
 * Devolve { type: 'semana_menos' | 'semana_mais', amountCents (diferença), totalCents (esta semana),
 *           categoryName, overCents (quanto a categoria que mais mudou variou) } ou null.
 */
export function fatoDaSemana(expenses, categories = [], today = toISODate()) {
  const [y, m, d] = today.split('-').map(Number);
  const dia = n => toISODate(new Date(y, m - 1, d - n));
  const ini = dia(6), iniAntes = dia(13), fimAntes = dia(7);
  const desta = expenses.filter(e => e.date >= ini && e.date <= today);
  const antes = expenses.filter(e => e.date >= iniAntes && e.date <= fimAntes);
  if (new Set(desta.map(e => e.date)).size < 3 || new Set(antes.map(e => e.date)).size < 3) return null;
  const soma = l => l.reduce((t, e) => t + valorProprio(e), 0); // 3.0.9.1: valorProprio tira o uso de saldo pré-pago
  const diff = soma(desta) - soma(antes);
  if (Math.abs(diff) < 1000) return null;
  const porCat = new Map();
  for (const e of desta) porCat.set(e.categoryId, (porCat.get(e.categoryId) || 0) + valorProprio(e));
  for (const e of antes) porCat.set(e.categoryId, (porCat.get(e.categoryId) || 0) - valorProprio(e));
  // a categoria que mais ajudou (semana menor) ou mais pesou (semana maior)
  const [catId, catDiff] = [...porCat].sort((a, b) => (diff < 0 ? a[1] - b[1] : b[1] - a[1]))[0] || [];
  const cat = categories.find(c => c.id === catId);
  return {
    type: diff < 0 ? 'semana_menos' : 'semana_mais', amountCents: Math.abs(diff), totalCents: soma(desta),
    categoryName: cat ? cat.name : 'outras coisas', overCents: catDiff ? Math.abs(catDiff) : 0,
  };
}

export const MARCOS_OFENSIVA = Object.freeze([3, 7, 14, 30, 60, 100, 200, 365]);

/** Soma dos gastos de uma categoria num mês (só a minha parte, se a conta foi rachada). */
export function spentIn(expenses, month, categoryId) {
  let total = 0;
  for (const e of expenses) {
    if (e.month === month && (categoryId === undefined || e.categoryId === categoryId)) total += valorProprio(e);
  }
  return total;
}

/**
 * 2.9.2 (repaginada do AI Studio, fase 2: "o C.A.O.S. reage enquanto você preenche"): antes de salvar, como fica a
 * categoria com o limite do mês se esse gasto entrar. Só categoria com limite; sem limite ou sem valor, null.
 * nivel: 'estoura' (passa do limite), 'perto' (chega a 80%) ou 'ok'. Não grava nada.
 */
export function previaDoGasto({ categoryId, amountCents, date }, categories = [], expenses = [], { excluirId = null } = {}) {
  const cat = categories.find(c => c.id === categoryId);
  const limite = cat?.budgetCents || 0;
  if (!limite || !(amountCents > 0) || !date) return null;
  const mes = String(date).slice(0, 7);
  const antes = spentIn(expenses.filter(e => e.id !== excluirId), mes, categoryId);
  const depois = antes + amountCents;
  const pct = Math.round((depois / limite) * 100);
  return {
    nome: cat.name, emoji: cat.emoji || '', antesCents: antes, depoisCents: depois, limiteCents: limite, pct,
    sobraCents: limite - depois, nivel: depois > limite ? 'estoura' : depois >= limite * ALERT_RATIO ? 'perto' : 'ok',
  };
}

/**
 * 2.9.3 (repaginada do AI Studio, fase 3: "Retrospectiva do mês"): o mês fechado em números, tudo calculado no aparelho.
 * Gasto e entradas (comparando com o mês anterior), a sobra, a categoria campeã, o maior gasto, o dia mais caro, dias
 * sem gasto e a categoria que mais caiu. Entrada "ainda vou receber" não conta. Sem gasto nem entrada no mês, null.
 */
export function retrospectivaDoMes({ expenses = [], incomes = [], categories = [] } = {}, month) {
  const doMes = expenses.filter(e => e.month === month);
  const entradas = incomes.filter(i => (i.month || monthKey(i.date)) === month && !i.prevista);
  if (!doMes.length && !entradas.length) return null;
  const anterior = shiftMonth(month, -1);
  const gastoCents = doMes.reduce((t, e) => t + valorProprio(e), 0);
  const gastoAntesCents = spentIn(expenses, anterior);
  const entradasCents = entradas.reduce((t, i) => t + i.amountCents, 0);
  const nomeCat = id => categories.find(c => c.id === id)?.name || 'Outros';
  const porCat = new Map();
  for (const e of doMes) porCat.set(e.categoryId, (porCat.get(e.categoryId) || 0) + valorProprio(e));
  const [campeaId, campeaCents] = [...porCat].sort((a, b) => b[1] - a[1])[0] || [null, 0];
  const maior = [...doMes].sort((a, b) => valorProprio(b) - valorProprio(a))[0] || null;
  const porDia = new Map();
  for (const e of doMes) if (valorProprio(e) > 0) porDia.set(e.date, (porDia.get(e.date) || 0) + valorProprio(e)); // 2.9.9.1: compra toda reembolsada não conta como dia com gasto
  const [diaCaro, diaCaroCents] = [...porDia].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] || [null, 0];
  const [ano, mes] = month.split('-').map(Number);
  const diasNoMes = new Date(ano, mes, 0).getDate();
  // a categoria que mais caiu em relação ao mês anterior (só se caiu de verdade)
  let caiu = null;
  for (const c of new Set(expenses.filter(e => e.month === anterior).map(e => e.categoryId))) {
    const antes = spentIn(expenses, anterior, c), agora = porCat.get(c) || 0;
    if (antes - agora > 0 && (!caiu || antes - agora > caiu.menosCents)) caiu = { categoryId: c, nome: nomeCat(c), menosCents: antes - agora };
  }
  return {
    month, gastoCents, gastoAntesCents, entradasCents, sobraCents: entradas.length ? entradasCents - gastoCents : null,
    variacaoPct: gastoAntesCents ? Math.round(((gastoCents - gastoAntesCents) / gastoAntesCents) * 100) : null,
    lancamentos: doMes.length,
    campea: campeaId ? { categoryId: campeaId, nome: nomeCat(campeaId), cents: campeaCents, pct: gastoCents ? Math.round((campeaCents / gastoCents) * 100) : 0 } : null,
    maior: maior ? { cents: valorProprio(maior), nome: maior.note || nomeCat(maior.categoryId), date: maior.date } : null,
    diaCaro: diaCaro ? { date: diaCaro, cents: diaCaroCents } : null,
    diasSemGasto: diasNoMes - porDia.size,
    caiu,
    // 2.9.7: quanto foi por impulso/vontade/cansaço (só dos gastos em que a pessoa marcou o motivo)
    motivos: Object.fromEntries(Object.keys(MOTIVOS_GASTO).map(k => [k, doMes.filter(e => e.motivo === k).reduce((t, e) => t + valorProprio(e), 0)]).filter(([, v]) => v > 0)),
    // 2.9.9.1 (JF, 11/12: "bom que ele pode add isso ao resumo do mês"): o que voltou de reembolso/estorno neste mês
    estornos: (() => {
      const l = expenses.filter(e => e.estorno && monthKey(e.estorno.data) === month);
      return l.length ? { cents: l.reduce((t, e) => t + e.estorno.valorCents, 0), qtd: l.length } : null;
    })(),
  };
}

/**
 * Resumo do mês: total, orçamento total e linha por categoria.
 * ratio = gasto/orçamento (null quando a categoria não tem orçamento).
 */
export function summarizeMonth(expenses, categories, month) {
  const rows = categories.map(c => {
    const spentCents = spentIn(expenses, month, c.id);
    const budgetCents = c.budgetCents || 0;
    return {
      id: c.id, name: c.name, emoji: c.emoji, spentCents, budgetCents,
      ratio: budgetCents > 0 ? spentCents / budgetCents : null,
    };
  });
  const totalCents = rows.reduce((s, r) => s + r.spentCents, 0);
  const budgetTotalCents = rows.reduce((s, r) => s + r.budgetCents, 0);
  // Só o que foi gasto em categorias com limite entra na comparação com o orçamento.
  const budgetedSpentCents = rows.reduce((s, r) => s + (r.budgetCents > 0 ? r.spentCents : 0), 0);
  return {
    month,
    totalCents,
    budgetTotalCents,
    budgetedSpentCents,
    ratio: budgetTotalCents > 0 ? budgetedSpentCents / budgetTotalCents : null,
    count: expenses.filter(e => e.month === month).length,
    rows,
  };
}

function daysBetween(isoA, isoB) {
  const [a, b] = [isoA, isoB].map(s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); });
  return Math.round((b - a) / 86_400_000);
}

/**
 * Eventos disparados por um gasto recém-cadastrado.
 * `expenses` já inclui `newExpense`. Retorna lista de eventos (só leitura para o narrador).
 */
export function detectExpenseEvents({ expenses, categories, newExpense }) {
  const cat = categories.find(c => c.id === newExpense.categoryId);
  const events = [{
    type: 'gasto_cadastrado',
    categoryId: newExpense.categoryId,
    categoryName: cat?.name ?? newExpense.categoryId,
    amountCents: newExpense.amountCents,
  }];

  const budget = cat?.budgetCents || 0;
  if (budget > 0) {
    const after = spentIn(expenses, newExpense.month, newExpense.categoryId);
    const before = after - valorProprio(newExpense);
    const base = {
      categoryId: cat.id, categoryName: cat.name, spentCents: after, budgetCents: budget,
      pct: Math.round((after / budget) * 100),
    };
    if (before <= budget && after > budget) {
      events.push({ type: 'categoria_estourada', ...base, overCents: after - budget });
    } else if (before < budget * ALERT_RATIO && after >= budget * ALERT_RATIO) {
      events.push({ type: 'orcamento_80', ...base, leftCents: budget - after });
    }
  }

  if (newExpense.categoryId === 'delivery') {
    const recent = expenses.filter(e => {
      if (e.categoryId !== 'delivery') return false;
      const diff = daysBetween(e.date, newExpense.date);
      return diff >= 0 && diff < DELIVERY_WINDOW_DAYS;
    });
    if (recent.length >= DELIVERY_REPEAT_COUNT) {
      events.push({
        type: 'delivery_repetido',
        count: recent.length,
        days: DELIVERY_WINDOW_DAYS,
        totalCents: recent.reduce((s, e) => s + valorProprio(e), 0),
      });
    }
  }
  // formiguinha (JF, 16/11): o 10º, 20º, 30º… gastinho do mês dispara o aviso (com o total, que é o que assusta)
  const valorNovo = valorProprio(newExpense);
  if (!newExpense.compromissoId && valorNovo > 0 && valorNovo <= FORMIGA_LIMITE_CENTS) {
    const f = formiguinhas(expenses, newExpense.month);
    if (f.count >= FORMIGA_PASSO && f.count % FORMIGA_PASSO === 0) {
      const top = f.porCategoria[0];
      const catTop = top && categories.find(c => c.id === top.categoryId);
      events.push({ type: 'formiguinha', count: f.count, totalCents: f.totalCents, pct: f.pct, month: newExpense.month,
        categoryId: top?.categoryId || null, categoryName: catTop?.name || null });
    }
  }
  return events;
}

// ---------- Guardar a cada compra (JF, 16/11) ----------
// No Mercado Pago (e em outros bancos) dá pra guardar um valor fixo num cofrinho a cada compra. O cofrinho guarda a
// regra: quanto, de qual conta sai e em que compras vale (no cartão de crédito, no débito/Pix da conta, ou nas duas).
export const QUANDO_GUARDA = Object.freeze({ todas: 'em todas as compras do banco', credito: 'só no cartão de crédito', debito: 'só no débito e no Pix' });

export function validarGuardaCompra(g, cofrinho, accounts = []) {
  if (!g) return null;
  if (!Number.isInteger(g.valorCents) || g.valorCents <= 0) throw new Error('Quanto guardar a cada compra? Ex.: 5,00.');
  if (g.valorCents > 100_000) throw new Error('Guardar a cada compra: até R$ 1.000,00 por compra.');
  const origem = accounts.find(a => a.id === g.origemId);
  if (!origem || origem.tipo === 'cartao' || origem.id === cofrinho.id || origem.paraQuem) throw new Error('Escolha de qual conta sai o dinheiro guardado.');
  const quando = QUANDO_GUARDA[g.quando] ? g.quando : 'todas';
  return { valorCents: g.valorCents, origemId: origem.id, quando };
}

/**
 * Quanto guardar por causa deste gasto (função pura). Vale pra compra no cartão de crédito do mesmo banco do
 * cofrinho e pra compra no débito/Pix da conta de origem. Conta fixa não conta (não é compra).
 * Não guarda se a conta de origem não tem o valor (o banco também não guarda).
 * @returns {{ cofrinhoId, deId, amountCents }[]}
 */
export function guardarACadaCompra(expense, accounts = [], expenses = [], incomes = [], transferencias = []) {
  if (!expense?.accountId || expense.compromissoId) return [];
  const pagou = accounts.find(a => a.id === expense.accountId);
  if (!pagou) return [];
  const out = [];
  const usado = new Map(); // duas regras saindo da mesma conta: uma não pode gastar o dinheiro da outra
  for (const c of accounts) {
    const g = c.subtipo === 'cofrinho' && c.tipo !== 'cartao' && c.guardaCompra;
    if (!g) continue;
    const credito = pagou.tipo === 'cartao' && pagou.bank === c.bank && g.quando !== 'debito';
    const debito = pagou.tipo !== 'cartao' && pagou.id === g.origemId && expense.forma !== 'credito' && g.quando !== 'credito';
    if (!credito && !debito) continue;
    const origem = accounts.find(a => a.id === g.origemId && contaEmReais(a));
    if (!origem) continue;
    const saldo = accountBalance(origem, expenses, incomes, transferencias) - (usado.get(origem.id) || 0);
    if (saldo < g.valorCents) continue;
    usado.set(origem.id, (usado.get(origem.id) || 0) + g.valorCents);
    out.push({ cofrinhoId: c.id, deId: origem.id, amountCents: g.valorCents });
  }
  return out;
}

/**
 * Efeito formiguinha (JF, 16/11): os gastos pequenos do mês (até R$ 30, sem conta fixa), somados.
 * @returns {{ count, totalCents, monthTotalCents, pct, porCategoria: {categoryId, count, totalCents}[] }}
 */
export function formiguinhas(expenses, month) {
  const doMes = expenses.filter(e => e.month === month);
  // 2.9.9.5 (JF, 13/12): R$ 1 do saldo do iFood num lanche de R$ 20 não é um gastinho: o gasto pago em partes vale
  // pelo total das partes
  const totalDoGrupo = new Map();
  for (const e of doMes) if (e.grupoPagamento) totalDoGrupo.set(e.grupoPagamento, (totalDoGrupo.get(e.grupoPagamento) || 0) + valorProprio(e));
  const pequenos = doMes.filter(e => !e.compromissoId && valorProprio(e) > 0 && valorProprio(e) <= FORMIGA_LIMITE_CENTS
    && !(e.grupoPagamento && totalDoGrupo.get(e.grupoPagamento) > FORMIGA_LIMITE_CENTS));
  const totalCents = pequenos.reduce((t, e) => t + valorProprio(e), 0);
  const monthTotalCents = doMes.reduce((t, e) => t + valorProprio(e), 0);
  const mapa = new Map();
  for (const e of pequenos) {
    const c = mapa.get(e.categoryId) || { categoryId: e.categoryId, count: 0, totalCents: 0 };
    c.count += 1; c.totalCents += valorProprio(e);
    mapa.set(e.categoryId, c);
  }
  return {
    count: new Set(pequenos.map(e => e.grupoPagamento || e.id)).size, totalCents, monthTotalCents, // 2.9.9.5: as partes contam como um
    pct: monthTotalCents ? Math.round(totalCents * 100 / monthTotalCents) : 0,
    porCategoria: [...mapa.values()].sort((a, b) => b.totalCents - a.totalCents || b.count - a.count),
  };
}

/**
 * Evento de fechamento do mês anterior: dispara "mes_verde" se o mês passado teve gastos, havia orçamento
 * e o gasto nas categorias com limite ficou dentro dele. Usa os orçamentos atuais (o MVP não guarda histórico de orçamento).
 */
export function detectMonthClose({ expenses, categories, currentMonth }) {
  const prev = shiftMonth(currentMonth, -1);
  const s = summarizeMonth(expenses, categories, prev);
  if (s.count === 0 || s.budgetTotalCents === 0) return [];
  if (s.budgetedSpentCents <= s.budgetTotalCents) {
    return [{
      type: 'mes_verde',
      month: prev,
      monthName: monthLabel(prev),
      totalCents: s.budgetedSpentCents,
      budgetCents: s.budgetTotalCents,
      savedCents: s.budgetTotalCents - s.budgetedSpentCents,
    }];
  }
  return [];
}

// ======================================================================
// Entradas (rendimentos), contas bancárias, consultas e alertas
// ======================================================================

export const INCOME_SOURCES = Object.freeze([
  { id: 'salario', name: 'Salário', emoji: '💼' },
  // 2.3.5.7 (JF, 19/11, pela Dona Débora, que recebe a aposentadoria do marido): entradas que faltavam (regra do 0 ou 5: 10)
  { id: 'aposentadoria', name: 'Aposentadoria / pensão', emoji: '🧓' },
  { id: 'beneficio', name: 'Auxílio / benefício', emoji: '🤝' },
  { id: 'decimo', name: '13º salário', emoji: '🎄' },
  { id: 'ferias', name: 'Férias / PLR / bônus', emoji: '🏖️' }, // 2.3.5.8: bônus (até o de aniversário da empresa)
  { id: 'fgts', name: 'FGTS', emoji: '🏦' },
  { id: 'freela', name: 'Freela / extra', emoji: '🛠️' },
  { id: 'rendimento', name: 'Rendimentos', emoji: '📈' },
  { id: 'presente', name: 'Presente / Pix recebido', emoji: '🎁' },
  { id: 'outros', name: 'Outros', emoji: '💰' },
  // 2.5.0 (JF, 04/12: espaço da Empresa): entradas de empresa (15, regra do 0 ou 5); só aparecem na Empresa
  { id: 'vendas', name: 'Vendas', emoji: '🛍️', espaco: 'empresa' },
  { id: 'servicos', name: 'Serviços prestados', emoji: '🧰', espaco: 'empresa' },
  { id: 'aporte', name: 'Aporte do dono', emoji: '🧑‍💼', espaco: 'empresa' },
  { id: 'emprestimo', name: 'Empréstimo recebido', emoji: '🏦', espaco: 'empresa' },
  { id: 'reembolso', name: 'Reembolso / estorno', emoji: '↩️', espaco: 'empresa' },
].map(s => Object.freeze(s)));

/** 2.5.0: de onde vem o dinheiro em cada espaço (na Empresa: as de empresa + rendimentos + outros). */
export function fontesDoEspaco(espaco) {
  return espaco === 'empresa'
    ? INCOME_SOURCES.filter(s => s.espaco === 'empresa' || s.id === 'rendimento' || s.id === 'outros')
    : INCOME_SOURCES.filter(s => !s.espaco);
}

/**
 * 2.5.0 (JF, etapa 2 da Empresa): fluxo de caixa do mês. Entrou (todas as entradas), saiu (todos os gastos, pelo valor
 * que é da empresa), sobrou (resultado), quanto foi de pró-labore e de imposto, e a comparação com o mês anterior.
 */
export function fluxoDeCaixa(expenses = [], incomes = [], month) {
  const doMes = (lista, m) => lista.filter(x => x.month === m && !x.prevista);
  const conta = m => {
    const g = doMes(expenses, m), e = doMes(incomes, m);
    const saiu = g.reduce((t, x) => t + valorProprio(x), 0);
    const entrou = e.reduce((t, x) => t + x.amountCents, 0);
    return {
      entrou, saiu, resultado: entrou - saiu,
      prolabore: g.filter(x => x.categoryId === 'prolabore').reduce((t, x) => t + valorProprio(x), 0),
      impostos: g.filter(x => x.categoryId === 'impostos').reduce((t, x) => t + valorProprio(x), 0),
    };
  };
  const atual = conta(month);
  const [a, mm] = month.split('-').map(Number);
  const ant = mm === 1 ? `${a - 1}-12` : `${a}-${String(mm - 1).padStart(2, '0')}`;
  const anterior = conta(ant);
  return { ...atual, margemPct: atual.entrou > 0 ? Math.round((atual.resultado / atual.entrou) * 100) : null, anterior, mesAnterior: ant };
}

// Bancos mais usados no Brasil. Só o nome: o app não se conecta ao banco, o saldo é você que informa.
// 2.7.2 (JF, 07/12, no Atacadão: "tem cartão Atacadão, Sam's Club, Carrefour… vem a categoria cartões de mercado"):
// a lista agora tem grupos (bancos, cartões de loja, cartões de mercado, benefícios), mostrados separados no formulário.
const GRUPO_BANCOS = [
  'Nubank', 'Itaú', 'Itaú Cartões', 'Bradesco', 'Banco do Brasil', 'Caixa', 'Santander', 'Inter', 'C6 Bank', 'PicPay',
  'Mercado Pago', 'PagBank', 'BTG Pactual', 'XP', 'Sicoob', 'Sicredi', 'Neon', 'Next', 'Banrisul', 'Banestes', 'BRB',
  'Banco do Nordeste', 'Agibank', 'Will Bank', 'Original', 'Safra', 'Banco Pan', 'Digio', 'Cora', 'BV', 'Mercantil',
  'Sofisa Direto', 'Nomad',
  // 07/11 (lista de bancos e cartões da Carteira da Apple, trazida pelo JF): só os nomes que a pessoa conhece
  'Banco BMG', 'Banco Genial', 'HSBC', 'Porto Bank', 'RappiBank', 'RecargaPay', 'NG Cash', 'Creditas', 'Conta Simples',
  'Hotmart', 'Revolut', 'Wise', 'DollarApp', 'Ailos', 'Cresol', 'Unicred', 'Sisprime', 'Woop (Sicredi)', 'Credsystem',
  'VerdeCard', 'ByBit', 'Crypto.com', 'Foxbit',
  // 2.7.9.2: contas do dia a dia que faltavam (a lista fecha em múltiplo de 5 com o Cartão Americanas)
  'Caixa Tem', 'Stone', 'InfinitePay', 'Ton',
];
const GRUPO_LOJA = [
  // cartões de loja (JF, 13/11: "o cartão da Amazon está virando um cartão de crédito mesmo", emitido pelo Bradesco)
  // 3.3.7 (JF, 08/12): Cartão Americanas
  'Cartão Amazon', 'Cartão Americanas', 'Cartão Magalu', 'Cartão Renner', 'Cartão Riachuelo',
  // 2.3.6.13 (JF, 25/11: Shopee, Mercado Livre, carnê de loja…): lojas com cartão ou crediário/parcelado próprio
  'Cartão Shopee', 'Shopee (SParcelado)', 'Mercado Livre (Mercado Crédito)', 'Casas Bahia (carnê)', 'Magalu (carnê)',
  'Cartão C&A', 'Pernambucanas', 'Cartão Havan', 'Pagaleve', 'Koin',
];
// 2.7.2: cartões de supermercado e atacarejo (pesquisa de 07/12; os regionais mais conhecidos)
const GRUPO_MERCADO = [
  'Cartão Atacadão', 'Cartão Carrefour', "Cartão Sam's Club", 'Passaí (Assaí)', 'Cartão Pão de Açúcar', 'Cartão Extra',
  'Crediffato (Muffato)', 'Zaffari Card', 'Cartão Cencosud (GBarbosa, Bretas)', 'Mateuscard (Mateus)', 'Cartão Supermercados BH',
];
// cartões de benefício (vale-refeição e vale-alimentação)
// 2.7.7 (JF, 08/12: "a gente usou o LeCard como vale-refeição: passava no crédito, mas debitava de um saldo, não era
// fatura"): LeCard, Flash e iFood Benefícios entram junto dos outros cartões de benefício
const GRUPO_BENEFICIO = ['Alelo', 'VR Benefícios', 'Sodexo (Pluxee)', 'Ticket (Edenred)', 'Swile', 'Caju', 'LeCard', 'Flash', 'iFood Benefícios', 'Ben Visa Vale', 'Up Brasil'];
// 2.7.9 (JF, 08/12: "bancos que oferecem conta e cartão infantil pros adolescentes, tipo o C6 Yellow"; conferido na
// internet): contas de criança e adolescente, abertas pelo responsável. Cartão de débito, usa o saldo da conta.
export const GRUPO_MENOR = ['C6 Yellow', 'NextJoy (Bradesco)', 'Inter Kids', 'Inter You', 'BB Cash', 'Santander (conta para menores)',
  'Itaú Conta Filhos', "Player's Bank (Itaú)", 'Nubank (conta de menor)', 'Mercado Pago (conta de menor)'];
// 2.9.9.4 (JF, 13/12: "o iFood tem saldo… serve como uma reserva dentro do app… vale pra Uber, pedágio, gift card"):
// saldo que fica guardado dentro de um app ou vale-presente. Vira conta do tipo "Saldo em app" (não conta como reserva).
export const GRUPO_APP = ['iFood', 'Uber', '99', 'Rappi', 'Sem Parar', 'Veloe', 'ConectCar', 'C6 Tag', 'Shopee (saldo)',
  'Amazon (vale-presente)', 'Google Play', 'App Store (Apple)', 'Steam', 'PlayStation Store', 'Xbox (vale-presente)',
  'Roblox (vale-presente)']; // Sem Parar saiu dos bancos e veio pra cá (é saldo de pedágio); a lista toda fecha em 125
// 3.0.9 (JF, 17/12: "o nosso aplicativo tem que atender cartão de ônibus… coloquei R$ 100 de crédito e hoje peguei o
// ônibus de R$ 5,50, então desses R$ 100 já desconta"): cartão de transporte com saldo, da prefeitura ou do consórcio.
// Vira conta "Saldo em app". 3.0.9.1 (JF): a recarga é gasto em Transporte e sobe o saldo; a passagem só desconta o saldo.
export const GRUPO_TRANSPORTE = ['Cartão GV (GVBus)', 'Bilhete Único (SP)', 'Cartão TOP (SP)', 'Riocard Mais', 'Jaé (Rio)',
  'Cartão BHBUS', 'VEM (Recife)', 'Salvador Card', 'Cartão TRI (Porto Alegre)', 'Cartão Mobilidade (DF)', // 125 → 135
  // 3.0.9.2 (JF, 17/12: "vale também pra trem e metrô… ver quais cartões são usados no Brasil"; conferido na internet):
  // Curitiba (URBS), Florianópolis, Fortaleza, Goiânia e o BOM da EMTU (ônibus metropolitano e trem em SP). 135 → 140
  'Cartão Transporte (Curitiba)', 'Passe Rápido (Florianópolis)', 'Bilhete Único (Fortaleza)', 'SitPass (Goiânia)', 'Cartão BOM (SP)'];
const TRANSPORTE_SET = new Set(GRUPO_TRANSPORTE);
const APP_SET = new Set([...GRUPO_APP, ...GRUPO_TRANSPORTE]);
/** 3.0.9: o banco é de saldo guardado (app, vale-presente ou cartão de transporte)? */
export const ehBancoDeSaldo = b => APP_SET.has(b);
/** 3.0.9: a conta é um cartão de ônibus/metrô (pelo banco da lista ou pelo apelido)? */
export function ehCartaoTransporte(conta) {
  if (!conta || conta.tipo === 'cartao') return false;
  if (TRANSPORTE_SET.has(conta.bank)) return true;
  const n = `${conta.bank || ''} ${conta.nickname || ''}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return conta.subtipo === 'app' && /\b(onibus|metro|trem|barca|bilhete unico|passe|cartao transporte|vale transporte|brt|riocard|jae|bhbus|sitpass)\b/.test(n); // 3.0.9.2: trem, barca e nomes de cartão
}
const BENEFICIO_SET = new Set(GRUPO_BENEFICIO);
/** 2.7.7: a conta é um cartão de benefício (vale-refeição/alimentação)? Pelo banco da lista ou pelo apelido ("VR", "VA"). */
export function ehContaBeneficio(conta) {
  if (!conta || conta.tipo === 'cartao') return false;
  if (BENEFICIO_SET.has(conta.bank)) return true;
  const n = String(conta.nickname || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return /\b(vr|va|vale|beneficios?|refeicao|alimentacao)\b/.test(n);
}
const az = l => [...l].sort((a, b) => a.localeCompare(b, 'pt-BR'));
export const GRUPOS_BANCO = Object.freeze([
  { nome: 'Bancos e contas', itens: az(GRUPO_BANCOS) },
  { nome: 'Cartões de loja', itens: az(GRUPO_LOJA) },
  { nome: 'Cartões de mercado', itens: az(GRUPO_MERCADO) },
  { nome: 'Vale-refeição e alimentação', itens: az(GRUPO_BENEFICIO) },
  { nome: 'Contas de criança e adolescente', itens: az(GRUPO_MENOR) },
  { nome: 'Saldo em apps e vale-presente', itens: az(GRUPO_APP) },
  { nome: 'Cartões de ônibus, metrô e trem', itens: az(GRUPO_TRANSPORTE) }, // 3.0.9 (3.0.9.2: trem e barca também)
]);
const BANCOS_AZ = az([...GRUPO_BANCOS, ...GRUPO_LOJA, ...GRUPO_MERCADO, ...GRUPO_BENEFICIO, ...GRUPO_MENOR, ...GRUPO_APP, ...GRUPO_TRANSPORTE]);
// Em ordem alfabética (pedido do JF, 06/11) pra achar fácil; "dinheiro vivo" e "Outro" sempre no fim.
export const BANKS = Object.freeze([...BANCOS_AZ, 'Carteira (dinheiro vivo)', 'Outro']);

/** Valida e monta uma entrada (rendimento). */
export function createIncome({ amountCents, sourceId, note = '', date, accountId = null, prevista = false }, { now = new Date(), id } = {}) {
  if (!Number.isInteger(amountCents) || amountCents <= 0) throw new Error('Valor inválido.');
  if (amountCents > 100_000_000_00) throw new Error('Valor alto demais. Confere aí.');
  if (!INCOME_SOURCES.some(s => s.id === sourceId)) throw new Error('Escolha de onde veio o dinheiro.');
  const day = date || toISODate(now);
  if (!isValidISODate(day)) throw new Error('Data inválida.');
  return {
    id: id || newId(), amountCents, sourceId, note: String(note).trim().slice(0, 120),
    date: day, month: monthKey(day), accountId: accountId || null, createdAt: now.getTime(),
    // 15/11 (JF): "vou receber 500 dia 20": entrada prevista não conta no saldo nem no mês até virar recebida
    ...(prevista ? { prevista: true } : {}),
  };
}

/**
 * 2.5.9: lançamento numa conta internacional. amountCents continua em reais (entra no mês, no orçamento e nas
 * análises); moeda + valorMoedaCents é o que saiu ou entrou na conta lá fora. Devolve uma cópia nova.
 */
export function comValorOriginal(lanc, moeda, valorMoedaCents) {
  if (!moeda || moeda === 'BRL') return lanc;
  if (!MOEDAS_CONTA[moeda]) throw new Error('Moeda desconhecida.');
  if (!Number.isInteger(valorMoedaCents) || valorMoedaCents <= 0 || valorMoedaCents > 100_000_000_00) throw new Error('Valor na moeda da conta inválido.');
  return { ...lanc, moeda, valorMoedaCents };
}

/**
 * 2.5.9: o que o Chat propôs, ajustado à conta escolhida. Conta em reais: nada muda. Conta internacional: o lançamento
 * guarda o valor na moeda da conta e o equivalente em reais. Se a fala já veio com moeda (convertida pra reais), usa a
 * cotação da moeda da conta; sem moeda na fala, o número dito é na moeda da própria conta ("gastei 20 na Wise" = US$ 20).
 * Sem cotação, devolve { erro } e nada é gravado. Pura.
 */
export function lancamentoNaConta(acao, conta, mercado) {
  const moeda = moedaDaConta(conta);
  if (moeda === 'BRL' || conta?.tipo === 'cartao') return { amountCents: acao.amountCents };
  if (acao.moeda === moeda && Number.isInteger(acao.valorMoedaCents)) return { amountCents: acao.amountCents, moeda, valorMoedaCents: acao.valorMoedaCents };
  const cot = cotacaoDe(moeda, mercado);
  if (!cot) return { erro: `${accountLabel(conta)} é em ${MOEDAS_CONTA[moeda].nome.toLowerCase()} e eu estou sem a cotação de hoje. Lança pela tela ➕ Lançar: lá você põe o valor em ${MOEDAS_CONTA[moeda].simbolo} e quanto deu em reais.` };
  if (acao.moeda) return { amountCents: acao.amountCents, moeda, valorMoedaCents: Math.max(1, Math.round(acao.amountCents / cot)) };
  return { amountCents: Math.max(1, Math.round(acao.amountCents * cot)), moeda, valorMoedaCents: acao.amountCents };
}

/** Valida e monta uma conta. O saldo informado vale a partir de `balanceAt`. */
// Tipos de conta (12/11, vistoria do JF): o que mora dentro de um banco. Cartão de crédito é `tipo: 'cartao'`.
// 2.9.9.4 (JF, 13/12): `app` = saldo guardado num app (iFood, Uber, pedágio) ou vale-presente. Não é reserva.
export const TIPOS_CONTA = Object.freeze({ corrente: 'Conta corrente', poupanca: 'Poupança', cofrinho: 'Cofrinho', app: 'Saldo em app' });

// Rendimento em % do CDI (JF, 13/11: "meu cofrinho do PicPay é 102% do CDI") e dinheiro guardado pra outra pessoa.
const pctCdiOk = v => v == null || (typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= 300);
const limparPctCdi = v => (v == null || v === '' ? null : Math.round(Number(v) * 10) / 10);

/**
 * 2.8.6.2 (André, 10/12: "no cofrinho do Mercado Pago, até R$ 10.000 é 130% do CDI e depois de 10.000 é 120%"):
 * rendimento por faixa. A conta guarda `rendeCdiPct` (até o teto) e `rendeFaixa` { ateCents, pctAcima } (o que passa).
 */
export function limparFaixaCdi(f) {
  if (f == null || f === '') return null;
  const ateCents = Number(f.ateCents), pctAcima = limparPctCdi(f.pctAcima);
  if (!Number.isInteger(ateCents) || ateCents <= 0 || !(pctAcima > 0) || !pctCdiOk(pctAcima)) throw new Error('Faixa do rendimento: diga até quanto e quanto rende acima (ex.: até 10.000,00, depois 120%).');
  return { ateCents, pctAcima };
}
const faixaCdiOk = f => f == null || (typeof f === 'object' && Number.isInteger(f.ateCents) && f.ateCents > 0 && f.ateCents <= 1e13 && f.pctAcima > 0 && pctCdiOk(f.pctAcima));

/** 2.8.6.2: o % do CDI que vale pro saldo todo (média pesada entre o pedaço até o teto e o que passa dele). */
export function pctCdiDoSaldo(conta, saldoCents) {
  const pct = Number(conta?.rendeCdiPct) || 0;
  const f = conta?.rendeFaixa;
  if (!(pct > 0) || !f || !(saldoCents > f.ateCents)) return pct;
  return (f.ateCents * pct + (saldoCents - f.ateCents) * f.pctAcima) / saldoCents;
}

/** 2.8.6.2: "130% do CDI até R$ 10.000,00, depois 120%" (pra etiqueta e pra fala). */
export function textoRendeCdi(conta, fmtValor = c => `R$ ${(c / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`) {
  if (!(conta?.rendeCdiPct > 0)) return '';
  const p = v => `${String(v).replace('.', ',')}%`;
  return conta.rendeFaixa ? `${p(conta.rendeCdiPct)} do CDI até ${fmtValor(conta.rendeFaixa.ateCents)}, depois ${p(conta.rendeFaixa.pctAcima)}` : `${p(conta.rendeCdiPct)} do CDI`;
}

// 2.5.9 (JF, 07/12: "deixe separado a parte de contas internacionais: algumas pessoas e empresas possuem conta com dólar
// ou euro"): a conta pode ter moeda. O saldo dela fica na moeda dela (centavos de dólar, de euro…) e fora do total em
// reais; o gasto feito com ela entra no mês em reais (amountCents) e guarda o valor original (moeda + valorMoedaCents).
export const MOEDAS_CONTA = Object.freeze({
  BRL: { nome: 'Real', simbolo: 'R$' }, USD: { nome: 'Dólar', simbolo: 'US$' }, EUR: { nome: 'Euro', simbolo: '€' },
  GBP: { nome: 'Libra', simbolo: '£' }, CAD: { nome: 'Dólar canadense', simbolo: 'C$' }, CHF: { nome: 'Franco suíço', simbolo: 'CHF' },
});
export const moedaDaConta = a => (a && MOEDAS_CONTA[a.moeda] && a.moeda !== 'BRL' ? a.moeda : 'BRL');
/** Conta em reais (o que entra no saldo total, nos pisos e nos alertas em R$). Cartão não é conta. */
export const contaEmReais = a => !!a && a.tipo !== 'cartao' && moedaDaConta(a) === 'BRL';
/** Conta internacional: em outra moeda, nunca cartão. */
export const contaInternacional = a => !!a && a.tipo !== 'cartao' && moedaDaConta(a) !== 'BRL';

/** "US$ 1.234,56" (ou "R$ …" pro real). Centavos inteiros da moeda. */
export function formatMoeda(cents, moeda = 'BRL') {
  if (!MOEDAS_CONTA[moeda] || moeda === 'BRL') return formatBRL(cents);
  const v = Math.abs(Number(cents) || 0) / 100;
  return `${cents < 0 ? '-' : ''}${MOEDAS_CONTA[moeda].simbolo} ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Cotação em reais de 1 unidade da moeda (do resumo do mercado), ou null. */
export function cotacaoDe(moeda, mercado) {
  if (moeda === 'BRL') return 1;
  const v = Number(mercado?.moedas?.[moeda]?.atual);
  return v > 0 ? v : null;
}

export function createAccount({ bank, nickname = '', balanceCents, subtipo = 'corrente', reforcaCartaoId = null, rendeCdiPct = null, paraQuem = '', moeda = 'BRL' }, { now = new Date(), id } = {}) {
  const b = String(bank || '').trim();
  if (!b) throw new Error('Escolha o banco.');
  if (!Number.isInteger(balanceCents)) throw new Error('Saldo inválido.');
  if (!TIPOS_CONTA[subtipo]) throw new Error('Escolha o tipo da conta.');
  // 2.9.9.4: escolheu iFood, Uber, Sem Parar… e deixou "conta corrente"? É saldo dentro do app.
  if (APP_SET.has(b) && subtipo === 'corrente') subtipo = 'app';
  if (!MOEDAS_CONTA[moeda || 'BRL']) throw new Error('Escolha a moeda da conta.');
  const fora = (moeda || 'BRL') !== 'BRL';
  const pct = fora ? null : limparPctCdi(rendeCdiPct); // CDI é coisa do Brasil: conta lá fora não rende "% do CDI"
  if (!pctCdiOk(pct)) throw new Error('O rendimento vai de 1% a 300% do CDI (ex.: 102).');
  return {
    id: id || newId(), bank: b.slice(0, 40), nickname: String(nickname).trim().slice(0, 30), subtipo,
    // cofrinho que aumenta o limite do cartão (PicPay, Inter…): o valor guardado soma no limite desse cartão
    reforcaCartaoId: subtipo === 'cofrinho' && reforcaCartaoId && !fora ? reforcaCartaoId : null,
    rendeCdiPct: pct, paraQuem: String(paraQuem || '').trim().slice(0, 40),
    ...(fora ? { moeda } : {}),
    balanceCents, balanceAt: now.getTime(), createdAt: now.getTime(),
  };
}

/**
 * Editar conta (13/11): apelido, tipo, cartão que o cofrinho reforça, rendimento (% do CDI) e pra quem é o dinheiro.
 * Não mexe no saldo (isso é o "Atualizar saldo"). Devolve uma cópia nova.
 */
export function editarConta(conta, { nickname, subtipo, reforcaCartaoId, rendeCdiPct, rendeFaixa, paraQuem, pisoCents, guardaCompra }, { accounts = [] } = {}) {
  if (!conta || conta.tipo === 'cartao') throw new Error('Isso é um cartão: ele não tem esses campos.');
  const novo = { ...conta };
  if (nickname !== undefined) novo.nickname = String(nickname).trim().slice(0, 30);
  if (subtipo !== undefined) {
    if (!TIPOS_CONTA[subtipo]) throw new Error('Escolha o tipo da conta.');
    novo.subtipo = subtipo;
  }
  if (reforcaCartaoId !== undefined) {
    if (reforcaCartaoId && !accounts.some(a => a.id === reforcaCartaoId && a.tipo === 'cartao')) throw new Error('Não achei esse cartão.');
    novo.reforcaCartaoId = reforcaCartaoId || null;
  }
  if (novo.subtipo !== 'cofrinho' || contaInternacional(novo)) novo.reforcaCartaoId = null; // só cofrinho em reais aumenta limite
  // guardar a cada compra (JF, 16/11, como no Mercado Pago): R$ X saem da conta de origem pro cofrinho a cada compra
  if (guardaCompra !== undefined) novo.guardaCompra = validarGuardaCompra(guardaCompra, novo, accounts);
  if (novo.subtipo !== 'cofrinho') novo.guardaCompra = null; // só cofrinho recebe
  if (rendeCdiPct !== undefined) {
    const pct = limparPctCdi(rendeCdiPct);
    if (!pctCdiOk(pct)) throw new Error('O rendimento vai de 1% a 300% do CDI (ex.: 102).');
    novo.rendeCdiPct = contaInternacional(novo) ? null : pct;
  }
  if (rendeFaixa !== undefined) novo.rendeFaixa = limparFaixaCdi(rendeFaixa); // 2.8.6.2: faixa (Mercado Pago)
  if (!(novo.rendeCdiPct > 0)) novo.rendeFaixa = null; // sem rendimento, sem faixa
  if (!novo.rendeFaixa) delete novo.rendeFaixa;
  if (paraQuem !== undefined) novo.paraQuem = String(paraQuem || '').trim().slice(0, 40);
  if (pisoCents !== undefined) {
    if (pisoCents != null && (!Number.isInteger(pisoCents) || pisoCents < 0)) throw new Error('Piso de segurança inválido.');
    novo.pisoCents = pisoCents || null;
  }
  return novo;
}

/**
 * Piso de segurança (JF, 14/11: "no Banestes meu piso é R$ 2.000; não posso ficar abaixo disso"): o mínimo que a
 * pessoa quer manter na conta. Folga = quanto ainda dá pra gastar dela sem passar do piso. Pura.
 */
/**
 * Atualizou o saldo (JF, 15/11): compara o que o banco mostra com o que o app esperava.
 * Saldo menor que o esperado = provável gasto não anotado; maior = provável entrada não anotada.
 * Diferença menor que R$ 1 é arredondamento e não conta.
 */
export function diferencaDoSaldo(esperadoCents, informadoCents) {
  const diff = informadoCents - esperadoCents;
  if (Math.abs(diff) < 100) return null;
  return diff < 0 ? { tipo: 'saldo_sem_gasto', valorCents: -diff } : { tipo: 'saldo_sem_entrada', valorCents: diff };
}

export function folgaDoPiso(conta, saldoCents) {
  if (!(conta?.pisoCents > 0)) return null;
  const folga = saldoCents - conta.pisoCents;
  return { pisoCents: conta.pisoCents, saldoCents, folgaCents: folga, abaixo: folga < 0, perto: folga >= 0 && folga < Math.max(5000, Math.round(conta.pisoCents * 0.1)) };
}

/**
 * Média de segurança (JF, 14/11): junta os bancos que têm piso (os principais) e compara o que tem neles com a soma dos
 * pisos. Pelo ritmo de gasto do mês nesses bancos, diz em quantos dias a folga acaba. Bancos sem piso ficam fora da
 * conta, mas entram como "de onde dá pra tirar". Pura.
 */
export const SALDO_SAUDAVEL_CENTS = 10000; // R$ 100 (JF, 15/11: "algo saudável seria acima de uns 50/100 conto")

export function resumoPisos(accounts, expenses, incomes, transferencias = [], today = toISODate()) {
  const contas = accounts.filter(a => contaEmReais(a) && !a.paraQuem).map(a => { // 2.5.9: piso é em reais
    const saldoCents = accountBalance(a, expenses, incomes, transferencias);
    return { id: a.id, nome: accountLabel(a), saldoCents, pisoCents: a.pisoCents > 0 ? a.pisoCents : 0,
      // sem piso, o "saudável" é ter pelo menos R$ 100 (JF, 15/11): só o que passa disso é folga pra mexer
      folgaCents: a.pisoCents > 0 ? saldoCents - a.pisoCents : Math.max(0, saldoCents - SALDO_SAUDAVEL_CENTS) };
  });
  const comPiso = contas.filter(c => c.pisoCents > 0);
  if (!comPiso.length) return { contas, comPiso, pisoTotalCents: 0 };
  const pisoTotalCents = comPiso.reduce((t, c) => t + c.pisoCents, 0);
  const saldoTotalCents = comPiso.reduce((t, c) => t + c.saldoCents, 0);
  const folgaTotalCents = saldoTotalCents - pisoTotalCents;
  // ritmo: o que saiu desses bancos no mês (débito, Pix, dinheiro), por dia que já passou
  const ids = new Set(comPiso.map(c => c.id));
  const mes = monthKey(today), dia = Number(today.slice(8, 10));
  const gastoMes = expenses.filter(e => e.month === mes && ids.has(e.accountId) && e.date <= today).reduce((t, e) => t + valorProprio(e), 0);
  const gastoDiaCents = dia > 0 ? Math.round(gastoMes / dia) : 0;
  const diasAteEstourar = folgaTotalCents <= 0 ? 0 : gastoDiaCents > 0 ? Math.floor(folgaTotalCents / gastoDiaCents) : null;
  const status = folgaTotalCents < 0 ? 'estourado' : diasAteEstourar != null && diasAteEstourar <= 7 ? 'perto' : 'ok';
  return { contas, comPiso, pisoTotalCents, saldoTotalCents, folgaTotalCents, gastoDiaCents, diasAteEstourar, status };
}

/**
 * De onde pra onde transferir (JF, 14/11: "ele sugere qual banco tem folga; quem decide é o usuário"). Quem está
 * abaixo do piso recebe; quem tem folga (ou não tem piso) manda, começando pela maior folga. Pura.
 */
export function sugerirTransferencias(contas) {
  const faltam = contas.filter(c => c.pisoCents > 0 && c.folgaCents < 0).map(c => ({ ...c, falta: -c.folgaCents })).sort((a, b) => b.falta - a.falta);
  const sobram = contas.filter(c => c.folgaCents > 0).map(c => ({ ...c, livre: c.folgaCents })).sort((a, b) => b.livre - a.livre);
  const passos = [];
  for (const f of faltam) {
    for (const s of sobram) {
      if (f.falta <= 0) break;
      if (s.livre <= 0) continue;
      const v = Math.min(f.falta, s.livre);
      passos.push({ deId: s.id, de: s.nome, paraId: f.id, para: f.nome, valorCents: v });
      f.falta -= v; s.livre -= v;
    }
  }
  return { passos, aindaFaltaCents: faltam.reduce((t, f) => t + Math.max(0, f.falta), 0) };
}

/**
 * Dividir um valor (ex.: o salário) entre as contas (JF, 14/11): primeiro completa quem está abaixo do piso, depois
 * mostra quanto sobra livre. Não decide pela pessoa: só faz a conta. Pura.
 */
export function dividirEntrePisos(valorCents, contas) {
  const faltas = contas.filter(c => c.pisoCents > 0 && c.saldoCents < c.pisoCents)
    .map(c => ({ id: c.id, nome: c.nome, faltaCents: c.pisoCents - c.saldoCents }))
    .sort((a, b) => b.faltaCents - a.faltaCents);
  let resto = valorCents;
  const passos = [];
  for (const f of faltas) {
    if (resto <= 0) break;
    const v = Math.min(f.faltaCents, resto);
    passos.push({ ...f, valorCents: v, completo: v === f.faltaCents });
    resto -= v;
  }
  return { passos, livreCents: Math.max(0, resto), faltaAindaCents: faltas.reduce((t, f) => t + f.faltaCents, 0) - (valorCents - Math.max(0, resto)) };
}

/** Quanto rende por mês e por ano, estimado: CDI ao ano (ex.: 10,65) × % do CDI (ex.: 102). Juros compostos ao mês. */
export function rendimentoEstimado(saldoCents, rendeCdiPct, cdiAnualPct) {
  if (!(saldoCents > 0) || !(rendeCdiPct > 0) || !(cdiAnualPct > 0)) return null;
  const anual = (cdiAnualPct / 100) * (rendeCdiPct / 100);
  const mensal = Math.pow(1 + anual, 1 / 12) - 1;
  return { mesCents: Math.round(saldoCents * mensal), anoCents: Math.round(saldoCents * anual), taxaAnualPct: Math.round(anual * 10000) / 100 };
}

/**
 * 2.5.8 (achado do Wally, 07/12): o CDI em uso. Contas usava "o mais recente entre o digitado e o do mercado" e a
 * conversa usava "o do mercado primeiro": a mesma pergunta dava dois números. Agora os dois leem daqui.
 */
export function cdiEmUso(perfil, mercado) {
  const manual = Number(perfil?.cdiAnualPct) > 0 ? { valor: Number(perfil.cdiAnualPct), em: Number(perfil.cdiEm) || 0, fonte: 'voce' } : null;
  const doMercado = Number(mercado?.cdi?.valor) > 0 ? { valor: Number(mercado.cdi.valor), em: Date.parse(mercado.atualizadoEm) || 0, fonte: 'mercado' } : null;
  return [manual, doMercado].filter(Boolean).sort((a, b) => b.em - a.em)[0] || null;
}

// 2.5.8 (pedido do André, 19/11): o CDI só rende em dia útil. Feriados nacionais fixos e os que dependem da Páscoa
// (Carnaval segunda e terça, Sexta-feira Santa, Corpus Christi). Feriado de cidade fica de fora (é estimativa).
function pascoaDoAno(a) {
  const b = Math.floor(a / 100), c = a % 100, g = a % 19;
  const h = (19 * g + b - Math.floor(b / 4) - Math.floor((8 * b + 13) / 25) + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * (b % 4) + 2 * i - h - k) % 7;
  const m = Math.floor((g + 11 * h + 22 * l) / 451);
  return new Date(a, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1, 12);
}
const FERIADOS_FIXOS = new Set(['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25']);
const feriadosMoveis = new Map();
function ehFeriado(d) {
  const a = d.getFullYear();
  if (FERIADOS_FIXOS.has(`${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)) return true;
  if (!feriadosMoveis.has(a)) {
    const p = pascoaDoAno(a);
    feriadosMoveis.set(a, new Set([-48, -47, -2, 60].map(n => { const x = new Date(p); x.setDate(x.getDate() + n); return toISODate(x); })));
  }
  return feriadosMoveis.get(a).has(toISODate(d));
}

/** Dias úteis depois do dia `desdeMs` até o dia `ateMs` (os dois em hora local; o próprio dia de partida não conta). */
export function diasUteisEntre(desdeMs, ateMs) {
  const d = new Date(desdeMs); d.setHours(12, 0, 0, 0);
  const fim = new Date(ateMs); fim.setHours(12, 0, 0, 0);
  if (!(fim > d)) return 0;
  let n = 0;
  // trava em ~10 anos: saldo esquecido há muito tempo não trava a tela
  for (let i = 0; i < 3660 && d < fim; i++) {
    d.setDate(d.getDate() + 1);
    const s = d.getDay();
    if (s !== 0 && s !== 6 && !ehFeriado(d)) n++;
  }
  return n;
}

/**
 * 2.5.8 (pedido do André, 19/11; ok do JF): "rendeu uns R$ X desde que você atualizou o saldo". Estimativa pelo CDI,
 * em dia útil, antes do imposto, sobre o menor saldo entre o informado e o de hoje (pra não prometer a mais). O saldo
 * guardado não muda: quem atualiza é a pessoa.
 */
export function rendeuDesde(conta, saldoHojeCents, cdiAnualPct, agoraMs = Date.now()) {
  if (!conta || !(conta.rendeCdiPct > 0) || !(cdiAnualPct > 0) || conta.tipo === 'cartao') return null;
  const base = Math.min(Number(conta.balanceCents) || 0, Number(saldoHojeCents) || 0);
  if (!(base > 0)) return null;
  const dias = diasUteisEntre(conta.balanceAt, agoraMs);
  if (!dias) return null;
  // 2.8.6.2: com faixa (130% até R$ 10 mil, 120% acima), vale a média pro saldo
  const diaria = Math.pow(1 + (cdiAnualPct / 100) * (pctCdiDoSaldo(conta, base) / 100), 1 / 252) - 1;
  const cents = Math.round(base * (Math.pow(1 + diaria, dias) - 1));
  return cents > 0 ? { cents, diasUteis: dias } : null;
}

/**
 * Raio-X do limite do cartão (JF, 13/11: "de onde está vindo esse limite alto?"): o limite do próprio cartão
 * e cada cofrinho que soma nele.
 */
export function raioXCartao(cartao, accounts = [], expenses = [], incomes = [], transferencias = []) {
  const cofrinhos = accounts.filter(a => a.reforcaCartaoId === cartao.id && a.tipo !== 'cartao' && a.subtipo === 'cofrinho')
    .map(a => ({ id: a.id, conta: a, saldoCents: Math.max(0, accountBalance(a, expenses, incomes, transferencias)) }));
  const doCofrinhoCents = cofrinhos.reduce((t, c) => t + c.saldoCents, 0);
  return { limiteCartaoCents: cartao.limiteCents, cofrinhos, doCofrinhoCents, limiteTotalCents: cartao.limiteCents + doCofrinhoCents };
}

/** Saldo em reais aceitando negativo: "-50", "1.200,00". */
export function parseSignedAmount(input) {
  const s = String(input ?? '').trim();
  if (s === '' ) return null;
  if (/^0+([.,]0+)?$/.test(s.replace(/R\$|\s/gi, ''))) return 0;
  const neg = /^-/.test(s.replace(/R\$|\s/gi, ''));
  const v = parseAmount(s.replace('-', ''));
  return v == null ? null : neg ? -v : v;
}

const semAcento = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/**
 * Nome da conta pra mostrar em qualquer lista. Sempre diz o que é (12/11: "C6 Bank" aparecia duas vezes, conta e
 * cartão): "C6 Bank · Cartão", "Banestes · Poupança", "PicPay · Cofrinho · Viagem". Conta corrente sem apelido fica só
 * o banco. Banco "Outro" com apelido mostra só o apelido (06/11).
 */
export function accountLabel(a) {
  const tipo = a.tipo === 'cartao' ? (a.modalidade === 'parcelado' ? 'Crediário' : 'Cartão') : a.subtipo && a.subtipo !== 'corrente' ? TIPOS_CONTA[a.subtipo] : null;
  const apelido = a.nickname && semAcento(a.nickname) !== semAcento(tipo) ? a.nickname : '';
  if (a.bank === 'Outro') return [apelido || 'Outro banco', tipo].filter(Boolean).join(' · ');
  return [a.bank, tipo, apelido].filter(Boolean).join(' · ');
}

const ORDEM_TIPO = { corrente: 0, poupanca: 1, cofrinho: 2, app: 3, cartao: 4 }; // 2.9.9.4: saldo em app antes do cartão
/**
 * Contas agrupadas por banco, em ordem alfabética (12/11): [{ bank, contas }]. Dentro do banco: conta corrente,
 * poupança, cofrinho e cartão. "Carteira (dinheiro vivo)" e "Outro" ficam no fim.
 */
export function agruparPorBanco(accounts) {
  const fim = b => (/dinheiro vivo/i.test(b) ? 1 : b === 'Outro' ? 2 : 0);
  const grupos = new Map();
  for (const a of accounts) {
    if (!grupos.has(a.bank)) grupos.set(a.bank, []);
    grupos.get(a.bank).push(a);
  }
  return [...grupos].map(([bank, contas]) => ({
    bank,
    contas: contas.sort((x, y) => (ORDEM_TIPO[x.tipo === 'cartao' ? 'cartao' : x.subtipo || 'corrente'] - ORDEM_TIPO[y.tipo === 'cartao' ? 'cartao' : y.subtipo || 'corrente'])
      || accountLabel(x).localeCompare(accountLabel(y), 'pt-BR')),
  })).sort((a, b) => fim(a.bank) - fim(b.bank) || a.bank.localeCompare(b.bank, 'pt-BR'));
}

/** Cartão com o reforço dos cofrinhos ligados a ele (o valor guardado aumenta o limite). */
export function comReforco(cartao, accounts = [], expenses = [], incomes = [], transferencias = []) {
  if (!cartao || cartao.tipo !== 'cartao') return cartao;
  const reforcoCents = accounts.filter(a => a.reforcaCartaoId === cartao.id && a.tipo !== 'cartao' && a.subtipo === 'cofrinho')
    .reduce((t, a) => t + Math.max(0, accountBalance(a, expenses, incomes, transferencias)), 0);
  return reforcoCents ? { ...cartao, reforcoCents } : cartao;
}

/**
 * Saldo estimado da conta: o saldo que a pessoa informou + entradas − gastos lançados nessa conta DEPOIS disso.
 * O motor nunca muda o saldo guardado; quem atualiza é a pessoa ("Atualizar saldo").
 */
/**
 * O lançamento aconteceu DEPOIS do saldo informado? (JF, 14/11: "o salário caiu dia 4, anotei dia 14 e o app somou
 * de novo um dinheiro que já estava no saldo"). Vale a DATA do lançamento, não a hora em que foi anotado:
 * data antes do dia do saldo = já está dentro dele; data depois = conta; mesmo dia = vale a ordem em que foi anotado.
 */
/**
 * 2.5.2 (JF, 04/12: "eu já tinha um trocadinho na conta e somou ao salário; esse saldo não é lançamento, ele já
 * existia"): saldo de partida. Diz quanto já estava na conta ANTES do primeiro lançamento que conta no saldo dela
 * (ou de hoje, se não tem nenhum). O saldo informado passa a valer do fim do dia anterior a esse lançamento, então tudo
 * o que já foi anotado continua somando por cima. Não muda nenhum lançamento.
 */
export function saldoDePartida(conta, valorCents, { expenses = [], incomes = [], transferencias = [], today = toISODate(), desde = null } = {}) {
  if (!conta || conta.tipo === 'cartao') throw new Error('Saldo de partida é de conta, não de cartão.');
  if (!Number.isInteger(valorCents)) throw new Error('Quanto já tinha na conta? Ex.: 230,00.');
  const datas = [
    ...[...incomes, ...expenses].filter(x => (x.accountId === conta.id || x.creditaId === conta.id) && depoisDoSaldo(x, conta)), // 3.0.9.1
    ...transferencias.filter(t => !t.agendada && (t.deId === conta.id || t.paraId === conta.id) && depoisDoSaldo(t, conta)),
  ].map(x => x.date).filter(Boolean).concat(desde ? [desde] : []).sort();
  // `desde`: o lançamento que puxou a pergunta (ex.: salário de dia 2 anotado depois do "Começar do zero")
  const inicio = datas[0] || today;
  const [y, m, d] = inicio.split('-').map(Number);
  return { ...conta, balanceCents: valorCents, balanceAt: new Date(y, m - 1, d).getTime() - 1 };
}

/** 2.5.2: a conta está "do zero" (saldo 0 informado) e este é o único lançamento contando nela? Aí vale perguntar o saldo de partida. */
export function pedeSaldoDePartida(conta, item, { expenses = [], incomes = [], transferencias = [] } = {}) {
  if (!conta || conta.tipo === 'cartao' || conta.balanceCents !== 0 || conta.partidaPerguntada || conta.paraQuem) return false;
  // 3.0.9.1: a recarga paga por outra conta (creditaId) também é movimento do cartão de ônibus/app: não pergunta de novo
  const outros = [...incomes, ...expenses].filter(x => (x.accountId === conta.id || x.creditaId === conta.id) && x.id !== item.id && depoisDoSaldo(x, conta)).length
    + transferencias.filter(t => !t.agendada && (t.deId === conta.id || t.paraId === conta.id) && depoisDoSaldo(t, conta)).length;
  return outros === 0;
}

// 2.5.2 (JF, 04/12: "o Inter eu uso como cartão alimentação… o Mercado Pago pra compras do dia a dia no Mercado Livre…
// o C6 é faz tudo… o Banestes é só meu laranja… o PicPay é um coringa"): o papel de cada conta ou cartão.
export const PAPEIS_CONTA = Object.freeze({
  principal: 'Faz tudo (o principal)',
  categoria: 'Pra uma coisa só (ex.: mercado)',
  coringa: 'Coringa (uso no que precisar)',
  passagem: 'De passagem (o dinheiro entra e já sai)',
  reserva: 'Reserva (quase não mexo)',
});

/** Grava (ou tira) o papel. papel '' tira. Na "categoria", diz qual. A nota é livre ("compras do Mercado Livre"). */
export function definirPapel(conta, { papel = '', papelCat = null, papelNota = '' } = {}, { categories = [] } = {}) {
  const novo = { ...conta };
  if (!papel) { delete novo.papel; delete novo.papelCat; } else {
    if (!PAPEIS_CONTA[papel]) throw new Error('Escolha pra que você usa.');
    if (papel === 'categoria' && !categories.some(c => c.id === papelCat)) throw new Error('Pra qual tipo de gasto? Ex.: Mercado.');
    novo.papel = papel;
    if (papel === 'categoria') novo.papelCat = papelCat; else delete novo.papelCat;
  }
  const nota = String(papelNota || '').trim().slice(0, 60);
  if (nota) novo.papelNota = nota; else delete novo.papelNota;
  return novo;
}

/** Papel em poucas palavras: "seu cartão de mercado", "o faz tudo", "o coringa", "de passagem", "a reserva". */
export function textoPapel(conta, categories = []) {
  if (!conta?.papel) return conta?.papelNota || '';
  const cartao = conta.tipo === 'cartao' ? 'cartão' : 'conta';
  const cat = categories.find(c => c.id === conta.papelCat);
  const base = { principal: 'o faz tudo', coringa: 'o coringa', passagem: 'de passagem', reserva: 'a reserva',
    categoria: `${cartao === 'cartão' ? 'seu cartão' : 'sua conta'} de ${(cat?.name || 'uma coisa só').toLowerCase()}` }[conta.papel];
  return conta.papelNota ? `${base} (${conta.papelNota})` : base;
}

/** 2.5.2: a conta/cartão marcado "pra uma coisa só" daquele tipo de gasto (ex.: o cartão de mercado), se houver um só. */
export function contaDoPapel(accounts = [], categoryId) {
  const c = accounts.filter(a => a.papel === 'categoria' && a.papelCat === categoryId && !a.paraQuem);
  return c.length === 1 ? c[0] : null;
}

/**
 * 2.5.2: pra onde vai o gasto de cada conta/cartão nos últimos `dias`. Por conta: total, compras, as categorias
 * (com a fatia de cada uma) e a "loja" que mais aparece na descrição. Só contas com gasto, da que mais gasta pra menos.
 */
export function usoDasContas(accounts = [], expenses = [], today = toISODate(), dias = 60) {
  const ini = toISODate(new Date(new Date(`${today}T12:00:00`).getTime() - dias * 864e5));
  const out = [];
  for (const a of accounts) {
    const g = expenses.filter(e => e.accountId === a.id && e.date >= ini && e.date <= today);
    if (!g.length) continue;
    const total = g.reduce((t, e) => t + valorProprio(e), 0);
    const porCat = new Map();
    for (const e of g) { const c = porCat.get(e.categoryId) || { categoryId: e.categoryId, total: 0, n: 0 }; c.total += valorProprio(e); c.n += 1; porCat.set(e.categoryId, c); }
    const cats = [...porCat.values()].map(c => ({ ...c, pct: Math.round((c.n / g.length) * 100) })).sort((x, y) => y.n - x.n || y.total - x.total);
    const notas = new Map();
    for (const e of g) { const k = String(e.note || '').trim().toLowerCase(); if (k) notas.set(k, (notas.get(k) || 0) + 1); }
    const [lojaK, lojaN] = [...notas.entries()].sort((x, y) => y[1] - x[1])[0] || [];
    const loja = lojaK && lojaN >= 3 && lojaN / g.length >= 0.3 ? g.find(e => String(e.note || '').trim().toLowerCase() === lojaK).note.trim() : null;
    out.push({ id: a.id, total, n: g.length, cats, top: cats[0], loja });
  }
  return out.sort((x, y) => y.total - x.total);
}

/**
 * 2.5.2: o C.A.O.S. percebe o jeito de usar. Conta/cartão sem papel, com 6 compras ou mais nos últimos 60 dias e
 * 60% delas num tipo de gasto só → sugere marcar como "o cartão de X". Cada conta é sugerida uma vez só.
 */
export function sugestaoDePapel(accounts = [], expenses = [], today = toISODate(), jaOferecidas = []) {
  for (const u of usoDasContas(accounts, expenses, today)) {
    const a = accounts.find(x => x.id === u.id);
    if (!a || a.papel || jaOferecidas.includes(a.id) || u.n < 6 || u.top.pct < 60 || u.top.categoryId === 'outros') continue;
    return { accountId: a.id, categoryId: u.top.categoryId, pct: u.top.pct, n: u.n, total: u.total };
  }
  return null;
}

export function depoisDoSaldo(item, account) {
  const diaSaldo = toISODate(new Date(account.balanceAt));
  if (!item.date || item.date === diaSaldo) return (item.createdAt || 0) > account.balanceAt;
  return item.date > diaSaldo;
}

/**
 * 3.5.1 (JF, 08/12, print do Mercado Pago "Gastos de dezembro": "a gente pode fazer igual: o total que você gastou
 * naquele banco"): os gastos do mês nas contas e cartões de um banco, por categoria (a maior primeiro). Pura.
 */
export function gastosDoBanco(contaIds = [], expenses = [], month) {
  const ids = new Set(contaIds);
  const por = new Map();
  let total = 0;
  for (const e of expenses) {
    if (!ids.has(e.accountId) || (e.month || monthKey(e.date)) !== month) continue;
    total += e.amountCents;
    por.set(e.categoryId, (por.get(e.categoryId) || 0) + e.amountCents);
  }
  const categorias = [...por].map(([categoryId, cents]) => ({ categoryId, cents, pct: total ? Math.round((cents / total) * 100) : 0 }))
    .sort((a, b) => b.cents - a.cents);
  return { totalCents: total, categorias };
}

export function accountBalance(account, expenses, incomes, transferencias = []) {
  let v = account.balanceCents;
  // 2.5.9: na conta em outra moeda, vale o valor original do lançamento (o amountCents é o equivalente em reais)
  const moeda = moedaDaConta(account);
  const doLanc = x => (moeda !== 'BRL' && x.moeda === moeda && Number.isInteger(x.valorMoedaCents) ? x.valorMoedaCents : x.amountCents);
  // transferência entre contas (13/11, repaginada): sai de uma e entra na outra; não é gasto nem entrada
  for (const t of transferencias) {
    if (t.agendada || !depoisDoSaldo(t, account)) continue; // 3.5.0: agendada ainda não saiu
    if (t.deId === account.id) v -= t.amountCents;
    // 2.5.9: entre moedas diferentes, chega o valor convertido (recebidoCents, na moeda de quem recebe)
    if (t.paraId === account.id) v += Number.isInteger(t.recebidoCents) ? t.recebidoCents : t.amountCents;
  }
  for (const i of incomes) if (i.accountId === account.id && depoisDoSaldo(i, account)) v += doLanc(i);
  for (const e of expenses) {
    if (e.accountId === account.id && depoisDoSaldo(e, account)) v -= doLanc(e);
    // 3.0.9.1: a recarga paga por outra conta entra no saldo do app/cartão de ônibus
    if (e.creditaId === account.id && e.accountId !== account.id && depoisDoSaldo(e, account)) v += e.amountCents;
    // 2.9.9.1: o reembolso voltou pra conta da compra (no dia do estorno)
    if (e.estorno && contaDoEstorno(e) === account.id && depoisDoSaldo({ date: e.estorno.data, createdAt: Infinity }, account)) v += e.estorno.valorCents; // 2.9.9.5: ou na conta escolhida
    // parte da rachadinha recebida depois do saldo informado: o dinheiro caiu na conta escolhida (ou na do gasto)
    if (Array.isArray(e.racha)) {
      for (const p of e.racha) {
        if (p.recebidoEm && p.recebidoEm > account.balanceAt && (p.contaId || e.accountId) === account.id) v += p.valorCents;
      }
    }
  }
  return v;
}

export function totalBalance(accounts, expenses, incomes, transferencias = []) {
  // cartão de crédito não é dinheiro guardado, e dinheiro guardado pra outra pessoa não é seu: ficam fora do total
  // 2.5.9: conta em dólar ou euro fica separada (não dá pra somar US$ com R$): ela tem o seu próprio resumo
  return accounts.filter(a => contaEmReais(a) && !a.paraQuem).reduce((s, a) => s + accountBalance(a, expenses, incomes, transferencias), 0);
}

/**
 * 2.6.1 (JF, 07/12, visto no PicPay: "distribuição dos saldos"): onde está o seu dinheiro, por banco, com a porcentagem
 * de cada um. Só o que é seu, em reais e com saldo positivo (conta no vermelho e cartão não são dinheiro guardado). Pura.
 */
export function distribuicaoDosSaldos(accounts = [], expenses = [], incomes = [], transferencias = []) {
  const porBanco = new Map();
  for (const a of accounts) {
    if (!contaEmReais(a) || a.paraQuem) continue;
    const saldo = accountBalance(a, expenses, incomes, transferencias);
    if (saldo <= 0) continue;
    const nome = a.bank === 'Outro' ? (a.nickname || 'Outro') : a.bank;
    const g = porBanco.get(nome) || { bank: a.bank, nome, cents: 0, contas: 0 };
    g.cents += saldo; g.contas += 1;
    porBanco.set(nome, g);
  }
  const totalCents = [...porBanco.values()].reduce((t, g) => t + g.cents, 0);
  const itens = [...porBanco.values()].map(g => ({ ...g, pct: totalCents ? Math.round((g.cents * 1000) / totalCents) / 10 : 0 }))
    .sort((x, y) => y.cents - x.cents || x.nome.localeCompare(y.nome, 'pt-BR'));
  return { totalCents, itens };
}

/**
 * 2.5.9: o resumo das contas internacionais, por moeda, com o equivalente em reais pela cotação do dia (quando tiver).
 * Pura. Não entra no saldo total em reais.
 */
export function resumoInternacional(accounts, expenses = [], incomes = [], transferencias = [], mercado = null) {
  const contas = accounts.filter(a => contaInternacional(a) && !a.paraQuem)
    .map(a => ({ conta: a, moeda: moedaDaConta(a), saldoCents: accountBalance(a, expenses, incomes, transferencias) }));
  const porMoeda = {};
  for (const c of contas) porMoeda[c.moeda] = (porMoeda[c.moeda] || 0) + c.saldoCents;
  const moedas = Object.entries(porMoeda).map(([moeda, cents]) => {
    const cot = cotacaoDe(moeda, mercado);
    return { moeda, cents, cotacao: cot, emReaisCents: cot ? Math.round(cents * cot) : null };
  });
  const semCotacao = moedas.some(m => m.emReaisCents == null);
  return { contas, moedas, emReaisCents: semCotacao ? null : moedas.reduce((t, m) => t + m.emReaisCents, 0), semCotacao };
}

/** Transferência entre contas suas (corrente → poupança, cofrinho…). Não conta como gasto nem como entrada. */
/**
 * 2.3.6.2 (ideia de 17/11): mudou a data do gasto, o que foi "guardado a cada compra" por causa dele (autoDe) vai junto.
 * Devolve a lista nova (ou a mesma, se nada mudou). Não grava nada.
 */
/** 3.5.0: chegou o dia da transferência agendada? Ela passa a valer (sai o `agendada`). Devolve a mesma lista se nada mudou. */
// A recorrente (JF, 08/12: "se está agendado, possivelmente é recorrente"): quando uma vale, nasce a do mês seguinte
// (sempre uma só agendada pra frente; cancelar ela para a repetição).
export function efetivarAgendadas(transferencias = [], today = toISODate(), { now = new Date() } = {}) {
  if (!transferencias.some(t => t.agendada && t.date <= today)) return transferencias;
  const fora = [];
  for (const t of transferencias) {
    if (!(t.agendada && t.date <= today)) { fora.push(t); continue; }
    let atual = t;
    for (let k = 0; k < 36 && atual.agendada && atual.date <= today; k++) {
      const { agendada, repete, dia, ...feita } = atual;
      fora.push(feita);
      if (repete !== 'mensal') { atual = null; break; }
      const [y, m] = atual.date.split('-').map(Number);
      const ny = m === 12 ? y + 1 : y, nm = m === 12 ? 1 : m + 1;
      const ultimo = new Date(ny, nm, 0).getDate();
      const prox = `${ny}-${String(nm).padStart(2, '0')}-${String(Math.min(dia || Number(atual.date.slice(8, 10)), ultimo)).padStart(2, '0')}`;
      atual = { ...feita, id: newId(), date: prox, month: monthKey(prox), createdAt: now.getTime(), agendada: true, repete: 'mensal', dia };
    }
    if (atual && atual.agendada) fora.push(atual);
  }
  return fora;
}

export function transferenciasNaDataDoGasto(transferencias, gastoId, date) {
  if (!transferencias.some(t => t.autoDe === gastoId && t.date !== date)) return transferencias;
  return transferencias.map(t => (t.autoDe === gastoId ? { ...t, date, month: monthKey(date) } : t));
}

export function createTransferencia({ deId, paraId, amountCents, date, note = '', recebidoCents = null, repete = null }, { accounts = [], now = new Date(), id } = {}) {
  if (!deId || !paraId) throw new Error('Escolha de qual conta sai e pra qual vai.');
  if (deId === paraId) throw new Error('A conta de origem e a de destino precisam ser diferentes.');
  if (!Number.isInteger(amountCents) || amountCents <= 0) throw new Error('Valor inválido.');
  if (amountCents > 100_000_000_00) throw new Error('Valor alto demais. Confere aí.');
  for (const c of [deId, paraId]) {
    const a = accounts.find(x => x.id === c);
    if (!a || a.tipo === 'cartao') throw new Error('Transferência é só entre contas (cartão de crédito não entra).');
    // dinheiro guardado pra outra pessoa (achado do GPT, 13/11): mexer nele pelo app faria ele "virar seu" no saldo
    if (a.paraQuem) throw new Error(`Essa conta guarda dinheiro de ${a.paraQuem}: atualize o saldo dela direto, sem transferir.`);
  }
  const day = date || toISODate(now);
  if (!isValidISODate(day)) throw new Error('Data inválida.');
  // 2.5.9: real → dólar (remessa, Wise, Nomad…): sai em reais e chega em dólar. Quanto chegou a pessoa informa (o banco
  // já tirou IOF, spread e tarifa); a conta não chuta.
  const de = accounts.find(x => x.id === deId), para = accounts.find(x => x.id === paraId);
  const trocaMoeda = moedaDaConta(de) !== moedaDaConta(para);
  if (trocaMoeda && !(Number.isInteger(recebidoCents) && recebidoCents > 0 && recebidoCents <= 100_000_000_00)) {
    throw new Error(`Quanto chegou em ${MOEDAS_CONTA[moedaDaConta(para)].nome.toLowerCase()}? Confira no app do banco e me diga.`);
  }
  // 3.5.0 (JF, 08/12, Pix agendado no Mercado Pago): data no futuro = transferência agendada; só mexe nos saldos no dia
  const agendada = day > toISODate(now);
  return { id: id || newId(), deId, paraId, amountCents, ...(trocaMoeda ? { recebidoCents } : {}), date: day, month: monthKey(day), note: String(note).trim().slice(0, 120), createdAt: now.getTime(), ...(agendada ? { agendada: true } : {}), ...(agendada && repete === 'mensal' ? { repete: 'mensal', dia: Number(day.slice(8, 10)) } : {}) };
}

// ---------- Gráficos (13/11, ideia do AI Studio): dados prontos, o desenho é do app ----------

/** Gastos e entradas dos últimos `n` meses até `month` (o mais antigo primeiro). */
export function serieMensal(expenses, incomes, month, n = 6) {
  return Array.from({ length: n }, (_, i) => {
    const m = shiftMonth(month, i - n + 1);
    return { month: m, gastosCents: spentIn(expenses, m), entradasCents: incomeIn(incomes, m) };
  });
}

/** Gasto de cada dia do mês (sua parte, sem a dos amigos), pro calendário de calor. */
export function gastoPorDia(expenses, month) {
  const dias = Array(daysInMonth(month)).fill(0);
  for (const e of expenses) if (e.month === month) dias[Number(e.date.slice(8, 10)) - 1] += valorProprio(e);
  return dias;
}

export function incomeIn(incomes, month, sourceId) {
  let t = 0;
  for (const i of incomes) if (i.month === month && (sourceId === undefined || i.sourceId === sourceId)) t += i.amountCents;
  return t;
}

export function daysInMonth(key) {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

/** Período por nome: hoje, ontem, semana (últimos 7 dias), mes, mes_passado, ano. Datas ISO, inclusivas. */
export function periodRange(name, today = toISODate()) {
  const [y, m, d] = today.split('-').map(Number);
  const iso = dt => toISODate(dt);
  if (/^mes:\d{1,2}$/.test(name || '')) {
    // 4.1.1 (JF, 19/12: "quanto gastei em novembro?"): mês pelo nome; mês que ainda não chegou é do ano passado
    const n = Number(name.slice(4));
    const ano = n > m ? y - 1 : y;
    const k = `${ano}-${String(n).padStart(2, '0')}`;
    if (k === monthKey(today)) return { from: `${k}-01`, to: today, label: 'neste mês', month: k };
    const nomes = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    return { from: `${k}-01`, to: `${k}-${String(daysInMonth(k)).padStart(2, '0')}`, label: `em ${nomes[n - 1]}${ano !== y ? ` de ${ano}` : ''}`, month: k };
  }
  switch (name) {
    case 'hoje': return { from: today, to: today, label: 'hoje' };
    case 'ontem': { const o = iso(new Date(y, m - 1, d - 1)); return { from: o, to: o, label: 'ontem' }; }
    case 'semana': return { from: iso(new Date(y, m - 1, d - 6)), to: today, label: 'nos últimos 7 dias' };
    case 'mes_passado': {
      const k = shiftMonth(monthKey(today), -1);
      return { from: `${k}-01`, to: `${k}-${String(daysInMonth(k)).padStart(2, '0')}`, label: 'no mês passado', month: k };
    }
    case 'ano': return { from: `${y}-01-01`, to: today, label: `em ${y}` };
    default: return { from: `${monthKey(today)}-01`, to: today, label: 'neste mês', month: monthKey(today) };
  }
}

export function sumInRange(list, { from, to }, filter = () => true) {
  let t = 0, n = 0;
  for (const x of list) if (x.date >= from && x.date <= to && filter(x)) { t += valorProprio(x); n++; }
  return { totalCents: t, count: n };
}

/** Previsão do mês no ritmo atual (só faz sentido para o mês corrente). */
export function forecastMonth(expenses, month, today = toISODate(), compromissos = []) {
  const spent = spentIn(expenses, month);
  const total = daysInMonth(month);
  const day = monthKey(today) === month ? Number(today.slice(8, 10)) : total;
  // Conta fixa paga (lançada a partir de um compromisso) não vira "ritmo": no começo do mês, aluguel e contas
  // fariam a média diária parecer enorme (sugestão do Gemini, 06/11). Projeção = fixos + variáveis por dia × dias.
  const fixos = expenses.filter(e => e.month === month && e.compromissoId).reduce((s, e) => s + valorProprio(e), 0);
  // 3.1.4 (JF, 19/12: "lembra que esse mês você comprou aquela geladeira de 2.000 e poucos? tá apertando"): compra
  // grande de uma vez só (R$ 500 ou mais e 5x a mediana dos outros gastos do mês, com pelo menos 3 outros) não vira
  // ritmo: entra uma vez na previsão, senão a geladeira do dia 3 "se repetia" o mês inteiro.
  const doMes = expenses.filter(e => e.month === month && !e.compromissoId);
  const valores = doMes.map(e => valorProprio(e));
  const grandes = doMes.filter((e, i) => {
    const v = valores[i];
    const outros = valores.filter((_, j) => j !== i).sort((a, b) => a - b);
    if (v < 50000 || outros.length < 3 || v < 5 * outros[Math.floor(outros.length / 2)]) return false;
    // o mercado grande de todo mês não é "compra de uma vez": se a categoria já teve gasto parecido (metade ou mais)
    // nos 3 meses anteriores, é rotina e continua no ritmo
    const antes = [1, 2, 3].map(k => shiftMonth(month, -k));
    return !expenses.some(o => antes.includes(o.month) && o.categoryId === doMes[i].categoryId && valorProprio(o) >= v / 2);
  });
  const grandesCents = grandes.reduce((t, e) => t + valorProprio(e), 0);
  const variaveis = spent - fixos - grandesCents;
  const perDay = day > 0 ? variaveis / day : 0;
  // P9 (vistoria do JF, 12/11): conta fixa e assinatura do mês que ainda não caíram (ex.: cobrança no cartão lá pelo
  // dia 20) já entram na previsão, em vez de aparecerem de surpresa no fim do mês. Só no mês atual.
  const pendentesCents = monthKey(today) === month
    ? situacaoCompromissos(compromissos, expenses, today).filter(c => c.noMes && c.status !== 'pago' && !c.pagaQuem).reduce((t, c) => t + (c.restoMesCents ?? c.faltaCents), 0) // 2.8.6 (3.0.4: semanal soma o resto do mês): o que outra pessoa paga não sai do seu bolso
    : 0;
  return { spentCents: spent, fixosCents: fixos, pendentesCents, perDayCents: Math.round(perDay), grandes, grandesCents,
    projectedCents: Math.round(fixos + grandesCents + perDay * total) + pendentesCents, day, daysTotal: total };
}

const SEVERITY = { alta: 3, media: 2, baixa: 1 };

/**
 * Alertas do momento (o "radar" do C.A.O.S.). Só leitura: devolve uma lista ordenada por gravidade.
 * Cada alerta tem type, severity e os números que o narrador precisa para falar.
 */
/**
 * 3.4.7 (JF, 08/12: "olhando suas entradas e gastos, percebi que tem umas que você não disse em qual banco"):
 * lançamentos dos últimos `dias` dias sem conta nem cartão. Gasto em dinheiro não entra (dinheiro não tem banco).
 * Só conta quem já tem conta cadastrada (sem conta nenhuma, não tem o que escolher). Mais novos primeiro.
 */
export function lancamentosSemConta({ expenses = [], incomes = [], accounts = [] }, today = toISODate(), dias = 60) {
  if (!accounts.some(a => a.tipo !== 'cartao')) return [];
  const desde = toISODate(new Date(new Date(`${today}T12:00:00`).getTime() - dias * 86_400_000));
  const ok = x => !x.accountId && x.date >= desde && x.date <= today;
  return [
    ...expenses.filter(x => ok(x) && x.forma !== 'dinheiro' && !x.semConta).map(x => ({ kind: 'gasto', x })),
    ...incomes.filter(x => ok(x) && !x.semConta).map(x => ({ kind: 'entrada', x })),
  ].sort((a, b) => String(b.x.date).localeCompare(String(a.x.date)) || (b.x.createdAt || 0) - (a.x.createdAt || 0));
}

export function analyze({ expenses, incomes = [], categories, accounts = [], compromissos = [], transferencias = [], diasSemGasto = [] }, today = toISODate()) {
  const month = monthKey(today);
  const s = summarizeMonth(expenses, categories, month);
  const out = [];

  for (const r of s.rows) {
    if (!r.budgetCents) continue;
    if (r.spentCents > r.budgetCents) {
      out.push({ type: 'categoria_estourada', severity: 'alta', categoryId: r.id, categoryName: r.name,
        spentCents: r.spentCents, budgetCents: r.budgetCents, overCents: r.spentCents - r.budgetCents,
        pct: Math.round(r.ratio * 100) });
    } else if (r.ratio >= ALERT_RATIO) {
      out.push({ type: 'orcamento_80', severity: 'media', categoryId: r.id, categoryName: r.name,
        spentCents: r.spentCents, budgetCents: r.budgetCents, leftCents: r.budgetCents - r.spentCents,
        pct: Math.round(r.ratio * 100) });
    }
  }

  // Ritmo: projeta só o gasto das categorias COM limite contra o orçamento (as sem limite não entram)
  const f = forecastMonth(expenses, month, today);
  const comLimite = new Set(categories.filter(c => c.budgetCents > 0).map(c => c.id));
  const fixosBud = expenses.filter(e => e.month === month && e.compromissoId && comLimite.has(e.categoryId)).reduce((t, e) => t + valorProprio(e), 0);
  const perDayBud = f.day > 0 ? (s.budgetedSpentCents - fixosBud) / f.day : 0;
  const projBud = Math.round(fixosBud + perDayBud * f.daysTotal);
  if (s.budgetTotalCents > 0 && f.day >= 5 && projBud > s.budgetTotalCents && s.budgetedSpentCents <= s.budgetTotalCents) {
    out.push({ type: 'ritmo_alto', severity: 'media', projectedCents: projBud, budgetCents: s.budgetTotalCents,
      perDayCents: Math.round(perDayBud), overCents: projBud - s.budgetTotalCents });
  }

  // Rachadinha: parte de amigo pendente há 3 dias ou mais vira lembrete de cobrança
  const pendentes = aReceber(expenses).itens.filter(x => daysBetween(x.date, today) >= 3);
  if (pendentes.length) {
    const nomes = [...new Set(pendentes.map(x => x.nome))];
    out.push({ type: 'a_receber', severity: 'baixa', count: pendentes.length, totalCents: pendentes.reduce((t, x) => t + x.valorCents, 0),
      quem: juntarNomes(nomes) });
  }

  // 3.4.7 (JF, 08/12): lançamento sem banco vira lembrete (o saldo das contas fica certo quando cada um tem a sua)
  const semConta = lancamentosSemConta({ expenses, incomes, accounts }, today);
  if (semConta.length) out.push({ type: 'sem_conta', severity: 'baixa', count: semConta.length });

  // 3.5.3 (JF, 08/12: "ele só cria o cofrinho, mas deixa ligado o alerta: você não indicou o rendimento dele"): cofrinho
  // sem o "% do CDI" vira lembrete até a pessoa informar (cada banco e cada pessoa tem o seu, então não dá pra chutar)
  for (const a of accounts.filter(c => c.tipo !== 'cartao' && c.subtipo === 'cofrinho' && !c.paraQuem && contaEmReais(c) && !(c.rendeCdiPct > 0))) {
    out.push({ type: 'cofrinho_sem_rende', severity: 'baixa', accountId: a.id, accountName: accountLabel(a), bank: a.bank });
  }

  const inc = incomeIn(incomes, month);
  if (inc > 0 && s.totalCents > inc) {
    out.push({ type: 'mes_negativo', severity: 'alta', incomeCents: inc, totalCents: s.totalCents, overCents: s.totalCents - inc });
  }

  for (const f of accounts.filter(a => a.tipo === 'cartao').map(a => faturaDoCartao(comReforco(a, accounts, expenses, incomes, transferencias), expenses, today))) {
    if (f.pct >= 100) out.push({ type: 'cartao_limite', severity: 'alta', accountId: f.id, accountName: f.nome, pct: f.pct, amountCents: f.usadoCents, leftCents: f.disponivelCents, budgetCents: f.limiteCents });
    else if (f.pct >= 80) out.push({ type: 'cartao_limite', severity: 'media', accountId: f.id, accountName: f.nome, pct: f.pct, amountCents: f.usadoCents, leftCents: f.disponivelCents, budgetCents: f.limiteCents });
    if (f.atrasada) {
      // venceu e ninguém marcou como paga: lembra (pode ter sido paga fora do app; aí é só marcar)
      // 2.6.6: atrasada de um ciclo anterior (o vencimento da fatura fechada ainda não chegou): conta do vencimento de antes
      const venc = f.diasParaVencer < 0 ? f.vencimento : `${shiftMonth(f.vencimento.slice(0, 7), -1)}-${f.vencimento.slice(8)}`;
      const diasAtraso = Math.max(1, daysBetween(venc, today));
      out.push({ type: 'compromisso_atrasado', severity: 'alta', accountId: f.id, nome: `Fatura do ${f.nome}`, valorCents: f.fechadaCents, dia: Number(venc.slice(8)), days: diasAtraso,
        comAtrasoCents: estimativaAtraso(f.fechadaCents, diasAtraso).totalCents });
    } else if (f.fechadaCents > 0 && f.diasParaVencer >= 0 && f.diasParaVencer <= 3) {
      out.push({ type: 'cartao_vence', severity: f.diasParaVencer <= 1 ? 'alta' : 'media', accountId: f.id, accountName: f.nome, amountCents: f.fechadaCents, days: f.diasParaVencer, dia: Number(f.vencimento.slice(8)) });
    }
  }

  for (const a of accounts.filter(contaEmReais)) { // 2.5.9: conta em dólar não vira alerta em R$
    const bal = accountBalance(a, expenses, incomes, transferencias);
    if (bal < 0) out.push({ type: 'conta_negativa', severity: 'alta', accountId: a.id, accountName: accountLabel(a), balanceCents: bal });
    else {
      const p = folgaDoPiso(a, bal);
      if (p?.abaixo) out.push({ type: 'abaixo_do_piso', severity: 'alta', accountId: a.id, accountName: accountLabel(a), balanceCents: bal, pisoCents: p.pisoCents, faltaCents: -p.folgaCents });
      else if (p?.perto) out.push({ type: 'perto_do_piso', severity: 'media', accountId: a.id, accountName: accountLabel(a), balanceCents: bal, pisoCents: p.pisoCents, leftCents: p.folgaCents });
    }
  }

  // média de segurança dos bancos com piso (14/11)
  const rp = resumoPisos(accounts, expenses, incomes, transferencias, today);
  if (rp.comPiso.length >= 2 && rp.status !== 'ok') {
    out.push({ type: rp.status === 'estourado' ? 'piso_geral_estourado' : 'piso_geral_perto', severity: rp.status === 'estourado' ? 'alta' : 'media', balanceCents: rp.saldoTotalCents, pisoCents: rp.pisoTotalCents,
      leftCents: rp.folgaTotalCents, overCents: -rp.folgaTotalCents, days: rp.diasAteEstourar, perDayCents: rp.gastoDiaCents, estourado: rp.status === 'estourado' });
  }

  // saldo saudável (JF, 15/11): conta corrente sem piso com menos de R$ 100 (e não negativa) ganha um aviso leve, num só
  // 2.3.6.6 (JF, 24/11: o aviso aparecia com R$ 10.748,61 nas contas): conta parada em R$ 0 (sem lançamento há 30 dias)
  // não conta, e se as outras contas somam R$ 500 ou mais o dinheiro existe, só está em outro banco: sem aviso
  const mexeu = a => [...expenses, ...incomes].some(l => l.accountId === a.id && daysBetween(l.date, today) >= 0 && daysBetween(l.date, today) <= 30);
  const correntes = accounts.filter(a => contaEmReais(a) && !a.paraQuem && !(a.pisoCents > 0) && (!a.subtipo || a.subtipo === 'corrente'))
    .map(a => ({ a, bal: accountBalance(a, expenses, incomes, transferencias) }));
  const baixas = correntes.filter(x => x.bal >= 0 && x.bal < SALDO_SAUDAVEL_CENTS && (x.bal > 0 || mexeu(x.a)));
  const emOutras = accounts.filter(a => contaEmReais(a) && !a.paraQuem && !baixas.some(x => x.a.id === a.id))
    .reduce((t, a) => t + Math.max(0, accountBalance(a, expenses, incomes, transferencias)), 0);
  if (baixas.length && emOutras < SALDO_SAUDAVEL_CENTS * 5) out.push({ type: 'saldo_baixo', severity: 'baixa', count: baixas.length, accountName: baixas.map(x => accountLabel(x.a)).join(', '),
    balanceCents: baixas.reduce((t, x) => t + x.bal, 0), contas: baixas.map(x => ({ nome: accountLabel(x.a), saldoCents: x.bal })) });

  // orçamento por lugar é opcional (15/11, ideia do Code): o C.A.O.S. só sugere quando uma categoria sem limite pesa
  // 40% ou mais do mês (e o mês já tem pelo menos R$ 100 de gasto)
  if (s.totalCents >= 10000) {
    const pesada = s.rows.filter(r => !r.budgetCents && r.id !== 'outros').sort((a, b) => b.spentCents - a.spentCents)[0];
    const pct = pesada ? Math.round((pesada.spentCents / s.totalCents) * 100) : 0;
    if (pesada && pct >= 40) out.push({ type: 'categoria_pesando', severity: 'baixa', categoryId: pesada.id, categoryName: pesada.name, pct, amountCents: pesada.spentCents });
  }

  const recentDelivery = expenses.filter(e => e.categoryId === 'delivery' && daysBetween(e.date, today) >= 0
    && daysBetween(e.date, today) < DELIVERY_WINDOW_DAYS);
  if (recentDelivery.length >= DELIVERY_REPEAT_COUNT) {
    out.push({ type: 'delivery_repetido', severity: 'baixa', count: recentDelivery.length, days: DELIVERY_WINDOW_DAYS,
      totalCents: recentDelivery.reduce((t, e) => t + valorProprio(e), 0) });
  }

  if (expenses.length > 0) {
    // "hoje não gastei nada" também conta como anotado (Anne, 15/11): ele não acha que você esqueceu
    const last = [...expenses.map(e => e.date), ...diasSemGasto].reduce((mx, d) => (d > mx ? d : mx), '0000-00-00');
    const gap = daysBetween(last, today);
    if (gap >= 3) out.push({ type: 'sem_registro', severity: 'baixa', days: gap });
  }

  for (const c of situacaoCompromissos(compromissos, expenses, today)) {
    // 2.8.6 (JF, 10/12: "vai te lembrar: esse mês tem a psicóloga. Já pagou?"): conta que outra pessoa paga ganha o
    // lembrete dela (sem "lança o gasto", que não saiu do seu bolso). Com dia: perto do vencimento ou depois dele;
    // sem dia fixo: a partir do dia 10.
    if (c.pagaQuem) {
      const hojeN = Number(today.slice(8, 10));
      if (c.noMes && c.status !== 'pago' && (c.diaNoMes != null ? c.diasParaVencer <= 3 : hojeN >= 10)) {
        out.push({ type: 'conta_de_outro', severity: 'baixa', compromissoId: c.id, nome: c.nome, valorCents: c.valorCents, quem: c.pagaQuem, dia: c.diaNoMes, days: c.diasParaVencer });
      }
      continue;
    }
    if (c.status === 'atrasado') {
      // 2.6.5: a parcela do mês passado diz o dia com o mês ("venceu dia 30/11")
      out.push({ type: 'compromisso_atrasado', severity: 'alta', compromissoId: c.id, nome: c.nome, valorCents: c.faltaCents || c.valorCents, dia: c.anterior ? `${c.diaNoMes}/${c.vencimento.slice(5, 7)}` : c.diaNoMes, days: -c.diasParaVencer,
        comAtrasoCents: estimativaAtraso(c.faltaCents || c.valorCents, -c.diasParaVencer).totalCents }); // 2.6.6
    } else if (c.status === 'aberto' && c.diasParaVencer <= 3) {
      out.push({ type: 'compromisso_vence', severity: c.diasParaVencer <= 1 ? 'alta' : 'media', compromissoId: c.id, nome: c.nome, valorCents: c.faltaCents || c.valorCents, dia: c.diaNoMes, days: c.diasParaVencer });
    } else if (c.status === 'pendente' && c.tipo === 'plano') {
      out.push({ type: 'plano_do_mes', severity: 'baixa', compromissoId: c.id, nome: c.nome, valorCents: c.valorCents });
    }
  }

  // "Confere seu banco": saldo informado há 7 dias ou mais (eu não consigo ver o banco, só lembrar)
  // 2.1.5 (JF, 16/11: "ou seja, conferir os saldos dos meus bancos kkkk"): cartão fica fora (não tem saldo pra
  // conferir) e, com mais de 2 contas, vai o nome dos bancos, não a lista de toda conta e cofrinho
  const velha = accounts.filter(a => a.tipo !== 'cartao' && (Date.parse(`${today}T12:00:00`) - a.balanceAt) / 86_400_000 >= 7);
  if (velha.length) {
    const dias = Math.floor(Math.max(...velha.map(a => (Date.parse(`${today}T12:00:00`) - a.balanceAt) / 86_400_000)));
    const bancos = [...new Set(velha.map(a => a.bank))];
    const lista = xs => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}` : xs[0]);
    const nome = velha.length <= 2 ? lista(velha.map(accountLabel))
      : bancos.length === 1 ? `todas as contas do ${bancos[0]}` : `${velha.length} contas (${lista(bancos)})`;
    out.push({ type: 'confira_banco', severity: 'baixa', accountName: nome, count: velha.length, days: dias });
  }

  // Auditor de assinaturas (P9, 12/11): na primeira semana do mês, pergunta se UMA assinatura ainda vale a pena
  // (vai revezando mês a mês). Só pergunta: quem decide cancelar é a pessoa.
  const assinaturas = compromissos.filter(c => c.ativo && c.tipo === 'assinatura').sort((a, b) => b.valorCents - a.valorCents);
  if (assinaturas.length && Number(today.slice(8, 10)) <= 7) {
    const c = assinaturas[Number(month.slice(5, 7)) % assinaturas.length];
    out.push({ type: 'auditor_assinatura', severity: 'baixa', compromissoId: c.id, nome: c.nome, valorCents: c.valorCents,
      anoCents: c.cadaSemanas ? Math.round((c.valorCents * 52) / c.cadaSemanas) : Math.round((c.valorCents * 12) / (c.cadaMeses || 1)) }); // 3.0.4
  }

  return out.sort((a, b) => SEVERITY[b.severity] - SEVERITY[a.severity]);
}

/** Categorias ordenadas pelo gasto num intervalo. */
export function topCategories(expenses, categories, range) {
  return categories
    .map(c => ({ ...c, ...sumInRange(expenses, range, e => e.categoryId === c.id) }))
    .filter(c => c.totalCents > 0)
    .sort((a, b) => b.totalCents - a.totalCents);
}

export { daysBetween };

// ======================================================================
// Compromissos (contas fixas, faturas, assinaturas, planos a cada N meses),
// planos do mês e o "C.A.O.S. aprende categorias" (05/11/2026)
// ======================================================================

export const TIPOS_COMPROMISSO = Object.freeze({
  conta: 'Conta fixa', fatura: 'Fatura de cartão', assinatura: 'Assinatura', plano: 'Plano que se repete',
});

/** Meses entre duas chaves "YYYY-MM" (b − a). */
export function monthsBetween(a, b) {
  const [ya, ma] = a.split('-').map(Number);
  const [yb, mb] = b.split('-').map(Number);
  return (yb - ya) * 12 + (mb - ma);
}

/**
 * Compromisso: algo que se repete. `inicioMes` é o primeiro mês em que acontece; depois, a cada `cadaMeses`.
 * Ex. do JF: comida japonesa a cada 2 meses; comeram em outubro → inicioMes = dezembro (próxima vez), cadaMeses = 2.
 * `dia` = dia do vencimento (1–31), opcional pra planos.
 */
export function createCompromisso({ nome, valorCents = 0, tipo = 'conta', categoryId = 'contas', dia = null, cadaMeses = 1, inicioMes, accountId = null, vezes = null, pagaQuem = '', cadaSemanas = null, inicioData = null },
  { now = new Date(), id, categories } = {}) {
  // 3.0.4 (ideia do AI Studio + reserva por frequência do Mercado Pago, JF 16/12: "pode fazer tudo hoje"): conta que
  // repete toda semana (diarista, feira, mesada) ou a cada 15 dias. Guarda o 1º dia (`inicioData`); o dia da semana sai
  // dele. Não tem `dia` do mês nem `vezes`.
  if (cadaSemanas != null) {
    const sem = Number(cadaSemanas);
    if (sem !== 1 && sem !== 2) throw new Error('Repetição inválida.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(inicioData || '')) throw new Error('Qual o dia da primeira vez?');
    const n0 = String(nome || '').trim();
    if (!n0) throw new Error('Dá um nome pro compromisso.');
    if (!TIPOS_COMPROMISSO[tipo]) throw new Error('Tipo inválido.');
    if (!Number.isInteger(valorCents) || valorCents < 0) throw new Error('Valor inválido.');
    if (categories && !categories.some(c => c.id === categoryId)) throw new Error('Escolha uma categoria.');
    const pq0 = String(pagaQuem || '').trim().slice(0, 30);
    return {
      id: id || newId(), nome: n0.slice(0, 60), valorCents, tipo, categoryId, dia: null, cadaMeses: 1, inicioMes: inicioData.slice(0, 7),
      cadaSemanas: sem, inicioData, accountId: accountId || null, ativo: true, createdAt: now.getTime(), ...(pq0 ? { pagaQuem: pq0 } : {}),
    };
  }
  const n = String(nome || '').trim();
  if (!n) throw new Error('Dá um nome pro compromisso.');
  if (!TIPOS_COMPROMISSO[tipo]) throw new Error('Tipo inválido.');
  if (!Number.isInteger(valorCents) || valorCents < 0) throw new Error('Valor inválido.');
  if (categories && !categories.some(c => c.id === categoryId)) throw new Error('Escolha uma categoria.');
  const d = dia == null || dia === '' ? null : Number(dia);
  if (d != null && !(Number.isInteger(d) && d >= 1 && d <= 31)) throw new Error('Dia do vencimento entre 1 e 31.');
  // 2.8.6 (JF, 10/12: "psicóloga, R$ 800 por mês, não tem dia fixo, quem paga são meus pais"): conta que é sua mas outra
  // pessoa paga. Não sai do seu dinheiro (fica fora da sobra e da previsão), mas o C.A.O.S. acompanha e lembra; pode
  // não ter dia fixo.
  const pq = String(pagaQuem || '').trim().slice(0, 30);
  if (tipo !== 'plano' && d == null && !pq) throw new Error('Qual o dia do vencimento?');
  const cada = Number(cadaMeses);
  if (!(Number.isInteger(cada) && cada >= 1 && cada <= 24)) throw new Error('Repetição inválida.');
  const inicio = inicioMes || monthKey(toISODate(now));
  if (!/^\d{4}-\d{2}$/.test(inicio)) throw new Error('Mês inválido.');
  // 2.3.6.12 (JF, a geladeira no Mercado Parcelado: "vai que eu esqueça que a 1ª parcela vence dia 30"): parcelado fora
  // do cartão (carnê, crediário, parcelado da loja/banco) é uma conta com fim: `vezes` parcelas e acabou
  const v = vezes == null ? null : Number(vezes);
  if (v != null && !(Number.isInteger(v) && v >= 1 && v <= 72)) throw new Error('Número de parcelas inválido.');
  return {
    id: id || newId(), nome: n.slice(0, 60), valorCents, tipo, categoryId, dia: d, cadaMeses: cada, inicioMes: inicio,
    accountId: accountId || null, ativo: true, createdAt: now.getTime(), ...(v != null ? { vezes: v } : {}), ...(pq ? { pagaQuem: pq } : {}),
  };
}

/** 3.0.4: as datas (YYYY-MM-DD) em que um compromisso semanal/quinzenal cai no mês. */
export function datasDaSemanaNoMes(c, month) {
  if (!c.cadaSemanas || !c.inicioData) return [];
  const passo = 7 * c.cadaSemanas;
  const ini = `${month}-01`, fim = `${month}-${String(daysInMonth(month)).padStart(2, '0')}`;
  let d = c.inicioData;
  if (d < ini) d = somarDiasISO(d, Math.ceil(daysBetween(d, ini) / passo) * passo);
  const out = [];
  for (; d <= fim; d = somarDiasISO(d, passo)) out.push(d);
  return out;
}

/** 3.0.4: quanto o compromisso pesa no mês (semanal: o valor vezes as semanas em que cai). */
export function valorNoMes(c, month) {
  if (c.cadaSemanas) return c.valorCents * datasDaSemanaNoMes(c, month).length;
  return ocorreNoMes(c, month) ? c.valorCents : 0;
}

export function ocorreNoMes(c, month) {
  if (!c.ativo) return false;
  if (c.cadaSemanas) return datasDaSemanaNoMes(c, month).length > 0; // 3.0.4
  const diff = monthsBetween(c.inicioMes, month);
  // 2.3.6.12: com `vezes`, depois da última parcela ela não volta mais
  if (c.vezes && diff / c.cadaMeses >= c.vezes) return false;
  return diff >= 0 && diff % c.cadaMeses === 0;
}

/** 2.3.6.12: qual parcela (1, 2, 3…) do compromisso cai no mês, ou null. */
export function parcelaDoMes(c, month) {
  if (!c.vezes || !ocorreNoMes(c, month)) return null;
  return monthsBetween(c.inicioMes, month) / c.cadaMeses + 1;
}

/** Próximo mês (a partir de `month`, inclusive) em que o compromisso acontece. */
export function proximaOcorrencia(c, month) {
  const diff = monthsBetween(c.inicioMes, month);
  if (diff <= 0) return c.inicioMes;
  const resto = diff % c.cadaMeses;
  return resto === 0 ? month : shiftMonth(month, c.cadaMeses - resto);
}

/** Dia efetivo no mês (dia 31 em fevereiro vira o último dia). */
export function diaNoMes(c, month) {
  return c.dia == null ? null : Math.min(c.dia, daysInMonth(month));
}

/**
 * 2.6.6 (JF, 07/12: "olha o tanto que você tem que pagar agora por conta dessa multa"): estimativa do que uma conta
 * atrasada já custa. Usa o mínimo comum no Brasil: multa de 2% (teto do Código de Defesa do Consumidor) e juros de mora
 * de 1% ao mês, contados por dia. Com a taxa do contrato (% ao mês), soma também os juros dela no período. Cartão no
 * rotativo costuma cobrar bem mais: aí é "pelo menos". Pura.
 */
export function estimativaAtraso(valorCents, dias, taxaContratoMes = 0) {
  const d = Math.max(0, Math.floor(dias || 0));
  if (!(valorCents > 0) || !d) return { multaCents: 0, moraCents: 0, contratoCents: 0, totalCents: valorCents || 0, dias: d };
  const multaCents = Math.round(valorCents * 0.02);
  const moraCents = Math.round(valorCents * 0.01 * d / 30);
  const contratoCents = taxaContratoMes > 0 ? Math.round(valorCents * (Math.pow(1 + taxaContratoMes / 100, d / 30) - 1)) : 0;
  return { multaCents, moraCents, contratoCents, totalCents: valorCents + multaCents + moraCents + contratoCents, dias: d };
}

/**
 * 2.7.1 (JF, 07/12: "resetei e ele lembrou do salário e do auxílio… vira bagunçado"): ao começar do zero os pagamentos
 * somem, mas a conta fixa que já venceu não pode virar "atrasada". Todo mês que já venceu (até 12 pra trás, e o deste
 * mês se o dia já passou) entra em `quitados`. Pura: devolve cópias só dos que mudaram.
 */
export function quitarVencidos(compromissos, today = toISODate()) {
  const month = monthKey(today);
  const hoje = Number(today.slice(8, 10));
  const mudados = [];
  for (const c of compromissos) {
    // 3.0.4: semanal/quinzenal: tudo até ontem fica pago
    if (c.cadaSemanas) {
      const ontem = somarDiasISO(today, -1);
      if (!c.quitadoAte || c.quitadoAte < ontem) mudados.push({ ...c, quitadoAte: ontem });
      continue;
    }
    if (c.dia == null) continue;
    const q = new Set(c.quitados || []);
    const antes = q.size;
    for (let m = [c.inicioMes || month, shiftMonth(month, -12)].reduce((a, b) => (a > b ? a : b)); m <= month; m = shiftMonth(m, 1)) {
      if (!ocorreNoMes(c, m)) continue;
      if (m === month && !(diaNoMes(c, m) < hoje)) continue;
      q.add(m);
    }
    if (q.size !== antes) mudados.push({ ...c, quitados: [...q].sort() });
  }
  return mudados;
}

/** Situação de cada compromisso no mês: pago (lançamentos ligados cobrem o valor), vence em X dias, atrasado, ou não é deste mês. Pagamento parcial: `parcial` e `faltaCents`. */
export function situacaoCompromissos(compromissos, expenses, today = toISODate()) {
  const month = monthKey(today);
  const hoje = Number(today.slice(8, 10));
  const prevMes = shiftMonth(month, -1);
  const anteriores = [];
  const lista = compromissos.filter(c => c.ativo).map(c => {
    if (c.cadaSemanas) return situacaoSemanal(c, expenses, today, month);
    const noMes = ocorreNoMes(c, month);
    const pagos = expenses.filter(e => e.compromissoId === c.id && e.month === month);
    let pagoCents = pagos.reduce((s, e) => s + e.amountCents, 0);
    // 2.6.5 (JF, 07/12, a geladeira: "a parcela vencia dia 30, hoje é dia 8: pagou? não pagou?"): conta do mês passado
    // sem pagamento não some quando vira o mês: vira um item atrasado à parte. O que for pago depois cobre primeiro a
    // mais antiga, depois a deste mês.
    // 2.6.8 (JF, 07/12: "toda parcela que tá atrasada, toda conta que tá atrasada... tem que ter aviso"): vale pra toda
    // conta com dia (não só parcela) e pra todo mês atrasado, não só o passado. Mês antes de a conta ser anotada no app
    // não conta (a pessoa já vinha pagando por fora), nem mais de 12 meses pra trás; o mês passado sempre conta (como
    // na 2.6.5). Mês marcado "já tinha pago" (`quitados`) também sai.
    if (c.dia != null && !c.pagaQuem) { // 2.8.6: conta que outra pessoa paga não vira "atrasada" de meses atrás
      const criado = c.createdAt ? monthKey(toISODate(new Date(c.createdAt))) : c.inicioMes;
      let m = [c.inicioMes, criado, shiftMonth(month, -12)].reduce((a, b) => (a > b ? a : b));
      if (m > prevMes) m = prevMes;
      const quitados = new Set(c.quitados || []);
      // pagamentos dos meses atrasados (e o que sobrar deles) vão cobrindo do mais antigo pro mais novo
      let sobra = 0;
      for (; m <= prevMes; m = shiftMonth(m, 1)) {
        const pagoM = expenses.filter(e => e.compromissoId === c.id && e.month === m).reduce((t, e) => t + e.amountCents, 0);
        sobra += pagoM;
        if (!ocorreNoMes(c, m) || quitados.has(m)) continue;
        const usa = Math.min(c.valorCents, sobra);
        sobra -= usa;
        const divida = c.valorCents - usa;
        if (divida <= 0) continue;
        const cobre = Math.min(divida, pagoCents);
        pagoCents -= cobre;
        if (divida - cobre <= 0) continue;
        const diaAnt = diaNoMes(c, m);
        const venc = `${m}-${String(diaAnt).padStart(2, '0')}`;
        const n = parcelaDoMes(c, m);
        const base = c.nome.replace(/\s*\(parcelado\)$/, '');
        anteriores.push({
          ...c, anterior: true, mesAnterior: m, vencimento: venc,
          nome: n ? `${base}, parcela ${n}/${c.vezes}` : `${base} de ${MESES_NOME[Number(m.slice(5, 7)) - 1]}`,
          noMes: true, status: 'atrasado', pagoCents: c.valorCents - divida + cobre, faltaCents: divida - cobre, restoMesCents: divida - cobre, parcial: divida - cobre < c.valorCents,
          diaNoMes: diaAnt, diasParaVencer: -daysBetween(venc, today), proximaVez: month,
        });
      }
    }
    const dia = diaNoMes(c, month);
    let status = 'fora';
    // Pago só quando o total lançado cobre o valor (revisão 06/11). Pagou um pedaço: continua aberto, com o que falta.
    // 2.7.1: "Começar do zero" marca como quitado o mês que já tinha vencido (`quitados`), pra não virar atraso falso
    const quitado = (pagos.length > 0 && pagoCents >= c.valorCents) || (c.quitados || []).includes(month);
    if (noMes) status = quitado ? 'pago' : dia == null ? 'pendente' : dia < hoje ? 'atrasado' : 'aberto';
    const faltaCents = noMes && !quitado ? Math.max(0, c.valorCents - pagoCents) : 0;
    return {
      ...c, noMes, status, pagoCents, faltaCents, restoMesCents: faltaCents, parcial: noMes && !quitado && pagoCents > 0, diaNoMes: dia,
      diasParaVencer: noMes && dia != null ? dia - hoje : null,
      proximaVez: proximaOcorrencia(c, noMes && quitado ? shiftMonth(month, 1) : month),
    };
  }).sort((a, b) => (a.noMes === b.noMes ? (a.diaNoMes ?? 99) - (b.diaNoMes ?? 99) : a.noMes ? -1 : 1));
  return [...anteriores.sort((a, b) => a.vencimento.localeCompare(b.vencimento)), ...lista]; // as atrasadas vêm primeiro, da mais antiga
}

/**
 * 3.0.4: situação de um compromisso semanal/quinzenal no mês. O que foi pago no mês cobre as vezes em ordem. `faltaCents`
 * é o que dá pra pagar agora (as vezes atrasadas, ou a próxima), que é o que o "Paguei" sugere; `restoMesCents` é tudo
 * o que ainda falta no mês (entra na previsão e na sobra). Semana de mês passado não vira atrasada (fica simples: quem
 * paga toda semana costuma pagar na hora). `quitadoAte` (Começar do zero) dá como paga toda vez até aquele dia.
 */
function situacaoSemanal(c, expenses, today, month) {
  const datas = datasDaSemanaNoMes(c, month).filter(d => !(c.quitadoAte && d <= c.quitadoAte));
  const pagoCents = expenses.filter(e => e.compromissoId === c.id && e.month === month).reduce((t, e) => t + e.amountCents, 0);
  const totalCents = c.valorCents * datas.length;
  const base = { ...c, noMes: datas.length > 0, pagoCents, vezesNoMes: datas.length, proximaVez: month };
  if (!datas.length) return { ...base, status: c.quitadoAte && datasDaSemanaNoMes(c, month).length ? 'pago' : 'fora', faltaCents: 0, restoMesCents: 0, parcial: false, diaNoMes: null, diasParaVencer: null };
  if (!c.valorCents || pagoCents >= totalCents || (c.quitados || []).includes(month)) return { // "Já foi pago" (de outra pessoa) quita o mês
    ...base, status: 'pago', faltaCents: 0, restoMesCents: 0, parcial: false, diaNoMes: Number(datas[datas.length - 1].slice(8, 10)), diasParaVencer: null };
  const pagas = Math.floor(pagoCents / c.valorCents);
  const proxima = datas[pagas];
  const vencidas = datas.filter(d => d < today).length;
  const atrasado = vencidas > pagas;
  const faltaCents = atrasado ? vencidas * c.valorCents - pagoCents : (pagas + 1) * c.valorCents - pagoCents;
  return { ...base, status: atrasado ? 'atrasado' : 'aberto', faltaCents, restoMesCents: totalCents - pagoCents, parcial: pagoCents % c.valorCents > 0,
    diaNoMes: Number(proxima.slice(8, 10)), vencimento: proxima, diasParaVencer: daysBetween(today, proxima) };
}

/**
 * 3.0.6 (ideia do AI Studio aprovada, JF 16/12): os gastos que a pessoa mais repete (mesma descrição, categoria, forma e
 * conta, 3 vezes ou mais nos últimos `dias`) viram atalhos no ➕ Lançar. O valor fica de fora: cada vez é um (o pão de
 * hoje não custa o de ontem). Conta fixa (`compromissoId`), parcelado, gasto em partes e sem descrição não entram.
 * Os mais repetidos primeiro; no empate, o mais recente.
 */
export function gastosRepetidos(expenses, today = toISODate(), { dias = 60, min = 3, limite = 4 } = {}) {
  const desde = somarDiasISO(today, -dias);
  const grupos = new Map();
  for (const e of expenses) {
    const nota = String(e.note || '').trim();
    if (!nota || e.compromissoId || (e.parcelas || 1) > 1 || e.grupoPagamento || e.date < desde || e.date > today) continue;
    const chave = [nota.toLowerCase(), e.categoryId, e.forma || '', e.accountId || ''].join('|');
    const g = grupos.get(chave);
    if (g) { g.n++; if (e.date > g.ultimo) { g.ultimo = e.date; g.note = nota; } }
    else grupos.set(chave, { note: nota, categoryId: e.categoryId, forma: e.forma || null, accountId: e.accountId || null, n: 1, ultimo: e.date });
  }
  return [...grupos.values()].filter(g => g.n >= min)
    .sort((a, b) => b.n - a.n || b.ultimo.localeCompare(a.ultimo))
    .slice(0, limite);
}

// 3.0.3 (ideia do AI Studio, JF 16/12: "Ações de hoje" no Início): as contas fixas atrasadas, que vencem hoje ou
// amanhã, pra pagar sem ir até o Mês. Conta que outra pessoa paga fica de fora. No máximo `limite`, as atrasadas primeiro.
export function contasPraPagar(compromissos, expenses, today = toISODate(), limite = 4) {
  return situacaoCompromissos(compromissos, expenses, today)
    .filter(c => c.noMes && !c.pagaQuem && c.status !== 'pago' && c.faltaCents > 0
      && (c.status === 'atrasado' || (c.diasParaVencer != null && c.diasParaVencer >= 0 && c.diasParaVencer <= 1)))
    .slice(0, limite)
    .map(c => ({ id: c.id, nome: c.nome, faltaCents: c.faltaCents, quando: c.status === 'atrasado' ? 'atrasada' : c.diasParaVencer === 0 ? 'vence hoje' : 'vence amanhã', anterior: !!c.anterior }));
}

/** Plano do mês: algo que a pessoa planejou comprar/gastar neste mês. */
export function createPlano({ nome, valorCents, categoryId = 'outros', month }, { now = new Date(), id } = {}) {
  const n = String(nome || '').trim();
  if (!n) throw new Error('O que você planejou?');
  if (!Number.isInteger(valorCents) || valorCents <= 0) throw new Error('Quanto vai custar?');
  return { id: id || newId(), nome: n.slice(0, 60), valorCents, categoryId, month: month || monthKey(toISODate(now)), feito: false, createdAt: now.getTime() };
}

/**
 * Análise do mês planejado: entradas, o que já saiu, compromissos e planos que faltam, e a sobra prevista.
 * Se faltar dinheiro, sugere o que adiar (os maiores planos ainda não feitos, até cobrir a diferença).
 */
// 3.1.6.6 (pendência de 25/11, item 5: "proteção é o que não pode atrasar, a cobertura cai"): plano de saúde, odonto,
// seguro e plano funerário. Pelo nome do compromisso (não pela categoria: consulta avulsa também é Saúde).
const PROTECAO = /plano (de )?sa[uú]de|plano odonto|odontoprev|\bseguro|funer[aá]ri|assist[eê]ncia funeral|\bunimed\b|hapvida|notre ?dame|intermedica|\bamil\b|bradesco sa[uú]de|sul ?am[eé]rica|prevent senior|golden cross|porto sa[uú]de|\bcassi\b|\bgeap\b/i;
export const ehProtecao = c => PROTECAO.test(String(c?.nome || ''));
export function analisarPlanejamento({ expenses, incomes = [], categories, compromissos = [], planos = [] }, today = toISODate()) {
  const month = monthKey(today);
  const entradas = incomeIn(incomes, month);
  const gastos = spentIn(expenses, month);
  const sit = situacaoCompromissos(compromissos, expenses, today).filter(c => c.noMes);
  const compPendentes = sit.filter(c => c.status !== 'pago' && !c.pagaQuem); // 2.8.6: conta paga por outra pessoa fica fora da sobra
  const compPendentesCents = compPendentes.reduce((s, c) => s + (c.restoMesCents ?? c.faltaCents), 0); // só o que falta pagar (3.0.4: semanal, o resto do mês)
  const planosMes = planos.filter(p => p.month === month);
  const planosPendentes = planosMes.filter(p => !p.feito);
  const planosPendentesCents = planosPendentes.reduce((s, p) => s + p.valorCents, 0);
  const s = summarizeMonth(expenses, categories, month);
  const base = entradas > 0 ? entradas : s.budgetTotalCents;
  const baseTipo = entradas > 0 ? 'entradas' : s.budgetTotalCents > 0 ? 'orcamento' : null;
  const comprometido = gastos + compPendentesCents + planosPendentesCents;
  const sobraCents = baseTipo ? base - comprometido : null;
  const adiar = [];
  if (sobraCents != null && sobraCents < 0) {
    let falta = -sobraCents;
    for (const p of [...planosPendentes].sort((a, b) => b.valorCents - a.valorCents)) {
      if (falta <= 0) break;
      adiar.push(p);
      falta -= p.valorCents;
    }
  }
  return {
    month, entradasCents: entradas, gastosCents: gastos, baseCents: base, baseTipo,
    compromissos: sit, compPendentesCents, planos: planosMes, planosPendentesCents, comprometidoCents: comprometido,
    sobraCents, adiar, protecao: compPendentes.filter(ehProtecao),
  };
}

/**
 * Aba Entradas do Início (15/11, JF + Anne): quanto entrou no mês e a comparação com o mês passado.
 * Devolve { totalCents, passadoCents, faltaCents (pra igualar o mês passado; 0 se já passou), acimaCents, quantas, aReceberCents }.
 */
export function resumoEntradas(incomes, expenses, month) {
  const doMes = m => incomes.filter(i => (i.month || monthKey(i.date)) === m);
  const totalCents = doMes(month).reduce((t, i) => t + i.amountCents, 0);
  const passadoCents = doMes(shiftMonth(month, -1)).reduce((t, i) => t + i.amountCents, 0);
  return {
    totalCents, passadoCents, quantas: doMes(month).length,
    faltaCents: Math.max(0, passadoCents - totalCents), acimaCents: Math.max(0, totalCents - passadoCents),
    aReceberCents: aReceber(expenses).totalCents,
  };
}

/**
 * "Dá pra gastar R$ X até o dia do salário" (15/11, ideia do Code: um número só, pra quem não entende de finanças).
 * X = a sobra prevista do mês (entradas − o que já saiu − compromissos − planos). O dia do salário é o dia da última
 * entrada de Salário; sem salário anotado, vale até o fim do mês. Devolve null sem entrada no mês.
 */
export function podeGastar(dados, today = toISODate()) {
  const a = analisarPlanejamento(dados, today);
  if (a.baseTipo !== 'entradas' || a.sobraCents == null) return null;
  const { ate, diaSalario } = proximoSalario(dados.incomes, today);
  const dias = Math.max(1, daysBetween(today, ate));
  const sobraCents = a.sobraCents;
  return { sobraCents, ate, diaSalario, dias, porDiaCents: sobraCents > 0 ? Math.floor(sobraCents / dias) : 0 };
}

/**
 * Data do próximo salário: o dia da última entrada de Salário, no mês que vem se já passou. Sem salário anotado, o
 * primeiro dia do mês que vem. (Saiu do podeGastar na 2.6.9 pra o ritmo do crédito usar a mesma data.)
 */
export function proximoSalario(incomes = [], today = toISODate()) {
  const [y, m, d] = today.split('-').map(Number);
  const sal = (incomes || []).filter(i => i.sourceId === 'salario' && i.date <= today).sort((p, q) => q.date.localeCompare(p.date))[0];
  if (!sal) return { ate: toISODate(new Date(y, m, 1)), diaSalario: null };
  const diaSalario = Number(sal.date.slice(8, 10));
  const ultimoDia = (ano, mes) => new Date(ano, mes, 0).getDate(); // mes 1-12
  const naData = (ano, mes) => toISODate(new Date(ano, mes - 1, Math.min(diaSalario, ultimoDia(ano, mes))));
  return { ate: diaSalario > d ? naData(y, m) : naData(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1), diaSalario };
}

/**
 * 2.6.9 (JF, 07/12: "nesse ritmo você vai atingir o limite dos seus cartões antes do próximo salário… aconselho segurar
 * o crédito"): o ritmo das compras no crédito nos últimos 30 dias contra o limite que ainda sobra em todos os cartões.
 * `vaiEstourar`: nesse ritmo, o limite acaba antes do salário (ou do fim do mês, sem salário anotado).
 * `pesado`: o crédito levou 60% ou mais do que saiu em 30 dias, com pelo menos 3 compras e R$ 300 no cartão.
 * Pura. Sem cartão com limite, ou sem compra no crédito, devolve null.
 */
export function ritmoCredito({ accounts = [], expenses = [], incomes = [], transferencias = [] }, today = toISODate()) {
  const cartoes = accounts.filter(a => a.tipo === 'cartao' && a.limiteCents > 0);
  if (!cartoes.length) return null;
  const ids = new Set(cartoes.map(a => a.id));
  const janela = expenses.filter(e => e.date <= today && daysBetween(e.date, today) < 30);
  const noCredito = janela.filter(e => ids.has(e.accountId));
  const creditoCents = noCredito.reduce((t, e) => t + e.amountCents, 0);
  if (!creditoCents) return null;
  const totalCents = janela.reduce((t, e) => t + e.amountCents, 0);
  const disponivelCents = cartoes.reduce((t, c) => t + Math.max(0, faturaDoCartao(comReforco(c, accounts, expenses, incomes, transferencias), expenses, today).disponivelCents), 0);
  const porDiaCents = Math.round(creditoCents / 30);
  const { ate, diaSalario } = proximoSalario(incomes, today);
  const diasAte = Math.max(1, daysBetween(today, ate));
  const diasAteAcabar = porDiaCents > 0 ? Math.floor(disponivelCents / porDiaCents) : null;
  const pct = totalCents > 0 ? Math.round((creditoCents / totalCents) * 100) : 0;
  return {
    creditoCents, totalCents, pct, compras: noCredito.length, disponivelCents, porDiaCents, ate, diaSalario, diasAte, diasAteAcabar,
    vaiEstourar: diasAteAcabar != null && diasAteAcabar < diasAte,
    pesado: pct >= 60 && noCredito.length >= 3 && creditoCents >= 30000,
  };
}

/** "Cabe no mês?" para uma compra de `valorCents`. */
export function cabeNoMes(dados, valorCents, today = toISODate()) {
  const a = analisarPlanejamento(dados, today);
  if (a.sobraCents == null) return { ...a, valorCents, cabe: null, sobraDepois: null };
  return { ...a, valorCents, cabe: a.sobraCents - valorCents >= 0, sobraDepois: a.sobraCents - valorCents };
}

// ---------- C.A.O.S. aprende categorias ----------

const PALAVRAS_VAZIAS = new Set(['de', 'do', 'da', 'dos', 'das', 'no', 'na', 'nos', 'nas', 'em', 'com', 'o', 'a', 'os', 'as',
  'um', 'uma', 'pra', 'para', 'pro', 'e', 'reais', 'real', 'r']);

export function palavrasDe(texto) {
  return String(texto || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .split(/[^a-z0-9]+/).filter(w => w.length >= 2 && !PALAVRAS_VAZIAS.has(w) && !/^\d+$/.test(w));
}

// 2.5.5 (JF, 05/12, às 22h34, comprovante de "Brasa Urbana" na praça): nome que não diz o que é + horário da noite +
// valor de lanche = quase certo que foi comer na rua. "Às 22h não é restaurante de almoço, nem mercado, nem farmácia."
// Só um palpite: a pessoa vê a categoria antes do Confirmar. Nome com cara de outra coisa (posto, loja, auto…) fica de fora.
const NAO_E_COMIDA = /\b(posto|auto|pecas|loja|lojas|magazine|store|shop|shopping|farm\w*|drog\w*|eletr\w*|cel|cell|celular|moda|calcad\w*|otica|pet|vet\w*|hotel|motel|pousada|estaciona\w*|park|uber|99|taxi|cabeleir\w*|barbearia|salao|academia|gym|oficina|borracharia|lava|ferrag\w*|papelaria|banco|pagamento|pagamentos|recarga|telecom|net|tim|vivo|claro|oi)\b/;
/** Palpite de categoria pela hora (comer na rua à noite). Devolve 'restaurante' ou null. Pura. */
export function palpitePelaHora({ nome = '', hora = null, valorCents = 0 } = {}) {
  if (hora == null || !(hora >= 19 || hora < 4)) return null;
  if (!(valorCents > 0 && valorCents <= 10000)) return null; // até R$ 100: valor de lanche, espetinho, cerveja
  const t = String(nome).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (!t.trim() || NAO_E_COMIDA.test(t)) return null;
  return 'restaurante';
}

/**
 * Sugere a categoria pela descrição, com base no que a pessoa já lançou antes.
 * Mesma descrição vale mais; palavra em comum vale menos. Devolve null se não tiver base.
 */
export function sugerirCategoria(texto, expenses) {
  const alvo = palavrasDe(texto);
  if (!alvo.length) return null;
  const chave = alvo.join(' ');
  const votos = {};
  for (const e of expenses) {
    if (!e.note) continue;
    const p = palavrasDe(e.note);
    if (!p.length) continue;
    let peso = 0;
    if (p.join(' ') === chave) peso = 3;
    else if (p.some(w => alvo.includes(w))) peso = 1;
    if (peso) votos[e.categoryId] = (votos[e.categoryId] || 0) + peso;
  }
  const melhor = Object.entries(votos).sort((a, b) => b[1] - a[1])[0];
  if (melhor && melhor[1] >= 1) return { categoryId: melhor[0], votos: melhor[1] };
  // sem histórico (JF, 14/11: "cerveja e casquinha caíram em Outros"): um dicionário básico de palavras
  for (const [cat, palavras] of Object.entries(PALAVRAS_CATEGORIA)) {
    if (alvo.some(w => palavras.includes(w))) return { categoryId: cat, votos: 0 };
  }
  return null;
}

// Palavra comum → categoria (sem acento, minúscula). Só vale quando a pessoa ainda não ensinou outra coisa.
export const PALAVRAS_CATEGORIA = Object.freeze({
  mercado: ['mercado', 'supermercado', 'feira', 'hortifruti', 'acougue', 'padaria', 'pao', 'leite', 'arroz', 'feijao', 'carne', 'frango',
    'cerveja', 'cervejas', 'bebida', 'bebidas', 'refrigerante', 'refri', 'agua', 'fruta', 'frutas', 'verdura', 'ovos', 'cafe'],
  restaurante: ['restaurante', 'almoco', 'jantar', 'lanche', 'lanchonete', 'sorvete', 'casquinha', 'sorveteria', 'acai', 'pastel', 'salgado',
    'coxinha', 'hamburguer', 'pizzaria', 'bar', 'boteco', 'chopp', 'choperia', 'churrascaria', 'cafeteria', 'mcdonalds', 'mcdonald', 'subway', 'bobs'],
  delivery: ['ifood', 'delivery', 'rappi'],
  transporte: ['uber', 'gasolina', 'combustivel', 'onibus', 'metro', 'taxi', 'estacionamento', 'pedagio', 'etanol'],
  saude: ['academia', 'farmacia', 'remedio', 'remedios', 'medico', 'consulta', 'dentista', 'exame', 'drogaria'],
  contas: ['luz', 'energia', 'internet', 'celular', 'telefone', 'gas', 'boleto'],
  moradia: ['aluguel', 'condominio', 'iptu'],
  lazer: ['cinema', 'show', 'festa', 'viagem', 'passeio', 'ingresso'],
  jogos: ['jogo', 'jogos', 'game', 'games', 'robux', 'vbucks', 'diamantes', 'skin', 'skins', 'gemas', 'minecoins', 'steam', 'gowd', 'epic games', 'roblox', 'fortnite', 'valorant', 'psn', 'playstation', 'xbox', 'nintendo', 'passe', 'epic', 'riot', 'garena', 'nuuvem', 'blizzard', 'ubisoft', 'gog', 'minecraft', 'genshin'], // 3.2.6 (JF, 08/12): Epic, Riot, Garena…
  // 2.1.5 (JF, 16/11: Anthropic caiu em Outros): assinatura de IA e de app também é Streaming/assinatura
  streaming: ['netflix', 'spotify', 'disney', 'hbo', 'globoplay', 'deezer', 'youtube', 'anthropic', 'claude', 'chatgpt', 'openai', 'gemini', 'copilot', 'midjourney', 'icloud', 'assinatura', 'prime', 'crunchyroll', 'canva'],
  compras: ['roupa', 'roupas', 'tenis', 'sapato', 'shopping', 'presente', 'shopee', 'shein', 'amazon'],
  educacao: ['faculdade', 'escola', 'curso', 'livro', 'livros', 'apostila', 'material'],
});

// ---------- Backup: validar ANTES de gravar (revisão 06/11) ----------
// Mesmas regras do motor. Se qualquer coisa estiver errada, nada é gravado.

const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const CAT_ID_RE = /^[a-z0-9_-]{1,30}$/;
const MES_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const VALOR_MAX = 100_000_000_00;
const texto = (v, max, min = 0) => typeof v === 'string' && v.trim().length >= min && v.length <= max;
const textoOuNada = (v, max) => v == null || texto(v, max);
const centavos = (v, min) => Number.isInteger(v) && v >= min && v <= VALOR_MAX;
// 2.5.9: lançamento numa conta internacional guarda a moeda e o valor original (os dois juntos, ou nenhum)
const moedaLancOk = l => (l.moeda == null && l.valorMoedaCents == null) || (MOEDAS_CONTA[l.moeda] && l.moeda !== 'BRL' && centavos(l.valorMoedaCents, 1));
const LIMITE_ITENS = 50_000;
// Rachadinha no backup: lista curta de amigos com nome, valor e (opcional) quando pagou; a soma não passa do total.
function rachaOk(e) {
  if (e.racha == null) return true;
  if (!Array.isArray(e.racha) || !e.racha.length || e.racha.length > RACHA_MAX_PESSOAS) return false;
  const ok = e.racha.every(p => p && typeof p === 'object' && ID_RE.test(p.id ?? '') && texto(p.nome, 40, 1)
    && centavos(p.valorCents, 1) && (p.recebidoEm == null || (Number.isFinite(p.recebidoEm) && p.recebidoEm > 0))
    && (p.contaId == null || ID_RE.test(p.contaId)));
  return ok && e.racha.reduce((t, p) => t + p.valorCents, 0) <= e.amountCents;
}

// 3.0 (ideia do AI Studio, JF 16/12: "pode começar pelo lembrete de backup"): quem usa sem conta guarda tudo
// só no aparelho; se limpar o navegador, perde tudo. O Início lembra de fazer backup: 30 dias depois do último, ou,
// pra quem nunca fez, 7 dias depois do primeiro lançamento anotado (pela hora em que foi anotado, não pela data do
// gasto: extrato importado de meses atrás não dispara o aviso no 1º dia). "Agora não" adia 7 dias.
export const BACKUP_DIAS = 30;
export const BACKUP_PRIMEIRO_DIAS = 7;
export const BACKUP_ADIA_DIAS = 7;
const diasEntreISO = (de, ate) => Math.round((Date.parse(`${ate}T12:00:00Z`) - Date.parse(`${de}T12:00:00Z`)) / 86400000);
export function somarDiasISO(dia, n) {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
/**
 * Diz se o Início deve lembrar do backup. `info` = { feito, adiadoAte } (datas YYYY-MM-DD). Devolve null (não lembra)
 * ou { nunca, dias } (dias desde o último backup ou desde o primeiro lançamento).
 */
export function avisoDeBackup({ temConta, info = {}, expenses = [], incomes = [], today = toISODate() } = {}) {
  if (temConta) return null; // com conta, os dados já estão na nuvem
  if (info?.adiadoAte && today < info.adiadoAte) return null;
  if (info?.feito) {
    const dias = diasEntreISO(info.feito, today);
    return dias >= BACKUP_DIAS ? { nunca: false, dias } : null;
  }
  let primeiro = Infinity;
  for (const x of [...expenses, ...incomes]) if (Number.isFinite(x.createdAt) && x.createdAt < primeiro) primeiro = x.createdAt;
  if (!Number.isFinite(primeiro)) return null; // sem nada anotado, nada a perder
  const dias = diasEntreISO(toISODate(new Date(primeiro)), today);
  return dias >= BACKUP_PRIMEIRO_DIAS ? { nunca: true, dias } : null;
}

/**
 * Confere um backup inteiro. Devolve { ok, erros, dados }.
 * `dados` só vem quando ok: listas prontas para gravar (categories, expenses, incomes, accounts, compromissos, planos, perfil).
 */
export function validarBackup(bruto) {
  const erros = [];
  const erro = msg => { if (erros.length < 5) erros.push(msg); };
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto) || bruto.app !== 'carteira-jf') {
    return { ok: false, erros: ['Esse arquivo não parece um backup do C.A.O.S. Finanças.'], dados: null };
  }
  const lista = (nome, obrigatoria) => {
    const v = bruto[nome];
    if (v == null && !obrigatoria) return [];
    if (!Array.isArray(v)) { erro(`A parte "${nome}" do backup está estragada.`); return []; }
    if (v.length > LIMITE_ITENS) { erro(`A parte "${nome}" do backup é grande demais.`); return []; }
    return v;
  };
  const categories = lista('categories', true);
  const expenses = lista('expenses', true);
  const incomes = lista('incomes', false);
  const accounts = lista('accounts', false);
  const compromissos = lista('compromissos', false);
  const planos = lista('planos', false);
  const metas = lista('metas', false);
  const investimentos = lista('investimentos', false);
  const transferencias = lista('transferencias', false);
  const obj = o => o && typeof o === 'object' && !Array.isArray(o);
  const unicos = (itens, nome) => {
    const ids = new Set();
    for (const o of itens) {
      if (ids.has(o.id)) { erro(`Tem ${nome} repetido no backup.`); break; }
      ids.add(o.id);
    }
    return ids;
  };

  if (!categories.length) erro('O backup não tem categorias.');
  categories.forEach((c, i) => {
    if (!obj(c) || !CAT_ID_RE.test(c.id ?? '') || !texto(c.name, 30, 1) || !texto(c.emoji ?? '', 8) || /[<>"'&`]/.test(c.emoji ?? '')
      || !centavos(c.budgetCents ?? 0, 0)) erro(`Categoria ${i + 1} do backup está com dado inválido.`);
  });
  const catIds = unicos(categories.filter(obj), 'categoria');

  accounts.forEach((a, i) => {
    if (!obj(a) || !ID_RE.test(a.id ?? '') || !texto(a.bank, 40, 1) || !textoOuNada(a.nickname, 30)
      || !Number.isInteger(a.balanceCents) || Math.abs(a.balanceCents) > VALOR_MAX
      || !(a.tipo == null || a.tipo === 'cartao')
      || !(a.subtipo == null || TIPOS_CONTA[a.subtipo]) || !(a.reforcaCartaoId == null || ID_RE.test(a.reforcaCartaoId))
      || !pctCdiOk(a.rendeCdiPct) || !faixaCdiOk(a.rendeFaixa) || !textoOuNada(a.paraQuem, 40) || !(a.pisoCents == null || centavos(a.pisoCents, 0))
      || !(a.moeda == null || (MOEDAS_CONTA[a.moeda] && a.tipo !== 'cartao')) // 2.5.9: conta internacional
      || !(a.faturaPagaAte == null || isValidISODate(a.faturaPagaAte))
      || !(a.guardaCompra == null || (obj(a.guardaCompra) && centavos(a.guardaCompra.valorCents, 1) && ID_RE.test(a.guardaCompra.origemId ?? '')
        && (a.guardaCompra.quando == null || QUANDO_GUARDA[a.guardaCompra.quando])))
      || (a.tipo === 'cartao' && (!centavos(a.limiteCents, 1) || !centavos(a.usadoInicialCents ?? 0, 0)
        || ![a.fechamentoDia, a.vencimentoDia].every(d => Number.isInteger(d) && d >= 1 && d <= 31)))) erro(`Conta ${i + 1} do backup está com dado inválido.`);
  });
  const contaIds = unicos(accounts.filter(obj), 'conta');
  // conta removida (achado do GPT, 13/11): o app promete manter os lançamentos dela, então um lançamento que aponta pra
  // uma conta que não existe mais é aceito (só deixa de contar no saldo). O formato do id continua conferido.
  const contaOk = id => id == null || (typeof id === 'string' && ID_RE.test(id));
  // cofrinho que aumenta limite: tem que ser cofrinho e apontar pra um cartão que existe (achado do GPT, 13/11)
  const cartaoIds = new Set(accounts.filter(a => obj(a) && a.tipo === 'cartao').map(a => a.id));
  accounts.forEach((a, i) => {
    if (obj(a) && a.reforcaCartaoId != null && contaIds.has(a.reforcaCartaoId)
      && (a.tipo === 'cartao' || a.subtipo !== 'cofrinho' || !cartaoIds.has(a.reforcaCartaoId))) erro(`Conta ${i + 1} do backup aumenta um limite que não pode (só cofrinho, só de cartão).`);
  });

  compromissos.forEach((c, i) => {
    const dia = c?.dia;
    if (!obj(c) || !ID_RE.test(c.id ?? '') || !texto(c.nome, 60, 1) || !centavos(c.valorCents, 0) || !TIPOS_COMPROMISSO[c.tipo]
      || !catIds.has(c.categoryId) || !(dia == null || (Number.isInteger(dia) && dia >= 1 && dia <= 31))
      || !(Number.isInteger(c.cadaMeses) && c.cadaMeses >= 1 && c.cadaMeses <= 24) || !MES_RE.test(c.inicioMes ?? '')
      || !contaOk(c.accountId) || typeof (c.ativo ?? true) !== 'boolean'
      || !(c.cadaSemanas == null || ((c.cadaSemanas === 1 || c.cadaSemanas === 2) && /^\d{4}-\d{2}-\d{2}$/.test(c.inicioData ?? '')))) erro(`Compromisso ${i + 1} do backup está com dado inválido.`); // 3.0.4
  });
  const compIds = unicos(compromissos.filter(obj), 'compromisso');

  expenses.forEach((e, i) => {
    if (!obj(e) || !ID_RE.test(e.id ?? '') || !centavos(e.amountCents, 1) || !isValidISODate(e.date ?? '') || e.month !== monthKey(e.date)
      || !catIds.has(e.categoryId) || !textoOuNada(e.note, 120) || !contaOk(e.accountId)
      || !(e.compromissoId == null || compIds.has(e.compromissoId)) || !(e.imageId == null || ID_RE.test(e.imageId))
      || !rachaOk(e) || !(e.forma == null || FORMAS_PAGAMENTO[e.forma])
      || !(e.parcelas == null || (Number.isInteger(e.parcelas) && e.parcelas >= 1 && e.parcelas <= 24))
      || !(e.limiteModo == null || MODOS_LIMITE[e.limiteModo]) || !moedaLancOk(e)
      || !(e.grupoPagamento == null || ID_RE.test(e.grupoPagamento)) // 2.9.9.4: pagamento em partes
      || !(e.estorno == null || (obj(e.estorno) && centavos(e.estorno.valorCents, 1) && e.estorno.valorCents <= e.amountCents && isValidISODate(e.estorno.data ?? '') && contaOk(e.estorno.contaId)))) {
      erro(`Gasto ${i + 1} do backup está com dado inválido (valor, data ou categoria).`);
    }
  });
  unicos(expenses.filter(obj), 'gasto');

  incomes.forEach((r, i) => {
    if (!obj(r) || !ID_RE.test(r.id ?? '') || !centavos(r.amountCents, 1) || !isValidISODate(r.date ?? '') || r.month !== monthKey(r.date)
      || !INCOME_SOURCES.some(s => s.id === r.sourceId) || !textoOuNada(r.note, 120) || !contaOk(r.accountId) || !moedaLancOk(r)) {
      erro(`Entrada ${i + 1} do backup está com dado inválido.`);
    }
  });
  unicos(incomes.filter(obj), 'entrada');

  planos.forEach((p, i) => {
    if (!obj(p) || !ID_RE.test(p.id ?? '') || !texto(p.nome, 60, 1) || !centavos(p.valorCents, 1) || !catIds.has(p.categoryId)
      || !MES_RE.test(p.month ?? '') || typeof (p.feito ?? false) !== 'boolean') erro(`Plano ${i + 1} do backup está com dado inválido.`);
  });
  unicos(planos.filter(obj), 'plano');

  metas.forEach((m, i) => {
    if (!obj(m) || !ID_RE.test(m.id ?? '') || !texto(m.nome, 60, 1) || !centavos(m.alvoCents, 1) || !centavos(m.guardadoCents ?? 0, 0)
      || !(m.ate == null || MES_RE.test(m.ate))) erro(`Meta ${i + 1} do backup está com dado inválido.`);
  });
  unicos(metas.filter(obj), 'meta');
  investimentos.forEach((v, i) => {
    if (!obj(v) || !ID_RE.test(v.id ?? '') || !texto(v.nome, 60, 1) || !TIPOS_INVESTIMENTO[v.tipo] || !textoOuNada(v.instituicao, 40)
      || !centavos(v.aplicadoCents, 1) || !centavos(v.atualCents, 0)) erro(`Investimento ${i + 1} do backup está com dado inválido.`);
  });
  unicos(investimentos.filter(obj), 'investimento');
  transferencias.forEach((t, i) => {
    if (!obj(t) || !ID_RE.test(t.id ?? '') || !contaOk(t.deId) || !contaOk(t.paraId) || !t.deId || !t.paraId || t.deId === t.paraId
      || !centavos(t.amountCents, 1) || !isValidISODate(t.date ?? '') || t.month !== monthKey(t.date) || !textoOuNada(t.note, 120)
      || !(t.recebidoCents == null || centavos(t.recebidoCents, 1)) || !(t.agendada == null || t.agendada === true) || !(t.repete == null || t.repete === 'mensal')) erro(`Transferência ${i + 1} do backup está com dado inválido.`);
  });
  unicos(transferencias.filter(obj), 'transferência');

  let perfil = null;
  if (bruto.perfil != null) {
    const p = bruto.perfil;
    if (!obj(p) || !textoOuNada(p.nome, 40) || !textoOuNada(p.apelido, 40) || !['descontraido', 'formal', undefined].includes(p.tratamento)
      || !(p.foco == null || (Array.isArray(p.foco) && p.foco.length <= 10 && p.foco.every(f => texto(f, 40))))
      || !(p.aniversario == null || isValidISODate(p.aniversario))
      || !(p.cdiAnualPct == null || (typeof p.cdiAnualPct === 'number' && p.cdiAnualPct > 0 && p.cdiAnualPct < 100))
      || !(p.cdiEm == null || Number.isFinite(p.cdiEm))
      || !(p.orcamentoDiarioCents == null || centavos(p.orcamentoDiarioCents, 1))
      || !(p.diasSemGasto == null || (Array.isArray(p.diasSemGasto) && p.diasSemGasto.length <= 400 && p.diasSemGasto.every(isValidISODate)))) erro('O perfil do backup está com dado inválido.');
    else perfil = { ...p };
  }

  if (erros.length) return { ok: false, erros, dados: null };
  const copia = l => l.map(o => ({ ...o }));
  return {
    ok: true, erros: [],
    dados: {
      categories: copia(categories), expenses: copia(expenses), incomes: copia(incomes),
      // cofrinho que aumentava um cartão que não existe mais: solta o vínculo
      accounts: copia(accounts).map(a => (a.reforcaCartaoId != null && !contaIds.has(a.reforcaCartaoId) ? { ...a, reforcaCartaoId: null } : a)),
      compromissos: copia(compromissos), planos: copia(planos), metas: copia(metas), investimentos: copia(investimentos), transferencias: copia(transferencias), perfil,
    },
  };
}

// ---------- Aniversário e idade (06/11) ----------

/** Idade completa em anos numa data (YYYY-MM-DD), ou null se não tiver aniversário. */
export function idadeDe(aniversario, today = toISODate()) {
  if (!aniversario || !isValidISODate(aniversario) || aniversario > today) return null;
  const [ya, ma, da] = aniversario.split('-').map(Number);
  const [yt, mt, dt] = today.split('-').map(Number);
  const idade = yt - ya - (mt < ma || (mt === ma && dt < da) ? 1 : 0);
  // 2.8.6.1 (print do André, 10/12: "com a conta não aparece adicionar cartão"): no Android, o calendário da data
  // de nascimento já vem no ano de hoje; quem escolhe só o dia e o mês fica com 0 ano, o app acha que é criança e
  // esconde o cartão. Menos de 5 anos não usa app de dinheiro: é data errada, e a idade fica como "não sei".
  return idade < IDADE_MINIMA ? null : idade;
}

/** 2.8.6.1: abaixo disso a data de nascimento é tratada como engano (ano de hoje no calendário do Android). */
export const IDADE_MINIMA = 5;
/** 2.8.9 (JF, 10/12): acima disso a data também é engano (ano digitado errado). */
export const IDADE_MAXIMA = 110;

/**
 * 2.8.9 (JF, 10/12, depois do André "recém-nascido": "enquanto você não fizer totalmente o cadastro, não se identificar
 * plenamente pra saber como o aplicativo vai se ajustar a você, ele não pode ser acessado"): o cadastro só está completo
 * com apelido e uma data de nascimento de verdade (5 a 110 anos). A senha (conta na nuvem) continua opcional.
 */
export function cadastroCompleto(perfil, today = toISODate()) {
  if (!perfil || perfil.pulou || !String(perfil.apelido || '').trim()) return false;
  const idade = idadeDe(perfil.aniversario, today);
  return idade != null && idade <= IDADE_MAXIMA;
}

/** Faixa do jeito de falar: até 12 · 13 a 17 · 18 a 25 · adulto. */
export function faixaEtaria(idade) {
  if (idade == null) return null;
  // 2.3.3 (JF): 50 a 59 "maduro" (adulto, sério, mas ainda jovial e brincalhão); 60+ "senior" (o app fica mais fácil)
  return idade <= 12 ? 'crianca' : idade <= 17 ? 'adolescente' : idade <= 25 ? 'jovem' : idade <= 49 ? 'adulto' : idade <= 59 ? 'maduro' : 'senior';
}

/** Hoje é aniversário? (29/02 comemora em 28/02 nos anos que não são bissextos) */
export function ehAniversario(aniversario, today = toISODate()) {
  if (!aniversario || !isValidISODate(aniversario)) return false;
  const md = aniversario.slice(5);
  const hoje = today.slice(5);
  if (md === hoje) return true;
  return md === '02-29' && hoje === '02-28' && !isValidISODate(`${today.slice(0, 4)}-02-29`);
}

const MESES_NOMES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** Data de aniversário digitada → "YYYY-MM-DD" ou null. Aceita 05/03/1998, 5-3-98, 1998-03-05, "5 de março de 1998". */
export function lerAniversario(texto, today = toISODate()) {
  const t = String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  let d, m, y;
  let r = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (r) [, y, m, d] = r.map(Number);
  else if ((r = t.match(/(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{2,4})/))) [, d, m, y] = r.map(Number);
  else if ((r = t.match(/(\d{1,2})\s*(?:de\s+)?([a-z]+)\s*(?:de\s+)?(\d{2,4})/))) {
    d = Number(r[1]); m = MESES_NOMES.findIndex(n => n.startsWith(r[2].slice(0, 3))) + 1; y = Number(r[3]);
    if (!m) return null;
  } else return null;
  if (y < 100) {
    const ano = Number(today.slice(0, 4));
    y += 2000;
    if (y > ano) y -= 100;
  }
  const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  if (!isValidISODate(iso) || iso > today || y < Number(today.slice(0, 4)) - IDADE_MAXIMA - 1) return null; // 2.8.9: até 110 anos
  // 2.8.6.1: data que dá menos de 5 anos (ano de hoje, "5/3/25") é engano: pede de novo
  if (idadeDe(iso, today) == null || idadeDe(iso, today) > IDADE_MAXIMA) return null;
  return iso;
}

// ---------- Cartão de crédito (06/11) ----------
// O cartão fica junto das contas (tipo "cartao"): limite, dia de fechamento e de vencimento. O gasto lançado "no
// cartão" (accountId) entra na fatura aberta. O app não acessa o cartão: o que já estava usado a pessoa informa.

/**
 * Recomeçar (JF, 16/11: "zerar os valores dos bancos sem apagar os bancos, pra começar dezembro certinho").
 * Devolve cópias novas: conta com saldo 0 a partir de agora (o que foi lançado antes deixa de contar), cartão com
 * "já usado" 0 a partir de agora. Banco, apelido, tipo, piso, limite e datas do cartão continuam iguais.
 */
export function zerarSaldos(accounts, { now = new Date() } = {}) {
  const em = now.getTime();
  // 2.5.2: recomeçou, a pergunta do saldo de partida volta a valer
  return accounts.map(a => (a.tipo === 'cartao' ? { ...a, usadoInicialCents: 0, balanceAt: em } : { ...a, balanceCents: 0, balanceAt: em, partidaPerguntada: false }));
}

/**
 * 2.4.2 (JF, 04/12: vai recomeçar o mês e precisa pôr o que cada cartão já tem usado): acerta o cartão com o que o app do
 * banco mostra hoje. O "já usado" informado é o total; o que já foi lançado neste cartão é descontado, pra não contar
 * duas vezes. Muda também o limite, se a pessoa disser outro. O motor só devolve o cartão novo; quem grava é a UI.
 */
export function ajustarCartao(cartao, { usadoCents, limiteCents = cartao.limiteCents }, expenses = [], { now = new Date() } = {}) {
  if (!Number.isInteger(usadoCents) || usadoCents < 0) throw new Error('Quanto está usado do limite? Ex.: 431,00.');
  if (!Number.isInteger(limiteCents) || limiteCents <= 0) throw new Error('Qual o limite do cartão?');
  const base = { ...cartao, limiteCents, usadoInicialCents: 0, balanceAt: now.getTime() };
  const lancado = Math.max(0, faturaDoCartao(base, expenses, toISODate(now)).usadoCents);
  return { ...base, usadoInicialCents: Math.max(0, usadoCents - lancado) };
}

// 2.3.6.13 (JF, 25/11: "tem bancos e lojas com mercado parcelado, Shopee, Mercado Livre… na hora de cadastrar também tem
// que ter, com o saldo"): crédito parcelado da loja ou do banco (Mercado Crédito, SParcelado, carnê digital) funciona
// igual ao cartão (limite, vencimento todo mês, parcelas); só muda o nome que aparece
export const MODALIDADES_CREDITO = Object.freeze({ cartao: 'Cartão de crédito', parcelado: 'Crediário / parcelado da loja ou banco' });
export function createCartao({ bank, nickname = '', limiteCents, fechamentoDia, vencimentoDia, usadoCents = 0, modalidade = 'cartao' }, { now = new Date(), id } = {}) {
  const b = String(bank || '').trim();
  if (!b) throw new Error('Escolha o banco do cartão.');
  if (!Number.isInteger(limiteCents) || limiteCents <= 0) throw new Error('Qual o limite do cartão?');
  const f = Number(fechamentoDia);
  const v = Number(vencimentoDia);
  if (!(Number.isInteger(f) && f >= 1 && f <= 31)) throw new Error('Dia de fechamento entre 1 e 31.');
  if (!(Number.isInteger(v) && v >= 1 && v <= 31)) throw new Error('Dia de vencimento entre 1 e 31.');
  if (!Number.isInteger(usadoCents) || usadoCents < 0) throw new Error('Valor já usado inválido.');
  return {
    id: id || newId(), tipo: 'cartao', bank: b.slice(0, 40), nickname: String(nickname).trim().slice(0, 30),
    balanceCents: 0, usadoInicialCents: usadoCents, limiteCents, fechamentoDia: f, vencimentoDia: v,
    balanceAt: now.getTime(), createdAt: now.getTime(), ...(modalidade === 'parcelado' ? { modalidade: 'parcelado' } : {}),
  };
}

/** Data (YYYY-MM-DD) do dia `dia` no mês `month`, ajustando pro último dia (31 em fevereiro = 28/29). */
export function diaDoMes(month, dia) {
  return `${month}-${String(Math.min(dia, daysInMonth(month))).padStart(2, '0')}`;
}

/**
 * Situação do cartão numa data: fatura aberta (compras depois do último fechamento), fatura fechada (a que vai vencer),
 * quanto do limite já foi e quando fecha e vence.
 */
export function faturaDoCartao(cartao, expenses, today = toISODate()) {
  const mes = monthKey(today);
  const fechaEsteMes = diaDoMes(mes, cartao.fechamentoDia);
  const ultimoFech = today > fechaEsteMes ? fechaEsteMes : diaDoMes(shiftMonth(mes, -1), cartao.fechamentoDia);
  const penultFech = diaDoMes(shiftMonth(ultimoFech.slice(0, 7), -1), cartao.fechamentoDia);
  const proxFech = diaDoMes(shiftMonth(ultimoFech.slice(0, 7), 1), cartao.fechamentoDia);
  // vencimento da fatura fechada: o primeiro dia de vencimento depois do fechamento
  const vencNoMes = diaDoMes(ultimoFech.slice(0, 7), cartao.vencimentoDia);
  const vencimento = vencNoMes > ultimoFech ? vencNoMes : diaDoMes(shiftMonth(ultimoFech.slice(0, 7), 1), cartao.vencimentoDia);
  // parcelado (P8): cada parcela cai na fatura do mês dela
  const doCartao = expenses.filter(e => e.accountId === cartao.id)
    .flatMap(e => parcelasDe(e).map(p => ({ date: p.date, amountCents: p.valorCents, modo: e.limiteModo || 'total' })))
    // 2.9.9.1: estorno no cartão vira crédito na fatura do dia em que voltou
    .concat(expenses.filter(e => e.estorno && contaDoEstorno(e) === cartao.id).map(e => ({ date: e.estorno.data, amountCents: -e.estorno.valorCents, modo: 'total' })));
  const soma = (de, ate, lista = doCartao) => lista.filter(e => e.date > de && e.date <= ate).reduce((s, e) => s + e.amountCents, 0);
  const criadoEm = toISODate(new Date(cartao.balanceAt || cartao.createdAt || Date.now()));
  const inicial = cartao.usadoInicialCents || 0;
  // o "já usado" informado entra na fatura do ciclo em que o cartão foi cadastrado
  const abertaCents = soma(ultimoFech, proxFech) + (criadoEm > ultimoFech ? inicial : 0);
  // parcelas das próximas faturas: no modo "total" elas continuam presas no limite
  const futurasCents = soma(proxFech, '9999-12-31');
  const presoFuturoCents = soma(proxFech, '9999-12-31', doCartao.filter(e => e.modo === 'total'));
  // Desde o último "Paguei a fatura", tudo o que já fechou continua devendo, mesmo se passou mais de um fechamento
  // sem marcar (achado do Gemini, 12/11). Sem nenhuma marca, conta só a última fatura fechada (não prende histórico antigo).
  const desde = cartao.faturaPagaAte && cartao.faturaPagaAte < penultFech ? cartao.faturaPagaAte : penultFech;
  const fechadaCents = soma(desde, ultimoFech) + (criadoEm > desde && criadoEm <= ultimoFech ? inicial : 0);
  // Fatura só é paga quando a pessoa marca "Paguei a fatura" (achado do GPT, 12/11): vencer não é pagar.
  // Antes, depois do vencimento a fatura sumia do limite mesmo sem pagamento.
  const pagaJa = !!cartao.faturaPagaAte && cartao.faturaPagaAte >= ultimoFech;
  // atrasada: venceu a última, ou ainda tem fatura de ciclo anterior sem pagar
  const atrasada = !pagaJa && (today > vencimento || desde < penultFech);
  const usadoCents = abertaCents + (pagaJa ? 0 : fechadaCents) + presoFuturoCents;
  const limiteCents = (cartao.limiteCents || 0) + (cartao.reforcoCents || 0);
  return {
    id: cartao.id, nome: accountLabel(cartao), limiteCents, reforcoCents: cartao.reforcoCents || 0, usadoCents, disponivelCents: limiteCents - usadoCents,
    pct: limiteCents ? Math.round((usadoCents / limiteCents) * 100) : 0,
    abertaCents, fechadaCents: pagaJa ? 0 : fechadaCents, atrasada: atrasada && fechadaCents > 0, futurasCents, presoFuturoCents, fechamento: proxFech, ultimoFechamento: ultimoFech, vencimento,
    diasParaFechar: daysBetween(today, proxFech), diasParaVencer: daysBetween(today, vencimento),
  };
}

/**
 * 2.3.5.9 (André, amigo do JF, 19/11: "quanto tá agendado pros meses seguintes"): as próximas faturas, mês a mês, com
 * o que já está parcelado (a fatura aberta fica de fora: ela ainda recebe compras). Só soma; não grava nada.
 */
export function faturasFuturas(cartao, expenses, today = toISODate(), meses = 6) {
  const f = faturaDoCartao(cartao, expenses, today);
  const parcelas = expenses.filter(e => e.accountId === cartao.id).flatMap(e => parcelasDe(e).map(p => ({ date: p.date, v: p.valorCents })));
  const out = [];
  let de = f.fechamento;
  for (let i = 0; i < meses; i++) {
    const ate = diaDoMes(shiftMonth(de.slice(0, 7), 1), cartao.fechamentoDia);
    const valorCents = parcelas.filter(p => p.date > de && p.date <= ate).reduce((s, p) => s + p.v, 0);
    const vNoMes = diaDoMes(ate.slice(0, 7), cartao.vencimentoDia);
    const vencimento = vNoMes > ate ? vNoMes : diaDoMes(shiftMonth(ate.slice(0, 7), 1), cartao.vencimentoDia);
    if (valorCents > 0) out.push({ fechamento: ate, vencimento, mes: vencimento.slice(0, 7), valorCents });
    de = ate;
  }
  return out;
}

/**
 * 2.9.5 (repaginada do AI Studio, fase 3: "Olho no futuro"): o que já está comprometido nos próximos meses, mês a mês.
 * A fatura aberta e as parcelas que vão cair nas faturas dos cartões (pelo mês do vencimento) + contas fixas, assinaturas e planos que se
 * repetem (compromisso "Fatura de cartão" fica fora, senão conta duas vezes; conta que outra pessoa paga também).
 * Com a renda média dos últimos 3 meses (só entrada recebida), diz quanto sobraria livre. Só leitura.
 */
export function olhoNoFuturo({ accounts = [], expenses = [], incomes = [], compromissos = [] } = {}, today = toISODate(), meses = 3) {
  const mes0 = monthKey(today);
  const lista = Array.from({ length: meses }, (_, i) => ({ mes: shiftMonth(mes0, i + 1), parcelasCents: 0, fixosCents: 0, fixos: [] }));
  for (const c of accounts.filter(a => a.tipo === 'cartao')) {
    // a fatura aberta também já está comprometida: entra no mês em que vence
    const fa = faturaDoCartao(c, expenses, today);
    const mFech = fa.fechamento.slice(0, 7);
    const venceAberta = Number(fa.fechamento.slice(8, 10)) < c.vencimentoDia ? mFech : shiftMonth(mFech, 1);
    const ma = lista.find(x => x.mes === venceAberta);
    if (ma && fa.abertaCents > 0) ma.parcelasCents += fa.abertaCents;
    for (const f of faturasFuturas(c, expenses, today, meses + 2)) {
      const m = lista.find(x => x.mes === f.mes);
      if (m) m.parcelasCents += f.valorCents;
    }
  }
  for (const c of compromissos) {
    if (c.pagaQuem || c.tipo === 'fatura') continue;
    for (const m of lista) if (ocorreNoMes(c, m.mes)) { m.fixosCents += valorNoMes(c, m.mes); m.fixos.push(c.nome); } // 3.0.4: semanal pesa toda semana
  }
  const rendas = [1, 2, 3].map(k => shiftMonth(mes0, -k))
    .map(m => incomes.filter(i => (i.month || monthKey(i.date)) === m && !i.prevista).reduce((t, i) => t + i.amountCents, 0))
    .filter(v => v > 0);
  const rendaMediaCents = rendas.length ? Math.round(rendas.reduce((a, b) => a + b, 0) / rendas.length) : null;
  for (const m of lista) {
    m.totalCents = m.parcelasCents + m.fixosCents;
    m.livreCents = rendaMediaCents == null ? null : rendaMediaCents - m.totalCents;
  }
  return { meses: lista, rendaMediaCents, vazio: lista.every(m => !m.totalCents) };
}

// 2.5.9.2 (JF, 07/12): cartão de loja (Amazon, Riachuelo, Americanas, C&A…) e crediário/carnê não são cartão de banco
// 2.7.2: e os cartões de mercado (Sam's Club, Passaí, Pão de Açúcar, Crediffato, Zaffari, Cencosud, Mateuscard…)
const LOJA_CARTAO = /\b(amazon|magalu|magazine luiza|carrefour|atacadao|sam.?s club|passai|assai|pao de acucar|cartao extra|crediffato|muffato|zaffari|cencosud|gbarbosa|mateus|supermercados bh|renner|riachuelo|shopee|sparcelado|c ?& ?a|cea|havan|pernambucanas|americanas|submarino|casas bahia|mercado livre|mercado credito|marisa|leader|hering|centauro|netshoes|lojas? |carne|crediario|pagaleve|koin)/;
export function cartaoDeLoja(a) {
  if (!a || a.tipo !== 'cartao') return false;
  if (a.modalidade === 'parcelado') return true;
  const t = `${a.bank || ''} ${a.nickname || ''}`.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return LOJA_CARTAO.test(t);
}

// 2.5.9.4 (ideia do JF, 07/12): descrição que se escreve sozinha. Mercado de R$ 500 pra cima numa compra só é a "Compra
// do mês"; combustível de R$ 200 pra cima é o abastecimento da semana; salário sem descrição ganha o mês (e a que mês
// ele se refere: caiu até o dia 15, é do mês anterior). Só troca descrição vazia ou genérica ("Mercado", "Gasolina");
// nome de loja fica junto ("Compra do mês · Assaí"). Pura.
const MESES_NOME = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export function descricaoAutomatica(acao, { texto = '' } = {}) {
  if (!acao) return null;
  const n = semAcento(acao.note), t = semAcento(texto);
  // 2.6.4 (07/12, teste do Wally: "compra do mês no mercado" virou "Compra do mês · Compra mes mercado"): se a nota é só
  // palavra genérica (compra, mês, mercado, do, no…), não vira nome de loja
  const SO_GENERICO = /^(compras?|do|da|de|no|na|em|o|a|mes|mensal|mercado|supermercado|feira|rancho|gasolina|etanol|alcool|diesel|gnv|combustivel|abastec\w*|posto|semana|da semana)$/;
  const junto = (base, generico) => (generico.test(n) || n.split(/\s+/).every(w => SO_GENERICO.test(w)) ? base : `${base} · ${acao.note}`);
  if (acao.tipo === 'registrar_gasto' || acao.tipo === 'gasto') {
    if (acao.categoryId === 'mercado' && acao.amountCents >= 50000 && !/compra do mes/.test(n)) return junto('Compra do mês', /^(|mercado|supermercado|feira|compras?|compra (do|no) mercado|rancho)$/);
    const comb = `${n} ${t}`.match(/\b(gasolina|etanol|alcool|diesel|gnv|combustivel|abasteci\w*|abastecimento)\b/);
    if (comb && ['transporte', 'veiculo'].includes(acao.categoryId) && acao.amountCents >= 20000 && !/da semana/.test(n)) {
      const tipo = { gasolina: 'Gasolina', etanol: 'Etanol', alcool: 'Etanol', diesel: 'Diesel', gnv: 'GNV' }[comb[1]] || 'Abastecimento';
      return junto(`${tipo} da semana`, /^(|gasolina|etanol|alcool|diesel|gnv|combustivel|abastec\w*|posto)$/);
    }
    return null;
  }
  if ((acao.tipo === 'registrar_entrada' || acao.tipo === 'entrada') && acao.sourceId === 'salario' && !n && /^\d{4}-\d{2}-\d{2}$/.test(acao.date || '')) {
    const m = Number(acao.date.slice(5, 7)) - 1, dia = Number(acao.date.slice(8, 10));
    return dia <= 15 ? `Salário de ${MESES_NOME[m]}, referente a ${MESES_NOME[(m + 11) % 12]}` : `Salário de ${MESES_NOME[m]}`;
  }
  return null;
}

/**
 * 2.4.0 (JF, 04/12, visto no Mercado Pago: "Você usou R$ 1.569 do limite dos cartões em 3 bancos"): o limite de
 * todos os cartões somado, quanto já foi usado e cada cartão com a sua parte. Só soma; não grava nada.
 */
export function resumoCartoes(accounts = [], expenses = [], incomes = [], transferencias = [], today = toISODate()) {
  // 2.5.9.2 (JF, 07/12: "cartão de loja não entra no limite total, só os de banco"): os de loja e o crediário vêm à
  // parte (lojas), fora da soma; cada lista em ordem alfabética (JF: "bancos e cartões em ordem alfabética")
  const todos = accounts.filter(a => a.tipo === 'cartao').map(c => {
    const f = faturaDoCartao(comReforco(c, accounts, expenses, incomes, transferencias), expenses, today);
    return { id: c.id, bank: c.bank, nome: f.nome, usadoCents: Math.max(0, f.usadoCents), limiteCents: f.limiteCents, disponivelCents: f.disponivelCents, pct: f.pct, atrasada: f.atrasada, loja: cartaoDeLoja(c) };
  }).sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR'));
  const itens = todos.filter(i => !i.loja), lojas = todos.filter(i => i.loja);
  const usadoCents = itens.reduce((s, i) => s + i.usadoCents, 0);
  const limiteCents = itens.reduce((s, i) => s + i.limiteCents, 0);
  return {
    itens, lojas, usadoCents, limiteCents, disponivelCents: limiteCents - usadoCents,
    pct: limiteCents ? Math.round((usadoCents / limiteCents) * 100) : 0,
    bancos: new Set(itens.map(i => i.bank)).size,
  };
}

/**
 * 2.9.1 (auditoria do GPT, 10/12: "não há alerta de exposição total ao crédito"): quanto do crédito pesa na renda.
 * Separa as duas coisas, pra não assustar à toa:
 *  · potencial = soma dos limites dos cartões de banco (o que DÁ pra gastar) ÷ renda do mês;
 *  · real = o que já deve em todos os cartões, de banco e de loja (fatura aberta + fechada sem pagar + parcelas que
 *    ainda vão cair) ÷ renda do mês.
 * Renda = entradas do mês; sem entrada ainda, a do mês passado. Sem renda nenhuma, devolve os valores sem o %.
 * Nível pelo real: até 30% "tranquilo", até 60% "atencao", acima "alto". Só soma; não grava nada.
 */
export function exposicaoCredito(accounts = [], expenses = [], incomes = [], transferencias = [], today = toISODate()) {
  const cartoes = accounts.filter(a => a.tipo === 'cartao');
  if (!cartoes.length) return null;
  const rc = resumoCartoes(accounts, expenses, incomes, transferencias, today);
  let realCents = 0, parcelasCents = 0;
  for (const c of cartoes) {
    const f = faturaDoCartao(comReforco(c, accounts, expenses, incomes, transferencias), expenses, today);
    realCents += Math.max(0, f.abertaCents) + Math.max(0, f.fechadaCents) + Math.max(0, f.futurasCents);
    parcelasCents += Math.max(0, f.futurasCents);
  }
  const ent = resumoEntradas(incomes, expenses, monthKey(today));
  const rendaCents = ent.totalCents || ent.passadoCents || 0;
  const pct = v => (rendaCents ? Math.round((v / rendaCents) * 100) : null);
  const pctReal = pct(realCents);
  return {
    limiteCents: rc.limiteCents, realCents, parcelasCents, rendaCents, rendaDoMesPassado: !ent.totalCents && !!ent.passadoCents,
    pctPotencial: pct(rc.limiteCents), pctReal,
    nivel: pctReal == null ? null : pctReal <= 30 ? 'tranquilo' : pctReal <= 60 ? 'atencao' : 'alto',
  };
}

// ---------- Metas (06/11) ----------
// Meta = pra quê, quanto custa, quanto já tem, até quando. Fica em meta/metas (só no aparelho).

export function createMeta({ nome, alvoCents, guardadoCents = 0, ate }, { now = new Date(), id } = {}) {
  const n = String(nome || '').trim();
  if (!n) throw new Error('Pra que é a meta?');
  if (!Number.isInteger(alvoCents) || alvoCents <= 0 || alvoCents > 100_000_000_00) throw new Error('Quanto custa a meta?');
  if (!Number.isInteger(guardadoCents) || guardadoCents < 0) throw new Error('Valor já guardado inválido.');
  const hoje = monthKey(toISODate(now));
  if (ate != null && !(/^\d{4}-(0[1-9]|1[0-2])$/.test(ate) && ate >= hoje)) throw new Error('Até quando? (um mês de agora em diante)');
  return { id: id || newId(), nome: n.slice(0, 60), alvoCents, guardadoCents, ate: ate || null, criadaEm: now.getTime(), conquistadaEm: null };
}

/** Progresso: quanto falta, quantos meses sobram e quanto guardar por mês pra chegar lá. */
export function progressoMeta(meta, today = toISODate()) {
  const falta = Math.max(0, meta.alvoCents - meta.guardadoCents);
  const pct = Math.min(100, Math.round((meta.guardadoCents / meta.alvoCents) * 100));
  const meses = meta.ate ? Math.max(1, monthsBetween(monthKey(today), meta.ate) + 1) : null;
  return {
    ...meta, faltaCents: falta, pct, batida: falta === 0, mesesRestantes: meses,
    porMesCents: meses ? Math.ceil(falta / meses) : null,
  };
}

/** "Guardei X na meta": devolve a meta nova (não grava nada) e se ela acabou de ser batida. */
export function guardarNaMeta(meta, valorCents, now = new Date()) {
  if (!Number.isInteger(valorCents) || valorCents === 0) throw new Error('Valor inválido.');
  const guardado = Math.max(0, meta.guardadoCents + valorCents);
  const nova = { ...meta, guardadoCents: guardado };
  const batidaAgora = !meta.conquistadaEm && guardado >= meta.alvoCents;
  if (batidaAgora) nova.conquistadaEm = now.getTime();
  return { meta: nova, batidaAgora };
}

/** Lê "dezembro", "12/2026", "em 6 meses", "até o fim do ano" → "YYYY-MM" (ou null). */
export function lerMesAlvo(texto, today = toISODate()) {
  const t = String(texto || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const mes = monthKey(today);
  let r = t.match(/(\d{1,2})\s*\/\s*(\d{2,4})/);
  if (r) {
    let y = Number(r[2]); if (y < 100) y += 2000;
    const k = `${y}-${String(Number(r[1])).padStart(2, '0')}`;
    return /^\d{4}-(0[1-9]|1[0-2])$/.test(k) && k >= mes ? k : null;
  }
  r = t.match(/(?:em|daqui a|daqui)\s+(\d{1,2})\s+mes/);
  if (r) return shiftMonth(mes, Number(r[1]));
  r = t.match(/(?:em|daqui a)\s+(\d{1,2})\s+ano/);
  if (r) return shiftMonth(mes, Number(r[1]) * 12);
  if (/fim do ano|final do ano|natal|dezembro/.test(t) && !/\d{4}/.test(t)) return `${mes.slice(0, 4)}-12` >= mes ? `${mes.slice(0, 4)}-12` : null;
  const NOMES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const i = NOMES.findIndex(n => t.includes(n));
  if (i >= 0) {
    const ano = (t.match(/\b(20\d{2})\b/) || [])[1];
    let k = `${ano || mes.slice(0, 4)}-${String(i + 1).padStart(2, '0')}`;
    if (!ano && k < mes) k = `${Number(mes.slice(0, 4)) + 1}-${String(i + 1).padStart(2, '0')}`;
    return k >= mes ? k : null;
  }
  return null;
}

// ---------- Investimentos (06/11, ideia do Bruno Levanti) ----------
// A pessoa cadastra o que tem e atualiza o valor de vez em quando (o app não acessa corretora nem banco).

export const TIPOS_INVESTIMENTO = Object.freeze({
  cdb: 'CDB / LCI / LCA', tesouro: 'Tesouro Direto', poupanca: 'Poupança', acoes: 'Ações', fii: 'Fundos imobiliários',
  fundo: 'Fundos de investimento', cripto: 'Criptomoedas', previdencia: 'Previdência', caixinha: 'Caixinha / conta que rende', outro: 'Outro',
});

// 2.8.5 (JF, 09/12: "anotar ele certinho no banco que foi investido, qual é o rendimento, anuidade, tudo isso"): o
// investimento também guarda (opcional) a conta de onde saiu, quanto rende, vencimento, liquidez, taxa e se é isento de IR
export function createInvestimento({ nome, tipo = 'outro', instituicao = '', aplicadoCents, atualCents, accountId = null, rent = null, vencimento = null, liquidez = null, taxaAdmAa = null, isentoIR = false, dataAplicacao = null, cripto = null }, { now = new Date(), id } = {}) {
  const n = String(nome || '').trim();
  if (!n) throw new Error('Dá um nome pro investimento (ex.: CDB do Nubank).');
  if (!TIPOS_INVESTIMENTO[tipo]) throw new Error('Escolha o tipo.');
  if (!Number.isInteger(aplicadoCents) || aplicadoCents <= 0 || aplicadoCents > 100_000_000_00) throw new Error('Quanto você aplicou?');
  const atual = atualCents == null ? aplicadoCents : atualCents;
  if (!Number.isInteger(atual) || atual < 0 || atual > 100_000_000_00) throw new Error('Quanto está valendo agora?');
  return {
    id: id || newId(), nome: n.slice(0, 60), tipo, instituicao: String(instituicao).trim().slice(0, 40),
    aplicadoCents, atualCents: atual, valorEm: now.getTime(), criadoEm: now.getTime(),
    ...(accountId ? { accountId: String(accountId) } : {}),
    ...(rent && ['cdi', 'ipca', 'selic', 'pre', 'poupanca'].includes(rent.indexador) ? { rent: {
      indexador: rent.indexador, texto: String(rent.texto || '').slice(0, 40),
      ...(Number.isFinite(rent.pct) && rent.pct > 0 && rent.pct <= 300 ? { pct: rent.pct } : {}),
      ...(Number.isFinite(rent.taxaAa) && rent.taxaAa >= 0 && rent.taxaAa <= 100 ? { taxaAa: rent.taxaAa } : {}),
      ...(Number.isFinite(rent.maisAa) && rent.maisAa >= 0 && rent.maisAa <= 50 ? { maisAa: rent.maisAa } : {}),
    } } : {}),
    ...(/^\d{4}(-\d{2}(-\d{2})?)?$/.test(vencimento || '') ? { vencimento } : {}),
    ...(/^(diaria|vencimento|d\+\d{1,3})$/.test(liquidez || '') ? { liquidez } : {}),
    ...(Number.isFinite(taxaAdmAa) && taxaAdmAa >= 0 && taxaAdmAa <= 20 ? { taxaAdmAa } : {}),
    ...(isentoIR ? { isentoIR: true } : {}),
    ...(/^\d{4}-\d{2}-\d{2}$/.test(dataAplicacao || '') ? { dataAplicacao } : {}),
    // 2.9.0 (JF, 10/12: cripto do banco ou da carteira): moeda + quantidade, pra o valor seguir a cotação do dia.
    ...(tipo === 'cripto' && criptoValida(cripto) ? { cripto: { moeda: cripto.moeda.toUpperCase(), qtd: cripto.qtd } } : {}),
  };
}

const criptoValida = c => !!c && /^[A-Za-z]{2,6}$/.test(c.moeda || '') && Number.isFinite(c.qtd) && c.qtd > 0 && c.qtd < 1e12;

/** Novo valor de um investimento (a pessoa confere no app do banco e atualiza). Não grava nada. */
export function atualizarInvestimento(inv, { atualCents, aporteCents = 0, qtdMais = 0 }, now = new Date()) {
  if (!Number.isInteger(atualCents) || atualCents < 0) throw new Error('Valor inválido.');
  if (!Number.isInteger(aporteCents) || aporteCents < 0) throw new Error('Valor do aporte inválido.');
  // 2.9.0: aporte de cripto soma a quantidade também (comprei mais 0,001 BTC).
  const cripto = inv.cripto && Number.isFinite(qtdMais) && qtdMais > 0 ? { ...inv.cripto, qtd: inv.cripto.qtd + qtdMais } : inv.cripto;
  return { ...inv, atualCents, aplicadoCents: inv.aplicadoCents + aporteCents, valorEm: now.getTime(), ...(cripto ? { cripto } : {}) };
}

/** Total aplicado, quanto vale agora, quanto rendeu e a fatia de cada tipo. */
export function resumoInvestimentos(lista = []) {
  const aplicado = lista.reduce((s, i) => s + i.aplicadoCents, 0);
  const atual = lista.reduce((s, i) => s + i.atualCents, 0);
  const porTipo = {};
  for (const i of lista) porTipo[i.tipo] = (porTipo[i.tipo] || 0) + i.atualCents;
  return {
    quantidade: lista.length, aplicadoCents: aplicado, atualCents: atual, ganhoCents: atual - aplicado,
    rendimentoPct: aplicado ? Math.round(((atual - aplicado) / aplicado) * 1000) / 10 : 0,
    porTipo: Object.entries(porTipo).map(([tipo, cents]) => ({ tipo, nome: TIPOS_INVESTIMENTO[tipo], cents, pct: atual ? Math.round((cents / atual) * 100) : 0 }))
      .sort((a, b) => b.cents - a.cents),
  };
}

// ---------- Reserva de emergência (3.0.7, ideia do AI Studio + C6 e Inter, JF 16/12) ----------
/**
 * Prazo pra o dinheiro do investimento cair na conta, em dias (0 = no mesmo dia). Usa a liquidez anotada (2.8.5:
 * 'diaria', 'd+N', 'vencimento'); sem ela, poupança e caixinha são do mesmo dia e o resto fica "não anotado" (null).
 * 'vencimento' devolve Infinity (só sai no vencimento).
 */
export function prazoDeResgate(inv) {
  const l = inv?.liquidez;
  if (l === 'diaria') return 0;
  if (l === 'vencimento') return Infinity;
  const m = /^d\+(\d{1,3})$/.exec(l || '');
  if (m) return Number(m[1]);
  return inv && (inv.tipo === 'poupanca' || inv.tipo === 'caixinha') ? 0 : null;
}

const OSCILA = new Set(['acoes', 'fii', 'cripto']);

/**
 * 3.0.7: quanto a pessoa tem pra um imprevisto. Separa o dinheiro guardado em:
 * - rápido: cai na conta em até 1 dia (cofrinho, poupança, conta marcada como Reserva, investimento D+0/D+1);
 * - demora: investimento com prazo maior, só no vencimento ou sem prazo anotado (e previdência);
 * - oscila: ações, fundos imobiliários e cripto (pode estar valendo menos na hora de vender);
 * - preso: cofrinho que aumenta o limite do cartão (C6 Limite Garantido, Inter Mais Limite, PicPay Cofrinho do Cartão):
 *   é garantia, sair com ele pode baixar o limite. NÃO conta como reserva livre.
 * Conta corrente comum é dinheiro do dia a dia (fica fora), como saldo em app, conta em outra moeda e guardado pra outra
 * pessoa. `meses` = o rápido dividido pelo gasto médio dos últimos 3 meses fechados que tiveram gasto. Pura.
 */
export function reservaDeEmergencia({ accounts = [], investimentos = [], expenses = [], incomes = [], transferencias = [] }, today = toISODate()) {
  const itens = { rapido: [], demora: [], oscila: [], preso: [] };
  for (const a of accounts) {
    if (a.tipo === 'cartao' || a.subtipo === 'app' || a.paraQuem || contaInternacional(a)) continue;
    if (!(a.subtipo === 'cofrinho' || a.subtipo === 'poupanca' || a.papel === 'reserva')) continue;
    const cents = accountBalance(a, expenses, incomes, transferencias);
    if (cents <= 0) continue;
    if (a.reforcaCartaoId) {
      const cartao = accounts.find(c => c.id === a.reforcaCartaoId);
      itens.preso.push({ nome: accountLabel(a), cents, cartao: cartao ? accountLabel(cartao) : '' });
    } else itens.rapido.push({ nome: accountLabel(a), cents, prazo: 0 });
  }
  for (const i of investimentos) {
    if (!(i.atualCents > 0)) continue;
    const prazo = prazoDeResgate(i);
    const item = { nome: i.nome, cents: i.atualCents, prazo, vencimento: i.vencimento || null };
    if (OSCILA.has(i.tipo)) itens.oscila.push(item);
    else if (i.tipo !== 'previdencia' && prazo != null && prazo <= 1) itens.rapido.push(item);
    else itens.demora.push(item);
  }
  const soma = l => l.reduce((t, x) => t + x.cents, 0);
  const mes = monthKey(today);
  const gastos = [1, 2, 3].map(k => spentIn(expenses, shiftMonth(mes, -k))).filter(v => v > 0);
  const custoMesCents = gastos.length ? Math.round(gastos.reduce((t, v) => t + v, 0) / gastos.length) : null;
  const rapidoCents = soma(itens.rapido);
  return {
    rapidoCents, demoraCents: soma(itens.demora), oscilaCents: soma(itens.oscila), presoCents: soma(itens.preso), itens, custoMesCents,
    meses: custoMesCents ? Math.floor((rapidoCents / custoMesCents) * 10) / 10 : null,
  };
}

/** 3.0.7: "no mesmo dia", "em 1 dia", "em 30 dias", "só no vencimento", "prazo não anotado". */
export function textoPrazo(prazo, vencimento = null) {
  if (prazo === 0) return 'no mesmo dia';
  if (prazo === Infinity) return vencimento ? `só no vencimento (${vencimento.split('-').reverse().join('/')})` : 'só no vencimento';
  if (prazo == null) return 'prazo de resgate não anotado';
  return `em ${prazo} ${prazo === 1 ? 'dia útil' : 'dias'}`;
}

// ---------- Simulador "E se eu comprar?" (fase 2 da repaginada, 13/11) ----------
/**
 * Mostra o efeito de uma compra na sobra prevista do mês. Só leitura: não grava nada.
 * `sobraCents` vem de `analisarPlanejamento` (null = sem entrada nem orçamento pra comparar).
 * Parcelado: só a 1ª parcela pesa neste mês; as outras pesam nos próximos.
 * Devolve { situacao: 'sem_base' | 'folga' | 'aperta' | 'nao_cabe', parcelaCents, sobraDepoisCents, faltaCents, parcelasQueCabem }.
 */
export function simularCompra({ valorCents, parcelas = 1 }, { sobraCents, baseCents = 0 }) {
  const n = Math.min(Math.max(Math.trunc(parcelas) || 1, 1), 24);
  const parcelaCents = Math.ceil(valorCents / n);
  if (sobraCents == null) return { situacao: 'sem_base', parcelaCents, parcelas: n };
  const sobraDepoisCents = sobraCents - parcelaCents;
  let situacao = 'folga';
  if (sobraDepoisCents < 0) situacao = 'nao_cabe';
  else if (sobraDepoisCents < Math.round(baseCents * 0.1)) situacao = 'aperta'; // menos de 10% da base de reserva
  // não coube: em quantas vezes (até 12) a parcela caberia na sobra?
  let parcelasQueCabem = null;
  if (situacao === 'nao_cabe' && sobraCents > 0) {
    const k = Math.ceil(valorCents / sobraCents);
    if (k <= 12 && k > n) parcelasQueCabem = k;
  }
  return { situacao, parcelaCents, parcelas: n, sobraDepoisCents, faltaCents: Math.max(0, -sobraDepoisCents), parcelasQueCabem };
}

/**
 * 2.9.4 (repaginada, fase 2: "planos a adiar"): a compra não cabe ou aperta → quais planos do mês, se ficarem pro mês que
 * vem, abrem o espaço que falta. Primeiro tenta um plano só (o menor que resolve); senão junta do maior pro menor.
 * Devolve { planos: [...], liberaCents } ou null quando nem adiando tudo resolve (ou não há plano pendente).
 */
export function planosParaAdiar(planos = [], faltaCents) {
  const pend = planos.filter(p => !p.feito && p.valorCents > 0);
  if (!(faltaCents > 0) || !pend.length) return null;
  const um = pend.filter(p => p.valorCents >= faltaCents).sort((a, b) => a.valorCents - b.valorCents)[0];
  if (um) return { planos: [um], liberaCents: um.valorCents };
  const escolhidos = []; let soma = 0;
  for (const p of [...pend].sort((a, b) => b.valorCents - a.valorCents)) {
    escolhidos.push(p); soma += p.valorCents;
    if (soma >= faltaCents) return { planos: escolhidos, liberaCents: soma };
  }
  return null;
}

// ---------- Editar lançamento (fase 2 da repaginada, 13/11) ----------
/**
 * Devolve uma cópia do gasto ou da entrada com as mudanças (valor, descrição, data, categoria ou fonte). Só leitura.
 * Guarda o `createdAt` (a ofensiva não muda) e marca `editadoEm`. Conta rachada não muda de valor: as partes dos
 * amigos foram calculadas em cima dele (apaga e lança de novo).
 */
export function editarLancamento(x, { amountCents, note, date, categoryId, sourceId }, { kind = 'gasto', categories = null, now = Date.now() } = {}) {
  const novo = { ...x };
  if (amountCents !== undefined && amountCents !== x.amountCents) {
    if (!Number.isInteger(amountCents) || amountCents <= 0) throw new Error('Digite um valor, tipo 25,90.');
    if (amountCents > 100_000_000_00) throw new Error('Valor alto demais. Confere aí.');
    if (Array.isArray(x.racha) && x.racha.length) throw new Error('Essa conta foi dividida com amigos: pra mudar o valor, apague e lance de novo.');
    novo.amountCents = amountCents;
    // 2.5.9: lançamento em dólar/euro: o valor editado é em reais; o original acompanha na mesma taxa, senão o saldo
    // da conta lá fora ficava com o número antigo
    if (Number.isInteger(x.valorMoedaCents) && x.amountCents > 0) novo.valorMoedaCents = Math.max(1, Math.round(x.valorMoedaCents * amountCents / x.amountCents));
  }
  if (note !== undefined) novo.note = String(note).trim().slice(0, 120);
  if (date !== undefined) {
    if (!isValidISODate(date)) throw new Error('Data inválida.');
    novo.date = date; novo.month = monthKey(date);
  }
  if (kind === 'gasto' && categoryId !== undefined) {
    if (categories && !categories.some(c => c.id === categoryId)) throw new Error('Escolha uma categoria.');
    novo.categoryId = categoryId;
  }
  if (kind === 'entrada' && sourceId !== undefined) {
    if (!INCOME_SOURCES.some(s => s.id === sourceId)) throw new Error('Escolha de onde veio o dinheiro.');
    novo.sourceId = sourceId;
  }
  novo.editadoEm = now;
  return novo;
}

// ---------- Orçamento diário ideal (repaginada V2 do AI Studio, 13/11) ----------
/**
 * Quanto do limite do dia já foi (só a minha parte nas contas rachadas). Só leitura.
 * Devolve { gastoHojeCents, countHoje, limiteCents, pct, barPct, restanteCents, excedidoCents,
 *   status: 'sem_limite' | 'ok' | 'atencao' (≥ 80%) | 'estourado' (> 100%) }.
 */
export function progressoOrcamentoDiario(expenses, limite, today = toISODate()) {
  const { totalCents, count } = sumInRange(expenses, { from: today, to: today });
  const limiteCents = Number.isInteger(limite) && limite > 0 ? limite : null;
  if (!limiteCents) return { gastoHojeCents: totalCents, countHoje: count, limiteCents: null, pct: 0, barPct: 0, restanteCents: null, excedidoCents: 0, status: 'sem_limite' };
  const pct = Math.round((totalCents / limiteCents) * 100);
  return {
    gastoHojeCents: totalCents, countHoje: count, limiteCents, pct, barPct: Math.min(100, pct),
    restanteCents: Math.max(0, limiteCents - totalCents), excedidoCents: Math.max(0, totalCents - limiteCents),
    status: totalCents > limiteCents ? 'estourado' : pct >= 80 ? 'atencao' : 'ok',
  };
}

// ---------- Máscara de dinheiro (JF, 13/11: "digitei 178,35 e saiu 17.835") ----------
/**
 * Como nos apps de banco: os dois últimos números são os centavos e o resto vai enchendo da direita pra esquerda.
 * 1 → "0,01", 17 → "0,17", 178 → "1,78", 17835 → "178,35", 123456 → "1.234,56". Vírgula e ponto digitados são
 * ignorados (só contam os números), então "178,35" colado também vira "178,35". `sinal`: aceita "-" na frente (saldo).
 */
export function mascaraCentavos(texto, { sinal = false } = {}) {
  const s = String(texto ?? '');
  const neg = sinal && /^\s*-/.test(s);
  const dig = s.replace(/\D/g, '').replace(/^0+/, '').slice(0, 13);
  if (!dig) return neg ? '-' : '';
  const c = Number(dig);
  const reais = Math.floor(c / 100).toLocaleString('pt-BR');
  return `${neg ? '-' : ''}${reais},${String(c % 100).padStart(2, '0')}`;
}

// ---------- Valor fora do comum (JF, 13/11: "Lazer recebeu R$ 12.450,00", era 124,50) ----------
/**
 * Diz se um valor está muito acima do normal da pessoa, pra perguntar "tem certeza?" antes de gravar.
 * Normal = mediana dos últimos 60 lançamentos do mesmo tipo. Acima de 5× a mediana (e de um piso) é fora do comum.
 * Sem histórico (menos de 5), o piso é R$ 2.000 pra gasto e R$ 10.000 pra entrada.
 */
export function valorForaDoComum(amountCents, lista = [], { tipo = 'gasto' } = {}) {
  const piso = tipo === 'entrada' ? 1_000_000 : 200_000;
  const ultimos = [...lista].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 60).map(x => x.amountCents).filter(v => v > 0).sort((a, b) => a - b);
  if (ultimos.length < 5) return amountCents >= piso;
  const mediana = ultimos[Math.floor(ultimos.length / 2)];
  return amountCents >= Math.max(tipo === 'entrada' ? 500_000 : 100_000, mediana * 5);
}

// ---------- Busca geral (JF, 17/12: "pode fazer… a busca geral no app"; ideia do C6, Pendências) ----------
// Uma busca só pra tudo o que a pessoa anotou: lançamentos de qualquer mês, contas, compromissos, planos e metas.
// Pura: recebe as listas e devolve os achados por grupo (o mais novo primeiro), sem mexer em nada.
const semAcentoBusca = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export function buscaGeral(termo, { expenses = [], incomes = [], accounts = [], compromissos = [], planos = [], metas = [], categories = [] } = {}, { limite = 30 } = {}) {
  const q = semAcentoBusca(termo);
  const vazio = { lancamentos: [], contas: [], compromissos: [], planos: [], metas: [], total: 0, mais: 0 };
  if (q.length < 2) return vazio;
  // "30" acha R$ 30,xx; "30,50" acha só R$ 30,50 (o mesmo jeito da busca de Análise)
  const valor = /^r?\$?\s*\d+([.,]\d{1,2})?$/.test(q) ? parseAmount(q.replace(/^r?\$?\s*/, '')) : null;
  const inteiro = valor != null && !/[.,]/.test(q);
  const bateValor = c => valor != null && Number.isInteger(c) && (inteiro ? Math.floor(c / 100) === valor / 100 : c === valor);
  const tem = (...ts) => valor == null && ts.some(t => semAcentoBusca(t).includes(q));
  const nomeCat = id => categories.find(c => c.id === id)?.name || '';
  const nomeFonte = id => INCOME_SOURCES.find(s => s.id === id)?.name || '';
  const contaTxt = id => { const a = id && accounts.find(x => x.id === id); return a ? `${a.bank} ${a.nickname || ''}` : ''; };
  const lanc = [
    ...expenses.filter(e => bateValor(e.amountCents) || tem(e.note, nomeCat(e.categoryId), contaTxt(e.accountId)))
      .map(e => ({ tipo: 'gasto', id: e.id, nome: e.note || nomeCat(e.categoryId), detalhe: nomeCat(e.categoryId), valorCents: e.amountCents, date: e.date, month: e.month, createdAt: e.createdAt || 0 })),
    ...incomes.filter(i => bateValor(i.amountCents) || tem(i.note, nomeFonte(i.sourceId), contaTxt(i.accountId)))
      .map(i => ({ tipo: 'entrada', id: i.id, nome: i.note || nomeFonte(i.sourceId), detalhe: nomeFonte(i.sourceId), valorCents: i.amountCents, date: i.date, month: i.month, createdAt: i.createdAt || 0 })),
  ].sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.createdAt - a.createdAt);
  const out = {
    lancamentos: lanc.slice(0, limite),
    contas: accounts.filter(a => tem(a.bank, a.nickname, a.paraQuem) || bateValor(a.limiteCents)).map(a => ({ tipo: 'conta', id: a.id, nome: accountLabel(a) })),
    compromissos: compromissos.filter(c => tem(c.nome, nomeCat(c.categoryId)) || bateValor(c.valorCents))
      .map(c => ({ tipo: 'compromisso', id: c.id, nome: c.nome, detalhe: nomeCat(c.categoryId), valorCents: c.valorCents || 0 })),
    planos: planos.filter(p => tem(p.nome, nomeCat(p.categoryId)) || bateValor(p.valorCents))
      .map(p => ({ tipo: 'plano', id: p.id, nome: p.nome, valorCents: p.valorCents || 0, month: p.month })),
    metas: metas.filter(m => tem(m.nome) || bateValor(m.alvoCents)).map(m => ({ tipo: 'meta', id: m.id, nome: m.nome, valorCents: m.alvoCents || 0 })),
  };
  out.mais = Math.max(0, lanc.length - limite);
  out.total = lanc.length + out.contas.length + out.compromissos.length + out.planos.length + out.metas.length;
  return out;
}

/**
 * 3.0.9.2 (JF, 17/12: "não lancei nada desde sábado… preciso exportar todos os meus saldos pra poder refazer o
 * controle"): a lista de todas as contas com o saldo que o app calcula, pra conferir com os bancos de uma vez só (e
 * copiar como texto). Cartão de crédito fica de fora (ele tem o "Ajustar pelo banco"). Só lê.
 */
export function listaDeSaldos({ accounts = [], expenses = [], incomes = [], transferencias = [] } = {}) {
  return accounts.filter(a => a.tipo !== 'cartao').map(a => ({
    id: a.id, nome: accountLabel(a), moeda: moedaDaConta(a), deOutro: !!a.paraQuem,
    saldoCents: accountBalance(a, expenses, incomes, transferencias), informadoEm: a.balanceAt || null,
  })).sort((x, y) => (y.moeda === 'BRL') - (x.moeda === 'BRL') || x.nome.localeCompare(y.nome, 'pt-BR')); // reais primeiro, depois A-Z
}

/** O texto pra copiar/compartilhar: uma linha por conta, o total em reais e a data. */
export function textoDosSaldos(lista, hojeISO = toISODate()) {
  const linhas = lista.map(l => `${l.nome}: ${formatMoeda(l.saldoCents, l.moeda)}${l.deOutro ? ' (de outra pessoa)' : ''}`);
  const total = lista.filter(l => l.moeda === 'BRL' && !l.deOutro).reduce((t, l) => t + l.saldoCents, 0);
  return `Saldos no app em ${hojeISO.split('-').reverse().join('/')}\n${linhas.join('\n')}\nTotal em reais: ${formatBRL(total)}`;
}
