// Gera o par de chaves dos lembretes (VAPID). Rode UMA vez, na pasta do projeto:
//   node ferramentas/gerar_vapid.js --instalar
// 2.5.5.5 (JF, 07/12: "Lembretes não configurados no servidor"): com --instalar ele faz tudo sozinho, num comando só:
//   · grava a chave PÚBLICA no servidor/wrangler.toml (VAPID_PUBLIC_KEY);
//   · manda a chave PRIVADA direto pro segredo do Cloudflare (VAPID_PRIVATE_JWK), sem mostrar na tela;
//   · publica o servidor de novo (npx wrangler deploy).
// Sem --instalar, só mostra as duas (jeito antigo). Nunca cole a privada em arquivo do repositório nem no chat.

import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const pub = Buffer.from(new Uint8Array(await crypto.subtle.exportKey('raw', publicKey))).toString('base64url');
const jwk = JSON.stringify(await crypto.subtle.exportKey('jwk', privateKey));

if (!process.argv.includes('--instalar')) {
  console.log('\nChave PÚBLICA (cole em VAPID_PUBLIC_KEY no servidor/wrangler.toml):\n');
  console.log(pub);
  console.log('\nChave PRIVADA (só no segredo; rode "npx wrangler secret put VAPID_PRIVATE_JWK" dentro de servidor/ e cole a linha abaixo):\n');
  console.log(jwk);
  console.log('\nDica: com "--instalar" no fim do comando eu faço tudo sozinho.\n');
  process.exit(0);
}

const servidor = join(dirname(fileURLToPath(import.meta.url)), '..', 'servidor');
const toml = join(servidor, 'wrangler.toml');
const passo = (n, t) => console.log(`\n${n}/3 ${t}`);
// no Windows o npx é um .cmd: precisa do shell. O comando vai inteiro numa frase (sem lista de argumentos), que é o
// jeito que o Node não reclama (aviso DEP0190, JF 07/12); os argumentos são fixos, nada vem de fora
const npx = (args, entrada) => spawnSync(`npx ${args.join(' ')}`, { cwd: servidor, shell: true, input: entrada, stdio: [entrada ? 'pipe' : 'inherit', 'inherit', 'inherit'] });

passo(1, 'Guardando a chave pública no wrangler.toml…');
const antes = readFileSync(toml, 'utf8');
if (!/^VAPID_PUBLIC_KEY\s*=.*$/m.test(antes)) { console.error('Não achei a linha VAPID_PUBLIC_KEY no wrangler.toml. Chama o Wally.'); process.exit(1); }
writeFileSync(toml, antes.replace(/^VAPID_PUBLIC_KEY\s*=.*$/m, `VAPID_PUBLIC_KEY = "${pub}"`));
console.log('   ok');

passo(2, 'Mandando a chave privada pro segredo do Cloudflare (ela não aparece na tela)…');
const s = npx(['wrangler', 'secret', 'put', 'VAPID_PRIVATE_JWK'], jwk);
if (s.status !== 0) {
  writeFileSync(toml, antes); // volta como estava, pra pública e privada não ficarem diferentes
  console.error('\nNão deu pra guardar o segredo (você está logado? rode "npx wrangler login" dentro de servidor/ e tente de novo).');
  process.exit(1);
}

passo(3, 'Publicando o servidor…');
const d = npx(['wrangler', 'deploy']);
if (d.status !== 0) { console.error('\nO segredo foi guardado, mas a publicação falhou. Rode "npx wrangler deploy" dentro de servidor/.'); process.exit(1); }

console.log('\nPronto! Lembretes ligados. Manda esta chave PÚBLICA pro Wally (ela pode ser vista por todo mundo, sem problema):\n');
console.log(pub);
console.log('');
