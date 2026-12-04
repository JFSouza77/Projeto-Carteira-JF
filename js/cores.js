// Cores por categoria, fonte de entrada, forma de pagamento e banco (V2 do AI Studio, 13/11).
// Só dados e funções puras: devolvem variáveis do CSS (--cyan, --violet…), que mudam sozinhas no claro e no escuro.

// 13/11 (Code + JF): paleta própria por categoria, conferida no claro e no escuro (tokens --cat-* no CSS).
// Regra da marca: cada cor quer dizer uma coisa, sempre a mesma; nada de cor só por enfeite.
const CATEGORIA = Object.freeze(Object.fromEntries(
  ['mercado', 'delivery', 'restaurante', 'transporte', 'moradia', 'contas', 'saude', 'pet', 'lazer', 'apostas', 'jogos', 'streaming', 'compras', 'roupas', 'beleza', 'joias', 'presentes', 'utilidades', 'educacao', 'banco', 'veiculo', 'impostos', 'doacoes', 'familia', 'outros']
    .map(id => [id, `var(--cat-${id})`]),
));

const FONTE = Object.freeze({
  // 2.3.5.8 (JF: "colorido, sem carnaval"): cada cor é um grupo. Verde = renda de todo mês; ciano = extra do trabalho;
  // índigo = governo e benefício; amarelo = dinheiro rendendo; violeta = presente; cinza = outros
  salario: 'var(--ok)', aposentadoria: 'var(--ok)', decimo: 'var(--cyan)', ferias: 'var(--cyan)', freela: 'var(--cyan)', beneficio: 'var(--indigo)', fgts: 'var(--indigo)', rendimento: 'var(--accent)', presente: 'var(--violet)', outros: 'var(--muted)',
});

const FORMA = Object.freeze({ pix: 'var(--cyan)', credito: 'var(--violet)', debito: 'var(--indigo)', dinheiro: 'var(--ok)' });

