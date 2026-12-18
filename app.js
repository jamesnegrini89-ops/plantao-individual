'use strict';
const $=id=>document.getElementById(id);
const icons={
lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
file:'M5 3h10l4 4v14H5zM14 3v5h5M9 12h6m-6 4h5',
reset:'M3 4v6h6 M4 9a9 9 0 1 1 0 7',
down:'m6 9 6 6 6-6',
clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 7v5l3 2',
people:'M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2 M17 5a3 3 0 0 1 0 6m1 3a5 5 0 0 1 4 5v2',
plus:'M12 5v14M5 12h14',minus:'M5 12h14',x:'M6 6l12 12M6 18 18 6',
list:'m3 6 2 2 4-4m-6 9 2 2 4-4m-6 9 2 2 4-4M13 6h8m-8 7h8m-8 7h8',
folder:'M3 5h7l2 3h9v12H3zM3 11h18',
copy:'M9 9h12v12H9zM15 5V3H3v12h2',
print:'M6 9V3h12v6M6 18H3V9h18v9h-3M6 15h12v6H6zM17 12h1',
info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6m0-10v.5'
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
const fields={community:'Nº de visitas',contacts:'Pessoas contatadas nas visitas comunitárias',barriers:'Barreiras policiais',vehicles:'Veículos abordados',people:'Pessoas identificadas',visits:'Visitas comerciais',shopContacts:'Pessoas contatadas nas visitas comerciais'};
const acts={pbs:'PBs',approaches:'Abordagens',patrol:'Patrulhamento',traffic:'Fiscalização de trânsito',foot:'Policiamento a pé'};
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const orders=[];
let extraIds=[];
function findOrder(s){
 const key=normalize(s).replace(/^(ordemdeservico|osv|os)(no|n)?(?=\d)/,'');
 if(!key)return null;
 const exact=orders.filter(o=>normalize(o.os)===key||normalize(o.name)===key);
 const found=exact.length?exact:orders.filter(o=>normalize(o.os.split('/')[0])===key);
 const current=found.filter(o=>activeOn(o,today));
 return current.length===1?current[0]:found.length===1?found[0]:null;
}
function displayOrder(o){return activeOrders().filter(x=>normalize(x.name)===normalize(o.name)).length>1?o.os:o.name}
function orderClause(d){
 const all=[d,...(d.others||[])];
 return (all.length===1?'à Ordem de Serviço ':'às Ordens de Serviço ')+join(all.map(x=>'nº '+(x.os||'[número]')+' “'+(x.name||'[operação]')+'”, com o intuito de '+(x.goal||'[finalidade]')));
}
function localDay(at=new Date()){
 const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'});
 return fmt.format(at);
}
const brDate=s=>s.split('-').reverse().join('/');
const activeOn=(o,day)=>o.from<=day&&day<=o.until;
const val=id=>$(id).value.trim().replace(/\s+/g,' ');
const pad=n=>String(n).padStart(2,'0');
const join=arr=>arr.length>1?arr.slice(0,-1).join(', ')+' e '+arr.at(-1):arr.join('');
const secondEnd='13:30';
const shifts=[
 ['1º','01:30','07:30'],['2º','07:30',secondEnd],['3º','13:30','19:30'],['4º','19:30','01:30'],
 ['2º + 3º','07:30','19:30'],['3º + 4º','13:30','01:30'],['4º + 1º','19:30','07:30']
];
function shiftIndex(start,end){return shifts.findIndex(s=>s[1]===start&&s[2]===end)}
function dateSpan(date,start,end){
 if(!date)return {label:'',finish:'',overnight:false};
 const overnight=!!(start&&end&&end<start&&shiftIndex(start,end)>=0);
 const next=new Date(date+'T12:00:00Z');
 if(overnight)next.setUTCDate(next.getUTCDate()+1);
 const finish=next.toISOString().slice(0,10);
 const full=s=>s.split('-').reverse().join('/');
 const short=s=>full(s).slice(0,5);
 const fmt=finish.slice(0,4)===date.slice(0,4)?short:full;
 return {label:overnight?fmt(date)+' / '+fmt(finish):full(date),finish,overnight};
}
function peopleCounts(d){
 return [!d.community?0:d.contacts,d.people,!d.visits?0:d.shopContacts===undefined?0:d.shopContacts];
}
function totalPeople(d){
 const ns=peopleCounts(d);
 return ns.includes(null)?null:ns.reduce((a,b)=>a+b,0);
}
function build(d){
 const parts=[];
 const add=(s,kind='')=>parts.push({s,kind});
 const field=(v,h)=>add(v||h,v?'var':'pending');
 const bold=s=>add(s,'bold');
 const q=(key,one,many)=>pad(d[key])+' '+(d[key]===1?one:many);
 const names=d.names.filter(Boolean);
 add(d.unit||'UNIDADE','letterhead');
 add('\n\n');bold('FATO:');add(' ');add([...new Set([d.fact||'[FATO]',...(d.others||[]).map(x=>x.fact)])].join(' / '));
 add('\n\n');bold('DATA:');add(' ');field(dateSpan(d.date,d.start,d.end).label,'dd/mm/aaaa');
 add('\n');bold('HORA:');add(' ');field(d.start,'hh:mm');add('/');field(d.end,'hh:mm');
 add('\n');bold('LOCAIS:');add(' ');field(d.place,'Local');
 add('\n\n');bold('VTR');add(': ');field(d.vtr,'Prefixo');
 add('\n\n⚡ ');bold('GUARNIÇÃO');add('\n');field(names.join('\n'),'Policiais');
 add('\n\n');bold('HISTÓRICO');add('\n');
 const lead=d.model==='custom'&&d.opening&&d.opening.includes('{guarnição}')&&d.opening.includes('{ordens}')?d.opening:'A guarnição, composta por {guarnição}, em cumprimento {ordens}, realizou ações de policiamento ostensivo';
 for(const part of lead.split(/(\{guarnição\}|\{ordens\})/)){
 if(part==='{guarnição}')field(join(names),'policiais');
 else if(part==='{ordens}')add(orderClause(d));else add(part);
 }
 const actions=[];
 if(d.barriers>0)actions.push(d.barriers===1?'barreira':'barreiras');
 if(d.pbs)actions.push('PBs');
 if(d.community>0)actions.push(d.community===1?'visita comunitária':'visitas comunitárias');
 if(d.approaches||d.vehicles>0)actions.push('abordagens');
 if(d.patrol)actions.push('patrulhamento');
 if(d.traffic)actions.push('fiscalização de trânsito');
 if(d.foot)actions.push('policiamento a pé');
 for(const a of d.extraActions||[])if(!actions.some(x=>normalize(a)===normalize(x)))actions.push(a);
 if(actions.length){add(' (');add(join(actions),'var');add(')')}
 add('.');
 const results=[];
 if(d.visits>0)results.push(q('visits','visita comercial','visitas comerciais'));
 if(d.community>0)results.push(q('community','visita comunitária','visitas comunitárias'));
 if(results.length){
 add(' Efetuou ');add(join(results),'var');
 if(d.visits>0&&d.shopContacts>0){
 add('. Manteve contato com ');add(q('shopContacts','pessoa','pessoas'),'var');add(d.visits===1?' na visita comercial':' nas visitas comerciais');
 }
 if(d.community>0&&d.contacts!==null){
 if(d.contacts>0){add(d.visits>0&&d.shopContacts>0?' e com ':'. Manteve contato com ');add(q('contacts','pessoa','pessoas'),'var');add(d.community===1?' na visita comunitária':' nas visitas comunitárias')}
 else add(d.community===1?'. Não houve contato pessoal na visita comunitária':'. Não houve contato pessoal nas visitas comunitárias');
 }
 add('.');
 }
 if(d.barriers>0){add(' Realizou ');add(q('barriers','barreira policial','barreiras policiais'),'var');add('.')}
 if(d.vehicles>0){add(d.vehicles===1?' Foi abordado ':' Foram abordados ');add(q('vehicles','veículo','veículos'),'var')}
 if(d.people>0){add(d.vehicles>0?' e ':' ');add(d.people===1?(d.vehicles>0?'foi identificada ':'Foi identificada '):(d.vehicles>0?'foram identificadas ':'Foram identificadas '));add(q('people','pessoa','pessoas'),'var');add(' nas abordagens')}
 if(d.vehicles>0||d.people>0)add('.');
 if(totalPeople(d)!==null){
 add((d.community>0&&d.contacts>0)||(d.visits>0&&d.shopContacts>0)?' Total de pessoas contatadas ou identificadas: ':' Total de pessoas identificadas: ');add(pad(totalPeople(d)),'var');add('.');
 }else add(' [Preencha os quantitativos]','pending');
 if(d.note){add('\n');add(d.note,'var')}
 add('\nBAs: ');add(d.ba,'var');add('\nBOCOP: ');add(d.bocop,'var');
 if(d.footer){add('\n\n🚨🚨 ');bold(d.footer);add(' 🚨🚨')}
 return parts;
}
function whatsapp(parts){return parts.map(({s,kind})=>kind==='bold'||kind==='letterhead'?'*'+s+'*':s).join('')}
let manualApproach=false,dirty=false,serial=0,lastText='',timer;
function toast(message){clearTimeout(timer);$('toast').textContent=message;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,3400)}
const ranks=['SD PM','CB PM','3º SGT PM','2º SGT PM','1º SGT PM','SUB TEN PM','2º TEN PM','1º TEN PM','CAP PM','MAJ PM','TC PM','CEL PM','Outro'];
function splitOfficer(name){
 const clean=name.trim().replace(/\s+/g,' ');
 const rank=ranks.slice(0,-1).find(r=>clean.toUpperCase().startsWith(r+' '));
 return rank?[rank,clean.slice(rank.length+1)]:[clean?'Outro':'SD PM',clean];
}
function officerText(row){
 const rank=row.querySelector('select').value,name=val(row.querySelector('input').id);
 if(!name)return '';
 return (rank==='Outro'||splitOfficer(name)[0]!=='Outro'?name:rank+' '+name).toLocaleUpperCase('pt-BR');
}
function member(name='',rank){
 const row=document.createElement('div');row.className='member';
 const id='member'+(++serial);
 row.innerHTML='<div class="rank"><select></select></div><div class="field"><label for="'+id+'"></label><input list="officers" required id="'+id+'" placeholder="Nome de guerra"></div><button type="button">'+icon('x')+'</button>';
 const sel=row.querySelector('select');
 for(const r of ranks)sel.add(new Option(r,r));
 const [grade,short]=rank?[rank,name]:splitOfficer(name);
 sel.value=grade;row.querySelector('input').value=short;
 row.querySelector('button').onclick=()=>{row.remove();renumber();changed()};
 $('crew').append(row);renumber();return $(id);
}
function renumber(){
 const rows=[...$('crew').children];
 rows.forEach((r,i)=>{
 r.querySelector('label').textContent='Policial '+pad(i+1);
 r.querySelector('select').setAttribute('aria-label','Graduação do policial '+(i+1));
 const b=r.querySelector('button');b.hidden=rows.length===1;b.setAttribute('aria-label','Remover policial '+(i+1))});
}
let extraActions=[];
function paintExtras(){
 $('extras').replaceChildren(...extraActions.map((a,i)=>{
 const b=document.createElement('button');b.type='button';b.textContent=a+' ×';b.setAttribute('aria-label','Remover '+a);
 b.onclick=()=>{extraActions.splice(i,1);paintExtras();changed()};return b;
 }));
}
function addAction(){
 const a=val('more');if(!a)return;
 if(!extraActions.some(v=>normalize(v)===normalize(a)))extraActions.push(a);
 $('more').value='';paintExtras();changed();
}
$('addAct').onclick=addAction;
$('more').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addAction()}};
for(const [k,lab] of Object.entries({barriers:'Barreira',community:'Visitas comunitárias'})){
 const b=document.createElement('button');b.type='button';b.id='tag'+k;b.textContent=lab;
 b.onclick=()=>{
 if(+val(k)>0){
 const off=()=>{$(k).value='00';changed()};
 if(+val(k)>1||(k==='community'&&+val('contacts')>0))ask('Zerar '+lab.toLowerCase()+'?',off,k==='community'?'Isso também zera o total de contatos nas visitas.':'O número de barreiras será zerado.');
 else off();
 }else{$(k).value='01';changed();toast('Quantidade inicial de 01. Ajuste em Quantitativos.')}
 };
 $('checks').append(b)
}
function suggestPlaces(){
 const area=$('place'),hits=$('placeHits');
 const lines=area.value.split('\n'),key=normalize(lines.at(-1));
 const matches=[...$('places').options].map(o=>o.value).filter(v=>normalize(v).includes(key)&&!lines.includes(v)).slice(0,4);
 hits.replaceChildren(...matches.map(v=>{
 const b=document.createElement('button');b.type='button';b.textContent=v;
 b.onclick=()=>{lines[lines.length-1]=v;area.value=lines.join('\n');area.focus();hits.hidden=true;changed()};return b;
 }));
 hits.hidden=!matches.length;
}
$('place').onfocus=suggestPlaces;$('place').oninput=suggestPlaces;
document.addEventListener('focusin',e=>{if(e.target!==$('place')&&!$('placeHits').contains(e.target))$('placeHits').hidden=true});
document.addEventListener('click',e=>{if(e.target!==$('place')&&!$('placeHits').contains(e.target))$('placeHits').hidden=true});
for(const [id,label] of Object.entries(acts)){
 const l=document.createElement('label');l.innerHTML='<input type="checkbox" id="'+id+'">'+label;$('checks').append(l)
}
for(const [id,label] of Object.entries(fields)){
 const box=document.createElement('div');box.className='field half';
 box.innerHTML='<label for="'+id+'">'+label+'</label><div class="step"><button type="button" aria-label="Diminuir '+label.toLowerCase()+'">'+icon('minus')+'</button><input id="'+id+'" inputmode="numeric" maxlength="5" pattern="[0-9]{1,5}" required placeholder="—"><button type="button" aria-label="Aumentar '+label.toLowerCase()+'">'+icon('plus')+'</button></div>';
 $(['visits','shopContacts'].includes(id)?'shopsGroup':['community','contacts'].includes(id)?'visitsGroup':'stopsGroup').append(box);
 box.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{$(id).value=pad(Math.min(99999,Math.max(0,Number(val(id))+(i?1:-1))));changed()});
 $(id).oninput=()=>$(id).value=$(id).value.replace(/\D/g,'');
 $(id).onblur=()=>{if(val(id))$(id).value=pad(+val(id))};
}
const shiftSets=[[1],[2],[3],[4],[2,3],[3,4],[4,1]];
const chosen=()=>shiftSets[shiftIndex(val('start'),val('end'))]||[];
function toggleIndex(current,n){
 const next=current.includes(n)?current.filter(t=>t!==n):current.concat(n);
 return shiftSets.findIndex(set=>set.length===next.length&&set.every(t=>next.includes(t)));
}
function setShifts(i){
 $('start').value=shifts[i]?.[1]||'';$('end').value=shifts[i]?.[2]||'';changed();
}
$('unselect').onclick=()=>setShifts(-1);
const line=document.createElement('div');line.className='shiftLine';
shifts.slice(0,4).forEach(([title,a,b],i)=>{
 const btn=document.createElement('button');btn.type='button';
 btn.innerHTML='<span>'+title+' turno</span><small>'+a+'–'+b+(i===3?' (+1 dia)':'')+'</small>';
 btn.onclick=()=>setShifts(toggleIndex(chosen(),i+1));
 line.append(btn);
});
$('shifts').append(line);
function normalizeTime(s){
 const n=s.replace(/[^0-9]/g,'');
 return n.length===3||n.length===4?n.slice(0,-2).padStart(2,'0')+':'+n.slice(-2):s;
}
for(const key of ['start','end']){
 const input=$(key);
 input.oninput=()=>{if(/^\d{4}$/.test(input.value))input.value=normalizeTime(input.value)};
 input.onblur=()=>{input.value=normalizeTime(input.value);render();if(dirty)saveDraft()};
}
function showShift(d){
 const i=shiftIndex(d.start,d.end);
 const selected=shiftSets[i]||[];
 $('shifts').querySelectorAll('button').forEach((el,n)=>{
 const pressed=selected.includes(n+1);
 el.setAttribute('aria-pressed',String(pressed));
 el.disabled=!pressed&&toggleIndex(selected,n+1)<0;
 });
 $('unselect').disabled=!d.start&&!d.end;
 const info=$('spanInfo'),span=dateSpan(d.date,d.start,d.end);
 const bad=d.start&&d.end&&i<0;
 const message='Horário inválido. Escolha um turno ou uma dupla permitida.';
 info.className=bad?'invalid':span.overnight?'night':'';
 info.textContent=bad?message:span.overnight?'Término no dia seguinte, em '+span.finish.split('-').reverse().join('/')+' às '+d.end+'.':i>=0?'O serviço termina no mesmo dia.':'Selecione um turno ou uma dupla acima, ou digite os horários.';
 $('end').setCustomValidity(bad?message:'');
 const o=[selectedOrder(),...(d.others||[])].find(x=>x&&d.date&&(d.date<x.from||span.finish>x.until));
 $('warning').hidden=!o;
 if(o)$('warning').textContent='O serviço começa ou termina fora da vigência da OS ('+brDate(o.from)+' a '+brDate(o.until)+'). Confira a data.';
}
let today=localDay(),retained=null;
function activeOrders(){return orders.filter(o=>activeOn(o,today))}
function selectedOrder(){
 const o=findOrder(val('order'));
 return o&&(activeOn(o,today)||o===retained)?o:null;
}
function showOrders(){
 $('catalog').replaceChildren();
 for(const o of activeOrders()){
 const button=document.createElement('button');button.type='button';button.setAttribute('role','option');button.textContent=o.name;
 const small=document.createElement('small');small.textContent=o.os;button.append(small);
 button.onclick=()=>{retained=null;$('order').value=displayOrder(o);choose(false);changed()};
 $('catalog').append(button);
 }
}
function refreshDay(){
 const day=localDay();
 if(day===today)return;
 const current=selectedOrder();
 today=day;
 showOrders();
 if(!dirty){reset();if(closingMode)endRender(false);return}
 if(current&&!activeOn(current,today)){
 retained=current;
 toast('A OS saiu da lista. Este relatório em andamento foi mantido.');
 }
 render();if(closingMode)endRender(false);
}
let expiryTimer;
function scheduleDay(){
 clearTimeout(expiryTimer);
 refreshDay();
 const now=new Date();
 const cut=new Date(today+'T00:00:00-03:00').getTime()+86400000;
 expiryTimer=setTimeout(scheduleDay,Math.max(150,Math.min(60000,cut-now.getTime()+10)));
}
window.addEventListener('focus',scheduleDay);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleDay()});
function data(){
 const known=selectedOrder();
 const d=known?{...known}:{name:val('order'),os:val('os'),fact:val('fact').toUpperCase(),goal:val('goal').replace(/[.,]+$/,'')};
 for(const k of ['date','start','end','place','vtr','ba','bocop'])d[k]=val(k);
 d.others=activeOrders().filter(o=>o!==known&&extraIds.includes(o.id));
 d.model=val('model');d.opening=val('opening');
 d.names=[...$('crew').children].map(officerText);
 d.place=$('place').value.split('\n').map(x=>x.trim()).filter(Boolean).join('\n');
 d.note=$('note').value.trim();d.footer=val('footer');d.unit=val('unit');d.extraActions=extraActions.slice();
 for(const k of Object.keys(fields))d[k]=val(k)===''?null:Number(val(k));
 for(const k of Object.keys(acts))d[k]=$(k).checked;
 return d;
}
function render(){
 const d=data(),known=selectedOrder(),unknown=!known&&findOrder(val('order'));
 $('expired').hidden=!unknown;
 $('customText').hidden=d.model!=='custom';
 showAdditional(known);

 $('knownInfo').hidden=!known;
 $('osFact').value=known?.fact||'';$('osName').value=known?.name||'';$('osNumber').value=known?.os||'';$('osGoal').value=known?.goal||'';
 for(const k of ['barriers','community'])$('tag'+k).setAttribute('aria-pressed',String(d[k]>0));
 if(known){
 $('summary').querySelector('strong').textContent='OS nº '+known.os;
 $('summary').querySelector('span').textContent=brDate(known.from)+' a '+brDate(known.until)+(known===retained?' · Em conclusão':'');
 }
 if(unknown){d.name='';d.goal='';d.os='';d.fact=''}
 for(const [count,key] of [['community','contacts'],['visits','shopContacts']]){
 const off=!d[count];
 if(off){$(key).value='00';d[key]=0}
 else if($(key).disabled){$(key).value='00';d[key]=0}
 $(key).disabled=off;
 $(key).closest('.step').querySelectorAll('button').forEach(b=>b.disabled=off);
 }
 $('summary').hidden=!known;
 $('manual').hidden=!!known||!val('order')||!!unknown;
 $('manual').querySelectorAll('input,textarea').forEach(el=>el.disabled=$('manual').hidden);

 if(!$('approaches').disabled) manualApproach=d.approaches;
 $('approaches').disabled=d.vehicles>0;
 d.approaches=$('approaches').checked=d.vehicles>0||manualApproach;
 const parts=build(d);
 lastText=whatsapp(parts);
 $('report').replaceChildren(...parts.map(({s,kind})=>{
 if(!kind)return document.createTextNode(s);
 const el=document.createElement(kind==='bold'||kind==='letterhead'?'strong':'mark');
 el.className=kind;el.textContent=s;return el;
 }));
 for(const el of $('form').querySelectorAll('input,textarea')){
 el.setCustomValidity(el.required&&!el.disabled&&!val(el.id)?'Preencha este campo.':'');
 }
 showShift(d);
 const seen=new Set();
 let repeated=false;
 for(const el of $('crew').querySelectorAll('input')){
 const name=normalize(el.value);
 if(!name)continue;
 if(seen.has(name))repeated=true;
 seen.add(name);
 }
 $('duplicate').hidden=!repeated;
 $('peopleSum').textContent=peopleCounts(d).map(n=>n===null?'—':pad(n)).join(' + ')+' = '+(totalPeople(d)===null?'—':pad(totalPeople(d)));
 if(unknown){
 const msg=today>unknown.until?'Esta OS já encerrou. Selecione outra ordem.':'O período desta OS ainda não começou.';
 $('order').setCustomValidity(msg);
 $('expired').textContent=msg;
 }
 if(retained&&d.date&&!activeOn(retained,d.date))$('date').setCustomValidity('Informe a data do turno já iniciado durante a vigência desta OS.');
 const ready=$('form').checkValidity();
 $('status').textContent=!ready?'Rascunho':!$('warning').hidden?'Conferir data':'Para revisão';
 $('status').classList.toggle('draft',!ready||!$('warning').hidden);
}
function changed(){dirty=true;render();saveDraft()}
function choose(open){$('choices').hidden=!open;$('order').setAttribute('aria-expanded',String(open))}
$('toggle').onclick=()=>choose($('choices').hidden);
$('order').onclick=()=>{$('order').select();choose(true)};
$('order').addEventListener('input',()=>{if(findOrder(val('order'))!==retained)retained=null;choose(!selectedOrder()&&!findOrder(val('order')))});
$('order').onkeydown=e=>{
 if(e.key==='Escape')choose(false);
 if(e.key==='ArrowDown'){e.preventDefault();choose(true);($('catalog').firstElementChild||$('other')).focus()}
 if(e.key==='Enter'){e.preventDefault();if(selectedOrder())$('order').value=displayOrder(selectedOrder());choose(false);render()}
};
$('order').onblur=()=>{if(selectedOrder())$('order').value=displayOrder(selectedOrder())};

