/* Linha do tempo proporcional — desenha a partir do JSON #dados (gerado dos arquivos .md).
   Zoom com níveis de detalhe (campo "importancia"), camadas, ligações ao tocar e régua à direita. */
(() => {
const DADOS = JSON.parse(document.getElementById('dados').textContent);
const BASE = document.body.dataset.base || '/';
const { faixas: FAIXAS, grupos: GRUPOS, eras: ERAS, escala: E, itens: I, vidas: VIDAS, ligacoes: LIG, icones: ICONES } = DADOS;
const LW = 170, LW_OFF = 34, TOP = 40, { K, MIN, CMIN, FUT, INI } = E;
const CORTES = E.cortes.map(c => [c.de, c.ate, c.texto]);
const TODOS = Object.entries(I).filter(([, v]) => v.f).map(([id, v]) => ({ id, ...v }));
const ANO_HOJE = new Date().getFullYear();
const svg = k => `<svg viewBox="0 0 100 100" aria-hidden="true">${ICONES[k] || ICONES.light || ''}</svg>`;
const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const fmt = y => { if (y >= FUT) return 'futuro'; y = Math.round(y); return y <= 0 ? `${-y + (y === 0 ? 1 : 0)} AEC` : `${y} EC`; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const guardar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const ler = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } };

/* ---------- estado ---------- */
const ZMIN = 0.3, ZMAX = 3;
const NIVEIS = { 1: { nome: 'Essencial', z: 0.45 }, 2: { nome: 'Principal', z: 0.8 }, 3: { nome: 'Detalhado', z: 1.3 } };
const CAMADAS = [['pessoas', 'Pessoas'], ['eventos', 'Eventos'], ['pactos', 'Pactos'], ['potencias', 'Potências']];
let z = Math.min(ZMAX, Math.max(ZMIN, ler('zoom', 0.8)));
let camOff = new Set(ler('camadasOff', []));
let todas = ler('todasLigacoes', false);
let hidden = new Set();
const nivel = () => (z < 0.6 ? 1 : z < 1.05 ? 2 : 3);
const visivel = n => n.f && n.imp <= nivel() && !camOff.has(n.cam);

const canvas = document.getElementById('canvas'), lanesEl = document.getElementById('lanes'), barraTopo = document.querySelector('.topo');
let L = null, ROWS = [], CONV = [], vidasVis = [];

/* ---------- escala ---------- */
/* Escala adaptada ao zoom:
   B) proporção suavizada — nos níveis Essencial e Principal o espaço cresce mais devagar que o tempo (potência < 1);
   A) vazios encolhidos — um intervalo longo sem itens visíveis vira uma faixa curta com a duração real escrita.
   A ordem e o alinhamento entre as faixas nunca mudam: todas usam a mesma escala. */
const ESCALA = { 1: { alfa: 0.5, limite: 250 }, 2: { alfa: 0.72, limite: 450 }, 3: { alfa: 1, limite: Infinity } };
const D0 = 40, ALTURA_VAZIO = 190;
function segmento(a, b) { /* altura em px entre os anos a e b (consecutivos) */
  const fixo = CORTES.find(([c0, c1]) => a >= c0 && b <= c1);
  if (fixo) return { px: 60 * (b - a) / (fixo[1] - fixo[0]) };
  const dy = b - a, k = K * z, { alfa, limite } = ESCALA[nivel()];
  if (dy > limite) return { px: ALTURA_VAZIO, vazio: true };
  return { px: dy <= D0 ? dy * k : k * D0 * Math.pow(dy / D0, alfa) };
}
function layout() {
  const stops = new Map();
  const add = (y, o) => { if (!stops.has(y)) stops.set(y, []); if (o) stops.get(y).push(o); };
  ROWS.forEach(r => { if (!hidden.has(r.f)) add(r.y, { id: r.id, lane: r.f }); });
  CONV.forEach(c => add(c.y, { id: c.id, conv: 1 }));
  CORTES.forEach(c => { add(c[0], { cut: 1 }); add(c[1]); });
  add(ANO_HOJE);
  const ys = [...stops.keys()].sort((a, b) => a - b);
  const last = {}; const pos = {}; const yAt = []; const vazios = [];
  let p = 0, prev = null;
  ys.forEach(y => {
    if (prev != null) { const sg = segmento(prev, y); p += sg.px; if (sg.vazio) { vazios.push([prev, y]); p = Math.max(p, Math.max(0, ...Object.values(last)) + ALTURA_VAZIO); } }
    stops.get(y).forEach(o => {
      if (o.cut) { const m = Math.max(0, ...Object.values(last)) + 80; if (p < m) p = m; }
      else if (o.conv) { FAIXAS.forEach(l => { if (last[l.id] != null && p < last[l.id] + CMIN) p = last[l.id] + CMIN; }); }
      else if (last[o.lane] != null && p < last[o.lane] + MIN) p = last[o.lane] + MIN;
    });
    stops.get(y).forEach(o => { if (o.cut) return; if (o.conv) FAIXAS.forEach(l => last[l.id] = p + CMIN - MIN); else last[o.lane] = p; pos[o.id] = p; });
    yAt.push([y, p]); prev = y;
  });
  return { H: p + 260, pos, yAt, vazios };
}
function interp(y) { const a = L.yAt; if (y <= a[0][0]) return a[0][1]; for (let i = 1; i < a.length; i++) { if (a[i][0] >= y) { const [y0, p0] = a[i - 1], [y1, p1] = a[i]; return p0 + (p1 - p0) * (y - y0) / ((y1 - y0) || 1); } } return a[a.length - 1][1]; }
function inv(p) { const a = L.yAt; if (p <= a[0][1]) return a[0][0]; for (let i = 1; i < a.length; i++) { if (a[i][1] >= p) { const [y0, p0] = a[i - 1], [y1, p1] = a[i]; return y0 + (y1 - y0) * (p - p0) / ((p1 - p0) || 1); } } return a[a.length - 1][0]; }
const topoCanvas = () => canvas.getBoundingClientRect().top + scrollY + TOP; /* posição (no documento) do ano zero da escala */

function nodeHTML(id, cls = '') {
  const n = I[id];
  return `<button class="node i${n.imp} ${cls}" data-id="${id}"><div class="circ">${svg(n.ic)}</div><div class="lbl">${esc(n.t)}${n.d ? `<div class="date">${esc(n.d)}</div>` : ''}</div></button>`;
}

/* ---------- desenho ---------- */
function render() {
  const vis = TODOS.filter(visivel);
  CONV = vis.filter(n => n.conv); ROWS = vis.filter(n => !n.conv);
  const nv = nivel();
  vidasVis = nv >= 2 && !camOff.has('pessoas') ? VIDAS.filter(v => I[v[3]] && I[v[3]].imp <= nv) : [];
  L = layout();
  const temItens = new Set(ROWS.map(r => r.f));
  const vida = FAIXAS.find(l => l.tipo === 'vida');
  if (vida && vidasVis.length) temItens.add(vida.id);
  const vazia = l => !temItens.has(l.id);
  const fechada = l => hidden.has(l.id) || vazia(l);

  lanesEl.innerHTML = '';
  let x = 0; const lx = {}; FAIXAS.forEach(l => { const w = fechada(l) ? LW_OFF : LW; lx[l.id] = x + w / 2; x += w; });
  canvas.style.height = (L.H + TOP) + 'px';
  lanesEl.style.width = (x + 24) + 'px';
  document.documentElement.style.setProperty('--barra-h', barraTopo.getBoundingClientRect().height + 'px');
  const primeira = FAIXAS.find(l => l.tipo !== 'vida' && !fechada(l));

  const S = [];
  const corGrupo = {}; GRUPOS.forEach(g => g.faixas.forEach(f => corGrupo[f] = g.cor));
  FAIXAS.forEach(l => {
    if (fechada(l)) return;
    S.push(`<line x1="${lx[l.id]}" y1="0" x2="${lx[l.id]}" y2="${L.H}" class="guide"/>`);
    const c = el(`<div class="lcol" style="left:${lx[l.id] - LW / 2}px;width:${LW}px;height:${L.H + TOP}px"><button class="lnome" style="${corGrupo[l.id] ? '--g:' + corGrupo[l.id] : ''}" title="${esc(l.descricao || l.titulo)}">${esc(l.titulo)}</button></div>`);
    if (l.descricao) c.querySelector('.lnome').onclick = () => abrirFaixa(l);
    lanesEl.appendChild(c);
  });
  const milhar = n => Math.round(n).toLocaleString('pt-BR');
  L.vazios.forEach(([a, b]) => {
    const p1 = interp(a) + TOP + 78, p2 = interp(b) + TOP - 48; if (p2 - p1 < 22) return;
    lanesEl.appendChild(el(`<div class="cutband vz" style="top:${p1}px;height:${p2 - p1}px;width:${x}px"><span>≈ ${milhar(b - a)} anos</span></div>`));
  });
  CORTES.forEach(([a, b, t]) => {
    const p1 = interp(a) + TOP, p2 = interp(b) + TOP;
    lanesEl.appendChild(el(`<div class="cutband" style="top:${p1 + 6}px;height:${p2 - p1 - 12}px;width:${x}px"><span>${esc(t)}</span></div>`));
  });

  /* barras de vida */
  if (vida && !fechada(vida)) vidasVis.forEach(([t, a, b], i) => {
    const cx = lx[vida.id] - 84 + (i % 7) * 10.5; const p1 = interp(a) + TOP, p2 = interp(b) + TOP;
    S.push(`<line x1="${cx}" y1="${p1}" x2="${cx}" y2="${p2}" class="life"/><circle cx="${cx}" cy="${p1}" r="4" class="lifedot"/><circle cx="${cx}" cy="${p2}" r="3" class="lifeend"/><text x="${cx + 5}" y="${p1 + 4}" class="lifelbl" transform="rotate(90 ${cx + 5} ${p1 + 4})">${esc(t)} · ${fmt(a).replace(' AEC', '')}–${fmt(b)}</text>`);
  });
  const P = id => { const n = I[id]; if (!n || !n.f || fechada({ id: n.f }) || L.pos[id] == null) return null; return [lx[n.f], L.pos[id] + TOP]; };

  /* sequência dentro de cada faixa (sempre visível) */
  const porFaixa = {}; ROWS.forEach(r => (porFaixa[r.f] = porFaixa[r.f] || []).push(r));
  Object.entries(porFaixa).forEach(([lane, rs]) => {
    if (hidden.has(lane)) return; rs.sort((a, b) => a.y - b.y);
    for (let i = 1; i < rs.length; i++) {
      if (rs[i].brk) continue; const a = P(rs[i - 1].id), b = P(rs[i].id); if (!a || !b) continue;
      const conv = CONV.find(c => c.y > rs[i - 1].y && c.y < rs[i].y);
      S.push(`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" class="chainl ${conv ? 'thru' : ''} ${rs[i - 1].dia ? 'day6' : ''}" data-a="${rs[i - 1].id}" data-b="${rs[i].id}"/>`);
    }
  });
  /* períodos (ex.: 7º dia) na faixa de tempo de vida */
  if (vida && !fechada(vida)) Object.entries(I).forEach(([id, n]) => {
    if (!n.ate) return; const a = P(id), b = P(n.ate); if (!a || !b) return; const xx = lx[vida.id] + 60;
    S.push(`<line x1="${xx}" y1="${a[1]}" x2="${xx}" y2="${b[1]}" class="periodo"/><path d="M${xx} ${a[1]}H${a[0] - 40}" class="lk day"/><text x="${xx - 8}" y="${a[1] + 20}" class="daylbl" transform="rotate(90 ${xx - 8} ${a[1] + 20})">${esc(n.ptxt)}</text>`);
  });
  /* grupos (filhos de Noé) */
  GRUPOS.forEach((g, gi) => {
    const v = g.faixas.filter(l => lx[l] != null && !fechada({ id: l })); if (!v.length || !g.inicio || !I[g.inicio] || I[g.inicio].y == null) return;
    const f = interp(I[g.inicio].y) + TOP, fim = g.fim && I[g.fim] && I[g.fim].y != null ? interp(I[g.fim].y) + TOP : f + 1500;
    const x1 = lx[v[0]] - (LW / 2) + 6, x2 = lx[v[v.length - 1]] + (LW / 2) - 6;
    S.push(`<defs><linearGradient id="gg${gi}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${g.cor}" stop-opacity=".10"/><stop offset="1" stop-color="${g.cor}" stop-opacity="0"/></linearGradient></defs><rect x="${x1}" y="${f + 40}" width="${x2 - x1}" height="${Math.max(60, fim - f)}" rx="14" fill="url(#gg${gi})" stroke="${g.cor}" stroke-opacity=".35" stroke-dasharray="3 5"/>`);
    lanesEl.appendChild(el(`<div class="gtag" style="left:${(x1 + x2) / 2}px;top:${f + 92}px;--g:${g.cor}">${esc(g.nome)}</div>`));
  });
  /* ligações (aparecem ao tocar num item, ou todas se ligado) */
  LIG.forEach(([f, t, k]) => {
    const a = P(f), b = P(t); if (!a || !b) return; let d;
    if (Math.abs(a[0] - b[0]) < 4) { const bx = a[0] - 46; d = `M${a[0]} ${a[1]}C${bx} ${a[1]},${bx} ${b[1]},${b[0]} ${b[1]}`; }
    else if (Math.abs(a[1] - b[1]) < 4) { d = `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`; }
    else {
      const dir = b[0] > a[0] ? 1 : -1, vx = b[0] - dir * 22, r = 10, sy = b[1] > a[1] ? 1 : -1;
      d = `M${a[0]} ${a[1]}H${vx - dir * r}Q${vx} ${a[1]} ${vx} ${a[1] + sy * r}V${b[1] - sy * r}Q${vx} ${b[1]} ${vx + dir * r} ${b[1]}H${b[0]}`;
    }
    const cls = k === 'revela' ? 'prom' : k === 'dia' ? 'day' : k;
    S.push(`<path d="${d}" class="lk ${cls}" data-a="${f}" data-b="${t}"/>`);
  });
  lanesEl.appendChild(el(`<svg class="wires" width="${x}" height="${L.H + TOP}">${S.join('')}</svg>`));
  /* convergências */
  CONV.forEach(c => {
    const p = P(c.id); if (!p) return; const left = primeira ? lx[primeira.id] - LW / 2 : 0;
    lanesEl.appendChild(el(`<div class="convband" style="top:${p[1]}px;left:${left}px;width:${x - left}px"></div>`));
    const b = el(nodeHTML(c.id, 'big')); b.style.left = p[0] + 'px'; b.style.top = p[1] + 'px'; lanesEl.appendChild(b);
  });
  ROWS.forEach(r => { const p = P(r.id); if (!p) return; const b = el(nodeHTML(r.id)); b.style.left = p[0] + 'px'; b.style.top = p[1] + 'px'; lanesEl.appendChild(b); });
  if (!vis.length) lanesEl.appendChild(el(`<div class="vazio">Nenhum item com essas camadas. <button>Mostrar tudo</button></div>`)).querySelector('button').onclick = () => { camOff.clear(); guardar('camadasOff', []); render(); };
  lanesEl.querySelectorAll('.node').forEach(b => {
    b.onclick = () => abrir(b.dataset.id);
    b.onmouseenter = () => { clearTimeout(tSair); if (!aberto) acender(b.dataset.id); };
    b.onmouseleave = () => { if (!aberto) tSair = setTimeout(apagar, 220); };
  });
  if (aberto) acender(aberto);
  atualizarControles();
  regua(true);
}

/* ---------- zoom ---------- */
let zPend = null, zAnc = null;
function zoomPara(nz, ancY = innerHeight / 2) {
  nz = Math.min(ZMAX, Math.max(ZMIN, nz)); if (Math.abs(nz - z) < 0.001) return;
  const t0 = topoCanvas(), ano = inv(ancY + scrollY - t0);
  z = nz; guardar('zoom', z); render();
  scrollTo(scrollX, topoCanvas() + interp(ano) - ancY);
}
function agendarZoom(nz, ancY) {
  const prim = zPend == null; zPend = nz; zAnc = ancY;
  if (prim) requestAnimationFrame(() => { const a = zPend, b = zAnc; zPend = null; zoomPara(a, b); });
}
const passo = d => zoomPara(d > 0 ? Math.min(ZMAX, z * 1.35) : Math.max(ZMIN, z / 1.35));
addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); agendarZoom((zPend ?? z) * Math.exp(-e.deltaY * 0.01), e.clientY); }, { passive: false });
let pin = null;
const dist = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
addEventListener('touchstart', e => { if (e.touches.length === 2) pin = { d: dist(e), z, y: (e.touches[0].clientY + e.touches[1].clientY) / 2 }; }, { passive: true });
addEventListener('touchmove', e => { if (pin && e.touches.length === 2) { e.preventDefault(); agendarZoom(pin.z * dist(e) / pin.d, pin.y); } }, { passive: false });
addEventListener('touchend', e => { if (e.touches.length < 2) pin = null; });
document.addEventListener('gesturestart', e => e.preventDefault());
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,textarea')) return;
  if (e.key === '+' || e.key === '=') passo(1); else if (e.key === '-' || e.key === '_') passo(-1);
});