// Banco → as cores que o próprio banco usa (JF, 13/11: "o mais próximo possível dos bancos normais").
// fundo e letra = o "quadradinho" com a sigla; linha = a cor das faixas (pra banco preto, um cinza que aparece no escuro).
// Só cor e letras: nada de logotipo. Ordem importa: a primeira regra que bate vence.
const B = (re, sigla, fundo, letra, linha = fundo, apoio = letra) => ({ re, sigla, fundo, letra, linha, apoio });
const BANCOS = Object.freeze([
  // cartões de loja (13/11): antes das regras dos bancos, pra "Cartão Magalu" não virar outra coisa
  B(/cart[aã]o amazon|^amazon/i, 'a', '#232F3E', '#FF9900', '#FF9900', '#FFC266'),
  B(/cart[aã]o magalu|magalu|magazine luiza/i, 'M', '#0086FF', '#FFFFFF', '#2E9BFF', '#8CC8FF'),
  B(/cart[aã]o carrefour/i, 'C', '#004E9F', '#FFFFFF', '#2B74C7', '#E1000F'),
  B(/renner|realize/i, 'R', '#CC0000', '#FFFFFF', '#E02626', '#FF8A8A'),
  B(/riachuelo|midway/i, 'R', '#000000', '#FFFFFF', '#8A8F98', '#C9CDD3'),
  B(/nubank|roxinho/i, 'nu', '#820AD1', '#FFFFFF', '#9B3FE0', '#C77DFF'),
  B(/ita[úu]/i, 'itaú', '#EC7000', '#0A1E5E', '#EC7000', '#FFB25B'),
  B(/bradesco/i, 'B', '#CC092F', '#FFFFFF', '#E0263F', '#FF6B81'),
  B(/banco do brasil|^bb$/i, 'BB', '#FCFC30', '#465EFF', '#E8D200', '#465EFF'),
  B(/caixa/i, 'CX', '#005CA9', '#F39200', '#1A73C9', '#F39200'),
  B(/santander/i, 'S', '#EC0000', '#FFFFFF', '#F02B2B', '#FF7070'),
  B(/\binter\b/i, 'in', '#FF7A00', '#FFFFFF', '#FF7A00', '#FFB066'),
  B(/c6/i, 'C6', '#1E1E1E', '#FFFFFF', '#8A8F98', '#C9CDD3'),
  B(/picpay/i, 'Pic', '#21C25E', '#FFFFFF', '#21C25E', '#7BE3A4'),
  B(/mercado pago/i, 'MP', '#00B1EA', '#FFFFFF', '#00B1EA', '#7FD8F5'),
  B(/pagbank|pagseguro/i, 'PB', '#00A868', '#FFFFFF', '#00A868', '#F5D300'),
  B(/btg/i, 'BTG', '#0A1E3F', '#FFFFFF', '#3C5A9A', '#8FA6D6'),
  B(/^xp\b/i, 'XP', '#000000', '#FFC709', '#FFC709', '#FFE07A'),
  B(/sicoob/i, 'S', '#003641', '#7DB61C', '#00AE9D', '#7DB61C'),
  B(/sicredi|woop/i, 'S', '#3FA110', '#FFFFFF', '#3FA110', '#9AD66F'),
  B(/neon/i, 'N', '#00C2E8', '#0B1A3A', '#00C2E8', '#7FE3F5'),
  B(/next/i, 'N', '#00FF5F', '#000000', '#00D84F', '#7DFFAA'),
  B(/banrisul/i, 'B', '#0047BB', '#FFFFFF', '#2F6BD6', '#7FA6EA'),
  B(/banestes/i, 'B', '#00539F', '#FFFFFF', '#2A78C4', '#7DB0E3'),
  B(/brb/i, 'BRB', '#0A4DA2', '#FFFFFF', '#2D6FC4', '#7DA7DF'),
  B(/nordeste/i, 'BNB', '#A6192E', '#FFFFFF', '#C8314A', '#F08090'),
  B(/agibank/i, 'agi', '#1E4FD8', '#FFFFFF', '#3D6BE6', '#8FA9F2'),
  B(/will/i, 'W', '#FFD800', '#000000', '#E8C400', '#FFE873'),
  B(/original/i, 'O', '#00A651', '#FFFFFF', '#00A651', '#7DD9A6'),
  B(/safra/i, 'S', '#0F2B5B', '#C9A961', '#C9A961', '#E3CF9F'),
  B(/\bpan\b/i, 'pan', '#00ADEF', '#FFFFFF', '#00ADEF', '#7FD6F7'),
  B(/digio/i, 'D', '#1D2C5E', '#FFFFFF', '#4A5FA8', '#94A3D8'),
  B(/cora/i, 'C', '#FE3E6D', '#FFFFFF', '#FE3E6D', '#FF9AB3'),
  B(/hsbc/i, 'H', '#DB0011', '#FFFFFF', '#E8303D', '#FF8A92'),
  B(/nomad/i, 'N', '#FFD000', '#000000', '#E8BD00', '#FFE266'),
  B(/wise/i, 'W', '#9FE870', '#163300', '#7FCF4F', '#C6F5A6'),
  B(/revolut/i, 'R', '#000000', '#FFFFFF', '#8A8F98', '#C9CDD3'),
  B(/alelo/i, 'A', '#00843D', '#FFFFFF', '#00A04B', '#B5D334'),
  B(/vr benef/i, 'VR', '#00A651', '#FFE600', '#00A651', '#FFE600'),
  B(/pluxee|sodexo/i, 'P', '#221C46', '#00EB5E', '#00C94F', '#7DF5A8'),
  B(/ticket|edenred/i, 'T', '#E3001B', '#FFFFFF', '#E8303D', '#FF8A92'),
  B(/swile/i, 'S', '#5A3FFF', '#FFFFFF', '#6F57FF', '#B3A6FF'),
  B(/caju/i, 'C', '#FF4F2E', '#FFFFFF', '#FF6A4D', '#FFAE9E'),
  B(/carteira|dinheiro/i, 'R$', '#12814F', '#FFFFFF', '#3DDC97', '#9BEFC9'),
]);

export const corCategoria = id => CATEGORIA[id] || 'var(--cyan)';
export const corFonte = id => FONTE[id] || 'var(--indigo)';
export const corForma = id => FORMA[id] || 'var(--cyan)';

