// Rotinas de compra (C.A.O.S. 3.2.8, JF, 08/12: "o C.A.O.S. pode aprender rotinas. Eu faço uma feira a cada 15 dias, na
// sexta, uns 150 a 200 reais. Quando anota um gasto alto ele fala: entendi, então você tá fazendo feira, né? Não esquece de
// anotar as coisas. Já acabou a feira? Como foi?").
// Ele aprende pelos próprios lançamentos, sem a pessoa configurar nada: compra grande de uma categoria que se repete num
// ritmo (semanal, quinzenal, mensal), de preferência no mesmo dia da semana. Função pura: só lê cópias e devolve texto.

const DIA = 86_400_000;
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const RITMOS = [
  { dias: 7, nome: 'toda semana', folga: 2 },
  { dias: 14, nome: 'a cada 15 dias', folga: 4 },
  { dias: 30, nome: 'uma vez por mês', folga: 6 },
];
const JANELA = 120; // dias de histórico olhados
const MINIMO = 6000; // compra de rotina começa em R$ 60 (abaixo disso é padaria, lanche…)

const dataDe = iso => new Date(`${iso}T12:00:00`);
const isoDe = d => d.toISOString().slice(0, 10);
const diasEntre = (a, b) => Math.round((dataDe(b) - dataDe(a)) / DIA);
const somaDias = (iso, n) => isoDe(new Date(dataDe(iso).getTime() + n * DIA));
const reais = c => `R$ ${(c / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
const reaisRedondo = c => `R$ ${Math.round(c / 100)}`;
const norm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Como chamar a rotina: mercado é "feira" (o jeito do JF falar); o resto, "compra de <categoria>". */
function nomeDaRotina(cat, notas) {
  if (notas.some(n => /\bfeira\b/.test(norm(n)))) return 'feira';
  if (cat.id === 'mercado') return 'feira';
  return `compra de ${cat.name.toLowerCase()}`;
}

/** Compras do dia por categoria (soma do mesmo dia: a feira às vezes vira 3 lançamentos). */
function diasDeCompra(expenses, categoryId, desde, ate) {
  const porDia = new Map();
  for (const e of expenses) {
    if (e.categoryId !== categoryId || e.date < desde || e.date > ate) continue;
    const d = porDia.get(e.date) || { date: e.date, cents: 0, notas: [] };
    d.cents += e.amountCents;
    d.notas.push(e.note || '');
    porDia.set(e.date, d);
  }
  return [...porDia.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
}

/**
 * Rotinas aprendidas até `today` (inclusive o que já foi anotado hoje, se `incluirHoje`).
 * Cada uma: { categoryId, nome, ritmo, cadaDias, diaSemana (0–6 ou null), minCents, maxCents, mediaCents, ultima, proxima, vezes }.
 */
export function aprenderRotinas(expenses = [], categories = [], today, { incluirHoje = true } = {}) {
  const desde = somaDias(today, -JANELA);
  const ate = incluirHoje ? today : somaDias(today, -1);
  const out = [];
  for (const cat of categories) {
    const dias = diasDeCompra(expenses, cat.id, desde, ate);
    if (dias.length < 3) continue;
    // "grande" = pelo menos R$ 60 e perto das maiores compras da categoria (separa a feira da padaria)
    const topo = [...dias].sort((a, b) => b.cents - a.cents).slice(0, 3);
    const corte = Math.max(MINIMO, Math.round(0.45 * topo[Math.floor(topo.length / 2)].cents));
    const grandes = dias.filter(d => d.cents >= corte);
    if (grandes.length < 3) continue;
    let melhor = null;
    for (const r of RITMOS) {
      // compra extra no meio (a 2ª feira do mês) não quebra o ritmo: só conta a que vem depois de pelo menos 60% do intervalo
      const mantidas = [grandes[0]];
      for (const d of grandes.slice(1)) if (diasEntre(mantidas[mantidas.length - 1].date, d.date) >= Math.round(0.6 * r.dias)) mantidas.push(d);
      if (mantidas.length < 3) continue;
      const gaps = mantidas.slice(1).map((d, i) => diasEntre(mantidas[i].date, d.date));
      const acertos = gaps.filter(g => Math.abs(g - r.dias) <= r.folga).length;
      const nota = acertos / gaps.length;
      if (nota >= 0.6 && (!melhor || nota > melhor.nota || (nota === melhor.nota && mantidas.length > melhor.mantidas.length))) melhor = { r, nota, mantidas };
    }
    if (!melhor) continue;
    const { r, mantidas } = melhor;
    const contagem = new Array(7).fill(0);
    for (const d of mantidas) contagem[dataDe(d.date).getDay()]++;
    const top = contagem.indexOf(Math.max(...contagem));
    const diaSemana = contagem[top] / mantidas.length >= 0.6 ? top : null;
    const valores = mantidas.map(d => d.cents).sort((a, b) => a - b);
    const ultima = mantidas[mantidas.length - 1].date;
    out.push({
      categoryId: cat.id, nome: nomeDaRotina(cat, mantidas.flatMap(d => d.notas)), ritmo: r.nome, cadaDias: r.dias, diaSemana,
      minCents: valores[0], maxCents: valores[valores.length - 1], mediaCents: Math.round(valores.reduce((t, v) => t + v, 0) / valores.length),
      ultima, proxima: somaDias(ultima, r.dias), vezes: mantidas.length,
    });
  }
  return out;
}

const quando = r => `${r.ritmo}${r.diaSemana != null ? `, ${r.diaSemana === 6 || r.diaSemana === 0 ? 'no' : 'na'} ${SEMANA[r.diaSemana]}` : ''}`;
const faixa = r => (r.minCents === r.maxCents ? `uns ${reaisRedondo(r.minCents)}` : `de ${reaisRedondo(r.minCents)} a ${reaisRedondo(r.maxCents)}`);
const daRotina = r => (r.nome === 'feira' ? 'a feira' : `a ${r.nome}`);

/**
 * Comentário na hora de anotar uma compra que bate com uma rotina ("Entendi, é a feira, né?"). `expenses` = o que já
 * estava anotado ANTES desta compra (ou passe `excluirId`). Devolve texto ou null.
 */
export function comentarioDaRotina({ categoryId, amountCents, date }, expenses = [], categories = [], { excluirId = null } = {}) {
  const antes = expenses.filter(e => e.id !== excluirId);
  const r = aprenderRotinas(antes, categories, date, { incluirHoje: false }).find(x => x.categoryId === categoryId);
  if (!r) return null;
  // soma o que já foi anotado hoje nessa categoria (a feira em partes)
  const hoje = antes.filter(e => e.categoryId === categoryId && e.date === date).reduce((t, e) => t + e.amountCents, 0) + amountCents;
  if (hoje < Math.max(MINIMO, 0.45 * r.minCents)) return null;
  const desde = diasEntre(r.ultima, date);
  if (desde < Math.round(0.6 * r.cadaDias)) {
    const mes = date.slice(0, 7);
    const totalMes = antes.filter(e => e.categoryId === categoryId && e.date.slice(0, 7) === mes).reduce((t, e) => t + e.amountCents, 0) + amountCents;
    return `${r.nome === 'feira' ? 'Feira extra' : `${r.nome[0].toUpperCase()}${r.nome.slice(1)} extra`} antes da hora? Acontece quando a última não deu conta. Com essa, o mês nisso já vai a ${reais(totalMes)}.`;
  }
  const certo = `Entendi, é ${daRotina(r)}, né? Pelo que eu aprendi, você faz ${quando(r)}.`;
  const valor = hoje > r.maxCents * 1.1
    ? ` Essa saiu acima do seu normal (${faixa(r)}): ${reais(hoje - r.maxCents)} a mais.`
    : hoje < r.minCents * 0.9 ? ' Por enquanto abaixo do seu normal. Se tiver mais coisa, anota tudo que eu somo.' : ` Tá dentro do seu normal (${faixa(r)}).`;
  return `${certo}${valor} Não esquece de anotar o que mais aparecer!`;
}

/**
 * Ao abrir o app: lembrete no dia da rotina ou, no dia seguinte, o "como foi?". Devolve texto ou null.
 */
export function avisoDeRotina(expenses = [], categories = [], today) {
  const rotinas = aprenderRotinas(expenses, categories, today);
  const ontem = somaDias(today, -1);
  for (const r of rotinas) {
    // dia seguinte: "e a feira de ontem, como foi?"
    if (r.ultima === ontem) {
      const v = expenses.filter(e => e.categoryId === r.categoryId && e.date === ontem).reduce((t, e) => t + e.amountCents, 0);
      const fora = v > r.maxCents * 1.1 ? 'acima do seu normal' : v < r.minCents * 0.9 ? 'abaixo do seu normal' : 'dentro do seu normal';
      return `E ${daRotina(r)} de ontem, como foi? Deu ${reais(v)}, ${fora} (${faixa(r)}). Se faltou anotar alguma coisa, ainda dá tempo.`;
    }
  }
  for (const r of rotinas) {
    // dia da rotina (ou um dia antes/depois) e ainda não comprou
    const dist = diasEntre(r.proxima, today);
    const bateDia = r.diaSemana == null || dataDe(today).getDay() === r.diaSemana;
    const folga = r.diaSemana != null && r.cadaDias === 30 ? 3 : 1; // mês não tem semanas certinhas
    if (Math.abs(dist) <= folga && bateDia && r.ultima !== today) {
      return `Hoje é dia de ${r.nome === 'feira' ? 'feira' : r.nome}, né? Você costuma ir ${quando(r)} e gastar ${faixa(r)}. Leva a lista e anota tudo depois, que eu te conto como ficou.`;
    }
  }
  return null;
}

/** "O que você aprendeu de mim?" / "minhas rotinas". */
// 3.1.6: a linha de cada rotina também entra na ficha do C.A.O.S. de olho ("o que você aprendeu de mim?")
export const linhaRotina = r => `${r.nome[0].toUpperCase()}${r.nome.slice(1)}: ${quando(r)}, ${faixa(r)}. A próxima deve ser lá pelo dia ${r.proxima.slice(8, 10)}/${r.proxima.slice(5, 7)}.`;

export function textoRotinas(expenses = [], categories = [], today) {
  const rotinas = aprenderRotinas(expenses, categories, today);
  if (!rotinas.length) return 'Ainda não peguei uma rotina sua. Quando uma compra grande se repetir no mesmo ritmo (tipo a feira a cada 15 dias), eu aprendo sozinho e passo a te lembrar no dia, e te digo se ficou dentro do seu normal.';
  const linhas = rotinas.map(linhaRotina);
  return `O que eu aprendi das suas rotinas: ${linhas.join(' ')} Eu lembro no dia e, quando você anota, digo se ficou dentro do seu normal.`;
}
