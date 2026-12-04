// Lê os arquivos .md e os .yaml de configuração, resolve datas e ligações
// e confere tudo. Usado pelo site (Astro) e pelo comando `npm run verificar`.
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import * as yaml from 'js-yaml';
import { marked } from 'marked';

const INICIO_CRIACAO = -4300; // posição dos itens com data "criação"
const INICIO_FUTURO = 2099;   // posição dos itens com data "futuro"
export const TIPOS = ['pessoa', 'evento', 'pacto', 'reino', 'lugar', 'profecia'];

/* ---------- utilidades ---------- */
export const normalizar = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const lerYaml = f => (fs.existsSync(f) ? yaml.load(fs.readFileSync(f, 'utf8')) : null);
function arquivosMd(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? arquivosMd(p) : e.name.endsWith('.md') ? [p] : [];
  });
}
/* "[[x]]" escrito sem aspas vira [["x"]] no YAML: aceita os dois jeitos */
function textoLink(v) {
  if (Array.isArray(v) && v.length === 1 && Array.isArray(v[0])) return `[[${v[0][0]}]]`;
  return v;
}
function lista(v) {
  if (v == null) return [];
  if (Array.isArray(v) && v.length === 1 && Array.isArray(v[0])) return [textoLink(v)];
  return (Array.isArray(v) ? v : [v]).map(textoLink);
}
export function anoTexto(y) {
  if (y == null) return '';
  const r = Math.round(y);
  return r <= 0 ? `${-r + (r === 0 ? 1 : 0)} AEC` : `${r} EC`;
}

