// 3.0.8 (JF, 17/12: "exemplos de pagamentos avulsos pra testarmos se o app reconhece"): código Pix copia e cola,
// comprovante de Pix Automático, Pix pra MEI e "assinei o game pass". Códigos montados aqui, com dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerPixCopiaECola, lerNotificacao } from '../js/caos/notificacao.js';
import { nomeDaRazaoSocial } from '../js/caos/economia.js';
import { entender, responder } from '../js/caos/conversa.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const tlv = (id, v) => id + String(v.length).padStart(2, '0') + v;
const pix = ({ valor, nome, cidade, rec }) => '000201' + tlv('26', tlv('00', 'br.gov.bcb.pix') + tlv('01', 'chave-de-teste'))
  + '52040000' + '5303986' + (valor ? tlv('54', valor) : '') + '5802BR' + tlv('59', nome) + tlv('60', cidade)
  + tlv('62', tlv('05', '***')) + (rec ? tlv('80', tlv('00', 'br.gov.bcb.pix') + tlv('25', 'pix.exemplo.com/rec/TESTE')) : '') + '6304ABCD';
const op = { today: '2026-12-17', categories: DEFAULT_CATEGORIES };
const dados = { expenses: [], accounts: [], categories: DEFAULT_CATEGORIES, compromissos: [], incomes: [] };

test('lê o código Pix: quem recebe, cidade, valor e Pix Automático', () => {
  assert.deepEqual(lerPixCopiaECola(pix({ nome: 'Ebanx LTDA.', cidade: 'CURITIBA', rec: true })),
    { nome: 'Ebanx', cidade: 'Curitiba', valorCents: null, automatico: true });
  assert.deepEqual(lerPixCopiaECola(pix({ valor: '19.90', nome: '12.345.678 MARIA EXEMPLO TESTE', cidade: 'VITORIA' })),
    { nome: 'Maria Exemplo Teste', cidade: 'Vitoria', valorCents: 1990, automatico: false });
  assert.equal(lerPixCopiaECola('gastei 30 no mercado'), null);
});

test('código Pix colado no Chat: com valor vira proposta no Pix; sem valor explica e pede o valor', () => {
  const r1 = entender(pix({ valor: '19.90', nome: 'PADARIA EXEMPLO', cidade: 'SERRA' }), op);
  assert.equal(r1.intent, 'pix_codigo');
  const x1 = responder(r1, dados, { today: '2026-12-17' });
  assert.equal(x1.acao.amountCents, 1990);
  assert.equal(x1.acao.forma, 'pix');
  const x2 = responder(entender(pix({ nome: 'Ebanx LTDA.', cidade: 'CURITIBA', rec: true }), op), dados, { today: '2026-12-17' });
  assert.equal(x2.acao, undefined);
  assert.match(x2.fato, /Pix Automático/);
  assert.match(x2.fato, /não traz o valor/);
});

test('comprovante "Você pagou R$ 23,79" de Pix Automático: a loja não vira "R$ 23" e avisa que repete', () => {
  const n = lerNotificacao('Você pagou R$ 23,79 Esse Pix Automático vai ser pago todo domingo.', '2026-12-17');
  assert.equal(n.valorCents, 2379);
  assert.equal(n.loja.nome, 'Pix Automático');
  assert.equal(n.frequencia, 'semanal');
  const x = responder(entender('Você pagou R$ 23,79 Esse Pix Automático vai ser pago todo domingo.', op), dados, { today: '2026-12-17' });
  assert.match(x.fato, /Toda semana/);
});

test('Pix pra MEI: o CNPJ da frente sai do nome', () => {
  assert.equal(nomeDaRazaoSocial('12.345.678 MARIA EXEMPLO TESTE'), 'Maria Exemplo Teste');
  assert.equal(nomeDaRazaoSocial('PADARIA EXEMPLO'), 'PADARIA EXEMPLO');
});

test('"assinei o game pass ultimate 76,90" é gasto em Assinaturas de jogos', () => {
  for (const f of ['assinei o game pass ultimate 76,90', 'assinei a netflix 39,90 por mês', 'renovei o game pass essential 43,90']) {
    const r = entender(f, op);
    assert.equal(r.intent, 'registrar_gasto', f);
  }
  assert.equal(entender('assinei o game pass ultimate 76,90', op).categoria?.id, 'assin-jogos');
});

test('Moovit+ (app de ônibus) é assinatura, na casa do Uber One; nome com + grudado entende', () => {
  for (const f of ['assinei o moovit+ 9,90', 'moovit+ 59,90', 'paguei 59,90 do moovit plus anual', 'assinatura do moovit 9,90', 'uber one 9,90']) {
    const r = entender(f, op);
    assert.equal(r.intent, 'registrar_gasto', f);
    assert.equal(r.categoria?.id, 'clubes-apps', f);
  }
  assert.equal(entender('disney+ 33,90', op).categoria?.id, 'streaming');
  assert.equal(entender('meli+ 19,90', op).categoria?.id, 'clubes-apps');
  assert.equal(entender('exame no a+ medicina 200', op).intent, 'registrar_gasto');
  assert.equal(entender('quanto é 2+2', op).intent, 'conta');
});
