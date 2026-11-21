(function(root,factory){
  const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
  else root.LunaMeetingPlaybackCore=api;
})(typeof window==='object'?window:globalThis,function(){'use strict';
  function create(){
    let messages=[],cursor=-1,displayed=null,paused=false;
    const identity=(item,index)=>item?.id||item?.at+'|'+item?.speaker+'|'+index;
    return {
      ingest(incoming){
        if(!Array.isArray(incoming))return;
        const changed=incoming.length!==messages.length||identity(incoming.at(-1),incoming.length-1)!==identity(messages.at(-1),messages.length-1);
        if(!changed)return;
        const first=messages.length===0;
        messages=incoming;
        if(first){cursor=messages.length-1;displayed=messages.at(-1)||null;}
        else if(cursor>=messages.length)cursor=messages.length-1;
      },
      step(){if(cursor+1<messages.length){cursor++;displayed=messages[cursor];}return displayed;},
      catchUp(){cursor=messages.length-1;displayed=messages.at(-1)||null;paused=false;return displayed;},
      jump(index){if(!Number.isInteger(index)||index<0||index>=messages.length)return displayed;cursor=index;displayed=messages[cursor];paused=true;return displayed;},
      togglePause(){paused=!paused;return paused;},
      setPaused(flag){paused=Boolean(flag);},
      isPaused(){return paused;},
      current(){return displayed;},
      pending(){return Math.max(0,messages.length-1-cursor);},
      length(){return messages.length;},
      items(){return messages.slice();}
    };
  }
  function readingDelay(message,speed=1){
    const count=String(message?.text||'').split(/\s+/).filter(Boolean).length;
    return Math.round(Math.max(3000,Math.min(23000,count/3.25*1000))/Math.max(.5,Math.min(3,speed)));
  }
  return {create,readingDelay};
});
