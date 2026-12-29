import {W,H,R,BR,blocked,clamp,distance,angle,wallHit,circleHit,reflect} from './physics.js';
import {stages} from './stages.js';

export const BLAST=65;
// speed: movement, bullet: shell speed, shots: live shells, delay: reload,
// turret: radians/s, search: how many angles the AI tries (0 = only roughly aims)
export const kinds={
 player:{speed:130,bullet:280,shots:5,delay:.25,bounces:1},
 brown:{speed:0,bullet:230,shots:1,delay:2.8,bounces:1,turret:.9,search:0},
 gray:{speed:45,bullet:240,shots:1,delay:2.3,bounces:1,turret:1.6,search:0},
 teal:{speed:55,bullet:440,shots:1,delay:2.4,bounces:0,turret:2.2,search:1},
 pink:{speed:78,bullet:255,shots:3,delay:1.3,bounces:1,turret:2.6,search:72},
 yellow:{speed:112,bullet:240,shots:1,delay:2.6,bounces:1,turret:1.8,search:0,mines:3},
 green:{speed:0,bullet:420,shots:2,delay:2.2,bounces:2,turret:2.4,search:180},
};
const tank=(x,y,type)=>({x,y,type,a:0,body:0,alive:true,cool:1,turn:0,dir:0,think:0,want:null,mineCool:3});
const turnToward=(from,to,max)=>from+clamp(Math.atan2(Math.sin(to-from),Math.cos(to-from)),-max,max);

