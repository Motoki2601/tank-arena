import {W,H} from './physics.js';
const colors={player:'#428cb4',brown:'#ac8052',pink:'#be779b',green:'#8b9e42'};
export class Renderer{constructor(canvas){this.canvas=canvas;this.g=canvas.getContext('2d');canvas.width=W*2;canvas.height=H*2;this.g.scale(2,2)}
 draw(world,aim){const g=this.g;const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};const circle=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};rect(0,0,W,H,'#785c3d');rect(18,18,W-36,H-36,'#d2b88c');for(let y=18;y<H-18;y+=38){rect(18,y,W-36,1,'#b79a7060');for(let x=18+(y%2?65:0);x<W-18;x+=130)rect(x,y,1,38,'#b79a7040')}
 for(const [x,y,w,h] of world.walls){rect(x+7,y+8,w,h,'#0003');rect(x,y,w,h,'#755435');rect(x,y-8,w,h,'#aa8052');rect(x,y-8,w,3,'#c4a16d');rect(x+w-5,y-5,5,h,'#8e6844');for(let a=y+24;a<y+h-8;a+=32)rect(x,a,w,1,'#78583955')}
 for(const m of world.mines){circle(m.x+2,m.y+3,10,'#0004');circle(m.x,m.y,10,'#665b37');circle(m.x,m.y,4,m.time<1.5&&Math.floor(m.time*10)%2?'#f54c32':'#e7c45e')}
 for(const t of world.tanks){if(!t.alive)continue;const c=colors[t.type];g.save();g.translate(t.x+3,t.y+5);g.rotate(t.body);rect(-18,-15,36,30,'#0004');g.restore();g.save();g.translate(t.x,t.y);g.rotate(t.body);for(const y of [-15,8]){rect(-18,y,36,7,'#333933');for(let x=-16;x<18;x+=6)rect(x,y,2,7,'#686e62')}rect(-16,-9,32,18,c);rect(-16,-9,32,3,'#ffffff30');g.restore();g.save();g.translate(t.x,t.y-3);g.rotate(t.a);rect(0,-4,25,8,'#374844');rect(0,-4,25,2,'#a0b0a3');circle(0,0,10,'#253832');circle(0,-1,9,c);circle(-2,-3,4,'#ffffff30');g.restore()}
 for(const b of world.bullets){g.strokeStyle='#fff5c19c';g.lineWidth=2;g.beginPath();g.moveTo(b.x,b.y);g.lineTo(b.x-b.vx*.026,b.y-b.vy*.026);g.stroke();circle(b.x,b.y,4,'#8c6d3c');circle(b.x,b.y,2.8,'#fff6d1')}
 for(const e of world.effects){g.globalAlpha=Math.max(0,e.time/.35);circle(e.x,e.y,e.r*(1-e.time/.55),'#e5a02c');g.globalAlpha=1}
 if(aim&&world.state==='playing'){const p=world.player;g.strokeStyle='#ffffff80';g.setLineDash([5,7]);g.beginPath();g.moveTo(p.x+Math.cos(p.a)*28,p.y+Math.sin(p.a)*28);g.lineTo(p.x+Math.cos(p.a)*75,p.y+Math.sin(p.a)*75);g.stroke();g.setLineDash([])}
 }
}
