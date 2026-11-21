/* Inject one consistent primary navigation into the retained specialised workspaces. */
'use strict';
(()=>{function start(){if(document.querySelector('.ld8-globalnav'))return;
 const nav=document.createElement('nav');nav.className='ld8-globalnav';nav.setAttribute('aria-label','ONE DESK primary workspaces');
 const items=[['Command Center','/one-desk.html#command'],['Research Committee','/one-desk.html#research'],['Hourly Meeting Room','/one-desk.html#meeting'],['Messenger','/one-desk.html#messenger']];
 const brand=document.createElement('a');brand.className='ld8-badge';brand.href='/one-desk.html';brand.textContent='ONE DESK';nav.append(brand);
 const group=document.createElement('div');group.className='ld8-globalnav-items';for(const [name,url] of items){const a=document.createElement('a');a.href=url;a.textContent=name;if(location.pathname===new URL(url,location.origin).pathname && url.endsWith(location.hash))a.setAttribute('aria-current','page');group.append(a);}nav.append(group);
 const status=document.createElement('span');status.className='ld8-paper';status.textContent='PAPER ONLY';nav.append(status);
 if(!new URLSearchParams(location.search).has('embed'))document.body.prepend(nav);
 // Keep original controls and older routes functional. Hide only duplicated top chrome in trading page.
 if(location.pathname.endsWith('/derivatives-terminal-v704.html'))document.body.classList.add('ld8-trading');
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();})();
