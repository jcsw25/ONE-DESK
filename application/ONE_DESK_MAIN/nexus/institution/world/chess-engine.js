'use strict';
const {Chess}=require('./vendor/chess.cjs');
const {parentPort}=require('node:worker_threads');
const VALUES={p:100,n:320,b:333,r:505,q:920,k:0};
function evaluate(chess,style){
  let score=0;
  for(const [rank,row] of chess.board().entries())for(const [file,p] of row.entries()){
    if(!p)continue;
    const advance=p.color==='w'?6-rank:rank-1;
    const center=7-Math.abs(file-3.5)-Math.abs(rank-3.5);
    const position=p.type==='p'?advance*(4+style)+center:p.type==='n'||p.type==='b'?center*(5+style):p.type==='r'?advance:0;
    score+=(p.color==='w'?1:-1)*(VALUES[p.type]+position);
  }
  return score*(chess.turn()==='w'?1:-1);
}
function choose(fen,{depth=2,ms=300,style=0}={}){
  const chess=new Chess(fen),deadline=Date.now()+Math.max(40,Math.min(ms,1000));
  const moves=chess.moves({verbose:true});
  if(!moves.length)return null;
  let best=moves[0].lan,nodes=0;
  function search(d,alpha,beta){
    if(Date.now()>=deadline)throw Error('deadline');
    nodes++;
    if(!d)return chess.isCheck()&&chess.isCheckmate()?-30000:evaluate(chess,style);
    const next=chess.moves({verbose:true}).sort((a,b)=>(VALUES[b.captured]||0)-(VALUES[a.captured]||0));
    if(!next.length)return chess.isCheck()?-30000-d:0;
    let top=-Infinity;
    for(const m of next){chess.move(m);let v;try{v=-search(d-1,-beta,-alpha);}finally{chess.undo();}
      top=Math.max(top,v);alpha=Math.max(alpha,v);if(alpha>=beta)break;}
    return top;
  }
  for(let d=1;d<=Math.min(4,depth);d++){
    let score=-Infinity,candidate=best;
    moves.sort((a,b)=>Number(b.lan===best)-Number(a.lan===best));
    try{for(const m of moves){chess.move(m);let v;try{v=-search(d-1,-Infinity,-score);}finally{chess.undo();}if(v>score){candidate=m.lan;score=v;}}}
    catch(e){if(e.message==='deadline')break;throw e;}best=candidate;
  }
  return {move:best,nodes};
}
if(parentPort)parentPort.on('message',job=>{try{parentPort.postMessage({result:choose(job.fen,job.options)});}catch(e){parentPort.postMessage({error:e.message});}});
function task(fen,options){const {Worker}=require('node:worker_threads');return new Promise((resolve,reject)=>{
  const worker=new Worker(__filename);const stop=setTimeout(()=>{worker.terminate();reject(Error('Chess computation timed out.'));},4000);
  function finish(fn,arg){clearTimeout(stop);worker.terminate();fn(arg);}
  worker.once('message',x=>x.error?finish(reject,Error(x.error)):finish(resolve,x.result));worker.once('error',e=>finish(reject,e));worker.postMessage({fen,options});
});}
module.exports={choose,task};
