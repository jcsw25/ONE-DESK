'use strict';
const {task}=require('./chess-engine');
const {requireValue,seats}=require('./store');
const positions=[
 {fen:'6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',answers:['d1d8']},
 {fen:'3r2k1/5ppp/8/8/8/8/5PPP/6K1 b - - 0 1',answers:['d8d1']},
 {fen:'7k/8/5KQ1/8/8/8/8/8 w - - 0 1',answers:['g6g7']},
 {fen:'7k/1P6/8/8/8/8/6K1/8 w - - 0 1',answers:['b7b8q','b7b8r']}
];
function trainer(s,{compute=task}={}){
  let active=false;
  function results(){return s.all("SELECT data FROM chess_training ORDER BY at DESC LIMIT 24").map(r=>JSON.parse(r.data));}
  s.db.exec('CREATE TABLE IF NOT EXISTS chess_training(id INTEGER PRIMARY KEY,at INTEGER,data TEXT)');
  async function run(seat){
    requireValue(s.get('recreation',true)&&!active&&seats.some(a=>a.id===seat&&a.id!=='hale'),'Training is unavailable or running.');
    const last=s.get('trained/'+seat,0);requireValue(s.now()-last>=3600000,'This seat already trained within the hour.');
    const base=s.get('training/'+seat,{depth:2}).depth;requireValue(base<4,'Maximum search depth reached.');
    active=true;s.set('trained/'+seat,s.now());try{const old=[],next=[];
     for(const p of positions){for(const [depth,results] of [[base,old],[base+1,next]]){const r=await compute(p.fen,{depth,ms:400,style:seat.length%3});results.push({move:r?.move,correct:p.answers.includes(r?.move),nodes:r?.nodes});}}
     const count=(arr,start,end)=>arr.slice(start,end).filter(x=>x.correct).length;
     const adopted=count(next,2,4)>count(old,2,4)&&count(next,0,2)>=count(old,0,2);
     const at=s.now(),r={at,seat,name:seats.find(a=>a.id===seat).name,old,next,base,candidate:base+1,adopted,summary:'Calibration '+count(old,0,2)+'/2 → '+count(next,0,2)+'/2. Held out '+count(old,2,4)+'/2 → '+count(next,2,4)+'/2. '+(adopted?'Depth advanced.':'Current depth retained.')};
     s.tx(()=>{if(adopted)s.set('training/'+seat,{depth:base+1});s.run('INSERT INTO chess_training(at,data) VALUES(?,?)',at,JSON.stringify(r));s.event(seat,'chess-benchmark',{base,candidate:base+1,adopted});});return r;
    }finally{active=false;}
  }return {results,run};
}
module.exports={trainer,positions};
