// 포탈 너머의 여단장 • 112 × 192 • 00–10 • 1–3층
// 한 번 오프스크린 캔버스에 그린 뒤 결과를 캐시한다.
// layer = "all" | "building" | "fx". 좌표는 한 프레임의 왼쪽 위가 원점이다.
function paintFortress(ctx, id, levels, layer = 'all') {
 if (!Number.isInteger(id) || id < 0 || id > 10) throw new RangeError("id 0–10")
 if (![1,2,3].includes(levels)) throw new RangeError("levels 1–3")
 if (!['all','building','fx'].includes(layer)) throw new RangeError("unknown layer")
 // 효과는 항상 본체 뒤에 놓는다.
 if (layer === 'all') {
  if ([2,3,5,8,10].includes(id)) paintFortress(ctx, id, levels, 'fx')
  return paintFortress(ctx, id, levels, 'building')
 }
 const style = [5,3,6,7,2,8,9,10,1,11,4][id]
 const top = 166 - 30 * levels
 let pass = 'building'
 ctx.save()
 ctx.translate(8,top)
 const base=levels*30, g=base+14
 const I='#160f24',K='#25182c',S='#3b2841',V='#54425c',U='#79657a',H='#b19a99',W='#f6d6a4'
 const G=['#492334','#924331','#db7740','#ffb953','#ffed9f'],T=['#142136','#1c4357','#287178','#3ea497','#8cdebf'],R=['#491731','#902039','#cd3643','#f15c46','#ffac67'],M=['#272037','#4b425b','#736782','#a599a2','#dbcab5'],L=['#192341','#285081','#26929e','#44ebd9','#d9fff8'],F=['#431731','#ae3631','#f46b29','#ffbc43','#fff7b1']
 const N=['#19192e','#2b2f49','#485571','#7d8fa3','#bbc5c1'],B=['#352138','#75413f','#aa6353','#df9870','#f9d592']
 const floorColour=[null,T,M,N,B,B,N,T,N,B,N,T][style]
 function b(x,y,w,h,c){if(w<=0||h<=0||layer!==pass)return;ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
 const p=(x,y,c)=>b(x,y,1,1,c)
 function line(x,y,a,d,c,w=1){const n=Math.max(1,Math.abs(a-x),Math.abs(d-y));for(let j=0;j<=n;j++)b(x+(a-x)*j/n,y+(d-y)*j/n,w,w,c)}
 function oval(x,y,rx,ry,c){for(let j=-ry;j<=ry;j++){const w=Math.floor((rx+.33)*Math.sqrt(1-(j/(ry+.3))**2));b(x-w,y+j,w*2+1,1,c)}}
 const dot=(x,y,r,c)=>oval(x,y,r,r,c)
 function gem(x,y,r,c){for(let j=-r;j<=r;j++){const w=r-Math.abs(j);b(x-w,y+j,w*2+1,1,c)}}
 function slab(x,y,w,h,pal,bulge=1){
  b(x,y,w,h,I);b(x+bulge,y+1,w-bulge*2,h-2,pal[1]);b(x+1,y+bulge,w-2,h-bulge*2,pal[1])
  b(x+1,y+1,w-3,h-3,pal[2]);b(x+1,y+1,w-3,1,pal[3]);b(x+1,y+1,1,h-3,pal[3]);b(x+1,y+1,2,1,pal[4])
 }
 function bar(x,y,w,c=G){b(x,y,w,4,I);b(x+1,y+1,w-2,2,c[1]);b(x+1,y+1,w-2,1,c[3]);b(x+2,y+1,Math.ceil(w*.25),1,c[4]);p(x+w-3,y+1,c[4])}
 function tube(x,y,w,h,c=G){b(x,y,w,h,I);b(x+1,y,w-2,h,c[1]);b(x+1,y,w-3,h,c[2]);b(x+1,y,1,h,c[3]);if(w>=6)b(x+w-2,y,1,h,c[0])}
 function riv(x,y,c=G){b(x-1,y-1,3,3,c[0]);b(x-1,y-1,2,2,c[2]);p(x-1,y-1,c[4])}
 function arch(x,y,w,h,c){const r=Math.min(Math.floor(w/2),h-1);for(let i=0;i<r;i++){let dx=Math.round(r-Math.sqrt(r*r-(r-i-.35)**2));b(x+dx,y+i,w-2*dx,1,c)}b(x,y+r,w,h-r,c)}
 function star(x,y,r,c=G){b(x-1,y-r,3,r*2+1,c[1]);b(x-r+1,y,r*2-1,1,c[2]);gem(x,y,r-1,c[3]);b(x,y-r,1,2*r+1,c[3]);b(x-r,y,r*2+1,1,c[4]);b(x,y-r+1,1,r+1,c[4]);p(x,y,'#ffffff')}
 function lamp(x,y,c=G){
  b(x-2,y,5,6,I);b(x-1,y-1,3,8,I);b(x-2,y,5,1,c[2]);b(x-1,y+1,3,4,c[2]);b(x-1,y+1,2,3,c[3]);b(x,y+1,1,3,c[4]);b(x-1,y+5,3,1,c[1])
 }
 function window(x,y,w=4,h=7,c=G){
  arch(x-1,y-1,w+2,h+2,K);arch(x,y,w,h,c[1]);arch(x+1,y+1,w-2,h-2,c[3]);b(x+1,y+2,1,h-3,c[4]);if(w>4){b(x+Math.floor(w/2),y+1,1,h-1,c[0]);b(x,y+3,w,1,c[0])}b(x-1,y+h+1,w+2,1,c[2])
 }
 function gear(x,y,r,c=G){
  for(let i=0;i<10;i++){let a=i*Math.PI/5;b(x+Math.cos(a)*r-1,y+Math.sin(a)*r-1,3,3,c[1]);b(x+Math.cos(a)*r-1,y+Math.sin(a)*r-1,2,2,c[3])}
  dot(x,y,r-1,c[1]);dot(x,y-1,r-2,c[3]);dot(x,y,r-3,I)
  for(let i=0;i<6;i++)line(x,y,x+Math.round(Math.cos(i*Math.PI/3)*(r-3)),y+Math.round(Math.sin(i*Math.PI/3)*(r-3)),c[2])
  dot(x,y,2,c[1]);b(x-1,y-1,2,2,c[4])
 }
 function vane(x,y,len,col=R,dir=1){
  b(x-1,y-2,3,19,I);b(x,y-2,1,19,G[2]);gem(x,y-3,2,G[2]);gem(x,y-4,1,G[4])
  for(let i=1;i<=len;i++){let dy=Math.round(Math.sin(i/len*5.5)*1.5),h=Math.max(1,7-Math.floor(i/len*6));b(x+dir*i,y+dy-1,1,h+2,I);b(x+dir*i,y+dy,1,h,col[i<=len*.45?2:1]);p(x+dir*i,y+dy,col[3])}
  b(x+dir*3,y+2,1,3,G[3])
 }
 function em(x,y,sz=1){
  for(let s of [-1,1])for(let i=0;i<3;i++){
   let k=10-2*i
   for(let j=2;j<=k;j++){let z=y-1+i*2-Math.floor((j-1)/4)
    b(x+s*j,z,1,2,G[1]);p(x+s*j,z,i===0?G[4]:G[3])}
  }
  gem(x,y,5,G[0]);gem(x,y,4,G[3]);gem(x,y,3,T[1]);b(x,y-2,1,5,L[3]);p(x,y-1,L[4])
 }
 function steam(x,y,w){
  pass='fx'
  const a=[[0,0,2],[-1,-3,3],[1,-6,3],[-2,-9,4],[-6,-10,3],[-8,-13,3],[-13,-15,2],[-17,-16,1]]
  for(let [dx,dy,r] of a){if(w===0&&dy<-9||w===2&&dy<-13)continue;if(w===2){dx=Math.floor(dx*.55);r=Math.max(1,r-1)}dot(x+dx,y+dy,r,'#635576');if(r>1)dot(x+dx-1,y+dy-1,r-1,'#ae92a4');if(r>2)b(x+dx-2,y+dy-2,2,1,'#e7b6a7')}
 }
 function stack(x,y,h,w=8,c=G,sm=0){
  steam(x,y-h-3,sm);pass='building';tube(x-Math.floor(w/2),y-h,w,h,N)
  let a=x-Math.floor(w/2);b(a+2,y-h+1,1,h-1,N[2]);bar(a-1,y-h-2,w+2,c);b(a+1,y-h-2,w-2,1,I);bar(a,y-h+5,w,c)
  if(h>20){bar(a,y-h+13,w,c);b(a+1,y-h+10,1,2,N[4])}
  slab(a-2,y-5,w+4,6,c)
 }
 function platform(){
  // The side steps up towards the far edge. Recessed panels sit behind the original mounts.
  // The side wall is capped below the rim, including the top empty mount.
  const cap = [null,B,M,T,N,N,N,VI,ICE,B,BLUE,T][style]
  for(let j=0;j<12;j++){
   const x=59+j,y=-12-j
   b(x,y,1,25,I);b(x,y+1,1,17,cap[1]);b(x,y+1,1,1,cap[2])
  }
  for(let j=0;j<16;j++){
   let h=Math.min(j*2,24),x=59+j
   b(x,-h,1,g,I);b(x,2-h,1,g-5,j>11?N[0]:N[1])
   for(let f=0;f<=levels;f++){
    let y=30*f-h
    b(x,y-1,1,4,I);b(x,y,1,1,floorColour[2])
    if(f<levels){
     b(x,y+6,1,17,j%6<1?I:floorColour[j===7||j===13?2:1])
     b(x,y+7,1,1,floorColour[2])
     if(j%5===0)b(x,y+3,1,23,K)
    }
   }
   b(x,g-h-9,1,7,N[0])
  }
  slab(65,-25,10,8,cap)
  b(67,-23,6,1,cap[1]);b(68,-22,4,1,cap[0])
  for(let i=0;i<levels;i++){
   let y=30*i
   let mat=style===1?B:style===2?M:style===3?T:N
   tube(69,y-22,5,30,mat)
   b(70,y-17,2,19,mat[1])
   b(71,y-15,1,15,mat[3])
   bar(68,y-5,7,mat)
   line(62,y+25,71,y+8,I,3);line(62,y+25,71,y+8,mat[1],2);line(63,y+24,72,y+7,mat[2])
   b(64,y+14,4,5,I);b(65,y+15,2,3,mat[2])
   if(style===3) b(65,y+15,1,2,L[3])
  }
  for(let i=0;i<levels;i++)for(const [x,off] of [[72,-13],[66,5]]){
   const y=i*30+off
   b(x-6,y-4,12,10,I)
   if(style===4){
    slab(x-6,y-5,13,12,N);b(x+5,y-1,1,5,R[2])
   }else{
    dot(x,y,6,I);dot(x,y,5,floorColour[2]);dot(x,y,4,K)
   }
   for(let k=0;k<4;k++){let w=9-k*2;b(x-Math.floor(w/2),y+5+k,w,1,I);b(x-Math.floor(w/2),y+5+k,1,1,floorColour[2])}
   bar(x-7,y+3,14,style===2?M:style===4?B:G)
   b(x-4,y-5,7,1,floorColour[3]);b(x-5,y-4,10,1,floorColour[1])
   b(x-5,y-4,3,1,floorColour[3])
   b(x-6,y-3,1,6,floorColour[2]);p(x-6,y-3,floorColour[4])
   if(style===4){b(x-5,y-3,2,6,R[1]);b(x-5,y-3,1,3,R[3])}
   if(style===3)b(x-1,y+7,2,2,L[3])
   // Flush connector on an unoccupied mount.
   b(x-4,y-3,9,6,N[0]);b(x-4,y-3,8,1,cap[2]);b(x-4,y-2,1,4,cap[1])
   b(x-3,y-1,7,2,I)
   b(x-1,y-2,3,4,cap[1]);b(x-1,y-1,3,2,cap[2]);p(x,y-1,cap[3])
   p(x-3,y,cap[2]);p(x+3,y,cap[2])
  }
 }
 // Doors stay in shade so the eyes and silhouettes read at play size.
 function inside(y){
  b(4,y,58,30,I)
  for(const x of [9,35]){
   const plum=['#1c152a','#312139','#462d40','#5e3a46']
   const wine=['#231427','#371d31','#52283a','#714038']
   const dusk=['#17142c','#282140','#372e55','#554374']
   const sea=['#17182c','#1c2b3c','#2a424c','#395859']
   const iron=['#171528','#252237','#383246','#554458']
   const c=[null,plum,wine,dusk,wine,plum,iron,sea,dusk,sea,iron,sea][style]
   // Narrow rim, inset panels, low-contrast insignia, two-pixel step.
   arch(x,y+1,24,26,c[0]); arch(x+1,y+3,22,23,c[2]);arch(x+1,y+4,22,22,c[0])
   arch(x+2,y+6,20,18,c[1]);arch(x+4,y+7,16,16,c[0]);arch(x+5,y+8,14,15,c[1])
   for(let k of [4,11,18]){b(x+k,y+11,1,11,c[0]);b(x+k+1,y+12,1,10,c[2])}
   b(x+1,y+19,22,1,c[0]);b(x+2,y+20,20,1,c[2])
   b(x+9,y+11,6,6,c[1]);gem(x+12,y+14,4,c[0]);gem(x+12,y+14,3,c[2]);gem(x+12,y+14,2,c[1]);p(x+12,y+13,c[3]);p(x+12,y+14,c[2])
   for(let k of [2,19]){b(x+k,y+17,3,1,c[0]);b(x+k,y+21,3,1,c[0]);b(x+k,y+12,2,1,c[2])}
   b(x,y+23,24,1,c[0]);b(x+1,y+24,22,2,c[2]);b(x+3,y+24,5,1,c[3])
   b(x+2,y+26,21,1,c[0]);b(x+14,y+25,4,1,c[3])
   p(x+5,y+25,c[1]);p(x+17,y+24,c[1])
  }
 }
 function bevelBay(y,material){
  for(let x of [8,34])for(const s of [-1,1]){
   for(let t=0;t<6;t++){
    let w=[8,6,4,3,2,1][t],u=s>0?x+26-w:x
    b(u,y+1+t,w,1,material[1])
    p(s>0?u:u+w-1,y+1+t,material[3])
   }
  }
 }
 function ledge(y,mat,trim=G){
  b(3,y+27,61,4,I);b(4,y+27,59,1,trim[3]);b(4,y+28,59,2,mat[1])
  for(let x of [10,36]){b(x,y+28,20,1,mat[2]);b(x,y+27,10,1,trim[4]);b(x+2,y+29,4,1,mat[2])}
  b(5,y+30,57,1,I)
 }
 // 08  황동 시계탑
 function copper(){
  for(let i=0;i<levels;i++){
   let y=30*i;inside(y);bevelBay(y,B);ledge(y,T)
   for(const x of [3,58]){
    tube(x,y,6,29,B);b(x+1,y+6,1,11,G[3]);b(x+3,y+4,1,18,G[2])
    for(let k of [1,21,26])bar(x-1,y+k,8,k===21?B:G)
    b(x+1,y+11,4,6,K);b(x+2,y+12,2,4,T[3]);b(x+2,y+12,1,2,T[4])
   }
   tube(32,y+2,4,25,B);bar(31,y+1,6);bar(31,y+22,6);lamp(34,y+6)
   for(let x of [10,36]){b(x,y+1,19,1,G[0]);b(x+1,y+2,15,1,B[0])}
   for(let x of [8,31,56])riv(x,y+29)
  }
  // Boiler room
  slab(3,base,63,15,N);b(5,base+2,58,10,I)
  for(let x of [4,59]){
   slab(x,base,7,14,B);riv(x+3,base+3);riv(x+3,base+10)
  }
  for(let x of [13,43]){
   b(x,base+3,14,7,B[1]);b(x+1,base+4,12,5,F[2]);b(x+1,base+5,12,2,F[3])
   for(let u=0;u<15;u+=3)b(x+u,base+3,2,7,K)
   b(x,base+11,14,1,B[2])
  }
  gear(34,base+6,7);dot(34,base+6,4,K);dot(34,base+6,3,T[2]);gem(34,base+6,2,L[3]);p(34,base+5,L[4])
  // asymmetrical pipe stacks behind curved roof
  stack(21,-18,levels>1?28:21,9,B,1)
  if(levels>1)stack(63,-17,20,7,G,0)
  tube(52,-30,11,23,B);bar(51,-29,13);bar(51,-23,13);b(52,-31,11,2,G[0]);b(53,-31,8,1,G[2])
  for(let x of [55]){tube(x,-18,7,21,B);bar(x-1,-19,9);bar(x-1,-13,9)}
  if(levels>2){vane(39,-58,16,T);b(40,-56,1,11,B[1]);b(39,-54,1,11,G[3])}
  // Copper fish-scale canopy
  for(let j=0;j<21;j++){
   let d=Math.floor(Math.sqrt(1-((20-j)/21)**2)*32),y=j-23
   b(34-d-1,y,2*d+5,1,I);b(34-d+1,y,2*d,1,T[1]);b(34-d+1,y,d+2,1,T[2])
   if(j%5===1){b(34-d+3,y,d,1,T[3]);b(36,y,d-5,1,T[2])}
   if(j%5===0)b(34-d+3,y,d*2-3,1,T[0])
   for(let k of [-1,1]){let x=34+Math.round(k*.74*d);b(x,y,3,1,G[0]);p(x+1,y,k===-1?G[3]:G[2])}
   p(35-d,y,T[4])
  }
  // Raised clock lantern 
  const clock=-24-(levels-1)*3
  b(21,clock,27,-clock,K);b(23,clock,23,-clock,B[1]);b(25,clock,19,-clock,S)
  for(let x of [21,43])tube(x,clock+1,5,-clock,B)
  for(let i=0;i<14;i++){
   let dx=Math.ceil(Math.sqrt((i+1)/14)*13)
   b(34-dx-1,clock-17+i,2*dx+3,1,I);b(34-dx,clock-17+i,dx*2+1,1,T[1]);b(34-dx+1,clock-17+i,dx,1,T[2])
   b(34-Math.floor(dx*.64),clock-17+i,2,1,T[3]);p(34-dx,clock-17+i,T[4]);p(33,clock-17+i,B[3]);p(34,clock-17+i,B[1])
  }
  bar(19,clock-6,31);b(33,clock-23,3,7,K);b(34,clock-23,1,7,G[3]);gem(34,clock-21,2,G[2]);gem(34,clock-22,1,G[4])
  for(let x of [12,53]){
   arch(x-2,-12,10,10,I);arch(x-1,-11,8,9,B[2]);window(x,-10,6,7)
  }
  dot(34,clock,13,I);dot(34,clock,12,G[1]);dot(34,clock-1,11,G[3]);dot(34,clock,10,K);dot(34,clock,9,G[2]);dot(34,clock,8,G[4]);dot(34,clock-1,7,'#fff2bb')
  for(let j=0;j<12;j++){
   let dx=Math.sin(j*Math.PI/6),dy=Math.cos(j*Math.PI/6)
   line(34+Math.round(dx*7),clock+Math.round(dy*7),34+Math.round(dx*(j%3?7:6)),clock+Math.round(dy*(j%3?7:6)),G[1])
  }
  line(33,clock-1,30,clock-3,K,2);line(34,clock,38,clock-5,K);line(34,clock-1,37,clock-5,K);dot(34,clock,1,G[1])
  for(let x of [29,34,39])window(x-2,clock+14,4,-clock-17);if(levels===3)b(27,clock+20,14,1,G[1])
  bar(2,-4,64);b(4,-1,60,3,T[0]);b(8,0,52,1,T[2]);em(34,-3)
  for(let x of [5,61]){slab(x-3,-7,7,10,B);lamp(x,-6)}
 }
 // 04  진홍 성채
 function stone(){
  const stone=['#342137','#574152','#967673','#cca586','#ffdfac']
  function block(x,y,w,h,m=stone){
   b(x,y,w,h,m[0])
   for(let j=0;j<h-1;j+=4){
    for(let t=-(j%8?4:0);t<w;t+=8){
     let a=x+Math.max(0,t),l=Math.min(w,t+8)-Math.max(0,t)
     let c=((t*3+j*5+x)%11)<3
     b(a,y+j,l-1,Math.min(h-j-1,4),m[1]);b(a,y+j,l-1,Math.min(h-j-1,3),m[c?2:3]);b(a,y+j,l-1,1,m[c?3:4]);p(a,y+j+1,m[3])
    }
   }
  }
  function spire(x,h,w){
   let y=-h,r=Math.floor(w/2)
   tube(x-r,y,w,h,stone);b(x-r+2,y,w-6,h,stone[3])
   for(let j=y+2;j<0;j+=5){b(x-r+1,j,w-4,1,stone[2]);b(x-r+3+(j%2?3:1),j,1,3,stone[2])}
   bar(x-r-1,y,w+2,stone);bar(x-r-1,-10,w+2,stone)
   for(let dx of [-3,2]){arch(x+dx-1,y+5,5,10,stone[2]);arch(x+dx,y+5,3,9,K);b(x+dx+1,y+6,1,7,F[3]);b(x+dx+1,y+9,1,3,F[4])}
   b(x-r+1,y+15,w-2,1,stone[1]);b(x-r+1,y+16,w-3,1,stone[4])
   for(let i=0;i<2;i++){b(x-r+2+i*5,y+18,3,1,stone[2]);b(x-r+4+i*5,y+18,1,2,stone[2])}
   // red tiled cone
   let h2=17+(levels-1)*2
   for(let i=0;i<h2;i++){
    let a=Math.floor(i*(r+3)/h2),dy=y-h2+i
    b(x-a-1,dy,2*a+3,1,I);b(x-a,dy,2*a+1,1,R[1]);b(x-a,dy,a+1,1,R[2])
    if(a>0)b(x-a,dy,Math.min(a,2),1,R[3])
    if(i%5===4)b(x-a,dy,a*2+1,1,R[0])
    if(i%5===0)b(x-a,dy,a,1,R[3])
   }
   bar(x-r-3,y-1,w+6,stone);b(x-1,y-h2-4,3,6,K);b(x,y-h2-5,1,6,G[3]);gem(x,y-h2-3,1,G[4])
  }
  for(let i=0;i<levels;i++){
   let y=i*30;inside(y);bevelBay(y,stone);ledge(y,stone,stone)
   tube(32,y+1,5,28,stone);b(33,y+1,3,26,stone[2])
   for(let j of [3,10,17,25])b(33,y+j,3,1,stone[1])
   for(let x of [2,58]){
    b(x,y,7,31,I);block(x+1,y,5,30)
    bar(x-1,y+24,9,stone);bar(x-1,y+2,9,stone)
    b(x+2,y+7,3,12,stone[1]);b(x+3,y+8,1,10,K)
    if(i===0||i===levels-1){
     b(x+1,y+5,5,12,R[1]);b(x+2,y+5,3,14,R[2]);b(x+3,y+17,1,4,R[1]);b(x,y+5,7,1,G[3])
     gem(x+3,y+11,1,G[3]);p(x+3,y+10,G[4]);p(x+3,y+13,G[3])
    }
   }
   for(let x of [11,19,27,38,46,54])b(x,y+28,2,2,stone[1])
   if(i>0){slab(31,y-2,7,8,stone);gem(34,y+1,2,R[1]);p(34,y+1,G[4])}
   lamp(34,y+15)
  }
  slab(1,base,66,15,M);block(3,base+1,62,14,M)
  for(let x of [1,56]){slab(x,base-2,11,17,stone);block(x+1,base,8,13);bar(x-1,base+10,12,stone)}
  for(let x of [16,48]){arch(x,base+3,5,9,K);b(x+2,base+4,1,7,F[2]);b(x+1,base+5,3,1,F[3])}
  arch(23,base-2,22,17,I);arch(24,base-1,20,16,stone[3]);arch(26,base+1,16,14,stone[0])
  for(let i=0;i<6;i++)b(28+i*2,base+(i===0||i===5?5:3),1,11,stone[1])
  b(27,base+6,14,1,stone[2]);b(27,base+10,14,1,stone[1])
  gem(34,base+1,3,G[1]);gem(34,base+1,2,G[3]);p(34,base+1,G[4])
  b(24,base+13,20,1,M[2]);b(22,base+14,24,1,M[1]);b(20,base+15,28,1,M[0])
  // High keep and the war standard
  let y=-49-(levels-1)*5
  b(30,y-4,3,47,I);b(31,y-4,1,47,G[3]);gem(31,y-4,2,G[2]);p(31,y-5,G[4])
  for(let i=0;i<30;i++){
   let x=32+i,yy=y+Math.round(Math.sin((i+1)*.225)*1.6)
   let c=i<5?R[1]:i<14?R[2]:i<20?R[1]:R[2]
   const cut=Math.max(0,i-21),h=8-cut
   b(x,yy-1,1,h+2,I);b(x,yy+14-h,1,h+2,I)
   b(x,yy,1,h,c);b(x,yy+15-h,1,h,i>22?R[1]:c)
   p(x,yy,R[3]);p(x,yy+14,i<22?G[2]:R[3])
  }
  star(42,y+8,4)
  // battlements
  block(12,-22,48,23,stone)
  for(let x=13;x<59;x+=8){slab(x-1,-27,7,8,stone);b(x+1,-24,2,3,stone[1])}
  b(13,-20,45,2,stone[1]);bar(11,-19,48,stone)
  for(let x of [22,30,38,46])window(x,-15,5,10)
  spire(14,levels===1?24:32,15);spire(56,levels>=3?27:23,15)
  block(5,-9,58,10);bar(2,-4,64,stone)
  for(let x=4;x<=59;x+=9){slab(x,-12,7,8,stone);b(x+2,-10,2,3,stone[3])}
  for(let x of [3,53]){slab(x,-5,13,7,stone);b(x+1,-3,10,1,stone[3]);b(x+1,1,4,3,stone[1])}
  // Heraldic red shield under the winged star
  for(let j=0;j<16;j++){
   let w=j<9?9:Math.max(1,10-(j-8)*2)
   b(34-w,-12+j,w*2+1,1,I);b(35-w,-12+j,w*2-1,1,G[2]);b(36-w,-12+j,w*2-3,1,R[1]);b(36-w,-12+j,w-1,1,R[2])
  }
  bar(24,-14,21);em(34,-6)
 }
 // 01  에테르 첨탑
 function arcane(){
  const A=['#231831','#393365','#534a88','#7972ad','#aca3e2']
  const pearl=['#302340','#71617e','#b9a1ae','#edd8c1','#fff4d3']
  function crystal(x,y,r,h,t=L){
   for(let i=-h;i<=h;i++){
    let w=Math.max(0,Math.round(r*(1-Math.abs(i+.16*h)/(i<-.16*h?.84*h:1.16*h))))
    b(x-w-1,y+i,2*w+3,1,t[0]);b(x-w,y+i,w*2+1,1,i>0?t[1]:t[2])
    b(x-w,y+i,w,1,i>0?t[2]:t[3]);p(x-w,y+i,i<=1?t[4]:t[3]);p(x+w,y+i,t[3])
    if(i<0)p(x,y+i,t[4]);else p(x,y+i,t[2])
   }
   if(h>=7){
    line(x-r,y-2,x,y+1,t[4]);line(x,y+1,x+r,y-2,t[3]);line(x,y+1,x,y+h-2,t[3])
    line(x-1,y-h+2,x-r+1,y-2,t[4]);line(x+1,y-h+2,x+r-3,y-2,t[3])
    line(x+1,y+h-3,x+r-3,y-1,t[2])
    star(x-2,y-2,2,L);p(x-4,y-2,'#ffffff')
   }
  }
  for(let i=0;i<levels;i++){
   let y=30*i;inside(y);bevelBay(y,A);ledge(y,A,T)
   for(let x of [2,58]){
    tube(x,y,7,30,A);tube(x+1,y+5,5,20,pearl)
    for(let j=0;j<5;j++){b(x+1,y+4+j,5-j,1,G[2]);b(x+1+j,y+24-j,5-j,1,G[2])}
    slab(x,y+25,7,7,A);gem(x+3,y+28,2,G[3]);gem(x+3,y+28,1,T[1]);p(x+3,y+28,L[3])
    gem(x+3,y+14,3,A[0]);crystal(x+3,y+14,1,4)
   }
   tube(32,y+3,5,23,A);b(34,y+4,1,20,T[3])
   for(let j of [5,22]){gem(34,y+j,2,G[1]);gem(34,y+j,1,G[3])}
   for(let x of [13,39]){b(x,y+27,17,1,T[2]);b(x+6,y+27,5,1,L[3]);p(x+8,y+27,L[4])}
   if(i>0){gem(34,y-1,5,K);gem(34,y-1,4,G[2]);gem(34,y-1,3,A[0]);gem(34,y-1,2,L[2]);p(34,y-1,L[4])}
  }
  // Plinth and conduits
  slab(4,base,61,12,A);bar(8,base,53,G)
  for(let i=0;i<3;i++){b(7-i*2,base+9+2*i,55+i*4,2,I);b(7-i*2,base+9+2*i,53+i*4,1,A[2-i%2])}
  for(let x of [10,18,45,53]){
   arch(x,base+2,5,8,A[0]);arch(x+1,base+3,3,6,T[2]);b(x+2,base+4,1,4,L[3]);p(x+2,base+4,L[4])
  }
  for(let x of [3,59]){slab(x,base+1,8,13,pearl);bar(x-1,base+9,10,G)}
  dot(34,base+6,9,I);dot(34,base+6,8,G[2]);dot(34,base+6,7,A[0]);dot(34,base+6,5,L[1]);crystal(34,base+6,3,6)
  // Astrolabe
  ctx.save();ctx.translate(4,0)
  const c=-35-3*(levels-1),r=16+(levels-1)
  function orbit(rx,ry,angle,layer){
   const a=angle*Math.PI/180
   for(let i=0;i<360;i++){
    let d=i*Math.PI/180,xx=rx*Math.cos(d),yy=ry*Math.sin(d)
    let x=34+xx*Math.cos(a)-yy*Math.sin(a),y=c+xx*Math.sin(a)+yy*Math.cos(a)
    if(layer===1)b(x-1,y-1,3,3,G[0]);else {b(x-1,y,2,1,G[2]);p(x,y,i<235&&i>95?G[3]:G[4])}
   }
  }
  for(let j of [1,2])orbit(r,r,0,j)
  for(let j of [1,2])orbit(r+6,6,-23,j)
  for(let i=0;i<8;i++){
   let x=34+Math.round(r*Math.cos(i*Math.PI/4)),y=c+Math.round(r*Math.sin(i*Math.PI/4))
   gem(x,y,3,I);gem(x,y,2,G[2]);gem(x,y,1,G[4])
  }
  for(let [x,dy] of [[24,-8],[45,4],[30,11],[40,-10],[22,-1]])star(x,c+dy,1,L)
  crystal(34,c,7+(levels-1),12+(levels-1)*2)
  star(34,c-r,4);ctx.restore()
  // staggered pointed towers
  function tower(x,h,w){
   let y=-h+20
   tube(x-w+1,y,2*w-1,-y+1,pearl)
   b(x-w+4,y,2*w-8,-y,A[1])
   if(w>=6){window(x-2,y+4,5,-y-6,L);bar(x-w+1,y+1,2*w-1,G)}
   for(let k=0;k<21;k++){
    let u=Math.floor((k/20)**1.6*w)
    b(x-u-1,k-h,u*2+3,1,I);b(x-u,k-h,u*2+1,1,A[1]);b(x-u,k-h,u+1,1,A[2])
    p(x-u,k-h,k%5===0?G[4]:A[4]);p(x+u,k-h,G[2])
    if(k>9)p(x-1,k-h,A[3])
   }
   b(x,-h-5,1,7,G[3]);gem(x,-h-4,2,G[2]);gem(x,-h-4,1,L[4])
   bar(x-w-1,y,2*w+3,G)
  }
  tower(10,38+levels*3,7);tower(59,37+levels*2,7)
  for(let i=0;i<13;i++){
   const w=14+Math.floor(.9*i),y=i-15
   b(34-w,y,2*w+1,1,A[0]);b(36-w,y,2*w-3,1,A[2]);b(34,y,w-2,1,A[1])
   if(i%4===1)b(36-w,y,2*w-3,1,A[0])
   for(let x of [34-w+1,34+w-1])p(x,y,G[3])
  }
  b(29,-19,16,6,A[0]);bar(28,-20,18,G);b(31,-19,11,1,T[3]);b(36,-22,5,2,G[3]);b(37,-22,3,2,L[3])
  // white and gold wings of the brigade
  for(const s of [-1,1])for(let j=0;j<3;j++){
   let a=24-j*4
   for(let k=3;k<=a;k++){
    let x=34+k*s,y=-12+j*4-Math.floor((k-3)**2*.018),h=k>a-4?2:4
    b(x,y-1,1,h+2,K);b(x,y,1,h,pearl[j===2?2:3]);p(x,y,j===0?pearl[4]:G[3]);p(x,y+h-1,G[2])
   }
  }
  bar(2,-3,63,G)
  gem(34,-8,11,K);gem(34,-8,10,G[3]);gem(34,-8,9,A[1]);gem(34,-8,6,A[0]);star(34,-8,6);gem(34,-8,2,L[2]);p(34,-8,L[4])
  for(let x of [6,61]){slab(x-4,-7,9,10,A);crystal(x,-3,2,4)}
 }
 // 10  철갑 기관성
 function iron(){
  const red=['#3e1e30','#712735','#b84136','#e7643b','#ffba62']
  function wheel(x,y,r){
   dot(x,y,r+1,I);dot(x,y,r,N[2]);dot(x,y,r-1,N[1]);dot(x,y,r-2,I);dot(x,y,2,B[1]);dot(x,y,1,G[2]);p(x-1,y-1,G[4])
  }
  // Red steel exoskeleton
  for(let i=0;i<levels;i++){
   let y=30*i;inside(y);ledge(y,N,B)
   for(let x of [2,58]){
    tube(x,y,7,29,N);slab(x-1,y+2,9,12,red);slab(x-1,y+17,9,12,red)
    b(x+1,y+12,5,7,I);b(x+2,y+12,3,6,M[2]);b(x+2,y+12,1,6,M[4])
    for(let a of [4,8,20,24]){p(x+1,y+a,B[4]);b(x+4,y+a,2,1,red[1])}
    bar(x-1,y+26,10,N)
   }
   tube(31,y+1,6,28,N);slab(31,y+6,6,14,N);b(32,y+9,4,7,I)
   for(let j=0;j<3;j++)b(33,y+10+j*2,2,1,F[2])
   for(let x of [10,37])for(let k of [0,1,2,3]){b(x,y+1+k,5-k,1,N[2]);b(x+16+k,y+1+k,5-k,1,N[2])}
   for(let x of [12,38]){
    for(let k=0;k<4;k++){b(x+4*k,y+27,2,1,G[2]);b(x+4*k+1,y+28,2,1,G[1])}
   }
   slab(29,y+25,10,7,red);riv(34,y+28,N)
  }
  // Single continuous track and drive chain
  const ty=base+8
  for(let i=-8;i<=8;i++){let dx=8-Math.round(Math.sqrt(64-i*i));b(1+dx,ty+i,74-2*dx,1,I)}
  for(let k=0;k<13;k++){b(6+5*k,ty+6,4,2,N[1]);b(6+5*k,ty+6,4,1,N[2])}
  for(let x of [8,20,31,42,53,66])wheel(x,ty,x===8||x===66?6:5)
  b(8,ty,57,2,K);b(8,ty,57,1,N[2])
  for(let x of [8,20,31,42,53,66])riv(x,ty,B)
  slab(2,base-1,68,6,N)
  for(let x of [4,51])slab(x,base-2,16,6,red)
  for(let x of [7,16,54,63])riv(x,base+1,N)
  for(let i=0;i<7;i++){b(24+3*i,base+1,2,2,K);p(24+3*i,base+1,F[1])}
  for(let k=0;k<7;k++){b(73+k,base+k*2,3,2,N[1]);b(73+k,base+k*2,1,2,N[3]);b(72+k,base+k*2,1,2,I)}
  // Foundry bridge and stacks
  if(levels===3)stack(33,-21,35,8,B,2)
  stack(19,-10,30+3*levels,12,red,levels===3?1:0)
  if(levels>1)stack(66,-14,20,8,B,0)
  if(levels>1)vane(44,-53,12,R)
  let y=-35
  // brass pressure vessel
  oval(23,-16,16,13,I);oval(23,-17,15,11,B[1]);b(13,-24,27,15,red[1])
  for(let x of [15,24]){tube(x,-26,6,18,N);b(x+1,-25,1,4,G[2])}
  // engine-house bridge
  b(31,y,29,30,I);b(32,y+1,27,28,N[1]);b(32,y+2,24,26,N[2])
  slab(27,y-4,35,7,red);bar(30,y+1,32,N)
  slab(31,y+4,30,14,N);b(33,y+6,26,8,K)
  for(let x of [34,40,46,52]){
   b(x,y+7,5,6,F[1]);b(x,y+8,4,5,F[3]);b(x,y+10,4,3,F[4]);b(x+4,y+7,1,6,F[2]);b(x+2,y+7,1,6,F[2])
  }
  slab(29,-21,33,10,red)
  for(let x of [33,50,54])riv(x,-18,G)
  tube(63,-20,7,18,B);bar(62,-22,9,N);bar(62,-15,9,N)
  // Cowling, lamp banks, spinning flywheel
  slab(1,-13,66,15,N)
  for(let x of [3,48]){
   slab(x,-11,17,11,red)
   for(let i=0;i<3;i++){b(x+3,-8+i*2,10,1,K);b(x+4,-7+i*2,8,1,red[3])}
  }
  dot(33,-9,13,I);dot(33,-9,12,N[3]);dot(33,-9,11,N[1]);dot(33,-9,10,K);gear(33,-9,9,B)
  dot(33,-9,6,G[0]);dot(33,-9,5,F[2]);dot(33,-9,4,F[3]);dot(32,-10,3,F[4])
  for(let x of [4,62]){b(x-2,-9,6,5,N[0]);b(x-1,-8,4,3,G[3]);b(x,-8,2,2,G[4])}
  for(let x of [12,52]) {b(x,-16,1,6,I);b(x,-16,10,1,N[3]);b(x+9,-16,1,6,N[3])}
 }
 const BLUE=['#111934','#21315c','#355595','#538fd0','#92ccff'],IV=['#362139','#80606c','#bf9481','#ebc99c','#fff1ca'],VI=['#211730','#402150','#633277','#9853ac','#e5a6ee'],AC=['#182336','#19514a','#35976b','#99e555','#f2ffa7'],ICE=['#17204a','#3a527f','#619ece','#97e8f9','#f6ffff'],OR=['#442534','#a8482b','#ed862e','#ffcf72','#fff4b3']
 function trim(x,y,w,h,c){
  for(let j=0;j<h;j++){
   let d=j===0||j===h-1?3:j===1||j===h-2?1:0
   b(x+d,y+j,w-d*2,1,I)
   if(j>0&&j<h-1){let k=j===1||j===h-2?3:1;b(x+k,y+j,w-k*2,1,j===1?c[3]:j>h-4?c[1]:c[2]);p(x+k,y+j,c[3])}
  }
 }
 function gates(mat,acc,glass,kind){
  for(let i=0;i<levels;i++){
   let y=30*i;inside(y);bevelBay(y,mat);ledge(y,mat,acc)
   for(let x of [2,58]){
    tube(x,y,7,30,mat)
    b(x+2,y+6,3,17,mat[1]);b(x+2,y+7,1,15,mat[2])
    bar(x-1,y+1,9,acc);bar(x-1,y+25,9,acc)
    if(kind===1){
     for(let j of [8,17]){line(x+1,y+j,x+5,y+j+5,mat[0]);line(x+1,y+j+1,x+5,y+j+6,mat[3])}
    }else if(kind===2){
     for(let j of [5,17]){slab(x-1,y+j,9,8,mat);riv(x+3,y+j+3,acc)}
     b(x+2,y+13,3,3,acc[1])
    }else if(kind===3){
     b(x+1,y+6,5,17,glass[0]);b(x+2,y+7,3,15,glass[2]);b(x+3,y+8,1,12,glass[3]);b(x+2,y+18,2,3,glass[3])
     b(x+3,y+10,1,2,glass[4]);p(x+4,y+15,glass[4]);bar(x,y+4,7,mat);bar(x,y+21,7,mat)
    }else if(kind===4){
     b(x+1,y+4,5,17,acc[1]);b(x+2,y+5,3,18,acc[2]);p(x+3,y+23,acc[3]);gem(x+3,y+13,2,glass[2]);gem(x+3,y+13,1,glass[4])
    }
   }
   tube(32,y+1,5,27,mat);bar(31,y+2,7,acc);bar(31,y+23,7,acc)
   if(kind===3){gem(34,y+15,3,I);gem(34,y+15,2,acc[2]);gem(34,y+15,1,glass[3])}
   else lamp(34,y+10,glass)
   if(i){slab(31,y-3,7,6,mat);riv(34,y,acc)}
  }
  slab(2,base,64,15,mat);b(4,base+3,59,9,mat[1]);b(4,base+4,60,7,mat[0])
  for(let x of [3,57]){slab(x,base,9,14,mat);bar(x-1,base+10,11,acc);riv(x+4,base+5,acc)}
  for(let x of [13,19,45,51])window(x,base+3,4,7,glass)
  arch(23,base-2,22,16,I);arch(24,base-1,20,15,mat[3]);arch(26,base+1,16,13,mat[0]);arch(27,base+2,14,12,I)
  for(let x=28;x<41;x+=3){b(x,base+4,2,10,B[0]);b(x,base+5,1,8,B[1])}
  b(27,base+8,14,2,mat[0]);b(24,base+13,20,1,mat[2]);b(22,base+14,24,1,mat[1]);gem(34,base+1,2,acc[2]);p(34,base,G[4])
 }
 function peak(x,y,w,h,c){
  for(let i=0;i<h;i++){
   let r=Math.round(w*(i+1)/h),u=y+i
   b(x-r-1,u,r*2+3,1,I);b(x-r+1,u,r*2-1,1,c[1]);b(x-r+1,u,r+1,1,c[2])
   if(i%5===0){b(x-r+1,u,r*2-1,1,c[0]);b(x-r+1,u,r,1,c[1])}
   if(i%5===1)b(x-r+1,u,r,1,c[3])
   p(x-r,u,c[4]);p(x+r,u,c[2]);p(x,u,c[3])
  }
 }
 // 00  교두보 요새
 function post(){
  gates(B,M,G,1)
  // timber watch house, low navy roof & standard
  b(6,-17,59,17,K);b(9,-15,53,13,B[1])
  for(let x=10;x<=60;x+=6){b(x,-16,3,12,B[2]);b(x,-16,1,12,B[3])}
  for(let x of [12,50]){slab(x-2,-14,12,13,B);window(x,-13,7,9)}
  let ht=21+2*levels
  b(30,-ht-19,3,23,I);b(31,-ht-19,1,22,G[2]);gem(31,-ht-18,2,G[3]);p(31,-ht-19,G[4])
  for(let i=0;i<19;i++){
   let z=-ht-16+Math.round(Math.sin(i/3.2)),w=i<15?10:10-(i-14)
   b(33+i,z-1,1,w+2,I);b(33+i,z,1,w,i<9?T[2]:T[1]);p(33+i,z,T[3]);p(33+i,z+w-1,T[3])
  }
  star(40,-ht-11,3)
  if(levels>1){tube(51,-27,8,17,M);bar(50,-29,10,M);b(52,-29,6,1,K)}
  for(let j=0;j<13;j++){
   let w=24+Math.floor(j*.78),y=-28+j
   b(34-w,y,2*w,1,I);b(36-w,y,2*w-4,1,j%4===3?N[0]:N[2]);b(36-w,y,21,1,j%4===3?N[1]:N[3])
   for(let k=-1;k<2;k++)b(31+k*Math.floor(w*.6),y,2,1,N[1])
  }
  bar(1,-16,66,B)
  tube(20,-16,29,14,B);peak(34,-ht-5,17,17,BLUE)
  for(let x=25;x<=42;x+=4)b(x,-14,1,11,B[0])
  for(let x of [4,59]){tube(x,-15,6,16,B);bar(x-1,-8,8,M)}
  bar(1,-4,66,B);em(34,-8)
  for(let x of [7,61])lamp(x,-5)
 }
 // 02  황금사자성
 function lion(){
  gates(N,OR,F,2)
  // chunky gear and gilded heraldic lion
  for(let x of [13,55]){
   stack(x,-7,35+3*levels,9,OR,x===13?2:0)
   tube(x-8,-27,16,27,N);bar(x-9,-29,18,N);bar(x-8,-21,16,OR)
   for(let k=-5;k<6;k+=4){b(x+k,-16,3,11,I);b(x+k+1,-15,1,8,F[2])}
   b(x-4,-35,9,1,N[4])
  }
  trim(6,-13,57,15,N);bar(4,-3,61,OR)
  for(let x of [11,56])gear(x,-6,6,G)
  gear(34,-30,19,OR)
  dot(34,-30,18,I);dot(34,-30,16,N[2]);dot(34,-30,14,N[0]);dot(34,-30,12,G[0])
  let stamp=[
  '    kk    kk    ',
  '   kgwkkkkwgk   ',
  '   kgyyyyyygk   ',
  ' kkbygwwwwgybkk ',
  'kgbwygwyywgywbgk',
  'kbyyyygwwgyyyybk',
  ' kbkwkgyygkwkbk ',
  'kgbbkkgyygkkbbgk',
  'kbybgwwggwwgbybk',
  ' kbgwykkkkywgbk ',
  '  kbgwykkywgbk  ',
  '   kbywwwwybk   ',
  '    kgbkkbgk    ',
  '     kbyybk     ',
  '      kggk      ',
  '       kk       ']
  for(const [j,row] of stamp.entries())for(const [i,k] of [...row].entries())if(k!==' ')b(18+i*2,-42+j*2,2,2,({k:I,b:G[1],g:G[2],y:G[3],w:G[4]})[k])
  for(let x of [29,39]){b(x-1,-29,3,1,R[3]);p(x,-29,F[4])}
  trim(21,-9,26,9,N)
  for(let i=0;i<6;i++)b(24+i*4,-6,2,3,OR[3])
  trim(24,base+1,21,12,N);b(26,base+3,17,7,K)
  for(let j=0;j<4;j++)for(let k=0;k<4;k++)b(27+j*4+k,base+8-k,2,1,OR[3])
 }
 // 03  녹무 연금원
 function alchemy(){
  gates(VI,B,AC,3)
  for(let x of [13,55]){
   let y=(x===13?-37:-31)+3*(3-levels)
   tube(x-6,y,13,-y,VI);bar(x-6,y+1,13,G)
   for(let z=y+6;z<-4;z+=5){b(x-4,z,8,3,VI[0]);b(x-3,z,6,2,AC[2]);b(x-3,z,2,2,AC[3])}
   bar(x-7,y-1,15,B);tube(x-3,y-5,7,5,VI);bar(x-4,y-6,9,B)
   pass='fx'
   for(let i=0;i<5;i++){let a=[0,-2,-5,-3,-5][i]*(x===13?1:-1),r=[2,3,3,2,1][i];dot(x+a,y-8-i*3,r,'#4b805a');dot(x+a,y-9-i*3,r-1,'#99c870')}
   pass='building'
  }
  b(8,-7,55,9,K);bar(1,-5,65,VI)
  // green reagent in blown glass
  const u=-22
  tube(28,u-26,13,18,T);b(30,u-25,9,16,AC[1]);b(31,u-24,2,12,T[4])
  trim(28,u-32,13,9,B);bar(25,u-26,19,G)
  for(let j=-15;j<=15;j++){
   let w=Math.round(Math.sqrt(256-j*j))
   b(34-w-2,u+j,w*2+5,1,I);b(34-w,u+j,w*2+1,1,T[2]);b(35-w,u+j,w*2-1,1,T[0])
   p(34-w,u+j,T[4]);p(34+w,u+j,T[3])
   for(let x=-w+2;x<=w-2;x++){let dy=j-Math.round(1.6*Math.sin(x*.25));if(dy>=-4)p(34+x,u+j,AC[dy===-4?4:dy<0?3:dy<9?2:1])}
  }
  b(30,-38,9,4,T[1]);b(32,-39,2,5,T[3]);b(23,-30,2,5,L[4]);b(25,-32,3,2,L[4]);b(21,-23,1,3,T[4])
  for(let [x,y,r] of [[28,-19,2],[36,-30,1],[40,-17,3],[35,-13,1],[36,-20,1],[42,-28,2]]){
   dot(x,y,r,AC[3]);dot(x,y,r-1,AC[1]);p(x,y-r,AC[4])
  }
  for(let i=0;i<4;i++){b(17+i,-13+2*i,3,4,G[2]);b(49-i,-13+2*i,3,4,G[1])}
  trim(18,-8,33,10,VI);gem(34,-4,6,I);gem(34,-4,5,G[3]);gem(34,-4,4,AC[1]);gem(34,-4,2,AC[3]);p(34,-5,AC[4])
  for(let x of [10,58]){gear(x,-5,5,B);dot(x,-5,2,AC[3])}
  for(let x of [29,34,39]){tube(x-2,base+3,5,9,AC);bar(x-3,base+1,7,VI)}
 }
 // 05  월백 결계탑
 function moon(){
  const silver=['#252149','#514e7f','#969cc0','#d1e3e5','#ffffee']
  gates(ICE,silver,L,3)
  // 전방 결계는 별도 레이어
  pass='fx'
  for(let y=-33;y<g-8;y++){
   let t=(y+33)/(g+25),x=Math.round(75+22*Math.pow(Math.sin(t*Math.PI),.59))
   for(let i=0;i<6;i++)if((y+i)%3===1)p(x-i,y,'#32609b')
   p(x,y,'#85ebff');if(y%12<7)p(x+1,y,'#498cce')
   if((y+25)%27===0){gem(x,y,3,ICE[1]);gem(x,y,2,ICE[2]);star(x,y,2,ICE)}
  }
  pass='building'
  for(let x of [5,56]){
   const u=x+3
   tube(x,-33,9,34,silver)
   b(x+3,-27,3,21,ICE[0]);b(x+4,-25,1,18,ICE[3])
   bar(x-1,-30,11,ICE);bar(x-1,-10,11,ICE)
   for(let j=0;j<13;j++){
    const w=Math.round(4*j/12)
    b(u-w,-44+j,w*2+3,1,ICE[0]);b(u+1-w,-44+j,w*2+1,1,ICE[2]);b(u+1-w,-44+j,w,1,silver[4])
   }
   star(u+1,-46,3,ICE)
  }
  trim(7,-12,56,13,ICE);bar(3,-4,62,silver)
  for(let x of [16,22,44,50])window(x,-10,5,6,ICE)
  const cy=-35
  for(let j=-21;j<=21;j++)for(let i=-21;i<=21;i++){
    const outer=Math.hypot(i,j),inner=Math.hypot(i-8,j+6)
    if(outer<=21&&inner>=18){
      let c=outer>20||inner<19?ICE[0]:outer>18.8||inner<19.9?ICE[3]:j>14?ICE[2]:i< -9||j< -7?silver[4]:silver[3]
      p(34+i,cy+j,c)
    }
  }
  star(39,-43,7,ICE)
  if(levels>1){star(50,-51,2);star(27,-34,2);star(46,-30,2,ICE)}
  if(levels===3)star(29,-58,3,ICE)
  for(let i=0;i<24;i++){
   const w=i<13?12:Math.max(1,12-Math.round((i-12)*.98))
   let y=-23+i
   b(34-w,y,w*2+1,1,K);b(35-w,y,w*2-1,1,silver[3]);b(37-w,y,w*2-5,1,BLUE[2]);b(34,y,w-2,1,BLUE[1])
  }
  bar(22,-24,25,ICE);star(34,-13,6,ICE);gem(34,-13,2,ICE[1]);p(34,-13,ICE[4])
  for(let x of [6,62]){gem(x,-4,5,N[0]);gem(x,-4,4,ICE[3]);gem(x,-4,2,ICE[1]);p(x,-4,ICE[4])}
  arch(23,base-1,22,15,ICE[1]);arch(25,base+1,18,13,ICE[2]);arch(26,base+2,16,12,ICE[0])
  for(let x=29;x<42;x+=4){b(x,base+5,1,8,ICE[2]);p(x,base+10,ICE[4])}
  star(34,base+5,3,ICE)
 }
 // 06  태엽 지휘소
 function auto(){
  gates(B,IV,T,2)
  const mint=['#11303b','#146461','#22a290','#7dffce','#fbffce']
  // Winding key
  tube(32,-54,5,17,G)
  for(let x of [28,40]){
   dot(x,-55,8,I);dot(x,-55,7,G[1]);dot(x,-56,6,G[3]);dot(x,-55,4,G[1]);dot(x,-55,3,T[0]);b(x-4,-60,5,1,G[4])
  }
  if(levels>=2){
   for(let x of [9,59]){
    tube(x-1,-39,3,15,G);gem(x,-39,3,I);gem(x,-39,2,mint[2]);p(x,-40,mint[4])
    if(levels===3){
      let s=x<30?-1:1
      line(x+s*3,-43,x+s*4,-41,mint[3]);line(x+s*5,-46,x+s*7,-42,mint[2])
    }
   }
  }
  for(let x of [11,57]){
   tube(x-4,-25,10,23,N);gear(x,-26,9,G)
   dot(x,-26,5,G[1]);dot(x,-26,4,N[0]);dot(x,-26,3,mint[2]);dot(x-1,-27,1,mint[3])
  }
  trim(12,-44,45,34,B);trim(14,-43,41,31,IV);b(17,-41,33,3,IV[3]);b(21,-42,18,1,IV[4])
  trim(17,-36,35,19,N);trim(18,-35,33,16,mint)
  b(20,-34,29,14,T[0]);b(19,-32,31,10,T[0]);b(21,-34,16,1,T[1]);b(22,-33,4,1,T[2])
  for(let x of [26,42]){
   b(x-2,-30,5,8,T[1]);b(x-1,-31,3,8,mint[3]);b(x-1,-30,2,4,mint[4])
  }
  b(32,-24,5,1,mint[2]);b(33,-23,3,1,mint[3])
  for(let x of [17,50])riv(x,-39,B)
  trim(5,-13,59,15,N);bar(3,-4,62,B)
  for(let x of [8,48]){slab(x,-11,12,8,B);b(x+2,-9,8,4,K);for(let i=0;i<3;i++)b(x+3+2*i,-8,1,2,mint[3])}
  trim(21,-16,26,16,IV)
  for(let x of [26,30,34,38,42]){b(x-1,-12,3,7,K);b(x,-11,1,4,B[1])}
  bar(22,-4,24,G)
  trim(23,base+1,23,13,B);b(26,base+4,17,7,I)
  for(let i=0;i<5;i++){b(28+i*3,base+5,2,4,i<4?mint[3]:T[1])}
 }
 // 07  여단 사령부
 function hq(){
  gates(BLUE,R,G,4)
  // Additional two command stations
  b(4,-29,61,31,I)
  for(let x of [9,35]){
   arch(x,-27,24,25,BLUE[2]);arch(x+1,-26,22,24,BLUE[1]);arch(x+2,-24,20,22,N[0])
   for(let j=0;j<5;j++){p(x+3+j*4,-7,BLUE[3]);p(x+3+j*4,-21,BLUE[3])}
   arch(x+5,-21,14,17,BLUE[0]);arch(x+6,-20,12,16,BLUE[1])
   b(x+11,-20,2,16,BLUE[0]);b(x+4,-10,16,2,BLUE[0])
   gem(x+11,-14,4,BLUE[0]);gem(x+11,-14,2,BLUE[2]);p(x+11,-14,BLUE[3])
  }
  for(let x of [3,32,58]){
   tube(x,-26,6,26,IV);bar(x-1,-24,8,G);bar(x-1,-8,8,G)
  }
  bar(2,-4,63,G);bar(3,-30,62,IV)
  for(let [x,y,dir,c] of [[18,-51,-1,BLUE],[51,-51,1,R],[34,-63,1,G]]){
   if(y===-51&&levels<2)continue;vane(x,y,16,c,dir);tube(x-1,y+9,3,15,B)
  }
  for(let i=0;i<=18;i++){
   let w=Math.round(i*1.77)
   b(33-w,-49+i,w*2+4,1,I);b(34-w,-49+i,w*2+2,1,BLUE[1])
   b(34-w,-49+i,w,1,BLUE[2]);b(34-w,-49+i,4,1,G[3]);b(33+w,-49+i,2,1,G[2])
   if(i%4===1)b(37-w,-49+i,w*2-5,1,N[1])
  }
  bar(3,-32,63,G);trim(21,-42,28,14,BLUE);em(34,-35)
  for(let x of [5,57]){slab(x,-32,8,11,IV);lamp(x+3,-30)}
  for(let x of [31,37]){b(x,base+3,1,9,G[1]);b(x-1,base+7,3,1,G[3])}
 }
 // 09  만군의 병영
 function host(){
  const green=['#112034','#19444c','#21625d','#49937a','#a9d585']
  gates(IV,green,G,4)
  // Signal pennants and assembly hall
  for(const [x,f] of [[12,-52],[56,-48]]){
   if(levels===3||(x===12&&levels===2))vane(x,f,14,green,x<30?1:-1)
   tube(x-7,-36,15,32,green)
   slab(x-9,-35,19,20,IV);arch(x-5,-32,11,16,green[0])
   b(x-4,-29,9,13,green[2]);b(x-1,-31,3,16,green[2])
   for(let i=-1;i<=1;i++){b(x+i*3,-25+Math.abs(i)*2,1,6,G[3]);b(x+i*3,-25+Math.abs(i)*2,1,2,G[4])}
   for(let d of [-7,-1,5])slab(x+d-1,-39,5,7,IV)
   bar(x-9,-16,19,G)
  }
  peak(34,-49,20,20,green)
  b(17,-31,35,29,I);b(19,-30,31,27,IV[2]);arch(21,-28,27,25,green[0])
  for(let x of [4,54]){slab(x,-14,11,14,green);window(x+2,-13,7,9)}
  for(let t=0;t<21;t++){let r=t<15?10:10-(t-15)*2;b(34-r,-29+t,r*2+1,1,green[2]);b(34-r,-29+t,2,1,G[2]);b(33+r,-29+t,2,1,G[3])}
  bar(21,-31,27,G);star(34,-39,4)
  for(let i=0;i<3;i++){
   for(let j=0;j<=5;j++){
    let y=-26+j+4*i
    b(34-j,y,1,2,G[3]);b(34+j,y,1,2,G[3]);p(34-j,y,G[4])
   }
  }
  for(let x of [16,46]){tube(x,-22,7,20,IV);bar(x-1,-21,9,G);lamp(x+3,-14)}
  bar(1,-4,65,G);slab(16,-8,37,10,green)
  for(let x=19;x<51;x+=5)riv(x,-3)
  arch(21,base-4,27,18,I);arch(22,base-3,25,17,IV[3]);arch(24,base-1,21,15,T[0])
  arch(25,base+1,19,13,I)
  for(let j=0;j<5;j++){b(27+j*4,base+1,1,6-Math.abs(2-j),IV[1])}
  b(24,base+13,21,2,B[3]);b(22,base+15,26,1,B[1]);b(28,base+10,15,3,G[1])
  b(27,base+9,15,1,G[0]);b(29,base+11,11,1,G[2])
  for(let x of [23,45]){lamp(x,base+3,G);p(x,base+4,G[4])}
 }
 platform()
 ;[null,copper,stone,arcane,iron,post,lion,alchemy,moon,auto,hq,host][style]()
 ctx.restore()
}

if (typeof module !== "undefined" && module.exports) module.exports = paintFortress
