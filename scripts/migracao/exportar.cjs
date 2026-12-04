// one-off: extrai ícones e dados da v2 (não é usado no build)
const fs=require('fs');const s=fs.readFileSync('/home/claude/linha-do-tempo-v2.html','utf8');
const a=s.indexOf('<script>')+8, b=s.indexOf('const svg=k=>');
const code=s.slice(a,b)+';module.exports=icon;';
const m={exports:{}};new Function('module',code)(m);const icon=m.exports;
let n=0;for(const k of Object.keys(icon)){fs.writeFileSync(`icones/${k}.svg`,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${icon[k]()}</svg>\n`);n++}
console.log('ícones',n);
const N=JSON.parse(s.match(/const NODES=(\{.*?\});\n/)[1]);
const js=s.slice(s.indexOf('const LANES='),s.indexOf('/* ---------- Montagem'));
const data=new Function(js.replace(/const SONS=/,'var SONS=')+';return {LANES,GROUPS,ROWS,CONV,LIFE,LINKS,CUTS:typeof CUTS!=="undefined"?CUTS:null}')();
fs.writeFileSync('/tmp/v2data.json',JSON.stringify({N,...data},null,1));
