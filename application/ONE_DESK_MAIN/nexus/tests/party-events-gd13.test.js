'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {reactToPartyEvent}=require('../institution/world/party-events');
test('party reactions respect Owner scope, budget, expiry and duplicate confirmations',()=>{
 let time=10_000,grant={remaining:2,until:100_000,scope:'invites'},sent=[],events=[];
 const s={get:()=>grant,set:(_,v)=>{grant=v;},now:()=>time,event:(_,kind)=>events.push(kind)};
 const resources={s,roster:()=>['Rachel'],healthy:()=>true,send:(_,msg)=>sent.push(msg)};
 const trigger=(kind,id)=>reactToPartyEvent(resources,'owner','Rachel','Recorded event',kind,id);
 trigger('room','hq');assert.equal(sent.length,0);
 grant.scope='party-activity';trigger('arrival','a');assert.equal(sent.length,1);assert.equal(grant.remaining,1);
 trigger('blocked','b');assert.equal(sent.length,1);
 time+=9000;trigger('arrival','a');assert.equal(sent.length,1);trigger('blocked','b');
 assert.equal(sent[1].target,'Rachel');assert.equal(grant.remaining,0);assert.equal(events.length,2);
 time+=9000;trigger('room','cafe');assert.equal(sent.length,2);
 grant.remaining=1;time=101_000;trigger('room','studio');assert.equal(sent.length,2);
});
test('a disconnected Party leaves the unspent budget available and records the blocked turn',()=>{
 const grant={remaining:1,until:90000,scope:'party-activity'};let kind;
 const s={get:()=>grant,set(){},now:()=>40000,event:(_,type)=>{kind=type;}};
 reactToPartyEvent({s,roster:()=>['Rachel'],healthy:()=>true,send(){throw Error('offline');}},'owner','Rachel','Room changed','room','hq');
 assert.equal(grant.remaining,1);assert.equal(kind,'world-event-blocked');
});
