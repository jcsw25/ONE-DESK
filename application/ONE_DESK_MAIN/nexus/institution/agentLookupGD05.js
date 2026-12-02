'use strict';
const {create}=require('./marketSeriesGD05');
const series=create();
const clean=s=>s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/\s+/g,' ').trim();
async function lookup(request,{fetchFn=fetch,signal}={}) {
  const q=String(request.query||'').trim().slice(0,220);
  if(request.tool==='history'){
    const record=await require('./globalHistoryGD05').history(request.symbol,request.range||'1M',fetchFn);
    return {provider:record.source,symbol:record.symbol,currency:record.currency,observation:record.bars.at(-1),retrievedAt:record.retrievedAt};
  }
  if(request.tool==='read'){
    const url=new URL(request.url), hosts=['www.ecb.europa.eu','www.bls.gov','www.sec.gov','www.berkshirehathaway.com','www.federalreserve.gov','home.treasury.gov','www.rba.gov.au'];
    if(url.protocol!=='https:'||url.port||url.username||url.password||!hosts.includes(url.hostname))throw Error('Unsupported public source host');
    const response=await fetchFn(url,{redirect:'error',signal:AbortSignal.timeout(8000)});
    if(!response.ok)throw Error('Public source HTTP '+response.status);
    const raw=await response.text();if(raw.length>2500000)throw Error('Source exceeds limit');
    const body=clean(raw.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,' '));
    const anchor=q?body.toLowerCase().indexOf(q.toLowerCase()):-1;
    return {provider:url.hostname,url:url.href,retrievedAt:new Date().toISOString(),excerpt:body.slice(Math.max(0,anchor-180),Math.max(0,anchor-180)+1500)};
  }
  if(request.tool==='series'){
    const data=await series.series({market:request.market,symbol:request.symbol,interval:request.interval});
    return {provider:data.source,url:data.url,observation:data.rows.at(-1),unit:data.unit,retrievedAt:data.retrievedAt};
  }
  if(!q||!['search','news'].includes(request.tool))throw Error('Unsupported lookup');
  const url=new URL(request.tool==='news'?'https://news.google.com/rss/search':'https://www.bing.com/search');
  url.searchParams.set('q',q);
  if(request.tool==='news'){url.searchParams.set('hl','en-US');url.searchParams.set('gl','US');url.searchParams.set('ceid','US:en')}
  else {url.searchParams.set('format','rss');url.searchParams.set('setlang','en');url.searchParams.set('cc','US');}
  const timeout=AbortSignal.timeout(8000);
  const res=await fetchFn(url,{signal:signal?AbortSignal.any([signal,timeout]):timeout,redirect:'error'});
  if(!res.ok)throw Error('Search provider returned HTTP '+res.status);
  const xml=await res.text();
  if(xml.length>2000000)throw Error('Oversized search response');
  const hits=[];
  for(const item of xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)){
    const field=name=>clean(item[1].match(new RegExp('<'+name+'>([\\s\\S]*?)</'+name+'>','i'))?.[1]||'');
    const title=field('title'),link=field('link');
    if(title&&/^https:\/\//i.test(link))hits.push({title:title.slice(0,200),url:link.slice(0,1600),published:field('pubDate')});
    if(hits.length===4)break;
  }
  return {query:q,provider:request.tool==='news'?'Google News':'Bing',retrievedAt:new Date().toISOString(),hits};
}
// A complete model-emitted command is required. No command is accepted from a user field or a retrieved page.
async function fulfill(text,options={}){
  const match=String(text).match(/^GD05_LOOKUP (\{[^\r\n]{1,550}\})\s*$/m);
  if(!match)return {text,receipt:null};
  let result,tool;
  try{const request=JSON.parse(match[1]);tool=request.tool;result=await lookup(request,options)}
  catch(error){result={error:String(error.message).slice(0,120)}}
  const receipt={tool,state:result.error?'failed':'returned',...result};
  return {text:text.replace(match[0],'').trim()+'\n\nPublic source lookup (search results are leads):\n'+JSON.stringify(receipt,null,2),receipt};
}
module.exports={lookup,fulfill};
