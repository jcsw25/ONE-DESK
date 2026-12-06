'use strict';
module.exports=function marketNotices(records,paper){
 const items=[];
 for(const meeting of records.values()){
  const market=meeting.researchInstrument;
  const position=paper?.meetingPosition(meeting.id);
  if(meeting.paperTradeId||position?.trade)continue;
  const reason=position?.offer?.error||meeting.tradeCoverageNotice?.reason||meeting.paperRoutingError||
   (market?.paperSupported===false?'The board paper desk does not cover this market.':'');
  if(!reason)continue;
  items.push({id:meeting.id,agent:'G-Dragon',subject:meeting.agenda.question,symbol:market?.symbol||null,at:meeting.tradeCoverageNotice?.at||meeting.endedAt||meeting.createdAt,reason});
 }
 return items.sort((a,b)=>b.at-a.at);
};
