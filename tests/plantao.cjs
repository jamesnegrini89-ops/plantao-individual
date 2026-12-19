const assert=require('node:assert/strict'),fs=require('node:fs');
const code=fs.readFileSync('app.js','utf8');
eval(code.slice(code.indexOf('const fields='),code.indexOf('let manualApproach'))+`
const today='2026-12-20';
orders.push({os:'999/TESTE/2026',name:'Operação Demonstração',from:'2026-11-25',until:'2026-12-31'});
const sample={...orders[0],names:['SD PM ALFA','SD PM BRAVO'],date:'2026-12-20',start:'19:30',end:'07:30',place:'Rua X',vtr:'0000',people:6,vehicles:4,barriers:1,visits:0,patrol:true,community:2,contacts:3,pbs:true,ba:'123/124',bocop:''};
assert.equal(shifts.length,7);
assert.equal(secondEnd,'13:30');
for(const [name,a,b] of shifts){
 assert(shiftIndex(a,b)>=0);
 const range=dateSpan(sample.date,a,b);
 assert.equal(range.overnight,['4º','3º + 4º','4º + 1º'].includes(name));
 assert.equal(range.label,range.overnight?'20/12 / 21/12':'20/12/2026');
}
for(const [a,b] of [['01:30',secondEnd],['01:30','13:30'],['01:30','19:30'],['19:30','19:30'],['07:30','01:30'],['13:30','07:30'],['19:30',secondEnd]])assert.equal(shiftIndex(a,b),-1);
assert.equal(dateSpan('2026-12-31','19:30','07:30').label,'31/12/2026 / 01/01/2027');
assert.equal(dateSpan('2028-02-28','13:30','01:30').label,'28/02 / 29/02');
assert.equal(dateSpan('2026-02-28','19:30','01:30').label,'28/02 / 01/03');
for(const k of ['Operacao Demonstracao','Operação Demonstração','OS 999','999','999/TESTE/2026','OS nº 999/TESTE/2026'])assert(findOrder(k),k);
for(const [stamp,active] of [['2026-11-25T02:59:59Z',false],['2026-11-25T03:00:00Z',true],['2027-01-01T02:59:59Z',true],['2027-01-01T03:00:00Z',false]])assert.equal(activeOn(orders[0],localDay(new Date(stamp))),active);
const str=whatsapp(build(sample));console.log(str);
for(const x of ['*DATA:* 20/12 / 21/12','*HORA:* 19:30/07:30','02 visitas comunitárias','03 pessoas','01 barreira policial','Foram abordados 04 veículos e foram identificadas 06 pessoas','Total de pessoas contatadas ou identificadas: 09.'])assert(str.includes(x),x);
const one=whatsapp(build({...sample,community:0,contacts:0,visits:1,barriers:0,vehicles:1,people:1}));
assert(one.includes('Efetuou 01 visita comercial. Foi abordado 01 veículo e foi identificada 01 pessoa'));
assert(!one.includes('barreira'));
const zero=whatsapp(build({...sample,vehicles:0,people:0,visits:0,barriers:0,community:0,contacts:0}));
assert(!zero.includes('abordados')&&!zero.includes('barreira')&&zero.includes('Total de pessoas identificadas: 00.'));
console.log('OK');
`)

