import {W,H,traceAim} from './physics.js';
const colors={player:'#428cb4',brown:'#ac8052',gray:'#858b8e',teal:'#3f9a8c',pink:'#be779b',yellow:'#d6b13c',green:'#6f9a3a'};
export class Renderer{constructor(canvas){this.canvas=canvas;this.g=canvas.getContext('2d');canvas.width=W*2;canvas.height=H*2;this.g.scale(2,2)}
 draw(world,aim){const g=this.g;const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};const circle=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};rect(0,0,W,H,'#785c3d');rect(18,18,W-36,H-36,'#d2b88c');for(let y=18;y<H-18;y+=38){rect(18,y,W-36,1,'#b79a7060');for(let x=18+(y%2?65:0);x<W-18;x+=130)rect(x,y,1,38,'#b79a7040')}
 for(const k of world.tracks){g.save();g.translate(k.x,k.y);g.rotate(k.a);rect(-3,-14,5,6,'#6b4f3040');rect(-3,8,5,6,'#6b4f3040');g.restore()}
 for(const w of world.wrecks){g.save();g.translate(w.x,w.y);g.rotate(Math.PI/4);rect(-17,-5,34,10,'#2b2a24aa');rect(-5,-17,10,34,'#2b2a24aa');rect(-14,-2,28,4,colors[w.type]);rect(-2,-14,4,28,colors[w.type]);g.restore()}
 const walls=[...world.walls].sort((a,b)=>a[1]-b[1]);
 for(const [x,y,w,h] of walls)rect(x+7,y+8,w,h,'#0003');
 for(const [x,y,w,h,soft] of walls){
  rect(x,y,w,h,soft?'#8a4f35':'#755435');rect(x,y-8,w,h,soft?'#bd7450':'#aa8052');rect(x,y-8,w,3,soft?'#d99a74':'#c4a16d');
  if(soft){rect(x,y-8+h/2,w,2,'#7d452e');rect(x+w/2,y-8,2,h/2,'#7d452e');rect(x+w/4,y-8+h/2,2,h/2,'#7d452e');rect(x+w-1,y-8,1,h,'#7d452e')}
 }
 for(const m of world.mines){circle(m.x+2,m.y+3,10,'#0004');circle(m.x,m.y,10,'#665b37');circle(m.x,m.y,4,m.time<1.5&&Math.floor(m.time*10)%2?'#f54c32':'#e7c45e')}

 if(aim&&world.state==='playing'){
   const p=world.player,{segments,target}=traceAim(p,world.walls,world.enemies,world.mines);
   const color=target===p?'#f05242':target&&world.enemies.includes(target)?'#21a66a':'#1686c4';
   g.save();g.lineCap='round';
   segments.forEach((s,i)=>{
     g.setLineDash(i?[10,9]:[16,8]);
     for(const [width,stroke] of [[6,'#243229bc'],[3.5,color]]){
       g.lineWidth=width;g.strokeStyle=stroke;g.beginPath();g.moveTo(s.x1,s.y1);g.lineTo(s.x2,s.y2);g.stroke();
     }
     if(s.bounce){g.setLineDash([]);circle(s.x2,s.y2,7,'#263b40');circle(s.x2,s.y2,4,'#f5ffff')}
   });
   g.setLineDash([]);
   if(target&&'alive'in target){g.strokeStyle=color;g.lineWidth=4;g.beginPath();g.arc(target.x,target.y,23,0,Math.PI*2);g.stroke()}
   g.restore();
 }
 for(const t of world.tanks){if(!t.alive)continue;const c=colors[t.type];g.save();g.translate(t.x+3,t.y+5);g.rotate(t.body);rect(-18,-15,36,30,'#0004');g.restore();g.save();g.translate(t.x,t.y);g.rotate(t.body);for(const y of [-15,8]){rect(-18,y,36,7,'#333933');for(let x=-16;x<18;x+=6)rect(x,y,2,7,'#686e62')}rect(-16,-9,32,18,c);rect(-16,-9,32,3,'#ffffff30');g.restore();g.save();g.translate(t.x,t.y-3);g.rotate(t.a);rect(0,-4,25,8,'#374844');rect(0,-4,25,2,'#a0b0a3');circle(0,0,10,'#253832');circle(0,-1,9,c);circle(-2,-3,4,'#ffffff30');g.restore()}
 for(const b of world.bullets){
   const own=b.owner===world.player,color=own?'#19aee8':'#ff502f',tail=22/Math.hypot(b.vx,b.vy);
   g.save();g.lineCap='round';g.beginPath();g.moveTo(b.x,b.y);g.lineTo(b.x-b.vx*tail,b.y-b.vy*tail);g.strokeStyle='#302824';g.lineWidth=7;g.stroke();g.strokeStyle=color;g.lineWidth=4;g.stroke();g.restore();
   circle(b.x,b.y,8,'#272a24');circle(b.x,b.y,6.5,color);circle(b.x,b.y,3,'#fffdf2');
 }
 for(const e of world.effects){g.globalAlpha=Math.max(0,e.time/.35);circle(e.x,e.y,e.r*(1-e.time/.55),'#e5a02c');g.globalAlpha=1}

 }
}
