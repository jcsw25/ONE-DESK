'use strict';
const fs=require('fs');
const wait=new Int32Array(new SharedArrayBuffer(4));
function write(file,value){
 const temporary=file+'.tmp';fs.writeFileSync(temporary,JSON.stringify(value,null,2));
 for(let attempt=0;attempt<10;attempt++){
  try{fs.renameSync(temporary,file);return;}
  catch(error){if(!['EPERM','EBUSY','EACCES'].includes(error.code))throw error;Atomics.wait(wait,0,0,Math.min(25*2**attempt,400));if(attempt===9){fs.copyFileSync(temporary,file);return;}}
 }
}
module.exports={write};
