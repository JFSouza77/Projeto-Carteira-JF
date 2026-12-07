// 2.5.6 (JF, 07/12): extrato em PDF. As linhas imitam o jeito que o js/pdf.js entrega (colunas separadas por 3 espaços)
// no layout de cada banco. Nomes, valores e números são INVENTADOS (nada de dado real no repositório).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerExtratoPdf, prepararImportacao, lerExtrato } from '../js/extrato.js';
import { montarLinhas } from '../js/pdf.js';

const MP = [
  'EXTRATO DE CONTA',
  'Maria Teste da Silva',
  'CPF/CNPJ: 00000000000   Agência: 1   Conta: 99999999',
  'Periodo: De 01-12-2026 al 06-12-2026',
  'Entradas: R$ 1.000,02',
  'Saldo inicial: R$ 0,00   Saldo final: R$ 150,00',
  'Saidas: R$ -850,02',
  'DETALHE DOS MOVIMENTOS',
  'Data   Descrição   ID da operação   Valor   Saldo',
  'Pix recebido EMPRESA FICTICIA',
  '03-12-2026   111111111111   R$ 1.000,00   R$ 1.000,00',
  'LTDA',
  '04-12-2026   Rendimentos   222222222222   R$ 0,02   R$ 1.000,02',
  'Pix enviado Maria Teste da',
  '04-12-2026   333333333333   R$ -300,00   R$ 700,02',
  'Silva',
  'Reserva por gasto Cofrinho',
  '04-12-2026   444444444444   R$ -5,00   R$ 695,02',
  'Mercado Livre',
  '05-12-2026   Pagamento Supermercado Exemplo   555555555555   R$ -545,02   R$ 150,00',
  '1/2',
];

test('Mercado Pago (descrição centralizada): data, valor, descrição em 2 linhas e o id da operação', () => {
  const r = lerExtratoPdf(MP);
  assert.equal(r.banco, 'Mercado Pago');
  assert.equal(r.titular, 'Maria Teste da Silva');
  assert.deepEqual(r.itens.map(i => [i.data, i.valorCents, i.descricao]), [
    ['2026-12-03', 100000, 'Pix recebido EMPRESA FICTICIA LTDA'],
    ['2026-12-04', 2, 'Rendimentos'],
    ['2026-12-04', -30000, 'Pix enviado Maria Teste da Silva'],
    ['2026-12-04', -500, 'Reserva por gasto Cofrinho Mercado Livre'],
    ['2026-12-05', -54502, 'Pagamento Supermercado Exemplo'],
  ]);
  assert.equal(r.itens[0].idBanco, 'Mercado Pago:111111111111');
});

test('Mercado Pago na conferência: Pix pra si mesmo e cofrinho vêm desmarcados; rendimento e salário entram', () => {
  const r = lerExtratoPdf(MP);
  const l = prepararImportacao(r, { id: 'c1', tipo: 'conta' }, { categoria: () => 'mercado', categories: [{ id: 'mercado' }, { id: 'outros' }], today: '2026-12-07' });
  assert.deepEqual(l.map(x => [x.tipo, x.marcado, x.motivo]), [
    ['entrada', true, ''],
    ['entrada', true, ''],
    ['gasto', false, 'entre contas suas'],
    ['gasto', false, 'entre contas suas'],
    ['gasto', true, ''],
  ]);
  assert.equal(l[1].sourceId, 'rendimento');
});

