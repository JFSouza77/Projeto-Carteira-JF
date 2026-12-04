// 2.4.1 (JF, 17/11 e 04/12: "conta pessoal × conta da empresa"; etapa 1 do plano em docs/Ideias.md): cada espaço tem o
// seu próprio banco de dados no aparelho. O Pessoal continua no "carteira-jf" de sempre (ninguém perde nada); a Empresa
// fica no "carteira-jf-empresa". A escolha do espaço fica no navegador; sem ela (ou se apagarem), abre o Pessoal.
// Por enquanto a conta e a sincronização são só do Pessoal: a Empresa fica neste aparelho (a conta mora dentro do banco
// de cada espaço, então a Empresa nunca sobe pra conta pessoal).

export const ESPACOS = Object.freeze({
  pessoal: Object.freeze({ nome: 'Pessoal', db: 'carteira-jf', emoji: '🏠' }),
  empresa: Object.freeze({ nome: 'Empresa', db: 'carteira-jf-empresa', emoji: '🏢' }),
});

const CHAVE = 'carteira-espaco';

/** Espaço aberto agora ('pessoal' ou 'empresa'). Sem storage, sempre o Pessoal. */
export function espacoAtual() {
  try {
    const e = localStorage.getItem(CHAVE);
    return ESPACOS[e] ? e : 'pessoal';
  } catch {
    return 'pessoal';
  }
}

/** Guarda o espaço escolhido (quem chama recarrega o app). */
export function escolherEspaco(e) {
  if (!ESPACOS[e]) throw new Error('Espaço desconhecido.');
  try {
    localStorage.setItem(CHAVE, e);
  } catch {
    throw new Error('Este navegador não deixou guardar a escolha. Saia do modo anônimo e tente de novo.');
  }
}
