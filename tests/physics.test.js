import test from 'node:test';import assert from 'node:assert/strict';import {reflect,wallHit,circleHit,STEP,traceAim} from '../src/physics.js';import {World} from '../src/world.js';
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
