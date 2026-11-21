'use strict';
const feeds = [
  { name: 'CoinDesk', url: 'https://www.coindesk.com/arc/outboundfeeds/rss/' },
  { name: 'CNBC', url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html' },
  { name: 'Federal Reserve', url: 'https://www.federalreserve.gov/feeds/press_all.xml' }
];
const major = /\b(hack(?:ed)?|exploit|breach|bankrupt\w*|insolv\w*|resign\w*|halt\w*|outage|emergency|rate cut|rate hike|interest rate|inflation|cpi|sec approves|etf approv\w*|earnings|sanction\w*|tariff\w*|plung\w*|surge\w*)\b/i;
const researchTopics=/\b(ai|artificial intelligence|breakthrough|model|chip|semiconductor|robot|energy|business|company|companies|acquisition|merger|launch|investment|economy|election|war|policy|trade|funding|manufactur\w*)\b/i;
function clean(text) {
  return text.replace(/&#(x[0-9a-f]+|[0-9]+);/gi,(raw,n)=>{const code=n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n);return code>0&&code<=0x10ffff?String.fromCodePoint(code):raw;}).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<[^>]*>/g,'').replace(/&(amp|lt|gt|quot|apos);/g,(_,key)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"})[key]).trim();
}
function parse(xml, source, now = Date.now(), windowMs = 3600000, includeResearch = false) {
  if (!/<rss\b/i.test(xml)) throw Error('Unexpected news response');
  return [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].map(([,item])=>{
    const field = name => clean(item.match(new RegExp('<'+name+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+name+'>','i'))?.[1] || '');
    return {title:field('title'),url:field('link'),publishedAt:Date.parse(field('pubDate')),source};
  }).filter(item=>item.title && /^https:\/\//.test(item.url) && Number.isFinite(item.publishedAt) && item.publishedAt<=now && item.publishedAt>now-windowMs && (includeResearch==='all'||major.test(item.title)||(includeResearch&&researchTopics.test(item.title))));
}
function create({includeResearch=false} = {}) {
  const sources=includeResearch ? [...feeds,{name:'TechCrunch',url:'https://techcrunch.com/feed/'}] : feeds;
  let snapshot = {checkedAt:null,feeds:[],items:[]};
  let pending;
  async function check() {
    if (pending) return pending;
    if (snapshot.checkedAt && Date.now()-snapshot.checkedAt<60000) return snapshot;
    pending = Promise.all(sources.map(async feed=>{
      try {
        const response=await require('./dataPipeline').cachedRequest(feed.url,{signal:AbortSignal.timeout(5000)});
        if(!response.ok)throw Error('HTTP '+response.status);
        return {name:feed.name,online:true,items:parse(await response.text(),feed.name,Date.now(),86400000,includeResearch)};
      } catch {return {name:feed.name,online:false,items:[]};}
    })).then(results=>{
      const seen=new Set();
      snapshot={checkedAt:Date.now(),feeds:results.map(({name,online})=>({name,online})),items:results.flatMap(r=>r.items).sort((a,b)=>b.publishedAt-a.publishedAt).filter(item=>{
        const key=item.title.toLowerCase();if(seen.has(key))return false;seen.add(key);return true;
      })};
      snapshot.dayItems = snapshot.items;
      snapshot.items = snapshot.dayItems.filter(item=>item.publishedAt>Date.now()-3600000);
      return snapshot;
    }).finally(()=>{pending=null;});
    return pending;
  }
  return {check};
}
function discussion(item) {
  const topic='Breaking news review · '+item.title;
  const sources=[{title:item.source+' · '+new Date(item.publishedAt).toISOString(),url:item.url}];
  return [
    {topic,speaker:'Nia',to:'Bobby',text:'May I interrupt? '+item.source+' published this within the last hour: '+item.title+'. Our headline filter flags it as potentially significant; the report needs context.',sources},
    {topic,speaker:'Bobby',to:'Sana',text:'Let us pause the allocation review. Sana, what does that change, and what remains unconfirmed?',sources:[]},
    {topic,speaker:'Sana',to:'Rhea',text:'We have a dated publisher headline, but have not independently verified the underlying event or read a full impact assessment. Rhea, would you change the risk view before we have that?',sources},
    {topic,speaker:'Rhea',to:'Leo',text:'I would flag an event-risk review for the affected exposure. I would not infer a short entry from a headline. Leo, what evidence would preserve the positive case?',sources:[]},
    {topic,speaker:'Leo',to:'Rhea',text:'I would want updated prices, the response from the affected organisation and evidence that the original trend still holds. Until then I cannot claim either resilience or a reversal.',sources:[]},
    {topic,speaker:'Bobby',to:'Ada',text:'Record the report and the unresolved impact. Keep the existing allocation conditional and trading off. We will return to the evidence review.',sources:[]}
  ];
}
module.exports={create,parse,discussion};