/* ---------- régua da direita ---------- */
const reguaEl = document.querySelector('.regua'), rTicks = document.getElementById('rTicks'), rAno = document.getElementById('rAno'), rEra = document.getElementById('rEra'), rEv = document.getElementById('rEv'), rCentro = document.getElementById('rCentro');
const ERAS_Y = ERAS.filter(e => e.inicio && I[e.inicio] && I[e.inicio].y != null).map(e => ({ nome: e.nome, y: I[e.inicio].y })).sort((a, b) => a.y - b.y);
const CRIACAO = TODOS.filter(n => n.y < -4026.5).sort((a, b) => a.y - b.y);
const PASSOS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
let mostrado = null, alvoAno = null, textoAno = '', evAtual = null, animando = false;

function regua(forcar) {
  if (!L) return;
  const t0 = topoCanvas(), meio = innerHeight / 2, pTop = scrollY - t0, pC = pTop + meio;
  /* a régua começa logo abaixo dos títulos das faixas */
  const r0 = Math.max(0, Math.min(innerHeight * 0.45, barraTopo.getBoundingClientRect().bottom));
  reguaEl.style.top = r0 + 'px'; rCentro.style.top = (meio - r0) + 'px';
  const yTop = inv(pTop), yBot = inv(pTop + innerHeight), yC = inv(pC);
  /* espaçamento das marcas conforme o zoom local */
  const ppa = Math.max(0.0001, (interp(yC + 5) - interp(yC - 5)) / 10);
  const passoAno = PASSOS.find(s => s * ppa >= 46) || 1000;
  const H = [];
  let ult = -1e9; const vHoje = interp(ANO_HOJE) - pTop;
  for (let y = Math.ceil(Math.max(yTop, -4026) / passoAno) * passoAno; y <= Math.min(yBot, 2030) && H.length < 160; y += passoAno) {
    if (CORTES.some(([a, b]) => y > a && y < b) || L.vazios.some(([a, b]) => y > a && y < b)) continue;
    const vy = interp(y) - pTop - r0; if (vy < -10 || Math.abs(vy + r0 - vHoje) < 18) continue; if (vy - ult < 24) continue; ult = vy;
    const forte = y % (passoAno * 5) === 0;
    H.push(`<div class="rt ${forte ? 'forte' : ''}" style="top:${vy}px"><span>${fmt(y)}</span></div>`);
  }
  const hj = interp(ANO_HOJE) - pTop - r0; if (hj > -20 && hj < innerHeight + 20) H.push(`<div class="rt hoje" style="top:${hj}px"><span>hoje</span></div>`);
  /* marcadores: itens que estão na tela */
  lanesEl.querySelectorAll('.node').forEach(b => {
    const n = I[b.dataset.id], vy = parseFloat(b.style.top) - TOP - pTop - r0; if (vy < -10 || vy > innerHeight + 10) return;
    H.push(`<button class="rm i${n.imp}" style="top:${vy}px" data-id="${b.dataset.id}" title="${esc(n.t)}${n.d ? ' · ' + esc(n.d) : ''}"></button>`);
  });
  rTicks.innerHTML = H.join('');
  rTicks.querySelectorAll('.rm').forEach(m => m.onclick = () => abrir(m.dataset.id));

  /* ano no centro */
  let txt, num = null, era = '';
  if (yC < -4026.5) { const d = CRIACAO.filter(n => n.y <= yC + 3).pop() || CRIACAO[0]; txt = d ? d.t : 'Criação'; era = 'Dias criativos'; }
  else if (yC >= FUT - 0.5) { txt = 'Futuro'; era = 'Profecias'; }
  else if (yC > 2030) { txt = 'Futuro'; era = ''; }
  else { num = yC; const er = ERAS_Y.filter(e => e.y <= yC + 0.5).pop(); era = er ? er.nome : ''; }
  const corte = CORTES.find(([a, b]) => yC > a + 1 && yC < b - 1 && a > -4026 && b < FUT - 1) || L.vazios.find(([a, b]) => yC > a + 1 && yC < b - 1);
  rEra.textContent = era; rCentro.classList.toggle('texto', num == null);
  rCentro.classList.toggle('aprox', !!corte);
  if (num == null) { mostrado = null; alvoAno = null; textoAno = txt; rAno.textContent = txt; }
  else { alvoAno = num; if (mostrado == null || reduzir || forcar === 'pular') mostrado = num; animarAno(); }
  /* item que está passando pelo centro */
  let perto = null, dmin = 46;
  lanesEl.querySelectorAll('.node').forEach(b => { const d = Math.abs(parseFloat(b.style.top) - TOP - pC); if (d < dmin) { dmin = d; perto = b.dataset.id; } });
  if (perto !== evAtual) {
    evAtual = perto;
    rEv.classList.remove('on'); void rEv.offsetWidth;
    if (perto) { rEv.textContent = I[perto].t; rEv.classList.add('on'); rCentro.classList.toggle('ouro', I[perto].imp === 1); pulsar(); }
    else rCentro.classList.remove('ouro');
  }
}
function animarAno() {
  if (animando) return; animando = true;
  const passoA = () => {
    if (alvoAno == null) { animando = false; return; }
    const d = alvoAno - mostrado; mostrado = Math.abs(d) < 0.5 ? alvoAno : mostrado + d * 0.22;
    const t = (rCentro.classList.contains('aprox') ? '≈ ' : '') + fmt(mostrado);
    if (t !== textoAno) { textoAno = t; rAno.textContent = t; }
    if (mostrado !== alvoAno) requestAnimationFrame(passoA); else animando = false;
  };
  requestAnimationFrame(passoA);
}
function pulsar() { rCentro.classList.remove('pulso'); void rCentro.offsetWidth; rCentro.classList.add('pulso'); }
let rPend = false;
const agendarRegua = () => { if (rPend) return; rPend = true; requestAnimationFrame(() => { rPend = false; regua(); }); };
addEventListener('scroll', agendarRegua, { passive: true });
addEventListener('resize', agendarRegua);
document.getElementById('zMais').onclick = () => passo(1);
document.getElementById('zMenos').onclick = () => passo(-1);

