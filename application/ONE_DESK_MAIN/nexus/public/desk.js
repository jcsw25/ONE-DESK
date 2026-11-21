'use strict';
const $ = id => document.getElementById(id);
const universe = {
  Crypto:[['COINBASE:BTCUSD','Bitcoin','BTC-USD'],['COINBASE:ETHUSD','Ethereum','ETH-USD'],['COINBASE:SOLUSD','Solana','SOL-USD'],['COINBASE:DOGEUSD','Dogecoin','DOGE-USD']],
  'Stocks and ETFs':[['NASDAQ:AAPL','Apple'],['NASDAQ:NVDA','Nvidia'],['NASDAQ:MSFT','Microsoft'],['NASDAQ:TSLA','Tesla'],['AMEX:SPY','S&P 500 ETF'],['NASDAQ:QQQ','Nasdaq-100 ETF'],['ASX:BHP','BHP'],['ASX:CBA','Commonwealth Bank']],
  Metals:[['OANDA:XAUUSD','Gold'],['OANDA:XAGUSD','Silver'],['NYMEX:PL1!','Platinum futures'],['COMEX:HG1!','Copper futures']],
  'FX and energy':[['OANDA:AUDUSD','AUD/USD'],['OANDA:EURUSD','EUR/USD'],['NYMEX:CL1!','WTI crude futures']]
};
const roles = [
  ['Maya','Technical analysis'],['Dex','Derivatives & liquidity'],['Sana','Macro & news'],
  ['Quinn','Quantitative statistics'],['Leo','Bull case'],['Rhea','Bear case'],
  ['Vera','Adversarial review'],['Omar','Portfolio risk'],['Ada','Decision coordinator'],
  ['Inez','Performance auditor'],['Nia','Market alerts']
];
const entries = new Map();
for(const [group,items] of Object.entries(universe)){
  const optgroup=document.createElement('optgroup'); optgroup.label=group;
  for(const item of items){entries.set(item[0],item);optgroup.append(new Option(item[1]+' · '+item[0].split(':')[1],item[0]));}
  $('ticker').append(optgroup);
}
let selected, controller, cycle, monitor, lastBars=[], lastQuote=null, quotesEndpoint='/api/desk';
function avatar(i,state){return '/portraits/'+encodeURIComponent(roles[i]?.[0]||'Bobby')+'.svg';}
function render(readings){
  $('agents').replaceChildren(...[['good','Supportive'],['medium','Mixed / awaiting data'],['bad','Adverse']].map(([state,label])=>{
    const cluster=document.createElement('section');cluster.className='stance';cluster.dataset.state=state;
    const members=roles.map(([name,role],i)=>({name,role,i,reading:readings[i]}))
      .filter(agent=>agent.reading[0]===state);
    const heading=document.createElement('h3');heading.className=state;heading.textContent=label+' · '+members.length;
    cluster.append(heading);
    for(const {name,role,i,reading} of members){
      const card=document.createElement('article');card.className='agent';
      const img=new Image();img.src=avatar(i,state);img.alt='';
      const title=document.createElement('h4');title.textContent=name;
      const subtitle=document.createElement('p');subtitle.className='role';subtitle.textContent=role;
      const text=document.createElement('p');text.className='reading '+state;text.textContent=reading[1];
      card.append(img,title,subtitle,text);cluster.append(card);
    }
    return cluster;
  }));
}
function line(parent,title,detail,url){
  const entry=document.createElement('div');entry.className='activity';
  const heading=document.createElement(url?'a':'strong');heading.textContent=title;
  if(url){heading.href=url;heading.target='_blank';heading.rel='noopener noreferrer';}
  const body=document.createElement('p');body.textContent=detail;
  entry.append(heading,body);$(parent).append(entry);
}
function wire(notes, timestamp){
  $('wire').replaceChildren();
  $('wire-meta').textContent=timestamp?'Latest completed daily bar opened '+new Date(timestamp*1000).toISOString().slice(0,10)+' UTC':'Selected ticker · waiting for covered data';
  for(const [name,message] of notes)line('wire',name,message);
}
function review(bars,quote){
  const out=roles.map(()=>['medium','Awaiting connected data']);
  lastBars=bars;lastQuote=quote;
  const closes=bars.map(b=>b[4]);
  const notes=[];
  if(closes.length>=50){
    const avg=closes.slice(-50).reduce((a,b)=>a+b,0)/50;
    const last=closes.at(-1), change=last/closes.at(-21)-1;
    out[0]=[last>avg?'good':last<avg?'bad':'medium',`Daily close ${last>=avg?'at or above':'below'} 50-day average`];
    out[3]=[change>0?'good':change<0?'bad':'medium',`20-day return ${(change*100).toFixed(1)}%`];
    out[4]=[last>avg?'good':'medium',last>avg?'Positive trend evidence':'Trend offers limited support'];
    out[5]=[change<0?'bad':'medium',change<0?'Negative 20-day price change':'20-day change shows limited downside evidence'];
    const vol=Math.sqrt(closes.slice(-20).reduce((a,b,i)=>a+Math.log(b/closes[closes.length-21+i])**2,0)/20);
    const gap=100*(last/avg-1);
    const range=closes.slice(-20);
    notes.push(['Maya · trend',`The last completed close is ${gap.toFixed(1)}% from its 50-day average. The last 20 closing prices span ${Math.min(...range).toFixed(4)} to ${Math.max(...range).toFixed(4)} USD.`]);
    if((last>avg)!==(change>0))notes.push(['Vera · conflicting evidence','The 50-day trend and 20-day return point in different directions. Treat the directional reading as mixed.']);
    if(vol>.04)notes.push(['Omar · elevated volatility',`Daily realized move RMS is ${(vol*100).toFixed(1)}%. Rapid moves can make observed spread understate execution cost.`]);
    out[7]=[vol>.04?'bad':'medium',`Daily realized move RMS ${(vol*100).toFixed(1)}%. Account exposure unavailable.`];
  }
  if(quote){const spread=10000*(quote.ask-quote.bid)/((quote.ask+quote.bid)/2);out[1]=[spread>20?'bad':'medium',`Observed spot spread ${spread.toFixed(1)} bps. Derivatives unavailable.`];}
  out[2]=['medium','News and macro feed unavailable'];
  out[6]=['medium','Historical evidence may fail under costs or delay'];
  out[8]=['medium','NO TRADE · validation required'];
  out[9]=['medium','Forward performance unavailable'];
  const alert=monitor?.alerts.find(a=>a.product===selected?.[2]);
  out[10]=[alert?(alert.change>0?'good':'bad'):'medium',alert?
    `${(100*alert.change).toFixed(1)}% over ${alert.minutes} min`:
    monitor?.checkedAt?'Monitoring market moves and Fed releases':'Waiting for server alert feed'];
  if(alert)notes.push(['Nia · price alert',`${alert.product} moved ${(100*alert.change).toFixed(1)}% over ${alert.minutes} minutes. Price movement alone gives no attribution.`]);
  if(!notes.length)notes.push(['Analyst desk','No fresh analytical observation for this ticker.']);
  render(out);wire(notes,bars.at(-1)?.[0]);
}
async function update(item){
  const signal=controller.signal;
  try{
    const origin='https://api.exchange.coinbase.com/products/'+item[2];
    const read=async url=>{const r=await fetch(url,{signal});if(!r.ok)throw Error('Feed unavailable');return r.json();};
    let data;
    try{data=await read(quotesEndpoint+'?product='+item[2]);}
    catch{const [bars,quote]=await Promise.all([read(origin+'/candles?granularity=86400'),read(origin+'/ticker')]);data={bars,quote};}
    if(signal.aborted)return;
    const day=86400000, cutoff=Math.floor(Date.now()/day)*day;
    const bars=data.bars.filter(b=>b[0]*1000<cutoff&&Number.isFinite(b[4])&&b[4]>0).sort((a,b)=>a[0]-b[0]);
    const q=data.quote, time=Date.parse(q.time);
    const fresh=Math.abs(Date.now()-time)<120000&&Number(q.bid)>0&&Number(q.ask)>=Number(q.bid);
    const complete=bars.length>=50&&bars.at(-1)[0]*1000===cutoff-day&&bars.slice(-50).every((b,i,a)=>i===0||b[0]-a[i-1][0]===86400);
    $('feed').textContent=fresh?`Coinbase spot · $${Number(q.price).toLocaleString('en-US')} · last trade ${new Date(time).toISOString().slice(11,19)} UTC`:'Coinbase quote stale or unavailable';
    review(complete?bars:[],fresh?q:null);
    $('reason').textContent=complete?'Technical readings use completed Coinbase daily candles. No validated forward recommendation.':'Completed daily bars are missing or stale.';
  }catch{if(!signal.aborted){review([],null);$('feed').textContent='Coinbase data unavailable on this connection';}}
}
function openMarket(item){
  if(controller)controller.abort();
  clearInterval(cycle);controller=new AbortController();selected=item;
  $('heading').textContent=item[1];$('feed').textContent='TradingView chart · data timing varies by venue';
  const frame=document.createElement('iframe');
  frame.title=item[1]+' TradingView chart';
  frame.src='https://s.tradingview.com/widgetembed/?symbol='+encodeURIComponent(item[0])+'&interval=60&theme=dark&style=1&locale=en';
  $('chart').replaceChildren(frame);
  $('chart-note').textContent='Chart data may be delayed. The chart and analyst inputs use separate feeds.';
  $('reason').textContent=item[2]?'Connecting Coinbase analyst data…':'Chart available through TradingView. Connect an entitled data feed to evaluate this ticker.';
  review([],null);
  if(item[2]){update(item);cycle=setInterval(()=>update(item),30000);}
}
$('ticker').addEventListener('change',()=>openMarket(entries.get($('ticker').value)));
$('open').addEventListener('click',()=>{
  const symbol=$('custom').value.trim().toUpperCase();
  if(!/^[A-Z0-9_.-]+:[A-Z0-9_./!-]+$/.test(symbol)){$('feed').textContent='Enter an exchange-qualified symbol, such as NASDAQ:MSFT.';return;}
  if(!entries.has(symbol)){entries.set(symbol,[symbol,symbol]);$('ticker').add(new Option(symbol,symbol));}
  $('ticker').value=symbol;openMarket(entries.get(symbol));
});
openMarket(entries.get($('ticker').value));


