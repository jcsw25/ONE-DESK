'use strict';
const profiles=require('./boardProfiles');
const {task}=require('./boardAgenda');
function snapshot(current,monitor,now=Date.now(),mandate=null) {
  const tasks=current?.tasks?.length?current.tasks:[task()];
  const feed=monitor.status();
  return profiles.map(person=>{
    const assignments=tasks.filter(item=>item.owners?.includes(person.name)||item.sponsors?.includes(person.name));
    const comment=[...(current?.messages||[])].reverse().find(message=>message.speaker===person.name);
    const observations=(current?.learnings||[]).filter(item=>item.agent===person.name).slice(-2);
    let activity='Waiting for the next scheduled evidence review';
    if(current?.status==='live')activity=current.speaker===person.name?'Speaking in the meeting':'Following the meeting';
    else if(['Nia','Sana'].includes(person.name))activity='Shared news monitor available; personal briefing runs in the news phase';
    else if(assignments.length)activity='Research assignment queued for the next meeting';
    const worker=mandate?.agents?.find(agent=>agent.name===person.name);
    const finding=worker?.last||mandate?.latest?.agents?.find(agent=>agent.name===person.name);
    if(worker&&current?.status!=='live')activity=worker.running?'Searching Google News now':finding?'Hourly Google News search '+finding.status+' · '+new Date(finding.finishedAt).toISOString():'Waiting for the hourly Google News worker';
    return {name:person.name,role:person.role,activity,assignments:assignments.map(item=>({title:item.title,status:item.status,nextStep:item.nextStep,findings:item.findings||null})),
      reasoning:worker?.running?{text:'Google News search in progress. Focus: '+worker.focus+'. Results have not returned yet.',label:'Current research activity'}:finding?{text:'Query: '+finding.query+'\n\n'+(finding.articles.map(article=>article.title).join('\n')||finding.error||'No recent matching headlines.'),at:finding.finishedAt,label:'Latest individual Google News findings'}:comment?{text:comment.text,at:comment.at,label:'Last recorded contribution'}:{text:'No contribution has been recorded yet.',label:'Recorded reasoning'},
      observations,feedCheckedAt:feed.checkedAt||null,updatedAt:now,
      simulation:'Typing and thinking are character animation. No model inference is running between meetings.'};
  });
}
module.exports={snapshot};
