/* Linha do tempo proporcional — desenha a partir de window.DADOS (gerado dos arquivos .md). */
(() => {
const DADOS = JSON.parse(document.getElementById('dados').textContent);
const BASE = document.body.dataset.base || '/';
const { faixas: FAIXAS, grupos: GRUPOS, eras: ERAS, escala: E, itens: I, vidas: VIDAS, ligacoes: LIG, icones: ICONES } = DADOS;
const RULER = 78, LW = 170, TOP = 40, { K, MIN, CMIN, FUT, INI } = E;
const CORTES = E.cortes.map(c => [c.de, c.ate, c.texto]);
const NA_LINHA = Object.entries(I).filter(([, v]) => v.f).map(([id, v]) => ({ id, ...v }));
const CONV = NA_LINHA.filter(n => n.conv);
const ROWS = NA_LINHA.filter(n => !n.conv);
const svg = k => `<svg viewBox="0 0 100 100" aria-hidden="true">${ICONES[k] || ICONES.light || ''}</svg>`;

let hidden = new Set();
const canvas = document.getElementById('canvas'), lanesEl = document.getElementById('lanes'), ruler = document.getElementById('ruler'), heads = document.getElementById('heads');
const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
const fmt = y => { if (y >= FUT) return 'futuro'; y = Math.round(y); return y <= 0 ? `${-y + (y === 0 ? 1 : 0)} AEC` : `${y} EC`; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function base(y) { /* escala com cortes */
  let p = (y - INI + 20) * K;
  CORTES.forEach(([a, b]) => { if (y > a) { p -= (Math.min(y, b) - a) * K; p += Math.min(1, (Math.min(y, b) - a) / (b - a)) * 60; } });
  return p;
}
function layout() {
  const vis = FAIXAS.filter(l => !hidden.has(l.id));
  const stops = new Map();
  const add = (y, o) => { if (!stops.has(y)) stops.set(y, []); if (o) stops.get(y).push(o); };
  ROWS.forEach(r => { if (!hidden.has(r.f)) add(r.y, { id: r.id, lane: r.f }); });
  CONV.forEach(c => add(c.y, { id: c.id, conv: 1 }));
  CORTES.forEach(c => { add(c[0], { cut: 1 }); add(c[1]); });
  for (let y = -4000; y <= 2000; y += 100) add(y);
  [-4026, 1914, 2026].forEach(y => add(y));
  const ys = [...stops.keys()].sort((a, b) => a - b);
  const last = {}; let off = 0; const pos = {}; const yAt = [];
  ys.forEach(y => {
    let p = base(y) + off;
    stops.get(y).forEach(o => {
      if (o.cut) { const m = Math.max(0, ...Object.values(last)) + 80; if (p < m) { off += m - p; p = m; } }
      else if (o.conv) { vis.forEach(l => { if (last[l.id] != null && p < last[l.id] + CMIN) { off += last[l.id] + CMIN - p; p = last[l.id] + CMIN; } }); }
      else if (last[o.lane] != null && p < last[o.lane] + MIN) { off += last[o.lane] + MIN - p; p = last[o.lane] + MIN; }
    });
    stops.get(y).forEach(o => { if (o.cut) return; if (o.conv) vis.forEach(l => last[l.id] = p + CMIN - MIN); else last[o.lane] = p; pos[o.id] = p; });
    yAt.push([y, p]);
  });
  return { H: yAt[yAt.length - 1][1] + 260, pos, yAt };
}
function interp(yAt, y) { for (let i = 1; i < yAt.length; i++) { if (yAt[i][0] >= y) { const [a, pa] = yAt[i - 1], [b, pb] = yAt[i]; return pa + (pb - pa) * (y - a) / ((b - a) || 1); } } return yAt[yAt.length - 1][1]; }
function nodeHTML(id, cls = '') {
  const n = I[id];
  return `<button class="node ${cls}" data-id="${id}"><div class="circ">${svg(n.ic)}</div><div class="lbl">${esc(n.t)}${n.d ? `<div class="date">${esc(n.d)}</div>` : ''}</div></button>`;
}

function render() {
  const L = layout();
  lanesEl.innerHTML = ''; ruler.innerHTML = ''; heads.innerHTML = '';
  heads.appendChild(el(`<div class="corner">Ano</div>`));
  FAIXAS.forEach(l => {
    const off = hidden.has(l.id);
    const h = el(`<div class="head ${off ? 'off' : ''}" data-lane="${l.id}" style="${off ? 'width:34px' : ''}"><button class="hname" title="${esc(l.titulo)}">${off ? '+' : esc(l.titulo)}</button>${!off && l.descricao ? '<button class="hinfo">i</button>' : ''}${!off ? '<button class="hhide" title="Recolher faixa">−</button>' : ''}</div>`);
    h.querySelector('.hname').onclick = () => { if (off) { hidden.delete(l.id); render(); } };
    const hh = h.querySelector('.hhide'); if (hh) hh.onclick = () => { hidden.add(l.id); render(); };
    const hi = h.querySelector('.hinfo'); if (hi) hi.onclick = () => abrirFaixa(l);
    heads.appendChild(h);
  });
  let x = 0; const lx = {}; FAIXAS.forEach(l => { const w = hidden.has(l.id) ? 34 : LW; lx[l.id] = x + w / 2; x += w; });
  canvas.style.height = (L.H + TOP) + 'px'; ruler.style.height = (L.H + TOP) + 'px';
  lanesEl.style.width = x + 'px'; heads.style.width = (x + RULER) + 'px';
  const primeira = FAIXAS.find(l => l.tipo !== 'vida');

  /* régua */
  for (let y = -4000; y <= 2000; y += 100) { if (CORTES.some(([a, b]) => y > a && y < b)) continue; ruler.appendChild(el(`<div class="tick" style="top:${interp(L.yAt, y) + TOP}px">${fmt(y)}</div>`)); }
  ruler.appendChild(el(`<div class="tick now" style="top:${interp(L.yAt, new Date().getFullYear()) + TOP}px">hoje</div>`));

  const S = [];
  FAIXAS.forEach(l => { if (!hidden.has(l.id)) S.push(`<line x1="${lx[l.id]}" y1="0" x2="${lx[l.id]}" y2="${L.H}" class="guide"/>`); });
  CORTES.forEach(([a, b, t]) => { const p1 = interp(L.yAt, a) + TOP, p2 = interp(L.yAt, b) + TOP; S.push(`<rect x="0" y="${p1 + 6}" width="${x}" height="${p2 - p1 - 12}" class="cutband"/>`); ruler.appendChild(el(`<div class="cutlbl" style="top:${(p1 + p2) / 2}px">${esc(t)}</div>`)); });

  const vida = FAIXAS.find(l => l.tipo === 'vida');
  /* barras de vida */
  if (vida && !hidden.has(vida.id)) VIDAS.forEach(([t, a, b], i) => {
    const cx = lx[vida.id] - 84 + (i % 7) * 10.5; const p1 = interp(L.yAt, a) + TOP, p2 = interp(L.yAt, b) + TOP;
    S.push(`<line x1="${cx}" y1="${p1}" x2="${cx}" y2="${p2}" class="life"/><circle cx="${cx}" cy="${p1}" r="4" class="lifedot"/><circle cx="${cx}" cy="${p2}" r="3" class="lifeend"/><text x="${cx + 5}" y="${p1 + 4}" class="lifelbl" transform="rotate(90 ${cx + 5} ${p1 + 4})">${esc(t)} · ${fmt(a).replace(' AEC', '')}–${fmt(b)}</text>`);
  });
  const P = id => { const n = I[id]; if (!n || !n.f || hidden.has(n.f) || L.pos[id] == null) return null; return [lx[n.f], L.pos[id] + TOP]; };

  /* cadeias dentro da faixa */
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
  if (vida && !hidden.has(vida.id)) Object.entries(I).forEach(([id, n]) => {
    if (!n.ate) return; const a = P(id), b = P(n.ate); if (!a || !b) return; const xx = lx[vida.id] + 60;
    S.push(`<line x1="${xx}" y1="${a[1]}" x2="${xx}" y2="${b[1]}" class="periodo"/><path d="M${xx} ${a[1]}H${a[0] - 40}" class="lk day"/><text x="${xx - 8}" y="${a[1] + 20}" class="daylbl" transform="rotate(90 ${xx - 8} ${a[1] + 20})">${esc(n.ptxt)}</text>`);
  });
  /* grupos */
  GRUPOS.forEach((g, gi) => {
    const v = g.faixas.filter(l => !hidden.has(l) && lx[l] != null); if (!v.length || !g.inicio || L.pos[g.inicio] == null) return;
    const f = L.pos[g.inicio] + TOP, fim = g.fim && L.pos[g.fim] != null ? L.pos[g.fim] + TOP : f + 1500;
    const x1 = lx[v[0]] - (LW / 2) + 6, x2 = lx[v[v.length - 1]] + (LW / 2) - 6;
    S.push(`<defs><linearGradient id="gg${gi}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${g.cor}" stop-opacity=".10"/><stop offset="1" stop-color="${g.cor}" stop-opacity="0"/></linearGradient></defs><rect x="${x1}" y="${f + 40}" width="${x2 - x1}" height="${fim - f}" rx="14" fill="url(#gg${gi})" stroke="${g.cor}" stroke-opacity=".35" stroke-dasharray="3 5"/>`);
    lanesEl.appendChild(el(`<div class="gtag" style="left:${(x1 + x2) / 2}px;top:${f + 92}px;--g:${g.cor}">${esc(g.nome)}</div>`));
    heads.querySelectorAll('.head').forEach(h => { if (v.includes(h.dataset.lane)) h.style.boxShadow = `inset 0 -3px 0 ${g.cor}`; });
  });
  /* ligações */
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
    const p = P(c.id); if (!p) return; const left = primeira ? lx[primeira.id] - (hidden.has(primeira.id) ? 17 : LW / 2) : 0;
    lanesEl.appendChild(el(`<div class="convband" style="top:${p[1]}px;left:${left}px;width:${x - left}px"></div>`));
    const b = el(nodeHTML(c.id, 'big')); b.style.left = p[0] + 'px'; b.style.top = p[1] + 'px'; lanesEl.appendChild(b);
  });
  /* nós */
  ROWS.forEach(r => { const p = P(r.id); if (!p) return; const b = el(nodeHTML(r.id)); b.style.left = p[0] + 'px'; b.style.top = p[1] + 'px'; lanesEl.appendChild(b); });
  lanesEl.querySelectorAll('.node').forEach(b => b.onclick = () => abrir(b.dataset.id));
}

/* ---------- Detalhes ---------- */
const sheet = document.getElementById('sheet'), veil = document.getElementById('veil');
const ROT = { quando: 'Quando e onde', partes: 'Partes', objetivo: 'Objetivo', cumprimento: 'Cumprimento', bilateral: 'Bilateral', revela: 'Revela sobre o descendente' };
const relacionados = id => [...new Set(LIG.filter(l => l[0] === id || l[1] === id).map(l => l[0] === id ? l[1] : l[0]))];
function abrir(id) {
  const n = I[id]; if (!n) return;
  document.getElementById('sIcon').innerHTML = svg(n.ic);
  document.getElementById('sTitle').textContent = n.t;
  document.getElementById('sDate').textContent = n.d || '';
  const campos = n.campos ? `<dl class="campos">${Object.entries(n.campos).map(([k, v]) => `<dt>${esc(ROT[k] || k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : '';
  document.getElementById('sText').innerHTML = campos + `<div class="txt">${n.html || ''}</div>`;
  document.getElementById('sRef').textContent = n.refs || '';
  const rel = document.getElementById('sRel'); rel.innerHTML = '';
  relacionados(id).forEach(o => { if (!I[o]) return; const b = el(`<button class="chip">↔ ${esc(I[o].t)}</button>`); b.onclick = () => { fechar(); irPara(o); }; rel.appendChild(b); });
  rel.appendChild(el(`<a class="abrir" href="${BASE}i/${id}/">Abrir página completa →</a>`));
  document.querySelectorAll('.wires .lk,.wires .chainl').forEach(p => p.classList.toggle('hot', p.dataset.a === id || p.dataset.b === id));
  document.body.classList.add('focus'); sheet.classList.add('on'); veil.classList.add('on');
  history.replaceState(null, '', '#' + id);
}
function abrirFaixa(l) {
  document.getElementById('sIcon').innerHTML = ''; document.getElementById('sTitle').textContent = l.titulo; document.getElementById('sDate').textContent = 'faixa';
  document.getElementById('sText').innerHTML = `<div class="txt"><p>${esc(l.descricao)}</p></div>`; document.getElementById('sRef').textContent = l.refs || '';
  document.getElementById('sRel').innerHTML = ''; sheet.classList.add('on'); veil.classList.add('on');
}
function fechar() { sheet.classList.remove('on'); veil.classList.remove('on'); document.body.classList.remove('focus'); document.querySelectorAll('.wires .hot').forEach(p => p.classList.remove('hot')); }
function irPara(id) {
  const b = document.querySelector(`.node[data-id="${CSS.escape(id)}"]`); if (!b) return;
  b.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
  const c = b.querySelector('.circ'); c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash');
}
veil.onclick = fechar; document.getElementById('close').onclick = fechar;
addEventListener('keydown', e => { if (e.key === 'Escape') fechar(); });

/* eras */
const erasEl = document.getElementById('eras');
ERAS.forEach(e => { if (!e.inicio) return; const b = el(`<button title="${esc(e.descricao || '')}">${esc(e.nome)}</button>`); b.onclick = () => irPara(e.inicio); erasEl.appendChild(b); });

render();
const alvo = decodeURIComponent(location.hash.slice(1));
if (alvo && I[alvo]) setTimeout(() => { irPara(alvo); }, 150);
})();
