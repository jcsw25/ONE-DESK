'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const create = (tag, className = '', value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined && value !== null) node.textContent = String(value);
    return node;
  };
  const add = (parent, tag, className, value) => {const node = create(tag,className,value);parent.append(node);return node;};
  const humanStatus = text => String(text || '').replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());
  const local = at => at ? new Date(at).toLocaleString('en-AU',{dateStyle:'medium',timeStyle:'short'}) : 'Not recorded';
  let token = '', loading = false, poll = null, last = null;
  const badge = status => {
    if (['Ready for Owner','operational','available','verified','active'].includes(status)) return 'st-badge';
    if (['under_investigation','under_review','unavailable','stale','degraded','Under debate'].includes(status)) return 'st-badge st-warn';
    if (['failed','critical'].includes(status)) return 'st-badge st-danger';
    return 'st-badge st-neutral';
  };
  function show(view) {
    const security = view === 'security';
    $('securityView').hidden = !security;
    $('missionView').hidden = security;
    $('securityTab').setAttribute('aria-pressed', String(security));
    $('missionNav').classList.toggle('st-active', !security);
    $('securityNav').classList.toggle('st-active', security);
    if (security) $('missionNav').removeAttribute('aria-current'); else $('missionNav').setAttribute('aria-current','page');
    if (security) document.title = 'Luna Desk · Security'; else document.title = 'Luna Desk · Mission Control';
  }
  function setView(view) {
    if (view === 'security') location.hash = 'security'; else history.replaceState(null,'',location.pathname);
    show(view);
  }
  $('securityTab').addEventListener('click',()=>setView('security'));
  $('securityNav').addEventListener('click',()=>setView('security'));
  $('backToMission').addEventListener('click',()=>setView('mission'));
  window.addEventListener('hashchange',()=>show(location.hash==='#security'?'security':'mission'));
  show(location.hash==='#security'?'security':'mission');
  function renderSystem(data) {
    const status = data.systemStatus || 'unknown';
    $('systemStatus').dataset.status = status;
    $('systemText').textContent = ({operational:'System operational', degraded:'System degraded', critical:'System integrity alert', unknown:'System state unknown'})[status] || 'System state unknown';
    $('lastUpdated').textContent = 'Synced ' + local(data.generatedAt);
  }
  function renderMetrics(d) {
    $('agentCount').textContent = d.health.models === 'connected' ? `${d.agents.filter(a=>!['unavailable','disconnected','disabled'].includes(a.status)).length} / ${d.agents.length}` : `— / ${d.agents.length}`;
    $('agentNote').textContent = d.health.models === 'connected' ? `${d.agents.filter(a=>a.status==='active').length} on recorded active work` : 'Local model unavailable; presence unconfirmed';
    $('taskCount').textContent = d.tasks.active;
    $('taskNote').textContent = `${d.tasks.queued} queued · ${d.tasks.blocked} blocked`;
    $('recommendationCount').textContent = d.decisions.cards.length;
    $('recommendationNote').textContent = d.decisions.pending + ' ready for Owner';
    $('debateCount').textContent = d.decisions.underDebate;
    $('debateNote').textContent = d.decisions.underDebate === 1 ? '1 open research debate' : d.decisions.underDebate + ' open research debates';
    $('decisionCount').textContent = d.decisions.pending;
    $('decisionNote').textContent = `${d.decisions.underDebate} under debate · ${d.decisions.outcomes.evaluated ?? '—'} evaluated`;
    $('sourceCount').textContent = `${d.health.sourcesAvailable} / ${d.health.sourcesEnabled}`;
    $('sourceNote').textContent = d.health.pipeline === 'enabled' ? 'Available / enabled feeds' : 'Data pipeline paused';
  }
  function renderRecommendations(d) {
    const host=$('recommendations');host.replaceChildren();
    if(!d.decisions.cards.length){const box=add(host,'div','st-empty-decision');add(box,'div','st-empty-sigil','◈');add(box,'strong','','No saved recommendations');add(box,'p','','Once the Council saves a source-backed investment thesis, it will appear here with evidence, dissent and risk.');const link=add(box,'a','st-text-link','Open Investment Workbench ↗');link.href='/investments.html';return;}
    for(const c of d.decisions.cards.slice(0,4)) {
      const card=add(host,'article','st-rec-card');const top=add(card,'div','st-rec-top');
      const title=add(top,'div');add(title,'small','',`${c.asset} · ${c.horizonDays ?? '—'} day horizon`);add(title,'h3','',`${c.action.toUpperCase()} / ${c.asset}`);
      add(top,'span',badge(c.status),c.status);
      add(card,'p','st-rec-thesis',c.thesis || 'Thesis not recorded.');
      const row=add(card,'div','st-rec-data');
      const confidence=add(row,'div');add(confidence,'small','', 'SUBJECTIVE CONFIDENCE');add(confidence,'strong','',c.confidence == null ? 'Unknown' : `${c.confidence}%`);
      const evidence=add(row,'div');add(evidence,'small','', 'LINKED EVIDENCE ITEMS');add(evidence,'strong','',c.evidenceCount);
      if(c.risks.length) add(card,'p','st-rec-risks','Risk: '+c.risks.join(' · ')); else add(card,'p','st-rec-risks','No risk statement recorded — verify before relying on this recommendation.');
      if(c.supporters?.length || c.dissenters?.length){
        add(card,'p','st-rec-meta','Supporting: '+(c.supporters?.join(', ') || 'not recorded')+'  ·  Dissenting: '+(c.dissenters?.join(', ') || 'not recorded'));
      }
      if(c.blockers?.length)add(card,'p','st-rec-risks','Research blockers: '+c.blockers.join(' · '));
      if(c.evidence?.length){const ev=add(card,'div','st-evidence-links');
        for(const e of c.evidence){if(/^data-[a-f0-9]{64}$/.test(e.sourceId)){
          const link=add(ev,'a','',e.name+' ↗');link.href='/api/pipeline/evidence/'+encodeURIComponent(e.sourceId);
          link.target='_blank';link.rel='noopener noreferrer';
        }else add(ev,'span','',e.name+' · provenance detail in Investment workbench');}
      }
    }
  }
  function renderPipeline(d) {
    const host=$('decisionPipeline');host.replaceChildren();
    const cards=d.decisions.cards;
    const stages=[['Draft',c=>c.status==='Draft'],['Under debate',c=>c.status==='Under debate'],['Research required',c=>c.status==='Research required'],['Ready for Owner',c=>c.status==='Ready for Owner'],['Decided',c=>['Approved','Rejected'].includes(c.status)]];
    for(const [label,match] of stages){const n=cards.filter(match).length;const item=add(host,'div','st-step');add(item,'strong','',n);add(item,'span','',label);}
    $('caseSummary').textContent = `${cards.length} visible recommendations`;
  }
  function renderEvidence(d) {
    const total=d.decisions.cards.length;
    const withEvidence=d.decisions.cards.filter(c=>c.evidenceCount>0).length;
    const coverage=total ? Math.round(withEvidence/total*100) : null;
    $('withEvidence').textContent=total ? withEvidence : '—';
    $('withoutEvidence').textContent=total ? total-withEvidence : '—';
    $('evidenceValue').textContent=coverage===null ? '—' : coverage+'%';
    const angle=coverage===null ? 0 : coverage*3.6;
    $('evidenceGauge').style.background=`conic-gradient(#9274ff 0deg, #ad86ff ${angle}deg, #30304b ${angle}deg 360deg)`;
    $('evidenceGauge').setAttribute('aria-label',coverage===null?'No saved decisions to measure evidence coverage':coverage+' percent of visible saved recommendations have at least one linked evidence item');
  }
  function renderOutcomes(d) {
    const {evaluated,pending}=d.decisions.outcomes;
    $('evaluatedCount').textContent=Number.isInteger(evaluated)?evaluated:'—';
    $('pendingEvalCount').textContent=Number.isInteger(pending)?pending:'—';
    const total=Number.isInteger(evaluated)&&Number.isInteger(pending)?evaluated+pending:0;
    const coverage=total>0?Math.round(evaluated/total*100):null;
    $('outcomeProgress').style.width=coverage===null?'0%':coverage+'%';
    $('outcomeCaption').textContent=coverage===null?'No comparable evaluated outcomes recorded. No fabricated performance graph is shown.':coverage+'% of recorded outcome observations evaluated. This measures review coverage, not investment returns.';
  }
  function renderConnections(d){
    const host=$('lunaSystemConnections');if(!host)return;host.replaceChildren();
    const sources=d.sources||[];
    const enabled=sources.filter(s=>s.status!=='disabled');
    const failed=enabled.filter(s=>s.status!=='available');
    const model=d.health.models==='connected';
    const rows=[
      {name:'AI / Ollama',ok:model,state:model?'Connected':'Needs attention',
        detail:model?'Runtime reports model available; use Test model reply to prove inference.':'No model connection established.',
        fix:'Start Ollama; run SET_AGENT_MODEL.bat and RUN_FIRST_LAUNCH_CHECK.bat',href:'/desk.html'},
      {name:'Data scheduler',ok:d.health.pipeline==='enabled',state:d.health.pipeline==='enabled'?'Enabled':'Paused',
        detail:d.health.pipeline==='enabled'?'Scheduler enabled; individual sources below may still fail.':'No scheduled refresh is currently enabled.',
        fix:'Check the terminal, LIVE launcher and Data Sources configuration',href:'/pipeline.html'},
      {name:'Market & research sources',ok:enabled.length>0&&!failed.length,state:enabled.length?`${enabled.length-failed.length}/${enabled.length} available`:'Not configured',
        detail:failed.length?failed.slice(0,3).map(s=>s.id+' · '+s.status).join(' · '):'No failing enabled sources reported.',
        fix:'Open Data Sources to review latest errors and observation times',href:'/pipeline.html'},
      {name:'Signed governance ledger',ok:d.health.ledger==='verified',state:humanStatus(d.health.ledger),
        detail:d.health.ledger==='failed'?'Integrity verification failed. Do not rely on saved activity.':'Ledger verification state is distinct from Officer Hale monitoring.',
        fix:'Review the Owner security history and preserved signed ledger; do not delete it',href:'/mission-control.html#security'},
      {name:'Officer Hale',ok:false,neutral:true,state:'Verify separately',
        detail:'Independent service is not authenticated through the main app. Check Security for his heartbeat.',
        fix:'Start START_OFFICER_HALE.bat and connect using the separate Officer token',href:'/mission-control.html#security'},
    ];
    for(const row of rows){
      const item=add(host,'div','st-connect-row');item.dataset.state=row.neutral?'unknown':row.ok?'ok':'bad';
      add(item,'span','st-connect-icon',row.neutral?'?':row.ok?'✓':'!');
      const content=add(item,'div');const label=add(content,'strong','',row.name+' · '+row.state);add(content,'p','',row.detail);
      if(!row.ok){add(content,'small','',row.fix);const link=add(content,'a','st-text-link','Review / fix ↗');link.href=row.href;}
    }
  }
  function renderAgents(d, conduct) {
    const host=$('agentGrid');host.replaceChildren();
    const statuses=conduct?.agents || {};
    for(const a of d.agents) {
      const card=add(host,'article','st-agent');const top=add(card,'div','st-agent-top');
      const holder=add(top,'span','st-agent-avatar-holder');
      add(holder,'span','st-agent-avatar',a.name.slice(0,2).toUpperCase());
      const live=a.presence||{state:'error',reason:'Live status unavailable'};
      const lamp=add(holder,'i','st-presence-light');lamp.dataset.state=live.state;
      lamp.title=a.name+' · '+humanStatus(live.state)+' · '+live.reason;
      holder.setAttribute('role','img');holder.setAttribute('aria-label',lamp.title);
      const heading=add(top,'div');
      const link=add(heading,'a','st-agent-deeplink',a.name+' ↗');
      link.href='/desk.html?agent='+encodeURIComponent(a.name);
      link.setAttribute('aria-label','Open '+a.name+' specialist profile');
      add(heading,'div','st-agent-role',a.role);
      const status=add(card,'div','st-agent-status');status.dataset.state=live.state;
      add(status,'i');add(status,'span','',humanStatus(live.state));
      add(card,'p','st-agent-task',live.reason+' · '+(live.taskTitle||'No primary task recorded.')+(live.fix?' · Action: '+live.fix:''));
      if(a.blocker)add(card,'p','st-agent-task','Blocked: '+a.blocker);
      card.title = [a.name,a.role,humanStatus(live.state),live.reason,live.fix?'Fix: '+live.fix:'',live.taskTitle||'No active assignment'].filter(Boolean).join(' · ');
      const conductStatus=statuses[a.name]?.status;
      if(conductStatus && conductStatus !== 'good_standing') add(card,'p','st-agent-task','Conduct: '+humanStatus(conductStatus)+' · no offence implied by an open review');
    }
  }
  function empty(host,message){host.replaceChildren();add(host,'p','st-empty',message);}
  function listRow(host,{icon,title,detail,at,url,isAlert=false}) {
    const item=add(host,'div','st-list-item');add(item,'span','st-list-icon'+(isAlert?' st-alert':''),icon);
    const content=add(item,'div');add(content,'strong','',title);if(detail)add(content,'p','',detail);
    if(url){const a=add(content,'a','', isAlert ? 'Review issue ↗' : 'Open source ↗');a.href=url;}
    if(at){const time=add(item,'time','',local(at));time.dateTime=new Date(at).toISOString();}
  }
  function renderSources(d){
    const host=$('sources');host.replaceChildren();
    if(!d.sources.length){empty(host,'No configured data source records available.');return;}
    const order=s=>s.status==='available'?1:s.status==='disabled'?2:0;
    for(const s of [...d.sources].sort((a,b)=>order(a)-order(b)).slice(0,4)){
      const dest=/^data-[a-f0-9]{64}$/.test(s.evidenceId)?'/api/pipeline/evidence/'+encodeURIComponent(s.evidenceId):'/pipeline.html';
      listRow(host,{icon:s.status==='available'?'✓':'!',title:`${s.id} · ${humanStatus(s.status)}`,detail:s.error || `${s.asset||'Source'} · Last observation: ${local(s.observedAt)}`,url:dest});
    }
  }
  function renderAlerts(d, conduct) {
    const issues=[...d.alerts];
    if (conduct?.counts?.open) issues.unshift({kind:'conduct',label:`${conduct.counts.open} open conduct review(s); allegations are not findings`,href:'/mission-control.html#security'});
    $('alertCount').textContent=issues.length;
    const host=$('alerts');host.replaceChildren();
    if(!issues.length){empty(host,'No current alerts in the connected data sources. This does not establish that all systems have been audited.');return;}
    for(const alert of issues.slice(0,4))listRow(host,{icon:'!',title:humanStatus(alert.kind),detail:alert.label,url:alert.href,isAlert:true});
    if(issues.length>4)add(host,'p','st-footnote',`Showing 4 of ${issues.length} alerts. Open Data Sources for the full feed state.`);
  }
  function renderActivity(d){
    const host=$('activity');host.replaceChildren();
    if(!d.activity.length){empty(host,'No recorded board messages in the current session.');return;}
    for(const message of d.activity.slice(0,4))listRow(host,{icon:'◉',title:message.agent+' · '+(message.topic||'Board'),detail:message.text,at:message.at});
  }
  function renderGovernance(d,conduct) {
    $('ledgerStatus').textContent = 'Ledger: '+humanStatus(d.health.ledger);
    const host=$('governanceSummary');host.replaceChildren();
    if(!conduct){empty(host,'Conduct details unavailable. Sign-in must succeed before private cases can be displayed.');return;}
    const metrics=[['Open matters',conduct.counts?.open],['Ruled findings',conduct.counts?.ruled],['Review flags',conduct.counts?.flags],['No-finding closures',conduct.counts?.noFinding]];
    for(const [label,value] of metrics){const card=add(host,'div');add(card,'strong','',Number.isInteger(value)?value:'—');add(card,'span','',label);}
  }
  function renderSecurity(d) {
    // Stage 6 will replace this with a separately authenticated Officer service.
    $('officerState').textContent = d.security?.state === 'not_deployed' ? 'NOT DEPLOYED' : 'UNVERIFIED';
    $('officerDescription').textContent = d.security?.state === 'not_deployed' ?
      'Officer Hale has no independent monitoring process deployed. No surveillance activity, heartbeat or investigations are claimed.' :
      'Officer state could not be independently verified. Chat and operations remain locked.';
    $('haleHeartbeat').textContent = 'Not available';
    $('haleInvestigations').textContent = 'Unavailable';
    $('haleChecks').textContent = 'Unavailable';
  }
  function render(d,conduct) {
    last=d;renderSystem(d);renderMetrics(d);renderRecommendations(d);renderPipeline(d);renderEvidence(d);renderOutcomes(d);
    renderAgents(d,conduct);renderConnections(d);renderAlerts(d,conduct);renderSources(d);renderActivity(d);renderGovernance(d,conduct);
  }
  async function fetchOwner(url){
    const response=await fetch(url,{headers:{Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(response.status===401||response.status===403)throw Object.assign(new Error('Owner access rejected. Check your local token.'),{authFailed:true});
    if(!response.ok)throw Error('Service HTTP '+response.status);
    return response.json();
  }
  let handoffsLoaded=false;
  async function loadResearchHandoffs(){
    if(handoffsLoaded)return;
    const status=$('researchHandoffsStatus');
    const host=$('researchHandoffsStages');
    try{
      const record=await fetchOwner('/api/governance/research-handoffs');
      handoffsLoaded=window.LunaResearchHandoffs.render(record);
    }catch(error){
      if(error.authFailed)throw error;
      status.textContent='Imported record unavailable';
      host.replaceChildren();add(host,'p','st-empty','The read-only research record could not be loaded. No results are being inferred.');
    }
  }
  async function refresh(){
    if(!token||loading)return;loading=true;$('refreshBtn').disabled=true;
    try {
      const state=await fetchOwner('/api/governance/mission-control');
      let conduct=null;
      try{conduct=await fetchOwner('/api/governance/cases');}catch(e){if(e.authFailed)throw e;}
      render(state,conduct);
      await loadResearchHandoffs();
      $('dashboard').hidden=false;$('authPanel').hidden=true;
      $('authError').textContent='';
    }catch(error){
      $('systemStatus').dataset.status='unknown';$('systemText').textContent='Connection unavailable';
      for(const light of document.querySelectorAll('.st-presence-light')){light.dataset.state='error';light.title='Status stale: backend connection lost';}
      const connections=$('lunaSystemConnections');if(connections)empty(connections,'Owner API disconnected — status cannot be verified. Reconnect the local backend and retry.');
      if(error.authFailed){token='';handoffsLoaded=false;$('dashboard').hidden=true;$('authPanel').hidden=false;clearInterval(poll);poll=null;}
      const detail = error instanceof TypeError && /fetch/i.test(error.message) ? 'Local API connection failed. Use http://127.0.0.1:3020/mission-control.html in the same browser as your running Luna Desk server.' : error.message;
      $('authError').textContent='Unable to load Owner dashboard: '+detail;
      if(last&&!error.authFailed)$('lastUpdated').textContent='Disconnected — last update '+local(last.generatedAt);
    }finally{$('refreshBtn').disabled=!token;loading=false;}
  }
  $('authForm').addEventListener('submit',event=>{
    event.preventDefault();handoffsLoaded=false;token=$('ownerToken').value.trim();$('ownerToken').value='';
    refresh();if(poll)clearInterval(poll);poll=setInterval(refresh,10000);
  });
  $('refreshBtn').addEventListener('click',refresh);
})();
