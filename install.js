'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const install=el('installNow'),toggle=el('offlineToggle'),status=el('offlineInfo');
 const inFrame=self!==top;
 const installed=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 let promptEvent,reg,enabled=false;
 const cacheName='plantao-shell-v1-'+new URL('./',location.href).pathname;
 function installedUI(){
 el('installTitle').textContent='Plantão instalado';
 el('installHint').textContent='Opções de uso offline';
 el('installHelp').hidden=true;install.hidden=true;
 }
 if(installed())installedUI();
 if(inFrame)el('installHint').textContent='Abra o link no navegador fora da prévia';
 window.addEventListener('beforeinstallprompt',event=>{
 if(installed()||inFrame)return;
 event.preventDefault();promptEvent=event;
 install.hidden=false;el('installHint').textContent='Instalação disponível neste navegador';
 });
 install.onclick=async()=>{
 if(!promptEvent)return;
 const event=promptEvent;promptEvent=null;
 install.hidden=true;
 try{await event.prompt();const choice=await event.userChoice;
 if(choice.outcome!=='accepted')el('installHint').textContent='Veja as instruções para instalar pelo menu';
 }catch{el('installHint').textContent='Use o menu do navegador para instalar'}
 };
 window.addEventListener('appinstalled',installedUI);
 function state(on,message){
 enabled=on;
 status.dataset.ready=String(on);
 status.textContent=message||(on?'Disponível sem internet neste aparelho. Para enviar mensagens, reconecte-se.':'Conecte-se à internet e ative o uso offline para guardar os arquivos do aplicativo neste navegador.');
 toggle.textContent=on?'Desativar uso offline':'Ativar uso offline';
 }
 async function boot(){
 if(inFrame||!window.isSecureContext||!('serviceWorker' in navigator)||!('caches' in window)){
 state(false,'Abra o link HTTPS diretamente no Chrome ou Edge para verificar o uso offline.');return;
 }
 try{
 reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
 const worker=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(new Error('timeout')),12000))]);
 if(worker.scope!==reg.scope)throw new Error('scope');
 const active=await caches.has(cacheName)&&!!await (await caches.open(cacheName)).match(new URL('./',location.href).href);
 state(active);toggle.hidden=false;
 }catch{state(false,'O navegador ou a hospedagem não liberou o uso offline. Abra o link direto no Chrome ou Edge e tente novamente.')}
 }
 toggle.onclick=async()=>{
 toggle.disabled=true;
 const prev=enabled;
 try{
 if(enabled){await caches.delete(cacheName);state(false);return}
 status.textContent='Preparando o aplicativo para uso offline…';
 const ch=new MessageChannel();
 const done=new Promise((resolve,reject)=>{
 const timeout=setTimeout(()=>reject(new Error('timeout')),90000);
 ch.port1.onmessage=e=>{clearTimeout(timeout);ch.port1.close();e.data.ok?resolve():reject(new Error('offline'))};
 });
 reg.active.postMessage({action:'prepare'},[ch.port2]);await done;state(true);
 }catch{state(prev,'Não foi possível alterar o modo offline. Confira a conexão, o acesso e o espaço disponível.')}
 finally{toggle.disabled=false}
 };
 boot();
})();