/* ---------- controles (camadas, ligações, nível) ---------- */
const filtrosEl = document.getElementById('filtros');
CAMADAS.forEach(([id, nome]) => {
  const b = el(`<button class="cam" data-cam="${id}" aria-pressed="true">${nome}</button>`);
  b.onclick = () => { camOff.has(id) ? camOff.delete(id) : camOff.add(id); guardar('camadasOff', [...camOff]); render(); };
  filtrosEl.appendChild(b);
});
const bLig = el(`<button class="cam lig"></button>`);
bLig.onclick = () => { todas = !todas; guardar('todasLigacoes', todas); atualizarControles(); };
filtrosEl.appendChild(bLig);
const nivelEl = document.getElementById('zNivel');
function atualizarControles() {
  filtrosEl.querySelectorAll('[data-cam]').forEach(b => { const on = !camOff.has(b.dataset.cam); b.classList.toggle('off', !on); b.setAttribute('aria-pressed', on); });
  bLig.textContent = 'Todas as ligações'; bLig.classList.toggle('off', !todas); bLig.setAttribute('aria-pressed', todas);
  document.body.classList.toggle('todas', todas);
  const nv = nivel(); nivelEl.textContent = NIVEIS[nv].nome; nivelEl.dataset.n = nv;
}
nivelEl.onclick = () => { const nv = nivel(); zoomPara(NIVEIS[nv === 3 ? 1 : nv + 1].z); };

