'use strict';
const {parse} = require('./meetingNews');
const specifications = [
  {name:'Sana',focus:'Breaking world and market news',query:'(markets OR economy OR geopolitics) (news OR policy OR conflict) when:1d'},
  {name:'Elon',focus:'AI breakthroughs, technology, businesses and companies',query:'(AI OR semiconductor OR technology) (breakthrough OR business OR earnings OR launch) when:1d'},
  {name:'Dalio',focus:'Economics, policy, geopolitics and capital flows',query:'(inflation OR "interest rates" OR debt OR tariffs OR geopolitics) when:1d'}
];
function create() {
  const workers = specifications.map(specification => ({...specification,running:false,last:null}));
  async function search(worker) {
    worker.running=true;
    const startedAt=Date.now();
    const url='https://news.google.com/rss/search?q='+encodeURIComponent(worker.query)+'&hl=en-AU&gl=AU&ceid=AU:en';
    try {
      const response=await require('./dataPipeline').cachedRequest(url,{signal:AbortSignal.timeout(8000)});
      if(!response.ok)throw Error('Google News HTTP '+response.status);
      const articles=parse(await response.text(),'Google News search · '+worker.name,Date.now(),86400000,'all').slice(0,12);
      worker.last={name:worker.name,focus:worker.focus,query:worker.query,searchUrl:url,startedAt,finishedAt:Date.now(),status:'complete',articles,
        method:'Individual Google News RSS search worker. Publisher headlines and links retrieved; full articles and claims require verification.'};
    } catch(error) {
      worker.last={name:worker.name,focus:worker.focus,query:worker.query,searchUrl:url,startedAt,finishedAt:Date.now(),status:'unavailable',articles:[],error:error.message};
    } finally {worker.running=false;}
    return worker.last;
  }
  return {research:()=>Promise.all(workers.map(search)),status:()=>workers.map(worker=>({name:worker.name,focus:worker.focus,running:worker.running,last:worker.last}))};
}
module.exports={create,specifications};
