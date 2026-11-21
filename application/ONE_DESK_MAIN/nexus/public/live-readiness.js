'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const mode=$('lunaMode'),model=$('lunaModel'),quotes=$('lunaQuotes'),button=$('lunaProbe'),status=$('lunaProbeResult');
 if(!mode||!model||!quotes||!button)return;
 const text=(element,value,health)=>{element.textContent=value;if(health)element.dataset.health=health;};
 async function refresh(){
  try{
   const response=await fetch('/api/runtime-readiness',{cache:'no-store'});if(!response.ok)throw Error('Backend HTTP '+response.status);
   const d=await response.json();text(mode,d.mode==='LIVE'?'LIVE · no simulated candles':'DEMO · synthetic candles',d.mode==='LIVE'?'ok':'bad');
   const state=d.ollama?.status||'offline';const name=d.ollama?.model||'not configured';
   text(model,name+' · '+(state==='not_tested'?'installed, not tested':state==='model_missing'?'model missing':state==='ready'?'reply verified':'Ollama offline'),state==='not_tested'||state==='ready'?'ok':'bad');
   const items=(d.quotes||[]).map(q=>{
    const p=q?.quote?.price;return q.product+': '+(q.state==='fresh'&&Number.isFinite(p)?p.toLocaleString(undefined,{maximumFractionDigits:4}):q.state?.toUpperCase()||'unavailable');
   });text(quotes,d.mode==='DEMO'?'Disabled in demo mode':items.length?items.join('  ·  '):'No quote provider configured');
  }catch(e){text(mode,'Backend unavailable','bad');text(model,'Status unavailable','bad');text(quotes,'Unable to retrieve feed status');status.textContent='Check START_LUNA_DESK.bat terminal: '+e.message;}
 }
 button.addEventListener('click',async()=>{button.disabled=true;status.textContent='Running an actual test response from your installed Ollama model… this can take up to a minute.';
  try{const r=await fetch('/api/runtime-readiness/inference',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}),d=await r.json();
   if(!r.ok)throw Error(d.error||'Model probe failed');status.textContent=d.status==='ready'?'Real Ollama inference succeeded (basic connectivity only).':(d.detail||'Inference unavailable')+' · Run SET_AGENT_MODEL.bat if necessary.';
  }catch(e){status.textContent='Model test failed: '+e.message;}finally{button.disabled=false;await refresh();}
 });
 refresh();setInterval(refresh,30000);
})();
