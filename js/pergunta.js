// 3.0.5 (ideia do AI Studio aprovada, JF 16/12: "pode fazer tudo hoje"): a janela do app no lugar do prompt() e do
// confirm() do navegador. A do navegador é cinza, sem a cara do app, no iPhone aparece com o endereço do site em cima
// e não tem máscara de dinheiro. Esta segue o tema (claro/escuro), mostra o teclado certo e, no valor, a mesma
// máscara do ➕ Lançar ("17835" vira 178,35). Camada do navegador: só a UI chama.
import { mascaraCentavos } from './engine.js';

const $ = s => document.querySelector(s);

// Uma pergunta por vez: se outra chegar com a janela aberta, ela espera a anterior fechar.
let fila = Promise.resolve();
const naFila = fn => { const p = fila.then(fn, fn); fila = p.catch(() => {}); return p; };

/**
 * Pede um texto ou valor. Devolve o que a pessoa digitou (texto) ou null se cancelou, como o prompt() fazia.
 * tipo: 'valor' (dinheiro com máscara), 'saldo' (pode ser negativo), 'decimal' (número com vírgula, sem máscara),
 * 'texto' ou 'senha'.
 */
export function perguntar(texto, padrao = '', { titulo = '', tipo = 'texto', ok = 'OK', rotulo = '' } = {}) {
  return naFila(() => new Promise(resolve => {
    const dlg = $('#pergunta-dialog');
    if (!dlg?.showModal) { resolve(window.prompt(texto, padrao)); return; } // navegador sem <dialog>: o de sempre
    const input = $('#pergunta-input');
    $('#pergunta-titulo').textContent = titulo || (tipo === 'valor' || tipo === 'saldo' ? 'Quanto?' : 'Me conta');
    $('#pergunta-texto').textContent = texto;
    $('#pergunta-campo').hidden = false;
    $('#pergunta-rotulo').textContent = rotulo || (tipo === 'valor' || tipo === 'saldo' ? 'Valor (R$)' : tipo === 'senha' ? 'Senha' : 'Resposta');
    input.type = tipo === 'senha' ? 'password' : 'text';
    input.inputMode = tipo === 'valor' || tipo === 'saldo' ? 'numeric' : tipo === 'decimal' ? 'decimal' : 'text';
    const mascara = tipo === 'valor' ? v => mascaraCentavos(v) : tipo === 'saldo' ? v => mascaraCentavos(v, { sinal: true }) : null;
    input.value = mascara && padrao ? mascara(padrao) : (padrao ?? '');
    input.oninput = mascara ? () => { input.value = mascara(input.value); } : null;
    // Enter no campo confirma (num form method="dialog" o 1º botão é o Cancelar, então não dá pra deixar o padrão)
    input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); dlg.close('ok'); } };
    $('#pergunta-sim').textContent = ok;
    $('#pergunta-nao').textContent = 'Cancelar';
    $('#pergunta-sim').classList.remove('perigo', 'ghost'); $('#pergunta-sim').classList.add('primary');
    dlg.addEventListener('close', () => resolve(dlg.returnValue === 'ok' ? input.value : null), { once: true });
    dlg.returnValue = '';
    dlg.showModal();
    input.focus();
    input.select?.();
  }));
}

/** Pede um sim ou não. Devolve true/false, como o confirm() fazia. `perigo`: o botão do sim fica vermelho (apagar). */
export function confirmar(texto, { titulo = 'Tem certeza?', sim = 'Sim', nao = 'Cancelar', perigo = false } = {}) {
  return naFila(() => new Promise(resolve => {
    const dlg = $('#pergunta-dialog');
    if (!dlg?.showModal) { resolve(window.confirm(texto)); return; }
    $('#pergunta-titulo').textContent = titulo;
    $('#pergunta-texto').textContent = texto;
    $('#pergunta-campo').hidden = true;
    $('#pergunta-sim').textContent = sim;
    $('#pergunta-nao').textContent = nao;
    $('#pergunta-sim').classList.toggle('perigo', !!perigo); $('#pergunta-sim').classList.toggle('ghost', !!perigo); $('#pergunta-sim').classList.toggle('primary', !perigo);
    dlg.addEventListener('close', () => resolve(dlg.returnValue === 'ok'), { once: true });
    dlg.returnValue = '';
    dlg.showModal();
    $('#pergunta-nao').focus();
  }));
}
