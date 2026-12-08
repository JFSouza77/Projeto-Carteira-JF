// 2.5.3 (JF, 04/12): importar o extrato baixado do app do banco (OFX ou CSV). Dados inventados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lerValor, lerData, lerExtrato, prepararImportacao, resumoImportacao, textoDoArquivo } from '../js/extrato.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

test('valores e datas do jeito que os bancos escrevem', () => {
  assert.equal(lerValor('1.234,56'), 123456);
  assert.equal(lerValor('-1234.56'), -123456);
  assert.equal(lerValor('R$ -45,90'), -4590);
  assert.equal(lerValor('(12,00)'), -1200);
  assert.equal(lerValor('12,00 D'), -1200);
  assert.equal(lerValor('1.234'), 123400);
  assert.equal(lerValor('-50.00'), -5000);
  assert.equal(lerValor('abc'), null);
  assert.equal(lerData('25/11/2026'), '2026-11-25');
  assert.equal(lerData('25/11/26'), '2026-11-25');
  assert.equal(lerData('20261125120000[-3:BRT]'), '2026-11-25');
  assert.equal(lerData('2026-11-25T10:00:00'), '2026-11-25');
  assert.equal(lerData('31/02/2026'), null);
});

const OFX = `OFXHEADER:100
DATA:OFXSGML
CHARSET:1252

<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261201120000[-3:BRT]<TRNAMT>-87.40<FITID>A1<MEMO>Compra no débito - SUPERMERCADO BOM PRECO
</STMTTRN>
<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261202<TRNAMT>3500.00<FITID>A2<MEMO>Pix recebido - PAGAMENTO SALARIO EMPRESA X
</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261203<TRNAMT>-25,90<FITID>A3<MEMO>UBER *TRIP
</STMTTRN>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261203<TRNAMT>-900.00<FITID>A4<MEMO>Pagamento de fatura
</STMTTRN>
</BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;

test('OFX: lê os lançamentos, separa gasto e entrada e deixa fatura paga desmarcada', () => {
  const lido = lerExtrato(OFX, 'extrato.ofx');
  assert.equal(lido.formato, 'OFX');
  assert.equal(lido.itens.length, 4);
  const conta = { id: 'c6', bank: 'C6 Bank' };
  const cat = d => (/supermercado/i.test(d) ? 'mercado' : /uber/i.test(d) ? 'transporte' : null);
  const l = prepararImportacao(lido, conta, { categories: DEFAULT_CATEGORIES, categoria: cat, today: '2026-12-04' });
  assert.deepEqual(l.map(x => [x.tipo, x.valorCents, x.categoryId || x.sourceId, x.marcado]), [
    ['gasto', 8740, 'mercado', true], ['entrada', 350000, 'salario', true], ['gasto', 2590, 'transporte', true], ['gasto', 90000, 'outros', false]]);
  assert.equal(l[3].motivo, 'pagamento da fatura');
  assert.deepEqual(resumoImportacao(l), { n: 3, gastos: 11330, entradas: 350000, cofrinho: 0, desmarcados: 1 });
});

test('o que já foi anotado (ou importado antes) vem desmarcado', () => {
  const lido = lerExtrato(OFX, 'x.ofx');
  const conta = { id: 'c6' };
  const expenses = [{ id: 'e1', accountId: 'c6', amountCents: 8740, date: '2026-12-02' }, { id: 'e2', accountId: 'c6', amountCents: 2590, date: '2026-11-01', importId: 'A3' }];
  const l = prepararImportacao(lido, conta, { expenses, categories: DEFAULT_CATEGORIES, today: '2026-12-04' });
  assert.match(l[0].motivo, /já anotou: R\$\s?87,40 em 02\/12/); // 2.8.4.2: data diferente diz qual é
  assert.equal(l[2].motivo, 'já anotado');
  assert.equal(l[1].marcado, true);
});

test('CSV com cabeçalho em cima, ponto e vírgula, e o do cartão do Nubank', () => {
  const inter = 'Extrato Conta Corrente\nConta ;0000\nPeríodo ;01/12/2026 a 04/12/2026\n\nData Lançamento;Histórico;Descrição;Valor;Saldo\n01/12/2026;Pix enviado;Padaria Pão Quente;-12,50;100,00\n02/12/2026;Pix recebido;Fulano;50,00;150,00\n';
  const r = lerExtrato(inter, 'extrato.csv');
  assert.deepEqual(r.itens.map(i => [i.data, i.valorCents, i.descricao]), [['2026-12-01', -1250, 'Pix enviado · Padaria Pão Quente'], ['2026-12-02', 5000, 'Pix recebido · Fulano']]);
  const nu = 'date,title,amount\n2026-12-01,Mercado Livre,120.50\n2026-12-02,Pagamento recebido,-300.00\n';
  const n = lerExtrato(nu, 'nubank.csv');
  assert.deepEqual(n.itens.map(i => i.valorCents), [-12050, 30000]);
  const l = prepararImportacao(n, { id: 'nu', tipo: 'cartao' }, { categories: DEFAULT_CATEGORIES, today: '2026-12-04' });
  assert.equal(l[1].motivo, 'pagamento da fatura');
  const mp = 'RELEASE_DATE,TRANSACTION_TYPE,REFERENCE_ID,TRANSACTION_NET_AMOUNT,PARTIAL_BALANCE\n01-12-2026,Pagamento com QR Pix Loja Y,111,-40.00,10.00\n';
  assert.deepEqual(lerExtrato(mp, 'mp.csv').itens[0], { data: '2026-12-01', valorCents: -4000, descricao: 'Pagamento com QR Pix Loja Y', idBanco: '111' });
});

test('PDF e Excel ganham uma explicação; letra do Windows-1252 é lida', () => {
  assert.throws(() => lerExtrato('%PDF-1.4', 'extrato.pdf'), /PDF/);
  assert.throws(() => lerExtrato('PK...', 'extrato.xlsx'), /Excel/);
  assert.throws(() => lerExtrato('qualquer coisa\n1;2', 'a.csv'), /colunas de data e valor/);
  assert.equal(textoDoArquivo(new Uint8Array([0x44, 0xe9, 0x62])), 'Déb');
});

test('C.A.O.S. explica como importar o extrato', async () => {
  const { entender, responder } = await import('../js/caos/conversa.js');
  for (const f of ['como importo o extrato do banco?', 'dá pra puxar o extrato do C6?', 'o que é arquivo ofx']) {
    const i = entender(f, { categories: DEFAULT_CATEGORIES });
    assert.equal(i.intent, 'importar_extrato', f);
    assert.match(responder(i, { categories: DEFAULT_CATEGORIES, accounts: [], expenses: [], incomes: [] }).fato, /Importar extrato/);
  }
});
