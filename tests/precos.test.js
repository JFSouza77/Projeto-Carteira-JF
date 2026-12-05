// C.A.O.S. 3.0.0 (JF, 05/12, no mercado): comparar preço por quantidade, sem IA.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerComparacaoPreco, textoComparacaoPreco } from '../js/caos/precos.js';
import { entender, responder } from '../js/caos/conversa.js';

test('Toddy: saco 400 g por 18 × pote 450 g por 16 → pote ganha', () => {
  const c = lerComparacaoPreco('saco de toddy 400g 18 reais ou pote 450g por 16');
  assert.equal(c.opcoes.length, 2);
  assert.deepEqual(c.opcoes.map(o => [o.qtd, o.preco]), [[400, 1800], [450, 1600]]);
  const txt = textoComparacaoPreco(c);
  assert.match(txt, /🥇 Pote: 450 g por R\$ 16,00 → R\$ 35,56 o kg/);
  assert.match(txt, /R\$ 45,00 o kg/);
  assert.match(txt, /nem pensa/);
});

test('2 de 1 litro a 5 cada × 2 litros por 11', () => {
  const c = lerComparacaoPreco('2 de 1 litro a 5 cada ou 1 de 2 litros por 11');
  assert.deepEqual(c.opcoes.map(o => [o.qtd, o.preco]), [[2000, 1000], [2000, 1100]]);
  assert.match(textoComparacaoPreco(c), /Levando 2, dá 2 L por R\$ 10,00/);
});

test('latas × garrafa, rolos, vírgula e decimal', () => {
  const c = lerComparacaoPreco('6 latas de 350ml por 21 ou 2l por 9');
  assert.deepEqual(c.opcoes.map(o => o.qtd), [2100, 2000]);
  assert.match(textoComparacaoPreco(c), /menor sai mais em conta/);
  assert.equal(lerComparacaoPreco('qual melhor 500 g por 10, 1 kg por 19,90').opcoes[1].preco, 1990);
  assert.match(textoComparacaoPreco(lerComparacaoPreco('papel 12 rolos por 20 ou 4 rolos por 7')), /a unidade/);
  assert.match(textoComparacaoPreco(lerComparacaoPreco('1 kg por 10 ou 500g por 5')), /na mesma/);
});

test('peso × volume não mistura; gasto e conversa comum não viram comparação', () => {
  assert.match(textoComparacaoPreco(lerComparacaoPreco('400g por 10 ou 1l por 8')), /não fecha/);
  assert.equal(lerComparacaoPreco('gastei 30 no mercado'), null);
  assert.equal(lerComparacaoPreco('quanto gastei esse mes'), null);
  assert.equal(lerComparacaoPreco('3500 no mercado livre ou 3400 na amazon'), null);
});

test('no chat: "saco" de produto não vira desabafo e a resposta sai sem IA', () => {
  const i = entender('Saco de Toddy 400g R$18 ou pote 450g R$16?');
  assert.equal(i.intent, 'comparar_preco');
  const r = responder(i, { expenses: [], incomes: [], accounts: [], categories: [], budgets: {} }, { today: '2026-12-05' });
  assert.match(r.fato, /Pote/);
  assert.equal(r.avatar, 'compras_demais'); // Sacoleiro (JF, 05/12)
  const u = responder(entender('papel 12 rolos por 20 ou 4 rolos por 7'), { expenses: [], incomes: [], accounts: [], categories: [], budgets: {} }, { today: '2026-12-05' });
  assert.equal(u.avatar, 'conta');
});

// 2.5.5 (JF, 05/12, "Brasa Urbana" às 22h34): o horário ajuda a achar a categoria
import { palpitePelaHora, DEFAULT_CATEGORIES } from '../js/engine.js';
test('palpite pela hora: à noite, nome desconhecido e valor de lanche → restaurante', () => {
  assert.equal(palpitePelaHora({ nome: 'Recanto do Zé', hora: 22, valorCents: 2500 }), 'restaurante');
  assert.equal(palpitePelaHora({ nome: 'Recanto do Zé', hora: 2, valorCents: 2500 }), 'restaurante');
  assert.equal(palpitePelaHora({ nome: 'Recanto do Zé', hora: 15, valorCents: 2500 }), null);
  assert.equal(palpitePelaHora({ nome: 'Recanto do Zé', hora: 22, valorCents: 25000 }), null);
  assert.equal(palpitePelaHora({ nome: 'Auto Posto Central', hora: 22, valorCents: 5000 }), null);
  assert.equal(palpitePelaHora({ nome: '', hora: 22, valorCents: 5000 }), null);
});
test('no chat: nome com cara de comida e o horário da noite', () => {
  const d = { expenses: [], incomes: [], accounts: [], categories: DEFAULT_CATEGORIES, budgets: {} };
  const diz = (f, h) => responder(entender(f, { categories: DEFAULT_CATEGORIES }), d, { today: '2026-12-05', now: new Date(2026, 11, 5, h, 34).getTime() });
  assert.equal(diz('gastei 25 na brasa urbana', 15).acao.categoryId, 'restaurante');
  assert.equal(diz('paguei 32 no espetinho do ze', 12).acao.categoryId, 'restaurante');
  const r = diz('gastei 25 no recanto do ze', 22);
  assert.equal(r.acao.categoryId, 'restaurante');
  assert.match(r.dica, /Pelo horário \(22h34\)/);
  assert.equal(diz('gastei 25 no recanto do ze', 15).acao.categoryId, 'outros');
  assert.notEqual(diz('gastei 80 no espetaculo do circo', 21).acao.categoryId, 'restaurante');
});

// 2.5.6 (JF, 05/12): gasto tarde da noite ganha um comentário (gremlins, carteira que não dorme), um por noite
test('comentário da noite: 22h e madrugada, só no primeiro gasto em 3 h', () => {
  const d = { expenses: [], incomes: [], accounts: [], categories: DEFAULT_CATEGORIES, budgets: {} };
  const diz = (h, dd = d) => responder(entender('gastei 30 no mercado', { categories: DEFAULT_CATEGORIES }), dd, { today: '2026-12-05', now: new Date(2026, 11, 5, h, 10).getTime() });
  assert.ok(!/gremlins|madrugada|horário|tarde|relógio|lanche|02h|23h|22h/i.test(diz(15).dica || ''));
  assert.ok(diz(23).dica);
  const madr = diz(2).dica;
  assert.ok(madr && madr.length > 20);
  const agora = new Date(2026, 11, 5, 2, 10).getTime();
  const outro = { ...d, expenses: [{ id: 'x', amountCents: 100, categoryId: 'mercado', date: '2026-12-05', createdAt: agora - 3600_000 }] };
  assert.equal(diz(2, outro).dica || null, null);
});

test('comentário do horário: manhã cedo e fim do dia; à tarde, nada', () => {
  const d = { expenses: [], incomes: [], accounts: [], categories: DEFAULT_CATEGORIES, budgets: {} };
  const diz = h => responder(entender('gastei 30 no mercado', { categories: DEFAULT_CATEGORIES }), d, { today: '2026-12-05', now: new Date(2026, 11, 5, h, 10).getTime() }).dica || '';
  assert.match(diz(7), /dia|manhã|cedo|Madrugou|Café/i);
  assert.match(diz(20), /dia|controle/i);
  assert.equal(diz(14), '');
});
