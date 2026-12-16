// 요새 선택용 32 × 32 픽셀 문장. paintFortress와 ID가 같다.
function paintEmblem(ctx,id){
 if (!Number.isInteger(id) || id < 0 || id > 10) throw new RangeError("id 0–10")
 ctx.save()
 const I='#160f24', gold=['#492334','#924331','#db7740','#ffb953','#ffed9f'],
 blue=['#192341','#285081','#26929e','#44ebd9','#d9fff8'],
 sea=['#142136','#1c4357','#287178','#3ea497','#8cdebf'],
 red=['#491731','#902039','#cd3643','#f15c46','#ffac67'],
 steel=['#19192e','#2b2f49','#485571','#7d8fa3','#bbc5c1'],
 ice=['#252149','#514e7f','#92c4e8','#c4f7ff','#ffffee'],
 lime=['#154345','#28774c','#63ba4f','#c5f26e','#ffffc4']
 function b(x,y,w,h,c){
  if(w<1||h<1)return
  ctx.fillStyle=c
  ctx.fillRect(Math.round(x),Math.round(y),w,h)
 }
 function circle(x,y,r,c){
  for(let j=-r;j<=r;j++){
   const w=Math.floor(Math.sqrt((r+.36)**2-j*j))
   b(x-w,y+j,w*2+1,1,c)
  }
 }
 function star(x,y,r,col=gold){
  for(let j=-r;j<=r;j++){
   const w=Math.max(0,r-2*Math.abs(j)-1)
   b(x-w,y+j,2*w+1,1,col[3])
  }
  b(x,y-r+1,1,2*r-1,col[4])
  b(x-r+1,y,r*2-1,1,col[4])
 }
 function shield(col){
  for(let j=0;j<26;j++){
   const w=j<14?12:25-j
   const y=3+j
   for(let k=0;k<=4;k++){
    if(k>j)break
    b(16-w+k,y,w*2+1-2*k,1,[I,gold[3],gold[1],col[0],col[1]][k])
   }
   if(j>3)b(20-w,y,w-3,1,col[2])
  }
  b(6,4,12,1,gold[4]);b(6,5,2,1,gold[3])
 }
 function gear(){
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6, x=Math.round(15+Math.cos(a)*12),y=Math.round(15+Math.sin(a)*12)
   b(x-2,y-2,5,5,I);b(x-1,y-1,3,3,steel[2]);b(x-1,y-1,3,1,steel[4])
  }
  circle(15,15,12,I);circle(15,15,11,steel[3]);circle(15,16,10,steel[1]);circle(15,15,9,I)
 }
 switch(id){
  case 0: {
   shield(sea)
   for(let d of [-1,1])for(let j=0;j<3;j++)for(let k=1;k<=10-j*2;k++){
    b(16+d*k,13+j*2-Math.floor(k/4),1,2,gold[1])
    b(16+d*k,13+j*2-Math.floor(k/4),1,1,gold[4-j%2])
   }
   circle(16,15,5,I);star(16,15,6);circle(16,15,2,blue[3]);b(15,14,2,1,blue[4])
   break
  }
  case 1: {
   for(let y=-12;y<=12;y++)for(let x=-12;x<=12;x++){
    const d=Math.hypot(x,y)
    if(d>9.36&&d<=12.36)b(15+x,15+y,1,1,d>11.36?I:d>10.36?gold[3]:gold[1])
   }
   for(let j=-14;j<=14;j++){
    let w=Math.floor((14-Math.abs(j))*.65)
    b(15-w,15+j,w*2+1,1,I);b(16-w,15+j,2*w-1,1,blue[1])
    b(17-w,15+j,w-1,1,blue[3]);b(16,15+j,w-2,1,blue[2])
    if(w>2)b(15,15+j,1,1,blue[4])
   }
   star(12,14,4,ice);star(25,6,3);star(5,23,3)
   break
  }
  case 2: {
   gear()
   const stamp=['    kk    kk    ','   kgwkkkkwgk   ','   kgyyyyyygk   ',' kkbygwwwwgybkk ',
    'kgbwygwyywgywbgk','kbyyyygwwgyyyybk',' kbkwkgyygkwkbk ','kgbbkkgyygkkbbgk',
    'kbybgwwggwwgbybk',' kbgwykkkkywgbk ','  kbgwykkywgbk  ','   kbywwwwybk   ',
    '    kgbkkbgk    ','     kbyybk     ','      kggk      ','       kk       ']
   for(const [y,row] of stamp.entries())for(const [x,k] of [...row].entries()){
    if(k!==' ') b(x+8,y+8,1,1,({k:I,b:gold[1],g:gold[2],y:gold[3],w:gold[4]})[k])
   }
   break
  }
  case 3: {
   circle(15,19,11,I);circle(15,19,10,sea[3]);circle(15,19,9,sea[0])
   b(10,3,11,10,I);b(11,4,9,9,sea[2]);b(12,4,7,11,sea[0]);b(12,7,1,5,ice[4])
   b(11,1,9,5,I);b(12,2,7,3,gold[2]);b(8,5,15,3,I);b(9,6,13,1,gold[3])
   for(let j=-2;j<=9;j++){
    const w=Math.floor(Math.sqrt(86-j*j))
    for(let x=-w;x<=w;x++){
     const h=j+Math.round(Math.sin(x*.58))
     if(h>=-1)b(x+15,j+19,1,1,lime[h===-1?4:h<2?3:h<7?2:1])
    }
   }
   circle(18,20,2,lime[3]);circle(18,20,1,lime[1]);circle(12,23,1,lime[3])
   b(8,14,2,4,ice[4]);b(10,13,2,2,ice[4]);circle(18,14,1,lime[3]);star(25,8,3,lime)
   break
  }
  case 4: {
   shield(red)
   b(9,10,15,7,I);b(10,12,13,7,I)
   for(let x of [10,15,20]){b(x,9,3,5,I);b(x,10,3,4,gold[4])}
   b(10,13,13,2,gold[3]);b(11,15,11,3,gold[2]);b(11,15,3,3,gold[4]);b(18,15,3,3,gold[4])
   b(10,18,13,1,gold[1]);star(16,21,3)
   break
  }
  case 5: {
   for(let j=-13;j<=13;j++)for(let i=-13;i<=13;i++){
    const d=Math.hypot(i,j),hole=Math.hypot(i-6,j+4)
    if(d>13.5||hole<11.7)continue
    const col=d>12.6||hole<12.5?0:d>11.5||hole<13.4?2:j>9?2:4
    b(i+15,j+16,1,1,ice[col])
   }
   star(20,12,7,ice);star(26,5,3);star(14,5,2,ice);star(24,21,3,ice)
   break
  }
  case 6: {
   b(14,6,4,6,I);b(15,6,2,5,gold[2])
   for(let x of [12,19]){
    circle(x,5,4,I);circle(x,5,3,gold[3]);circle(x,5,2,gold[1]);circle(x,5,1,I)
   }
   b(1,15,30,8,I);b(2,16,28,6,gold[2]);b(3,17,26,3,gold[4])
   b(3,10,26,18,I);b(5,9,22,20,I);b(4,11,24,16,gold[1]);b(5,10,22,16,gold[2])
   b(5,10,22,2,gold[4]);b(6,12,20,13,I);b(7,13,18,11,sea[0])
   for(let x of [10,20]){b(x,16,2,5,blue[3]);b(x,16,1,4,ice[4])}
   b(14,21,4,1,blue[3])
   break
  }
  case 7: {
   for(let [pole,y,dir,col] of [[9,9,-1,blue],[22,8,1,red],[15,4,1,gold]]){
    b(pole-1,y,3,23-y,I);b(pole,y,1,23-y,gold[2]);star(pole,y-1,2)
    for(let k=1;k<9;k++){
     const z=y+Math.round(1.1*Math.sin(k*.54)),x=pole+dir*k
     b(x,z,1,9-k,I);b(x,z+1,1,7-k,col[2]);b(x,z+1,1,1,col[3])
    }
   }
   b(4,19,23,6,I);b(5,20,21,4,steel[2]);b(5,20,21,1,gold[4])
   circle(15,22,7,I);circle(15,22,6,gold[3]);circle(15,22,5,blue[1]);star(15,22,5)
   break
  }
  case 8: {
   b(12,1,7,5,I);b(13,2,5,3,gold[3]);circle(15,16,13,I);circle(15,16,12,gold[1])
   circle(15,15,11,gold[3]);circle(15,16,10,gold[0]);circle(15,16,9,gold[4])
   for(let k=0;k<12;k++)b(15+Math.sin(k*Math.PI/6)*8,16+Math.cos(k*Math.PI/6)*8,1,1,gold[1])
   for(let k=0;k<6;k++){b(15-k,16-k*.6,2,2,I);b(15+k*.67,16-k,2,2,I)}
   circle(15,16,2,red[1]);b(15,15,1,1,red[4]);star(6,7,3,ice)
   break
  }
  case 9: {
   shield(sea)
   for(let y of [10,15,20])for(let x=-6;x<=6;x++){
    const dy=Math.floor(Math.abs(x)*.65)
    b(x+16,y+dy,1,3,I);b(x+16,y+dy,1,2,gold[3]);b(x+16,y+dy,1,1,gold[4])
   }
   star(16,7,3)
   break
  }
  case 10: {
   gear()
   for(let k=0;k<8;k++)b(14+Math.sin(k*Math.PI/4)*10,14+Math.cos(k*Math.PI/4)*10,2,2,gold[2])
   circle(15,15,8,red[1]);circle(15,15,7,gold[2]);circle(15,15,6,red[0])
   circle(15,15,5,red[3]);circle(15,15,4,gold[3]);circle(14,14,3,gold[4])
   b(13,12,2,2,ice[4])
   break
  }
 }
 ctx.restore()
}
if(typeof module !== "undefined" && module.exports) module.exports=paintEmblem
