'use strict';
(() => {
 // Both world clients provide their own controls and display verbatim player and agent speech.
 if(document.body.matches('.guest-page')||document.getElementById('cast-rail'))return;
 const guides=[
 ['view-world','Open Research activity and enable agent-led research so Rachel can choose a topic and a colleague.|Right-click a character or open ⋯ beside their name to start a table or join an active conversation.|When a colleague approaches, choose Review findings. You can also find the report under Agent notifications.'],
 ['command|mission-control','Read Requires your attention or the priority inbox for outstanding work.|Open an assignment to see its evidence and current stage.|Use the workspace links to continue the assignment.'],
 ['view-research','For a new question, open the Meeting Room. Enter a company, market or industry and the decision you want the board to consider.|For an ongoing case, open the Living Research Room to inspect the evidence and assigned desks.|For a preset agenda or a paper proposal, expand the form below. The meeting journal and audit details show what actually ran.'],
 ['watchlist','Start with the opportunity queue and select a lead.|Read Rachel’s and the CEO’s assessments, scores and evidence.|Check whether both approved it and whether one of the three active research places is available.'],
 ['view-room|research-room','Choose an existing case or use the intake form to submit a research question.|Open the case to see its assigned research desks and supporting evidence.|Read each desk’s progress and the case review before deciding on a follow-up.'],
 ['agents|messaging','Choose a specialist for a private chat, or select Team chat for a group discussion.|Type your question in the message box. Sending requires a connected Hermes gateway.|Read the reply and check any source links or lookup receipts.'],
 ['view-messenger','Enter a question or instruction for JARVIS in the conversation.|Review the proposed action and any approval request.|Return to the conversation to read the result and supporting evidence.'],
 ['community|forum','Start with the recent posts or group conversation.|Open the contribution you want to discuss and read the surrounding replies.|Use the conversation composer to add your question or response.'],
 ['view-trading|derivatives-terminal','Choose a market group and instrument to load its chart.|Select a time range, inspect a bar and check the source timestamp. Use fullscreen for a larger chart.|Open Paper desk & agents for simulated orders and the trading ledger.'],
 ['view-performance|grey-performance|pulse-v41|decision-audit','Choose a recorded decision, forecast or review.|Compare the original evidence with the measured outcome.|Use the audit details to see missing observations or unresolved findings.'],
 ['view-operations|research-ops|integration-center|pipeline.html|data-quality','Check the connection and source status first.|Open the affected service or feed and inspect its latest check.|Refresh after correcting the connection, then confirm the result and timestamp.'],
 ['view-tool','Use the tool named in the page heading.|Follow its guide below to inspect records or enter a request.|Return to Research Committee when you finish.'],
 ['institutional-execution|trade-integrity|paper-desk|trading-desk-v63','Select a completed meeting or recorded candidate.|Inspect its evidence, approvals and proposed paper terms.|Review the ledger for the outcome of any separately authorized paper order.'],
 ['strategy-lab|quant-validation|alpha-validation|research.html|quant-terminal|research/index','Choose the price series or strategy to examine.|Review the test settings and the time span covered by the data.|Read the validation results, including held-out performance and missing evidence.'],
 ['research-missions|research-pilot|operations-v3|research-pipeline|proactive-agents','Enter the research question and supporting source in the assignment or mandate form.|Review the authorization and cost before starting any agent work.|Choose the recorded assignment to follow its progress and read the findings.'],
 ['live-intelligence|primary-sources|knowledge|institutional-intelligence|investments','Choose a research question, observation or source.|Inspect the supporting excerpt, publisher and observation date.|Follow the evidence record to assess how well it supports the conclusion.'],
 ['hourly-meetings','Check the meeting agenda and participation status.|Follow committee dialogue as members respond.|Read the final decision alongside its supporting evidence.'],
 ['trading-terminal|trading-desk.html|desk.html','Choose the instrument and inspect its quoted price and observation time.|Review the chart and available market details.|Check the account mode and ledger before using any paper-order controls.'],
 ['quant-team|profile','Select a specialist or open their profile.|Read the role, expertise and analytical approach.|Use the available conversation link to ask a question in that specialty.'],
 ['research-handoffs|requests','Open a pending request or research handoff.|Read the originating assignment and the action requested.|Review any approval terms before responding.'],
 ['macro','Read the rate scenarios and their assumptions.|Compare the possible effects across scenarios.|Check the observation dates before using the analysis.']
 ];
 function insert(container,key,title,before){
  const steps=guides.find(([pattern])=>new RegExp(pattern).test(key))?.[1]||'Read the page heading to identify this workspace.|Choose a record or section below to inspect its details.';
  const guide=document.createElement('details'),summary=document.createElement('summary'),ol=document.createElement('ol');
  guide.className='od-guide';guide.open=true;summary.textContent='How to use '+title;
  for(const text of steps.split('|')){const li=document.createElement('li');li.textContent=text;ol.append(li)}
  guide.append(summary,ol);
  if(key==='view-research'){
   const nav=document.createElement('nav');
   for(const [label,href] of [['Ask the board','#meeting'],['Open a research case','#room'],['Review the Watchlist','#watchlist']]){const link=document.createElement('a');link.href=href;link.textContent=label;nav.append(link)}
   guide.append(nav);
  }
  if(before)before.after(guide);else container.prepend(guide);
 }
 const parentView=window.frameElement?.closest('section.view');
 const hasShellGuide=parentView&&parentView.id!=='view-tool';
 const views=[...document.querySelectorAll('section.view[id^="view-"]')];
 if(views.length){for(const v of views){
  if(v.id==='view-tool')continue;
  const c=v.querySelector('#researchMain')||v,head=c.querySelector(':scope > .pagehead,:scope > .hero');
  insert(c,v.id,head?.querySelector('h1')?.textContent||v.querySelector('h1')?.textContent||v.getAttribute('aria-label')||'this workspace',head);
 }}else if(!hasShellGuide&&!document.querySelector('[data-page-guide],#vOrbit,meta[http-equiv="refresh" i]')){
  const main=document.querySelector('main,[role="main"]')||document.body;
  insert(main,location.pathname,document.querySelector('h1')?.textContent.trim()||document.title||'this page');
 }
 // Render legacy account labels without changing saved IDs, form values or attributed source material.
 function rename(text){return text.replace(/(?<!Jamie )\bDimon\b/gi,'G-Dragon')}
 const skip='script,style,textarea,pre,code,[contenteditable="true"],.msg-bubble,#gdOpinion,#gdWhy,#v63LiveScroll,#topicList';
 function scan(el){
  if(el.nodeType===Node.TEXT_NODE){
   const owner=el.parentElement;if(!owner||owner.closest(skip)||!(/\bDimon\b/i.test(el.data)))return;
   if(owner.tagName==='OPTION'&&!owner.hasAttribute('value'))owner.value=owner.value;
   const name=rename(el.data);if(name!==el.data)el.data=name;return;
  }
  if(el.nodeType!==Node.ELEMENT_NODE||el.matches(skip))return;
  for(const attr of ['placeholder','aria-label','title','alt']){const old=el.getAttribute(attr);if(old&&rename(old)!==old)el.setAttribute(attr,rename(old))}
  for(const child of el.childNodes)scan(child);
 }
 scan(document.body);
 new MutationObserver(records=>{for(const r of records){if(r.type==='childList'){for(const node of r.addedNodes)scan(node)}else if(r.type==='attributes'){const val=r.target.getAttribute(r.attributeName);if(val&&rename(val)!==val)r.target.setAttribute(r.attributeName,rename(val))}else scan(r.target)}}).observe(document.body,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['placeholder','aria-label','alt','title']});
})();
