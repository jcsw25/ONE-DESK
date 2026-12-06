'use strict';
(()=>{
 const by=id=>document.getElementById(id),canvas=by('gdCanvas'),ctx=canvas.getContext('2d');
 let symbol='',range=new URLSearchParams(location.search).get('range')||'1M',bars=[],selected=-1,request=0,info=null;
 function draw(){
  if(!canvas.clientWidth)return;
  const w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(devicePixelRatio||1,2);
  canvas.width=w*ratio;canvas.height=h*ratio;ctx.scale(ratio,ratio);ctx.fillStyle='#0c151c';ctx.fillRect(0,0,w,h);
  if(!bars.length)return;
  const right=w-72,top=22,bottom=h-(by('caseVolume')?.checked?Math.max(38,h*.23):32),low=Math.min(...bars.map(b=>b.low)),high=Math.max(...bars.map(b=>b.high)),pad=(high-low)*.06||1;
  const price=v=>v.toLocaleString('en-US',{maximumFractionDigits:Math.abs(v)<10?5:2});
  const y=v=>top+(high+pad-v)/(high-low+2*pad)*(bottom-top),step=right/bars.length;
  ctx.font='11px Consolas, monospace';ctx.textAlign='left';
  for(let i=0;i<=4;i++){const v=low+(high-low)*i/4,py=y(v);ctx.strokeStyle='#273740';ctx.beginPath();ctx.moveTo(0,py);ctx.lineTo(right,py);ctx.stroke();ctx.fillStyle='#99b1bd';ctx.fillText(price(v),right+6,py+4)}
  bars.forEach((b,i)=>{const x=(i+.5)*step;ctx.strokeStyle=ctx.fillStyle=b.close>=b.open?'#73d4c3':'#df998a';ctx.beginPath();ctx.moveTo(x,y(b.high));ctx.lineTo(x,y(b.low));ctx.stroke();ctx.fillRect(x-step*.29,Math.min(y(b.open),y(b.close)),Math.max(1,step*.58),Math.max(1,Math.abs(y(b.open)-y(b.close))))});
  const volumes=bars.map(b=>Number.isFinite(b.volume)?b.volume:0),vmax=Math.max(...volumes);
  if(by('caseVolume')?.checked&&vmax>0){bars.forEach((b,i)=>{const vol=volumes[i]/vmax*(h-bottom-18);ctx.fillStyle=b.close>=b.open?'#427567':'#865665';ctx.fillRect(i*step,h-15-vol,Math.max(1,step*.65),vol);});}
  for(const [control,color] of [['caseSma','#d6bb78'],['caseEma','#a998ff']]){
   if(!by(control)?.checked||bars.length<20)continue;
   let sum=0,ema=0;ctx.beginPath();ctx.strokeStyle=color;for(let i=0;i<bars.length;i++){sum+=bars[i].close;if(i>=20)sum-=bars[i-20].close;
    if(i<19)continue;ema=i===19?sum/20:bars[i].close*2/21+ema*19/21;const v=control==='caseSma'?sum/20:ema;ctx[i===19?'moveTo':'lineTo']((i+.5)*step,y(v));}ctx.stroke();
  }
  const date=t=>new Date(t).toISOString().slice(0,range==='1D'||range==='5D'?16:10).replace('T',' ');
  ctx.fillStyle='#adb7a5';ctx.fillText(date(bars[0].time),3,h-8);ctx.textAlign='right';ctx.fillText(date(bars.at(-1).time),right,h-8);
  const idx=selected<0?bars.length-1:selected,b=bars[idx];if(!b)return;
  if(selected>=0){const x=(idx+.5)*step;ctx.strokeStyle='#e5eadb';ctx.setLineDash([3,4]);ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,bottom);ctx.stroke();ctx.setLineDash([])}
  by('gdReadout').textContent=date(b.time)+' UTC   O '+price(b.open)+'   H '+price(b.high)+'   L '+price(b.low)+'   C '+price(b.close)+' '+(info.currency||'')+(by('caseVolume')?.checked?' · Vol '+(Number.isFinite(b.volume)?b.volume.toLocaleString():'unavailable'):'');
 }
 async function load(){
  const id=++request;canvas.marketEvidence=null;bars=[];selected=-1;draw();by('gdSource').textContent='Requesting observed bars…';by('gdReadout').textContent='';
  try{const r=canvas.seriesSource?await canvas.seriesSource(symbol,range):await fetch('/api/gd05/history?'+new URLSearchParams({symbol,range}));const d=await r.json();if(id!==request)return;if(!r.ok)throw Error(d.error||'Source unavailable');
   info=d;bars=d.bars;canvas.marketEvidence={symbol,range,source:d.source,venue:d.venue,currency:d.currency,interval:d.interval,first:bars[0],latest:bars.slice(-5),high:Math.max(...bars.map(b=>b.high)),low:Math.min(...bars.map(b=>b.low))};by('gdSource').textContent=d.source+' · '+d.symbol+' · '+d.venue+' · '+d.interval+' bars · last '+new Date(bars.at(-1).time).toLocaleString()+' · retrieved '+new Date(d.retrievedAt).toLocaleTimeString()+(d.refreshError?' · Last saved observations. Refresh failed: '+d.refreshError:' · exchange delays may apply');draw()
  }catch(e){if(id===request)by('gdSource').textContent='Chart unavailable · '+e.message}
 }
 document.addEventListener('gd05:instrument',e=>{symbol=e.detail;load()});
 for(const b of by('gdRanges').querySelectorAll('[data-range]'))b.onclick=()=>{range=b.dataset.range;for(const t of by('gdRanges').querySelectorAll('[data-range]'))t.setAttribute('aria-pressed',String(t===b));load()};
 canvas.onpointermove=e=>{selected=Math.max(0,Math.min(bars.length-1,Math.floor(e.offsetX/(canvas.clientWidth-72)*bars.length)));draw()};
 canvas.onpointerleave=()=>{selected=-1;draw()};canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();selected=Math.max(0,Math.min(bars.length-1,(selected<0?bars.length-1:selected)+(e.key==='ArrowLeft'?-1:1)));draw()}};
 for(const id of ['caseVolume','caseSma','caseEma'])by(id)?.addEventListener('change',draw);
 new ResizeObserver(draw).observe(canvas);
 setInterval(()=>{if(!document.hidden && canvas.getClientRects().length && symbol)load()},60000);
})();


