'use strict';
window.WorldResearch=function({panel,box,el,row,button,field,select,line,state,scene,social,close,notify,error,dialog,hale}){
 const $=s=>document.getElementById(s),menu=$('collab-menu'),signals=$('collab-signals'),activity=$('nearby-work');
 const session=sessionStorage.getItem('world-research-visit')||crypto.randomUUID();sessionStorage.setItem('world-research-visit',session);
 const types={finding:['!','Important finding'],input:['?','Owner input'],report:['▤','Completed report'],discussion:['···','Wants to discuss'],risk:['⚠','Risk or operational concern'],milestone:['★','Verified milestone'],table:['⌑','Research table']};
 const spoken=new Set(),marks=new Map();let feed=null,authed=false,authCheck=0,lastPoll=0,polling=false,active=null,detailPending=false,lastRead=0;
 const api=async b=>{const r=await fetch('/api/governance/gd112-room',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
  if(r.status===401){authed=false;feed=null;throw Error('Unlock this world with your local Owner token.');}const x=await r.json();if(!r.ok)throw Error(x.error||'The research service is unavailable.');return x;};
 const roster=id=>state()?.seats.find(a=>a.id===id)||{id,name:id==='Owner'?'You':id,role:''};
 const portrait=id=>{const p=el('img','case-face');p.src='/world/art/people/'+id+'.webp';p.alt='';return p;};
 const title=(text)=>el('h3','case-title',text),when=v=>v?new Date(v).toLocaleString(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}):'No deadline';
 const status=s=>({planning:'Choosing a table',assembling:'Walking to the table',investigating:'Research in progress',consulting:'In conversation',answering:'Responding',selecting:'Choosing a colleague',review:'Ready for review',blocked:'Needs attention',closed:'Closed'})[s]||s;
 const btn=(label,fn,primary=false)=>button(label,fn,primary?'case-primary':'case-button');
 function pane(label,heading,mode){$('minimize-case').hidden=mode!=='workspace';scene.focusTable(null);active=null;menu.hidden=true;return panel(label,heading,'case-'+mode);}
 async function auth(fn){
  const x=await (await fetch('/api/governance/gd8/session',{cache:'no-store'})).json();
  if(x.unlocked){authed=true;return fn();}
  const n=pane('Owner access','Unlock research activity','unlock'),input=el('input');input.type='password';input.autocomplete='current-password';
  const unlock=async()=>{const r=await fetch('/api/governance/gd8/session',{method:'POST',headers:{Authorization:'Bearer '+input.value.trim()}});input.value='';if(!r.ok)throw Error('Use the Owner token for this running installation.');authed=true;await fn();};
  n.append(line('Enter the local Owner token once on this browser to open professional conversations and research cases.'),field('Local Owner token',input),btn('Unlock',unlock,true));input.onkeydown=e=>{if(e.key==='Enter')unlock().catch(error);};input.focus();
 }
 function marketField(value=''){
  const wrap=el('div','case-market-input'),input=el('input');input.type='search';input.value=value;input.placeholder='Company, ticker or exchange:symbol';input.setAttribute('aria-label','Search markets');
  const list=el('datalist'),key='case-symbols-'+crypto.randomUUID();list.id=key;input.setAttribute('list',key);
  for(const [kind,symbol,name] of OneDeskMarkets){const option=el('option');option.value=symbol;option.label=name+' · '+kind;list.append(option);}wrap.append(input,list);
  return {wrap,input,value:()=>{const v=input.value.trim();return OneDeskMarkets.find(m=>m[2].toLowerCase()===v.toLowerCase())?.[1]||v.toUpperCase();}};
 }
 async function models(){
  try{const x=await(await fetch('/api/jarvis/local-models')).json();return (x.models||[]).map(a=>typeof a==='string'?a:a.name||a.id).filter(Boolean);}catch{return [];}
 }
 function sourceMenu(index){return select([['','Discover current sources'],...index.sources.map(k=>[k,k.replaceAll('-',' ')])]);}
 function menuAt(e,heading,items){
  if(!items.length)return false;const rect=$('stage').getBoundingClientRect();menu.replaceChildren(el('small','',heading));
  for(const [name,fn] of items){const b=btn(name,async()=>{menu.hidden=true;await fn();});b.setAttribute('role','menuitem');menu.append(b);}
  menu.hidden=false;menu.style.left=Math.max(5,Math.min(rect.width-menu.offsetWidth-5,e.clientX-rect.left))+'px';menu.style.top=Math.max(5,Math.min(rect.height-menu.offsetHeight-5,e.clientY-rect.top))+'px';menu.querySelector('button')?.focus({preventScroll:true});return true;
 }
 function tableItems(t){const c=feed?.cases.find(c=>c.table===t.id&&!c.ended&&['assembling','investigating','review'].includes(c.state));return c?[['View research session',()=>openCase(c.id,false)],['Join research session',()=>openCase(c.id,true)],...(c.state==='review'&&!c.reserved?[['Start research session',()=>auth(()=>setup(t))]]:[])]:[['Start research session',()=>auth(()=>setup(t))]];}
 function conversationItems(id){return [['Observe conversation',()=>openCase(id,false,true)],['Join conversation',()=>openCase(id,true,true)]];}
 function noticeItems(id){return [['Review findings',()=>openNotice(id)],['Discuss now',()=>discuss(id)],['Remind me later',()=>remind(id)]];}
 function context(a,p,room,e){
  if(a){const items=actions(a);items.push(['Open chat',()=>social.openAgent(a.id)]);if(a.id!=='hale')items.push([state().player.party.includes(a.id)?'Remove from party':'Invite to party',()=>social.invite(a)]);return menuAt(e,a.name,items);}
  const t=ResearchTables.filter(t=>t.room===room&&Math.abs(t.y-p.y)<(room==='cafe'?57:28)&&Math.abs(t.x-p.x)<t.radius).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
  return t?menuAt(e,t.name,tableItems(t)):false;
 }
 function interact(id){const a=feed?.actors[id];if(a?.noticeId){noticePanel(a.noticeId).catch(error);return true;}if(a?.caseId){openCase(a.caseId,false,!feed.cases.find(x=>x.id===a.caseId)?.table).catch(error);return true;}return false;}
 function table(id){const t=ResearchTables.find(t=>t.id===id);if(!t)return;return auth(async()=>{const n=pane('Shared research table',t.name,'table-menu');for(const [label,fn] of tableItems(t))n.append(btn(label,fn));});}
 document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))menu.hidden=true;});document.addEventListener('keydown',e=>{if(e.key==='Escape')menu.hidden=true;});
 function actions(a){
  const live=feed?.actors[a.id]||a,items=[];
  if(live.noticeId)items.push(...noticeItems(live.noticeId));
  if(live.caseId)items.push(...conversationItems(live.caseId));
  if(!['hale','grey','meridian','circuit','bandit-bubu'].includes(a.id))items.push(['Start research with '+a.name,()=>auth(()=>setup(ResearchTables.find(t=>t.room==='cafe')||ResearchTables[0],a.id))],['Research conversations & findings',()=>hub(a.id)]);
  return items;
 }
 function profile(target,a){for(const [label,fn] of actions(a))target.append(btn(label,fn));}
 async function setup(t,preferred='rachel'){
  const index=await api({op:'index'}),n=pane('Research table',t.name,'setup'),q=el('textarea'),objective=el('textarea'),m=marketField(),due=el('input'),budget=el('input'),model=el('input');
  due.type='datetime-local';budget.type='number';budget.min='5';budget.max='16';budget.value='9';model.value=(await models())[0]||'qwen2.5:7b';q.placeholder='What should the group investigate?';objective.placeholder='Which decision should this research inform?';
  const source=sourceMenu(index),people=el('div','case-picker');
  for(const a of index.agents){const label=el('label'),v=el('input');v.type='checkbox';v.value=a.id;v.checked=[preferred,preferred==='rachel'?'victor':'rachel'].includes(a.id);label.append(v,portrait(a.id),el('span','',a.name));people.append(label);}
  const request=crypto.randomUUID();
  n.append(field('Research question',q),field('Objective',objective),field('Shared market',m.wrap),field('Evidence source',source),title('Invite colleagues'),people,row(field('Local model',model),field('Maximum turns',budget),field('Deadline (optional)',due)),btn('Start session',async()=>{const c=await api({op:'start',request,table:t.id,topic:q.value,objective:objective.value,symbol:m.value(),source:source.value,model:model.value.trim(),budget:Number(budget.value),deadline:due.value?new Date(due.value).toISOString():null,people:[...people.querySelectorAll(':checked')].map(v=>v.value)});await openCase(c.id,true);},true));
 }
 async function authorize(){
  const x=await api({op:'index'}),n=pane('Autonomous research','Authorize local collaboration','setup'),model=el('input'),budget=el('input'),cases=select([['1','1 case'],['2','2 cases'],['3','3 cases']]),source=sourceMenu(x);
  const installed=await models();model.value=installed.find(s=>s==='qwen2.5:7b')||installed[0]||'';model.placeholder='Installed model name';budget.type='number';budget.min=8;budget.max=16;budget.value=12;
  const originate=el('input');originate.type='checkbox';originate.checked=x.mandate?.originate??true;source.value=x.mandate?.source||'sec-aapl-filings';
  n.append(line('Give colleagues up to 24 hours of on-device research. A colleague chooses whom to consult and whether to meet at a table.'),field('Let Rachel propose a source-backed topic when the assignment list is empty',originate),field('Installed Ollama model',model),...(!installed.length?[line('No local model reported. Start Ollama and install a model to begin.')]:[]),row(field('Maximum cases',cases),field('Local turns per case',budget)),field('Evidence source',source),
   btn('Authorize collaboration',async()=>{await api({op:'mandate',enabled:true,model:model.value.trim(),cases:+cases.value,budget:+budget.value,source:source.value,originate:originate.checked});await hub();},true));
  if(x.mandate)n.append(btn('Pause new autonomous cases',async()=>{await api({op:'mandate',enabled:false});await hub();}));
 }
 function icon(key){const i=el('span','case-icon '+key,types[key]?.[0]||'◇');i.title=types[key]?.[1]||key;return i;}
 async function hub(seat){return auth(async()=>{
  const x=await api({op:'index'}),n=pane('Living World',seat?roster(seat).name+' · research activity':'Research activity','activity');
  const m=x.mandate,enabled=m&&m.cases>0&&m.until>Date.now();
  n.append(line(enabled?(m.originate?'Rachel can propose a sourced topic. ':'Waiting for an eligible open assignment. ')+m.cases+' case(s) left through '+when(m.until)+'.':m?.cases===0?'The authorized cases have been allocated. Follow their progress below or authorize another case.':'Agent-led research is paused. Enable it to let colleagues choose their own topics and speak with each other.'),row(btn(enabled?'Manage agent-led research':'Enable agent-led research',authorize,true),btn('Start a research table',()=>setup(ResearchTables.find(t=>t.room==='cafe')||ResearchTables[0],seat)), btn(x.dnd?'Turn off Do Not Disturb':'Do Not Disturb',async()=>{await api({op:'dnd',enabled:!x.dnd});await hub();})));
  const groups=new Map();for(const a of x.notices.filter(a=>!a.resolved&&(!seat||a.seat===seat))){const key=a.seat+'/'+(a.caseId||a.type);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(a);}
  n.append(title('Agent notifications'));if(!groups.size)n.append(line('There are no outstanding notices.'));
  for(const ns of groups.values()){for(const a of ns){const b=btn('',()=>noticePanel(a.id));b.classList.add('case-index-row');b.append(icon(a.type),el('strong','',roster(a.seat).name),el('span','',a.restricted?'Private Officer notice':a.summary.slice(0,125)),el('small','',a.defer>Date.now()?'Until '+when(a.defer):a.nextSession===session?'Next visit':a.read?'Read':'New'));n.append(b);}}
  const cases=x.cases.filter(c=>!seat||c.people.includes(seat));n.append(title('Conversations & tables'));if(!cases.length)n.append(line(seat?'This colleague has no research conversation yet. Start a table together above.':'No conversations yet. Enable agent-led research or invite colleagues to a table.'));
  for(const c of cases){const b=btn('',()=>openCase(c.id,false,!c.table));b.classList.add('case-index-row');b.append(portrait(c.people[0]),el('span','',c.topic),el('small','',status(c.state)));n.append(b);if(c.error||c.ended&&c.outcome)n.append(line(c.error||c.outcome));if(!c.ended)n.append(btn('Join conversation',()=>openCase(c.id,true,true)));}
  n.append(title('Research tables'));for(const t of ResearchTables)n.append(btn(t.name,()=>table(t.id)));if(seat)n.append(btn('View all research activity',()=>hub()));else n.append(btn('Refresh activity',()=>hub()));
 });}
 function transcript(n,c){const atEnd=n.scrollHeight-n.scrollTop-n.clientHeight<35,prev=n.scrollTop;n.replaceChildren();
  if(!c.messages.length)n.append(line(c.state==='assembling'?'Colleagues are walking to the table.':'Waiting for the first published contribution.'));
  for(const m of c.messages){const item=el('article','case-message'),body=el('div');if(m.author!=='Owner')item.append(portrait(m.author));else item.append(el('span','case-owner','Y'));
   const head=el('header');head.append(el('b','',roster(m.author).name),el('time','',new Date(m.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})));body.append(head,el('p','',m.text),el('small','',m.kind));item.append(body);n.append(item);}n.scrollTop=atEnd?n.scrollHeight:prev;
 }
 function reportRow(r){const a=el('article','case-report');a.append(portrait(r.seat));const b=el('div');b.append(el('strong','',roster(r.seat).name),el('small','',roleLabel(r.seat)+' · '+r.stage),el('p','',r.text));a.append(b);return a;}
 function roleLabel(id){return roster(id).role;}
 function card(head){const c=el('section','research-card');c.append(title(head));return c;}
 function renderBrief(n,c){n.replaceChildren(title('Research brief'),el('h4','',c.topic),el('p','',c.objective));const dl=el('dl');for(const [k,v] of [['Case',c.id],['Participants',c.people.map(id=>roster(id).name).join(', ')],['Deadline',when(c.deadline)],['Status',status(c.state)],['Local turns',c.used+' / '+c.budget]]){dl.append(el('dt','',k),el('dd','',v));}n.append(dl);
  if(c.error)n.append(el('p','case-warning',c.error));n.append(el('h4','','Key questions'));for(const q of c.questions)n.append(el('p','',q));}
 function compose(d,c){const form=el('form','case-composer'),input=el('textarea'),target=select([['','Relevant participant'],...c.people.map(p=>[p,roster(p).name])]);
  input.rows=2;input.placeholder='Message the research group…';input.setAttribute('aria-label','Message the research group');target.setAttribute('aria-label','Address a participant');const send=el('button','case-primary','Send ↗');send.type='submit';form.append(target,input,send);
  form.onsubmit=async e=>{e.preventDefault();if(!input.value.trim())return;send.disabled=true;try{await api({op:'message',id:c.id,text:input.value,seat:target.value,request:crypto.randomUUID()});input.value='';await updateCase();}catch(e){error(e);}finally{send.disabled=false;}};d.append(form);
 }
 async function openCase(id,join=false,thread=false,tab='Research session'){return auth(async()=>{
  const c=await api({op:join?'join':'observe',id}),n=pane(thread?'Case conversation':(ResearchTables.find(t=>t.id===c.table)?.name||'Research Room'),thread?c.people.map(p=>roster(p).name).join(' ↔ '):'Shared research table',thread?'conversation':'workspace');
  $('resume-research').hidden=true;active={id,join,thread,tab,n,c};scene.focusTable(!thread&&ResearchTables.find(t=>t.id===c.table));build();});}
 function build(){const v=active;if(!v)return;const {n,c,thread}=v;n.replaceChildren();v.log=v.brief=v.opinions=v.sub=v.foot=v.chart=null;
  if(thread){n.append(title(c.topic),el('p','case-sub',c.reason+' · '+c.id+' · '+status(c.state)));v.log=el('div','case-log case-conversation-log');n.append(v.log);transcript(v.log,c);
   if(v.join&&!c.ended)compose(n,c);else if(!c.ended)n.append(btn('Join conversation',()=>openCase(c.id,true,true)));if(c.table)n.append(btn('Open research table',()=>openCase(c.id,v.join)));return;}
  const tabs=el('nav','research-tabs');tabs.setAttribute('aria-label','Research table sections');
  for(const label of ['Research session','Evidence','Documents','Tasks','Summary']){const b=btn(label,()=>{v.tab=label;build();});b.setAttribute('aria-pressed',String(label===v.tab));tabs.append(b);}n.append(tabs);
  if(v.tab==='Research session'){
   const grid=el('div','case-workspace'),chartBox=card('Market chart'),m=marketField(c.symbol);
   const change=btn('Apply',async()=>{const symbol=m.value();await api({op:'market',id:c.id,symbol,range:c.range||'1M'});await updateCase();});change.disabled=c.ended||!v.join;
   chartBox.append(row(m.wrap,change));const f=el('iframe','case-chart');f.title='Shared interactive market chart';v.chart=f;chartBox.append(f);loadChart(v);
   const brief=card('Research brief');renderBrief(brief,c);v.brief=brief;
   const discussion=card('Group discussion');discussion.classList.add('case-discussion');v.log=el('div','case-log');discussion.append(v.log);transcript(v.log,c);
   if(v.join&&!c.ended)compose(discussion,c);else if(!c.ended)discussion.append(btn('Join research session',()=>openCase(c.id,true)));
   v.opinions=card('Agent analysis & opinions');v.opinions.classList.add('case-opinions');opinions(v.opinions,c);grid.append(chartBox,brief,discussion,v.opinions);n.append(grid);
  }else{v.sub=el('section','case-subtab');n.append(v.sub);subtab(v);}
  const foot=el('div','case-controls');v.foot=foot;n.append(foot);controls(v);
 }
 function loadChart(v){const c=v.c,src='/world/research-chart.html?'+new URLSearchParams({symbol:c.symbol||'',range:c.range||'1M',case:c.id});if(v.chart?.getAttribute('src')!==src)v.chart.src=src;}
 function opinions(n,c){n.replaceChildren(title('Agent analysis & opinions'));for(const id of c.people){const r=c.reports.find(t=>t.seat===id&&['independent findings','independent supplement'].includes(t.stage));if(r)n.append(reportRow(r));else{const d=el('div','case-report');d.append(portrait(id),el('span','',roster(id).name+' · '+roleLabel(id)+' · Awaiting independent findings'));n.append(d);}}}
 function sourceRow(e){const n=card(e.provider||e.kind);n.append(el('small','',e.id+' · '+e.kind+' · '+when(e.retrievedAt)),el('p','',e.text));if(/^https:\/\//i.test(e.url||'')){const link=el('a','','Open source ↗');link.href=e.url;link.rel='noopener noreferrer';link.target='_blank';n.append(link);}return n;}
 function subtab(v){const {c,sub:n,tab}=v;n.replaceChildren();if(tab==='Evidence'){if(!c.evidence.length)n.append(line('Source retrieval has not returned any observations yet.'));for(const e of c.evidence)n.append(sourceRow(e));}
  if(tab==='Documents'){if(!c.reports.length)n.append(line('Completed research contributions will appear here.'));for(const r of c.reports)n.append(reportRow(r));}
  if(tab==='Tasks'){if(!c.tasks.length)n.append(line('Use Assign task to register a follow-up with a named colleague.'));for(const t of c.tasks)n.append(cardText(t.title,roster(t.seat).name+' · '+t.state+' · '+t.id));}
  if(tab==='Summary'){const r=c.reports.find(t=>t.stage==='consolidated findings');n.append(cardText('Consolidated findings',r?.text||c.error||'Awaiting the consolidated report.'));
   for(const t of c.reports.filter(t=>['cross-examination','reply and revision'].includes(t.stage)))n.append(reportRow(t));
   n.append(cardText('Outstanding questions',c.questions.join('\n')),cardText('Institutional record',c.report?.approved?'Owner-validated in institutional memory':c.report?.state==='review'?'Ready for Owner validation':'Research in progress'));
   n.append(btn(c.officerAccess?'Revoke Officer inspection':'Allow Officer Hale to inspect this case',async()=>{await api({op:'officer-access',id:c.id,enabled:!c.officerAccess});await updateCase();}));
   if(c.referral)n.append(cardText('Hourly Meeting Room referral',c.referral.id+(c.referral.meeting?' · '+c.referral.meeting:' · Awaiting meeting authorization')));}}
 function cardText(head,text){const n=card(head);n.append(el('p','',text));return n;}
 function controls(v){const {c,foot}=v;foot.replaceChildren();
  if(v.join&&!c.ended){foot.append(btn('Add agent',()=>form('add')),btn('Assign task',()=>form('assign')),btn('Set deadline',()=>form('deadline')),btn('End session',()=>form('end')));}
  if(c.report?.state==='review'){if(v.join&&!c.report.approved)foot.append(btn('Validate for memory',()=>form('approve')));foot.append(btn(c.referral?'View meeting referral':'Submit findings to Hourly Meeting Room',async()=>{await api({op:'refer',id:c.id});await openCase(c.id,v.join,false,'Summary');},true));}
 }
 function form(op){const {c,join}=active,n=pane('Research case',({add:'Add agent',assign:'Assign task',deadline:'Set deadline',end:'End session',approve:'Validate for institutional memory'})[op],'setup');
  const body={op,id:c.id,request:crypto.randomUUID()};let get=()=>({});
  if(op==='add'||op==='assign'){const candidates=op==='assign'?c.people.map(roster):state().seats.filter(a=>!c.people.includes(a.id)&&!['hale','grey','meridian','circuit'].includes(a.id));const opts=select(candidates.map(a=>[a.id,a.name]));n.append(field('Colleague',opts));const task=el('textarea');if(op==='assign')n.append(field('Research assignment',task));get=()=>({seat:opts.value,title:task.value});}
  if(op==='deadline'){const d=el('input');d.type='datetime-local';n.append(field('Deadline',d));get=()=>({deadline:d.value?new Date(d.value).toISOString():null});}
  if(op==='end')n.append(line('Close new discussion and work on this case. Its contributions and sources remain readable.'));
  if(op==='approve')n.append(line('Confirm that you have reviewed the consolidated report, its sources and the disagreements.'));
  n.append(row(btn('Cancel',()=>openCase(c.id,join)),btn('Confirm',async()=>{await api({...body,...get(),confirm:true});await openCase(c.id,join);},true)));}
 async function updateCase(){const v=active;if(!v||!dialog().startsWith('case-')||!$('panel').open||detailPending)return;detailPending=true;try{const c=await api({op:'observe',id:v.id});if(v!==active)return;
  if(JSON.stringify(v.c)===JSON.stringify(c))return;const previous=v.c;v.c=c;if(v.log)transcript(v.log,c);if(v.brief)renderBrief(v.brief,c);if(v.opinions)opinions(v.opinions,c);if(v.chart)loadChart(v);if(v.sub)subtab(v);if(v.foot)controls(v);if(previous.ended!==c.ended)build();
 }finally{detailPending=false;}}
 window.addEventListener('message',e=>{if(e.origin!==location.origin||!active?.chart||e.source!==active.chart.contentWindow||e.data?.type!=='gd112-range'||active.c.ended||!active.join)return;api({op:'market',id:active.id,symbol:active.c.symbol,range:e.data.range}).then(updateCase).catch(error);});
 async function noticePanel(id){const n=(await api({op:'index'})).notices.find(n=>n.id===id);if(!n)return;const p=pane(roster(n.seat).name,types[n.type]?.[1]||'Notification','notice');p.append(icon(n.type),line(n.summary));for(const [label,fn] of noticeItems(id))p.append(btn(label,fn));}
 async function openNotice(id){const {notice:n,source}=await api({op:'review',id});if(n.restricted)return hale();if(source?.id&&source.people)return openCase(source.id,false,false,'Summary');
  const p=pane(roster(n.seat).name,'Review findings','notice');p.append(cardText(types[n.type]?.[1]||n.type,n.summary),line(n.origin));for(const e of source?.evidence||[])p.append(sourceRow(e));for(const r of source?.reports||[])p.append(reportRow(r));if(source?.task)p.append(cardText('Linked assignment',source.task.question));}
 async function discuss(id){const {notice:n,source}=await api({op:'discuss',id});if(n.restricted)return hale();const context=[n.origin,n.caseId,n.summary,source?.reports?.at(-1)?.text,...(source?.evidence||[]).map(e=>e.id+' '+e.url)].filter(Boolean).join('\n');close();await social.discuss(n.seat,context);}
 async function remind(id){const p=pane('Notification','Remind me later','notice'),idx=await api({op:'index'}),n=idx.notices.find(x=>x.id===id);
  for(const [value,label] of [['15m','In 15 minutes'],['1h','In 1 hour'],['next','On my next visit']])p.append(btn(label,async()=>{await api({op:'snooze',id,when:value,session});close();notify('Reminder saved.');}));
  if(n&&!n.restricted&&n.priority<5)p.append(btn('Dismiss',async()=>{await api({op:'dismiss',id});close();}));}
 function apply(x){if(!authed||!feed)return;for(const a of x.seats){const s=feed.actors[a.id];if(s&&!a.attendance&&!a.worldAuthority)Object.assign(a,s);}}
 async function refresh(x){if(polling||document.hidden||!x.player.created||Date.now()-lastPoll<1600)return;polling=true;lastPoll=Date.now();try{
  if(!authed||Date.now()-authCheck>60000){if(Date.now()-authCheck<8000&&!authed)return;authCheck=Date.now();authed=(await(await fetch('/api/governance/gd8/session')).json()).unlocked;if(!authed){feed=null;signals.replaceChildren();marks.clear();$('finding-arrival').hidden=true;return;}}
  const busy=x.meeting.running?'meeting':/chess|arcade|cup|pool|memory/.test(dialog())?'recreation':social.busy()?'private':'available';
  feed=await api({op:'heartbeat',session,activity:busy});const view={...x,seats:x.seats.map(a=>({...a}))};apply(view);scene.apply(view);
  const requested=new URLSearchParams(location.search).get('case');if(requested&&!spoken.has('url-case')){spoken.add('url-case');void openCase(requested,false).catch(error);}
  showArrival(view,busy);const number=feed.notices.filter(n=>!n.read).length;$('case-count').hidden=!number;$('case-count').textContent=number;
  for(const [id,a] of Object.entries(feed.actors)){if(a.bubble&&!spoken.has(a.bubble.id)&&scene.project(id)){spoken.add(a.bubble.id);const text=a.bubble.text;social.bubble(id,text.length>175?text.slice(0,172)+'…':text);}
   if(a.marker&&!marks.has(id)){const b=el('div','research-marker');marks.set(id,b);signals.append(b);}const b=marks.get(id);if(b){b.dataset.kind=a.marker||'';b.textContent=types[a.marker]?.[0]||'';}}
  for(const [id,b] of marks)if(!feed.actors[id]?.marker){b.remove();marks.delete(id);}
  if(active&&$('panel').open&&Date.now()-lastRead>2000){lastRead=Date.now();await updateCase();}
 }catch(e){activity.title=e.message;}finally{polling=false;}}
 function paint(){if(!document.hidden)for(const [id,n] of marks){const p=scene.project(id);n.hidden=!p||p.x<10||p.y<0||p.x>signals.clientWidth||p.y>signals.clientHeight;if(!n.hidden){n.style.left=(p.x+24)+'px';n.style.top=(p.y+12)+'px';}}}
 let displayedArrival=null;
 function showArrival(view,busy){
  const box=$('finding-arrival'),eligible=busy==='available'&&!feed.dnd&&!$('panel').open;
  const actor=eligible&&Object.values(feed.actors).find(a=>a.noticeId&&a.done&&a.room===view.player.pos.room&&Math.hypot(a.x-view.player.pos.x,a.y-view.player.pos.y)<85);
  const notice=actor&&feed.notices.find(n=>n.id===actor.noticeId&&!n.read);
  box.hidden=!notice;if(!notice){displayedArrival=null;return;}
  if(displayedArrival===notice.id)return;displayedArrival=notice.id;
  box.replaceChildren(el('small','','AT YOUR SIDE'),el('strong','',roster(notice.seat).name+' · '+(types[notice.type]?.[1]||'Finding')),el('p','',notice.summary));
  const controls=row();for(const [name,fn] of noticeItems(notice.id))controls.append(btn(name,fn));box.append(controls);
 }
 let minimized=null;
 $('minimize-case').onclick=()=>{if(!active)return;minimized={id:active.id,join:active.join,tab:active.tab};close();$('resume-research').hidden=false;};
 $('resume-research').onclick=()=>{if(minimized)openCase(minimized.id,minimized.join,false,minimized.tab).catch(error);};
 $('panel').addEventListener('close',()=>{scene.focusTable(null);$('minimize-case').hidden=true;});
 setInterval(paint,100);$('research-activity').onclick=activity.onclick=()=>hub().catch(error);
 return {apply,refresh,context,interact,table,hub,profile};
};
