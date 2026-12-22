import {guide} from './guia.js';
import {definitions} from './slash.js';

const norm=s=>s.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/^[./]/,'');
const slash=new Map(definitions.map(x=>[x.name,x]));
const entries=new Map();
const categories=new Map();
for(const [section,rows] of Object.entries(guide)){
 const names=new Set();
 for(const row of rows){
  const key=norm(row[0].split(' ')[0]);
  names.add(row[0].split(' ')[0]);
  if(!entries.has(key))entries.set(key,[]);
  entries.get(key).push(row);
 }
 categories.set(norm(section),'**'+section+'**\n'+[...names].join(' · ')+'\nUse .ajuda seguido do nome para ver exemplos.');
}
const names=[...new Set([...entries.keys(),...slash.keys()])];
function similar(x,y){
 if(Math.abs(x.length-y.length)>1)return false;
 if(x.length>y.length)return similar(y,x);
 let i=0;
 while(i<x.length&&x[i]===y[i])i++;
 if(x.length!==y.length)return x.slice(i)===y.slice(i+1);
 return x.slice(i+1)===y.slice(i+1)||(x[i]===y[i+1]&&x[i+1]===y[i]&&x.slice(i+2)===y.slice(i+2));
}
export function helpFor(term){
 const key=norm(term).split(/\s+/)[0];
 const rows=entries.get(key)||[];
 const def=slash.get(key);
 const lines=rows.slice(0,6).map(([cmd,info])=>'**'+cmd+'** — '+info);
 if(def){
  const params=def.options.map(o=>o.required?'<'+o.name+'>':'['+o.name+']');
  lines.push('**/'+key+'** '+params.join(' ')+' — '+def.description);
  for(const o of def.options)if(o.choices?.length)lines.push(o.name+' • '+o.choices.map(c=>c.name).join(', '));
  if(params.length)lines.push('Obrigatório entre < > e opcional entre [ ].');
 }
 if(categories.has(key))lines.push(categories.get(key));
 if(lines.length)return lines.join('\n');
 const choices=key.length>=2?names.filter(n=>similar(key,n)).slice(0,3):[];
 return choices.length?'Você quis dizer '+choices.map(x=>'.ajuda '+x).join(' ou ')+'?':'Tente .ajuda seguido de '+Object.keys(guide).join(', ')+'.';
}
