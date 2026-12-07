// 3.1.9 (JF, 07/12): "pode revisar e separar, leves e pesadas" e "me senti ofendido… pode passar esse feedback"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversar, reagir, zoeirasNaFala } from '../js/caos/index.js';
import { GERADORES } from '../js/caos/falas.js';

test('toda zoeira pesada (Ácido) tem a leve ao lado, e as duas em múltiplos de 5', () => {
  for (const [g, def] of Object.entries(GERADORES)) {
    if (g === 'cutucada') continue; // a cutucada é o 2º balão do Ácido, de propósito
    for (const [slot, b] of Object.entries(def)) {
      if (slot === 'moldes' || !b || Array.isArray(b) || !b.humor_acido) continue;
      assert.ok(b.zoeira_leve?.length, `${g}.${slot} sem zoeira leve`);
      assert.equal(b.zoeira_leve.length % 5, 0, `${g}.${slot} leve`);
      assert.equal(b.humor_acido.length % 5, 0, `${g}.${slot} pesada`);
    }
  }
});

test('nada de palavrão na zoeira (núcleo: nunca falar palavrão)', () => {
  const todas = Object.values(GERADORES).flatMap(def => Object.values(def).filter(b => b && !Array.isArray(b)).flatMap(b => [...(b.zoeira_leve || []), ...(b.humor_acido || [])]));
  for (const t of todas) assert.doesNotMatch(t, /\b(porra|caralho|merda|puta|fdp|bosta|cacete|krl)\b/i, t);
});

const now = Date.UTC(2026, 11, 7, 15);
const dados = { expenses: [], incomes: [], accounts: [], categories: [], budgets: {}, compromissos: [], planos: [] };
const ev = { type: 'credito_pesado', pct: 80, totalCents: 150000, count: 5 };

function falaComPiada() {
  let mem;
  for (let i = 0; i < 80; i++) {
    const r = reagir([ev], { mood: 'acido', memory: mem, now: now + i * 1e8 });
    mem = r.memoria;
    if (zoeirasNaFala(r.fala.texto).length) return { r, mem, quando: now + i * 1e8 };
  }
  throw new Error('não saiu piada');
}

test('"me senti ofendido": pede desculpa, a piada sai da lista e o reporte leva só a piada e o tipo', () => {
  const { r, mem, quando } = falaComPiada();
  const piada = zoeirasNaFala(r.fala.texto)[0].t;
  const o = conversar('me senti ofendido com isso', dados, { mood: 'acido', memory: mem, now: quando + 60_000, perfil: { apelido: 'Fulano' } });
  assert.match(o.fala.texto, /desculpa|foi mal/i);
  assert.equal(o.fala.feedback.tipo, 'ofendeu');
  assert.equal(o.fala.feedback.evento, 'credito_pesado');
  assert.deepEqual(o.fala.feedback.trechos, [piada]);
  assert.ok(!JSON.stringify(o.fala.feedback).includes('Fulano'));
  assert.ok(o.memoria.vetadas.includes(piada));
  // a piada não volta mais com essa pessoa
  let m = o.memoria;
  for (let i = 0; i < 80; i++) {
    const x = reagir([ev], { mood: 'acido', memory: m, now: quando + (i + 2) * 1e8 });
    m = x.memoria;
    assert.ok(!x.fala.texto.includes(piada.replace(/\{\w+\}.*/, '')), x.fala.texto);
  }
});

test('"essa foi boa" depois de uma piada vira reporte de que gostou; sem piada antes, conversa normal', () => {
  const { mem, quando } = falaComPiada();
  const o = conversar('kkkkk essa foi boa', dados, { mood: 'acido', memory: mem, now: quando + 60_000 });
  assert.equal(o.fala.feedback.tipo, 'gostou');
  const sem = conversar('essa foi boa', dados, { mood: 'acido', now });
  assert.ok(!sem.fala.feedback);
});
