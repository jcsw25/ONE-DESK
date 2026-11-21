'use strict';
// Safe, bounded source-text checking (B7). A text match is NOT an endorsement
// of an investment claim, and missing text is a review flag, not a conviction.
const DEFAULT_HOSTS=['sec.gov','www.sec.gov','www.federalreserve.gov'];
function normalize(value){return String(value).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/\s+/g,' ').trim().toLowerCase();}
function allowed(url,hosts){
 const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password||u.port)throw Error('Source URL must use public HTTPS without credentials or custom ports');
 if(!hosts.some(h=>u.hostname.toLowerCase()===h.toLowerCase()))throw Error('Source host is not Owner-approved');
 return u;
}
async function inspect({url,quote,hosts=DEFAULT_HOSTS,fetcher=fetch}={}){
 const u=allowed(url,hosts);
 if(typeof quote!=='string'||quote.trim().length<8||quote.length>500)throw Error('A meaningful source quote of 8–500 characters is required');
 const result=await fetcher(u,{headers:{'Accept':'text/html, text/plain;q=0.8','User-Agent':'LunaDeskEvidenceReview/1.0 (local research audit)'},redirect:'manual',signal:AbortSignal.timeout(9000)});
 if(result.status>=300&&result.status<400) return {status:'unavailable',reason:'Redirect requires explicit source reapproval',url:u.href};
 if(!result.ok)return {status:'unavailable',reason:'Source HTTP '+result.status,url:u.href};
 const contentType=result.headers?.get?.('content-type')||'';
 if(!/^(text\/html|text\/plain|application\/xhtml\+xml)/i.test(contentType))return {status:'unavailable',reason:'Source is not a verifiable text response',url:u.href};
 // Bounded response read; avoid allowing a remote source to exhaust server RAM.
 const contentLength=Number(result.headers?.get?.('content-length')||0);
 if(contentLength>2_000_000)return {status:'unavailable',reason:'Source exceeds size limit',url:u.href};
 const raw=await result.text();if(raw.length>2_000_000)return {status:'unavailable',reason:'Source exceeds size limit',url:u.href};
 const found=normalize(raw).includes(normalize(quote));
 return {status:found?'quote_present_review_required':'quote_not_found_review_required',url:u.href,
  reason:found?'Exact excerpt is present; relevance and contextual support still require human/source review':'Excerpt not present in fetched text; check dynamic content, formatting and publication versions',checkedAt:Date.now(),quote:quote.trim()};
}
function create({guard,ownerToken,hosts=DEFAULT_HOSTS,fetcher=fetch}={}){
 if(!guard?.authenticate(ownerToken))throw Error('Owner authentication required');
 return {async audit(token,{evidenceId,url,quote}={}){
  if(!guard.authenticate(token))throw Error('Owner authentication required');
  const r=guard.ownerRecord(token,evidenceId);if(!r)throw Error('Unknown evidence ID');
  // Never allow an arbitrary URL unrelated to the cited source record.
  const raw=JSON.stringify(r);
  if(typeof url!=='string'||!raw.includes(url))throw Error('URL must already occur in the cited evidence record');
  const outcome=await inspect({url,quote,hosts,fetcher});
  const logged=guard.append('audit_result','Source verifier','owner',{evidenceId,kind:'source_quote_check',status:outcome.status,
    quote:outcome.quote||quote,url:outcome.url,reason:outcome.reason,checkedAt:outcome.checkedAt||Date.now(),notAnOffence:true});
  return {...outcome,recordId:logged.id,notice:'Source presence is not proof of semantic support; audit results are not misconduct findings'};
 }};
}
module.exports={inspect,create,DEFAULT_HOSTS};
