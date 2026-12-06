'use strict';
(()=>{
 const frame=document.getElementById('haleStation'),status=document.getElementById('haleStatus'),link=document.getElementById('halePrivateLink');
 let seq=0,ready=false,frameTimer;
 function offline(message){ready=false;frame.hidden=true;frame.removeAttribute('src');link.hidden=true;link.removeAttribute('href');status.textContent=message;}
 window.addEventListener('message',event=>{
  if(event.source!==frame.contentWindow||!frame.hasAttribute('src')||event.origin!==new URL(frame.src).origin||event.data!=='gd10-hale-station-ready')return;
  clearTimeout(frameTimer);ready=true;frame.hidden=false;status.textContent='Private station connected. Use your dedicated Officer credential below.';
 });
 async function connect(){
  const id=++seq;clearTimeout(frameTimer);offline('Checking the independent Officer service…');
  try{
   const response=await fetch('/api/gd10/officer/station',{cache:'no-store',signal:AbortSignal.timeout(4500)}),s=await response.json();
   if(id!==seq)return;
   if(!response.ok||s.state!=='ready')return offline(s.message||'Hale is unavailable. Start the Officer service and reconnect.');
   const url=new URL(s.url);if(url.protocol!=='http:'||url.hostname!=='127.0.0.1'||url.username||url.password)throw Error('Unexpected Officer address');
   link.href=url.href;link.hidden=false;frame.src=url.href;status.textContent='Opening the independent Officer station…';
   frameTimer=setTimeout(()=>{if(!ready){frame.hidden=true;status.textContent='Hale is running, but the embedded station could not open. Use Open private dashboard to connect in a new tab.';}},5500);
  }catch{if(id===seq)offline('ONE DESK could not check Officer Hale. Refresh the application and retry.');}
 }
 document.getElementById('reloadHale').onclick=connect;
 function onRoute(){if(location.hash.split('&')[0]==='#hale'&&!ready)connect();}
 window.addEventListener('hashchange',onRoute);onRoute();
})();
