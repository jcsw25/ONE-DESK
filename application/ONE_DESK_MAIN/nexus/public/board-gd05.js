'use strict';
(() => {
 const field=document.getElementById('vDirective'), list=document.getElementById('topicList'), status=document.getElementById('topicStatus');
 let loading=false,last=0;
 field.addEventListener('input',()=>delete field.dataset.topicId);
 async function refresh(){
  if(loading||document.hidden||Date.now()-last<300000)return;
  loading=true;
  try{
   const res=await fetch('/api/investment-committee-v60/topics',{cache:'no-store'});
   if(!res.ok)throw Error();
   const data=await res.json();
   const cards=data.items.slice(0,6).map(item=>{
    const card=document.createElement('article'),link=document.createElement('a'),meta=document.createElement('small'),question=document.createElement('p'),use=document.createElement('button');
    link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=item.title;
    meta.textContent=item.provider+' · '+new Date(item.publishedAt).toLocaleDateString();
    question.textContent=item.question;use.type='button';use.textContent='Use this topic';
    use.onclick=()=>{field.value=(item.title+' — '+item.question).slice(0,900);field.dispatchEvent(new Event('input',{bubbles:true}));field.dataset.topicId=item.id;field.focus()};
    card.append(meta,link,question,use);return card;
   });
   list.replaceChildren(...cards);
   status.textContent=cards.length?(data.refreshFailed?'Showing saved headlines':'Updated '+new Date(data.asOf).toLocaleString())+' · Choose a headline to investigate its possible market impact.':'No recent headlines available. Enter your own topic above.';
   last=Date.now();
  }catch{status.textContent='News feeds are unavailable. You can still enter your own topic.'}finally{loading=false}
 }
 refresh();setInterval(refresh,300000);document.addEventListener('visibilitychange',refresh);
})();
