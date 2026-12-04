// 2.3.8 (04/12, pedido do JF: "durante as temporadas, todos os avatares terão as características daquela temporada"):
// qual temporada vale numa data, com as mesmas datas do Perfil (src/js/05y-temporadas.js). Só as temporadas que vestem
// o avatar (VESTE_TEMPORADA) e as formas de data. Função pura; o app passa pro avatar em configurarAvatar.
// Teste visual: ?temporada=natal na URL força uma temporada (só naquela aba).

function pascoa(a) {
  const b = Math.floor(a / 100), c = a % 100, g = a % 19;
  const h = (19 * g + b - Math.floor(b / 4) - Math.floor((8 * b + 13) / 25) + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * (b % 4) + 2 * i - h - k) % 7;
  const m = Math.floor((g + 11 * h + 22 * l) / 451);
  return new Date(a, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1, 12);
}
const diaN = t => Math.round(new Date(t.getFullYear(), t.getMonth(), t.getDate(), 12).getTime() / 864e5);
const entre = (t, ref, de, ate) => { const x = diaN(t) - diaN(ref); return x >= de && x <= ate; };
function blackFriday(a) {
  const d = new Date(a, 10, 1, 12);
  d.setDate(1 + ((4 - d.getDay() + 7) % 7) + 21 + 1);
  return d;
}

// prioridade: dia único (2) > janela curta (1) > janela longa (0); ex.: Ano Novo ganha do Natal no dia 31
const TEMPORADAS = [
  { id: 'anoNovo', prio: 2, vale: (d, m) => (m === 12 && d === 31) || (m === 1 && d === 1) },
  { id: 'aniversario', prio: 2, vale: (d, m) => (m === 1 && d === 2) || (m === 11 && d === 5) }, // criador e Carteira
  { id: 'aniversarioCaos', prio: 2, vale: (d, m) => m === 9 && d === 20 },
  { id: 'carnaval', prio: 1, vale: (d, m, a, t) => entre(t, pascoa(a), -50, -46) },
  { id: 'pascoa', prio: 1, vale: (d, m, a, t) => entre(t, pascoa(a), -2, 0) },
  { id: 'junina', prio: 0, vale: (d, m) => m === 6 },
  { id: 'halloween', prio: 1, vale: (d, m) => m === 10 && d >= 20 },
  // Natal: de 2 dias depois da Black Friday até 30/12 (igual ao Perfil)
  { id: 'natal', prio: 0, vale: (d, m, a, t) => (m === 12 && d <= 30) || (m === 11 && diaN(t) >= diaN(blackFriday(a)) + 2) },
];

/** Id da temporada numa data (ou null). */
export function temporadaDe(data = new Date()) {
  const t = data instanceof Date ? data : new Date(data);
  if (Number.isNaN(t.getTime())) return null;
  const d = t.getDate(), m = t.getMonth() + 1, a = t.getFullYear();
  let melhor = null;
  for (const s of TEMPORADAS) if (s.vale(d, m, a, t) && (!melhor || s.prio > melhor.prio)) melhor = s;
  return melhor ? melhor.id : null;
}

/** A temporada de agora, com o "?temporada=natal" da URL pra testar. */
export function temporadaAgora() {
  try {
    const f = new URLSearchParams(location.search).get('temporada');
    if (f) return f === 'nenhuma' ? null : f;
  } catch { /* fora do navegador */ }
  return temporadaDe(new Date());
}
