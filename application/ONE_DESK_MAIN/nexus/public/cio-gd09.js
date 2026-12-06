'use strict';
(()=>{
 const el=id=>document.getElementById(id),node=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
 const art={BTC:['btc','Bitcoin settlement network'],NVDA:['nvda','Semiconductor processor'],SPY:['spy','Equity exchange building']};
 const fmt=n=>Number.isFinite(n)?n.toLocaleString(undefined,{maximumFractionDigits:5}):'—';
 function link(title,url){const a=node('a',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
 let busy=false;
 async function refresh(){
  if(busy)return;busy=true;
  try{const r=await fetch('/api/gd09/cio',{cache:'no-store'});if(!r.ok)throw Error('Status unavailable');const s=await r.json();
   el('cioStatus').textContent=(s.enabled?'Hourly loop enabled':'Loop paused')+' · '+s.stage+(s.topicsAt?' · last Rachel ranking '+new Date(s.topicsAt).toLocaleString():'');
   el('cioCards').replaceChildren(...s.topics.map((t,i)=>{const item=node('article'),img=node('img'),[key,alt]=art[t.market];img.src='/sector-'+key+'-gd09.webp';img.alt=alt+' illustration';item.append(img,node('small',(i+1)+' / '+t.market+' · '+t.status),node('h3',t.question),node('p',t.why));
    for(const x of t.sources)if(/^https:\/\//.test(x.url))item.append(link(x.provider,x.url));return item;}));
   if(!s.topics.length)el('cioCards').textContent='No recorded Rachel recommendations yet. Enable the hourly loop below to request her first source-backed ranking.';
   el('cioRuns').replaceChildren(...s.runs.map(run=>{const p=node('p',new Date(run.at).toLocaleString()+' · '+run.stage+(run.reason?' · '+run.reason:''));if(run.meetingId)p.append(' · ',link('Meeting transcript','/hourly-meeting-room.html?embed=one-desk&meeting='+encodeURIComponent(run.meetingId)));const t=run.trade;if(t)p.append(node('span',t.symbol+' '+t.direction+' · '+t.status+' · units '+fmt(t.quantity)+' · entry '+fmt(t.entryPrice)+' · TP '+fmt(t.takeProfit)+' · SL '+fmt(t.stopLoss)+' · net USD '+fmt(t.realizedNetUsd??t.mark?.unrealizedNetUsd)+' · exit by '+new Date(t.expiresAt).toLocaleString()));return p;}));if(!s.runs.length)el('cioRuns').textContent='No cycles recorded.';
  }catch(e){el('cioStatus').textContent=e.message+' · any displayed records are from the previous refresh.';}finally{busy=false;}
 }
 el('cioRefresh').onclick=refresh;
 el('cioForm').onsubmit=async e=>{e.preventDefault();const form=e.target,enabled=e.submitter?.name==='start',data=Object.fromEntries(new FormData(form));const token=data.token.trim();delete data.token;if(!token){el('cioResult').textContent='Enter the governance Owner token to change the recurring mandate.';return;}if(enabled&&!confirm('Enable hourly paid research and up to '+data.dailyLimit+' board cycles per day with these paper terms?'))return;
  try{for(const k of Object.keys(data))data[k]=Number(data[k]);const r=await fetch('/api/governance/gd09/cio',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({...data,enabled,approval:'AUTHORISE HOURLY CIO PAPER RESEARCH'})});if(!r.ok)throw Error((await r.json().catch(()=>({}))).error||'Owner access denied');form.elements.token.value='';el('cioResult').textContent=enabled?'Enabled. The committee worker checks for the first cycle within 20 seconds.':'Loop paused.';await refresh();}catch(err){el('cioResult').textContent=err.message;}};
 function visible(){if(!document.hidden&&location.hash==='#research')refresh();}window.addEventListener('hashchange',visible);document.addEventListener('visibilitychange',visible);visible();setInterval(visible,15000);
})();
