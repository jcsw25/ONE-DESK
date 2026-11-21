/* v7.0.6 non-destructive UI refinement. Navigation only; source-of-record services unchanged. */
'use strict';
(()=>{
  function init(){
    document.body.classList.add('ld706-app');
    const page=location.pathname;
    const selected=document.querySelectorAll('a[href="'+page+'"]');
    for(const a of selected){a.setAttribute('aria-current','page');a.classList.add('ld706-current');}
    // Present advanced features when requested, never remove their connected API controls.
    const wrap=(node,title)=>{if(!node||node.closest('details.ld706-fold'))return;
      const details=document.createElement('details');details.className='ld706-fold';
      const summary=document.createElement('summary');summary.textContent=title;
      node.parentNode.insertBefore(details,node);details.append(summary,node);return details;};
    if(page.endsWith('/institutional-intelligence-v70.html')){
      const monitor=document.getElementById('executionMonitor');
      const fold=wrap(monitor,'Advanced · recovery and model-call diagnostics');
      const tab=location.hash.substring(1);
      if(['market','debate','forecast'].includes(tab)){
        const button=document.querySelector('[data-tab="'+tab+'"]');if(button)button.click();
      }
      const meeting=document.getElementById('meetingPicker');
      if(meeting&&fold){meeting.addEventListener('change',()=>{if(meeting.value)fold.open=true;});}
    }
    if(page.endsWith('/institutional-execution-v705.html')){
      wrap(document.querySelector('section.readiness #readiness')?.closest('section.readiness'),'Advanced · service readiness');
      wrap(document.querySelector('section.readiness #performance')?.closest('section.readiness'),'Advanced · performance detail');
      // User selects a recorded meeting from actual local history rather than copying a machine ID.
      const input=document.getElementById('meeting');
      if(input){const list=document.createElement('datalist');list.id='ld706-completed-meetings';
        input.setAttribute('list',list.id);input.insertAdjacentElement('afterend',list);
        const refreshHistory=async()=>{try{const response=await fetch('/api/v70/status',{cache:'no-store'});
          if(!response.ok)return;const data=await response.json();
          const recent=Array.isArray(data.recent)?data.recent:[];
          list.replaceChildren(...recent.filter(x=>x&&typeof x.id==='string'&&/complet/i.test(x.status||'')).map(x=>{
            const opt=document.createElement('option');opt.value=x.id;
            opt.label=(x.agenda?.name||'Research meeting')+' · '+(x.createdAt||'');return opt;
          }));
          input.placeholder=list.children.length?'Choose a completed meeting ID':'No completed meetings found · enter archived meeting ID';
        }catch{input.placeholder='Enter an existing meeting ID';}};
        refreshHistory();
      }
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
