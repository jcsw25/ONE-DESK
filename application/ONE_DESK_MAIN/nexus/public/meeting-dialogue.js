'use strict';
(()=>{
 const by=id=>document.getElementById(id), feed=by('debateMessages');
 if(!feed)return;
 const display=n=>({Chairman:'Bobby',Dimon:'G-Dragon',Victor:'Kyle',Eva:'Minnie'})[n]||n;
 let id=null,meeting=null,index=0,count=0,paused=false,hold=0;
 const nodes=new Map();
 function textFor(turn){
  const raw=turn.status==='complete'?turn.text:turn.draftText;
  if(!raw)return '';
  const floor=raw.match(/^\s*FLOOR:\s*([^\r\n]+)/im);
  if(floor)return floor[1].trim();
  if(turn.status==='running'&&/^\s*F(?:L(?:O(?:O(?:R:?)?)?)?)?\s*$/i.test(raw))return '';
  return raw.trim().split(/\r?\n/)[0];
 }
 function tick(skip=false){
  if(!meeting)return;
  const turns=[...meeting.turns,...(meeting.rebuttals||[])].sort((a,b)=>(a.order??a.index)-(b.order??b.index));
  const live=meeting.status==='running';
  by('debateState').textContent=meeting.error||((live?'Live meeting':('Recorded · '+meeting.status))+(live&&turns.at(-1)?.status==='running'?' · '+display(turns.at(-1).name)+' has the floor':''));
  by('debateProgress').textContent=(paused?'Reading paused · ':'')+Math.min(index+1,turns.length)+' of '+turns.length+' remarks available';
  const t=turns[index];by('debateNext').disabled=!t;
  if(!t||(!skip&&(paused||document.hidden)))return;
  if(t.status==='failed'&&!t.draftText){index++;count=0;return}
  const text=textFor(t);if(!text)return;
  let node=nodes.get(index);
  const atEnd=feed.scrollHeight-feed.scrollTop-feed.clientHeight<60;
  if(!node){
   const box=document.createElement('article'),name=document.createElement('strong'),words=document.createElement('p'),stamp=document.createElement('small');
   name.textContent=display(t.name)+(t.replyTo?' → '+display(t.replyTo):'');
   box.append(name,words,stamp);feed.append(box);node={words,stamp};nodes.set(index,node);
  }
  const words=text.split(/\s+/);
  count=skip?words.length:Math.min(words.length,count+Number(by('debateSpeed').value));
  node.words.textContent=count===words.length?text:words.slice(0,count).join(' ');
  node.stamp.textContent=t.status==='running'?'Speaking · provisional':t.status==='failed'?'Interrupted · partial remark':t.phase==='right-of-reply'?'Right of reply':'Recorded remark';
  if(atEnd)feed.scrollTop=feed.scrollHeight;
  if(count<words.length||t.status==='running'){hold=0;return}
  if(!skip&&++hold<3)return;
  index++;count=0;hold=0;
 }
 document.addEventListener('od:committee-v60-observed',event=>{
  const m=event.detail.meeting;if(!m)return;
  if(m.id!==id){id=m.id;index=0;count=0;hold=0;nodes.clear();feed.replaceChildren();paused=false;by('debatePause').textContent='Pause reading'}
  meeting=m;document.body.classList.toggle('reading-debate',!!m.debate);by('debateTopic').textContent=m.agenda.question;
  if(!m.turns.length)by('debateState').textContent=m.error||'Waiting for the first speaker';
 });
 by('debatePause').onclick=()=>{paused=!paused;by('debatePause').textContent=paused?'Resume reading':'Pause reading'};
 by('debateNext').onclick=()=>tick(true);
 setInterval(()=>tick(),1000);
})();
