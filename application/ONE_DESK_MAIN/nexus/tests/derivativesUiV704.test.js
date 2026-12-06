'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const HTML=fs.readFileSync(path.join(__dirname,'../public/derivatives-terminal-v704.html'),'utf8');
const CODE=fs.readFileSync(path.join(__dirname,'../public/derivatives-terminal-v704.js'),'utf8');
const flush=async()=>{for(let i=0;i<14;i++)await new Promise(r=>setImmediate(r));};
function bootstrap(){
 const ids=[...HTML.matchAll(/\bid="([a-zA-Z0-9_-]+)"/g)].map(m=>m[1]);const elements=new Map(),tf=[];let paint=0;
 function make(id){const listeners=new Map(),classes=new Set();
  const e={id,options:[],replaceChildren(...items){this.options=items;},checked:id==='sma'||id==='ema',hidden:false,disabled:false,value:({symbol:'BTC',orderType:'MARKET',notional:'1000',leverage:'5',stop:'1',take:'2'})[id]||'',
   textContent:'',innerHTML:'',dataset:{},getBoundingClientRect(){return {width:820,height:id==='candles'?330:id==='volume'?65:65}},
   getContext(){return {setTransform(){},clearRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){paint++},fillRect(){paint++},fillText(){paint++},setLineDash(){},
    fillStyle:'',strokeStyle:'',font:'',textAlign:'',lineWidth:1}},
   addEventListener(type,fn){(listeners.get(type)||listeners.set(type,[]).get(type)).push(fn)},
   async fire(type,more={}){for(const fn of listeners.get(type)||[])await fn({target:e,preventDefault(){},offsetX:100,deltaY:1,...more})},
   click(){return e.fire('click')},classList:{toggle(cls,on){if(on)classes.add(cls);else classes.delete(cls)},contains(cls){return classes.has(cls)}}};
  return e;}
 for(const id of ids)elements.set(id,make(id));
 for(const name of ['1m','5m','15m','1h','4h','1d']){const e=make('tf-'+name);e.dataset.tf=name;tf.push(e);}
 const markets={status:{release:'v7.0.4',paper:{balanceUsd:100000,paperEquityUsd:100000,unrealizedUsd:0,availableMarginUsd:100000,usedMarginUsd:0,reservedMarginUsd:0,maintenanceMarginUsd:0,enabled:true,riskHalt:false,positions:[],orders:[]}},
  quote:{symbol:'BTC',marketType:'PERPETUAL',provider:'Hyperliquid public perpetuals',markPx:95000,bid:94999,ask:95001,fundingRate:.0001,openInterestBase:100000,at:new Date().toISOString(),status:'OBSERVED_PUBLIC_PERP_SNAPSHOT'},
  candles:{marketType:'PERPETUAL',bars:Array.from({length:80},(_,i)=>({time:Date.now()-(80-i)*60000,open:95000+i*2,high:95040+i*2,low:94950+i*2,close:95012+i*2,volume:1000+i}))}};
 const calls=[];const winListeners=new Map();
 const sandbox={document:{getElementById(id){if(!elements.has(id))throw Error('Unknown DOM id '+id);return elements.get(id)},querySelectorAll(selector){if(selector==='[data-tf]')return tf;throw Error('Bad selector '+selector)}},
  window:{devicePixelRatio:1,addEventListener(n,f){winListeners.set(n,f)}},
  fetch:async(url,options={})=>{calls.push({url,options});let value;if(url.endsWith('/status'))value=markets.status;
   else if(url.endsWith('/markets'))value={symbols:['BTC','XRP'],unavailable:[]};else if(url.includes('/quote/'))value=markets.quote;else if(url.includes('/candles/'))value=markets.candles;
   else if(url.endsWith('/audit'))value={reconciliation:{status:'RECONCILED',eventsChecked:5,errors:[]},performance:{provisionalCloses:0,uncertainCloses:0}};
   else if(url.endsWith('/paper/order'))value={order:{id:'paper-123',status:'FILLED'}};
   else if(url.endsWith('/paper/control'))value={enabled:true};else if(url.endsWith('/paper/observe'))value={status:'OBSERVED'};else value={};
   return {ok:true,json:async()=>value};},
  Option:class {constructor(text,value){this.text=text;this.value=value;}},setInterval:()=>42,clearInterval(){},crypto:{randomUUID:()=> '00000000-0000-4000-8000-000000000001'},confirm:()=>true,console,Number,Date,Math,Promise,encodeURIComponent};
 vm.createContext(sandbox);vm.runInContext(CODE,sandbox,{filename:'derivatives-terminal-v704.js'});
 return {elements,tf,paint:()=>paint,calls,sandbox};
}
test('actual derivatives terminal script boots, paints historical candles, volume and overlays using fixture API',async()=>{
 const x=bootstrap();await flush();
 assert.equal(x.elements.get('equity').textContent,'$100,000.00');assert.equal(x.elements.get('mark').textContent,'$95,000.00');
 assert(x.paint()>10,'canvas draw calls expected');assert.equal(x.elements.get('place').disabled,false);
 assert(x.calls.some(c=>c.url.endsWith('/api/derivatives-v704/status')));assert(x.calls.some(c=>c.url.includes('/candles/BTC')));
 await x.tf[2].click();await flush();assert(x.tf[2].classList.contains('active'));assert(x.calls.some(c=>c.url.includes('interval=15m')));
 x.elements.get('rsi').checked=true;await x.elements.get('rsi').fire('change');assert.equal(x.elements.get('rsiRow').hidden,false);
 x.elements.get('leverage').value='25';await x.elements.get('leverage').fire('input');assert.equal(x.elements.get('leverageOut').textContent,'25×');
});
test('actual derivatives terminal order and audit buttons dispatch explicit paper-only routes',async()=>{
 const x=bootstrap();await flush();await x.elements.get('orderForm').fire('submit');await flush();
 assert(x.calls.some(c=>c.url.endsWith('/paper/order')&&JSON.parse(c.options.body).confirm==='PAPER ORDER'));
 await x.elements.get('audit').click();await flush();assert.match(x.elements.get('auditStatus').textContent,/RECONCILED/);
});

