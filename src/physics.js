export const W=960,H=600,BORDER=18,R=16,BR=3,STEP=1/120;
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
export function reflect(v,n){const d=v.x*n.x+v.y*n.y;return {x:v.x-2*d*n.x,y:v.y-2*d*n.y};}
export function blocked(x,y,r,walls){return x-r<BORDER||x+r>W-BORDER||y-r<BORDER||y+r>H-BORDER||walls.some(([a,b,w,h])=>Math.hypot(x-clamp(x,a,a+w),y-clamp(y,b,b+h))<r)}
// Swept ray vs inflated rectangle (axis-aligned). Returns earliest time and normal.
export function rayBox(x,y,vx,vy,max,box){let near=-Infinity,far=Infinity,nx=0,ny=0;for(const [p,v,lo,hi,axis] of [[x,vx,box[0],box[2],0],[y,vy,box[1],box[3],1]]){if(Math.abs(v)<1e-9){if(p<lo||p>hi)return null;continue}let a=(lo-p)/v,b=(hi-p)/v,sg=-Math.sign(v);if(a>b)[a,b]=[b,a];if(a>near){near=a;nx=axis?0:sg;ny=axis?sg:0}far=Math.min(far,b);if(near>far)return null}if(near< -1e-8||near>max||far<0)return null;return {t:Math.max(0,near),nx,ny}}
export function wallHit(b,dt,walls){let best=null;function add(t,nx,ny){if(t>=-1e-8&&t<=dt&&(!best||t<best.t))best={t:Math.max(0,t),nx,ny}}const lo=BORDER+BR,hiX=W-lo,hiY=H-lo;if(b.vx<0)add((lo-b.x)/b.vx,1,0);if(b.vx>0)add((hiX-b.x)/b.vx,-1,0);if(b.vy<0)add((lo-b.y)/b.vy,0,1);if(b.vy>0)add((hiY-b.y)/b.vy,0,-1);for(const [x,y,w,h] of walls){
 // A shell can start in the corner gap that blocked() leaves free but the inflated box covers; rayBox ignores it there. Bounce only if the path reaches the corner within this frame.
 const dx=Math.max(x-b.x,b.x-x-w),dy=Math.max(y-b.y,b.y-y-h);
 if(dx>0&&dy>0&&dx<BR&&dy<BR&&circleHit(b,{x:clamp(b.x,x,x+w),y:clamp(b.y,y,y+h)},dt,BR)!==null){const nx=b.x<x?-1:1,ny=b.y<y?-1:1,inX=b.vx*nx<0,inY=b.vy*ny<0;if(inX&&(!inY||(BR-dx)*Math.abs(b.vy)<=(BR-dy)*Math.abs(b.vx)))add(0,nx,0);else if(inY)add(0,0,ny)}
 const hit=rayBox(b.x,b.y,b.vx,b.vy,dt,[x-BR,y-BR,x+w+BR,y+h+BR]);if(hit)add(hit.t,hit.nx,hit.ny)}return best}
export function circleHit(b,t,dt,r){let x=b.x-t.x,y=b.y-t.y,c=x*x+y*y-r*r;if(c<=0)return 0;let a=b.vx*b.vx+b.vy*b.vy,d=x*b.vx+y*b.vy,disc=d*d-a*c;if(a===0||disc<0||d>=0)return null;let hit=(-d-Math.sqrt(disc))/a;return hit>=0&&hit<=dt?hit:null}

// Predict the current shot against static geometry and current target positions.
// Existing projectiles and future target motion are intentionally not predicted.
export function traceAim(player,walls,enemies=[],mines=[]){
 const vx=Math.cos(player.a),vy=Math.sin(player.a);
 const b={x:player.x+vx*(R+BR+2),y:player.y+vy*(R+BR+2),vx,vy};
 if(blocked(b.x,b.y,BR,walls))return {segments:[],target:null};
 const segments=[];let target=null;
 for(let i=0;i<2;i++){
   const wall=wallHit(b,Math.hypot(W,H)*2,walls);
   let end=wall?.t??Math.hypot(W,H)*2,hit=null;
   for(const t of [...enemies.filter(t=>t.alive),...(i===1?[player]:[]),...mines]){
     const time=circleHit(b,t,end,'alive' in t?R+BR:9);
     if(time!==null){end=time;hit=t}
   }
   const x=b.x+b.vx*end,y=b.y+b.vy*end;
   segments.push({x1:b.x,y1:b.y,x2:x,y2:y,bounce:!hit&&!!wall&&i===0});
   if(hit){target=hit;break}if(!wall||i===1)break;
   const v=reflect({x:b.vx,y:b.vy},{x:wall.nx,y:wall.ny});
   Object.assign(b,{x:x+wall.nx*.01,y:y+wall.ny*.01,vx:v.x,vy:v.y});
 }
 return {segments,target};
}
