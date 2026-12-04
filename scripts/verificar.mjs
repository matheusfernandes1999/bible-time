// npm run verificar — confere os arquivos de conteúdo sem gerar o site.
import { carregar } from '../src/lib/modelo.mjs';

const m = carregar();
const n = m.itens.length;
const naLinha = m.itens.filter(i => i.faixa && i.pos != null).length;
for (const a of m.avisos) console.log('  aviso:', a);
for (const e of m.erros) console.log('  ERRO: ', e);
console.log(`\n${n} itens (${naLinha} na linha do tempo), ${m.ligacoes.length} ligações, ${Object.keys(m.icones).length} ícones.`);
if (m.erros.length) { console.log(`${m.erros.length} erro(s). Corrija antes de publicar.`); process.exit(1); }
console.log(m.avisos.length ? `Tudo certo (com ${m.avisos.length} aviso(s)).` : 'Tudo certo.');
