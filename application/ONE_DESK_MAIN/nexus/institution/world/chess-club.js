'use strict';
const {Chess}=require('./vendor/chess.cjs');
const {task}=require('./chess-engine');
const {randomUUID,requireValue,seats}=require('./store');
const playable=id=>seats.some(s=>s.id===id&&id!=='hale');
const human=id=>'visitor-'+id;
function ratingUpdate(a,b,result){
  const q=Math.log(10)/400,g=1/Math.sqrt(1+3*q*q*b.rd*b.rd/(Math.PI*Math.PI));
  const expected=1/(1+10**(-g*(a.rating-b.rating)/400));
  const weight=1/(a.rd*a.rd)+q*q*g*g*expected*(1-expected);
  const rating=a.rating+q*g*(result-expected)/weight;
  return {rating,rd:Math.max(35,Math.sqrt(1/weight)),peak:Math.max(a.peak||0,rating),games:a.games+1,w:a.w+Number(result===1),d:a.d+Number(result===.5),l:a.l+Number(result===0)};
}
function createClub(s,{compute=task,busy=()=>[],enabled=()=>true}={}){
  s.db.exec('CREATE TABLE IF NOT EXISTS chess_games(id TEXT PRIMARY KEY, state TEXT, data TEXT); CREATE TABLE IF NOT EXISTS chess_ratings(pool TEXT,seat TEXT,data TEXT,PRIMARY KEY(pool,seat)); CREATE TABLE IF NOT EXISTS chess_results(game TEXT,seat TEXT,data TEXT,PRIMARY KEY(game,seat)); CREATE TABLE IF NOT EXISTS chess_cups(id TEXT PRIMARY KEY,data TEXT);');
  const pending=new Set();
  const get=id=>{const r=s.one('SELECT data FROM chess_games WHERE id=?',id);requireValue(r,'Board not found.');return JSON.parse(r.data);};
  const save=g=>s.run('INSERT OR REPLACE INTO chess_games VALUES(?,?,?)',g.id,g.result?'finished':'playing',JSON.stringify(g));
  const playing=()=>s.all("SELECT data FROM chess_games WHERE state='playing'").map(r=>JSON.parse(r.data));
  const standings=(pool,id)=>JSON.parse(s.one('SELECT data FROM chess_ratings WHERE pool=? AND seat=?',pool,id)?.data||'null')||{rating:1500,rd:350,peak:1500,w:0,d:0,l:0,games:0};
  function start(white,black,pool,cup=null){
    requireValue(enabled(),'Recreation is suspended.');requireValue(['blitz','rapid'].includes(pool),'Select Blitz or Rapid.');requireValue(white!==black,'Choose two different players.');
    requireValue(playing().length<3,'Three chessboards are already in play.');const time=pool==='blitz'?300000:600000;
    const g={id:randomUUID(),white,black,pool,cup,fen:new Chess().fen(),moves:[],w:time,b:time,turn:'w',tick:s.now(),result:null,revision:0};save(g);return g;
  }
  function create(id,b){
    const rid='board/'+id+'/'+String(b.request);requireValue(/^[a-zA-Z0-9-]{8,80}$/.test(b.request),'Board request ID required.');
    return s.tx(()=>{const old=s.get(rid);if(old)return get(old);requireValue(playable(b.black)&&!busy().includes(b.black),'Opponent is unavailable.');
      const white=b.spectate?b.white:human(id);if(b.spectate)requireValue(playable(white)&&!busy().includes(white),'First seat is unavailable.');
      const g=start(white,b.black,b.pool);s.set(rid,g.id);return g;});
  }
  function restore(g){const board=new Chess();for(const m of g.moves)board.move(m.san);return board;}
  function finish(g,result,reason){
    if(g.result)return;g.result=result;g.reason=reason;g.ended=s.now();g.revision++;
    const ws=result==='1-0'?1:result==='0-1'?0:.5,a=standings(g.pool,g.white),b=standings(g.pool,g.black);
    for(const [seat,val] of [[g.white,ratingUpdate(a,b,ws)],[g.black,ratingUpdate(b,a,1-ws)]]){
      s.run('INSERT INTO chess_results VALUES(?,?,?)',g.id,seat,JSON.stringify({at:g.ended,...val}));
      s.run('INSERT OR REPLACE INTO chess_ratings VALUES(?,?,?)',g.pool,seat,JSON.stringify(val));
    }
    save(g);s.event('chess-club','match-finished',{game:g.id,result,reason,pool:g.pool});
  }
  function expire(g){
    if(!g.result&&!g.paused&&s.now()-g.tick>=g[g.turn]){g[g.turn]=0;finish(g,g.turn==='w'?'0-1':'1-0','time expired');return true;}return false;
  }
  function apply(id,actor,move,rev,resign=false){
    return s.tx(()=>{const g=get(id);requireValue(!g.result&&g.revision===rev,'Board changed. Refresh the current position.');
      requireValue(!g.paused&&enabled(),'Chess is suspended.');if(expire(g))return g;const side=actor===g.white?'w':actor===g.black?'b':null;requireValue(side,'Only a player can change this game.');
      if(resign){finish(g,side==='w'?'0-1':'1-0','resignation');return g;}requireValue(side===g.turn,'Wait for your turn.');
      const board=restore(g);requireValue(typeof move==='string'&&/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move),'Select a legal start and end square.');
      let played;try{played=board.move({from:move.slice(0,2),to:move.slice(2,4),promotion:move[4]||'q'});}catch{throw Error('That move is illegal.');}
      const at=s.now();if(expire(g))return g;
      g[side]-=Math.max(0,at-g.tick);g.tick=at;g.moves.push({san:played.san,lan:played.lan,at,fen:board.fen()});g.fen=board.fen();g.turn=board.turn();g.revision++;
      if(board.isCheckmate())finish(g,side==='w'?'1-0':'0-1','checkmate');else if(board.isDraw())finish(g,'1/2-1/2','draw');else save(g);
      return g;
    });
  }
  function view(g,id){
    const p=restore(g);p.header('White',label(g.white),'Black',label(g.black),'Result',g.result||'*');
    const mine=g.white===human(id)||g.black===human(id);
    return {...g,white:label(g.white),black:label(g.black),mine,canMove:!g.result&&!g.paused&&(g.turn==='w'?g.white:g.black)===human(id),legal:mine&&!g.result?p.moves({verbose:true}).map(m=>m.lan):[],pgn:p.pgn(),serverNow:s.now()};
  }
  function label(id){return seats.find(x=>x.id===id)?.name||(id.startsWith('visitor-')?'Owner':'Unknown');}
  function list(){return s.all('SELECT data FROM chess_games ORDER BY rowid DESC LIMIT 24').map(r=>{const g=JSON.parse(r.data);return {id:g.id,white:label(g.white),black:label(g.black),pool:g.pool,result:g.result,plies:g.moves.length};});}
  function ratings(){return s.all('SELECT * FROM chess_ratings').map(r=>({name:label(r.seat),pool:r.pool,...JSON.parse(r.data)})).sort((a,b)=>b.rating-a.rating);}
  function tournament(ids,pool){
    requireValue(ids.length===3&&new Set(ids).size===3&&ids.every(playable),'Choose three different colleagues.');
    requireValue(!ids.some(id=>busy().includes(id)),'A selected player has work duties.');
    return s.tx(()=>{requireValue(!s.all('SELECT data FROM chess_cups').some(r=>!JSON.parse(r.data).ended),'A tournament is in progress.');
      const id=randomUUID(),c={id,pool,players:ids,at:s.now(),games:[],pairs:[[ids[0],ids[1]],[ids[1],ids[2]],[ids[2],ids[0]]]};c.games.push(start(...c.pairs.shift(),pool,id).id);s.run('INSERT INTO chess_cups VALUES(?,?)',id,JSON.stringify(c));return c;});
  }
  function dailyClub(enabled){
    if(typeof enabled==='boolean')s.tx(()=>{s.set('club-autonomy',enabled);s.event('Owner','club-schedule',{enabled});});
    return {enabled:s.get('club-autonomy',false),last:s.get('club-last-round',null)};
  }
  function invite(){
    if(!s.get('club-autonomy',false)||busy().length||playing().length||!enabled())return;
    const last=s.get('club-last-round',null),at=s.now();
    if(last&&at-last.at<86400000)return;
    const pool=last?.pool==='blitz'?'rapid':'blitz';
    const available=seats.filter(a=>playable(a.id)).map(a=>({id:a.id,last:s.get('club-activity/'+a.id,0),rating:standings(pool,a.id).rating}));
    available.sort((a,b)=>a.last-b.last||a.id.localeCompare(b.id));
    const first=available.shift();available.sort((a,b)=>a.last-b.last||Math.abs(a.rating-first.rating)-Math.abs(b.rating-first.rating));
    const second=available[0];
    return s.tx(()=>{const game=start(first.id,second.id,pool);
      const record={at,pool,game:game.id,white:first.id,black:second.id};
      s.set('club-activity/'+first.id,at);s.set('club-activity/'+second.id,at);s.set('club-last-round',record);
      s.event(first.id,'club-challenge-accepted',record);return record;});
  }
  async function tick(){
    if(!enabled())return;
    invite();
    for(const g of playing()){
      const duty=busy().some(seat=>seat===g.white||seat===g.black);
      if(duty!==!!g.dutyPause){s.tx(()=>{const live=get(g.id);if(duty){if(expire(live))return;
         live[live.turn]-=Math.max(0,s.now()-live.tick);live.dutyPause=true;live.paused=true;
        }else{live.dutyPause=false;live.paused=false;}live.tick=s.now();live.revision++;save(live);});continue;}
      if(duty||g.paused)continue;
      if(s.tx(()=>expire(get(g.id))))continue;
      const who=g.turn==='w'?g.white:g.black;if(!playable(who)||busy().includes(who)||pending.has(g.id)||pending.size>=2)continue;
      pending.add(g.id);
      const training=s.get('training/'+who,{depth:2});
      Promise.resolve(compute(g.fen,{depth:training.depth,style:who.length%3,ms:280})).then(result=>{if(result&&enabled()&&!busy().includes(who))apply(g.id,who,result.move,g.revision);}).catch(()=>{}).finally(()=>pending.delete(g.id));
    }
    for(const row of s.all('SELECT data FROM chess_cups')){const c=JSON.parse(row.data);if(c.ended||!get(c.games.at(-1)).result||playing().length>=3||c.players.some(p=>busy().includes(p)))continue;
      s.tx(()=>{if(c.pairs.length)c.games.push(start(...c.pairs.shift(),c.pool,c.id).id);else c.ended=s.now();s.run('UPDATE chess_cups SET data=? WHERE id=?',JSON.stringify(c),c.id);});}
  }
  function suspend(on){s.tx(()=>{for(const g of playing()){
    if(on&&!g.paused){if(expire(g))continue;g[g.turn]-=Math.max(0,s.now()-g.tick);g.paused=true;}
    else if(!on&&g.paused&&!g.dutyPause)g.paused=false;else continue;
    g.tick=s.now();g.revision++;save(g);
   }s.set('recreation',!on);s.event('Owner','recreation-setting',{enabled:!on});});}
  return {create,apply,view,get,list,ratings,tick,tournament,suspend,dailyClub,cups:()=>s.all('SELECT data FROM chess_cups ORDER BY rowid DESC LIMIT 10').map(r=>JSON.parse(r.data)),player:human};
}
module.exports={createClub,ratingUpdate};