const parse=require('../parser.js');
for(const dt of ['03Jan27 até 27Fev27','03/01/2027 a 27/02/2027','03 de janeiro de 2027 a 27 de fevereiro de 2027']){
 const found=parse('ORDEM DE SERVIÇO Nº 999/TESTE/2027\nOperação Demonstração\nObjetivo: Verificar o formulário.\nVigência: '+dt);
 assert.equal(found.name,'Operação Demonstração');assert.equal(found.from,'2027-01-03');assert.equal(found.until,'2027-02-27');assert.equal(found.os,'999/TESTE/2027');assert.equal(found.goal,'verificar o formulário');
}
assert.equal(parse('Em 15/04/2026').until,'');
const vm=require('node:vm');
const core=code.slice(code.indexOf('const fields='),code.indexOf('let manualApproach'));
const sharing=code.slice(code.indexOf('function prepareSharing'),code.indexOf('function confirmOutput'));
const end=code.slice(code.indexOf('function bas('),code.indexOf('function endRender'));
const cases={};
for(const k of ['openWhats','openWhatsWeb','nativeShare','shareHint','copyShare','revise'])cases[k]={};
const sameWindow={};
const context=vm.createContext({$:(id)=>cases[id],
 navigator:{userAgent:'Android'},self:sameWindow,top:sameWindow,document:{getElementById:id=>cases[id]},
 endState:()=>({endVtr:'00000',endBa:'BA 11, 12',finalKm:'100',distance:'15'})
});
vm.runInContext(core+sharing+end,context);
const example={name:'Teste',os:'000/TESTE',goal:'testar o formulário',fact:'DEMONSTRAÇÃO'};
Object.assign(example,{date:'2026-12-20',start:'19:30',end:'07:30',names:['SD PM ALFA'],place:'Praça A & Praça B #2',vtr:'00000',people:6,vehicles:4,barriers:1,community:2,contacts:3,visits:1,shopContacts:2,ba:'01/02',bocop:''});
const output=d=>context.whatsapp(context.build(d));
const message=output(example);
assert.equal(context.totalPeople(example),11);
assert(message.includes('02 pessoas na visita comercial e com 03 pessoas nas visitas comunitárias'));
assert(message.includes('Total de pessoas contatadas ou identificadas: 11.'));
assert.equal(context.totalPeople({...example,visits:0}),9);
assert.equal(context.totalPeople({...example,shopContacts:null}),null);
assert.equal(context.totalPeople({...example,shopContacts:undefined}),9);
const single=output({...example,community:0,contacts:0,people:0,vehicles:0,barriers:0,shopContacts:1,visits:2});
assert(single.includes('01 pessoa nas visitas comerciais'));
assert(single.includes('Total de pessoas contatadas ou identificadas: 01.'));
const ending=context.whatsapp(context.endParts());
assert(ending.includes('BA 11/12'));
assert(ending.includes('Km rodados: 15'));
let records=0;
for(const text of [message,ending]){
 context.prepareSharing(text,()=>records++);
 assert(cases.nativeShare.hidden);
 for(const link of [cases.openWhats,cases.openWhatsWeb]){
 const url=new URL(link.href);
 assert.equal(url.searchParams.get('text'),text);
 assert.equal(url.hash,'');
 assert(['whatsapp:','https:'].includes(url.protocol));
 }
 assert.equal(cases.openWhats.target,'_self');
 assert.equal(new URL(cases.openWhatsWeb.href).hostname,'wa.me');
}
assert.equal(records,0);
context.top={};
context.prepareSharing(message,()=>records++);
assert.equal(cases.openWhats.target,'_top');
assert.equal(cases.openWhatsWeb.target,'_blank');
assert.equal(records,0);
const manifest=JSON.parse(fs.readFileSync('manifest.webmanifest','utf8'));
assert.equal(manifest.display,'standalone');
assert.equal(manifest.scope,'./');
for(const icon of manifest.icons){
 const b=fs.readFileSync(''+icon.src);
 assert.equal(icon.sizes,b.readUInt32BE(16)+'x'+b.readUInt32BE(20));
}
(async()=>{
 let payload;
 context.navigator.share=async data=>{payload=data.text};
 context.prepareSharing(message,()=>records++);
 assert(!cases.nativeShare.hidden);
 await cases.nativeShare.onclick();
 assert.equal(records,1);assert.equal(payload,message);
 context.navigator.share=async()=>{throw {name:'AbortError'}};
 await cases.nativeShare.onclick();assert.equal(records,1);
 const handlers={},bank=new Map();
 const root='https://example.org/plantao/';
 const resources=new Map([['','text/html'],['app.js','text/javascript'],['style.css','text/css'],['install.js','text/javascript'],['manifest.webmanifest','application/manifest+json'],['icon-192.png','image/png'],['icon-512.png','image/png']]);
 const sw=vm.createContext({
  URL,self:{registration:{scope:root},addEventListener:(k,f)=>handlers[k]=f},
  caches:{open:async()=>({match:async url=>bank.get(url),put:async(url,res)=>bank.set(url,res)}),has:async()=>bank.size>0},
  fetch:async url=>new Response(fs.readFileSync(''+(url.slice(root.length).split('?')[0]||'index.html')),{headers:{'Content-Type':resources.get(url.slice(root.length))||'text/javascript'}})
 });
 vm.runInContext(fs.readFileSync('sw.js','utf8'),sw);
 await sw.prepare();assert.equal(bank.size,16);
 sw.fetch=async()=>{throw new Error('offline')};
 function request(path){
 let reply;handlers.fetch({request:{method:'GET',url:root+path},respondWith:p=>reply=p});return reply;
 }
 assert.equal(request('login'),undefined);
 assert.equal(request('?user=2'),undefined);
 assert.equal(request('https://external.invalid'),undefined);
 assert((await (await request('')).text()).includes('modeSwitch'));
 sw.fetch=async()=>new Response('login',{status:401});
 assert.equal((await request('')).status,401);
 console.log('OK — totais, contatos comerciais, links, compartilhamento simulado, ícones e cache offline.');
})().catch(e=>{console.error(e);process.exitCode=1});

const orderSrc=fs.readFileSync('orders.js','utf8');
const presetSrc=orderSrc.slice(orderSrc.indexOf('const sealedOrder='),orderSrc.indexOf('function activationResult'));
const decoder=orderSrc.slice(orderSrc.indexOf('function decode64('),orderSrc.indexOf('async function backupKey'));
const samplePreset={os:'888/TESTE/2026',name:'Operação Teste',from:'2026-11-01',until:'2026-12-31',fact:'TESTE',goal:'conferir os campos'};
const orderRuntime={crypto:require('node:crypto').webcrypto,TextDecoder,atob,orders:[],canSave:true,normalize:s=>s.toLowerCase().replace(/\s/g,''),persist(){}};
vm.createContext(orderRuntime);
vm.runInContext(decoder+presetSrc,orderRuntime);
const item=orderRuntime.addPreset(samplePreset);
assert(item.added);
item.order.goal='Alterado';
assert(!orderRuntime.addPreset({...samplePreset,os:'888 / TESTE / 2026'}).added);
assert.equal(orderRuntime.orders.length,1);
assert.equal(orderRuntime.orders[0].goal,'Alterado');
orderRuntime.canSave=false;
assert.throws(()=>orderRuntime.addPreset({...samplePreset,os:'777/TESTE'}));
assert.equal(orderRuntime.orders.length,1);
(async()=>{
 const {randomBytes,createCipheriv}=require('node:crypto');
 const key=randomBytes(32),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);
 const box=Buffer.concat([iv,cipher.update(JSON.stringify(samplePreset)),cipher.final(),cipher.getAuthTag()]).toString('base64');
 assert.equal((await orderRuntime.unlockPreset(key.toString('hex'),box)).os,samplePreset.os);
 await assert.rejects(orderRuntime.unlockPreset('0'.repeat(64),box));
 await assert.rejects(orderRuntime.unlockPreset('incompleto',box));
 console.log('OK — ativação, duplicidade, falha de gravação e links inválidos.');
})().catch(e=>{console.error(e);process.exitCode=1});
