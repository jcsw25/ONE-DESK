'use strict';
(()=>{
 const base='/api/derivatives-v704';const by=id=>document.getElementById(id);const money=x=>Number.isFinite(Number(x))?'$'+Number(x).toLocaleString('en-US',{maximumFractionDigits:2,minimumFractionDigits:2}):'—';
 const price=x=>Number.isFinite(Number(x))?Number(x).toLocaleString('en-US',{maximumFractionDigits:6}):'—';
 const escape=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 let state=null,quote=null,bars=[],symbol='BTC',interval='1m',side='LONG',visible=65,hover=-1,pricePoll=null,chartPoll=null,active=false;
 function msg(t,err=false){const e=by('message');e.textContent=t;e.classList.toggle('error',!!err);}
 async function api(url,data){const r=await fetch(base+url,{method:data?'POST':'GET',cache:'no-store',headers:{'Content-Type':'application/json'},...(data?{body:JSON.stringify(data)}:{})});
  const j=await r.json();if(!r.ok||j?.error)throw Error(j?.error||'HTTP '+r.status);return j;}
 const tfButtons=[...document.querySelectorAll('[data-tf]')];
 function preview(){const n=Number(by('notional').value),l=Number(by('leverage').value),st=Number(by('stop').value);by('leverageOut').textContent=l+'×';
  by('previewMargin').textContent=n>0?money(n/l):'—';by('previewFee').textContent=n>0?money(n*.001):'—';by('previewRisk').textContent=n>0&&st>0?money(n*(st/100+.003)):'—';}
 function setSide(s){side=s;by('long').classList.toggle('selected',side==='LONG');by('short').classList.toggle('selected',side==='SHORT');by('place').textContent=state?.paper?.enabled?`PLACE ${side} PAPER ORDER`:'ENABLE PAPER MODE TO PLACE ORDER';}
 function positionPnl(x,paper){const obs=paper?.observations?.[x.symbol];const m=obs?.price;return Number.isFinite(m)&&Number.isFinite(x.quantity)&&Number.isFinite(x.entry)?money(x.quantity*(m-x.entry)*(x.side==='LONG'?1:-1)-x.quantity*m*.001):'UNVERIFIED';}
 function originTag(x){if(x?.researchLink?.ceoOrderReceiptId)return '<span class="originBadge agentOrigin">AGENT · DIMON ORDER</span>';const agent=Boolean(x?.researchLink)||x?.source==='AUTHORISED_HERMES_DERIVATIVES_PAPER';return agent?'<span class="originBadge agentOrigin">AGENT · MERIDIAN/CIRCUIT (LEGACY)</span>':'<span class="originBadge ownerOrigin">MANUAL · OWNER</span>';}
 function updateTicket(){const p=state?.paper;by('enable').textContent=p?.enabled?'Pause paper trading':p?.riskHalt?'RISK HALT':'Enable paper';by('place').disabled=!p?.enabled||!!p?.riskHalt||!quote;
  by('accountStatus').textContent=p?.riskHalt?'EXECUTION OUTCOME UNCERTAIN · EXECUTION HALTED':p?.enabled?'Paper enabled':'Paper paused';setSide(side);
  by('health').textContent=p?.riskHalt?'RISK HALT':quote?'PUBLIC SOURCE OBSERVED':'NO VERIFIED QUOTE';
 }
 async function loadStatus(){try{state=await api('/status');const p=state.paper;
  by('equity').textContent=money(p.paperEquityUsd);by('balance').textContent=money(p.balanceUsd);by('upl').textContent=money(p.unrealizedUsd);
  by('available').textContent=money(p.availableMarginUsd);by('maintenance').textContent=money(p.maintenanceMarginUsd);
  by('usage').textContent='Used '+money(p.usedMarginUsd)+' / reserved '+money(p.reservedMarginUsd);
  by('quality').textContent=p.riskHalt?'Trading halted: uncertain price path. Review positions; do not assume any unverified profit.':'Synthetic fills, no settled venue funding. Results remain provisional.';
  by('positions').innerHTML=p.positions?.length?p.positions.map(x=>`<tr><td>${escape(x.symbol)}-PERP</td><td class="${x.side==='LONG'?'positive':'negative'}">${escape(x.side)}</td><td>${money(x.notionalUsd)}</td><td>${x.leverage}×</td><td>${price(x.entry)}</td><td>${price(x.stop)} / ${price(x.take)}</td><td>${originTag(x)}</td><td>${positionPnl(x,p)}</td><td>${x.observationGapUncertain?'UNCERTAIN':'PAPER MODEL'}</td><td class="positionActions"><button type="button" data-review-position="${escape(x.id)}" data-review-symbol="${escape(x.symbol)}" title="Request one real Hermes review from Dimon (requires confirmation)">Ask Dimon</button> <button type="button" data-close="${escape(x.symbol)}">Close paper</button></td></tr>`).join(''):'<tr><td colspan="10">No open fictional positions</td></tr>';
  by('orders').innerHTML=p.orders?.length?p.orders.slice(0,30).map(x=>`<tr><td>${escape(x.symbol)}</td><td>${escape(x.type)}</td><td class="${x.side==='LONG'?'positive':'negative'}">${escape(x.side)}</td><td>${money(x.notionalUsd)}</td><td>${originTag(x)}</td><td>${escape(x.status)}</td><td>${x.status==='PENDING'?`<button type="button" data-cancel="${escape(x.id)}">Cancel</button>`:'—'}</td></tr>`).join(''):'<tr><td colspan="7">No fictional orders</td></tr>';
  const closes=(p.events||[]).filter(e=>e.kind==='CLOSE').slice(0,25);const history=by('tradeHistory');
  if(history)history.innerHTML=closes.length?closes.map(e=>{const x=e.data||{};return `<tr><td>${escape(e.at||'—')}</td><td>${escape(x.symbol||'—')}</td><td>${originTag(x)}</td><td>${money(x.roundTripNetUsd??x.netUsd)}</td><td>${escape(x.performanceStatus||'PROVISIONAL')}</td></tr>`;}).join(''):'<tr><td colspan="5">No closed positions yet</td></tr>';
  const manual=(p.orders||[]).filter(x=>!x.researchLink&&x.source!=='AUTHORISED_HERMES_DERIVATIVES_PAPER').length;const agent=(p.orders||[]).filter(x=>!!x.researchLink||x.source==='AUTHORISED_HERMES_DERIVATIVES_PAPER').length;
  by('tradeOriginSummary').textContent='Recorded orders · '+manual+' manual / '+agent+' agent';
  updateTicket();
 }catch(e){msg('Account status unavailable: '+e.message,true);by('health').textContent='ACCOUNT UNAVAILABLE';by('place').disabled=true;}}
 async function loadQuote(){const selected=symbol;try{const data=await api('/quote/'+encodeURIComponent(symbol));if(data.symbol!==symbol)return;quote=data;
  by('mark').textContent=money(data.markPx);by('bid').textContent=money(data.bid);by('ask').textContent=money(data.ask);
  by('funding').textContent=Number.isFinite(data.fundingRate)?(data.fundingRate*100).toFixed(5)+'%':'—';
  by('oi').textContent=Number.isFinite(data.openInterestBase)?price(data.openInterestBase)+' '+symbol:'—';
  by('marketTime').textContent='Observed order book: '+new Date(data.at).toLocaleString()+' · context mark has no exchange timestamp';
  updateTicket();
 }catch(e){if(selected!==symbol)return;quote=null;by('mark').textContent='Unavailable';by('health').textContent='PUBLIC MARKET OFFLINE';by('place').disabled=true;msg('Verified derivatives quote unavailable: '+e.message+'. Paper orders remain blocked.',true);}}
 async function loadCandles(){const selected=symbol,period=interval;try{const data=await api('/candles/'+encodeURIComponent(symbol)+'?interval='+encodeURIComponent(interval));if(symbol!==selected||interval!==period)return;bars=data.bars||[];hover=-1;render();}
  catch(e){if(symbol!==selected||interval!==period)return;bars=[];hover=-1;render();msg('Historical perpetual chart unavailable: '+e.message,true);}}
 const sma=(values,p)=>values.map((_,i)=>i<p-1?null:values.slice(i-p+1,i+1).reduce((a,b)=>a+b,0)/p);
 const ema=(values,p)=>{const a=2/(p+1),out=[];let prev=null;for(let i=0;i<values.length;i++){prev=prev===null?values[i]:a*values[i]+(1-a)*prev;out.push(i<p-1?null:prev);}return out;};
 const rsi=(values,p=14)=>{let gain=0,loss=0;const out=Array(values.length).fill(null);for(let i=1;i<values.length;i++){
  const d=values[i]-values[i-1];if(i<=p){gain+=Math.max(0,d);loss+=Math.max(0,-d);if(i===p){gain/=p;loss/=p;out[i]=loss===0?100:100-100/(1+gain/loss);}}
  else {gain=(gain*(p-1)+Math.max(0,d))/p;loss=(loss*(p-1)+Math.max(0,-d))/p;out[i]=loss===0?100:100-100/(1+gain/loss);}
 }return out;};
 function surface(canvas){const w=canvas.getBoundingClientRect().width,h=canvas.getBoundingClientRect().height;if(w<=0||h<=0)return null;const dpr=Math.min(2,window.devicePixelRatio||1),nw=Math.round(w*dpr),nh=Math.round(h*dpr);if(canvas.width!==nw||canvas.height!==nh){canvas.width=nw;canvas.height=nh;}
  const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);return {c,w,h};}
 function blank(canvas,text){const o=surface(canvas);if(!o)return;const {c,w,h}=o;c.fillStyle='#86a8bd';c.font='13px system-ui';c.textAlign='center';c.fillText(text,w/2,h/2);}
 function render(){const main=by('candles'),vol=by('volume'),osc=by('rsiCanvas');if(!bars.length){blank(main,'No completed provider candles available');blank(vol,'No verified volume');if(!by('rsiRow').hidden)blank(osc,'RSI unavailable');return;}
  const start=Math.max(0,bars.length-visible),data=bars.slice(start),out=surface(main),vout=surface(vol);if(!out||!vout)return;
  const {c,w,h}=out;const left=12,right=72,top=12,bottom=22,CW=Math.max(20,w-left-right),CH=h-top-bottom;
  const lo=Math.min(...data.map(b=>b.low)),hi=Math.max(...data.map(b=>b.high));let pad=Math.max(.001,(hi-lo)*.08),min=lo-pad,max=hi+pad;
  const y=p=>top+(max-p)/(max-min)*CH,step=CW/data.length, x=i=>left+(i+.5)*step;
  c.strokeStyle='#1d3647';c.lineWidth=1;c.fillStyle='#7897aa';c.font='10px monospace';c.textAlign='left';
  for(let i=0;i<=5;i++){const yp=top+i*CH/5;c.beginPath();c.moveTo(left,yp);c.lineTo(w-right+10,yp);c.stroke();c.fillText(price(max-i*(max-min)/5),w-right+13,yp+3);}
  for(let i=0;i<data.length;i++){const b=data[i],xx=x(i),up=b.close>=b.open,col=up?'#49c9ae':'#e67c88';c.strokeStyle=col;c.fillStyle=col;
   c.beginPath();c.moveTo(xx,y(b.low));c.lineTo(xx,y(b.high));c.stroke();const yc=y(Math.max(b.open,b.close)),bh=Math.max(1,Math.abs(y(b.close)-y(b.open)));
   c.fillRect(xx-Math.max(1,step*.3),yc,Math.max(2,step*.6),bh);}
  const full=bars.map(b=>b.close),s=by('sma').checked?sma(full,20):[],e=by('ema').checked?ema(full,20):[];
  function draw(line,col){c.strokeStyle=col;c.lineWidth=1.6;c.beginPath();let pen=false;
   for(let i=0;i<data.length;i++){const p=line[start+i];if(!Number.isFinite(p)){pen=false;continue;}if(!pen){c.moveTo(x(i),y(p));pen=true;}else c.lineTo(x(i),y(p));}c.stroke();}
  if(s.length)draw(s,'#f2c777');if(e.length)draw(e,'#73a7fa');
  if(hover>=0&&hover<data.length){const xx=x(hover),b=data[hover];c.strokeStyle='#7e9eb9';c.setLineDash([3,3]);c.beginPath();c.moveTo(xx,top);c.lineTo(xx,h-bottom);c.stroke();c.setLineDash([]);
   by('crosshair').textContent=new Date(b.time).toLocaleString()+' | O '+price(b.open)+' H '+price(b.high)+' L '+price(b.low)+' C '+price(b.close)+' | Volume '+price(b.volume);}
  else by('crosshair').textContent='Move over candles to inspect actual provider OHLCV. Mouse wheel zooms; use +/− buttons on touch.';
  const vc=vout.c,vh=vout.h,vw=vout.w,vmax=Math.max(1,...data.map(b=>b.volume)),volumeCH=vh-10;
  for(let i=0;i<data.length;i++){const b=data[i];vc.fillStyle=b.close>=b.open?'#317e73':'#94535e';vc.fillRect(x(i)-Math.max(1,step*.3),vh-b.volume/vmax*volumeCH,Math.max(2,step*.6),b.volume/vmax*volumeCH);}
  by('rsiRow').hidden=!by('rsi').checked;if(!by('rsi').checked)return;
  const ro=surface(osc);if(!ro)return;const r=ro.c,rh=ro.h,rvals=rsi(full);
  for(const t of [30,70]){r.setLineDash([3,4]);r.strokeStyle=t===70?'#825b53':'#36796e';r.beginPath();r.moveTo(8,rh*(1-t/100));r.lineTo(ro.w-8,rh*(1-t/100));r.stroke();r.setLineDash([]);}
  r.strokeStyle='#a1bff1';r.lineWidth=1.7;r.beginPath();let started=false;
  for(let i=0;i<data.length;i++){const val=rvals[start+i];if(val===null)continue;const yp=rh*(1-val/100);if(!started){r.moveTo(x(i),yp);started=true;}else r.lineTo(x(i),yp);}r.stroke();
 }
 function updateLimit(){const on=by('orderType').value==='LIMIT';by('limitRow').hidden=!on;by('limitPx').required=on;if(on&&quote&&!by('limitPx').value)by('limitPx').value=quote.markPx;}
 by('symbol').addEventListener('change',()=>{symbol=by('symbol').value;quote=null;bars=[];render();loadQuote();loadCandles();});
 tfButtons.forEach(b=>b.addEventListener('click',()=>{interval=b.dataset.tf;tfButtons.forEach(x=>x.classList.toggle('active',x===b));loadCandles();}));
 ['sma','ema','rsi'].forEach(x=>by(x).addEventListener('change',render));
 by('zoomOut').addEventListener('click',()=>{visible=Math.min(180,visible+15);render();});
 by('zoomIn').addEventListener('click',()=>{visible=Math.max(15,visible-15);render();});
 by('reloadChart').addEventListener('click',loadCandles);
 by('candles').addEventListener('pointermove',e=>{if(!bars.length)return;const width=by('candles').getBoundingClientRect().width,shown=Math.min(visible,bars.length);
  hover=Math.max(0,Math.min(shown-1,Math.floor((e.offsetX-12)/(width-84)*shown)));render();});
 by('candles').addEventListener('pointerleave',()=>{hover=-1;render();});
 by('candles').addEventListener('wheel',e=>{e.preventDefault();visible=Math.min(180,Math.max(15,visible+(e.deltaY>0?8:-8)));render();},{passive:false});
 window.addEventListener('resize',render);
 by('long').addEventListener('click',()=>setSide('LONG'));by('short').addEventListener('click',()=>setSide('SHORT'));
 by('orderType').addEventListener('change',updateLimit);['notional','stop','leverage'].forEach(x=>by(x).addEventListener('input',preview));
 by('enable').addEventListener('click',async()=>{try{const on=!state?.paper?.enabled;
  if(on&&!confirm('Enable a completely FICTIONAL, separate derivatives-referenced account? Paper results are provisional and not broker executable.'))return;
  await api('/paper/control',{enabled:on,acknowledge:'SIMULATION ONLY'});await loadStatus();msg('Derivatives-referenced fictional paper trading '+(on?'enabled':'paused')+'.');}catch(e){msg(e.message,true);}});
 by('orderForm').addEventListener('submit',async e=>{e.preventDefault();const request={symbol,side,type:by('orderType').value,notionalUsd:Number(by('notional').value),leverage:Number(by('leverage').value),
  stopPct:Number(by('stop').value),takePct:Number(by('take').value),clientOrderId:'paper-v704-'+(crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2).padEnd(20,'0'))};
  if(request.type==='LIMIT')request.limitPrice=Number(by('limitPx').value);
  if(!confirm('Place '+request.side+' '+request.type+' for '+money(request.notionalUsd)+' at '+request.leverage+'× on the SEPARATE fictional account? This is not an exchange order.'))return;
  by('place').disabled=true;try{const result=await api('/paper/order',{...request,confirm:'PAPER ORDER'});msg('Paper order '+result.order.status+' · '+result.order.id+' · simulated, not exchange-confirmed.');await loadStatus();}
   catch(err){msg('Paper order not accepted: '+err.message,true);await loadStatus();}});
 by('observe').addEventListener('click',async()=>{try{await api('/paper/observe',{confirm:'OBSERVE DERIVATIVES PAPER'});await Promise.all([loadQuote(),loadStatus()]);msg('Latest observed perpetual marks checked. No intervening price path was invented.');}catch(e){msg(e.message,true);}});
 by('refresh').addEventListener('click',loadStatus);
 by('positions').addEventListener('click',async e=>{const symbol=e.target.closest('[data-close]')?.dataset.close;if(!symbol)return;
  const uncertain=!!state?.paper?.riskHalt;const phrase=uncertain?'CLOSE UNVERIFIED PAPER POSITION':'CLOSE PAPER POSITION';
  if(!confirm(uncertain?'WARNING: The intervening price path is UNKNOWN. Close the paper position using a new observed book with UNVERIFIED outcome?':'Close '+symbol+' fictional position at a synthetic current book price?'))return;
  try{const x=await api('/paper/close',{symbol,confirm:phrase});msg('Paper close '+x.close.performanceStatus+' · assumed net '+money(x.close.netUsd)+' (not exchange-confirmed).');await loadStatus();}
  catch(err){msg(err.message,true);}});
 by('orders').addEventListener('click',async e=>{const id=e.target.closest('[data-cancel]')?.dataset.cancel;if(!id)return;
  if(!confirm('Cancel this FICTIONAL pending order?'))return;
  try{await api('/paper/cancel',{id,confirm:'CANCEL PAPER ORDER'});await loadStatus();msg('Pending paper order cancelled.');}catch(err){msg(err.message,true);}});
 by('audit').addEventListener('click',async()=>{try{const x=await api('/audit');by('auditStatus').textContent=x.reconciliation.status+' · '+x.reconciliation.eventsChecked+' journal events · '+x.performance.provisionalCloses+' provisional closed trades · '+x.performance.uncertainCloses+' uncertain outcomes';
  if(x.reconciliation.status!=='RECONCILED')msg('Ledger integrity discrepancy: '+x.reconciliation.errors.join('; '),true);
  else msg('Financial journal arithmetic reconciles. This does not verify simulated fills, venue funding or profitability.');}
  catch(e){by('auditStatus').textContent='Audit failed';msg('Audit could not run: '+e.message,true);}});
 let directory=Array.from(by('symbol').options,o=>o.value);
 function filterContracts(){
  const term=by('contractFilter').value.trim().toLowerCase();
  const matches=directory.filter(s=>s.toLowerCase().includes(term));
  by('symbol').replaceChildren(...[...new Set([symbol,...matches])].map(s=>new Option(s,s,false,s===symbol)));
 }
 async function loadDirectory(){
  try{const data=await api('/markets');directory=data.symbols;filterContracts();
   by('contractDirectoryStatus').textContent=directory.length+' listed contracts. Choose a contract in the Market selector.'+(data.unavailable.length?' Coverage incomplete: '+data.unavailable.join(', '):'');
  }catch{by('contractDirectoryStatus').textContent='Market directory unavailable. Retry with Refresh markets. Orders still require a fresh book.';}
 }
 by('contractFilter').addEventListener('input',filterContracts);
 by('marketDirectoryRefresh').addEventListener('click',loadDirectory);
 loadDirectory();
 preview();updateLimit();render();
 async function first(){if(active)return;active=true;await loadStatus();await Promise.all([loadQuote(),loadCandles()]);pricePoll=setInterval(()=>{void loadQuote();void loadStatus();},10000);chartPoll=setInterval(()=>void loadCandles(),60000);}
 first();window.addEventListener('beforeunload',()=>{clearInterval(pricePoll);clearInterval(chartPoll);});
})();
