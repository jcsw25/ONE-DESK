"use strict";
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const MAX_IMAGE_BYTES=2*1024*1024;
const MAX_IMAGES=3;
const TYPES=Object.freeze({'image/png':'.png','image/jpeg':'.jpg','image/webp':'.webp'});
function inspect(images){
  if(images===undefined||images===null)return [];
  if(!Array.isArray(images)||images.length>MAX_IMAGES)throw Error('Choose up to 3 images');
  return images.map(x=>{
    if(!x||typeof x.name!=='string'||x.name.length>110||typeof x.mime!=='string'||!TYPES[x.mime]||typeof x.data!=='string'||x.data.length>MAX_IMAGE_BYTES*2)throw Error('Invalid image (PNG, JPEG or WebP; maximum 2 MB)');
    const encoded=x.data.replace(/^data:image\/(?:png|jpeg|webp);base64,/,'');
    if(!encoded||encoded.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))throw Error('Invalid image encoding');
    const bytes=Buffer.from(encoded,'base64');
    if(bytes.length===0||bytes.length>MAX_IMAGE_BYTES||bytes.toString('base64')!==encoded)throw Error('Image exceeds 2 MB or has invalid encoding');
    const png=bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'));
    const jpeg=bytes.length>=3&&bytes.subarray(0,3).equals(Buffer.from('ffd8ff','hex'));
    const webp=bytes.length>=12&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
    if(!((x.mime==='image/png'&&png)||(x.mime==='image/jpeg'&&jpeg)||(x.mime==='image/webp'&&webp)))throw Error('Image contents do not match the selected format');
    return {name:path.win32.basename(path.posix.basename(x.name)),mime:x.mime,bytes,base64:encoded};
  });
}
function save(images,folder){
  fs.mkdirSync(folder,{recursive:true});
  return images.map(x=>{
    const id=crypto.randomUUID(),file=path.join(folder,id+TYPES[x.mime]);
    fs.writeFileSync(file,x.bytes,{flag:'wx',mode:0o600});
    return {id,name:x.name,mime:x.mime,size:x.bytes.length,url:'/api/luna-messenger/media/'+id};
  });
}
function fromSaved(items,folder){
  return (items||[]).filter(x=>x&&TYPES[x.mime]&&/^[a-f0-9-]{36}$/.test(x.id||'')).map(x=>{
    const b=fs.readFileSync(path.join(folder,x.id+TYPES[x.mime]));
    return inspect([{name:x.name,mime:x.mime,data:b.toString('base64')}])[0];
  });
}
function serve(req,res,folders){
  const id=req.params.id;
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id||''))return res.sendStatus(404);
  for(const folder of folders)for(const [mime,ext] of Object.entries(TYPES)){
    const name=path.join(folder,id+ext);
    if(fs.existsSync(name)){
      res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');
      res.type(mime);return res.sendFile(name);
    }
  }
  res.sendStatus(404);
}
module.exports={inspect,save,fromSaved,serve,MAX_IMAGE_BYTES,MAX_IMAGES};
