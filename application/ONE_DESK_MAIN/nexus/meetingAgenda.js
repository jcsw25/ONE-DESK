'use strict';
const news = require('./meeting-news.json');
const products = ['BTC-USD', 'ETH-USD', 'SOL-USD', 'DOGE-USD'];
function analyse(product, data, now = Date.now()) {
  const day = Math.floor(now / 86400000) * 86400;
  const bars = data.bars.filter(b => b[0] < day).sort((a,b) => a[0]-b[0]).slice(-50);
  if (bars.length !== 50 || bars.at(-1)[0] !== day-86400 || !bars.every((b,i) => Number.isFinite(b[4]) && b[4]>0 && (!i || b[0]-bars[i-1][0]===86400))) throw Error('Completed daily history unavailable');
  const close = bars.at(-1)[4];
  const average = bars.reduce((sum,b)=>sum+b[4],0)/50;
  const momentum = (close/bars.at(-21)[4]-1)*100;
  const returns = bars.slice(-20).map((b,i)=>Math.log(b[4]/bars[bars.length-21+i][4]));
  const rms = Math.sqrt(returns.reduce((sum,r)=>sum+r*r,0)/20)*100;
  const q = data.quote;
  const quoteFresh = Math.abs(now-Date.parse(q.time))<120000 && Number(q.bid)>0 && Number(q.ask)>=Number(q.bid);
  const stance = close>average && momentum>0 ? 'LONG WATCHLIST' : close<average && momentum<0 ? 'SHORT WATCHLIST' : 'CASH / MIXED';
  return {product, close, average, momentum, rms, quoteFresh, stance, spread:quoteFresh ? 10000*(Number(q.ask)-Number(q.bid))/((Number(q.ask)+Number(q.bid))/2) : null};
}
async function build(getDesk, monitor) {
  const results = await Promise.allSettled(products.map(async product => analyse(product, await getDesk(product,true))));
  const metrics = results.map((result,i)=>result.status==='fulfilled' ? result.value : {product:products[i],error:'Daily evidence unavailable',stance:'CASH / DATA GAP'});
  const lines=[];
  const say=(topic,speaker,to,text,sources=[])=>lines.push({topic,speaker,to,text,sources});
  say('Capital allocation review','Bobby','Board','We will decide which assets merit long or short research and where cash is preferable. Maya will present the evidence, Leo and Rhea will challenge each other, and Omar will review risk. These are rule-generated research recommendations. Trading is off.');
  for(const m of metrics) {
    const topic=m.product+' allocation';
    say(topic,'Bobby','Maya', 'What does the completed daily evidence say about '+m.product+'?');
    if(m.error) {
      say(topic,'Maya','Bobby','The completed history is unavailable. My recommendation is cash pending usable evidence. I cannot justify a long or short view.');
      say(topic,'Vera','Board','Agreed on deferral. Missing inputs are not a neutral market signal.');
      continue;
    }
    say(topic,'Maya','Board', 'The last completed daily close was $'+m.close.toFixed(4)+', versus a 50-day average of $'+m.average.toFixed(4)+'. The 20-day return is '+m.momentum.toFixed(2)+'%. This gives a '+m.stance.toLowerCase()+' reading.',[{title:'Coinbase daily candles',url:'https://api.exchange.coinbase.com/products/'+m.product+'/candles?granularity=86400'}]);
    say(topic,'Leo','Rhea',m.stance==='LONG WATCHLIST' ? 'I favour researching a long position because both trend measures are positive. I would withdraw that case if the daily close falls below its average or momentum turns negative.' : 'I cannot support a long allocation on these readings. A positive 20-day return together with a close above the 50-day average would change my view.');
    say(topic,'Rhea','Leo',m.stance==='SHORT WATCHLIST' ? 'Both trend measures are negative, so I favour short research. That view would weaken if price recovered its daily average. Borrow availability, funding and execution costs remain unmeasured.' : 'I do not have aligned negative trend evidence for a short. Even where the long case looks stronger, a reversal remains possible. I would keep the allocation conditional.');
    say(topic,'Quinn','Maya','The daily return RMS is '+m.rms.toFixed(2)+'%. That measures recent movement, not a loss limit. These two trend measures share the same price history, so they are not independent confirmations.');
    say(topic,'Dex','Omar',m.quoteFresh ? 'The observed spot spread is '+m.spread.toFixed(2)+' basis points. That says something about this quote, but market depth, short borrowing and derivatives funding are unavailable.' : 'The current quote failed freshness checks. I would defer execution-related conclusions even if the historical trend looks clear.');
    say(topic,'Bobby','Ada','Record '+m.stance.toLowerCase()+ ' as a conditional research view. Keep deployed capital at zero and cash at 100% for this disabled-trading desk. Record the price threshold and the missing execution evidence.');
  }
  const recent=news.items.filter(item=>Date.now()-Date.parse(item.publishedAt)<30*86400000);
  for(const item of recent) {
    const sources=[{title:item.source+' · '+item.publishedAt,url:item.url}];
    say(item.title,'Bobby','Sana','Present the sourced report and distinguish the reported event from our interpretation.');
    say(item.title,'Sana','Board',item.summary+' This is a dated briefing, reviewed '+news.reviewedAt.slice(0,10)+', and is not a continuously updated news feed.',sources);
    say(item.title,'Rhea','Leo',item.implication);
    say(item.title,'Leo','Rhea','I agree this deserves attention, but the event alone cannot establish a short entry or a rebound opportunity. We need prices around the event and evidence about the business or exchange response.');
    say(item.title,'Vera','Sana','We cannot attribute our measured crypto momentum to this headline from timing alone. Keep the news risk separate from the price-based recommendation.');
    say(item.title,'Bobby','Ada','Record a news-risk watch. Do not increase or reverse the directional view solely on this report.');
  }
  const data=monitor.status();
  say('Live alerts and macro','Nia','Board',data.alerts.length ? data.alerts.map(a=>a.product+' moved '+(a.change*100).toFixed(2)+'% over approximately '+a.minutes+' minutes.').join(' ') : 'No qualifying movement alerts are available. The alert monitor needs roughly 30 minutes of observations after restart, so an empty list may reflect insufficient history.');
  const latest=data.news?.[0];
  say('Live alerts and macro','Sana','Bobby',latest ? 'The latest connected Federal Reserve release is '+latest.title+'. Publication time '+new Date(latest.publishedAt).toISOString()+'. We have not established a directional market effect.' : 'The connected Federal Reserve feed has no usable release. Macro confirmation is unavailable.',latest ? [{title:latest.title,url:latest.url}] : []);
  say('Allocation decision','Omar','Board','My recommendation is 100% cash and zero deployed capital while trading is disabled. Long and short watchlists are research priorities. Position sizing also requires account exposure, drawdown limits and execution costs.');
  say('Allocation decision','Inez','Bobby','The record contains the input snapshot and source links. These are rule-generated contributions, not independent model votes or validated performance. The model connection is unavailable.');
  const summary=metrics.map(m=>m.product+': '+m.stance).join('; ');
  say('Allocation decision','Ada','Board','Conditional research consensus — '+summary+'. Remaining dissent concerns whether price trends persist after costs and news risk. Capital allocation remains 100% cash.');
  say('Allocation decision','Bobby','Board','The board adopts those research priorities, with no orders. Maya will watch the daily trend thresholds, Sana and Nia will track sourced developments, and Dex must resolve execution gaps before any future allocation proposal.');
  return {lines,metrics,summary,capturedAt:Date.now()};
}
module.exports={build,analyse};