test('Banestes (dia sem mês, "DEZ/26" embaixo, valor na linha de baixo e data dentro da descrição)', () => {
  const r = lerExtratoPdf([
    'Extrato de Conta Corrente',
    'SALDO TOTAL   ENTRADAS E SAÍDAS',
    'R$   1.234,56   R$ 1,92',
    'Agência: 100 - CIDADE   Conta: 1234567-8',
    'Cliente: MARIA TESTE DA SILVA   Período: 01/12/2026 à 07/12/2026',
    'Data   Lançamento   Valor (R$)',
    'Saldo Anterior   1.320,34',
    '01   Rendimento de Resgate   1,92',
    'DEZ/26   Pix Enviado 01/12/2026-14:23:23 1261286451262   LOJA FICTICIA INSTITUICAO DE',
    'PAGAMENTO LT   - 87,70',
    '03   Compra no Debito Padaria Exemplo   12,50 D',
    'Saldos',
    'Saldo Conta/Rende+   1.234,56',
    'Rendimento Previsto Rende+   10,00',
    'Saldo Total   1.244,56',
  ]);
  assert.equal(r.banco, 'Banestes');
  assert.equal(r.titular, 'MARIA TESTE DA SILVA');
  assert.deepEqual(r.itens.map(i => [i.data, i.valorCents, i.descricao]), [
    ['2026-12-01', 192, 'Rendimento de Resgate'],
    ['2026-12-01', -8770, 'Pix Enviado LOJA FICTICIA INSTITUICAO DE PAGAMENTO LT'],
    ['2026-12-03', -1250, 'Compra no Debito Padaria Exemplo'],
  ]);
  const l = prepararImportacao(r, { id: 'b', tipo: 'conta' }, { categories: [{ id: 'outros' }], today: '2026-12-07' });
  assert.equal(l[0].marcado, true, 'rendimento de resgate não é "entre contas"');
});

test('PicPay (dia por extenso, hora na linha, resto da descrição embaixo, fatura e troco guardado)', () => {
  const r = lerExtratoPdf([
    'Maria Teste da Silva',
    'CPF: 000.000.000-00 Agência: 0001 Conta: 00000000-0   PicPay',
    'Extrato de conta',
    'Período   Saldo final do período',
    '7 de novembro de 2026 a   R$ 47,00',
    '6 de dezembro de 2026',
    '04 de dezembro 2026   Saldo ao final do dia: R$ 47,00',
    'Hora   Tipo   Origem / Destino   Forma de pagamento   Valor',
    '13:25   Troco guardado   No cofrinho Viagem do   Com saldo   -R$ 1,28',
    'Mês',
    '13:25   Pagamento realizado   Fatura PicPay Card   Com saldo   -R$ 400,00',
    '13:22   Pix recebido   Maria Teste da   +R$ 500,00',
    'Silva',
    '21 de novembro 2026   Saldo ao final do dia: R$ 28,00',
    'Hora   Tipo   Origem / Destino   Forma de pagamento   Valor',
    '14:16   Pix enviado   LOJA FICTICIA PAGAMENTOS   Com saldo + cartão   -R$ 42,90',
    'LTDA',
    'Documento emitido em:   PicPay Serviços S/A   1 de 2',
  ]);
  assert.equal(r.banco, 'PicPay');
  assert.deepEqual(r.itens.map(i => [i.data, i.valorCents, i.descricao]), [
    ['2026-12-04', -128, 'Troco guardado No cofrinho Viagem do Mês'],
    ['2026-12-04', -40000, 'Pagamento realizado Fatura PicPay Card'],
    ['2026-12-04', 50000, 'Pix recebido Maria Teste da Silva'],
    ['2026-11-21', -4290, 'Pix enviado LOJA FICTICIA PAGAMENTOS LTDA'],
  ]);
  const l = prepararImportacao(r, { id: 'p', tipo: 'conta' }, { categories: [{ id: 'outros' }], today: '2026-12-07' });
  assert.deepEqual(l.map(x => x.motivo), ['entre contas suas', 'pagamento da fatura', 'entre contas suas', '']);
});

test('PDF sem texto ou sem lançamento: explica o que fazer', () => {
  assert.throws(() => lerExtratoPdf([]), /não tem texto/);
  assert.throws(() => lerExtratoPdf(['Informe de Rendimentos', 'Ano Calendário de 2025']), /não achei os lançamentos/);
  assert.throws(() => lerExtrato('%PDF-1.4 ...', 'x.pdf'), /PDF/);
});

test('montarLinhas: pedaços na mesma altura viram uma linha, e vão grande vira troca de coluna', () => {
  const linhas = montarLinhas([
    { s: 'R$ 10,00', x: 400, y: 700, w: 40, h: 8 },
    { s: '03-12-2026', x: 50, y: 700.5, w: 45, h: 8 },
    { s: 'Pix', x: 120, y: 700, w: 12, h: 8 },
    { s: 'recebido', x: 134, y: 700, w: 35, h: 8 },
    { s: 'Linha de cima', x: 50, y: 720, w: 60, h: 8 },
  ]);
  assert.deepEqual(linhas, ['Linha de cima', '03-12-2026   Pix recebido   R$ 10,00']);
});
