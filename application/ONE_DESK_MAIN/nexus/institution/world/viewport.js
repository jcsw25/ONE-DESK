'use strict';
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),{randomUUID}=require('node:crypto');
const {visible,eligible,allowedRoom}=require('./perception');
let atlas;
function load(){
 if(atlas)return atlas;
 const bytes=fs.readFileSync(path.join(__dirname,'viewport-art.bin')),start=4+bytes.readUInt32LE();
 const meta=JSON.parse(bytes.subarray(4,start)),cache=new Map();
 function layer(id){if(cache.has(id))return cache.get(id);const entry=meta.layers[id];if(!entry)return null;
  const [w,h,offset,len]=entry,image={w,h,data:z.inflateSync(bytes.subarray(start+offset,start+offset+len))};cache.set(id,image);return image;}
 return atlas={scenery:meta.scenery,layer};
}
function chunk(name,data){const len=Buffer.alloc(4),crc=Buffer.alloc(4),piece=Buffer.concat([Buffer.from(name),data]);len.writeUInt32BE(data.length);crc.writeUInt32BE(z.crc32(piece));return Buffer.concat([len,piece,crc]);}
function capture(o){
 if(!eligible.has(o.actor)||!allowedRoom(o.location.room))throw Error('View unavailable.');
 const size=144,center=size/2,a=o.location,left=Math.round(a.x-center),top=Math.round(a.y-center);
 const data=Buffer.alloc(size*(size*3+1)),art=load(),floor=art.layer(a.room);
 function pixel(x,y,src,i){const j=y*(size*3+1)+1+x*3,alpha=src[i+3]/255;for(let k=0;k<3;k++)data[j+k]=Math.round(data[j+k]*(1-alpha)+src[i+k]*alpha);}
 const mask=new Uint8Array(size*size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const xx=x+left,yy=y+top;if(xx<0||yy<0||xx>=floor.w||yy>=floor.h||!visible(a,{room:a.room,x:xx,y:yy},o.visibility.radius))continue;mask[y*size+x]=1;pixel(x,y,floor.data,(yy*floor.w+xx)*4);}
 const sprites=[...(a.room==='town'?art.scenery.filter(p=>visible(a,{room:'town',x:p.x,y:p.y+(p.type==='landmark'?19:0)},o.visibility.radius)).map(p=>({...p,key:'scenery/'+p.id})):[]),...[{id:o.actor,...a},...o.nearbyActors].filter(p=>eligible.has(p.id)).map(p=>({...p,key:'actor/'+p.id}))].sort((a,b)=>a.y-b.y);
 for(const p of sprites){const im=art.layer(p.key);if(!im)continue;const l=Math.round(p.x-left-im.w/2),t=Math.round(p.y-top-im.h);
  for(let y=0;y<im.h;y++)for(let x=0;x<im.w;x++){const xx=x+l,yy=y+t;if(xx>=0&&yy>=0&&xx<size&&yy<size&&mask[yy*size+xx])pixel(xx,yy,im.data,(y*im.w+x)*4);}}
 const hdr=Buffer.alloc(13);hdr.writeUInt32BE(size);hdr.writeUInt32BE(size,4);hdr[8]=8;hdr[9]=2;const id=randomUUID();
 return {id,actor:o.actor,revision:o.revision,at:o.timestamp,bounds:{left,top,size},image:{name:id+'.png',mime:'image/png',data:Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',hdr),chunk('IDAT',z.deflateSync(data)),chunk('IEND',Buffer.alloc(0))]).toString('base64')}};
}
module.exports={capture};
