// 2.5.6 (JF, 07/12: "uns bancos só mandam PDF, outros print"): tira o texto de um extrato em PDF, aqui no aparelho.
// Usa o pdf.js (vendor/pdfjs), carregado só na hora em que a pessoa escolhe um PDF (é grande). Nada vai pra internet.
// Devolve as linhas da página como texto, com as colunas separadas por 3 espaços: quem entende o extrato é o
// js/extrato.js (funções puras), que nem sabe que veio de PDF.

let pdfjs = null;

async function carregar() {
  if (pdfjs) return pdfjs;
  const base = new URL('../vendor/pdfjs/', import.meta.url);
  pdfjs = await import(new URL('pdf.min.mjs', base).href);
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', base).href;
  return pdfjs;
}

/** Junta os pedaços de texto que estão na mesma altura numa linha, da esquerda pra direita. */
export function montarLinhas(itens) {
  const pedacos = itens.filter(i => i.s && i.s.trim()).sort((a, b) => b.y - a.y || a.x - b.x);
  const linhas = [];
  for (const p of pedacos) {
    // mesma linha: diferença de altura menor que metade da letra (tabela com letra pequena não se mistura)
    const l = linhas.find(l => Math.abs(l.y - p.y) < Math.max(2, (p.h || 8) * 0.5));
    if (l) l.p.push(p); else linhas.push({ y: p.y, p: [p] });
  }
  return linhas.sort((a, b) => b.y - a.y).map(l => {
    const ps = l.p.sort((a, b) => a.x - b.x);
    let t = '';
    let fim = null;
    for (const p of ps) {
      // um vão maior que 2 letras é troca de coluna: vira 3 espaços (o leitor do extrato separa por aí)
      const vao = fim == null ? 0 : p.x - fim;
      t += fim == null ? '' : vao > Math.max(6, (p.h || 8) * 1.2) ? '   ' : vao > 0.5 ? ' ' : '';
      t += p.s.trim();
      fim = p.x + (p.w || p.s.length * (p.h || 8) * 0.5);
    }
    return t;
  });
}

/** Bytes do PDF → linhas de texto (todas as páginas, na ordem). Sem texto (PDF que é só imagem): lista vazia. */
// Tem banco que põe senha no PDF (muitas vezes o CPF): sem senha ou com a errada, o erro sai com { senha: true }.
export async function linhasDoPdf(bytes, senha) {
  const lib = await carregar();
  let doc;
  try {
    doc = await lib.getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, disableFontFace: true, ...(senha ? { password: senha } : {}) }).promise;
  } catch (e) {
    if (e?.name === 'PasswordException') throw Object.assign(new Error(senha ? 'Senha errada.' : 'Esse PDF tem senha.'), { senha: true });
    throw new Error('Não consegui abrir esse PDF. Tenta baixar de novo pelo app do banco.');
  }
  const todas = [];
  try {
    for (let n = 1; n <= Math.min(doc.numPages, 30); n++) {
      const pg = await doc.getPage(n);
      const tc = await pg.getTextContent();
      todas.push(...montarLinhas(tc.items.map(i => ({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: Math.abs(i.transform[3]) || i.height }))));
    }
  } finally {
    doc.destroy();
  }
  return todas;
}
