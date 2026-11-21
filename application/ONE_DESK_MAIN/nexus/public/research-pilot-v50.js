(()=>{'use strict';
const $=id=>document.getElementById(id),base='/api/h2-v50';
let selected=null,busy=false;
const json=async(url,options)=>{const response=await fetch(url,{cache:'no-store',...options,headers:{'Content-Type':'application/json',...(options?.headers||{})}});let result;try{result=await response.json()}catch{throw Error('Invalid server response');}if(!response.ok)throw Error(result.error||'Request failed ('+response.status+')');return result;};
function toast(s){$('toast').textContent=s;$('toast').className='show';setTimeout(()=>$('toast').className='',4500);}
function text(parent,tag,content,cls){const el=document.createElement(tag);el.textContent=content;if(cls)el.className=cls;parent.append(el);return el;}
function show(t){selected=t;
 $('detailTitle').textContent=t.title;
 $('detailStatus').textContent=t.status.toUpperCase();
 $('detailBrief').textContent=t.question;
 $('start').disabled=busy||!['draft','blocked','interrupted'].includes(t.status)||Boolean(t.evidence);
 $('cancel').disabled=busy||!['draft','sourcing','researching','starting'].includes(t.status);
 const area=$('receipt');area.replaceChildren();
 text(area,'h3','Saved record');text(area,'pre',JSON.stringify({taskId:t.id,agent:t.agent,status:t.status,attempts:t.attempts,lastError:t.lastError},null,2));
 if(t.evidence){text(area,'h3','Tool evidence · deterministic');text(area,'pre',JSON.stringify({id:t.evidence.id,source:t.evidence.source,toolReceipts:t.evidence.toolReceipts,values:t.evidence.result,sha256:t.evidence.resultSha256},null,2));}
 if(t.response){text(area,'h3','Rachel · observed model reply');text(area,'p',t.response.text);text(area,'pre',JSON.stringify({messageId:t.response.messageId,sha256:t.response.sha256,model:t.receipt.model,provider:t.receipt.provider,providerAttested:t.response.providerAttested,hermesToolCalls:t.response.toolCallsByHermes},null,2));}
 if(t.lastError)text(area,'p','Blocked: '+t.lastError);
}
async function getTask(id){const t=await json(base+'/tasks/'+encodeURIComponent(id));show(t);return t;}
async function refresh(){try{const state=await json(base+'/status');$('statusChip').textContent=state.gatewayConfigured?'HERMES CONFIGURED · UNVERIFIED':'HERMES SETUP NEEDED';const {tasks}=await json(base+'/tasks');$('count').textContent=tasks.length+' saved';$('tasks').replaceChildren();if(!tasks.length)text($('tasks'),'p','No tasks saved yet.','empty');
 for(const t of tasks){const b=document.createElement('button');b.type='button';b.className='task'+(selected?.id===t.id?' selected':'');text(b,'strong',t.title);text(b,'div',t.status.toUpperCase()+' · '+new Date(t.createdAt).toLocaleString(),'sub');b.onclick=()=>getTask(t.id).catch(e=>toast(e.message));$('tasks').append(b);}if(selected)await getTask(selected.id);}catch(e){$('statusChip').textContent='UNAVAILABLE';toast(e.message);}}
$('mode').onchange=()=>{const numbers=$('mode').value==='numeric-check';$('numbersWrap').hidden=!numbers;$('title').value=numbers?'Population statistics tool check':'NVIDIA revenue growth evidence review';$('question').value=numbers?'Calculate reproducible population statistics from these Owner-provided numbers, explain the definitions and limitations, and distinguish direct computation from inference.':'Using the official FY2025 and FY2024 revenue figures, assess the observed change, possible interpretations and limitations. Separate evidence from speculation.';};
$('createForm').onsubmit=async e=>{e.preventDefault();try{const mode=$('mode').value;const values=mode==='numeric-check'?$('numbers').value.split(',').map(x=>Number(x.trim())):null;const t=await json(base+'/tasks',{method:'POST',body:JSON.stringify({title:$('title').value,question:$('question').value,mode,values})});show(t);await refresh();toast('Draft saved. No model request yet.');}catch(e){toast(e.message);}};
$('start').onclick=async()=>{if(!selected||busy)return;if(!window.confirm('Start one paid Hermes research session for Rachel? Luna Desk may retrieve the official SEC source. No trades or external messages.'))return;busy=true;const id=selected.id;$('start').disabled=true;$('detailStatus').textContent='RUNNING';toast('Research started. You can inspect saved status after it finishes.');try{const t=await json(base+'/tasks/'+encodeURIComponent(id)+'/start',{method:'POST',body:JSON.stringify({approval:'START ONE RESEARCH PILOT'})});show(t);toast(t.status==='complete'?'Real response saved. Check evidence and receipts.':'Research blocked: '+t.lastError);}catch(e){toast(e.message);}finally{busy=false;await refresh();}};
$('cancel').onclick=async()=>{if(!selected||busy)return;try{show(await json(base+'/tasks/'+selected.id+'/cancel',{method:'POST',body:'{}'}));await refresh();}catch(e){toast(e.message);}};
$('verify').onclick=async()=>{try{const r=await json(base+'/verify');toast(`Verified ${r.records} records and ${r.events} chained events. Owner signed: ${r.ownerSigned?'yes':'no'}.`);}catch(e){toast(e.message);}};
$('refresh').onclick=refresh;
$('memoryForm').onsubmit=async e=>{e.preventDefault();try{const r=await json(base+'/memory?q='+encodeURIComponent($('search').value));$('memoryResults').replaceChildren();if(!r.items.length)text($('memoryResults'),'p','No matching completed research.');for(const x of r.items){const item=text($('memoryResults'),'div',x.title+' · '+x.agent+' · '+x.at+' · source '+(x.source||'Owner numeric input'),'line');text(item,'small','Evidence: '+x.evidenceId+' · SHA-256 '+x.evidenceSha256);}}catch(e){toast(e.message);}};
refresh();setInterval(()=>{if(!busy)refresh().catch(()=>{});},12000);
})();