$('other').onclick=()=>{retained=null;$('order').value='';$('order').placeholder='Nome da outra operação';choose(false);changed();$('order').focus()};
document.addEventListener('click',e=>{if(!e.target.closest('.choose'))choose(false)});
document.addEventListener('focusin',e=>{if(!e.target.closest('.choose'))choose(false)});
$('add').onclick=()=>{member().focus();changed()};
$('form').oninput=changed;
$('form').onsubmit=e=>e.preventDefault();
function reset(example=false){
 $('form').reset();extraActions=[];paintExtras();$('placeHits').hidden=true;
 for(const key of Object.keys(fields))$(key).value='00';
 $('approaches').disabled=false;$('crew').replaceChildren();choose(false);
 retained=null;
 $('contacts').disabled=false;$('shopContacts').disabled=false;
 $('order').placeholder='Nome da operação ou número';
 $('order').value='';
 extraIds=[];
 for(const k of ['unit','footer','model','opening'])if(db.template?.[k]!==undefined)$(k).value=db.template[k];
 if(example&&!val('order')){
 $('order').value='Operação Exemplo';$('os').value='000/EXEMPLO';$('fact').value='POLICIAMENTO COMUNITÁRIO.';$('goal').value='reforçar a presença policial na comunidade';
 }
 member(example?'SD PM ALFA':'');member(example?'SD PM BRAVO':'');
 $('date').value=today;
 if(example){
 const values={date:today,unit:'UNIDADE EXEMPLO',footer:'SERVIÇO À COMUNIDADE',start:'19:30',end:'07:30',place:'Rua Exemplo, nº 100',vtr:'00000',visits:'01',shopContacts:'02',community:'02',contacts:'03',barriers:'01',vehicles:'04',people:'06',ba:'0001/0002'};
 for(const [k,v] of Object.entries(values))$(k).value=v;
 for(const k of ['pbs','patrol','approaches'])$(k).checked=true;
 }
 dirty=example;render();document.querySelector('.sheet').scrollTop=0;
 if(example){saveDraft();toast('Exemplo fictício carregado. Confira a prévia.')}else showSent();
}
function ask(title,fn,detail='Os dados preenchidos serão substituídos.'){
 $('confirm').querySelector('p').textContent=detail;
 $('question').textContent=title;$('confirm').showModal();
 $('accept').onclick=()=>{$('confirm').close();fn()};
}
$('cancel').onclick=()=>$('confirm').close();
$('clear').onclick=()=>dirty?ask('Limpar o relatório?',clearDraft,'O rascunho será apagado. O histórico ficará disponível.'):clearDraft();
$('example').onclick=()=>dirty?ask('Carregar o exemplo?',()=>reset(true)):reset(true);
function atPreview(){return window.innerWidth<=880&&$('preview').getBoundingClientRect().top<window.innerHeight*.55}
$('jump').onclick=()=>{if(atPreview())window.scrollTo(0,0);else {$('preview').scrollIntoView();document.querySelector('.sheet').focus({preventScroll:true})}};
window.addEventListener('scroll',()=>{$('jump').textContent=atPreview()?'Voltar aos campos':'Ver prévia'},{passive:true});

