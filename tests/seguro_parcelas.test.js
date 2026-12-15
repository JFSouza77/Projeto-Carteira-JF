// 3.8.8 (JF, 15/12: "o aplicativo precisa entender primeira parcela do seguro, 15ª parcela do seguro, o seguro está
// quitado"). Dados inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { conversar } from '../js/caos/index.js';
import { acharValor, parcelaDoTexto, compromissoDoTexto } from '../js/caos/conversa.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';
import { redeDoTexto } from '../js/caos/economia.js';

const seguro = { id: 'c1', nome: 'Seguro do carro', valorCents: 25000, tipo: 'conta', categoryId: 'contas', dia: 10, cadaMeses: 1, inicioMes: '2025-10', ativo: true, vezes: 24, createdAt: Date.parse('2026-12-01T12:00:00') };
const academia = { id: 'c2', nome: 'Academia', valorCents: 9000, tipo: 'conta', categoryId: 'contas', dia: 5, cadaMeses: 1, inicioMes: '2026-01', ativo: true, createdAt: Date.parse('2026-12-01T12:00:00') };
const base = (compromissos = []) => ({ accounts: [], expenses: [], incomes: [], categories: DEFAULT_CATEGORIES, transferencias: [], compromissos });
const fala = (t, dados = base()) => {
  const r = conversar(t, dados, { today: '2026-12-15', memory: {}, mood: 'suave', rng: () => 0.3, perfil: {} });
  return { acao: r.fala?.acao || null, texto: r.fala?.texto || '' };
};

test('o número da parcela não vira valor', () => {
  assert.equal(acharValor('paguei a 15ª parcela do seguro 250'), 25000);
  assert.equal(acharValor('paguei a 15ª parcela do seguro'), null);
  assert.equal(acharValor('parcela 3 de 10 do carro 900'), 90000);
  assert.equal(acharValor('recebi meu 13º de 2500'), 250000); // o 13º continua de fora
});

test('lê qual parcela a frase diz', () => {
  assert.deepEqual(parcelaDoTexto('15ª parcela do seguro'), { n: 15, de: null, ultima: false });
  assert.deepEqual(parcelaDoTexto('parcela 3 de 10'), { n: 3, de: 10, ultima: false });
  assert.equal(parcelaDoTexto('primeira parcela do seguro').n, 1);
  assert.equal(parcelaDoTexto('paguei a última parcela').ultima, true);
  assert.equal(parcelaDoTexto('gastei 30 no mercado'), null);
});

test('acha o compromisso pelo pedaço do nome, sem chutar no empate', () => {
  assert.equal(compromissoDoTexto('paguei o seguro', [seguro, academia])?.id, 'c1');
  assert.equal(compromissoDoTexto('paguei a conta', [seguro, academia]), null);
  const outro = { ...seguro, id: 'c3', nome: 'Seguro da casa' };
  assert.equal(compromissoDoTexto('paguei o seguro', [seguro, outro]), null);
  assert.equal(compromissoDoTexto('paguei o seguro da casa', [seguro, outro])?.id, 'c3');
});

test('"paguei a 15ª parcela do seguro" lança o compromisso, com a parcela na nota', () => {
  const { acao, texto } = fala('paguei a 15ª parcela do seguro', base([seguro]));
  assert.match(texto, /Seguro do carro \(parcela 15 de 24\)/);
  assert.match(texto, /R\$\s250,00/);
  assert.doesNotMatch(texto, /R\$\s15,00/);
  if (acao) { assert.equal(acao.compromissoId, 'c1'); assert.equal(acao.amountCents, 25000); }
});

test('"15ª parcela do seguro 260" usa o valor dito; sem compromisso, anota 260 (nunca 15)', () => {
  assert.match(fala('15a parcela do seguro 260', base([seguro])).texto, /parcela 15 de 24.*R\$\s260,00/);
  const sem = fala('paguei a 15ª parcela do seguro 250').texto;
  assert.match(sem, /R\$\s250,00/);
  assert.doesNotMatch(sem, /R\$\s15,00/);
  assert.match(fala('15ª parcela do seguro').texto, /Quanto foi/);
});

test('última parcela avisa que encerra o compromisso', () => {
  assert.match(fala('paguei a última parcela do seguro', base([seguro])).texto, /É a última!.*encerro o compromisso/);
});

test('"o seguro está quitado" propõe encerrar; sem compromisso, só comemora', () => {
  const { acao, texto } = fala('o seguro está quitado', base([seguro]));
  assert.equal(acao?.tipo, 'encerrar_compromisso');
  assert.equal(acao.id, 'c1');
  assert.match(texto, /uma conta a menos/);
  assert.equal(fala('quitei o seguro do carro', base([seguro])).acao?.tipo, 'encerrar_compromisso');
  const sem = fala('o seguro está quitado');
  assert.equal(sem.acao, null);
  assert.match(sem.texto, /dívida a menos.*nada pra encerrar/s);
  // com valor é pagamento do mês, não encerramento
  assert.notEqual(fala('quitei o aluguel 1500').acao?.tipo, 'encerrar_compromisso');
});

