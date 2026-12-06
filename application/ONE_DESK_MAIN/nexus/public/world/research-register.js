'use strict';
(()=>{
 const mount=document.getElementById('tableCaseRegister');if(!mount)return;
 const board=mount.dataset.view==='board',el=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n;};
 const request=async b=>{const r=await fetch('/api/governance/gd112-room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});const x=await r.json();if(!r.ok)throw Error(x.error||'Owner access required');return x;};
 const open=document.createElement('details'),summary=el('summary',board?'Research table referrals':'Shared research table cases');open.append(summary);mount.append(open);
 const box=el('div');open.append(box);
 async function load(){
  box.replaceChildren();try{if(!(await(await fetch('/api/governance/gd8/session')).json()).unlocked){box.append(el('p','Unlock Owner access in ONE DESK to view these records.'));return;}
   await fetch('/api/world',{cache:'no-store'});const d=await request({op:'index'}),rows=board?d.referrals:d.cases;
   if(!rows.length){box.append(el('p',board?'No findings have been referred to a meeting.':'No shared table has been commissioned.'));return;}
   for(const r of rows){const section=el('article'),id=board?r.caseId:r.id;section.append(el('h3',r.topic),el('small',id+(board?' · '+r.run:' · '+r.state)));
    const a=el('a','Open case in Living World ↗');a.href='/open-world.html?case='+encodeURIComponent(id);a.target='_blank';a.rel='noopener';section.append(a);
    if(board){section.append(el('p',r.findings));for(const e of r.evidence){if(/^https:\/\//i.test(e.url||'')){const link=el('a',e.id+' · '+(e.provider||e.kind));link.href=e.url;link.target='_blank';link.rel='noopener noreferrer';section.append(link);}}
     const details=el('details');details.append(el('summary','Disagreements and follow-up questions'));for(const q of [...r.disagreements.map(x=>x.text),...r.questions,...r.tasks.map(t=>t.title)])details.append(el('p',q));section.append(details);
     if(r.meeting)section.append(el('p','Meeting record '+r.meeting));else{const check=el('input');check.type='checkbox';const label=el('label');label.append(check,document.createTextNode(' Authorize one research debate of up to ten model requests.'));const b=el('button','Convene research meeting');b.disabled=true;check.onchange=()=>b.disabled=!check.checked;
      b.onclick=async()=>{b.disabled=true;try{const result=await request({op:'convene',id,approval:'CONVENE ONE RESEARCH DEBATE'});section.append(el('p','Meeting record '+result.meeting));await load();}catch(e){section.append(el('p',e.message));b.disabled=false;}};section.append(label,b);}}
    box.append(section);}
  }catch(e){box.append(el('p',e.message));}}
 open.addEventListener('toggle',()=>{if(open.open)load();});})();