// 2.5.1 (JF, 04/12: "desenhar algumas logos dos bancos, mas sem ser tão parecido… usar algumas formas pra deixar
// parecido"): uma marquinha de traço, feita de formas simples que lembram o banco (onda, chama, losangos, X…), na
// cor que o banco usa. Nada copiado do logotipo de verdade. Banco sem marquinha continua com a sigla.
// Desenho em 32×32; "L" é a cor da letra do banco (currentColor) e "A" a cor de apoio.
const T = 'fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
const MARCAS = Object.freeze([
  [/nubank|roxinho/i, () => `<path ${T} d="M8 23v-8a4.5 4.5 0 0 1 9 0v2a4.5 4.5 0 0 0 9 0V9"/>`], // onda que lembra "nu"
  [/ita[úu]/i, () => `<rect ${T} x="7" y="7" width="18" height="18" rx="5"/><circle cx="16" cy="16" r="3" fill="currentColor"/>`], // moldura
  [/bradesco/i, () => `<path ${T} d="M7 20c3-9 15-9 18 0"/><path ${T} d="M10 24h12"/>`], // arco sobre a base
  [/banco do brasil|^bb$/i, () => `<path ${T} d="M12 7l6 6-6 6-6-6z"/><path ${T} d="M20 13l6 6-6 6-6-6z"/>`], // dois losangos
  [/caixa/i, a => `<path d="M7 8l9 8-9 8z" fill="currentColor"/><path d="M25 8l-9 8 9 8z" fill="${a}"/>`], // dois triângulos
  [/santander/i, () => '<path d="M16 5c4 5 6 8 3 12 2-1 3-3 3-3 2 5-1 12-6 12s-9-4-7-9c1 2 2 3 3 3-2-5 0-10 4-15z" fill="currentColor"/>'], // chama
  [/\binter\b/i, () => `<circle ${T} cx="16" cy="16" r="8"/><circle cx="16" cy="16" r="2.6" fill="currentColor"/>`], // alvo
  [/picpay/i, () => `<path ${T} d="M9 9h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H9a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z"/>`], // balão de conversa
  [/mercado pago/i, () => `<ellipse ${T} cx="12.5" cy="16" rx="6" ry="4.5"/><ellipse ${T} cx="19.5" cy="16" rx="6" ry="4.5"/>`], // aperto de mão
  [/pagbank|pagseguro/i, a => `<rect x="9" y="9" width="14" height="14" rx="4" fill="${a}"/>`], // quadrado amarelo
  [/^xp\b/i, () => '<path d="M9 9l14 14M23 9L9 23" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>'], // X grosso
  [/neon/i, () => `<path ${T} d="M10 23V9l12 14V9"/>`], // N de traço
  [/carteira|dinheiro/i, () => `<rect ${T} x="5" y="10" width="22" height="13" rx="2.5"/><circle ${T} cx="16" cy="16.5" r="2.8"/>`], // cédula
]);

/** 2.5.1: marquinha do banco (SVG em texto) ou null. Usa currentColor = cor da letra do banco. */
export function marcaBanco(nome, apoio = '#FFFFFF') {
  const m = MARCAS.find(([re]) => re.test(String(nome || '')));
  return m ? `<svg viewBox="0 0 32 32" class="banco-marca" aria-hidden="true" focusable="false">${m[1](apoio)}</svg>` : null;
}

/** Tema do banco: { fundo, letra, cor (faixas), apoio, sigla }. Banco que não está na lista: sigla das iniciais e índigo. */
export function temaBanco(nome) {
  const limpo = String(nome || 'Conta').trim() || 'Conta';
  const r = BANCOS.find(b => b.re.test(limpo));
  if (r) { const marca = marcaBanco(limpo, r.apoio); return { fundo: r.fundo, letra: r.letra, cor: r.linha, apoio: r.apoio, sigla: r.sigla, ...(marca ? { marca } : {}) }; }
  const palavras = limpo.replace(/[()]/g, '').split(/\s+/).filter(Boolean);
  const sigla = palavras.length >= 2 ? `${palavras[0][0]}${palavras[1][0]}`.toUpperCase() : limpo.slice(0, 2).toUpperCase();
  return { fundo: 'var(--indigo)', letra: '#FFFFFF', cor: 'var(--indigo)', apoio: 'var(--cyan)', sigla };
}
