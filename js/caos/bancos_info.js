// 3.0.9.2 (JF, 17/12: "pesquisa banco por banco quais têm sistema de cofrinho, como funcionam, cashbacks… e já joga isso
// no aplicativo"). Dados puros (o C.A.O.S. e a tela de Contas leem daqui). Pesquisa de dezembro de 2026 em sites de
// comparação; taxa muda toda hora e promoção acaba, então TODO texto manda conferir no app do banco.
// cdiPct: o número mais comum do cofrinho sem condição (vira sugestão no campo "rende quanto do CDI", nunca preenche sozinho).

export const BANCOS_INFO_EM = 'dezembro de 2026';

export const BANCOS_INFO = Object.freeze({
  Nubank: { cofrinho: 'Caixinhas', cdiPct: 100, como: 'Caixinha rende 100% do CDI e dá pra tirar quando quiser.',
    extra: 'Caixinha Turbo: 115% a 120% do CDI até R$ 5 mil, pra quem movimenta uns R$ 900 por mês na conta.',
    cashback: 'Cashback só em ofertas do app e em cartões mais altos.' },
  PicPay: { cofrinho: 'Cofrinhos', cdiPct: 102, como: 'Cofrinho rende 102% do CDI sem condição, com resgate na hora.',
    extra: 'Cofrinho Turbinado: até 121% do CDI até uns R$ 10 mil, com condições do app.',
    cashback: 'Tem cashback em lojas parceiras e no cartão, conforme a oferta do mês.' },
  'Mercado Pago': { cofrinho: 'Cofrinhos', cdiPct: 100, como: 'Cofrinho rende 100% do CDI, com resgate na hora.',
    extra: 'Com o Meli+ (assinatura do Mercado Livre) pode chegar a 115%–120% do CDI até um teto.',
    cashback: 'Cashback em compras do Mercado Livre e em ofertas do app (tem teto por mês).' },
  Inter: { cofrinho: 'Meu Porquinho', cdiPct: 100, como: 'Meu Porquinho rende de 80% a 100% do CDI, dependendo do plano da conta.',
    extra: '',
    cashback: 'Cashback nas compras pela Inter Shop (lojas parceiras dentro do app).' },
  'C6 Bank': { cofrinho: 'CDB com liquidez diária', cdiPct: 102, como: 'Não tem cofrinho com esse nome: o CDB com resgate diário rende uns 102% do CDI.',
    extra: '', cashback: 'Usa pontos (Átomos) no lugar de cashback.' },
  'Itaú': { cofrinho: 'Itaú Investe / CDB DI', cdiPct: 100, como: 'Aplicação com resgate diário rende por volta de 100% do CDI.',
    extra: '', cashback: '' },
  'Banco do Brasil': { cofrinho: 'BB Cofrinho / CDB DI', cdiPct: 96, como: 'Aplicação com resgate diário rende por volta de 96% a 97% do CDI.',
    extra: '', cashback: '' },
  PagBank: { cofrinho: 'Cofrinho / CDB', cdiPct: 100, como: 'O CDB de cliente novo chega a 130% do CDI na promoção, mas o rendimento normal é bem menor no resgate curto.',
    extra: 'Promoção de cliente novo tem prazo: confira o que sobra depois.', cashback: 'Cashback em ofertas do app e de lojas parceiras.' },
  Neon: { cofrinho: 'Cofrinhos', cdiPct: 100, como: 'Cofrinho com resgate a qualquer hora; o CDB diário começa em 100% do CDI e sobe com o tempo (até uns 113%).',
    extra: 'Às vezes tem CDB promocional (150% do CDI por pouco tempo, pra cliente novo).', cashback: '' },
  Bradesco: { cofrinho: 'CDB com liquidez diária', cdiPct: 100, como: 'CDB com resgate diário perto de 100% do CDI (mínimo de uns R$ 100).',
    extra: '', cashback: '' },
  Santander: { cofrinho: 'CDB com liquidez diária', cdiPct: 100, como: 'CDB com resgate diário perto de 100% do CDI, a partir de R$ 1.',
    extra: '', cashback: '' },
  99: { cofrinho: 'Cofrinhos (99Pay)', cdiPct: 110, como: 'Cofrinho da 99Pay rende 110% do CDI até R$ 5 mil.',
    extra: '', cashback: 'Volta em corridas e ofertas do app.' },
  Caixa: { cofrinho: 'Poupança', cdiPct: null, como: 'O jeito mais comum de guardar é a poupança (rende menos que 100% do CDI na maior parte do tempo).',
    extra: '', cashback: '' },
  'Caixa Tem': { cofrinho: 'Poupança social', cdiPct: null, como: 'A conta do Caixa Tem é uma poupança social: rende como a poupança.',
    extra: '', cashback: '' },
  // 3.1.2.2 (janela de sexta, 18/12, achado na pesquisa): o Banco Central liquidou o Will Bank em 21/01/2026 (caso
  // Banco Master). Falar de "cofrinho" dele levaria alguém a guardar dinheiro num banco fechado.
  'Will Bank': { cofrinho: 'fechado', fechado: true, cdiPct: null, como: 'O Banco Central liquidou o Will Bank em 21/01/2026 (caso Banco Master): conta e aplicações ficaram bloqueadas. Não guarde dinheiro novo lá. O FGC cobre até R$ 250 mil por pessoa; o pedido é feito pelo app do FGC.', extra: '', cashback: '' },
});

/** As informações do banco (pelo nome da lista; "Nubank (conta de menor)" acha "Nubank"). */
export function infoDoBanco(nome) {
  const n = String(nome || '').trim();
  if (BANCOS_INFO[n]) return { banco: n, ...BANCOS_INFO[n] };
  const base = Object.keys(BANCOS_INFO).sort((a, b) => b.length - a.length).find(k => n.toLowerCase().startsWith(k.toLowerCase()));
  return base ? { banco: base, ...BANCOS_INFO[base] } : null;
}

/** Texto curto pro C.A.O.S. ou pra tela: como é o cofrinho desse banco, sempre com "confira no app". */
export function textoCofrinhoDoBanco(nome) {
  const i = infoDoBanco(nome);
  if (!i) return null;
  if (i.fechado) return `${i.banco}: ${i.como}`; // 3.1.2.2: banco fechado não tem taxa pra conferir
  return `${i.banco} (${i.cofrinho}): ${i.como}${i.extra ? ` ${i.extra}` : ''} Taxas de ${BANCOS_INFO_EM}; mudam sempre, confira no app do banco.`;
}
