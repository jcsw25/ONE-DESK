'use strict';
const map=require('../../public/world/map');
const cell=12;
function route(room,start,dest){
  const key=(x,y)=>x+','+y,open=[[Math.round(start.x/cell),Math.round(start.y/cell)]],prev=new Map([[key(...open[0]),null]]);
  const tx=dest.x/cell,ty=dest.y/cell;let closest=0,distance=Infinity;
  for(let head=0;head<open.length;head++){
    const [x,y]=open[head],d=Math.hypot(x-tx,y-ty);if(d<distance){distance=d;closest=head;}if(d<.8)break;
    for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]){const a=x+dx,b=y+dy,k=key(a,b);if(!prev.has(k)&&!map.blocked(room,a*cell,b*cell)){prev.set(k,[x,y]);open.push([a,b]);}}
  }
  const points=[];for(let p=open[closest];p;p=prev.get(key(...p)))points.push({x:p[0]*cell,y:p[1]*cell,room});
  points.reverse();points.unshift({...start,room});if(distance<1.5&&!map.blocked(room,dest.x,dest.y))points.push({...dest,room});return points;
}
const cached=new Map();
function path(room,from,to){
  const k=[room,Math.round(from.x),Math.round(from.y),Math.round(to.x),Math.round(to.y)].join('/');
  if(!cached.has(k)){if(cached.size>240)cached.clear();cached.set(k,route(room,from,to));}return cached.get(k);
}
function at(points,distance){
  for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];if(a.room!==b.room)continue;const len=Math.hypot(a.x-b.x,a.y-b.y);
    if(len>.001&&distance<len){const k=distance/len;return {room:a.room,x:a.x+k*(b.x-a.x),y:a.y+k*(b.y-a.y),done:false};}distance-=len;}
  return {...points.at(-1),done:true};
}
function journey(from,to){
  if(from.room===to.room)return path(from.room,from,to);
  let parts=[],out=from;
  if(from.room!=='town'){const b=map.bounds(from.room);parts.push(...path(from.room,from,{x:b.w/2,y:b.h-20}));out=map.spot(from.room);}
  const exterior=to.room==='town'?to:map.spot(to.room);parts.push(...path('town',out,exterior));
  if(to.room!=='town'){const b=map.bounds(to.room);parts.push(...path(to.room,{x:b.w/2,y:b.h-20},to));}return parts;
}
function councilSeat(id,ids){
 const others=ids.filter(k=>k!=='chairman'&&k!=='dimon');
 const index=id==='chairman'?0:id==='dimon'?1:2+others.indexOf(id);
 const [x,y]=map.office.chairs[index]||[548+((index-8)%9)*25,205+Math.floor((index-8)/9)*17];
 return {room:'hq',x,y};
}
const routes=[
 ['isabel','cafe','fountain'],['lucas','chess','bobby-monument'],['ethan','hq','arcade'],['sophia','hq','candy'],['natalie','shop','candy'],['julian','arcade','cafe']
];
function ambient(s,seat,base){
 const i=routes.findIndex(p=>p[0]===seat.id);if(i<0||!s.get('roaming',true))return {...base,ambient:false};
 const [,first,last]=routes[i],start=map.spot(first),end=map.spot(last),period=240000,phase=(s.now()-s.get('founded')+i*39000)%period;
 const trip=phase<period/2?path('town',start,end):path('town',end,start),distance=(phase%(period/2))/1000*19;
 return {...at(trip,distance),ambient:true};
}
module.exports={councilSeat,ambient,journey,at,route};
