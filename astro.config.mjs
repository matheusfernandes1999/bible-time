import { defineConfig } from 'astro/config';
import path from 'node:path';

// Em `npm run dev`, recarrega a página quando um arquivo de conteúdo, config ou ícone muda.
const recarregarConteudo = {
  name: 'recarregar-conteudo',
  configureServer(server) {
    const pastas = ['conteudo', 'config', 'icones'].map(p => path.resolve(p));
    server.watcher.add(pastas);
    const recarregar = f => { if (pastas.some(p => f.startsWith(p))) server.ws.send({ type: 'full-reload' }); };
    server.watcher.on('change', recarregar);
    server.watcher.on('add', recarregar);
    server.watcher.on('unlink', recarregar);
  },
};

// Publicado em https://matheusfernandes1999.github.io/bible-time/
// Se mudar o nome do repositório ou usar domínio próprio, ajuste "site" e "base".
export default defineConfig({
  site: 'https://matheusfernandes1999.github.io',
  base: '/bible-time',
  trailingSlash: 'always',
  vite: { plugins: [recarregarConteudo] },
});
