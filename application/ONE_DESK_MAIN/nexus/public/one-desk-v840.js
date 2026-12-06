/* ONE DESK v8.4 — same research workspace, two views, lazy single instances of real services. */
'use strict';
(()=>{
 const page={meeting:'committeeFrame',agents:'messengerFrame',community:'communityFrame',trading:'tradingFrame'};
 const loaded=new Set();
 const toolUrls={
   execution:['Execution Detail','/institutional-execution-v705.html'],intelligence:['Research Archive','/institutional-intelligence-v70.html'],
   auditor:['Grey Performance Auditor','/grey-performance-v69.html'],alpha:['Alpha Validation','/alpha-validation-v708.html'],
   strategy:['Strategy Laboratory','/strategy-lab.html'],integrations:['Integration Center','/integration-center.html'],
   'operations-detail':['Research Operations','/operations-v3.html'],readiness:['Live Readiness','/live-readiness.html'],
   audit:['Trading Audit','/trade-integrity-v703.html'],community:['Community','/community.html'],
   'spot-terminal':['Original Spot Paper Terminal','/trading-terminal-v691.html']
 };
 function ensureFrame(key){const id=page[key],iframe=document.getElementById(id);if(!iframe||loaded.has(key))return;
   const src=iframe.dataset.src;if(!src)return;loaded.add(key);iframe.src=src;
 }
 function sync(){const hash=location.hash.slice(1);
   const [route,...args]=hash.split('&'),params=new URLSearchParams(args.join('&'));
   if(route==='meeting'||route==='agents'){
    const field=route==='meeting'?'meeting':'agent',frame=document.getElementById(page[route]),value=params.get(field);
    if(value&&value.length<=100&&frame){const src=frame.dataset.src+'&'+field+'='+encodeURIComponent(value);if(frame.getAttribute('src')!==src){loaded.add(route);frame.src=src;}}
    else ensureFrame(route);
   }
   if(hash==='agents')ensureFrame('agents');
   if(hash==='community')ensureFrame('community');
   if(hash==='trading')ensureFrame('trading');
   if(hash.startsWith('tool=')){
     const id=hash.slice(5),tool=toolUrls[id],frame=document.getElementById('toolFrame');
     if(!frame||!tool)return;
     const src=tool[1]+'?embed=one-desk';
     document.getElementById('toolTitle').textContent=tool[0];
     if(frame.getAttribute('src')!==src)frame.src=src;
   }
 }
 window.addEventListener('hashchange',sync);
 document.getElementById('meetingFrameReload')?.addEventListener('click',()=>{
   ensureFrame('meeting');const frame=document.getElementById('committeeFrame');if(frame?.contentWindow)frame.contentWindow.location.reload();
 });
 // Keep embedded services mounted across route switches; they share the original backend journals.
 sync();
})();
