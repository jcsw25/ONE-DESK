'use strict';
window.TownGames=(()=>{
 const glyph={p:'♟',r:'♜',n:'♞',b:'♝',q:'♛',k:'♚',P:'♙',R:'♖',N:'♘',B:'♗',Q:'♕',K:'♔'};
 const initial='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
 async function club(u){const {box,api,panel,el,button,select,field,row,line,card}=u;
  panel('Recreation','The Chess Club');const main=box();const data=await api('club');if(main!==box())return;
  const seats=u.state().seats.filter(a=>a.id!=='hale'),options=seats.map(a=>[a.id,a.name]);
  const a=select(options,'chairman'),b=select(options,'dimon'),clock=select([['blitz','Blitz · 5 minutes'],['rapid','Rapid · 10 minutes']]);
  main.append(line('Play a timed game, watch colleagues compete, or replay a finished board.'),field('Opponent',b),field('Time control',clock));
  async function start(spectate){const g=await api('chess',{white:a.value,black:b.value,pool:clock.value,spectate,request:crypto.randomUUID()});await board(u,g.id);}
  main.append(row(button('Play as White',()=>start(false),'primary'),button('Watch two agents',()=>start(true))),field('White seat for spectating',a));
  for(const g of data.games)main.append(button(g.white+' · '+g.black+'  |  '+(g.result||'Live')+' · '+g.plies+' moves',()=>board(u,g.id),'item'));
  main.append(card('Internal ratings',data.ratings.length?data.ratings.map(r=>r.name+' · '+r.pool+' · '+Math.round(r.rating)+' ± '+Math.round(r.rd)+' · '+r.games+' games').join('\n'):'Ratings appear after the first completed match.'));
  main.append(button('Start a three-seat round robin',async()=>{await api('cup',{seats:['chairman','dimon','rachel'],pool:clock.value});await club(u);}));
  for(const c of data.cups)main.append(card('Round robin · '+(c.ended?'finished':'in progress'),c.games.length+' of 3 games started'));
  main.append(button('Training & benchmarks',()=>u.training()));
 }
 async function board(u,id){
  const {panel,box,el,button,api,select,field,row,line}=u;panel('Chess Club','Match board');const body=box(),heading=line('Connecting to board…'),grid=el('div','chessboard'),meta=line(''),status=line('');
  const promotion=select([['q','Queen'],['r','Rook'],['b','Bishop'],['n','Knight']]);
  const range=el('input','replay');range.type='range';range.min=0;range.value=0;range.setAttribute('aria-label','Replay move');const time=el('span','sub');
  let current,from='',live=true,last=null;
  const pgn=button('Download PGN',()=>u.download('one-desk-'+id+'.pgn',current.pgn));
  const resign=button('Resign',async()=>{const g=await api('chess/'+id,{action:'resign',revision:current.revision});render(g);});
  body.append(heading,time,grid,status,field('Promote a pawn to',promotion),field('Replay position',range),row(button('Follow live',()=>{live=true;render(current);}),pgn,resign),meta,button('Club lobby',()=>club(u)));
  function draw(fen){const pos=fen.split(' ')[0].split('/');grid.replaceChildren();
    pos.forEach((rank,ri)=>{let fi=0;for(const ch of rank){const n=Number(ch);for(let j=0;j<(n||1);j++,fi++){const sq='abcdefgh'[fi]+(8-ri),piece=n?'':ch;const btn=button(glyph[piece]||'',async()=>{
      if(!current.canMove||!live)return;if(current.legal.some(m=>m.startsWith(sq))){from=sq;render(current);return;}
      const choices=current.legal.filter(m=>m.startsWith(from+sq));if(choices.length){const move=choices.find(x=>x.endsWith(promotion.value))||choices[0];const g=await api('chess/'+id,{move,revision:current.revision});from='';render(g);}
    });btn.className=[(ri+fi)%2?'dark':'',piece&&piece===piece.toUpperCase()?'white-piece':'',from===sq?'selected':'',from&&current.legal.some(m=>m.startsWith(from+sq))?'legal':''].join(' ');btn.setAttribute('aria-label',sq+' '+(piece||'empty'));grid.append(btn);}}});}
  function render(g){current=g;if(live)range.value=g.moves.length;range.max=g.moves.length;if(live)range.value=g.moves.length;
    heading.textContent=g.white+'  vs  '+g.black+'  ·  '+g.pool;status.textContent=g.paused?'Recreation paused':g.result?g.result+' · '+g.reason:g.canMove?'Your move. Select a piece, then its destination.':(g.turn==='w'?g.white:g.black)+' to move';
    resign.disabled=!g.mine||!!g.result;meta.textContent=g.moves.map((m,i)=>(i%2===0?(1+Math.floor(i/2))+'. ':'')+m.san).join(' ');
    const revision=[g.revision,range.value,from,live].join('/');if(last!==revision){draw(live?g.fen:Number(range.value)?g.moves[Number(range.value)-1].fen:initial);last=revision;}
    const elapsed=g.result||g.paused?0:Math.max(0,g.serverNow-g.tick),fmt=n=>Math.floor(Math.max(0,n)/60000)+':'+String(Math.floor(Math.max(0,n)/1000)%60).padStart(2,'0');time.textContent='White '+fmt(g.w-(g.turn==='w'?elapsed:0))+'   •   Black '+fmt(g.b-(g.turn==='b'?elapsed:0));
  }
  range.oninput=()=>{live=false;render(current);};async function refresh(){const g=await api('chess/'+id);if(u.box()===body)render(g);}
  await refresh();const t=setInterval(()=>{if(u.box()!==body||!u.open()){clearInterval(t);return;}refresh().catch(u.error);},1100);
 }
 async function memory(u){
  u.panel('Starfall Arcade','Signal memory');const target=u.box(),msg=u.line('Watch the lights, then repeat the sequence.'),pad=u.el('div','four');target.append(msg,pad);
  const colors=['#91596b','#486f90','#a68347','#528768'],names=['Rose','Blue','Amber','Mint'];let awaiting=false,answers=[],game;
  const pads=names.map((name,i)=>{const b=u.button(name,async()=>{if(!awaiting)return;answers.push(i);b.classList.add('flash');setTimeout(()=>b.classList.remove('flash'),140);if(answers.length===game.level){awaiting=false;game=await u.api('arcade',{action:'answer',answers});if(game.finished){msg.textContent=game.correct?'All nine signals matched.':'Round ended. Your best completed level is saved.';}else await show();}});b.style.background=colors[i];pad.append(b);return b;});
  async function show(){answers=[];msg.textContent='Watch '+game.level+' signals…';for(const i of game.seq){await new Promise(r=>setTimeout(r,330));if(u.box()!==target)return;pads[i].classList.add('flash');await new Promise(r=>setTimeout(r,340));pads[i].classList.remove('flash');}awaiting=true;msg.textContent='Your turn. Repeat '+game.level+' signals.';}
  target.append(u.button('Start round',async()=>{if(awaiting)return;game=await u.api('arcade',{action:'start'});await show();},'primary'));
  const rows=await u.api('scores');target.append(u.line('Best completed level · '+(rows.find(r=>r.game==='memory')?.score||0)));
 }
 function pool(u,spectate=false){
  u.panel('Starfall Arcade','Pocket billiards');const body=u.box(),cv=u.el('canvas','pool');cv.width=480;cv.height=254;cv.setAttribute('aria-label','Pool table. Tap to aim, then take your shot.');const ctx=cv.getContext('2d'),msg=u.line(''),power=u.el('input');power.type='range';power.min=2;power.max=12;power.value=7;
  body.append(msg,cv,u.field('Cue strength',power));const balls=[{x:99,y:128,vx:0,vy:0,c:'#f6f0cf',on:true}],colors=['#f4c267','#7799c6','#cf8075','#9475aa','#e9a56e','#82a879'];for(let i=0;i<3;i++)for(let j=0;j<=i;j++)balls.push({x:311+i*12,y:128-i*7+j*14,vx:0,vy:0,c:colors[balls.length-1],on:true});
  let turn=0,score=[0,0],angle=0,moving=false,pocketed=0,scratch=false,done=false,last=0,acc=0,wait=0;
  const pockets=[[12,12],[240,10],[468,12],[12,242],[240,244],[468,242]];
  const shot=()=>{if(moving||done)return;const cue=balls[0];cue.vx=Math.cos(angle)*Number(power.value);cue.vy=Math.sin(angle)*Number(power.value);moving=true;pocketed=0;scratch=false;};
  const aim=()=>{const cue=balls[0],targets=balls.slice(1).filter(b=>b.on);if(!targets.length)return;const b=targets.sort((a,b)=>Math.hypot(a.x-cue.x,a.y-cue.y)-Math.hypot(b.x-cue.x,b.y-cue.y))[0],p=pockets.reduce((a,v)=>Math.hypot(v[0]-b.x,v[1]-b.y)<Math.hypot(a[0]-b.x,a[1]-b.y)?v:a);
   const dx=p[0]-b.x,dy=p[1]-b.y,n=Math.hypot(dx,dy);angle=Math.atan2(b.y-12*dy/n-cue.y,b.x-12*dx/n-cue.x);};
  cv.onpointerdown=e=>{if(turn||spectate||moving)return;const r=cv.getBoundingClientRect();angle=Math.atan2((e.clientY-r.top)*254/r.height-balls[0].y,(e.clientX-r.left)*480/r.width-balls[0].x);};
  body.append(u.row(u.button('Take shot',()=>{if(!turn&&!spectate)shot();},'primary'),u.button(spectate?'Play against club engine':'Watch two club engines',()=>pool(u,!spectate))));
  function physics(){
   for(const b of balls.filter(b=>b.on)){b.x+=b.vx;b.y+=b.vy;b.vx*=.981;b.vy*=.981;if(Math.hypot(b.vx,b.vy)<.045)b.vx=b.vy=0;
    if(pockets.some(([x,y])=>Math.hypot(b.x-x,b.y-y)<13)){b.on=false;b.vx=b.vy=0;if(b===balls[0])scratch=true;else pocketed++;continue;}
    if(b.x<13||b.x>467){b.x=Math.max(13,Math.min(467,b.x));b.vx*=-.86;}if(b.y<13||b.y>241){b.y=Math.max(13,Math.min(241,b.y));b.vy*=-.86;}}
   for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){const a=balls[i],b=balls[j];if(!a.on||!b.on)continue;const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.01;if(d>=13)continue;const nx=dx/d,ny=dy/d,k=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;const overlap=(13-d)/2;a.x-=nx*overlap;a.y-=ny*overlap;b.x+=nx*overlap;b.y+=ny*overlap;if(k>0){a.vx-=k*nx;a.vy-=k*ny;b.vx+=k*nx;b.vy+=k*ny;}}
   if(moving&&!balls.some(b=>b.vx||b.vy)){moving=false;score[turn]+=pocketed;if(scratch)Object.assign(balls[0],{x:88,y:122,on:true});if(!pocketed||scratch)turn=1-turn;done=!balls.slice(1).some(b=>b.on);wait=performance.now()+900;}
  }
  function draw(t){if(u.box()!==body||!u.open())return;acc+=Math.min(45,t-last||0);last=t;while(acc>=16.67){physics();acc-=16.67;}if(!done&&!moving&&(turn||spectate)&&t>wait){aim();shot();}
   ctx.fillStyle='#87634c';ctx.fillRect(0,0,480,254);ctx.fillStyle='#39775f';ctx.fillRect(8,8,464,238);for(const [x,y] of pockets){ctx.beginPath();ctx.fillStyle='#172f29';ctx.arc(x,y,10,0,7);ctx.fill();}for(const b of balls.filter(b=>b.on)){ctx.beginPath();ctx.fillStyle=b.c;ctx.arc(b.x,b.y,6.5,0,7);ctx.fill();}if(!moving&&!done){ctx.beginPath();ctx.strokeStyle='#f4e8aa';ctx.moveTo(balls[0].x,balls[0].y);ctx.lineTo(balls[0].x+Math.cos(angle)*55,balls[0].y+Math.sin(angle)*55);ctx.stroke();}
   msg.textContent=(done?'Finished':moving?'Balls in motion':turn?'Club engine to play':spectate?'First engine to play':'Tap the table to aim')+' · '+score.join(' / ');requestAnimationFrame(draw);}
  requestAnimationFrame(draw);
 }
 return {club,board,memory,pool};
})();
