'use strict';
// Extração por rótulos e padrões. Os dados são sugestões e exigem revisão.
function readOrderText(input){
 const flat=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const txt=input.replace(/[\u00ad\u200b\ufeff]/g,'').replace(/\r/g,'\n').replace(/[ \t\u00a0]+/g,' ').replace(/ *\n */g,'\n').replace(/\n{2,}/g,'\n').trim();
 const simple=flat(txt);
 const id=txt.match(/(?:ORDEM\s+DE\s+SERVI[CÇ]O|\bO\s*\.?\s*S(?:V)?\.?)\s*[:.\-–]?\s*(?:N(?:[ÚU]MERO)?\s*[.º°o.ª]*)?\s*[:.\-–]?\s*(\d{1,7}(?:\s*[\/\-]\s*[\d\p{L}º°ª._-]+(?:[ ]{1,2}(?:RPMon|BPM|CRPO|GPM|BPAT))?){0,9})/iu);
 const os=id?id[1].replace(/\s*\/\s*/g,'/').replace(/[.\-]+$/,''):'';
 const lines=txt.split('\n');
 let name='';
 for(const re of [/^[\s“"«‘']*((?:OPERAÇÃO|OPERACAO|OPERAÇAO)\s*[:–-]?\s+[^\n”"»’]{2,105})/iu,/[“"«‘']((?:OPERAÇÃO|OPERACAO) [^”"»’\n]{2,100})[”"»’]/iu,/^(?:Nome da operação|Título|Evento)\s*[:–-]\s*(.{2,110})/iu]){
 const line=lines.map(l=>l.match(re)).find(Boolean);
 if(line){name=line[1].trim().replace(/^opera[cç][ãa]o\s*[:–-]\s*/i,'Operação ').replace(/[.;”"]+$/,'');break}
 }
 const months=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
 const dateRe=/(?:^|\b)([0-3]?\d)\s*(?:(?:de\s+)?(jan(?:eiro)?|fev(?:ereiro)?|mar(?:co)?|abr(?:il)?|mai(?:o)?|jun(?:ho)?|jul(?:ho)?|ago(?:sto)?|set(?:embro)?|out(?:ubro)?|nov(?:embro)?|dez(?:embro)?)\.?\s*(?:de\s+)?|[\/.\-]\s*(0?[1-9]|1[012])\s*[\/.\-]\s*)(20\d\d|\d\d)\b/g;
 const matches=[];
 for(const m of simple.matchAll(dateRe)){
 const mm=m[2]?months.indexOf(m[2].slice(0,3))+1:+m[3];
 const value=[m[4].length===2?'20'+m[4]:m[4],String(mm).padStart(2,'0'),m[1].padStart(2,'0')].join('-');
 const valid=Number.isFinite(Date.parse(value))&&new Date(value+'T00:00Z').toISOString().startsWith(value);
 if(valid)matches.push({value,pos:m.index,end:m.index+m[0].length});
 }
 let from='',until='',score=0;
 matches.forEach((v,n)=>{
 const w=matches[n+1];
 const prefix=simple.slice(Math.max(0,v.pos-65),v.pos);
 const label=/(vigencia|periodo|execucao|data|duracao|inicio|realizacao)[^\d]{0,38}$/.test(prefix);
 const middle=w?simple.slice(v.end,w.pos).trim():'';
 if(w&&w.value>=v.value&&middle.length<55&&(/^(?:a|ate|ao|e|-|–|—|ate o dia|a partir de)\s*(?:o dia|dia|as|de)?$/.test(middle)||/termino|encerramento|fim\s*:|\bate\b/.test(middle))){
 const points=label?3:2;
 if(points>score){from=v.value;until=w.value;score=points}
 }else if(!score&&label&&!/emissao|expedicao/.test(prefix)){from=v.value;score=1}
 });
 let goal='';
 for(const header of ['objetivo(?:s| geral)?','finalidade','missao']){
 const matcher=new RegExp('^(?:[a-z0-9.]{1,7}[.)º-]?\\s*)?'+header+'(?:\\s*[:.–-]\\s*|\\s+|$)','i');
 const start=lines.findIndex(l=>matcher.test(flat(l)));
 if(start<0)continue;
 const offset=flat(lines[start]).match(matcher)[0].length;
 let para=lines[start].slice(offset).trim();
 for(let k=start+1;k<Math.min(lines.length,start+7);k++){
 const line=lines[k];
 if(/^(?:\d+[.)-]|[a-z]\)|(?:data|horario|periodo|execucao|local|situacao|operacao|vigencia|programacao|efetivo)\s*[:.\-]|[A-ZÁÉÍÓÚÃÇ ]{4,}$)/.test(flat(line))||/[.;]$/.test(para))break;
 para=(para+' '+line).trim();
 }
 if(para){goal=para.split(/\.\s+(?=[A-ZÀ-Ú])/)[0].replace(/[.;\s]+$/,'').replace(/^com o intuito de /i,'').slice(0,950);goal=goal.charAt(0).toLowerCase()+goal.slice(1);break}
 }
 const fact=(txt.match(/^(?:FATO|ASSUNTO)\s*[:–-]\s*(.{2,140})/im)?.[1]||name).toLocaleUpperCase('pt-BR');
 return {os,name,from,until,goal,fact};
}
if(typeof module!=='undefined')module.exports=readOrderText;
