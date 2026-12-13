import test from 'node:test';import assert from 'node:assert/strict';import {reflect,wallHit,circleHit,STEP,traceAim} from '../src/physics.js';import {World} from '../src/world.js';
test('reflection preserves speed and reverses normal component',()=>assert.deepEqual(reflect({x:3,y:4},{x:1,y:0}),{x:-3,y:4}));
test('swept wall hit catches a fast bullet',()=>{let h=wallHit({x:100,y:200,vx:10000,vy:0},.1,[[460,150,42,300]]);assert.equal(h.nx,-1);assert.ok(Math.abs(h.t-.0357)<1e-8)});
test('swept circle hit',()=>assert.equal(circleHit({x:0,y:0,vx:100,vy:0},{x:50,y:0},1,10),.4));
test('movement does not penetrate boundary',()=>{let w=new World(()=>.5);for(let i=0;i<120;i++)w.move(w.player,-1,0,STEP);assert.ok(w.player.x>=34)});
test('player bullet limit and reflection',()=>{let w=new World(()=>.5);w.player.a=Math.PI;for(let i=0;i<6;i++){w.player.cool=0;w.fire(w.player)}assert.equal(w.bullets.length,5);w.bullets=w.bullets.slice(0,1);for(let i=0;i<60;i++)w.step(STEP,{});assert.ok(w.bullets.some(b=>b.owner===w.player&&b.vx>0)||!w.player.alive)});
test('clear advances mission; miss retries',()=>{let w=new World(()=>.5);w.enemies.forEach(t=>w.kill(t));w.step(STEP,{});assert.equal(w.state,'clear');w.next();assert.equal(w.stage,1);w.kill(w.player);assert.equal(w.lives,2);w.next();assert.equal(w.stage,1);assert.equal(w.state,'playing')});

test('aim guide stops at enemy before wall',()=>{const p={x:100,y:100,a:0,alive:true},e={x:300,y:100,alive:true};const a=traceAim(p,[[400,70,40,100]],[e]);assert.equal(a.target,e);assert.equal(a.segments.length,1);assert.equal(a.segments[0].x2,281)});
test('aim guide reflects at wall and predicts self hit',()=>{const p={x:100,y:300,a:0,alive:true};const a=traceAim(p,[[460,150,42,300]]);assert.equal(a.segments.length,2);assert.equal(a.segments[0].x2,457);assert.equal(a.segments[0].bounce,true);assert.equal(a.target,p);assert.ok(Math.abs(a.segments[1].x2-119)<1e-6)});
test('player movement and projectile tuning',()=>{const w=new World(()=>.5);w.move(w.player,1,0,.5);assert.equal(w.player.x,165);w.fire(w.player);assert.equal(w.bullets[0].vx,280)});