/* ---------- carregar ---------- */
export function carregar(raiz = process.cwd()) {
  const erros = [], avisos = [];
  const cfg = {
    faixas: lerYaml(path.join(raiz, 'config/faixas.yaml')) || [],
    grupos: lerYaml(path.join(raiz, 'config/grupos.yaml')) || [],
    eras: lerYaml(path.join(raiz, 'config/eras.yaml')) || [],
    escala: lerYaml(path.join(raiz, 'config/escala.yaml')) || {},
  };
  const icones = {};
  const dirIc = path.join(raiz, 'icones');
  if (fs.existsSync(dirIc)) for (const f of fs.readdirSync(dirIc)) if (f.endsWith('.svg'))
    icones[f.slice(0, -4)] = fs.readFileSync(path.join(dirIc, f), 'utf8').replace(/<\?xml.*?\?>/, '').trim();

  const itens = [];
  const porSlug = new Map();
  for (const arq of arquivosMd(path.join(raiz, 'conteudo'))) {
    const rel = path.relative(raiz, arq);
    let fm, corpo;
    try { ({ data: fm, content: corpo } = matter(fs.readFileSync(arq, 'utf8'))); }
    catch (e) { erros.push(`${rel}: cabeçalho YAML inválido — ${e.reason || e.message}. Dica: coloque entre aspas valores com [[ ]], como "[[adao]] + 130".`); continue; }
    const slug = path.basename(arq, '.md');
    if (porSlug.has(slug)) { erros.push(`${rel}: já existe outro arquivo chamado ${slug}.md (${porSlug.get(slug).arquivo})`); continue; }
    const it = { slug, arquivo: rel, fm: fm || {}, corpo: corpo.trim() };
    if (!it.fm.titulo) erros.push(`${rel}: falta "titulo"`);
    if (!it.fm.tipo) erros.push(`${rel}: falta "tipo" (${TIPOS.join(', ')})`);
    else if (!TIPOS.includes(it.fm.tipo)) avisos.push(`${rel}: tipo "${it.fm.tipo}" não é um dos conhecidos (${TIPOS.join(', ')})`);
    if (it.fm.icone && !icones[it.fm.icone]) avisos.push(`${rel}: ícone "${it.fm.icone}" não existe em icones/`);
    itens.push(it); porSlug.set(slug, it);
  }

  /* índice de nomes: slug, título e apelidos */
  const nomes = new Map();
  const marcar = (k, it) => { k = normalizar(k); if (!k) return; const v = nomes.get(k); if (v && v !== it) nomes.set(k, 'AMBIGUO'); else nomes.set(k, it); };
  itens.forEach(it => { marcar(it.slug, it); });
  itens.forEach(it => { marcar(it.fm.titulo || '', it); lista(it.fm.apelidos).forEach(a => marcar(a, it)); });
  porSlug.forEach((it, s) => nomes.set(normalizar(s), it)); // o nome do arquivo sempre vence

  function achar(ref, origem, campo) {
    const m = String(textoLink(ref) ?? '').match(/^\s*\[\[([^\]|]+)(?:\|[^\]]*)?\]\]\s*$/) || [null, ref];
    const k = normalizar(m[1] ?? '');
    const it = nomes.get(k);
    if (it === 'AMBIGUO') { erros.push(`${origem.arquivo}: "${campo}" → [[${m[1]}]] é ambíguo (mais de um item com esse nome). Use o nome do arquivo.`); return null; }
    if (!it) { erros.push(`${origem.arquivo}: "${campo}" → [[${m[1]}]] não existe`); return null; }
    return it;
  }

  /* ---------- datas ---------- */
  // resultado: { v: número | null, aprox, especial: 'criação'|'futuro' }
  const cache = new Map(), visitando = new Set();
  function valor(it, campo) {
    const chave = it.slug + '.' + campo;
    if (cache.has(chave)) return cache.get(chave);
    if (visitando.has(chave)) { erros.push(`${it.arquivo}: "${campo}" depende de si mesmo (ciclo de datas)`); return { v: null }; }
    visitando.add(chave);
    let r = interpretar(it, campo, it.fm[campo]);
    if (campo === 'data' && r.v == null && !r.especial && it.fm.data == null) r = valor(it, 'nascimento');
    visitando.delete(chave); cache.set(chave, r); return r;
  }
  function interpretar(it, campo, bruto) {
    bruto = textoLink(bruto);
    if (bruto == null || bruto === '') return { v: null };
    if (typeof bruto === 'number') return { v: bruto };
    let s = String(bruto).trim(), aprox = false;
    if (/^c\.\s*/i.test(s)) { aprox = true; s = s.replace(/^c\.\s*/i, ''); }
    const n = normalizar(s);
    if (n === 'criacao') return { v: null, especial: 'criação' };
    if (n === 'futuro') return { v: null, especial: 'futuro' };
    let m = s.match(/^entre\s+(-?\d+(?:\.\d+)?)\s+e\s+(-?\d+(?:\.\d+)?)$/i);
    if (m) return { v: +m[1], ate: +m[2], aprox: true };
    m = s.match(/^(-?\d+(?:\.\d+)?)$/);
    if (m) return { v: +m[1], aprox };
    // base (+|- n)
    m = s.match(/^(\[\[[^\]]+\]\](?:\.(nascimento|morte|data))?|nascimento|morte|data)\s*(?:([+-])\s*(\d+(?:\.\d+)?))?$/);
    if (!m) { erros.push(`${it.arquivo}: "${campo}: ${bruto}" — formato de data não reconhecido`); return { v: null }; }
    let alvo = it, campoAlvo = m[1];
    if (m[1].startsWith('[[')) {
      alvo = achar(m[1].replace(/\.(nascimento|morte|data)$/, ''), it, campo); if (!alvo) return { v: null };
      campoAlvo = m[2] || (alvo.fm.data != null ? 'data' : 'nascimento');
    } else if (campoAlvo === campo) { erros.push(`${it.arquivo}: "${campo}" usa a si mesmo`); return { v: null }; }
    const b = valor(alvo, campoAlvo);
    if (b.v == null) { if (b.especial) return { v: null, especial: b.especial, base: alvo }; erros.push(`${it.arquivo}: "${campo}" depende de ${campoAlvo} de ${alvo.slug}, que não tem data`); return { v: null }; }
    const d = m[4] ? (m[3] === '-' ? -1 : 1) * +m[4] : 0;
    return { v: b.v + d, aprox: aprox || !!b.aprox };
  }

  /* ---------- montar cada item ---------- */
  const faixasCfg = cfg.faixas;
  const idsFaixa = new Set(faixasCfg.map(f => f.id));
  for (const it of itens) {
    const f = it.fm;
    it.titulo = f.titulo || it.slug;
    it.rotulo = f.rotulo || it.titulo;
    it.tipo = f.tipo;
    it.icone = f.icone || 'light';
    it.tags = lista(f.tags);
    it.importancia = f.importancia == null ? 3 : Number(f.importancia);
    if (![1, 2, 3].includes(it.importancia)) { avisos.push(`${it.arquivo}: "importancia" deve ser 1, 2 ou 3`); it.importancia = 3; }
    it.camada = it.arquivo.split(/[\\/]/)[1] || 'eventos';
    it.html = marked.parse(it.corpo.replace(/\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g, (_, a, t) => {
      const alvo = nomes.get(normalizar(a));
      return alvo && alvo !== 'AMBIGUO' ? `<a href="@@BASE@@i/${alvo.slug}/">${t || alvo.titulo}</a>` : (t || a);
    }));
    const nasc = valor(it, 'nascimento'), morte = valor(it, 'morte'), data = valor(it, 'data');
    it.nascimento = nasc.v; it.morte = morte.v; it.aproxVida = !!(nasc.aprox || morte.aprox);
    if (it.nascimento != null && it.morte != null && it.morte < it.nascimento) erros.push(`${it.arquivo}: morte antes do nascimento`);
    // posição na régua
    const ordem = Number(f.ordem || 0);
    if (data.especial === 'criação') it.pos = INICIO_CRIACAO + 10 + ordem * 20;
    else if (data.especial === 'futuro') it.pos = INICIO_FUTURO + ordem;
    else if (data.v != null) it.pos = data.v + ordem / 10;
    else it.pos = null;
    it.especial = data.especial || null;
    it.ano = data.v; it.aprox = !!data.aprox; it.ate = data.ate;
    // texto da data
    if (f.data_texto != null) it.dataTexto = String(f.data_texto);
    else if (it.tipo === 'pessoa' && it.nascimento != null && it.morte != null) it.dataTexto = `${-it.nascimento > 0 ? -it.nascimento : anoTexto(it.nascimento)}–${anoTexto(it.morte)}`;
    else if (it.tipo === 'pessoa' && it.nascimento != null && (f.data == null)) it.dataTexto = `nasceu ${anoTexto(it.nascimento)}`;
    else if (it.especial === 'futuro') it.dataTexto = 'futuro';
    else if (it.ano != null) it.dataTexto = it.ate != null ? `entre ${anoTexto(it.ano)} e ${anoTexto(it.ate)}` : (it.aprox ? 'c. ' : '') + anoTexto(it.ano);
    else it.dataTexto = '';
    // faixa
    let fx = f.faixa;
    if (fx && !idsFaixa.has(fx)) { erros.push(`${it.arquivo}: faixa "${fx}" não existe em config/faixas.yaml`); fx = null; }
    if (!fx) fx = (faixasCfg.find(c => c.inclui && Object.entries(c.inclui).every(([k, v]) => k === 'tags' ? lista(v).some(t => it.tags.includes(t)) : f[k] === v)) || {}).id;
    it.faixa = fx || null;
    it.campos = f.campos || null;
    it.refs = f.refs || '';
  }
  /* família */
  for (const it of itens) {
    it.pai = it.fm.pai ? achar(it.fm.pai, it, 'pai') : null;
    it.mae = it.fm.mae ? achar(it.fm.mae, it, 'mae') : null;
    it.filhos = [];
  }
  for (const it of itens) for (const p of [it.pai, it.mae]) if (p) {
    p.filhos.push(it);
    if (p.nascimento != null && it.nascimento != null && it.nascimento < p.nascimento + 10)
      avisos.push(`${it.arquivo}: nasce menos de 10 anos depois de ${p.titulo} (${p.arquivo})`);
  }
  /* ligações */
  const ligacoes = [];
  const lig = (a, b, tipo) => { if (a && b && a !== b) ligacoes.push({ de: a.slug, para: b.slug, tipo }); };
  for (const it of itens) {
    lista(it.fm.vem_de).forEach(r => lig(achar(r, it, 'vem_de'), it, 'seq'));
    lista(it.fm.relacionado).forEach(r => lig(it, achar(r, it, 'relacionado'), 'rel'));
    lista(it.fm.liga).forEach(l => {
      if (typeof l === 'string') return lig(it, achar(l, it, 'liga'), 'rel');
      lig(it, achar(l.para, it, 'liga'), l.tipo || 'rel');
    });
    if (it.fm.periodo_ate) it.periodoAte = achar(it.fm.periodo_ate, it, 'periodo_ate');
  }
  /* avisos úteis */
  const titulos = new Map();
  itens.forEach(it => { const k = normalizar(it.titulo); titulos.set(k, [...(titulos.get(k) || []), it.arquivo]); });
  titulos.forEach((v, k) => { if (v.length > 1) avisos.push(`título repetido "${k}": ${v.join(', ')} — use o nome do arquivo nas ligações`); });
  itens.forEach(it => { if (it.faixa && it.pos == null) avisos.push(`${it.arquivo}: tem faixa mas não tem data — não aparece na linha do tempo`); });

  const grupos = cfg.grupos.map(g => ({ ...g, inicio: g.inicio ? achar(g.inicio, { arquivo: 'config/grupos.yaml' }, 'inicio')?.slug : null, fim: g.fim ? achar(g.fim, { arquivo: 'config/grupos.yaml' }, 'fim')?.slug : null }));
  const eras = cfg.eras.map(e => ({ ...e, inicio: achar(e.inicio, { arquivo: 'config/eras.yaml' }, 'inicio')?.slug }));
  return { itens, porSlug, ligacoes, cfg, grupos, eras, icones, erros, avisos };
}

