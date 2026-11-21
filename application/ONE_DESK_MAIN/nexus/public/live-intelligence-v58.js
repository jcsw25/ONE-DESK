'use strict';
(()=>{
 const $=id=>document.getElementById(id),div=(c,t)=>{const x=document.createElement('div');x.className=c||'';if(t)x.textContent=t;return x;};
 async function request(url,options){const r=await fetch(url,{cache:'no-store',...options});let v;try{v=await r.json();}catch{throw Error('Source service returned non-JSON response');}if(!r.ok)throw Error(v.detail||v.error||'HTTP '+r.status);return v;}
 function item(source){const card=div('result');const title=document.createElement('h3');title.textContent=source.provider||source.sourceId||'Source';card.append(title);
  const type=div('meta',`${source.kind||'source'} · retrieved ${source.retrievedAt||source.at||'unknown'} · published ${source.reportedAt||'unknown'}`);card.append(type);
  if(source.excerpt)card.append(div('',source.excerpt));if(source.sha256)card.append(div('meta','SHA-256: '+source.sha256));
  const url=source.url;if(typeof url==='string'&&url.startsWith('https://')){const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='View publisher source';card.append(link);}
  return card;
 }
 function render(pack){const wrap=$('liveResult');wrap.replaceChildren();const heading=div('result');const status=div('state',`Coverage: ${pack.status} · ${pack.items?.length||0} source(s)`);status.dataset.state=pack.status;heading.append(status,div('meta','Retrieved '+(pack.at||'unknown')));wrap.append(heading);
  for(const source of pack.items||[])wrap.append(item(source));for(const error of pack.errors||[])wrap.append(div('result','Source unavailable: '+error));
  if(!pack.items?.length)wrap.append(div('result','No suitable live sources returned. This is NOT confirmation that the event did not occur.'));
 }
 async function status(){try{const s=await request('/api/live-intelligence-v58/status');$('engineStatus').textContent=s.status==='ready-for-source-requests'?'Ready for requests':s.status;$('archiveCount').textContent=String(s.records||0);}catch(e){$('engineStatus').textContent='Unavailable';$('liveFeedback').textContent=e.message;}}
 async function recent(){try{const r=await request('/api/live-intelligence-v58/records'),wrap=$('recentRecords');wrap.replaceChildren();if(!r.records?.length)wrap.append(div('hint','No research fetches yet.'));for(const s of r.records||[]){const card=div('result');card.append(div('meta',s.at),div('state',s.status),div('',s.query));for(const source of s.items||[])card.append(div('meta',`${source.provider}: ${source.kind} · ${source.reportedAt||'date not provided'}`));wrap.append(card);}}catch(e){$('recentRecords').textContent='Archive unavailable: '+e.message;}}
 $('liveForm').addEventListener('submit',async event=>{event.preventDefault();const q=$('liveQuestion').value.trim();if(!q)return;const button=$('liveSubmit');button.disabled=true;$('liveFeedback').textContent='Fetching permitted public sources. No model calls will be made.';try{const data=await request('/api/live-intelligence-v58/preview',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q,approval:'FETCH PUBLIC RESEARCH'})});render(data);$('liveFeedback').textContent=data.status==='covered'?'Primary-source coverage available. Examine publication times and excerpts.':'Coverage is incomplete; current factual claims must remain unverified.';await Promise.all([status(),recent()]);}catch(e){$('liveFeedback').textContent='Fetch failed: '+e.message;}finally{button.disabled=false;}});
 $('liveRefresh').addEventListener('click',()=>void Promise.all([status(),recent()]));void Promise.all([status(),recent()]);
})();
