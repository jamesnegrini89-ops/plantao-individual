'use strict';
const editKeys={os:'editNumber',name:'editName',fact:'editFact',goal:'editGoal',from:'editFrom',until:'editUntil'};
let editing=null,tabFilter='active',session=0,stopReading=null;
function statusOf(o){return o.from>today?'next':o.until<today?'past':'active'}
function showAdditional(known){
 const options=activeOrders().filter(o=>o!==known);
 extraIds=extraIds.filter(id=>options.some(o=>o.id===id));
 $('moreOrders').hidden=!options.length;
 $('moreOrders').querySelector('summary').textContent=extraIds.length?'Ordens adicionais ('+extraIds.length+')':'Incluir outras ordens no relatório';
 const children=options.map(o=>{
 const label=document.createElement('label'),input=document.createElement('input');
 input.type='checkbox';input.checked=extraIds.includes(o.id);
 input.oninput=()=>{extraIds=extraIds.filter(k=>k!==o.id);if(input.checked)extraIds.push(o.id);changed()};
 label.append(input,document.createTextNode(o.os+' · '+o.name));return label;
 });
 $('also').replaceChildren(...children);
}
function useOrder(o){
 if(statusOf(o)!=='active')return;
 $('osList').close();retained=null;$('order').value=displayOrder(o);
 choose(false);changed();$('summary').scrollIntoView({block:'nearest'});
}
function listOrders(){
 for(const b of $('filters').children){
 const t=b.dataset.tab;
 b.setAttribute('aria-pressed',String(tabFilter===t));
 b.textContent=({active:'Vigentes',next:'Futuras',past:'Encerradas'})[t]+' ('+orders.filter(o=>statusOf(o)===t).length+')';
 b.onclick=()=>{tabFilter=t;listOrders()};
 }
 const list=$('myOrders');list.replaceChildren();
 for(const o of orders.filter(x=>statusOf(x)===tabFilter).sort((a,b)=>b.until.localeCompare(a.until))){
 const item=document.createElement('article'),h=document.createElement('h3'),dates=document.createElement('p'),act=document.createElement('div');
 h.textContent=o.name;dates.textContent='OS nº '+o.os+' · '+brDate(o.from)+' a '+brDate(o.until);act.className='command';
 const button=(title,fn,style='secondary')=>{const b=document.createElement('button');b.className=style;b.textContent=title;b.onclick=fn;act.append(b)};
 if(tabFilter==='active')button('Usar no relatório',()=>useOrder(o),'primary');
 button('Editar',()=>editOS(o,false));
 button('Excluir',()=>ask('Excluir a ordem?',()=>{
 const isSelected=findOrder(val('order'))===o;
 orders.splice(orders.indexOf(o),1);
 if(isSelected){$('order').value='';retained=null}
 showOrders();listOrders();changed();
 },'A ordem será excluída deste navegador. Relatórios já registrados no histórico serão mantidos.'),'danger');
 item.append(h,dates,act);list.append(item);
 }
 if(!list.childElementCount)list.textContent='Nenhuma ordem nesta categoria.';
}
function libraryOS(){refreshDay();listOrders();$('osList').showModal()}
$('catalogOpen').onclick=libraryOS;
$('closeList').onclick=()=>$('osList').close();
function fillOrder(o){
 for(const [key,id] of Object.entries(editKeys))$(id).value=o?.[key]||'';
 $('checkedOS').checked=false;
}
function editOS(o,withFile){
 editing=o;$('editTitle').textContent=o?'Editar ordem':withFile?'Importar ordem de serviço':'Cadastrar ordem';
 $('pdfBox').hidden=!withFile;$('raw').value='';$('extract').hidden=true;$('extract').open=false;
 $('progress').textContent='';$('editError').textContent='';$('pdfFile').value='';$('saveOrder').disabled=false;
 fillOrder(o);$('osEdit').showModal();$('osEdit').scrollTop=0;
}
$('newOS').onclick=()=>editOS(null,false);
$('listImport').onclick=$('importOS').onclick=()=>editOS(null,true);
$('closeEdit').onclick=()=>$('osEdit').close();
$('osEdit').onclose=()=>{session++;stopReading?.();stopReading=null;$('raw').value='';$('pdfFile').value='';fillOrder(null)};
$('editForm').oninput=e=>{if(e.target!==$('checkedOS'))$('checkedOS').checked=false};
$('editForm').onsubmit=e=>{
 e.preventDefault();
 const o=Object.fromEntries(Object.entries(editKeys).map(([k,id])=>[k,val(id)]));
 const error=msg=>{$('editError').textContent=msg};
 o.goal=o.goal.replace(/[.,;]+$/,'').trim();o.fact=o.fact.toLocaleUpperCase('pt-BR');
 if(Object.values(o).some(v=>!v)||!normalize(o.os)||!normalize(o.name))return error('Preencha todos os campos da ordem.');
 if(o.from>o.until)return error('O último dia deve ser igual ou posterior ao início.');
 if(orders.some(x=>x!==editing&&normalize(o.os)===normalize(x.os)))return error('Este número já está cadastrado. Edite a ordem existente em Minhas ordens.');
 if(!$('checkedOS').checked||$('saveOrder').disabled)return;
 const prev=selectedOrder();
 o.id=editing?.id||crypto.randomUUID();
 if(editing)orders.splice(orders.indexOf(editing),1,o);else orders.push(o);
 showOrders();persist();
 if(!canSave){if(editing)orders.splice(orders.indexOf(o),1,editing);else orders.pop();showOrders();return error('Não foi possível salvar. Confira o armazenamento do navegador.')}
 $('osEdit').close();tabFilter=statusOf(o);listOrders();
 if(tabFilter==='active'){useOrder(o);toast('Ordem salva e selecionada.')}
 else{
 if(prev===editing){retained=null;$('order').value=''}
 changed();if(!$('osList').open)libraryOS();
 }
};
$('saveTemplate').onclick=()=>{
 if(val('model')==='custom'&&(!val('opening').includes('{ordens}')||!val('opening').includes('{guarnição}'))){toast('Inclua {guarnição} e {ordens} no modelo.');return}
 db.template=Object.fromEntries(['unit','footer','opening','model'].map(k=>[k,$(k).value]));
 persist();toast(canSave?'Modelo e unidade salvos para os próximos relatórios.':'Não foi possível salvar.');
};
async function readPDF(file,serial){
 let task,worker,aborted=false,scan=0;
 const current=()=>serial===session&&!aborted;
 const tell=m=>{if(current())$('progress').textContent=m};
 const path=s=>new URL('./vendor/'+s,location.href).href;
 const stop=()=>{aborted=true;worker?.terminate();task?.destroy().catch(()=>{})};
 stopReading=stop;
 if(file.size>40*1024*1024)throw Error('O arquivo ultrapassa 40 MB. Selecione apenas as páginas da ordem ou preencha à mão.');
 try{
 tell('Abrindo o PDF no aparelho…');
 const pdfjs=await import('./vendor/pdf.min.mjs');
 if(!current())return;
 pdfjs.GlobalWorkerOptions.workerSrc=path('pdf.worker.min.mjs');
 task=pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useWasm:false,enableXfa:false,useSystemFonts:true});
 const doc=await task.promise;
 const parts=[];const count=Math.min(25,doc.numPages);
 for(let i=1;i<=count&&current();i++){
 tell('Lendo página '+i+' de '+count+'…');
 const p=await doc.getPage(i);
 let txt='',last;
 const result=await p.getTextContent();
 for(const item of result.items){
 if(item.str===undefined)continue;
 if(last&&Math.abs(item.transform[5]-last.transform[5])>Math.max(3,item.height*.6)&&!txt.endsWith('\n'))txt+='\n';
 if(last&&item.transform[4]-last.transform[4]-last.width>1&&!/\s$/.test(txt))txt+=' ';
 txt+=item.str+(item.hasEOL?'\n':'');last=item;
 }
 if(txt.replace(/\s/g,'').length<65&&scan<4&&current()){
 scan++;
 tell('Reconhecendo texto em português na página '+i+'…');
 if(!worker){
 if(!window.Tesseract)await new Promise((ok,fail)=>{const tag=document.createElement('script');tag.src=path('tesseract.min.js');tag.onload=ok;tag.onerror=()=>fail(Error('Leitor de imagens indisponível.'));document.head.append(tag)});
 if(!current())return;
 worker=await window.Tesseract.createWorker('por',1,{corePath:path('tesseract-core-lstm.js'),langPath:path('').replace(/\/$/,''),workerPath:path('worker.min.js'),workerBlobURL:false,cacheMethod:'none',gzip:true,logger:m=>{if(m.status==='recognizing text')tell('Lendo imagem '+i+' · '+Math.round(m.progress*100)+'%')}});
 }
 if(!current())return;
 const initial=p.getViewport({scale:1}),vp=p.getViewport({scale:Math.min(2.5,Math.sqrt(3400000/(initial.width*initial.height)))});
 const canvas=document.createElement('canvas');canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);
 await p.render({canvasContext:canvas.getContext('2d'),viewport:vp}).promise;
 const ocr=await worker.recognize(canvas);
 txt=ocr.data.text;canvas.width=canvas.height=0;
 }
 parts.push(txt);p.cleanup();
 }
 if(!current())return;
 const content=parts.join('\n').slice(0,200000);
 $('raw').value=content;$('extract').hidden=!content.trim();
 const suggestion=readOrderText(content);
 fillOrder(suggestion);
 tell((scan?'Leitura com OCR. ':'')+(doc.numPages>25||scan===4?'Limite de 25 páginas de texto e 4 digitalizadas. ':'')+'Confira as sugestões e complete os campos em branco. Nenhuma ação do turno foi presumida.');
 }finally{stop();if(serial===session)stopReading=null}
}
$('pdfFile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 const id=++session;stopReading?.();fillOrder(null);$('raw').value='';$('extract').hidden=true;
 $('saveOrder').disabled=true;
 try{await readPDF(file,id)}
 catch(err){if(session===id)$('progress').textContent=err.name==='PasswordException'?'PDF protegido por senha. Use uma cópia autorizada sem senha ou cadastre à mão.':err.message.includes('40 MB')?err.message:'Não foi possível concluir a leitura. Confira o arquivo ou faça o cadastro manual abaixo.'}
 finally{if(id===session)$('saveOrder').disabled=false}
};
$('shareLink').onclick=()=>{
 const url=new URL('./',location.href).href;
 $('siteUrl').value=url;$('linkMessage').textContent='';$('sendLink').hidden=typeof navigator.share!=='function';
 $('sharing').showModal();
};
$('closeSharing').onclick=()=>$('sharing').close();
$('copyLink').onclick=async()=>{
 try{await navigator.clipboard.writeText($('siteUrl').value);$('linkMessage').textContent='Link copiado. Envie aos seus colegas.'}
 catch{$('siteUrl').select();$('linkMessage').textContent='Copie o endereço selecionado.'}
};
$('sendLink').onclick=async()=>{
 try{await navigator.share({title:'Plantão 2.0',url:$('siteUrl').value})}
 catch(e){if(e.name!=='AbortError')$('linkMessage').textContent='Use Copiar link.'}
};
// Somente o arquivo de backup é cifrado. O armazenamento do navegador permanece local.
function base64(bytes){
 let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));
 return btoa(s);
}
function decode64(value){return Uint8Array.from(atob(value),x=>x.charCodeAt(0))}
async function backupKey(password,salt){
 const raw=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',iterations:600000,hash:'SHA-256',salt},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function encodeBackup(content,password){
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 const payload=await crypto.subtle.encrypt({name:'AES-GCM',iv},await backupKey(password,salt),new TextEncoder().encode(JSON.stringify(content)));
 return JSON.stringify({format:'plantao-2',salt:base64(salt),iv:base64(iv),payload:base64(new Uint8Array(payload))});
}
async function decodeBackup(text,password){
 const packet=JSON.parse(text);
 if(packet.format!=='plantao-2')throw Error('Formato');
 const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode64(packet.iv)},await backupKey(password,decode64(packet.salt)),decode64(packet.payload));
 const saved=JSON.parse(new TextDecoder().decode(bytes));
 const valid=s=>s&&typeof s==='object'&&typeof s.day==='string'&&(s.kind==='closing'?typeof s.endVtr==='string':Array.isArray(s.names)&&s.names.every(n=>typeof n==='string')&&typeof s.place==='string'&&typeof s.date==='string'&&typeof s.order==='string');
 if(!Array.isArray(saved.orders)||!Array.isArray(saved.reports)||!saved.orders.every(o=>o&&['id','os','name','from','until','fact','goal'].every(k=>typeof o[k]==='string'))||!saved.reports.every(r=>typeof r.text==='string'&&valid(r.state))||(saved.draft&&!valid(saved.draft)))throw Error('Formato');
 return saved;
}
$('backup').onclick=()=>{$('backupInfo').textContent='';$('backupBox').showModal()};
$('backupClose').onclick=()=>$('backupBox').close();
$('backupBox').onclose=()=>{$('pass').value='';$('restoreFile').value=''};
async function withPassword(fn){
 const pwd=$('pass').value;
 if(pwd.length<10){$('backupInfo').textContent='Escolha uma senha com ao menos 10 caracteres.';return}
 $('backupInfo').textContent='Processando localmente…';
 $('exportData').disabled=$('importData').disabled=true;
 try{await fn(pwd)}catch{$('backupInfo').textContent='Não foi possível processar. Confira a senha, o arquivo e o espaço disponível.'}
 finally{$('exportData').disabled=$('importData').disabled=false}
}
$('exportData').onclick=()=>withPassword(async pwd=>{
 const a=document.createElement('a');
 const payload=await encodeBackup(db,pwd);
 a.href=URL.createObjectURL(new Blob([payload],{type:'application/json'}));a.download='plantao-'+localDay()+'.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 $('backupInfo').textContent='Backup preparado. Confira os downloads e guarde a senha em local separado.';
});
$('importData').onclick=()=>withPassword(async pwd=>{
 const file=$('restoreFile').files[0];if(!file||file.size>16000000){$('backupInfo').textContent='Selecione um backup do Plantão de até 16 MB.';return}
 const saved=await decodeBackup(await file.text(),pwd);
 $('backupInfo').textContent='Backup conferido.';
 ask('Restaurar este backup?',()=>{
 try{localStorage.setItem(KEY,JSON.stringify(saved));location.reload()}
 catch{$('backupInfo').textContent='Sem espaço para restaurar. Os dados locais foram mantidos.'}
 },'Serão carregadas '+saved.orders.length+' ordens e '+saved.reports.length+' entradas de histórico. Isso substituirá os dados atuais deste navegador. Salve antes um backup se quiser mantê-los.');
});
// A chave está apenas no fragmento do link de ativação. Nenhum PDF é distribuído.
const sealedOrder='V0YGkS1+o+dVuc8ivtQyoceIj0mLDqK3XBAyuSKqbiknWu9sQ6aXTiDsiNNuznRcHsG6gqkaMAd+9/3BJ1tkuQvsFIYX1hCipqVIggWRO5uv8UCI7BJSZPV11xDb9oqvA7g2+JdbYJrgHAmCLuNqZYLd77qHa73+328l8m1LxbunyKzxsqeJV0vmBZPQZfXiTYVHAIYty60gb0pdvH6EB1Pk0QqBBhbp1sCm3RIegYxo4uiL1KkaFNl9Qk2vx+S0vkjztF9a0Ad3huazHseFvq5E3/isSfkXCucG8ASIZ4oNIouops1NgT2DX7+tSZTqEciqH8Am3J2fD3e0ZSlChc4KCDLYANTfFbUJ15i8ZON+B/IN7l6rehmBwzDyqMqMWnxav+SEowhq00K4n/HSaIVHkNKnr/Gj2zttVqEp5arF7MWhTMf66Lyl1QngtDxWXL3GJ7PPfT9qb3zLJ0Je';
async function unlockPreset(token,box=sealedOrder){
 if(!/^[a-f0-9]{64}$/.test(token))throw Error('Link');
 const key=await crypto.subtle.importKey('raw',Uint8Array.from(token.match(/../g),v=>parseInt(v,16)),'AES-GCM',false,['decrypt']);
 const bytes=decode64(box);
 const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12));
 return JSON.parse(new TextDecoder().decode(data));
}
function addPreset(preset){
 const existing=orders.find(o=>normalize(o.os)===normalize(preset.os));
 if(existing)return {order:existing,added:false};
 const order={...preset,id:crypto.randomUUID()};
 orders.push(order);
 persist();
 if(!canSave){orders.pop();throw Error('storage')}
 return {order,added:true};
}
function activationResult(title,message){
 $('activationTitle').textContent=title;
 $('activationText').textContent=message;
 if(!$('activation').open)$('activation').showModal();
}
async function activateLink(){
 if(!location.hash.startsWith('#ativar='))return;
 const token=location.hash.slice(8);
 history.replaceState(null,'',location.pathname);
 let preset;
 try{preset=await unlockPreset(token)}
 catch{return activationResult('Link de ativação inválido','Abra novamente o link completo no navegador. Nenhuma ordem foi adicionada.')}
 let result;
 try{result=addPreset(preset)}
 catch{return activationResult('Não foi possível salvar','Confira o espaço e a permissão de armazenamento deste navegador. Depois abra o link novamente.')}
 const {order,added}=result;
 const state=statusOf(order);
 tabFilter=state;
 showOrders();
 let detail=order.name+' · OS nº '+order.os+' · '+brDate(order.from)+' a '+brDate(order.until)+'. ';
 if(state==='active'&&!dirty&&!closingMode&&!val('order')){
 $('order').value=displayOrder(order);choose(false);render();
 detail+='Selecionada para este relatório. Confira os dados antes de copiar.';
 }else{
 detail+='Disponível em Minhas ordens → '+({active:'Vigentes',next:'Futuras',past:'Encerradas'})[state]+'.';
 if(dirty||closingMode)detail+=' O rascunho foi mantido.';
 }
 if($('osList').open)listOrders();
 activationResult(added?'Ordem salva neste navegador':'Ordem já cadastrada',detail);
}
$('activationClose').onclick=()=>$('activation').close();
window.addEventListener('hashchange',activateLink);
startApp();
activateLink();
