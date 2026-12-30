import test from 'node:test';import assert from 'node:assert/strict';import {reflect,wallHit,circleHit,STEP,traceAim,clamp,distance,angle,blocked,rayBox,W,H,R,BR,BORDER} from '../src/physics.js';import {World} from '../src/world.js';
test('reflection preserves speed and reverses normal component',()=>assert.deepEqual(reflect({x:3,y:4},{x:1,y:0}),{x:-3,y:4}));
test('swept wall hit catches a fast bullet',()=>{let h=wallHit({x:100,y:200,vx:10000,vy:0},.1,[[460,150,42,300]]);assert.equal(h.nx,-1);assert.ok(Math.abs(h.t-.0357)<1e-8)});
test('swept circle hit',()=>assert.equal(circleHit({x:0,y:0,vx:100,vy:0},{x:50,y:0},1,10),.4));
test('movement does not penetrate boundary',()=>{let w=new World(()=>.5);for(let i=0;i<120;i++)w.move(w.player,-1,0,STEP);assert.ok(w.player.x>=34)});
test('player bullet limit and reflection',()=>{let w=new World(()=>.5);w.player.a=Math.PI;for(let i=0;i<6;i++){w.player.cool=0;w.fire(w.player)}assert.equal(w.bullets.length,5);w.bullets=w.bullets.slice(0,1);for(let i=0;i<60;i++)w.step(STEP,{});assert.ok(w.bullets.some(b=>b.owner===w.player&&b.vx>0)||!w.player.alive)});
test('clear advances mission; miss retries',()=>{let w=new World(()=>.5);w.enemies.forEach(t=>w.kill(t));w.step(STEP,{});assert.equal(w.state,'clear');w.next();assert.equal(w.stage,1);w.kill(w.player);assert.equal(w.lives,2);w.next();assert.equal(w.stage,1);assert.equal(w.state,'playing')});

test('aim guide stops at enemy before wall',()=>{const p={x:100,y:100,a:0,alive:true},e={x:300,y:100,alive:true};const a=traceAim(p,[[400,70,40,100]],[e]);assert.equal(a.target,e);assert.equal(a.segments.length,1);assert.equal(a.segments[0].x2,281)});
test('aim guide reflects at wall and predicts self hit',()=>{const p={x:100,y:300,a:0,alive:true};const a=traceAim(p,[[460,150,42,300]]);assert.equal(a.segments.length,2);assert.equal(a.segments[0].x2,457);assert.equal(a.segments[0].bounce,true);assert.equal(a.target,p);assert.ok(Math.abs(a.segments[1].x2-119)<1e-6)});
test('player movement and projectile tuning',()=>{const w=new World(()=>.5);const x=w.player.x;w.move(w.player,1,0,.5);assert.equal(w.player.x,x+65);w.fire(w.player);assert.equal(w.bullets[0].vx,280)});

test('mine breaks only breakable blocks',()=>{const w=new World(()=>.5);w.walls=[[200,200,44,47,true],[244,200,44,47,false]];w.mines=[{x:230,y:270,time:0,age:0,owner:null}];w.step(STEP,{});assert.equal(w.walls.length,1);assert.equal(w.walls[0][4],false)});
test('destroyed enemies stay destroyed after a miss',()=>{const w=new World(()=>.5);w.stage=1;w.load();w.kill(w.enemies[0]);w.kill(w.player);w.next();assert.equal(w.enemies[0].alive,false);assert.equal(w.enemies[1].alive,true)});
test('extra life after mission five',()=>{const w=new World(()=>.5);w.stage=4;w.load();w.enemies.forEach(t=>w.kill(t));w.step(STEP,{});assert.equal(w.lives,4)});
test('enemy does not take a shot that misses',()=>{const w=new World(()=>.5);w.walls=[[400,18,44,564,false]];assert.equal(w.shotHits(w.enemies[0],Math.PI),false)});
test('every stage is valid and every enemy reachable',async()=>{
 const {stages,COLS,ROWS,CW,CH}=await import('../src/stages.js');const {blocked,R,BORDER}=await import('../src/physics.js');
 const cell=(x,y)=>[Math.floor((x-BORDER)/CW),Math.floor((y-BORDER)/CH)].join();
 stages.forEach((s,n)=>{
  for(const [x,y] of [s.player,...s.enemies])assert.equal(blocked(x,y,R,s.walls),false,`stage ${n+1} unit in wall`);
  const solid=new Set(s.walls.filter(w=>!w[4]).map(w=>cell(w[0]+1,w[1]+1))),seen=new Set([cell(...s.player)]),q=[...seen];
  while(q.length){const [c,r]=q.pop().split(',').map(Number);for(const [i,j] of [[c+1,r],[c-1,r],[c,r+1],[c,r-1]]){const k=`${i},${j}`;if(i>=0&&i<COLS&&j>=0&&j<ROWS&&!solid.has(k)&&!seen.has(k)){seen.add(k);q.push(k)}}}
  for(const [x,y] of s.enemies)assert.ok(seen.has(cell(x,y)),`stage ${n+1} enemy unreachable`);
 });
});

