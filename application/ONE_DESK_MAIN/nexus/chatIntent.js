'use strict';
// Only complete social turns qualify. Mixed greetings/questions keep research and evidence checks.
function social(text){
 const names=require('./boardProfiles').map(p=>p.name).join('|');
 const value=String(text).trim().replace(new RegExp('\\b('+names+')\\b','gi'),'').replace(/[!,?.—-]/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
 return /^(?:(?:hi|hello|hey|good morning|good afternoon|good evening)(?: there)?(?: nice to meet you| how are you| how are you doing)?|nice to meet you|how are you(?: doing)?|thanks|thank you(?: very much)?|goodbye|bye)$/.test(value);
}
module.exports={social};
