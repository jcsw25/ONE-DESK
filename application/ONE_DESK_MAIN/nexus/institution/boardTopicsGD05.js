'use strict';
const crypto=require('node:crypto');
const feeds=[
 ['BBC World','https://feeds.bbci.co.uk/news/world/rss.xml'],
 ['BBC Business','https://feeds.bbci.co.uk/news/business/rss.xml'],
 ['Deutsche Welle','https://rss.dw.com/rdf/rss-en-world'],
 ['The Guardian Business','https://www.theguardian.com/uk/business/rss']
];
const day=86400000;
const clean=t=>String(t||'').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();
function lens(title){
 const rules=[
 [/energy|oil|gas|fuel|shipping|freight|port\b/i,'energy prices, freight costs and the margins of import-dependent businesses'],
 [/bank|interest|inflation|bond|rates|currency/i,'borrowing costs, currencies and rate-sensitive valuations'],
 [/chip|technology|software|AI\b|semiconductor/i,'capital spending, supplier demand and industry competition'],
 [/tariff|trade|export|import|sanction/i,'cross-border demand, input prices and supply-chain exposure'],
 [/election|government|budget|tax|policy/i,'policy uncertainty, investment timing and sector exposure']
 ];return rules.find(([pattern])=>pattern.test(title))?.[1]||'demand, operating costs and investment decisions in exposed industries';
}
function parse(xml,provider,now){
 return [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].flatMap(m=>{
  const field=tag=>clean(m[1].match(new RegExp('<'+tag+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+tag+'>','i'))?.[1]);
  const title=field('title'),url=field('link'),time=Date.parse(field('pubDate')||field('dc:date'));
  if(!title||!/^https:\/\//i.test(url)||!Number.isFinite(time)||time>now||now-time>7*day)return [];
  return [{id:crypto.createHash('sha256').update(url).digest('hex').slice(0,24),title,url,provider,publishedAt:new Date(time).toISOString(),question:'How could this event affect '+lens(title)+'?',summary:field('description').slice(0,500)}];
 });
}
function create({fetchFn=fetch,now=Date.now}={}){
 let cached=null,next=0,pending;
 return async function topics(){
  if(cached&&now()<next)return cached;
  if(pending)return pending;
  pending=(async()=>{
   const results=await Promise.allSettled(feeds.map(async([name,url])=>{
    const response=await fetchFn(url,{signal:AbortSignal.timeout(6500)});if(!response.ok)throw Error('Feed unavailable');
    return parse(await response.text(),name,now()).sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)).slice(0,3);
   }));
   const unique=new Map();for(const r of results)if(r.status==='fulfilled')for(const x of r.value)unique.set(x.title.toLowerCase(),x);
   const items=[...unique.values()].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt));
   if(items.length){cached={asOf:new Date(now()).toISOString(),items};next=now()+6*3600000;return cached}
   next=now()+300000;cached={asOf:cached?.asOf||null,items:(cached?.items||[]).filter(x=>now()-Date.parse(x.publishedAt)<=7*day),refreshFailed:true};return cached;
  })();try{return await pending}finally{pending=null}
 };
}
const topics=create();
module.exports={topics,create,parse};
