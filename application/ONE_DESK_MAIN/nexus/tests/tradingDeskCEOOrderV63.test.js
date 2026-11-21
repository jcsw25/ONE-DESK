'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {parseCeoPaperTerms,parseMeridian,LIMITS}=require('../institution/prospectivePaperDeskV62');
const order=(direction='SHORT',amount=2500,leverage=0,stop=2,target=5,hours=24)=>`DIRECTION CONFIRMED: ${direction}\nPAPER NOTIONAL USD: ${amount}\nADDITIONAL LEVERAGE PCT: ${leverage}\nSTOP LOSS PCT: ${stop}\nTAKE PROFIT PCT: ${target}\nHOLD HOURS: ${hours}\nCEO PAPER RATIONALE: As final research authority, I approve only a fictional size and bracket.`;
test('CEO, not Meridian, chooses explicit fictional size/leverage/SL/TP/time',()=>{
 const terms=parseCeoPaperTerms(order(),'SHORT',72,100000);assert.equal(terms.notionalUsd,2500);assert.equal(terms.stopPct,2);assert.equal(terms.targetPct,5);assert.equal(terms.additionalLeveragePct,0);assert.equal(terms.holdHours,24);
 assert.ok(LIMITS.maxRiskPerTradePct>0);
});
test('untrusted requests for leveraged or mis-sized CEO orders are blocked; never silently converted to safe trades',()=>{
 assert.throws(()=>parseCeoPaperTerms(order('SHORT',1000,25),'SHORT',72,100000),/LEVERAGE_NOT_SUPPORTED/);
 assert.throws(()=>parseCeoPaperTerms(order('SHORT',15000,0),'SHORT',72,100000),/OUTSIDE_LIMITS/);
 assert.throws(()=>parseCeoPaperTerms(order('SHORT',10000,0,10),'SHORT',72,100000),/RISK_BUDGET/);
 assert.throws(()=>parseCeoPaperTerms(order('LONG'),'SHORT',72,100000),/PARAMETERS_INVALID/);
 assert.throws(()=>parseCeoPaperTerms('SHORT is attractive','SHORT',72,100000),/PARAMETERS_INVALID/);
});
test('Trading Desk shows signed CEO paper instruction and the actual Meridian and Circuit replies',()=>{
 const p=path.join(__dirname,'../public/trading-desk-v63.html'),h=fs.readFileSync(p,'utf8');
 for(const v of ['pdAgentLog','pdAgentStatus','Dimon — CEO','Meridian — Strategy','Circuit — Execution risk','Hourly Meeting'])assert.ok(h.includes(v),v);
 const js=fs.readFileSync(path.join(__dirname,'../public/paper-desk-v62.js'),'utf8');assert.match(js,/agentTimeline/);assert.match(js,/candidate.agentReceipts/);assert.match(js,/candidate.ceoTerms/);
 const engine=fs.readFileSync(path.join(__dirname,'../institution/prospectivePaperDeskV62.js'),'utf8');assert.match(engine,/CEO PAPER-ORDER INSTRUCTION/);assert.match(engine,/MERIDIAN_MUST_CONFIRM_CEO_PARAMETERS/);
});
