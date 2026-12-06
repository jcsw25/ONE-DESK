'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {spawn}=require('node:child_process');
const {Readable,Transform}=require('node:stream'),{pipeline}=require('node:stream/promises');
const location='https://api.github.com/repos/cloudflare/cloudflared/releases/latest';
async function verifiedWindowsHelper(dir,signal,download=false){
 if(process.platform!=='win32'||!['x64','ia32','arm64'].includes(process.arch))throw Error('Internet invites require Windows. Use a local network invite on this platform.');
 const cache=path.join(dir,'invite-helper'),meta=path.join(cache,'verified.json');
 const hashFile=async file=>{const h=crypto.createHash('sha256');for await(const piece of fs.createReadStream(file))h.update(piece);return h.digest('hex');};
 const bundled=path.join(__dirname,'../../../tools/multiplayer/cloudflared-windows-amd64.exe');
 if(process.arch==='x64'&&fs.existsSync(bundled)){
   if(await hashFile(bundled)!=='d0e5ea55d46d0d28e5b55029f5a960b08751594634eb75e43652aeeb0082bcba')throw Error('The bundled sharing helper failed verification. Extract the complete release again.');
   return bundled;
 }
 try{const m=JSON.parse(await fs.promises.readFile(meta,'utf8'));if(/^[a-f0-9]{64}$/.test(m.digest)){
   const exe=path.join(cache,m.digest+'.exe');if(await hashFile(exe)===m.digest)return exe;
 }}catch{}
 if(!download)throw Error('Internet relay is not prepared. Use Prepare Internet sharing once, then Retry.');
 const response=await fetch(location,{headers:{'User-Agent':'ONE-DESK-GD11.1','Accept':'application/vnd.github+json'},signal});
 if(!response.ok)throw Error('Could not retrieve the official Cloudflare release ('+response.status+'). Retry or use a local network invite.');
 const release=await response.json(),filename='cloudflared-windows-'+(process.arch==='ia32'?'386':'amd64')+'.exe';
 const asset=release.assets?.find(a=>a.name===filename),tag=release.tag_name;
 if(!asset||release.prerelease||release.draft||!/^[\w.-]+$/.test(tag)||!/^sha256:[a-f0-9]{64}$/.test(asset.digest||'')||asset.size<100000||asset.size>150*1024*1024)throw Error('The official Windows helper has no verifiable release digest. Try a local network invite.');
 const url='https://github.com/cloudflare/cloudflared/releases/download/'+tag+'/'+filename;if(url!==asset.browser_download_url)throw Error('Unexpected release download address.');
 const data=await fetch(url,{signal});if(!data.ok||!data.body)throw Error('The invite helper could not be downloaded. Retry to resume setup.');
 const digest=asset.digest.slice(7),exe=path.join(cache,digest+'.exe');await fs.promises.mkdir(cache,{recursive:true});
 const temp=path.join(cache,crypto.randomUUID()+'.part'),h=crypto.createHash('sha256');let size=0;
 const verifier=new Transform({transform(chunk,encoding,cb){size+=chunk.length;if(size>asset.size)return cb(Error('Unexpected download size.'));h.update(chunk);cb(null,chunk);}});
 try{await pipeline(Readable.fromWeb(data.body),verifier,fs.createWriteStream(temp,{flags:'wx'}),{signal});
   if(size!==asset.size||h.digest('hex')!==digest)throw Error('The download did not match the published SHA-256.');
   await fs.promises.rename(temp,exe);await fs.promises.writeFile(meta,JSON.stringify({digest,tag,filename}));return exe;
 }finally{await fs.promises.rm(temp,{force:true});}
}
async function openTunnel(dir,port,signal,onExit,probe){
 const exe=await verifiedWindowsHelper(dir,signal);
 signal.throwIfAborted();
 const proc=spawn(exe,['tunnel','--no-autoupdate','--protocol','http2','--url','http://127.0.0.1:'+port],{windowsHide:true,shell:false,stdio:['ignore','pipe','pipe']});
 const terminate=()=>{try{proc.kill();}catch{}};
 signal.addEventListener('abort',terminate,{once:true});
 process.once('exit',terminate);
 return new Promise((resolve,reject)=>{
   let settled=false, ready=false, checking=false, href='', buffer='', note='', lastProbe='no response';
   const expired=setTimeout(()=>fail(href?'The public address did not reach this visit ('+lastProbe+'). Retry or select Same Wi-Fi on a shared network.':'The invite service did not issue an address. Please retry in a few minutes.'),70000);
   const pause=ms=>new Promise(ok=>setTimeout(ok,ms));
   function fail(reason){
     if(settled)return;
     settled=true;clearTimeout(expired);reject(Error(reason));terminate();
   }
   async function check(){
     if(checking||!href)return;
     checking=true;
     while(!settled&&!signal.aborted){
       try{
         const result=await fetch(href+'/visit/ready',{redirect:'error',headers:{Accept:'application/json'},signal:AbortSignal.any([signal,AbortSignal.timeout(5500)])});
         lastProbe='HTTP '+result.status;if(result.ok&&(await result.json()).visit===probe&&!settled&&!signal.aborted){
           ready=settled=true;clearTimeout(expired);resolve({href,close:terminate});return;
         }
       }catch(e){lastProbe=e.cause?.code||e.name;}
       if(!settled&&!signal.aborted)await pause(1700);
     }
   }
   function read(chunk){
     buffer=(buffer+chunk.toString()).slice(-16000);
     if(/429|too many requests|rate limited/i.test(buffer))note='The invite service is busy. Wait a few minutes and create another link.';
     else if(/dial tcp|could not resolve|failed to resolve/i.test(buffer))note='The invite service could not establish a network connection.';
     const links=buffer.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com\b/gi)||[];
     href=links.find(url=>!/^https:\/\/(?:api|www)\./i.test(url))||href;
     if(href)void check();
   }
   proc.stdout.on('data',read);proc.stderr.on('data',read);
   proc.once('error',()=>fail('The official invite helper could not start on this computer.'));
   proc.once('close',()=>{
     process.off('exit',terminate);signal.removeEventListener('abort',terminate);
     if(ready)onExit('Internet sharing stopped. Create a new invite to reconnect.');
     else fail(note||'The invite service closed before the game was reachable. Try again in a few minutes.');
   });
 });
}
async function prepareTunnel(dir){return verifiedWindowsHelper(dir,AbortSignal.timeout(180000),true);}
module.exports={openTunnel,prepareTunnel};
