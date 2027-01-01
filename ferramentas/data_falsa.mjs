// 01/01/2027 (Wally): finge que hoje é outro dia, pra achar teste que depende da data de verdade.
// Uso: DATA_FALSA=2027-06-10T12:00:00-03:00 node --import ./ferramentas/data_falsa.mjs --test tests/*.test.js
const Real = Date; const desloc = new Real(process.env.DATA_FALSA).getTime() - Real.now();
class D extends Real { constructor(...a) { if (a.length === 0) super(Real.now() + desloc); else super(...a); } static now() { return Real.now() + desloc; } }
globalThis.Date = D;