/* dados enxutos para a linha do tempo no navegador */
export function dadosLinhaDoTempo(m) {
  const visiveis = m.itens.filter(it => it.faixa && it.pos != null);
  const vis = new Set(visiveis.map(i => i.slug));
  const usados = new Set(m.itens.map(i => i.icone));
  const esc = m.cfg.escala || {};
  const cortes = [{ de: INICIO_CRIACAO, ate: -4027, texto: '≈ dias criativos (sem datas)' }, ...(esc.cortes || []), { de: 2030, ate: INICIO_FUTURO - 1, texto: '≈ futuro (sem datas)' }];
  return {
    faixas: m.cfg.faixas.map(f => ({ id: f.id, titulo: f.titulo, tipo: f.tipo || null, descricao: f.descricao || '', refs: f.refs || '' })),
    grupos: m.grupos, eras: m.eras,
    escala: { K: esc.pixels_por_ano || 1.15, MIN: esc.espaco_minimo || 132, CMIN: esc.espaco_convergencia || 170, FUT: INICIO_FUTURO, INI: INICIO_CRIACAO, cortes },
    itens: Object.fromEntries(m.itens.map(it => [it.slug, {
      t: it.rotulo, tit: it.titulo, tipo: it.tipo, imp: it.importancia, cam: it.camada, ic: it.icone, d: it.dataTexto, html: it.html, refs: it.refs, campos: it.campos,
      ...(vis.has(it.slug) ? { f: it.faixa, y: it.pos, conv: !!it.fm.convergencia, brk: !!it.fm.nova_linha, dia: !!/^(criação)$/.test(it.especial || '') } : {}),
      ...(it.periodoAte ? { ate: it.periodoAte.slug, ptxt: it.fm.periodo_texto || '' } : {}),
    }])),
    vidas: m.itens.filter(it => it.fm.mostrar_vida && it.nascimento != null && it.morte != null).sort((a, b) => a.nascimento - b.nascimento).map(it => [it.titulo, it.nascimento, it.morte, it.slug]),
    ligacoes: m.ligacoes.filter(l => m.porSlug.has(l.de) && m.porSlug.has(l.para)).map(l => [l.de, l.para, l.tipo]),
    icones: Object.fromEntries([...usados].filter(k => m.icones[k]).map(k => [k, m.icones[k].replace(/^<svg[^>]*>|<\/svg>$/g, '')])),
  };
}