const KEY='plantao.individual.v2.'+new URL('./',location.href).pathname;
function emptyDb(){return {draft:null,reports:[],orders:[],template:{}}}
let db=emptyDb();
let canSave=true;
try{const raw=localStorage.getItem(KEY);if(raw){const parsed=JSON.parse(raw);if(Array.isArray(parsed.reports))db=parsed}}
catch{canSave=false}
if(Array.isArray(db.orders))orders.push(...db.orders);
function persist(){
 db.orders=orders;
 try{localStorage.setItem(KEY,JSON.stringify(db));canSave=true}
 catch{canSave=false}
 $('saveState').textContent=!canSave?'Não foi possível salvar. Copie seu texto antes de sair.':(closingMode?db.end:db.draft)?'Rascunho salvo neste navegador':'Rascunho automático neste navegador';
 $('saveState').classList.toggle('danger',!canSave);
}
const capture=()=>{
 const state={extraIds:extraIds.slice(),extraActions:extraActions.slice(),ranks:[...$('crew').querySelectorAll('select')].map(el=>el.value),names:[...$('crew').querySelectorAll('input')].map(x=>x.value)};
 for(const id of ['order','os','fact','goal','model','opening','unit','footer','note','more','date','start','end','place','vtr','ba','bocop',...Object.keys(fields)])state[id]=$(id).value;
 for(const id of Object.keys(acts))state[id]=$(id).checked;
 state.approaches=manualApproach;
 state.day=retained?($('date').value||today):today;
 return state;
};
function clearDraft(){db.draft=null;persist();reset();showSent();window.scrollTo(0,0)}
function saveDraft(){db.draft=capture();persist();showSent()}
function loadState(state,duplicate=false){
 choose(false);retained=null;
 $('contacts').disabled=false;$('shopContacts').disabled=false;$('approaches').disabled=false;
 $('shopContacts').value='00';
 for(const [id,v] of Object.entries(state)){
 if(!['order','os','fact','goal','model','opening','unit','footer','note','more','date','start','end','place','vtr','ba','bocop',...Object.keys(fields),...Object.keys(acts)].includes(id))continue;
 if(typeof v==='boolean')$(id).checked=v;
 else $(id).value=v;
 }
 $('crew').replaceChildren();state.names.forEach((n,i)=>member(n,state.ranks?.[i]));
 extraIds=state.extraIds?.slice()||[];extraActions=state.extraActions?.slice()||[];paintExtras();$('placeHits').hidden=true;
 for(const key of ['unit','footer','more','note'])if(!(key in state))$(key).value=$(key).defaultValue;
 for(const key of ['traffic','foot'])if(!(key in state))$(key).checked=false;
 const o=findOrder(state.order);
 if(o&&!activeOn(o,today)){
 if(!duplicate&&activeOn(o,state.day)&&activeOn(o,state.date))retained=o;
 else{$('order').value='';$('os').value='';$('fact').value='';$('goal').value=''}
 }
 if(duplicate){
 for(const k of Object.keys(fields))$(k).value='00';
 $('ba').value='';
 }
 dirty=true;render();saveDraft();
 if(duplicate)toast(o&&!activeOn(o,today)?'OS encerrada. Selecione uma nova OS.':'Quantitativos e BAs zerados. Confira os dados mantidos.');
}
function suggest(){
 for(const [target,key] of [['places','place'],['officers','names']]){
 const freq=new Map();
 for(const item of db.reports){
 if(item.state.kind==='closing')continue;
 const values=key==='place'?item.state.place.split('\n'):item.state.names.map(x=>splitOfficer(x)[1]);
 for(const raw of new Set(values)){
 const text=raw.trim().replace(/\s+/g,' '),k=normalize(text);
 if(!k)continue;
 const entry=freq.get(k)||{text,count:0};entry.count++;freq.set(k,entry);
 }
 }
 const options=[...freq.values()].sort((a,b)=>b.count-a.count).slice(0,40).map(x=>{const opt=document.createElement('option');opt.value=x.text;return opt});
 $(target).replaceChildren(...options);
 }
}
function outputText(){
 if(closingMode)return whatsapp(endParts());
 const d=data();
 const safe=build(d).map(p=>p.kind==='pending'?{s:p.s.includes('quantitativos')?'':'—',kind:''}:p);
 return whatsapp(safe);
}
function currentRecord(){const text=outputText();return db.reports.find(r=>r.text===text&&(!closingMode||r.state.day===today))}
function showSent(){
 const r=currentRecord();
 $('sentBar').hidden=!r;
 if(!r)return;
 $('sentState').textContent=r.sent?'Enviado ✓':'Envio não confirmado';
 $('markSent').textContent=r.sent?'Desmarcar envio':'Marcar como enviado';
}
function record(){
 const text=outputText();
 let item=currentRecord();
 if(!item){item={text,state:closingMode?endState():capture(),sent:false,created:Date.now()};db.reports.unshift(item)}
 persist();suggest();showSent();return item;
}
function toggleSent(r){
 if(!r)return;
 r.sent=!r.sent;r.sentAt=r.sent?Date.now():null;
 persist();showSent();historyList();
 if(!$('library').open)toast(r.sent?'Marcado como enviado.':'Marcação removida.');
}
$('markSent').onclick=()=>toggleSent(currentRecord());
function historyList(){
 const list=$('records');list.replaceChildren();
 if(!db.reports.length){list.textContent='Nenhum relatório no histórico.';return}
 for(const r of db.reports){
 const div=document.createElement('article');
 const heading=document.createElement('h3'),detail=document.createElement('details'),summary=document.createElement('summary'),preview=document.createElement('p'),actions=document.createElement('div'),status=document.createElement('span');
 const s=r.state;
 heading.textContent=s.kind==='closing'?brDate(s.day)+' · Término do serviço · VTR '+s.endVtr:[dateSpan(s.date,s.start,s.end).label,s.start+'–'+s.end,s.order].join(' · ');
 status.textContent=r.sent?'Enviado em '+new Date(r.sentAt).toLocaleString('pt-BR'):'Envio não confirmado';
 status.className=r.sent?'status':'hint';
 summary.textContent='Ver relatório';preview.textContent=r.text;
 detail.append(summary,preview);actions.className='actions';
 function action(label,fn,cls='secondary'){
 const b=document.createElement('button');b.textContent=label;b.onclick=fn;b.className=cls;actions.append(b);
 }
 action(r.sent?'Desmarcar envio':'Marcar como enviado',()=>toggleSent(r));
 action('Duplicar',()=>{ $('library').close();
 if(s.kind==='closing'){ask('Novo término de serviço?',()=>{db.end={endUnit:s.endUnit,endVtr:s.endVtr,initialKm:s.finalKm};setMode(true)},'Mantém a viatura e usa o km final como novo km inicial. Confira antes de copiar.')}
 else{if(closingMode)setMode(false);duplicate(s)}
 });
 action('Excluir',()=>ask('Excluir este registro?',()=>{db.reports=db.reports.filter(x=>x!==r);persist();suggest();historyList();showSent()},'O registro será removido do histórico deste navegador.'),'danger');
 div.append(heading,status,detail,actions);list.append(div);
 }
}
$('history').onclick=()=>{historyList();$('library').showModal()};
$('closeHistory').onclick=()=>$('library').close();
$('dataSettings').onclick=()=>$('settings').showModal();
$('done').onclick=()=>$('settings').close();
$('erase').onclick=()=>ask('Apagar os dados deste navegador?',()=>{
 orders.length=0;extraIds=[];db=emptyDb();showOrders();closingMode=false;$('settings').close();$('closing').reset();clearDraft();setMode(false);suggest();historyList();$('plain').value='';toast(canSave?'Dados locais apagados.':'Não foi possível apagar os dados locais.');
},'As ordens, os modelos, o rascunho, o histórico e as sugestões deste site serão apagados. Essa ação não pode ser desfeita.');
function duplicate(s){
 const go=()=>{loadState(s,true);window.scrollTo(0,0)};
 if(dirty)ask('Novo relatório com os mesmos dados?',go,'O rascunho atual será substituído. Somente os quantitativos e os BAs serão zerados. Confira o turno, as ações e o BOCOP antes de usar.');
 else go();
}
$('reuse').onclick=()=>duplicate(dirty?capture():db.reports.find(r=>r.state.kind!=='closing')?.state||capture());
async function copy(text){
 try{await navigator.clipboard.writeText(text);toast('Relatório copiado.')}
 catch{$('plain').value=text;$('fallback').showModal();$('plain').select()}
}
$('close').onclick=()=>$('fallback').close();
function review(mode){
 refreshDay();if(closingMode){endReview(mode);return}render();
 const d=data();
 if(shiftIndex(d.start,d.end)<0){toast('Escolha um turno ou uma dupla permitida.');$('start').focus();return}
 if(!$('expired').hidden||!val('order')||(!selectedOrder()&&(!d.os||!d.fact||!d.goal))){
 toast('Confira o nome e os dados da ordem de serviço.');$('order').focus();return;
 }
 if(retained&&!activeOn(retained,d.date)){toast('Confira a data do rascunho da OS encerrada.');$('date').focus();return}
 const issues=[];
 if(!d.unit)issues.push('Unidade em branco.');
 if(d.model==='custom'&&(!d.opening.includes('{guarnição}')||!d.opening.includes('{ordens}')))issues.push('O texto personalizado perdeu um campo. Será usado o modelo padrão.');
 if(!d.date)issues.push('Data de início em branco.');
 if(!$('warning').hidden)issues.push($('warning').textContent);
 if(!d.place)issues.push('Local em branco.');
 if(!d.vtr)issues.push('VTR em branco.');
 if(d.names.some(x=>!x))issues.push('Nome de policial em branco.');
 if(!$('duplicate').hidden)issues.push('Há policiais com o mesmo nome.');
 if(!d.ba)issues.push('Nenhum BA informado.');
 const empty=[],zeros=[];
 for(const [k,label] of Object.entries(fields)){
 if((k==='contacts'&&d.community===0)||(k==='shopContacts'&&d.visits===0))continue;
 if(d[k]===null)empty.push(label.toLowerCase());
 if(d[k]===0)zeros.push(label.toLowerCase());
 }
 if(empty.length)issues.push('Não preenchidos — '+empty.join(', ')+'.');
 if(zeros.length)issues.push('Zerados — '+zeros.join(', ')+'.');
 if(!d.extraActions.length&&!d.foot&&!d.traffic&&!d.patrol&&!d.pbs&&!d.approaches&&!d.barriers&&!d.visits&&!d.community&&!d.people)issues.push('Nenhuma ação informada.');
 const run=()=>{
 const item=record();
 if(mode==='copy')copy(item.text);

 if(mode==='print'){
 const backup=[...$('report').childNodes];
 const safe=build(d);
 const nodes=safe.map(p=>{
 const el=document.createElement(['bold','letterhead'].includes(p.kind)?'strong':'span');
 el.textContent=p.kind==='pending'?(p.s.includes('quantitativos')?'':'—'):p.s;return el;
 });
 $('report').replaceChildren(...nodes);
 window.addEventListener('afterprint',()=>{$('report').replaceChildren(...backup)},{once:true});
 window.print();
 }
 };
 confirmOutput(mode,issues,run);
}
function prepareSharing(text,remember){
 const encoded=encodeURIComponent(text);
 const mobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
 const inFrame=self!==top;
 const primary=$('openWhats'),web=$('openWhatsWeb'),native=$('nativeShare'),hint=$('shareHint');
 primary.href='whatsapp://send?text='+encoded;
 primary.target=inFrame?'_top':'_self';
 web.href='https://wa.me/?text='+encoded;
 web.textContent=mobile?'Abrir pelo link do WhatsApp':'Abrir pelo navegador (wa.me)';
 web.target=inFrame?'_blank':'_self';
 const tip='Se não abrir, escolha outra opção ou copie e cole a mensagem no WhatsApp.';
 hint.textContent=inFrame?'A prévia pode bloquear links externos. Abra o Plantão no Chrome ou Edge.':tip;
 const open=()=>{remember();hint.textContent='Depois de enviar, volte ao Plantão e marque o relatório como enviado. '+tip;$('revise').textContent='Fechar'};
 primary.onclick=open;web.onclick=open;
 native.hidden=typeof navigator.share!=='function';
 native.onclick=async()=>{
 try{
 await navigator.share({text});
 remember();hint.textContent='Confira o envio na conversa antes de marcar como enviado.';$('revise').textContent='Fechar';
 }catch(e){
 hint.textContent=e.name==='AbortError'?'Compartilhamento cancelado.':'Compartilhamento indisponível aqui. '+tip;
 }
 };
 $('copyShare').onclick=()=>{remember();$('check').close();copy(text)};
}
function confirmOutput(mode,issues,run){
 const sharing=mode==='share';
 if(!issues.length&&!sharing){run();return}
 $('check').querySelector('h2').textContent=sharing?'Compartilhar no WhatsApp':'Conferir relatório';
 $('issues').replaceChildren(...issues.map(issue=>{const li=document.createElement('li');li.textContent=issue;return li}));
 $('issues').hidden=!issues.length;
 $('advice').textContent=(issues.length?'Confira os avisos antes de continuar. ':'')+(sharing?'Escolha como abrir a mensagem. Você seleciona a conversa e confirma o envio no WhatsApp.':'Campos vazios não serão preenchidos com dados inventados.');
 $('shareChoices').hidden=!sharing;$('proceed').hidden=sharing;
 $('revise').textContent='Voltar';
 if(sharing)prepareSharing(outputText(),run);
 else{
 $('proceed').textContent=mode==='copy'?'Copiar mesmo assim':'Imprimir mesmo assim';
 $('proceed').onclick=()=>{$('check').close();run()};
 }
 $('check').showModal();
}
$('check').addEventListener('close',()=>{
 for(const k of ['openWhats','openWhatsWeb']){$(k).removeAttribute('href');$(k).onclick=null}
 $('nativeShare').onclick=null;$('copyShare').onclick=null;
});
$('revise').onclick=()=>$('check').close();
for(const id of ['copy','share','print'])$(id).onclick=()=>review(id);
let closingMode=false;
const endKeys=['endUnit','endVtr','initialKm','finalKm','distance','endBa'];
function endState(){
 const state={kind:'closing',day:today,manual:$('manualKm').checked};
 for(const key of endKeys)state[key]=$(key).value;
 return state;
}
function bas(s){
 return s.trim().replace(/\bBAs?\b\s*[:.-]?/gi,'').split(/[\s,;/]+/).filter(Boolean).join('/');
}
function endParts(){
 const s=endState();
 return [{kind:'letterhead',s:'TÉRMINO DO SERVIÇO'+(s.endUnit?.trim()?' '+s.endUnit.trim():'')},
 {s:'\nViatura: '},{s:s.endVtr.trim()||'—',kind:'var'},
 {s:'\nKm final: '},{s:s.finalKm||'—',kind:'var'},
 {s:'\nKm rodados: '},{s:s.distance||'—',kind:'var'},
 {s:'\n'},{s:'N° documentos produzidos:',kind:'bold'},{s:' BA '},{s:bas(s.endBa)||'—',kind:'var'}];
}
function endRender(save=true){
 const manual=$('manualKm').checked;
 $('kmBefore').hidden=manual;
 $('finalKm').parentElement.classList.toggle('half',!manual);
 $('distance').readOnly=!manual;
 $('distance').placeholder=manual?'Quilometragem do serviço':'Calculado automaticamente';
 const a=val('initialKm'),b=val('finalKm');
 const error=!manual&&a!==''&&b!==''&&+b<+a;
 $('kmError').hidden=!error;
 if(!manual)$('distance').value=a!==''&&b!==''&&!error?String(+b-Number(a)):'';
 const ready=!!(val('endVtr')&&b&&val('distance')&&bas(val('endBa'))&&!error);
 $('status').textContent=ready?'Para revisão':'Rascunho';
 $('status').classList.toggle('draft',!ready);
 $('report').replaceChildren(...endParts().map(p=>{
 if(!p.kind)return document.createTextNode(p.s);
 const el=document.createElement(p.kind==='var'?'mark':'strong');el.className=p.kind;el.textContent=p.s;return el
 }));
 if(save){db.end=endState();persist()}
 showSent();
}
function endFill(state){
 for(const id of endKeys)$(id).value=state[id]||'';
 $('manualKm').checked=!!state.manual;endRender();
}
function setMode(end){
 closingMode=end;db.closing=end;
 $('reuse').hidden=end;$('form').hidden=end;$('closing').hidden=!end;
 $('modeSwitch').setAttribute('aria-pressed',String(end));
 $('modeLabel').textContent=end?'Voltar ao relatório de serviço':'Término do serviço';
 document.querySelector('h1').textContent=end?'Término do serviço':'Relatório de serviço';
 document.querySelector('.title p').textContent=end?'Confira a viatura, a quilometragem e os documentos produzidos.':'Preencha os dados do turno e confira o histórico.';
 if(end){
 if(db.end)endFill(db.end);else endFill({endUnit:val('unit'),endVtr:val('vtr'),endBa:val('ba')});
 }else{render();showSent();persist()}
 $('useShift').hidden=!val('ba')&&!val('vtr');
 document.querySelector('.sheet').scrollTop=0;
 window.scrollTo(0,0);
}
$('modeSwitch').onclick=()=>setMode(!closingMode);
$('closing').onsubmit=e=>e.preventDefault();
$('closing').oninput=e=>{
 if(['initialKm','finalKm','distance'].includes(e.target.id))e.target.value=e.target.value.replace(/\D/g,'');
 endRender()
};
$('useShift').onclick=()=>{
 if(val('vtr'))$('endVtr').value=val('vtr');
 if(val('ba'))$('endBa').value=val('ba');
 endRender()
};
function endReview(mode){
 endRender();
 if(!$('kmError').hidden){$('finalKm').focus();toast('Confira a quilometragem final.');return}
 const s=endState(),issues=[];
 if(!s.endVtr.trim())issues.push('Viatura em branco.');
 if(!s.finalKm)issues.push('Km final não informado.');
 if(!s.manual&&!s.initialKm)issues.push('Km inicial não informado.');
 if(!s.distance||+s.distance===0)issues.push('Km rodados em branco ou zerados.');
 if(!bas(s.endBa))issues.push('Nenhum BA informado.');
 confirmOutput(mode,issues,()=>{
 const item=record();
 if(mode==='copy')copy(item.text);

 if(mode==='print')window.print();
 });
}

const clearMain=$('clear').onclick,exampleMain=$('example').onclick;
$('clear').onclick=()=>closingMode?ask('Limpar o término do serviço?',()=>endFill({endUnit:val('unit')}),'O rascunho do relatório de serviço e o histórico serão mantidos.'):clearMain();
$('example').onclick=()=>{
 if(!closingMode){exampleMain();return}
 const fill=()=>endFill({endUnit:'UNIDADE EXEMPLO',endVtr:'00000',initialKm:'10000',finalKm:'10070',endBa:'0001/0002'});
 if(val('finalKm')||val('endBa')||val('initialKm')||val('distance')||val('endVtr'))ask('Carregar exemplo de término?',fill);else fill();
};
$('quickCopy').onclick=()=>review('copy');
$('quickShare').onclick=()=>review('share');
function startApp(){
showOrders();suggest();
if(db.draft){loadState(db.draft);toast('Rascunho recuperado deste navegador.')}else{reset();persist()}
if(db.closing)setMode(true);
scheduleDay();

}