async function refreshMonitor(){
  try{
    const response=await fetch('/api/desk-monitor',{signal:AbortSignal.timeout(6000)});
    if(!response.ok)throw Error('Unavailable');
    monitor=await response.json();
    for(const key of ['watchlist','events','news','moves'])$(key).replaceChildren();
    for(const {product,quote,state} of monitor.markets){
      const item=[...entries.values()].find(entry=>entry[2]===product);
      const button=document.createElement('button');button.className='quote-row';
      const detail=document.createElement('span');
      detail.textContent=quote?'$'+quote.price.toLocaleString('en-US')+' · '+state:state;
      button.append(product,detail);button.disabled=!item;
      button.onclick=()=>{$('ticker').value=item[0];openMarket(item);};
      $('watchlist').append(button);
    }
    for(const event of monitor.events)line('events',event.title,`${new Date(event.startsAt).toISOString().slice(0,10)} to ${new Date(event.endsAt).toISOString().slice(0,10)} · US calendar dates`,event.url);
    if(!monitor.events.length)line('events',monitor.calendarOnline?'No upcoming Fed dates found':'Fed calendar awaiting data','');
    for(const item of monitor.news)line('news',item.title,new Date(item.publishedAt).toLocaleString(),item.url);
    if(!monitor.news.length)line('news',monitor.newsOnline?'No releases available':'Fed news feed awaiting data','');
    for(const alert of monitor.alerts)line('moves',alert.product,`${(alert.change*100).toFixed(1)}% over ${alert.minutes} min`);
    if(!monitor.alerts.length)line('moves','No qualifying move displayed','Trigger: 2% over about 30 minutes. Requires a full observation window.');
    $('health').textContent=monitor.checkedAt?'Last check '+new Date(monitor.checkedAt).toLocaleString()+' · '+
      monitor.products.filter(p=>p.history&&p.quoteFresh).length+'/'+monitor.products.length+
      ' Coinbase feeds passed · repeats every 30 min':'Server check running…';
    review(lastBars,lastQuote);
  }catch{$('health').textContent='Local monitor unavailable. Restart the updated Luna Desk server.';}
}
refreshMonitor();
setInterval(refreshMonitor,30000);
