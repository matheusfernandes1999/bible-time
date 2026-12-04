// one-off: converte a v2 em arquivos .md
import fs from 'fs';import * as yaml from 'js-yaml';
const D=JSON.parse(fs.readFileSync('/tmp/v2data.json','utf8'));const N=D.N;
const slugify=t=>t.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/["'()]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const rows={};D.ROWS.forEach(r=>rows[r[0]]={lane:r[1],y:r[2],o:r[3]||{}});
D.CONV.forEach(c=>rows[c[0]]={lane:c[2],y:c[1],o:{},conv:1});
// slugs
const S={};const used=new Set();
const titleOverride={'002':'Adão','eva':'Eva','022':'Davi'};
for(const id of Object.keys(rows)){let t=titleOverride[id]||N[id].t;let s=slugify(t);
  if(used.has(s)||['destruicao-de-jerusalem','jerusalem-destruida','provincia-romana'].includes(s)){const y=rows[id].y;s=s+'-'+(y<0?-Math.round(y):Math.round(y))}
  used.add(s);S[id]=s}
const L=id=>`[[${S[id]}]]`;
// tipos
const PESSOAS='013 015 016 017 022 024 sete 006 mat 007 caim 009 assur arp sela eber pel 010 cuxe 011 miz jafe madai java reu serugue naor tera abel lam 002 eva'.split(' ');
const PACTOS=['p1','p2','p3','p4','p5','p6'];
const REINO=new Set(['egito','assiria','babilonia','medo','grecia','roma','anglo']);
const pasta=id=>PESSOAS.includes(id)?'pessoas':PACTOS.includes(id)?'pactos':(REINO.has(rows[id].lane)&&!PESSOAS.includes(id))?'potencias':'eventos';
const tipo=id=>({pessoas:'pessoa',pactos:'pacto',potencias:'evento',eventos:'evento'})[pasta(id)];
// genealogia e datas de vida
const G={
 '002':{nascimento:-4026,morte:'nascimento + 930',vida:1},
 eva:{},
 caim:{pai:'002',mae:'eva'},abel:{pai:'002',mae:'eva'},
 sete:{pai:'002',mae:'eva',nascimento:'[[adao]] + 130',morte:'nascimento + 912'},
 '006':{nascimento:-3404,morte:'nascimento + 365',vida:1},
 mat:{pai:'006',nascimento:'[[enoque]] + 65',morte:'nascimento + 969',vida:1},
 lam:{pai:'mat',nascimento:'[[matusalem]] + 187',morte:'nascimento + 777',vida:1},
 '007':{pai:'lam',nascimento:'[[lameque-pai-de-noe]] + 182',morte:'nascimento + 950',vida:1},
 '009':{pai:'007',nascimento:-2468,morte:'nascimento + 600',vida:1},
 '010':{pai:'007'},jafe:{pai:'007'},
 arp:{pai:'009',nascimento:'[[diluvio-global]] + 2',morte:'nascimento + 438'},
 sela:{pai:'arp',nascimento:'[[arpaxade]] + 35',morte:'nascimento + 433'},
 eber:{pai:'sela',nascimento:'[[sela]] + 30',morte:'nascimento + 464'},
 pel:{pai:'eber',nascimento:'[[eber]] + 34',morte:'nascimento + 239'},
 reu:{pai:'pel',nascimento:'[[pelegue]] + 30',morte:'nascimento + 239'},
 serugue:{pai:'reu',nascimento:'[[reu]] + 32',morte:'nascimento + 230'},
 naor:{pai:'serugue',nascimento:'[[serugue]] + 30',morte:'nascimento + 148'},
 tera:{pai:'naor',nascimento:'[[naor]] + 29',morte:'nascimento + 205'},
 '013':{pai:'tera',nascimento:'[[tera]] + 130',morte:'nascimento + 175',vida:1},
 '016':{pai:'013',nascimento:'[[abraao]] + 100',morte:'nascimento + 180'},
 '017':{pai:'016',nascimento:'[[isaque]] + 60',morte:'nascimento + 147'},
 assur:{pai:'009'},cuxe:{pai:'010'},'011':{pai:'cuxe'},miz:{pai:'010'},madai:{pai:'jafe'},java:{pai:'jafe'},
 '024':{pai:'022'},
};
// ligações
const out={};const add=(id,k,v)=>{(out[id]=out[id]||{})[k]=(out[id][k]||[]);out[id][k].push(v)};
D.LINKS.forEach(([f,t,k])=>{if(!S[f]||!S[t])return;
  if(k==='seq')add(t,'vem_de',L(f));else if(k==='rel')add(f,'relacionado',L(t));else add(f,'liga',{para:L(t),tipo:k==='prom'?'revela':k})});
const files=[];
for(const id of Object.keys(rows)){
  const n=N[id],r=rows[id],fm={};const g=G[id]||{};
  fm.tipo=tipo(id);fm.titulo=titleOverride[id]||n.t;
  if(titleOverride[id])fm.rotulo=n.t;
  fm.icone=n.ic;
  if(fm.tipo!=='pacto')fm.faixa=r.lane;
  // data
  let y=r.y;
  if(y<=-4100){fm.data='criação';fm.ordem=Math.round((y+4290)/20)}
  else if(y>=2099){fm.data='futuro';fm.ordem=Math.round(y-2099)}
  else{const fl=Math.floor(y),o=Math.round((y-fl)*10);
    let dv=fl;
    if(id==='009'||id==='010'||id==='jafe'){fm.data=L('008');fm.ordem=1}
    else if(['eva','pec','003','exp','d7'].includes(id)){fm.data=L('002');fm.ordem=o}
    else {fm.data=r.o.a?'c. '+dv:dv;if(o)fm.ordem=o}
    if(id==='002')delete fm.data; // usa nascimento
    if(id==='002'){}
  }
  if(G[id]&&g.nascimento!==undefined&&fm.data&&!/[[]/.test(String(fm.data))){ // se a data é o nascimento, deixa só nascimento
    const nb=typeof g.nascimento==='number'?g.nascimento:null; if(nb===r.y||typeof g.nascimento==='string')delete fm.data}
  if(g.pai)fm.pai=L(g.pai);if(g.mae)fm.mae=L(g.mae);
  if(g.nascimento!==undefined)fm.nascimento=g.nascimento;if(g.morte)fm.morte=g.morte;if(g.vida)fm.mostrar_vida=true;
  if(id==='lam')fm.mostrar_vida=true;
  let dt=n.d||'';
  if(g.nascimento!==undefined&&(/^nasceu|^\d+–\d+ AEC$/.test(dt)))dt='';
  if(dt&&!/^(\d+ AEC|\d+ EC|futuro)$/.test(dt))fm.data_texto=dt;
  if(r.o.nd&&!dt&&!fm.data_texto)fm.data_texto='';
  if(r.conv)fm.convergencia=true;
  if(r.o.brk)fm.nova_linha=true;
  if(id==='d7'){fm.periodo_ate=L('061');fm.periodo_texto='7º dia — descanso de Deus, continua até o fim dos Mil Anos'}
  Object.assign(fm,out[id]||{});
  if(n.r)fm.refs=n.r;
  const dir=`conteudo/${pasta(id)}`;fs.mkdirSync(dir,{recursive:true});
  let body=(n.x||'').trim();
  if(fm.tipo==='pacto'){const campos={};const keep=[];const map={'Quando e onde':'quando','Partes':'partes','Objetivo':'objetivo','Cumprimento':'cumprimento','Bilateral':'bilateral'};
    body.split('\n').forEach(l=>{const m=l.match(/^(Quando e onde|Partes|Objetivo|Cumprimento|Bilateral): (.*)$/);if(m)campos[map[m[1]]]=m[2];else keep.push(l)});
    const rv=keep.join('\n').trim();const mm=rv.match(/Revela sobre o descendente: (.*)$/);if(mm){campos.revela=mm[1]}
    fm.campos=campos;body=rv.replace(/\n*Revela sobre o descendente: .*$/,'').trim();
    const refs=fm.refs;delete fm.refs;Object.assign(fm,{});fm.refs=refs}
  fs.writeFileSync(`${dir}/${S[id]}.md`,'---\n'+yaml.dump(fm,{lineWidth:-1,quotingType:'"'})+'---\n'+body+'\n');
  files.push(S[id]);
}
// faixas
const desc=id=>id&&N[id]?{descricao:N[id].x,refs:N[id].r}:{};
const faixas=D.LANES.map(([id,t,info])=>({id,titulo:t,...(id==='vida'?{tipo:'vida'}:{}),...(id==='pactos'?{inclui:{tipo:'pacto'}}:{}),...desc(info)}));
fs.mkdirSync('config',{recursive:true});
fs.writeFileSync('config/faixas.yaml','# Ordem das colunas da linha do tempo (esquerda → direita).\n# Um item entra na faixa indicada no campo "faixa:" dele,\n# ou na primeira faixa cujo filtro "inclui" combinar com ele.\n'+yaml.dump(faixas,{lineWidth:-1}));
fs.writeFileSync('config/grupos.yaml','# Blocos coloridos que agrupam faixas (ex.: filhos de Noé).\n'+yaml.dump(D.GROUPS.map(([nome,faixas,cor])=>({nome,faixas,cor,inicio:'[[diluvio-global]]',fim:'[[abraao]]'})),{lineWidth:-1}));
const eras=[['Criação','001'],['Antes do Dilúvio','002'],['Dilúvio e Babel','008'],['Patriarcas','013','e2'],['Nação de Israel','019','e3'],['Jesus','031','e4'],['Congregação cristã','039','e5'],['Desde 1914','046','e6'],['Futuro','054','e7']];
fs.writeFileSync('config/eras.yaml','# Atalhos de navegação no topo da linha do tempo.\n'+yaml.dump(eras.map(([nome,ini,e])=>({nome,inicio:L(ini),...(e&&N[e].x?{descricao:N[e].x}:{})})),{lineWidth:-1}));
fs.writeFileSync('config/escala.yaml',`# Escala da régua de tempo
pixels_por_ano: 1.15
espaco_minimo: 132        # distância mínima entre dois itens da mesma faixa (px)
espaco_convergencia: 170  # espaço em volta de convergências (Dilúvio, Babel)
# Trechos comprimidos (≈). Datas "criação" e "futuro" usam os cortes especiais.
cortes:
  - { de: 520, ate: 1860, texto: "≈ 520–1860 EC" }
`);
console.log(files.length,'arquivos');
