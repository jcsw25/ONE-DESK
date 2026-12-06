'use strict';
// Owner appearance is rendered from the saved choices at the same proportions as the town cast.
window.drawTownAvatar=function(c,x,y,look={},time=0,walking=false,sitting=false,dir=1){
 const skin=['#f8deca','#efbb95','#d99e78','#bf815f','#935f49','#704432'][look.skin||0],hair=['#332e3a','#5e3b32','#a86248','#d0aa62','#a6a6b3','#93405e','#347579','#f1e8df','#db77a1'][look.hair||0],coat=['#41797d','#414f77','#914e6d','#60774f','#b87d52','#796091','#494958'][look.coat||0],eye=['#513d35','#56806c','#5085a0','#6c537e','#92704e'][look.eyeColor||0],shoe=['#533c37','#2e2c38','#84634d','#b6a383'][look.shoes||0],ink='#3f3341';
 const step=walking?Math.sin(time*10):0, bob=sitting?3:Math.abs(step)*1.2;
 c.save();c.translate(Math.round(x),Math.round(y));c.fillStyle='#33274035';c.beginPath();c.ellipse(0,1,8,2.4,0,0,7);c.fill();c.translate(0,bob);c.scale(dir==='left'||dir===-1?-1:1,1);
 function poly(points,fill,outline=true){c.beginPath();points.forEach(([u,v],i)=>i?c.lineTo(u,v):c.moveTo(u,v));c.closePath();c.fillStyle=fill;c.fill();if(outline){c.strokeStyle=ink;c.lineWidth=.82;c.lineJoin='round';c.stroke();}}
 function oval(u,v,rx,ry,fill,outline=false){c.fillStyle=fill;c.beginPath();c.ellipse(u,v,rx,ry,0,0,Math.PI*2);c.fill();if(outline){c.lineWidth=.77;c.strokeStyle=ink;c.stroke();}}
 function line(u,v,a,b,color,w=.7){c.beginPath();c.strokeStyle=color;c.lineWidth=w;c.moveTo(u,v);c.lineTo(a,b);c.stroke();}
 const long=[1,3,4].includes(look.style);
 if(long)oval(0,-24,9,10,hair,true);
 for(const leg of [-1,1]){const q=sitting?-2:step*leg*2;poly([[leg*5,-11],[leg,-11],[leg,-3+q],[leg*5,-2+q]],'#555366');oval(leg*3.5,-1.6+q,3.1,1.65,shoe,true);}
 poly([[-6,-17],[-4,-21],[4,-21],[6,-17],[5.5,-8],[-5.5,-8]],coat);
 for(const side of [-1,1]){poly([[side*5,-19],[side*7,-17],[side*8,-12+step*side],[side*5.4,-11],[side*4,-15]],coat);oval(side*7,-10.8+step*side,1.9,2.1,skin,true);}
 poly([[-3,-20],[0,-18],[3,-20],[1.8,-15],[-1,-15]],'#faf0dc',false);
 if(!look.outfit){poly([[0,-18],[1.2,-16],[.5,-13],[-.7,-14],[-.7,-16]],'#514464',false);line(-4,-19,-1,-14,'#ad9fa9');}
 if(look.outfit===1){line(0,-16,0,-9,'#c8bbaa',.9);line(2,-13,4,-13,'#c8bbaa',1);}
 if(look.outfit===2){for(let h=-15;h<=-10;h+=2)line(-4,h,4,h,'#ffffff48',.7);}
 if(look.outfit===3){line(-5,-10,5,-10,'#d5ac58',1.1);oval(3,-16,1,1,'#e1c67b');}
 if(look.outfit===4){poly([[-5,-17],[-1,-18],[1,-16],[5,-18],[6,-13],[5,-11],[-5,-11]],coat);line(-4,-12,4,-12,'#eedcb1',1.2);}
 if(look.outfit===5){poly([[-5,-19],[0,-17],[5,-19],[2,-15],[0,-17],[-2,-15]],'#e8dfd2');poly([[-3,-18],[-.4,-17],[2.5,-18],[2.6,-16],[-.4,-17],[-3,-16]],ink);}
 c.save();c.translate(0,-21);c.scale(1.12,1.06);c.translate(0,21);
 oval(-7.3,-26.5,1.7,2.5,skin,true);oval(7.3,-26.5,1.7,2.5,skin,true);
 oval(0,-27,7.8,7.05,skin,true);
 const eyeSize=look.eyes===2?1.8:look.eyes===1?1.05:1.45;
 for(const side of [-1,1]){oval(3.3*side,-26.9,1.23,eyeSize,ink);oval(3.3*side+.12,-26.5,.74,eyeSize*.64,eye);oval(3.3*side-.27,-27.5,.47,.55,'#fffbf6');line(2.4*side,-29,4.4*side,-29.3,hair,.62);oval(5.3*side,-24.9,1.2,.52,'#d8827766');}
 line(-.9,-23.4,.5,-23.1,'#9b5b61');line(.5,-23.1,1.3,-23.5,'#9b5b61');
 poly([[-8,-25.7],[-8.8,-30.1],[-7.6,-33.5],[-4.7,-35.1],[-2.7,-36],[1.5,-35.6],[3.5,-36.1],[6.7,-34.2],[8.8,-30.8],[8,-25.5],[6.7,-28.2],[5,-29.7],[3,-30.7],[.8,-29.2],[-.2,-30.5],[-3.4,-28.8],[-3,-30.8],[-5.6,-29.4]],hair);
 line(-5.8,-32.8,-3.8,-34,'#ffffff48',1);line(-2.8,-34.2,1,-34.7,'#ffffff34',.8);
 if(look.style===1||look.style===3){poly([[-7,-31],[-8.7,-27],[-8.5,look.style===1?-18:-22],[-6,-21],[-5.5,-27]],hair);poly([[6,-30],[8,-25],[8,look.style===1?-18:-22],[6,-21.4]],hair);}
 if(look.style===2){for(const [u,v] of [[-7,-31],[-5,-33],[-2,-34],[2,-34],[6,-32]])oval(u,v,2.3,1.9,hair);}
 if(look.style===4){oval(8,-29,3.3,4.5,hair,true);line(7,-30.5,8.6,-30,'#b988ab',1.4);}
 if(look.face===1){oval(-1,-23.9,1.5,.55,hair);oval(1,-23.9,1.5,.55,hair);}
 if(look.face===2){for(const u of [-5.6,-4.5,4,5.2])oval(u,-25,.38,.38,'#925f4e');}
 if(look.style===5){poly([[-7,-32],[-5,-34],[3,-34],[6,-31],[1,-32],[-3,-30],[-2,-32]],hair);line(-5,-32,3,-33,'#ffffff4a');}
 if(look.face===3){c.beginPath();c.arc(.3,-24.2,1.8,.1,2.9);c.strokeStyle='#9e5963';c.stroke();}if(look.face===4){line(-5,-29.3,-2,-28.6,ink,1);line(2,-28.6,5,-29.3,ink,1);}
 if(dir==='up'){oval(0,-27,8.2,8.4,hair,true);line(-4,-32,1,-34,'#ffffff38',.8);if(long)oval(0,-23,7.6,6.5,hair,true);}else if(dir==='left'||dir==='right'){oval(-3.8,-26.5,3.7,4.6,skin);oval(3.7,-26.7,1.3,1.5,ink);line(4,-23.8,5.5,-24,ink,.6);}
 if(look.accessory===1){poly([[-7,-32],[-5.5,-37],[4.3,-37.7],[6.1,-33]],'#cea467');line(-6,-33,6,-33.5,'#534351',1.6);oval(0,-32.2,9.5,1.4,'#dcb67f',true);}
 if(look.accessory===2&&dir!=='up'){for(const u of [-3.4,3.4]){c.beginPath();c.ellipse(u,-26.8,2.3,1.8,0,0,7);c.strokeStyle='#4f4453';c.lineWidth=.65;c.stroke();}line(-1,-27,1,-27,'#4f4453');}
 if(look.accessory===3){poly([[-5,-20.5],[5,-20],[3,-18],[-4,-18]],'#c66881');poly([[1,-19],[4,-18],[2,-13],[0,-14]],'#c66881');}
 if(look.accessory===4){oval(-.5,-33.2,7.5,3.1,coat,true);poly([[-1,-32],[7,-32.8],[9,-31.6],[2,-30.8]],coat);}
 if(look.accessory===5){c.beginPath();c.arc(0,-27.5,8.4,Math.PI,Math.PI*2);c.lineWidth=1.8;c.strokeStyle='#4c405e';c.stroke();for(const u of [-8,8]){oval(u,-26.2,1.9,3.5,'#47404f',true);line(u,-28,u,-25,'#baa4d5',.8);}}
 c.restore();c.restore();
};

