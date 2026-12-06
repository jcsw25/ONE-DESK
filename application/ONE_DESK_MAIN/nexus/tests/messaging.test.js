'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const express = require('express');
const profiles = require('../boardProfiles');
const privateChat = require('../privateChat');

function stream(text) {
  return new Response(JSON.stringify({message:{content:text}})+'\n'+JSON.stringify({done:true})+'\n');
}

test('messaging inbox lists genuine agent identities and saved previews without touching other chats', async t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(),'luna-messaging-'));
  t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));
  const app = express();app.use(express.json());
  privateChat.attach(app,{directory,model:'test-fixture',request:async()=>stream('Source-backed response.')});
  const server=await new Promise(resolve=>{
    const listener=app.listen(0,'127.0.0.1',()=>resolve(listener));
  });
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base='http://127.0.0.1:'+server.address().port;
  const empty=await fetch(base+'/api/private-chat/agents');
  assert.equal(empty.status,200);
  const initial=await empty.json();
  assert.equal(initial.trading,'OFF');
  assert.equal(initial.storage,'local');
  assert.deepEqual(initial.agents.map(a=>a.name),profiles.map(a=>a.name));
  assert.ok(initial.agents.every(a=>a.messageCount===0&&a.lastAt===null&&a.lastPreview===null));
  assert.ok(!initial.agents.some(a=>a.name==='Hale'));

  const reply=await fetch(base+'/api/private-chat/Maya',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({message:'Hello'})
  });
  assert.equal(reply.status,200);
  assert.match(await reply.text(),/Source-backed response/);

  const index=await (await fetch(base+'/api/private-chat/agents')).json();
  const maya=index.agents.find(a=>a.name==='Maya');
  const dex=index.agents.find(a=>a.name==='Dex');
  assert.equal(maya.messageCount,2);
  assert.equal(maya.lastPreview,'Source-backed response.');
  assert.equal(maya.lastRole,'assistant');
  assert.ok(Number.isFinite(maya.lastAt));
  assert.equal(dex.messageCount,0);
  assert.equal(dex.lastPreview,null);
  assert.equal((await fetch(base+'/api/private-chat/Unknown')).status,400);
  assert.equal((await fetch(base+'/api/private-chat/agents',{headers:{Origin:'https://example.org'}})).status,403);
});

test('Messaging sidebar and Hermes-powered composer are available while preserving legacy chat view',()=>{
  const root=path.join(__dirname,'..','public');
  const home=fs.readFileSync(path.join(root,'mission-control.html'),'utf8');
  const page=fs.readFileSync(path.join(root,'messaging.html'),'utf8');
  const js=fs.readFileSync(path.join(root,'messaging.js'),'utf8');
  const shell=fs.readFileSync(path.join(root,'solar-shell.js'),'utf8');
  assert.match(home,/href="\/messaging\.html"/);
  assert.match(shell,/\['Messaging','\/messaging\.html'/);
  assert.match(page,/Agent Messenger|Messages/);
  assert.match(page,/id="msgContactList"/);
  assert.match(page,/id="msgMessages"/);
  assert.match(page,/id="msgForm"/);
  assert.match(page,/msgFileInput/);
  assert.match(page,/messaging-legacy.html/);
  assert.match(js,/\/api\/luna-messenger\/agents/);
  assert.match(js,/\/api\/luna-messenger\//);
  assert.match(page,/type="file"/);
});
