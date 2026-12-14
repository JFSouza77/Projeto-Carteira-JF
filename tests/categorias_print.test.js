// 2.9.9.8 (JF, 14/12: "varredura pesada nos prints… como é que ele tá separando cada categoria, para onde vai cada uma"):
// nomes de loja do jeito que vêm no print ou na notificação (maiúsculas, grudados, com cidade) → categoria.
// Decisões antigas que continuam: padaria é Mercado, loteria é Lazer, Leroy Merlin/Havan são Utilidades, Detran/IPVA são Impostos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { categoriaPeloNome } from '../js/caos/conversa.js';
import { limparNomeLoja, categoriaDaMarca } from '../js/caos/notificacao.js';
import { conversar } from '../js/caos/index.js';
import { DEFAULT_CATEGORIES } from '../js/engine.js';

const CASOS = {
  transporte: ['POSTO SHELL VILA VELHA', 'Auto Posto Ipiranga', 'Postoleme', 'POSTO BR 101', 'UBER *TRIP', '99 POP', 'Estapar', 'SEM PARAR', 'Recarga Bilhete Unico', 'Shell Box'],
  mercado: ['ATACADAO SA', 'Assai Atacadista', 'CARREFOUR HIPER', 'Supermercado Extrabom', 'Mart Minas', 'Atacarejo Bom Preco', 'Mercadinho Sao Jose', 'Padaria Pao Quente'],
  saude: ['DROGASIL', 'Droga Raia', 'Pague Menos', 'Laboratorio Sabin', 'ODONTO SORRISO', 'Clinica Popular', 'Unimed'],
  restaurante: ['MC DONALDS', 'Burger King', 'Outback', 'Lanchonete do Ze', 'Pizzaria Bella', 'Starbucks', 'Churrascaria Gaucha'],
  delivery: ['iFood', 'Rappi', 'Ze Delivery'],
  streaming: ['NETFLIX.COM', 'Spotify', 'DISNEY PLUS', 'Globoplay'],
  compras: ['AMAZON MARKETPLACE', 'Shopee', 'Magazine Luiza', 'Casas Bahia', 'Kabum'],
  roupas: ['Renner', 'C&A', 'Riachuelo', 'Centauro', 'Pernambucanas'],
  beleza: ['O Boticario', 'Natura', 'Barbearia do Ze'],
  pet: ['Petz', 'Cobasi', 'Clinica Veterinaria'],
  contas: ['ENEL', 'CEMIG', 'EDP ESCELSA', 'Sabesp', 'Cesan', 'VIVO', 'CLARO', 'TIM', 'OI FIBRA', 'Comgas'],
  educacao: ['Udemy', 'Alura', 'Livraria Cultura'],
  lazer: ['Cinemark', 'Ingresso.com', 'Sympla', 'Parque Beto Carrero', 'Loteria Caixa'],
  jogos: ['Steam', 'PlayStation Store', 'Roblox'],
  'servicos-online': ['OpenAI', 'Canva', 'Google One', 'iCloud', 'Microsoft 365'],
  veiculo: ['Oficina Mecanica do Ze', 'Auto Center', 'Lava Jato'],
  impostos: ['Detran', 'IPVA'],
  apostas: ['Bet365', 'Betano'],
};

test('nome da loja no print cai na categoria certa', () => {
  const erros = [];
  for (const [esperado, nomes] of Object.entries(CASOS)) for (const n of nomes) {
    const l = limparNomeLoja(n);
    const c = categoriaPeloNome(l.nome || n, DEFAULT_CATEGORIES) || categoriaDaMarca(l.nome);
    if (c !== esperado) erros.push(`${n} → ${c} (esperava ${esperado})`);
  }
  assert.deepEqual(erros, []);
});

test('nome curto de operadora só vale sozinho, não no meio da conversa', () => {
  const o = { today: '2026-12-14', memory: {}, mood: 'suave', rng: () => 0.3, now: new Date(2026, 11, 14, 15).getTime(), perfil: {} };
  const d = { categories: DEFAULT_CATEGORIES, expenses: [], accounts: [], incomes: [], transferencias: [], compromissos: [], planos: [] };
  assert.equal(conversar('claro, gastei 30 no mercado', d, o).fala.acao.categoryId, 'mercado');
  assert.equal(categoriaPeloNome('juros do rotativo', DEFAULT_CATEGORIES), 'banco');
  assert.equal(categoriaPeloNome('tim', DEFAULT_CATEGORIES), 'contas');
  assert.notEqual(categoriaPeloNome('vivo de bico', DEFAULT_CATEGORIES), 'contas');
});
