/* Shared map coordinates. Distances are in town pixels, measured at ground level. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.TownMap=factory();})(globalThis,()=>{
  'use strict';
  const width=1152,height=992;
  const places=[
    {id:'cafe',name:'Lotus Café',subtitle:'Coffee & company',x:195,y:206,w:170,h:168},
    {id:'hq',name:'ONE DESK Headquarters',subtitle:'Executive offices & meeting room',x:590,y:198,w:246,h:190},
    {id:'chess',name:'The Chess Club',subtitle:'Blitz, rapid & live boards',x:934,y:211,w:184,h:158},
    {id:'arcade',name:'Starfall Arcade',subtitle:'Pool & memory games',x:178,y:540,w:176,h:168},
    {id:'bobby-monument',name:'Chairman’s Square',subtitle:'Bobby’s bronze monument',x:511,y:458,w:65,h:88,outdoor:true},
    {id:'fountain',name:'The Fountain',subtitle:'Central garden',x:380,y:489,w:65,h:58,outdoor:true},
    {id:'candy',name:'Candy’s Garden',subtitle:'Roses, hydrangeas & peonies',x:853,y:520,w:82,h:145,outdoor:true},
    {id:'shop',name:'Candy Room',subtitle:'Confectionery from around the world',x:195,y:842,w:163,h:161},
    {id:'hall',name:'Hall of Fame and Shame',subtitle:'Paper positions, performance & lessons',x:550,y:851,w:211,h:183},
    {id:'tower',name:'Hale’s Watchtower',subtitle:'Private Officer station',x:931,y:852,w:156,h:202}
  ];
  const rooms=new Set(places.filter(p=>!p.outdoor).map(p=>p.id));
  const inHQ={w:800,h:534};
  const office={
    chairman:{room:'hq',x:148,y:134},dimon:{room:'hq',x:402,y:134},
    meeting:{x:652,y:190},ideas:{x:642,y:300},
    chairs:[[644,132],[677,132],[610,132],[710,132],[610,178],[643,178],[677,178],[711,178]],
    desks:[126,186,269,322,400,425]
  };
  const limit=(n,a,b)=>Math.max(a,Math.min(b,n));
  function bounds(room){return room==='town'?{w:width,h:height}:room==='hq'?inHQ:{w:494,h:330};}
  function spot(id){const p=places.find(e=>e.id===id);return p&&{room:'town',x:p.x,y:p.y+19};}
  function blocked(room,x,y){
    const b=bounds(room);
    if(x<12||y<15||x>b.w-12||y>b.h-10)return true;
    if(room==='town')return places.some(p=>Math.abs(x-p.x)<p.w*.37&&y>p.y-Math.min(p.h*.59,85)&&y<p.y+1);
    if(room==='hq'){
      if(x<20||x>777||y<98)return true;
      if(y<185&&((x>254&&x<276)||(x>506&&x<530)))return true;
      if(y>223&&y<372&&x>480&&x<514&&!(y>=288&&y<=324))return true;
      if(y>393&&y<457&&(x<336||x>457))return true;
      if(y>141&&y<162&&x>582&&x<737)return true;
      if(y>245&&y<268||y>312&&y<334)return [[91,214],[240,346],[365,444]].some(([l,r])=>x>l&&x<r);
      return false;
    }
    return false;
  }
  const gardens=[{r:43,n:32,color:'#f68b9e',kind:'rose'},{r:67,n:47,color:'#a5a2fa',kind:'hydrangea'},{r:91,n:61,color:'#fec4d5',kind:'peony'}];
  const exhibits=[['Japan','Sakura mochi'],['Korea','Yakgwa honey biscuits'],['France','Rose macarons'],['Australia','Chocolate freckles'],['Belgium','Pralines'],['Sweden','Gummy berries']];
  const home={room:'town',x:555,y:277};
  return {width,height,places,rooms,bounds,limit,spot,blocked,office,gardens,exhibits,home};
});
