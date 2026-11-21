'use strict';
// Real Ollama, isolated history and HTTP server: never writes production chat or board memory.
const fs=require('fs'),os=require('os'),path=require('path'),assert=require('node:assert/strict');
const app=require('express')();app.use(require('express').json());
const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-private-live-'));
require('../privateChat').attach(app,{directory});
const server=app.listen(0,'127.0.0.1',async()=>{
 try{
  const base='http://127.0.0.1:'+server.address().port;let tokens=0,reply='',done=false;
  const start=Date.now();const response=await fetch(base+'/api/private-chat/Maya',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:'I want to compare investments over several days to weeks. As Maya, what evidence would you ask me for first? Please answer in two short sentences.'})});
  let buffer='';for await(const chunk of response.body){buffer+=Buffer.from(chunk).toString();let index;while((index=buffer.indexOf('\n'))>=0){const event=JSON.parse(buffer.slice(0,index));buffer=buffer.slice(index+1);if(event.type==='error')throw Error(event.error);if(event.type==='delta'){tokens++;reply+=event.text;}if(event.type==='done')done=true;}}
  assert.ok(done&&tokens>1&&reply.length>20);
  const own=await(await fetch(base+'/api/private-chat/Maya')).json(),other=await(await fetch(base+'/api/private-chat/Dex')).json();assert.equal(own.messages.length,2);assert.equal(other.messages.length,0);
  const forbidden=await fetch(base+'/api/private-chat/Maya',{headers:{Origin:'https://example.com'}});assert.equal(forbidden.status,403);
  console.log(JSON.stringify({model:own.model,deltaEvents:tokens,seconds:(Date.now()-start)/1000,reply,persistedMessages:own.messages.length,otherAgentMessages:other.messages.length,crossOriginStatus:forbidden.status,directory},null,2));
 }catch(e){console.error(e);process.exitCode=1;}finally{server.close();}
});
