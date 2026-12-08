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

test('Mercado Pago na conferência: Pix pra si mesmo vem desmarcado; cofrinho vai pro cofrinho; rendimento e salário entram', () => {
  const r = lerExtratoPdf(MP);
  const l = prepararImportacao(r, { id: 'c1', tipo: 'conta' }, { categoria: () => 'mercado', categories: [{ id: 'mercado' }, { id: 'outros' }], today: '2026-12-07' });
  assert.deepEqual(l.map(x => [x.tipo, x.marcado, x.motivo]), [
    ['entrada', true, ''],
    ['entrada', true, ''],
    ['gasto', false, 'entre contas suas'],
    ['gasto', true, ''], // 2.8.4.3 (JF, 08/12): "Reserva por gasto Cofrinho" vai pro cofrinho do banco
    ['gasto', true, ''],
  ]);
  assert.equal(l[3].cofrinho, 'ida');
  assert.equal(l[3].destino, 'vai pro cofrinho');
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
  assert.deepEqual(l.map(x => x.motivo), ['', 'pagamento da fatura', 'entre contas suas', '']);
  assert.equal(l[0].cofrinho, 'ida'); // 2.8.4.3: "Troco guardado No cofrinho" vai pro cofrinho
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

// 2.5.6.1 (JF, 07/12: "período atual de cada banco, cada um no seu quadrado, gasto de cartão pro cartão certo")
import { contaCertaDoExtrato, cartaoDoBanco, totaisDoExtrato, mesmoBanco } from '../js/extrato.js';

test('período, saldo do fim e quanto entrou/saiu', () => {
  const r = lerExtratoPdf(MP);
  assert.deepEqual(r.periodo, { inicio: '2026-12-01', fim: '2026-12-06' });
  assert.deepEqual(r.saldoFinal, { cents: 15000, data: '2026-12-06' });
  assert.deepEqual(totaisDoExtrato(r), { entrou: 100002, saiu: 85002 });
});

test('Banestes: o saldo do fim é o "Saldo Conta" (sem o rendimento previsto)', () => {
  const r = lerExtratoPdf([
    'Cliente: MARIA TESTE   Período: 01/12/2026 à 07/12/2026', 'Banestes',
    '01   Rendimento de Resgate   1,92', 'DEZ/26',
    'Saldo Conta/Rende+   1.234,56', 'Rendimento Previsto Rende+   10,00', 'Saldo Total   1.244,56',
  ]);
  assert.deepEqual(r.saldoFinal, { cents: 123456, data: '2026-12-07' });
});

test('PicPay: "Saldo final do período" com o valor embaixo; compra no crédito vai pro cartão do PicPay', () => {
  const r = lerExtratoPdf([
    'Maria Teste', 'PicPay', 'Período   Saldo final do período', '7 de novembro de 2026 a   R$ 47,00', '6 de dezembro de 2026',
    '04 de dezembro 2026   Saldo ao final do dia: R$ 47,00',
    '13:25   Compra   LOJA EXEMPLO   Cartão de crédito   -R$ 30,00',
    '13:20   Pix enviado   PADARIA EXEMPLO   Com saldo + cartão   -R$ 10,00',
    '13:10   Pix enviado   MERCADO EXEMPLO   Com saldo   -R$ 5,00',
  ]);
  assert.equal(r.saldoFinal.cents, 4700);
  assert.deepEqual(r.itens.map(i => i.cartao || ''), ['credito', 'misto', '']);
  const contas = [{ id: 'pp', bank: 'PicPay', tipo: 'conta' }, { id: 'ppc', bank: 'PicPay', tipo: 'cartao' }, { id: 'nu', bank: 'Nubank', tipo: 'cartao' }];
  const l = prepararImportacao(r, contas[0], { categories: [{ id: 'outros' }], today: '2026-12-07', accounts: contas });
  assert.deepEqual(l.map(x => [x.contaId, x.destino || '']), [['ppc', 'vai pro cartão'], ['pp', 'saldo + cartão: confira'], ['pp', '']]);
});

test('extrato de outro banco: vai pra conta certa (corrente primeiro); sem a conta, avisa', () => {
  const contas = [
    { id: 'b1', bank: 'Banestes', tipo: 'conta', subtipo: 'poupanca' },
    { id: 'b2', bank: 'Banestes', tipo: 'conta', subtipo: 'corrente' },
    { id: 'mp', bank: 'Mercado Pago', tipo: 'conta' },
  ];
  assert.equal(contaCertaDoExtrato({ banco: 'Banestes' }, contas[2], contas).conta.id, 'b2');
  assert.match(contaCertaDoExtrato({ banco: 'Banestes' }, contas[2], contas).aviso, /Banestes/);
  assert.deepEqual(contaCertaDoExtrato({ banco: 'Mercado Pago' }, contas[2], contas), { conta: contas[2], aviso: '' });
  const semConta = contaCertaDoExtrato({ banco: 'Inter' }, contas[2], contas);
  assert.equal(semConta.conta.id, 'mp');
  assert.match(semConta.aviso, /cadastre o Inter/);
  assert.equal(mesmoBanco('Banco Inter', 'Inter'), true);
  assert.equal(mesmoBanco('Nubank', 'PicPay'), false);
  assert.equal(cartaoDoBanco(contas[2], [...contas, { id: 'c', bank: 'Mercado Pago', tipo: 'cartao' }]).id, 'c');
  assert.equal(cartaoDoBanco(contas[0], contas), null);
});

// 2.5.6.2 (JF, 07/12: "ler cada palavra, achar as palavras-chave e distribuir; não achou, Outros e pergunta")
import { lugarDoLancamento } from '../js/extrato.js';
import { categoriaPeloNome } from '../js/caos/conversa.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

test('o lugar sai sem o "Pix enviado", "Compra no débito", LTDA, banco e números', () => {
  assert.equal(lugarDoLancamento('Pix enviado EXTRABOM SUPERMERCADOS LTDA'), 'extrabom supermercados');
  assert.equal(lugarDoLancamento('Compra no Debito POSTO SHELL CENTRO'), 'posto shell centro');
  assert.equal(lugarDoLancamento('Pagamento QR Code Drogaria Exemplo'), 'drogaria exemplo');
  assert.equal(lugarDoLancamento('Pix Enviado MERCADO PAGO INSTITUICAO DE PAGAMENTO LT'), '');
  assert.equal(lugarDoLancamento('UBER *TRIP 12/04'), 'uber trip');
  assert.equal(lugarDoLancamento('Mercado Livre'), 'mercado livre');
  assert.equal(lugarDoLancamento('Compra NETFLIX.COM'), 'netflix');
  assert.equal(lugarDoLancamento('IFOOD *PIZZARIA EXEMPLO'), 'ifood');
});

test('cada lugar na sua categoria (mercado, posto, farmácia, iFood); Pix pra pessoa fica sem categoria', () => {
  const cats = DEFAULT_CATEGORIES;
  const pelo = d => categoriaPeloNome(lugarDoLancamento(d), cats);
  assert.equal(pelo('Pix enviado EXTRABOM SUPERMERCADOS LTDA'), 'mercado');
  assert.equal(pelo('Compra no Debito POSTO SHELL CENTRO'), 'transporte');
  assert.equal(pelo('Pagamento QR Code Drogaria Exemplo'), 'saude');
  assert.equal(pelo('Compra no cartão de crédito IFOOD *RESTAURANTE'), 'delivery');
  assert.equal(pelo('Pix enviado Maria Teste da Silva'), null);
  assert.equal(pelo('Pix Enviado MERCADO PAGO INSTITUICAO DE PAGAMENTO LT'), null, 'Mercado Pago não é mercado');
});

test('importar: o que não achou vai pra Outros com "sem categoria"; palpite pela hora vem marcado; a hora do PDF vai junto', () => {
  const r = lerExtratoPdf([
    'Maria Teste', 'PicPay', '04 de dezembro 2026   Saldo ao final do dia: R$ 47,00',
    '22:34   Compra   BRASA URBANA   Cartão de débito   -R$ 38,00',
    '13:25   Pix enviado   EXTRABOM SUPERMERCADOS   Com saldo   -R$ 70,00',
    '13:20   Pix enviado   JOANA EXEMPLO   Com saldo   -R$ 10,00',
  ]);
  assert.deepEqual(r.itens.map(i => i.hora), [22, 13, 13]);
  const visto = [];
  const categoria = (desc, info) => {
    visto.push(info);
    if (info.lugar.includes('extrabom')) return 'mercado';
    if (info.hora >= 19) return { id: 'restaurante', por: 'palpite pelo horário (22h)' };
    return null;
  };
  const l = prepararImportacao(r, { id: 'p', tipo: 'conta' }, { categoria, categories: [{ id: 'outros' }, { id: 'mercado' }, { id: 'restaurante' }], today: '2026-12-07' });
  assert.deepEqual(l.map(x => [x.categoryId, !!x.semCategoria, x.palpite || '']), [
    ['restaurante', false, 'palpite pelo horário (22h)'],
    ['mercado', false, ''],
    ['outros', true, ''],
  ]);
  assert.equal(visto[0].lugar, 'brasa urbana');
  assert.equal(visto[0].valorCents, 3800);
});

test('categoria que não existe na lista da pessoa vira Outros sem categoria (não grava id inventado)', () => {
  const l = prepararImportacao({ itens: [{ data: '2026-12-01', valorCents: -500, descricao: 'X' }] }, { id: 'c' }, { categoria: () => 'nao-existe', categories: [{ id: 'outros' }], today: '2026-12-07' });
  assert.equal(l[0].categoryId, 'outros');
  assert.equal(l[0].semCategoria, true);
});

test('PDF com linha gigante não trava e "Saldo final do período" só pega a linha de baixo', () => {
  const t = Date.now();
  assert.throws(() => lerExtratoPdf(['x'.repeat(100000) + ' 1,00'.repeat(5000)]));
  assert.ok(Date.now() - t < 1000);
  const r = lerExtratoPdf(['PicPay', 'Saldo final do período', 'sem valor aqui', '04 de dezembro 2026', '10:00   Pix recebido   FULANO   +R$ 5,00']);
  assert.equal(r.saldoFinal, null);
});

test('entrada: a fonte que a pessoa já usou pra esse nome vem primeiro (a empresa → Salário)', () => {
  const lido = { itens: [{ data: '2026-12-03', valorCents: 250000, descricao: 'Pix recebido EMPRESA FICTICIA LTDA' }, { data: '2026-12-03', valorCents: 100, descricao: 'Rendimentos' }] };
  const fonte = (desc, { lugar }) => (lugar === 'empresa ficticia' ? 'salario' : null);
  const l = prepararImportacao(lido, { id: 'c' }, { fonte, categories: [{ id: 'outros' }], today: '2026-12-07' });
  assert.deepEqual(l.map(x => x.sourceId), ['salario', 'rendimento']);
});

// 2.5.7.3 (JF, 07/12: CSV do Inter e extrato do C6). Dados INVENTADOS, no mesmo jeito dos arquivos dos bancos.
import { lojaDaMaquininha } from '../js/extrato.js';

const INTER_CSV = [
  ' Extrato Conta Corrente ',
  'Conta ;12345678',
  'Período ;07/11/2026 a 07/12/2026',
  'Saldo ;3,50',
  '',
  'Data Lançamento;Histórico;Descrição;Valor;Saldo',
  '03/12/2026;Ressarcimento - pagamento cartão;Débito Automático Parcial;2,00;3,50',
  '01/12/2026;Compra no débito;Loja Exemplo          Serra        Bra;-10,00;1,50',
  '01/12/2026;Pagamento efetuado;Pagamento Fatura - MARIA TESTE DA SILVA;-2,00;11,50',
  '16/11/2026;Pix enviado ;Fulano Exemplo Da Costa;-20,00;13,50',
  '11/11/2026;Compra no débito;Hortifruti Bom Exemplovila Velha   Bra;-41,70;33,50',
].join('\n');

test('CSV do Inter: período, saldo, loja separada da cidade, fatura e o troco dela desmarcados', () => {
  const r = lerExtrato(INTER_CSV, 'extrato.csv');
  assert.deepEqual(r.periodo, { inicio: '2026-11-07', fim: '2026-12-07' });
  assert.deepEqual(r.saldoFinal, { cents: 350, data: '2026-12-07' });
  const l = prepararImportacao(r, { id: 'i', tipo: 'conta' }, { categories: [{ id: 'outros' }], today: '2026-12-07' });
  assert.deepEqual(l.map(x => [x.descricao, x.motivo]), [
    ['Ressarcimento - pagamento cartão · Débito Automático Parcial', 'volta do pagamento da fatura'],
    ['Compra no débito · Loja Exemplo (Serra)', ''],
    ['Pagamento efetuado · Pagamento Fatura - MARIA TESTE DA SILVA', 'pagamento da fatura'],
    ['Pix enviado · Fulano Exemplo Da Costa', ''],
    ['Compra no débito · Hortifruti Bom Exemplo (vila Velha)', ''],
  ]);
  assert.equal(lugarDoLancamento(l[4].descricao), 'hortifruti bom exemplo vila velha');
  assert.equal(lojaDaMaquininha('Sem padrão nenhum'), 'Sem padrão nenhum');
});

const C6 = [
  'Extrato da conta',
  'MARIA TESTE DA SILVA • CPF: 000.000.000-00',
  'Agência: 1 • Conta: 99999',
  'Exportado em 07/12/26 às 09:44',
  'Período da Exportação   Saldo no dia da exportação',
  '22/11/2026 a 07/12/2026   R$ 1.000,00',
  'Novembro 2026   ( 22/11/2026 - 30/11/2026 )   Entradas: R$ 0,00 • Saídas: R$ 25,00',
  'Data   Data   Tipo   Descrição   Valor',
  'da transação   de processamento',
  '23/11   23/11   Débito de Cartão   ATACADO EXEMPLO UTILID VILA VELHA BRA   -R$ 25,00',
  'Saldo contábil do dia 23/11/26   R$ 900,00',
  'Dezembro 2026   ( 01/12/2026 - 07/12/2026 )   Entradas: R$ 600,00 • Saídas: R$ 300,00',
  'Data   Data   Tipo   Descrição   Valor',
  'da transação   de processamento',
  '01/12   01/12   Entrada PIX   Pix recebido de Fulano Exemplo   R$ 100,00',
  '02/12   01/12   Pagamento   BANCO INTER S A   -R$ 41,50',
  '04/12   04/12   Débito de Cartão   PostoExemplo VILA VELHA BRA   -R$ 100,00',
  '05/12   07/12   Entrada PIX   Pix recebido de Maria Teste da Silva   R$ 500,00',
  '05/12   07/12   Pagamento   PGTO FAT CARTAO C6   -R$ 133,50',
  'Saldo contábil do dia 07/12/26   R$ 1.000,00',
  'Informações sujeitas a alteração até o final do dia',
  'C6 Bank • Av. Exemplo, 100 - São Paulo/SP',
];

test('PDF do C6: duas datas, saldo da exportação, Pix pra si mesmo, fatura do C6 e a do Inter', () => {
  const r = lerExtratoPdf(C6);
  assert.equal(r.banco, 'C6');
  assert.equal(r.titular, 'MARIA TESTE DA SILVA');
  assert.deepEqual(r.periodo, { inicio: '2026-11-22', fim: '2026-12-07' });
  assert.deepEqual(r.saldoFinal, { cents: 100000, data: '2026-12-07' });
  assert.deepEqual(r.itens.map(i => [i.data, i.valorCents, i.descricao]), [
    ['2026-11-23', -2500, 'Débito de Cartão ATACADO EXEMPLO UTILID VILA VELHA BRA'],
    ['2026-12-01', 10000, 'Entrada PIX Pix recebido de Fulano Exemplo'],
    ['2026-12-02', -4150, 'Pagamento BANCO INTER S A'],
    ['2026-12-04', -10000, 'Débito de Cartão PostoExemplo VILA VELHA BRA'],
    ['2026-12-05', 50000, 'Entrada PIX Pix recebido de Maria Teste da Silva'],
    ['2026-12-05', -13350, 'Pagamento PGTO FAT CARTAO C6'],
  ]);
  const contas = [{ id: 'c6', bank: 'C6', tipo: 'conta' }, { id: 'ic', bank: 'Inter', tipo: 'cartao' }];
  const l = prepararImportacao(r, contas[0], { categories: [{ id: 'outros' }], today: '2026-12-07', accounts: contas });
  assert.deepEqual(l.map(x => x.motivo), ['', '', 'pagamento da fatura', '', 'entre contas suas', 'pagamento da fatura']);
  assert.equal(lugarDoLancamento(r.itens[3].descricao), 'posto exemplo vila velha');
  assert.equal(categoriaPeloNome(lugarDoLancamento(r.itens[3].descricao), DEFAULT_CATEGORIES), 'transporte');
  assert.equal(categoriaPeloNome(lugarDoLancamento(r.itens[0].descricao), DEFAULT_CATEGORIES), 'mercado');
});

test('banco: Pix pro Mercado Pago no meio do extrato do Banestes não troca o banco', () => {
  const r = lerExtratoPdf([
    'BANESTES', 'Extrato de Conta Corrente', 'Cliente: MARIA TESTE   Período: 01/12/2026 à 07/12/2026',
    'DEZ/26   Pix Enviado 01/12/2026-14:23:23 1261286451262   MERCADO PAGO INSTITUICAO DE',
    'PAGAMENTO LT   - 87,70',
    'Pix Enviado MERCADO PAGO   - 10,00', 'Pix Enviado MERCADO PAGO   - 10,00',
  ]);
  assert.equal(r.banco, 'Banestes');
});

test('fatura do cartão com compra positiva: no cartão, vira gasto; o pagamento da fatura vem desmarcado', () => {
  const lido = { itens: [
    { data: '2026-12-01', valorCents: 5000, descricao: 'POSTO EXEMPLO' },
    { data: '2026-12-02', valorCents: 3000, descricao: 'IFOOD *PIZZA' },
    { data: '2026-12-03', valorCents: -8000, descricao: 'Pagamento de fatura' },
  ] };
  const l = prepararImportacao(lido, { id: 'k', tipo: 'cartao' }, { categories: [{ id: 'outros' }], today: '2026-12-07' });
  assert.deepEqual(l.map(x => [x.tipo, x.marcado, x.motivo]), [['gasto', true, ''], ['gasto', true, ''], ['entrada', false, 'pagamento da fatura']]);
});

// 2.5.7.4 (JF, 07/12: 3 prints da fatura do Inter, um pegando o pedaço do outro). Dados inventados.
import { nomeDoPrint, separarRepetidos } from '../js/extrato.js';

test('print de fatura: nome sem "BRA"; o que aparece em 2 prints ou já foi anotado não entra de novo', () => {
  assert.equal(nomeDoPrint('PADARIA EXEMPLO   CIDADE   BRA'), 'PADARIA EXEMPLO CIDADE');
  const lista = [
    { amountCents: 2290, date: '2026-11-26', note: 'PADARIA EXEMPLO CIDADE' },
    { amountCents: 3200, date: '2026-12-02', note: 'MP HORTIFRUTI CIDADE' },
    { amountCents: 2290, date: '2026-11-26', note: 'PADARIA EXEMPLO CIDADE' }, // o mesmo, no 2º print
    { amountCents: 2290, date: '2026-11-27', note: 'PADARIA EXEMPLO CIDADE' }, // outro dia: é outra compra
  ];
  const ja = [{ id: 'e1', amountCents: 3200, date: '2026-12-02', note: 'Hortifruti' }];
  const r = separarRepetidos(lista, ja);
  assert.deepEqual(r.novos.map(x => `${x.date} ${x.amountCents}`), ['2026-11-26 2290', '2026-11-27 2290']);
  assert.equal(r.repetidos.length, 2);
  // mesmo valor e dia, mas lugar diferente e sem conta: é outra compra
  assert.equal(separarRepetidos([{ amountCents: 1000, date: '2026-12-01', note: 'POSTO X' }], [{ id: 'a', amountCents: 1000, date: '2026-12-01', note: 'Farmácia' }]).novos.length, 1);
});

test('duas lojas da mesma cidade, mesmo valor e dia, não são a mesma compra', () => {
  const r = separarRepetidos([{ amountCents: 1000, date: '2026-12-01', note: 'PADARIA EXEMPLO VILA VELHA' }], [{ id: 'a', amountCents: 1000, date: '2026-12-01', note: 'FARMACIA TESTE VILA VELHA' }]);
  assert.equal(r.novos.length, 1);
});