/* ---------- detalhes ---------- */
const sheet = document.getElementById('sheet'), veil = document.getElementById('veil');
const ROT = { quando: 'Quando e onde', partes: 'Partes', objetivo: 'Objetivo', cumprimento: 'Cumprimento', bilateral: 'Bilateral', revela: 'Revela sobre o descendente' };
const relacionados = id => [...new Set(LIG.filter(l => l[0] === id || l[1] === id).map(l => l[0] === id ? l[1] : l[0]))];
let aberto = null;
let tSair = null, acesoId = null;
/* relacionados que não estão na tela surgem em volta do item: os anteriores em cima, os posteriores embaixo */
function fantasmas(id) {
  limparFantasmas();
  const centro = lanesEl.querySelector(`.node[data-id="${CSS.escape(id)}"]`); if (!centro) return;
  const cx = parseFloat(centro.style.left), cy = parseFloat(centro.style.top), n0 = I[id];
  const barraB = barraTopo.getBoundingClientRect().bottom, reguaR = document.querySelector('.regua').getBoundingClientRect().right;
  const naTela = o => { const b = lanesEl.querySelector(`.node[data-id="${CSS.escape(o)}"] .circ`); if (!b) return false; const r = b.getBoundingClientRect(); return r.top > barraB + 12 && r.bottom < innerHeight - 12 && r.left > reguaR + 4 && r.right < innerWidth - 4; };
  const fora = relacionados(id).filter(o => I[o] && !naTela(o));
  if (!fora.length) return;
  const cima = [], baixo = [];
  fora.forEach(o => { const y = I[o].y; (y != null && n0.y != null && y < n0.y ? cima : baixo).push(o); });
  const camada = el(`<div class="fantasmas"></div>`), S = [];
  const anos = o => { const a = I[o].y, b = n0.y; if (a == null || b == null || a >= FUT || b >= FUT || a < -4026.5 || b < -4026.5) return ''; const d = Math.round(Math.abs(b - a)); return d ? `${d.toLocaleString('pt-BR')} ${d === 1 ? 'ano' : 'anos'} ${a < b ? 'antes' : 'depois'}` : 'mesmo ano'; };
  [[cima, -1], [baixo, 1]].forEach(([lista, dir]) => lista.forEach((o, i) => {
    const dx = 125 + (i - (lista.length - 1) / 2) * 155, dy = dir * (dir < 0 ? 140 : 165);
    const x = cx + dx, y = cy + dy, n = I[o];
    S.push(`<path d="M${cx} ${cy}Q${cx + dx * 0.2} ${cy + dy * 0.6} ${x} ${y}" class="fio" pathLength="1"/>`);
    const g = el(`<button class="fantasma" data-id="${o}" style="left:${x}px;top:${y}px;--dx:${-dx}px;--dy:${-dy}px;--atraso:${i * 60}ms"><div class="circ">${svg(n.ic)}</div><div class="lbl">${dir < 0 ? '↑ ' : '↓ '}${esc(n.t)}<div class="date">${esc(anos(o) || n.d || '')}</div></div></button>`);
    g.onclick = e => { e.stopPropagation(); limparFantasmas(); fechar(); irPara(o); };
    g.onmouseenter = () => clearTimeout(tSair);
    g.onmouseleave = () => { if (!aberto) tSair = setTimeout(apagar, 220); };
    camada.appendChild(g);
  }));
  camada.prepend(el(`<svg class="fios" width="1" height="1">${S.join('')}</svg>`));
  lanesEl.appendChild(camada);
  requestAnimationFrame(() => camada.classList.add('on'));
  setTimeout(() => camada.classList.add('pronto'), 450);
}
function limparFantasmas() { lanesEl.querySelectorAll('.fantasmas').forEach(c => c.remove()); }
function acender(id) {
  if (acesoId === id && document.body.classList.contains('realce')) return;
  acesoId = id;
  fantasmas(id);
  const viz = new Set([id, ...relacionados(id)]);
  document.querySelectorAll('.wires .lk,.wires .chainl').forEach(p => p.classList.toggle('hot', p.dataset.a === id || p.dataset.b === id));
  lanesEl.querySelectorAll('.node').forEach(n => n.classList.toggle('viz', viz.has(n.dataset.id)));
  document.body.classList.add('realce');
}
function apagar() {
  acesoId = null;
  limparFantasmas();
  document.body.classList.remove('realce');
  document.querySelectorAll('.wires .hot').forEach(p => p.classList.remove('hot'));
  lanesEl.querySelectorAll('.node.viz').forEach(n => n.classList.remove('viz'));
}
function abrir(id) {
  const n = I[id]; if (!n) return; aberto = id;
  document.getElementById('sIcon').innerHTML = svg(n.ic);
  document.getElementById('sTitle').textContent = n.t;
  document.getElementById('sDate').textContent = n.d || '';
  const campos = n.campos ? `<dl class="campos">${Object.entries(n.campos).map(([k, v]) => `<dt>${esc(ROT[k] || k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : '';
  document.getElementById('sText').innerHTML = campos + `<div class="txt">${n.html || ''}</div>`;
  document.getElementById('sRef').textContent = n.refs || '';
  const rel = document.getElementById('sRel'); rel.innerHTML = '';
  relacionados(id).forEach(o => { if (!I[o]) return; const b = el(`<button class="chip">↔ ${esc(I[o].t)}</button>`); b.onclick = () => { fechar(); irPara(o); }; rel.appendChild(b); });
  rel.appendChild(el(`<a class="abrir" href="${BASE}i/${id}/">Abrir página completa →</a>`));
  acender(id);
  document.body.classList.add('focus'); sheet.classList.add('on'); veil.classList.add('on');
  history.replaceState(null, '', '#' + id);
}
function abrirFaixa(l) {
  document.getElementById('sIcon').innerHTML = ''; document.getElementById('sTitle').textContent = l.titulo; document.getElementById('sDate').textContent = 'faixa';
  document.getElementById('sText').innerHTML = `<div class="txt"><p>${esc(l.descricao)}</p></div>`; document.getElementById('sRef').textContent = l.refs || '';
  document.getElementById('sRel').innerHTML = ''; sheet.classList.add('on'); veil.classList.add('on');
}
function fechar() { aberto = null; sheet.classList.remove('on'); veil.classList.remove('on'); document.body.classList.remove('focus'); apagar(); }
/* garante que o item esteja desenhado (liga a camada, abre a faixa ou aumenta o zoom) */
function garantir(id) {
  const n = I[id]; if (!n || !n.f) return false; let mudou = false;
  if (camOff.has(n.cam)) { camOff.delete(n.cam); guardar('camadasOff', [...camOff]); mudou = true; }
  if (hidden.has(n.f)) { hidden.delete(n.f); mudou = true; }
  if (n.imp > nivel()) { z = NIVEIS[n.imp].z; guardar('zoom', z); mudou = true; }
  if (mudou) render();
  return true;
}
function irPara(id) {
  if (!garantir(id)) return;
  const b = document.querySelector(`.node[data-id="${CSS.escape(id)}"]`); if (!b) return;
  b.scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'center', inline: 'center' });
  const c = b.querySelector('.circ'); c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash');
}
veil.onclick = fechar; document.getElementById('close').onclick = fechar;
addEventListener('keydown', e => { if (e.key === 'Escape') fechar(); });

/* eras */
const erasEl = document.getElementById('eras');
ERAS.forEach(e => { if (!e.inicio) return; const o = document.createElement('option'); o.value = e.inicio; o.textContent = e.nome; erasEl.appendChild(o); });
erasEl.onchange = () => { if (erasEl.value) irPara(erasEl.value); erasEl.value = ''; erasEl.blur(); };

render();
const alvo = decodeURIComponent(location.hash.slice(1));
if (alvo && I[alvo]) setTimeout(() => { irPara(alvo); }, 150);
})();
