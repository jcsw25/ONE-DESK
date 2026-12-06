'use strict';
(function(g,f){if(typeof module==='object'&&module.exports)module.exports=f(require('./map'));else g.ResearchTables=f(g.TownMap);})(globalThis,function(map){
const tables=[
 {id:'cafe-west',room:'cafe',name:'Lotus Café · window tables',x:75,y:205,radius:48,seats:[[43,214],[108,214],[36,272],[110,272]]},
 {id:'cafe-east',room:'cafe',name:'Lotus Café · garden tables',x:424,y:205,radius:48,seats:[[392,214],[456,214],[386,272],[461,272]]},
 {id:'research',room:'hq',name:'Research Room · shared workstations',x:154,y:260,radius:52,seats:[[126,289],[187,289],[126,355],[187,355]]},
 {id:'board',room:'hq',name:'Headquarters · boardroom',x:662,y:152,radius:70,seats:map.office.chairs},
 {id:'studio',room:'hq',name:'Ideas Studio · professional lounge',x:637,y:347,radius:45,seats:[[605,336],[657,336],[730,345],[575,362]]}
];
return tables;
});
