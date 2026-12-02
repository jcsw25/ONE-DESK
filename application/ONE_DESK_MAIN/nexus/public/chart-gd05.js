'use strict';
(()=>{
 const by=id=>document.getElementById(id),canvas=by('gdCanvas'),ctx=canvas.getContext('2d');
 let symbol='',range='1M',bars=[],selected=-1,request=0,info=null;
 function draw(){
  if(!canvas.clientWidth)return;
  const w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(devicePixelRatio||1,2);
  canvas.width=w*ratio;canvas.height=h*ratio;ctx.scale(ratio,ratio);ctx.fillStyle='#0d120e';ctx.fillRect(0,0,w,h);
  if(!bars.length)return;
  const right=w-72,top=22,bottom=h-32,low=Math.min(...bars.map(b=>b.low)),high=Math.max(...bars.map(b=>b.high)),pad=(high-low)*.06||1;
  const price=v=>v.toLocaleString('en-US',{maximumFractionDigits:Math.abs(v)<10?5:2});
  const y=v=>top+(high+pad-v)/(high-low+2*pad)*(bottom-top),step=right/bars.length;
  ctx.font='11px Consolas, monospace';ctx.textAlign='left';
  for(let i=0;i<=4;i++){const v=low+(high-low)*i/4,py=y(v);ctx.strokeStyle='#293223';ctx.beginPath();ctx.moveTo(0,py);ctx.lineTo(right,py);ctx.stroke();ctx.fillStyle='#aaba9d';ctx.fillText(price(v),right+6,py+4)}
  bars.forEach((b,i)=>{const x=(i+.5)*step;ctx.strokeStyle=ctx.fillStyle=b.close>=b.open?'#c4eb7a':'#cd8d7b';ctx.beginPath();ctx.moveTo(x,y(b.high));ctx.lineTo(x,y(b.low));ctx.stroke();ctx.fillRect(x-step*.29,Math.min(y(b.open),y(b.close)),Math.max(1,step*.58),Math.max(1,Math.abs(y(b.open)-y(b.close))))});
  const date=t=>new Date(t).toISOString().slice(0,range==='1D'||range==='5D'?16:10).replace('T',' ');
  ctx.fillStyle='#adb7a5';ctx.fillText(date(bars[0].time),3,h-8);ctx.textAlign='right';ctx.fillText(date(bars.at(-1).time),right,h-8);
  const idx=selected<0?bars.length-1:selected,b=bars[idx];if(!b)return;
  if(selected>=0){const x=(idx+.5)*step;ctx.strokeStyle='#e5eadb';ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,bottom);ctx.stroke();ctx.setLineDash([])}
  by('gdReadout').textContent=date(b.time)+' UTC   O '+price(b.open)+'   H '+price(b.high)+'   L '+price(b.low)+'   C '+price(b.close)+' '+(info.currency||'');
 }
 async function load(){
  const id=++request;canvas.marketEvidence=null;bars=[];selected=-1;draw();by('gdSource').textContent='Requesting observed bars…';by('gdReadout').textContent='';
  try{const r=await fetch('/api/gd05/history?'+new URLSearchParams({symbol,range}));const d=await r.json();if(id!==request)return;if(!r.ok)throw Error(d.error);
   info=d;bars=d.bars;canvas.marketEvidence={symbol,range,source:d.source,venue:d.venue,currency:d.currency,interval:d.interval,first:bars[0],latest:bars.slice(-5),high:Math.max(...bars.map(b=>b.high)),low:Math.min(...bars.map(b=>b.low))};by('gdSource').textContent=d.source+' · '+d.symbol+' · '+d.venue+' · '+d.interval+' bars · exchange delays may apply';draw()
  }catch(e){if(id===request)by('gdSource').textContent='Chart unavailable · '+e.message}
 }
 document.addEventListener('gd05:instrument',e=>{symbol=e.detail;load()});
 for(const b of by('gdRanges').querySelectorAll('[data-range]'))b.onclick=()=>{range=b.dataset.range;for(const t of by('gdRanges').querySelectorAll('[data-range]'))t.setAttribute('aria-pressed',String(t===b));load()};
 canvas.onpointermove=e=>{selected=Math.max(0,Math.min(bars.length-1,Math.floor(e.offsetX/(canvas.clientWidth-72)*bars.length)));draw()};
 canvas.onpointerleave=()=>{selected=-1;draw()};canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();selected=Math.max(0,Math.min(bars.length-1,(selected<0?bars.length-1:selected)+(e.key==='ArrowLeft'?-1:1)));draw()}};
 new ResizeObserver(draw).observe(canvas);
 setInterval(()=>{if(!document.hidden && canvas.getClientRects().length && symbol)load()},60000);
})();