export class World{
 constructor(random=Math.random){this.random=random;this.reset()}
 reset(){this.stage=0;this.lives=3;this.kills=0;this.load()}
 load(){
  const s=stages[this.stage];
  this.walls=s.walls.map(w=>[...w]);
  this.enemies=s.enemies.map(e=>tank(...e));
  this.wrecks=[];this.tracks=[];
  this.spawn();
 }
 // Player start and transient objects. Destroyed enemies and blocks stay destroyed after a miss.
 spawn(){
  const s=stages[this.stage];
  this.player=tank(...s.player,'player');this.player.cool=0;
  s.enemies.forEach(([x,y],i)=>{const t=this.enemies[i];if(t.alive)Object.assign(t,{x,y,cool:1.5,want:null,think:0,mineCool:3,a:Math.PI,body:Math.PI})});
  this.bullets=[];this.mines=[];this.effects=[];this.events=[];this.time=0;this.state='playing';
 }
 get tanks(){return [this.player,...this.enemies]}
 next(){
  if(this.state==='clear'&&this.stage+1<stages.length){this.stage++;this.load()}
  else if(this.state==='miss')this.spawn();
  else this.reset();
 }
 move(t,vx,vy,dt){
  const len=Math.hypot(vx,vy);if(len<.001)return false;
  const d=kinds[t.type].speed*dt/Math.max(1,len),x0=t.x,y0=t.y;
  const ok=(x,y)=>!blocked(x,y,R,this.walls)&&!this.tanks.some(o=>o!==t&&o.alive&&Math.hypot(o.x-x,o.y-y)<2*R);
  if(ok(t.x+vx*d,t.y))t.x+=vx*d;
  if(ok(t.x,t.y+vy*d))t.y+=vy*d;
  t.body=Math.atan2(vy,vx);
  const moved=Math.hypot(t.x-x0,t.y-y0);
  t.trail=(t.trail||0)+moved;
  if(t.trail>12){t.trail=0;this.tracks.push({x:t.x,y:t.y,a:t.body});if(this.tracks.length>400)this.tracks.shift()}
  return moved>d*len*.5;
 }
 fire(t){
  const k=kinds[t.type];
  if(!t.alive||t.cool>0||this.bullets.filter(b=>b.owner===t&&!b.dead).length>=k.shots)return false;
  const x=t.x+Math.cos(t.a)*(R+BR+2),y=t.y+Math.sin(t.a)*(R+BR+2);
  if(blocked(x,y,BR,this.walls))return false;
  this.bullets.push({x,y,vx:Math.cos(t.a)*k.bullet,vy:Math.sin(t.a)*k.bullet,owner:t,bounces:k.bounces,age:0,dead:false});
  t.cool=k.delay;this.events.push('fire');return true;
 }
 mine(t=this.player){
  const max=t===this.player?2:kinds[t.type].mines||0;
  if(this.state!=='playing'||this.mines.filter(m=>m.owner===t).length>=max)return false;
  this.mines.push({x:t.x,y:t.y,time:t===this.player?6:5,age:0,owner:t});this.events.push('mine');return true;
 }
 kill(t){
  if(!t.alive)return;t.alive=false;
  this.effects.push({x:t.x,y:t.y,r:38,time:.35});this.wrecks.push({x:t.x,y:t.y,type:t.type});this.events.push('boom');
  if(t===this.player){this.lives--;this.state=this.lives?'miss':'over'}else this.kills++;
 }
 // Would a shell fired from t at angle a reach the player (without hitting a friend or itself)?
 shotHits(t,a){
  const k=kinds[t.type],p=this.player;
  const b={x:t.x+Math.cos(a)*(R+BR+2),y:t.y+Math.sin(a)*(R+BR+2),vx:Math.cos(a),vy:Math.sin(a)};
  if(blocked(b.x,b.y,BR,this.walls))return false;
  for(let i=0;i<=k.bounces;i++){
   const wall=wallHit(b,2000,this.walls);let at=wall?.t??2000,hit=null;
   for(const o of this.tanks){if(!o.alive||(o===t&&i===0))continue;const v=circleHit(b,o,at,R+BR);if(v!==null){at=v;hit=o}}
   if(hit)return hit===p;
   if(!wall)return false;
   b.x+=b.vx*wall.t+wall.nx*.01;b.y+=b.vy*wall.t+wall.ny*.01;
   const v=reflect({x:b.vx,y:b.vy},{x:wall.nx,y:wall.ny});b.vx=v.x;b.vy=v.y;
  }
  return false;
 }
 // Direct shot first, then sweep outward for a ricochet angle.
 enemyAim(t){
  const direct=angle(t,this.player),n=kinds[t.type].search;
  if(this.shotHits(t,direct))return direct;
  for(let i=1;i<=n/2;i++)for(const side of [1,-1]){const a=direct+side*i*Math.PI*2/n;if(this.shotHits(t,a))return a}
  return null;
 }
 updateEnemy(t,dt){
  const k=kinds[t.type],p=this.player;
  t.think-=dt;
  if(t.think<=0){
   t.think=k.search>1?.25:.7+this.random()*.5;
   t.want=k.search?this.enemyAim(t):angle(t,p)+(this.random()-.5)*.9;
  }
  const idle=angle(t,p)+Math.sin(this.time*1.3+t.x)*.8;
  t.a=turnToward(t.a,t.want??idle,k.turret*dt);
  if(t.cool<=0&&this.shotHits(t,t.a))this.fire(t);
  if(!k.speed||this.time<1)return;
  t.turn-=dt;
  if(t.turn<=0){t.turn=.5+this.random();t.dir=angle(t,p)+(this.random()-.5)*(distance(t,p)<150?6:3.5)}
  // Dodge incoming shells, then stay clear of mines.
  for(const b of this.bullets)if(!b.dead&&b.owner!==t&&distance(b,t)<110&&(t.x-b.x)*b.vx+(t.y-b.y)*b.vy>0&&(k.speed>50)){
   const side=(t.x-b.x)*b.vy-(t.y-b.y)*b.vx>0?-1:1;t.dir=Math.atan2(b.vy,b.vx)+side*Math.PI/2;break;
  }
  for(const m of this.mines)if(distance(m,t)<BLAST+30){t.dir=angle(m,t);break}
  if(!this.move(t,Math.cos(t.dir),Math.sin(t.dir),dt)){t.dir+=Math.PI/2+this.random()*Math.PI;t.turn=.4}
  if(k.mines){t.mineCool-=dt;if(t.mineCool<=0&&this.enemies.every(o=>o===t||!o.alive||distance(o,t)>BLAST+30)){this.mine(t);t.mineCool=3+this.random()*3}}
 }
 step(dt,input={}){
  this.effects.forEach(e=>e.time-=dt);this.effects=this.effects.filter(e=>e.time>0);
  if(this.state!=='playing')return;
  this.time+=dt;
  for(const t of this.tanks)t.cool=Math.max(0,t.cool-dt);
  const p=this.player;
  this.move(p,input.x||0,input.y||0,dt);
  if(Number.isFinite(input.aim))p.a=input.aim;
  if(input.fire)this.fire(p);
  if(input.mine)this.mine();
  for(const t of this.enemies)if(t.alive)this.updateEnemy(t,dt);
  this.updateBullets(dt);
  this.updateMines(dt);
  if(this.state==='playing'&&this.enemies.every(t=>!t.alive)){
   this.state=this.stage===stages.length-1?'won':'clear';
   if(this.state==='clear'&&(this.stage+1)%5===0){this.lives++;this.events.push('life')}
  }
 }
 updateBullets(dt){
  for(const b of this.bullets){
   if(b.dead)continue;b.age+=dt;let remain=dt;
   for(let i=0;i<4&&remain>1e-7&&!b.dead;i++){
    const wall=wallHit(b,remain,this.walls);let hit=null,at=wall?.t??remain;
    for(const t of this.tanks){if(!t.alive||(t===b.owner&&b.age<.10))continue;const v=circleHit(b,t,at,R+BR);if(v!==null){at=v;hit=t}}
    for(const m of this.mines){const v=circleHit(b,m,at,9);if(v!==null){at=v;hit=m}}
    b.x+=b.vx*at;b.y+=b.vy*at;remain-=at;
    if(hit){b.dead=true;if('alive' in hit)this.kill(hit);else hit.time=0;break}
    if(!wall)break;
    if(b.bounces--<=0){b.dead=true;break}
    const v=reflect({x:b.vx,y:b.vy},{x:wall.nx,y:wall.ny});b.vx=v.x;b.vy=v.y;b.x+=wall.nx*.01;b.y+=wall.ny*.01;this.events.push('bounce');
   }
   if(b.age>9)b.dead=true;
  }
  for(let i=0;i<this.bullets.length;i++)for(let j=i+1;j<this.bullets.length;j++){const a=this.bullets[i],b=this.bullets[j];if(!a.dead&&!b.dead&&distance(a,b)<BR*2){a.dead=b.dead=true;this.effects.push({x:a.x,y:a.y,r:12,time:.2})}}
  this.bullets=this.bullets.filter(b=>!b.dead);
 }
 updateMines(dt){
  for(const m of this.mines){m.time-=dt;m.age+=dt;if(m.age>1.2&&this.tanks.some(t=>t.alive&&t!==m.owner&&distance(t,m)<30))m.time=Math.min(m.time,.8)}
  const pending=this.mines.filter(m=>m.time<=0),done=new Set();
  while(pending.length){
   const m=pending.pop();if(done.has(m))continue;done.add(m);
   this.effects.push({x:m.x,y:m.y,r:BLAST,time:.35});this.events.push('boom');
   for(const t of this.tanks)if(t.alive&&distance(t,m)<BLAST)this.kill(t);
   for(const other of this.mines)if(!done.has(other)&&distance(other,m)<BLAST)pending.push(other);
   this.bullets=this.bullets.filter(b=>distance(b,m)>BLAST);
   this.walls=this.walls.filter(([x,y,w,h,soft])=>!soft||Math.hypot(m.x-clamp(m.x,x,x+w),m.y-clamp(m.y,y,y+h))>=BLAST);
  }
  this.mines=this.mines.filter(m=>!done.has(m));
 }
}
