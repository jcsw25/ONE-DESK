'use strict';
const research = require('./boardResearch');
const phases = [
  {id:'plan',title:'Agenda and carry-forward review',minutes:5,goal:'Elon and Dalio select the stock and crypto questions to resolve, review overdue work, and assign an owner and evidence requirement to each gap.'},
  {id:'news',title:'Major news and implications',minutes:10,goal:'Sana identifies material recent events; the board tests their relevance to a days-to-weeks thesis and distinguishes facts from hypotheses.'},
  {id:'stocks',title:'Stocks and cross-asset allocation',minutes:10,goal:'Resolve one stock case: sourced evidence, strongest countercase, LONG or SHORT, confidence, invalidation, and named follow-up owner.'},
  {id:'crypto',title:'Crypto allocation',minutes:10,goal:'Resolve one crypto case using its own evidence; record LONG or SHORT, confidence, countercase, invalidation, and remaining data gaps.'},
  {id:'next',title:'Decisions and next-session assignments',minutes:10,goal:'Each agent evaluates each asset independently; reconcile disagreements and carry unfinished research into the task queue.'},
  {id:'vote',title:'Table vote — investment proposals',minutes:5,goal:'Count actual individual LONG/SHORT votes and confidence. Record missing responses and results; keep trading off.'},
  {id:'tools',title:'Human help — genuine blockers',minutes:5,goal:'Ask the human only for concrete help on attempted blocked work; no mandatory requests or generic wishlist.'}
];
function task() {
  return {id:'productive-capacity-financing',title:'Does productive-capacity growth justify risk when financing conditions tighten?',sponsors:['Elon','Dalio'],owners:['Maya','Sana','Quinn','Omar'],status:'Open',
    question:'Compare technology and equity momentum with gold and dollar exposure; obtain current yields, credit spreads and earnings expectations before concluding.',
    required:'Price comparison is available when feeds pass. Current yields, credit spreads and earnings estimates remain unconnected.',nextStep:'Maya and Quinn refresh price evidence. Sana checks policy reports. Omar documents the financing-data gap. Revisit next hour.'};
}
module.exports={phases,task,build:(...args)=>require('./boardWork').build(...args)};
