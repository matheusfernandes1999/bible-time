import { carregar } from './modelo.mjs';
let cache;
/* Carrega uma vez por build. Em `npm run dev`, recarrega a cada página para refletir edições. */
export function modelo() {
  if (!cache || import.meta.env.DEV) {
    cache = carregar();
    if (cache.erros.length) throw new Error('Erros no conteúdo:\n' + cache.erros.join('\n'));
  }
  return cache;
}
export const BASE = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : import.meta.env.BASE_URL + '/';
export const fixBase = html => html.replaceAll('@@BASE@@', BASE);
