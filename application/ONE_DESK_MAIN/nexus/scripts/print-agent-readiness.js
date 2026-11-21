'use strict';
const {probe}=require('../ollamaHealth');
(async()=>{
 const r=await probe({inference:false,timeoutMs:3500});
 console.log('Local Ollama: '+r.status.toUpperCase()+' | chosen model: '+r.model);
 if(r.status==='offline')console.log('  Start Ollama on this PC before chatting.');
 if(r.status==='model_missing')console.log('  Model not installed. Run SET_AGENT_MODEL.bat or ollama pull '+r.model);
 if(r.status==='not_tested')console.log('  Model installed; run CHECK_AGENT_MODELS.bat to test real inference.');
})().catch(e=>console.log('Ollama readiness unavailable: '+e.message));
