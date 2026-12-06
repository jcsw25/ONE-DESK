'use strict';
const {requireValue} = require('./store');

// The committee writes its meeting before source discovery. Keeping its identifier links both views,
// even if the visitor closes the room while a provider is still answering.
function callBoard(store, committee, visitor, body, referral=null) {
  const topic = String(body.topic || '').trim();
  requireValue(referral||store.player(visitor).created, 'Enter the world before convening the board.');
  requireValue(topic.length >= 3 && topic.length <= 900, 'Enter a topic of 3 to 900 characters.');
  requireValue(body.approval === 'CONVENE ONE RESEARCH DEBATE', 'Confirm one research meeting of up to ten model requests.');
  requireValue(/^[\w-]{12,80}$/.test(body.request || ''), 'Reopen the meeting form and try again.');
  const key = 'hq-meeting/' + visitor + '/' + body.request;
  const existing = store.get(key);
  if (existing) {
    requireValue(existing.topic === topic, 'This request already belongs to a different topic.');
    return existing;
  }
  const before = committee.status();
  requireValue(!before.running, 'A meeting is already in progress. Open Board floor to follow it.');
  const work = committee.run({manual:true, debate:true, oneTimeOwner:true, researchBrief:topic,...(referral?{tableReferral:referral}:{})});
  const after = committee.status();
  const id = after.currentId || (after.recent?.[0]?.id !== before.recent?.[0]?.id && after.recent?.[0]?.id);
  if (!id) return work.then(row => {
    requireValue(row?.id, 'The committee did not accept this request.');
    const receipt = {id:row.id, topic};
    store.set(key, receipt);
    return receipt;
  });
  const receipt = {id, topic};
  store.tx(() => { store.set(key, receipt); store.event('Owner','hq-meeting-convened',{meeting:id, topic}); });
  work.catch(err => store.event('committee','hq-meeting-failed',{meeting:id, error:String(err.message).slice(0,280)}));
  return receipt;
}
module.exports = {callBoard};

