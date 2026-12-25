// 3.1.7 Missões da semana (plano da repaginada do AI Studio: "Missões e desafios semanais, combina com a ofensiva").
// Puro: recebe os dados e o dia, devolve as missões da semana (segunda a domingo) com o progresso. Nada é gravado: a
// missão sai do que a pessoa já anota, então não tem "aceitar" nem lista pra manter. Sem IA.
import { formatBRL, toISODate } from './engine.js';

const DIA = 86_400_000;
const dataDe = iso => new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
const somaDias = (iso, n) => toISODate(new Date(dataDe(iso).getTime() + n * DIA + 12 * 3_600_000));

/** Segunda-feira da semana de `iso`. */
export function inicioDaSemana(iso) {
  const dow = (dataDe(iso).getDay() + 6) % 7; // segunda = 0
  return somaDias(iso, -dow);
}

/**
 * As missões da semana de `today`. Cada uma: { id, emoji, titulo, texto, feito, total, ok, acabou, falhou }.
 * - anotar: anotar (ou marcar "não gastei") em 5 dos 7 dias;
 * - teto: a categoria que mais pesa na semana (fora as contas fixas) até 80% da média semanal das 4 semanas antes;
 * - sem_gasto: 2 dias marcados com "Hoje não gastei nada" (dia sem anotação pode ser só esquecimento).
 */
export function missoesDaSemana({ expenses = [], incomes = [], categories = [], diasSemGasto = [] } = {}, today = toISODate()) {
  const ini = inicioDaSemana(today);
  const fim = somaDias(ini, 6);
  const dias = Array.from({ length: 7 }, (_, i) => somaDias(ini, i));
  const ateHoje = dias.filter(d => d <= today);
  const acabou = today >= fim;
  const marcados = new Set(diasSemGasto);
  const comGasto = new Set(expenses.map(e => e.date));
  const anotados = new Set([...comGasto, ...incomes.map(i => i.date), ...marcados]);
  const out = [];

  const feitosAnotar = ateHoje.filter(d => anotados.has(d)).length;
  const faltamDias = 7 - ateHoje.length;
  out.push({ id: 'anotar', emoji: '📝', titulo: 'Anotar em 5 dias', total: 5, feito: Math.min(5, feitosAnotar),
    ok: feitosAnotar >= 5, falhou: feitosAnotar + faltamDias < 5, acabou,
    texto: feitosAnotar >= 5 ? 'Missão cumprida! Anotar todo dia é o que faz o resto funcionar.' : `${feitosAnotar} de 5 dias com anotação. ${feitosAnotar + faltamDias < 5 ? 'Essa semana não dá mais, mas a próxima começa segunda.' : 'Anota hoje que conta.'}` });

  // teto da categoria que mais pesa nas 4 semanas antes (pelo menos R$ 40 por semana na média)
  const antes = somaDias(ini, -28);
  const variaveis = expenses.filter(e => !e.compromissoId);
  const porCat = {};
  for (const e of variaveis) if (e.date >= antes && e.date < ini) porCat[e.categoryId] = (porCat[e.categoryId] || 0) + e.amountCents;
  const [catId, tot4] = Object.entries(porCat).sort((a, b) => b[1] - a[1])[0] || [];
  if (catId && tot4 / 4 >= 4000) {
    const cat = categories.find(c => c.id === catId);
    const teto = Math.max(500, Math.round((tot4 / 4) * 0.8 / 500) * 500); // 80% da média, redondo em R$ 5
    const gasto = variaveis.filter(e => e.categoryId === catId && e.date >= ini && e.date <= fim).reduce((t, e) => t + e.amountCents, 0);
    const nome = cat ? `${cat.emoji || ''} ${cat.name}`.trim() : 'Categoria';
    out.push({ id: 'teto', emoji: '🎯', titulo: `${cat?.name || 'Categoria'} até ${formatBRL(teto)}`, total: teto, feito: gasto,
      ok: acabou && gasto <= teto, falhou: gasto > teto, acabou, dinheiro: true,
      texto: gasto > teto ? `${nome} passou do teto da semana (${formatBRL(gasto)}). Segunda tem missão nova.`
        : acabou ? `Missão cumprida: ${formatBRL(gasto)} em ${nome}, 20% abaixo do seu normal.`
          : `${formatBRL(gasto)} de ${formatBRL(teto)} em ${nome}. O teto é 20% abaixo da sua média: sobram ${formatBRL(teto - gasto)}.` });
  }

  // dias sem gastar: só os que a pessoa marcou ("Hoje não gastei nada"); dia sem anotação pode ser só esquecimento
  const semGasto = ateHoje.filter(d => marcados.has(d)).length;
  out.push({ id: 'sem_gasto', emoji: '🧘', titulo: '2 dias sem gastar', total: 2, feito: Math.min(2, semGasto),
    ok: semGasto >= 2, falhou: false, acabou,
    texto: semGasto >= 2 ? 'Missão cumprida! Dia sem gastar é dinheiro que fica.' : `${semGasto} de 2. Ficou um dia sem gastar? Toca em "Hoje não gastei nada" aqui embaixo.` });
  return { inicio: ini, fim, missoes: out, cumpridas: out.filter(m => m.ok).length, podeMarcarHoje: !comGasto.has(today) && !marcados.has(today) };
}
