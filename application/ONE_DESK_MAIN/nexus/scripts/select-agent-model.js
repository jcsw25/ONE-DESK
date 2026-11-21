'use strict';
const fs=require('node:fs'),path=require('node:path'),readline=require('node:readline/promises');
const config=path.join(__dirname,'..','modelConfig.json');
async function choose({request=fetch,ask,output=console.log,configPath=config}={}){
 const response=await request('http://127.0.0.1:11434/api/tags',{signal:AbortSignal.timeout(5000)});
 if(!response.ok)throw Error('Ollama returned HTTP '+response.status);
 const installed=require('../ollamaHealth').modelNames(await response.json());
 if(!installed.length)throw Error('No local models installed. Run `ollama pull llama3.2:3b` first.');
 output('Installed local Ollama models:');installed.forEach((name,i)=>output('  '+(i+1)+'. '+name));
 const selected=Number((await ask('Choose model number (or press Enter to cancel): ')).trim());
 if(!Number.isSafeInteger(selected)||selected<1||selected>installed.length)return {changed:false};
 const model=installed[selected-1];fs.writeFileSync(configPath,JSON.stringify({model,note:'Owner-selected installed Ollama model; change requires restart'},null,2)+'\n',{mode:0o600});
 output('Selected: '+model+' — restart Luna Desk to use it.');return {changed:true,model};
}
if(require.main===module){
 const rl=readline.createInterface({input:process.stdin,output:process.stdout});
 choose({ask:text=>rl.question(text)}).catch(e=>{console.error('Model selection unavailable: '+e.message);process.exitCode=1;}).finally(()=>rl.close());
}
module.exports={choose};
