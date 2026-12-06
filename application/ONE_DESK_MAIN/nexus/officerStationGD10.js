'use strict';
const {createHash}=require('node:crypto');
const path=require('node:path');
const identifier=createHash('sha256').update(path.resolve(__dirname).toLowerCase()).digest('hex');
const marker={service:'one-desk-officer',build:'GD10',installation:identifier};
const endpoint='/.well-known/one-desk-officer';
function stationURL(){
 const port=Number(process.env.LUNA_OFFICER_PORT||3041);
 if(!Number.isInteger(port)||port<1||port>65535)throw Error('LUNA_OFFICER_PORT must be a valid TCP port.');
 return 'http://127.0.0.1:'+port+'/';
}
async function diagnose(){
 const url=stationURL();
 let response;
 try{response=await fetch(new URL(endpoint,url),{redirect:'error',signal:AbortSignal.timeout(1800)});}
 catch{return {state:'offline',message:'Hale is offline. Run START_OFFICER_HALE.bat from this installation, then reconnect.'};}
 const value=await response.json().catch(()=>null);
 if(!response.ok||value?.service!==marker.service||value?.installation!==identifier||value?.build!==marker.build){
  return {state:'conflict',message:'The Officer port is responding from another service or installation. Close the old Officer instance or choose a free LUNA_OFFICER_PORT for both launchers, then reconnect.'};
 }
 return {state:'ready',url};
}
function attach(app){
 app.get('/api/gd10/officer/station',require('./hermesGatewayProbe').localOnly,async(req,res)=>{
  res.set('Cache-Control','no-store');
  try{res.json(await diagnose());}catch(e){res.status(503).json({state:'offline',message:e.message});}
 });
}
module.exports={marker,endpoint,stationURL,diagnose,attach};
