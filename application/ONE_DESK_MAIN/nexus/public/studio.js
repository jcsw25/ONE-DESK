'use strict';
/* Read-only executive home. Every KPI comes from a local endpoint. Unknown is never shown as zero. */
(()=>{
  const $=id=>document.getElementById(id);
  const create=(tag,cls,text)=>{const element=document.createElement(tag);if(cls)element.className=cls;if(text!==undefined)element.textContent=String(text);return element;};
  const state={community:null,gateway:null,readiness:null,market:null,errors:[],lastChecked:null};
  const friendly=date=>{const n=Date.parse(date);if(!Number.isFinite(n))return 'Time unavailable';const d=(Date.now()-n)/1000;if(d<55&&d>=0)return 'Just now';if(d>=0&&d<3600)return Math.floor(d/60)+' min ago';if(d>=0&&d<86400)return Math.floor(d/3600)+' hr ago';return new Date(n).toLocaleDateString(undefined,{month:'short',day:'numeric'});};
  const safeGet=async url=>{const response=await fetch(url,{cache:'no-store',credentials:'same-origin'});if(!response.ok)throw Error('HTTP '+response.status);return response.json();};
  const status=(id,text,tone='neutral')=>{const node=$(id);node.className='status-pill '+tone;node.textContent=text;};
  function compactAgent(name){return state.community?.agents?.find(a=>a.name===name)||null;}
  function avatar(name){const a=compactAgent(name);const image=create('img');image.alt='';image.loading='lazy';if(a?.avatar){image.src=a.avatar;image.onerror=()=>{image.onerror=null;image.src='/portraits/Quinn.svg';};}else image.src='/portraits/Quinn.svg';return image;}
  function updateCommunity(){
    const s=state.community;if(!s)return;
    const completed=Object.keys(s.introDone||{}).length;const total=s.agents?.length||28;const q=s.counts||{};
    $('metricIntros').textContent=completed;
    $('introMeter').style.width=(100*completed/total)+'%';
    $('metricWork').textContent=(q.queued||0)+(q.running||0);
    $('metricWorkSub').textContent=(q.failed||0)+(q.interrupted||0)+(q.blocked||0)?`${q.failed||0} failed · ${q.interrupted||0} interrupted · ${q.blocked||0} blocked`:(q.running||0)?`${q.running} running · ${q.queued||0} queued`:'Nothing currently dispatched';
    $('metricPosts').textContent=s.posts?.length||0;
    $('metricPostsSub').textContent=(s.posts?.length||0)?`${(s.posts||[]).reduce((sum,p)=>sum+(p.comments?.length||0),0)} published comments`:'No fabricated activity';
    $('navChatCount').textContent=s.messages?.length||0;
    $('postRefresh').textContent='Local record';
    const display=['Rachel','Alpha','Sigma','Dimon','Alex','Ray Dalio'];
    const agents=(s.agents||[]).slice().sort((a,b)=>display.indexOf(a.name)>=0?(display.indexOf(b.name)<0?-1:display.indexOf(a.name)-display.indexOf(b.name)):display.indexOf(b.name)>=0?1:a.name.localeCompare(b.name)).slice(0,6);
    const container=$('agentPreview');container.replaceChildren();
    for(const a of agents){const link=create('a','agent-link');link.href='/community.html#profile='+encodeURIComponent(a.name);const img=avatar(a.name);const details=create('span');details.style.minWidth='0';details.append(create('strong','',a.name),create('small','',a.role));const led=create('span','agent-badge'+(s.introDone?.[a.name]?' introduced':''));led.title=s.introDone?.[a.name]?'Introduction published':'Introduction not yet published';link.append(img,details,led);container.append(link);}
    if(!agents.length)container.append(create('div','skeleton','No verified roster available.'));
    const recent=(s.posts||[]).slice().sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt)).slice(0,4);
    const board=$('recentPosts');board.replaceChildren();
    if(!recent.length){const box=create('div','empty-discussions');box.append(create('strong','','A quieter kind of signal.'),create('p','','There are no published community posts yet. Start a genuine discussion or queue the team’s first introductions.'),create('a','','Open Community →'));box.lastChild.href='/community.html';board.append(box);} else {
      for(const p of recent){const row=create('div','discussion-row'),d=create('div'),title=create('h3'),link=create('a','',p.title);link.href='/community.html#post='+encodeURIComponent(p.id);title.append(link);d.append(title,create('small','',`${p.author} · ${p.category} · ${friendly(p.createdAt)} · ${p.comments?.length||0} comments`));row.append(avatar(p.author),d);board.append(row);}
    }
    renderPriority();
  }
  function renderPriority(){
    const s=state.community,items=[];const gateway=state.gateway;
    if(s){const c=s.counts||{};
      if(c.failed||c.interrupted||c.blocked)items.push({tone:'warn',icon:'!',title:`${(c.failed||0)+(c.interrupted||0)+(c.blocked||0)} agent jobs need review`,desc:'Failed, blocked or interrupted tasks require explicit retry.',href:'/community.html#activity'});
      if((s.agents?.length||0)>Object.keys(s.introDone||{}).length)items.push({tone:'warn',icon:'✺',title:`${s.agents.length-Object.keys(s.introDone||{}).length} first introductions outstanding`,desc:'Introductions must be real model-generated posts, not templates.',href:'/community.html#people'});
      if(s.settings?.enabled&&!s.online?.attachConfigured)items.push({tone:'warn',icon:'⌁',title:'Agent queue awaiting gateway attachment',desc:'Requests stay queued until an authorised local Hermes connection is configured.',href:'/community.html#activity'});
      if(c.queued&&!s.settings?.enabled)items.push({tone:'warn',icon:'⋮',title:`${c.queued} tasks paused`,desc:'The queue will not silently resume after a restart.',href:'/community.html#activity'});
    }
    if(gateway?.state==='unavailable'||gateway?.state==='not_configured')items.push({tone:'warn',icon:'◈',title:'Hermes gateway not available to the app',desc:'Gateway connectivity and agent dispatch are separate checks.',href:'/community.html#chat'});
    if(!s)items.push({tone:'warn',icon:'◈',title:'Community service not available',desc:'The local community API has not responded.',href:'/community.html'});
    if(!items.length)items.push({tone:'good',icon:'✓',title:'No currently reported exceptions',desc:'This reflects visible community jobs only—not a full security or model-quality certification.',href:'/research-ops.html'});
    const box=$('priorityItems');box.replaceChildren();$('priorityCount').textContent=items.length+' ITEM'+(items.length===1?'':'S');
    for(const i of items.slice(0,4)){const row=create('div','priority-item');row.dataset.tone=i.tone;const symbol=create('span','priority-symbol',i.icon);const main=create('div','priority-main');main.append(create('strong','',i.title),create('small','',i.desc));const link=create('a','','↗');link.href=i.href;link.title='Open relevant workspace';row.append(symbol,main,link);box.append(row);}
    $('priorityUpdated').textContent=s?.at?'As of '+friendly(s.at):'Waiting for sync';
  }
  function updateGateway(){const g=state.gateway,online=state.community?.online;
    if(g?.state==='reachable'){$('metricHermes').textContent='Reachable';$('metricHermesSub').textContent='Authenticated local diagnostic';status('serviceHermes','Connected','good');}
    else if(g?.state==='disabled'){$('metricHermes').textContent='Disabled';$('metricHermesSub').textContent='Read-only probe not enabled';status('serviceHermes','Disabled','neutral');}
    else if(g?.state==='not_configured'){$('metricHermes').textContent='Not set up';$('metricHermesSub').textContent='Attach method not configured';status('serviceHermes','Not configured','warn');}
    else if(g?.state==='unavailable'){$('metricHermes').textContent='Offline';$('metricHermesSub').textContent='Hermes local gateway not responding';status('serviceHermes','Unavailable','warn');}
    else{$('metricHermes').textContent='Unknown';$('metricHermesSub').textContent='Connection status not verified';status('serviceHermes','Unknown','neutral');}
    if(online?.configured&&online?.attachConfigured){status('serviceCalls','Configured','good');}
    else if(online?.configured){status('serviceCalls','Needs CLI','warn');}
    else{status('serviceCalls','Disabled','neutral');}
    renderPriority();
  }
  function updateReadiness(){const r=state.readiness;
    if(r?.mode==='LIVE')status('serviceData','Live mode','good');else if(r?.mode==='DEMO')status('serviceData','Demo mode','warn');else status('serviceData','Unknown','neutral');
    $('systemNote').textContent=r?.mode==='LIVE'?'LIVE indicates the application is configured for real data; it does not certify that any market feed is fresh. Inspect the Data Pipeline for per-source status.':'Service labels reflect observed endpoints and local configuration; unavailable data is never substituted with synthetic prices.';
  }
  function updateMarket(){const board=$('marketTape');if(!board)return;board.replaceChildren();const src=state.market;const data=src?.markets;if(!Array.isArray(data)){board.append(create('div','tape-placeholder','Public spot data not available from the local service.'));return;}
    for(const product of ['BTC-USD','ETH-USD','SOL-USD','DOGE-USD']){
      const entry=data.find(x=>x.product===product);
      const item=create('div','tape-card');const top=create('div','tape-name');top.append(create('strong','',product.replace('-USD','')),create('span','', 'USD / SPOT'));
      const quote=entry?.quote,valid=quote&&Number.isFinite(quote.price)&&quote.price>0;const price=valid?'$'+new Intl.NumberFormat('en-US',{minimumFractionDigits:product==='DOGE-USD'?4:2,maximumFractionDigits:product==='DOGE-USD'?5:2}).format(quote.price):'—';
      const value=create('strong','tape-value',price);
      const s=entry?.state||'unavailable',tail=create('div','tape-state'+(s==='fresh'?' good':s==='stale'?' warn':''));
      const at=quote?.tradeAt?new Date(quote.tradeAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'';
      tail.textContent=s==='fresh'?'● Fresh · '+at:s==='stale'?'● Stale · '+at:s==='waiting'?'○ Waiting for feed':'○ Unavailable';
      item.append(top,value,tail);board.append(item);
    }
  }
  async function refresh(){
    const endpoints=[['community','/api/community'],['gateway','/api/hermes/connection-check'],['readiness','/api/runtime-readiness'],['market','/api/market-monitor']];
    const results=await Promise.all(endpoints.map(async([key,url])=>{try{return [key,await safeGet(url),null];}catch(e){return [key,null,e.message];}}));
    for(const [key,value,error] of results){state[key]=value;state.errors=state.errors.filter(x=>x.key!==key);if(error)state.errors.push({key,error});}
    state.lastChecked=new Date();$('lastChecked').textContent='Last checked '+state.lastChecked.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
    updateCommunity();updateGateway();updateReadiness();updateMarket();
    if(state.errors.length){$('noticeMessage').textContent=`${state.errors.map(x=>x.key).join(', ')} unavailable. Some information could not be refreshed; no substitute data is shown.`;$('noticeBanner').classList.remove('hidden');}
  }
  $('noticeDismiss').onclick=()=>{$('noticeBanner').classList.add('hidden');};
  $('refreshStatus').onclick=()=>refresh();
  $('localDate').textContent=new Date().toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric',year:'numeric'});
  refresh();setInterval(refresh,18000);
})();
