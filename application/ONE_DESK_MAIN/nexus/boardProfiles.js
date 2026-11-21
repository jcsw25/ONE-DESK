'use strict';
// Biographies and relationships below are fictional character design.
const people = [
  ['Bobby',46,'Mixed heritage','Meeting facilitator','Patient, direct and determined to finish each topic with a decision.','Ada','Vera','Dislikes unresolved arguments more than any person.'],
  ['Maya',34,'South Asian','Technical analysis','Precise about completed candles and willing to reverse a view when the data changes.','Quinn','Leo','Worries that Leo sometimes makes a thesis sound firmer than its evidence.'],
  ['Dex',38,'Black','Liquidity','Practical about spreads, market depth and the cost of being wrong.','Omar','Elon','Privately doubts forecasts that ignore execution costs.'],
  ['Sana',41,'Middle Eastern','News & macro','Careful with attribution and interested in how institutions respond to pressure.','Nia','Rhea','Finds premature conclusions frustrating.'],
  ['Quinn',32,'East Asian','Statistics','Patient with uncertainty and exacting about sample size.','Maya','Leo','Wants optimistic stories to survive a numerical test.'],
  ['Leo',35,'White','Bull case','Looks for durable growth and explains what would invalidate it.','Elon','Rhea','Finds Rhea demanding but values a challenge that strengthens his case.'],
  ['Rhea',39,'Black','Bear case','Persistent about downside scenarios and the point at which a thesis breaks.','Vera','Leo','Respects Leo more when he names an explicit failure condition.'],
  ['Vera',44,'Latina','Evidence review','Challenges causal stories and asks whether another explanation fits.','Inez','Elon','Distrusts confidence unsupported by a source.'],
  ['Omar',43,'Middle Eastern','Risk','Calm about uncertainty and focused on exposure, concentration and liquidity.','Dex','Leo','Would rather disappoint an enthusiastic colleague than conceal a risk.'],
  ['Ada',36,'Mixed heritage','Coordinator','Keeps decisions, dissent and unfinished work legible.','Bobby','Dex','Gets impatient when a discussion produces no assigned next step.'],
  ['Inez',48,'Latina','Audit','Remembers the previous conclusion and asks why it changed.','Vera','Leo','Values an honest correction more than a polished prediction.'],
  ['Nia',29,'Black','Alerts','Attentive to timing and careful about separating a headline from confirmation.','Sana','Quinn','Sometimes feels the evidence review is slow, but knows speed can amplify mistakes.'],
  ['Elon',50,'Unspecified','CEO · research operations and technology strategy','Fictional adviser inspired by public first-principles, manufacturing-scale and technology discussions. Challenges constraints, incentives and commercial feasibility.','Leo','Vera','Fictional tension: wants faster experiments and dislikes analysis without a measurable test.'],
  ['Dalio',70,'Unspecified','CIO · investment research and macro strategy','Fictional adviser inspired by public discussions of debt cycles, diversification, political incentives and open-minded disagreement.','Omar','Elon','Fictional tension: questions whether ambitious projects survive a tighter financing regime.']
];
const sources = {
  Elon:[{title:'Tesla manufacturing perspective',url:'https://www.tesla.com/manufacturing'}],
  Dalio:[{title:'Ray Dalio — open-mindedness',url:'https://www.principles.com/principles/b2b19c8b-40b3-49e3-9a68-0ba8204da7a1'}]
};
module.exports = people.map(([name,age,ethnicity,role,about,friend,friction,privateThought])=>({
  name,age,ethnicity,role,about,friends:[friend],friction:[friction],privateThought,
  secretDislike:'No secret hatred assigned. Disagreements are about evidence and working style.',
  fictional:true, disclosure:name==='Elon'||name==='Dalio' ? 'Fictional inspired adviser. Not the real person, their statements, private views or biography. Age and relationships are invented.' : 'Fictional profile, age, ethnicity and relationships.',
  sources:sources[name]||[]
}));
