'use strict';
/** Limited claim/receipt checker. A structural benchmark is NOT proof of accuracy. */
function review(pack,response){
 const text=String(response||'');const items=Array.isArray(pack?.items)?pack.items:[];
 const used=items.map((s,i)=>({id:`LIVE-${i+1}`,cited:text.includes(`[LIVE-${i+1}]`)||text.includes(s.url),kind:s.kind}));
 const officialEvent=pack?.plan?.event&&items.some(s=>s.kind==='official-document'&&s.verifiedFact);
 const denies=/(?:can(?:not|'t)|could(?:not|n't)|unable to|no way to)\s+(?:independently\s+)?verify\s+(?:that\s+)?(?:jensen|huang|he|the departure|the resignation|his exit)/i.test(text);
 const unsupportedClaim=pack?.required&&pack.status==='unavailable'&&/(?:confirmed|officially announced|has resigned|has departed|stepped down)/i.test(text);
 const flags=[];
 if(officialEvent&&denies)flags.push('MISSED_VERIFIED_EVENT');
 if(unsupportedClaim)flags.push('ASSERTED_EVENT_WITHOUT_LIVE_EVIDENCE');
 if(pack?.required&&pack.status==='covered'&&/\b(?:filing|official|according to|confirmed|published|resigned)\b/i.test(text)&&!used.some(x=>x.cited))flags.push('EVIDENCE_CITATION_MISSING');
 return {benchmarkOnly:true,requiresHumanReview:true,flags,citedIds:used.filter(x=>x.cited).map(x=>x.id),sourcesAvailable:items.length,verifiedPrimaryEvent:Boolean(officialEvent),notAProfitabilityScore:true};
}
module.exports={review};