test('shoppings do ES e tags de carro ganham dica, sem preço; o restaurante vem antes do shopping', () => {
  assert.equal(redeDoTexto('estacionamento no shopping vitoria').nome, 'Shopping Vitória');
  assert.equal(redeDoTexto('almoço no divino fogão do shopping vitória').nome, 'Divino Fogão');
  assert.equal(redeDoTexto('pedágio 8,80').nome, 'Tag de pedágio');
  assert.equal(redeDoTexto('mensalidade da conectcar').nome, 'ConectCar');
  assert.match(fala('pedagio 8,80').texto, /tag no carro/);
  assert.doesNotMatch(fala('estacionamento 12 pago com tag').texto, /tag no carro/); // já usa tag
  assert.match(fala('almocei 45 no divino fogao do shopping vitoria').texto, /R\$\s45,00.*Clube Divino/s);
  for (const n of ['Shopping Vitória', 'Sem Parar', 'ConectCar', 'Veloe', 'Taggy', 'Tag de pedágio']) {
    assert.doesNotMatch(redeDoTexto(n === 'Tag de pedágio' ? 'pedagio' : n).dica, /R\$ ?\d/, `${n}: sem preço`);
  }
});

// 2.9.9.9.7 (JF, 15/12: notificação do cartão de um estacionamento com a legenda "Estacionamento do Shopping Vitória")
import { descricaoDaLegenda, dicaDaCompra } from '../js/caos/economia.js';
import { categoriaPeloNome } from '../js/caos/conversa.js';
test('a legenda que conta o gasto vira descrição; a de pagamento não', () => {
  assert.equal(descricaoDaLegenda('Estacionamento do Shopping Vitória'), 'Estacionamento do Shopping Vitória');
  assert.equal(descricaoDaLegenda('estacionamento do shopping vitória no crédito do Banco Teste'), 'Estacionamento do shopping vitória');
  assert.equal(descricaoDaLegenda('Cartão Banco Teste'), '');
  assert.equal(descricaoDaLegenda('pix do nubank'), '');
  assert.equal(descricaoDaLegenda('explica esse print'), '');
  assert.equal(categoriaPeloNome(descricaoDaLegenda('Estacionamento do Shopping Vitória'), DEFAULT_CATEGORIES), 'transporte');
  assert.equal(categoriaPeloNome('Parking Exemplo Locacao E Ser', DEFAULT_CATEGORIES), null); // o nome da empresa sozinho não diz
  assert.match(dicaDaCompra({ texto: 'Parking Exemplo · Estacionamento do Shopping Vitória', data: '2026-12-15' }), /SV Privilège/);
});

// 2.9.9.9.8 (JF, 15/12: o aviso diz "Cartão C6 Mastercard": "só não fala se foi crédito, débito, Pix… tem que perguntar")
import { cartaoSemTipo, pagamentoDoPrint } from '../js/caos/economia.js';
import { seguirPagamento } from '../js/caos/conversa.js';
import { createAccount, createCartao } from '../js/engine.js';
test('aviso que diz só "cartão" pergunta a forma; o banco do print escolhe a conta depois', () => {
  assert.equal(cartaoSemTipo('Cartão Banco Teste Mastercard'), true);
  assert.equal(cartaoSemTipo('Crédito final 1234'), false);
  assert.equal(cartaoSemTipo('Cartão de débito Banco Teste'), false);
  const pp = pagamentoDoPrint({ pagamento: 'Cartão Banco Teste Mastercard', forma: 'credito', banco: 'Banco Teste', tipo: 'cartao' });
  assert.equal(pp.semTipo, true);
  assert.doesNotMatch(pp.print, /credito|cart/i);
  // pedido de loja online segue como antes
  assert.equal(pagamentoDoPrint({ pagamento: 'Mastercard final 1234', forma: 'credito', tipo: 'pedido' }).semTipo, undefined);
  const k = createCartao({ bank: 'Banco Teste', limiteCents: 300000, fechamentoDia: 1, vencimentoDia: 11 });
  const a = createAccount({ bank: 'Banco Teste', balanceCents: 50000 });
  const n = createAccount({ bank: 'Nubank', balanceCents: 50000 });
  const dados = { accounts: [k, a, n], categories: DEFAULT_CATEGORIES };
  const acao = { tipo: 'registrar_gasto', amountCents: 1000, categoryId: 'transporte', date: '2026-12-15', note: 'Parking Exemplo', bancoDica: pp.print };
  assert.match(seguirPagamento(acao, dados).fato, /Pagou como/);
  const deb = seguirPagamento({ ...acao, forma: 'debito' }, dados);
  assert.equal(deb.acao.accountId, a.id);
  assert.equal(deb.acao.bancoDica, undefined);
});

// 2.9.9.9.9 (JF, 15/12, recibo da Uber pago com "Apple Pay Visa ••••1234") e o "Teste, De qual banco saiu?"
test('com o apelido na frente, "De qual banco saiu?" vira minúscula', () => {
  const k = createCartao({ bank: 'Banco Teste', limiteCents: 300000, fechamentoDia: 1, vencimentoDia: 11 });
  const a = createAccount({ bank: 'Banco Teste', balanceCents: 50000 });
  const n = createAccount({ bank: 'Nubank', balanceCents: 50000 });
  const dados = { accounts: [k, a, n], categories: DEFAULT_CATEGORIES, expenses: [], incomes: [], compromissos: [] };
  let mem = {};
  const textos = [];
  for (const nomeVez of [0, 1]) for (const [i, m] of ['gastei 30 no mercado', 'débito'].entries()) {
    if (i === 0) mem = { nomeVez };
    const r = conversar(m, dados, { today: '2026-12-15', memory: mem, mood: 'suave', rng: () => 0.3, perfil: { apelido: 'Teste' } });
    textos.push(r.fala.texto);
    mem = { ...r.memoria, ...(r.fala.aguardar ? { aguardando: { ...r.fala.aguardar, em: Date.now() } } : {}) };
  }
  assert.ok(textos.some(t => /^Teste, de qual banco saiu/.test(t)), textos.join(' | '));
  for (const t of textos) assert.doesNotMatch(t, /Teste, De /);
});
