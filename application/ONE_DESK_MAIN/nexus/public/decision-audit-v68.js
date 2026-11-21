'use strict';
const $=x=>document.getElementById(x);
const el=(tag,txt,cl)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=String(txt??'');if(cl)n.className=cl;return n;};
const showError=e=>{$('error').hidden=false;$('error').textContent=String(e.message||e)};
const fmt=x=>x===null||x===undefined?'—':String(x);
const money=n=>typeof n==='number'?'$'+n.toFixed(2):'—';
async function api(route,options){const res=await fetch(route,{cache:'no-store',...(options||{})});const body=await res.json();if(!res.ok)throw Error(body.error||'Request failed');return body;}
function step(label,pass,extra){const node=el('div',label,`step ${pass?'ok':'fail'}`);node.append(el('small',extra||(pass?'Recorded':'Not recorded or blocked')));return node;}
function details(row){const box=$('detail');box.replaceChildren();$('selected').textContent=row?.meetingId||row?.opportunityId||'Unknown';
 if(!row)return;
 box.append(el('h3','Evidence / approval gates'));
 for(const [key,value] of Object.entries(row.gates||{}))box.append(step(key.replace(/([A-Z])/g,' $1'),value));
 if(row.anomalies?.length){box.append(el('h3','Integrity / linkage exceptions','risk'));for(const a of row.anomalies)box.append(el('div',a,'step fail'));}
 if(row.proposal){box.append(el('h3','Research proposal'));box.append(el('p',`${row.proposal.market} · ${row.proposal.question}`));}
 if(row.sources?.length){box.append(el('h3','Recorded source metadata'));for(const s of row.sources){const r=el('div',`${s.provider||'Unknown provider'} · ${s.retrievedAt||'no retrieval date'} · SHA256 ${s.sha256||'missing'}`,'row');if(s.url){const a=el('a','View source ↗');a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';r.append(' ',a)}box.append(r);}}
 if(row.meeting){box.append(el('h3','Investment Committee'));box.append(el('p',`Status: ${row.meeting.status}. Decision: ${row.meeting.decision?.stance||'not recorded'}; confidence is subjective, not empirical probability.`));
 for(const t of row.meeting.turns){const r=el('div',undefined,'row');r.append(el('div',`${t.name} · ${t.phase||'meeting'} · ${t.status}`,'who'));r.append(el('small',`Vote: ${t.vote?.direction||'INVALID / MISSING'} · Hermes receipt: ${t.receiptId||'NOT VERIFIED'}`));const pre=el('pre',t.text||t.error||'No visible recorded reply');r.append(pre);box.append(r);}}
 if(row.execution){box.append(el('h3','CEO / Meridian / Circuit'));box.append(el('p',`Order status: ${row.execution.status}; CEO terms: ${JSON.stringify(row.execution.ceoTerms||'missing')}; block reason: ${row.execution.error||'none'}.`));
 for(const t of row.execution.agentReceipts){const r=el('div',undefined,'row');r.append(el('b',`${t.agent} · ${t.status}`));r.append(el('pre',t.text||t.error||'No completed response'));box.append(r);}}
 if(row.trades?.length){box.append(el('h3','Fictional trade marks'));for(const t of row.trades){box.append(el('p',`${t.symbol} ${t.direction} · ${t.status} · entry ${t.entryPrice} · SL ${t.stopLoss} · TP ${t.takeProfit} · ${t.marks?.length||0} price marks · net realised ${money(t.realizedNetUsd)}`));for(const m of (t.marks||[]).slice(-16))box.append(el('div',`${m.at} · price ${m.price} · hypothetical P&L ${money(m.pnlNetUsd)}`,'row'));}}
 box.append(el('p','Provider ID not independently attested. Research methods are not model weights. Sampled P&L is fictional, not broker execution.'));
 $('meetingId').value=row.meetingId||'';
}
async function load(){try{$('error').hidden=true;const [a,b,c]=await Promise.all([api('/api/decision-audit-v65/cases'),api('/api/paper-verification-v66'),api('/api/research-comparison-v67/status')]);
 $('caseCount').textContent=a.cases.length;$('linkCount').textContent=a.cases.filter(x=>x.anomalies?.length).length;$('closedCount').textContent=b.verifiedCloseCount;$('failedCount').textContent=b.failedCount;
 const list=$('caseList');list.replaceChildren();for(const r of a.cases){const button=el('button',undefined,'case');button.append(el('b',`${r.market||'?'} · ${r.decision||'Awaiting decision'}`));button.append(el('small',`${r.id} · ${r.status} · ${r.tradeCount} fictional positions`));if(r.anomalies?.length)button.append(el('small',r.anomalies.join(' · '),'risk'));button.addEventListener('click',async()=>{try{list.querySelectorAll('button').forEach(n=>n.classList.remove('selected'));button.classList.add('selected');details(await api('/api/decision-audit-v65/case/'+encodeURIComponent(r.id)))}catch(e){showError(e)}});list.append(button);}if(!a.cases.length)list.append(el('p','No recorded research cases.'));
 const comp=$('comparisons');comp.replaceChildren();for(const row of c.comparisons.slice(0,14))comp.append(el('div',`${row.meetingId} · ${row.status} · ${row.results?.filter(x=>x.status==='complete').length||0} genuine completions · no investment performance conclusion`,'row'));
 }catch(e){showError(e)}}
$('refresh').addEventListener('click',load);
$('compare').addEventListener('click',async()=>{const meetingId=$('meetingId').value.trim();if(!meetingId)return showError(Error('Select a complete meeting first.'));if(!confirm('This submits FOUR paid Hermes model calls using archived evidence. It is a retrospective comparison only, with no trading or claim of predictive alpha. Proceed?'))return;
 $('compare').disabled=true;$('compareResult').textContent='Four-source-frozen Hermes responses underway. Do not refresh this page.';
 try{const r=await api('/api/research-comparison-v67/run',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({meetingId,approval:'AUTHORISE FOUR RETROSPECTIVE HERMES CALLS'})});$('compareResult').textContent=`${r.status}: ${r.results.length} attempts recorded, ${r.results.filter(x=>x.status==='complete').length} completed. Factual accuracy and alpha remain unmeasured.`;await load()}
 catch(e){showError(e);$('compareResult').textContent=e.message}finally{$('compare').disabled=false}
});
load();