test('clamp, distance and angle at their edges',()=>{assert.equal(clamp(0,0,10),0);assert.equal(clamp(10,0,10),10);assert.equal(clamp(-1,0,10),0);assert.equal(clamp(11,0,10),10);assert.equal(distance({x:5,y:5},{x:5,y:5}),0);assert.equal(distance({x:0,y:0},{x:3,y:4}),5);assert.equal(angle({x:1,y:0},{x:0,y:0}),Math.PI);assert.equal(angle({x:0,y:1},{x:0,y:0}),-Math.PI/2)});
test('touching a border or wall is not blocked',()=>{assert.equal(blocked(34,300,R,[]),false);assert.equal(blocked(33.999,300,R,[]),true);assert.equal(blocked(W-34,H-34,R,[]),false);assert.equal(blocked(84,120,R,[[100,100,40,40]]),false);assert.equal(blocked(84.001,120,R,[[100,100,40,40]]),true)});
test('ray box handles parallel, short and departing rays',()=>{const box=[100,100,140,140];assert.equal(rayBox(0,99,1,0,500,box),null);assert.deepEqual(rayBox(0,100,1,0,500,box),{t:100,nx:-1,ny:0});assert.equal(rayBox(0,120,1,0,99,box),null);assert.equal(rayBox(0,120,1,0,100,box).t,100);assert.equal(rayBox(140,120,1,0,500,box),null);assert.equal(rayBox(120,120,0,0,500,box),null)});
test('circle hit ignores departing and still shells but reports overlap',()=>{const t={x:50,y:0};assert.equal(circleHit({x:0,y:0,vx:-100,vy:0},t,1,10),null);assert.equal(circleHit({x:0,y:0,vx:0,vy:0},t,1,10),null);assert.equal(circleHit({x:45,y:0,vx:-100,vy:0},t,1,10),0);assert.equal(circleHit({x:40,y:0,vx:0,vy:0},t,1,10),0);assert.equal(circleHit({x:0,y:10,vx:100,vy:0},t,1,10),.5);assert.equal(circleHit({x:0,y:0,vx:100,vy:0},t,.39,10),null)});
test('wall hit on the border and in an arena corner',()=>{const lo=BORDER+BR;assert.deepEqual(wallHit({x:lo,y:300,vx:-100,vy:0},.1,[]),{t:0,nx:1,ny:0});assert.equal(wallHit({x:lo,y:300,vx:100,vy:0},.1,[]),null);assert.deepEqual(wallHit({x:lo+10,y:lo+10,vx:-100,vy:-100},.1,[]),{t:.1,nx:1,ny:0});assert.deepEqual(wallHit({x:lo,y:lo+10,vx:100,vy:-100},.1,[]),{t:.1,nx:0,ny:1})});
test('shell starting beside a block corner cannot pass through it',()=>{const walls=[[200,200,40,40]];assert.equal(blocked(197.5,197.5,BR,walls),false);assert.deepEqual(wallHit({x:197.5,y:197.2,vx:100,vy:100},1,walls),{t:0,nx:0,ny:-1});assert.deepEqual(wallHit({x:197.2,y:197.5,vx:100,vy:100},1,walls),{t:0,nx:-1,ny:0});assert.deepEqual(wallHit({x:242.5,y:242.5,vx:-100,vy:0},1,walls),{t:0,nx:1,ny:0});assert.equal(wallHit({x:197.5,y:197.5,vx:-100,vy:-100},1,walls),null);for(const [vx,vy] of [[-100,100],[100,-100],[-100,110],[110,-100]])assert.equal(wallHit({x:197.5,y:197.5,vx,vy},1,walls),null,`passes corner ${vx},${vy}`);const near={x:197.5,y:197.5,vx:100,vy:100};assert.equal(wallHit(near,.001,walls),null);assert.deepEqual(wallHit(near,.01,walls),{t:0,nx:-1,ny:0})});
test('aim guide is empty when the muzzle is inside a wall',()=>assert.deepEqual(traceAim({x:100,y:100,a:0,alive:true},[[110,80,40,40]]),{segments:[],target:null}));
