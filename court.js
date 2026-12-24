/* The arena. World units are feet: the rim is at (0,0,10), +y runs up the court.
   The floor and stands are ray-cast into a low-res canvas, so every spot shows the real distance. */
const SPOTS=[
 {n:'Layup',ft:4,x:1,r:4,a:.45},{n:'Free throw',ft:15,x:1.1,r:13.75,a:0},{n:'Mid-range',ft:18,x:1.2,r:18,a:.75},
 {n:'Corner three',ft:22,x:1.5,r:22,a:1.54},{n:'Deep three',ft:28,x:1.7,r:28,a:.2},{n:'Half court',ft:47,x:2.2,r:42,a:0},{n:'Full court',ft:84,x:3,r:80,a:0}];
const KITS=[['Purple and gold','#552583','#fdb927'],['Green and white','#0a7a3d','#ffffff'],['Red and black','#c8102e','#15151a'],['Blue and gold','#1d428a','#ffc72c'],['Blue and orange','#1660b5','#f58426'],['Black and silver','#1b1d22','#c4ced4'],['Wine and gold','#7a0c3a','#ffb81c'],['Teal and purple','#00788c','#2b1a63']];
const LOOKS=[
 {n:'Rookie',sk:'#a86d45',ha:'#1c120e',hs:'fade'},{n:'Sniper',sk:'#e0ae84',ha:'#7a4a22',hs:'short',beard:1},{n:'Showtime',sk:'#7a4a2e',ha:'#17100d',hs:'afro',band:1},
 {n:'Big Fella',sk:'#5f3a26',ha:'#17100d',hs:'bald',beard:1},{n:'Point God',sk:'#c98d5c',ha:'#2b1a12',hs:'bun',band:1},{n:'The Vet',sk:'#d9a27a',ha:'#a9a49c',hs:'short',band:1,beard:1}];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const lerp=(a,b,t)=>a+(b-a)*t,cl=t=>Math.max(0,Math.min(1,t)),ease=t=>1-(1-t)**2,smooth=t=>t*t*(3-2*t);

const Court=(()=>{
const cv=document.getElementById('world'),cx=cv.getContext('2d');
let W=342,H=256,F=150,hz=150,img,px32,dirty=true,lastFr=-1,lastKit='';
const cam={r:26,a:.4,x:0,y:0,ux:0,uy:0};
function setCam(r,a){if(r===cam.r&&a===cam.a&&cam.ux)return;cam.r=r;cam.a=a;const s=Math.sin(a),c=Math.cos(a);cam.x=s*r;cam.y=c*r;cam.ux=-s;cam.uy=-c;dirty=true}
function layout(){const px=Math.max(1,Math.min(innerHeight/256,innerWidth/200));
  W=cv.width=Math.max(1,Math.ceil(innerWidth/px));H=cv.height=Math.max(1,Math.ceil(innerHeight/px));F=Math.max(135,Math.min(165,W*.6));hz=Math.min(H*.62,H-F/12*6-14)|0;
  img=cx.createImageData(W,H);px32=new Uint32Array(img.data.buffer);dirty=true}
const P=(x,y,z)=>{const dx=x-cam.x,dy=y-cam.y,d=dx*cam.ux+dy*cam.uy,s=F/Math.max(.1,d);return[W/2+(dx*cam.uy-dy*cam.ux)*s,hz-(z-6)*s,s,d]};

/* ---- stands and floor ---- */
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),pk=(r,g,b)=>255<<24|(b&255)<<16|(g&255)<<8|r&255;
const h2=(a,b)=>{let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const SH=['#7a2233','#2a4a7c','#8a641f','#2f6b46','#533e78','#9a9daa','#252c40','#8a4320','#c9b896','#3c3c46'].map(hex),SK=['#c98f62','#8a5a3a','#e0ae84','#5f3c28'].map(hex);
let ads=null;
function makeAds(){const c=document.createElement('canvas');c.width=288;c.height=14;const x=c.getContext('2d',{willReadFrequently:true});
  ['#8f1d2c','#123a6b','#b86a12','#1c1a24'].forEach((f,i)=>{x.fillStyle=f;x.fillRect(i*72,0,72,14)});x.fillStyle='#fff';x.font='13px "Jersey 10",monospace';x.textAlign='center';x.textBaseline='middle';
  ['FULL COURT','DEFENSE!','AND ONE!','MAKE SOME NOISE'].forEach((t,i)=>x.fillText(t,i*72+36,7,68));
  ads=new Uint32Array(x.getImageData(0,0,288,14).data.buffer)}
function paint(fr,kit,t){
  if(!ads)makeAds();const main=hex(kit[1]),trim=hex(kit[2]),scroll=calm?0:t*3;
  for(let sx=0;sx<W;sx++){
    const sd=(sx-W/2)/F,dx=cam.ux+cam.uy*sd,dy=cam.uy-cam.ux*sd;
    const tx=dx?((dx>0?44:-44)-cam.x)/dx:1e9,ty=dy?((dy>0?106:-21)-cam.y)/dy:1e9,onX=tx<ty,tw=Math.min(tx,ty),u=(onX?dx>0?-cam.y-dy*tw:cam.y+dy*tw:dy<0?-cam.x-dx*tw:cam.x+dx*tw)+300; // mirrored so signs read left to right
    for(let sy=0;sy<H;sy++){const v=(hz-sy)/F;let r,g,b;
      const tf=v<0?-6/v:1e9;
      if(tf<tw){ // floor
        const x=cam.x+dx*tf,y=cam.y+dy*tf,ax=Math.abs(x),th=Math.max(.17,tf/F*.55),yy=y>41.75?83.5-y:y;
        if(ax<=25+th&&yy>=-5.25-th){
          const d=Math.hypot(x,yy),fd=Math.hypot(x,yy-13.75),pl=h2(Math.floor(x*1.1),Math.floor(y/9+h2(Math.floor(x*1.1),7)*3)),k=.9+pl*.14;
          r=205*k;g=139*k;b=78*k;
          const inKey=ax<8&&yy<13.75,mid=Math.hypot(x,y-41.75);
          if(inKey||(fd<6&&yy>=13.75)){const m=inKey?.88:.55;r=lerp(r,main[0],m);g=lerp(g,main[1],m);b=lerp(b,main[2],m)}
          if(mid<6){r=main[0];g=main[1];b=main[2];if(mid<3.4){r=trim[0];g=trim[1];b=trim[2]}}
          if(Math.abs(ax-25)<th||Math.abs(yy+5.25)<th||Math.abs(y-41.75)<th||Math.abs(mid-6)<th||(Math.abs(ax-8)<th&&yy<13.75)||(Math.abs(yy-13.75)<th&&ax<8)||(Math.abs(fd-6)<th&&(yy>13.75||(Math.floor(Math.atan2(x,yy-13.75)*6)&1)))||(yy>8.95?Math.abs(d-23.75)<th:Math.abs(ax-22)<th)||(Math.abs(d-4)<th*.8&&yy>0)){r=250;g=244;b=230}
        }else{const m=ax>34||y<-14||y>98?.22:.5;r=main[0]*m+14;g=main[1]*m+10;b=main[2]*m+16}
        const f=1-Math.min(.35,tf/260);r*=f;g*=f;b*=f;
      }else{const z=6+v*tw; // wall
        if(z<3.6){const i=(Math.floor((u+scroll)*4)%288+288)%288,c=ads[Math.max(0,Math.min(13,Math.floor((3.6-z)*3.9)))*288+i];px32[sy*W+sx]=c;continue}
        if(z<34){const row=Math.floor((z-3.6)/2.7),off=(row&1)*.9+u,cell=Math.floor(off/1.9),lx=off/1.9-cell,k1=h2(cell,row),k2=h2(cell+91,row+17),up=((k1*9|0)%2===fr&&k2>.45)?.45:0,lz=(z-3.6)/2.7-row-up/2.7,dim=.62-row*.035;
          const aisle=Math.floor(u)%31<2;
          if(aisle||k2<.06){r=22;g=18;b=30}
          else if(lz<.52&&lx>.08&&lx<.94){const c=SH[k1*10|0];r=c[0];g=c[1];b=c[2]}
          else if(lz>=.5&&lz<.86&&lx>.27&&lx<.75){const c=lz>.77?[28,18,14]:SK[k2*40%4|0];r=c[0];g=c[1];b=c[2]}
          else if(k1>.93&&lz>=.5&&lx>.75){r=255;g=225;b=130}
          else{r=20;g=16;b=30}
          r*=dim;g*=dim;b*=dim}
        else if(z<36){r=40;g=32;b=48}
        else if(z<47&&u%22>5&&u%22<13){const i=Math.floor(u/22)%3,c=i===0?main:i===1?trim:[230,224,210],e=z<38.2||(z>44&&z<45);r=c[0]*(e?.35:.62);g=c[1]*(e?.35:.62);b=c[2]*(e?.35:.62)}
        else{const q=z%13;if(z>49&&q<1){r=36;g=32;b=50}else if(z>49&&q>5&&q<7&&u%17<7){r=255;g=240;b=200}else{r=15;g=13;b=24}}
      }
      px32[sy*W+sx]=pk(r,g,b)}}
  cx.putImageData(img,0,0);bgc.width=W;bgc.height=H;bgc.getContext('2d').drawImage(cv,0,0)}
const bgc=document.createElement('canvas');

/* ---- pixel primitives ---- */
const R=(x,y,w,h,f)=>{cx.fillStyle=f;cx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))};
function line(a,b,f,w=1){const n=Math.min(900,Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]),1)),o=(w-1)/2;cx.fillStyle=f;for(let i=0;i<=n;i++)cx.fillRect(Math.round(lerp(a[0],b[0],i/n)-o),Math.round(lerp(a[1],b[1],i/n)-o),w,w)}
function poly(p,f){cx.fillStyle=f;let a=Infinity,b=-Infinity;for(const q of p){a=Math.min(a,q[1]);b=Math.max(b,q[1])}
  for(let y=Math.max(0,Math.floor(a));y<=Math.min(H,Math.ceil(b));y++){const c=[];for(let i=0;i<p.length;i++){const m=p[i],n=p[(i+1)%p.length];if((m[1]<=y)!==(n[1]<=y))c.push(m[0]+(y-m[1])/(n[1]-m[1])*(n[0]-m[0]))}
    c.sort((m,n)=>m-n);for(let i=0;i+1<c.length;i+=2)cx.fillRect(Math.round(c[i]),y,Math.max(1,Math.round(c[i+1]-c[i])),1)}}
const shadow=(x,y,w)=>{if(w>1)R(x-w/2,y,w,Math.max(1,w*.1),'rgba(20,8,4,.42)')};

/* ---- hoop ---- */
function hoopBack(lit){
  const s=P(0,-1.3,11)[2],w=Math.max(1,Math.round(s*.16));
  poly([P(-1.2,-9,0),P(1.2,-9,0),P(1.2,-9,4),P(-1.2,-9,4)],'#241a26');poly([P(-1.2,-9,.6),P(1.2,-9,.6),P(1.2,-9,1.2),P(-1.2,-9,1.2)],'#ff8b2c');
  line(P(0,-8,3.6),P(0,-1.5,11),'#3a3342',Math.max(1,Math.round(s*.5)));line(P(0,-8,3),P(0,-1.5,9.8),'#544a5e',w);
  const q=(a,c,b,d)=>[P(a,-1.25,b),P(c,-1.25,b),P(c,-1.25,d),P(a,-1.25,d)],box=(a,b,d,f,k=w)=>{const p=q(-a,a,b,d);p.forEach((m,i)=>line(m,p[(i+1)%4],f,k))};
  poly(q(-3.1,3.1,9.4,13.1),'rgba(196,220,240,.42)');box(3.1,9.4,13.1,lit?'#ff3b2c':'#f7f4ee',Math.max(1,Math.round(s*.2)));box(1,10,11.6,lit?'#ff3b2c':'#f7f4ee');
  ring(.95,Math.PI,Math.PI*2)}
const rp=(a,r=.95,z=10,sw=0)=>P(Math.sin(cam.a+a)*r*1+sw,Math.cos(cam.a+a)*r,z);
function ring(r,a,b){const s=P(0,0,10)[2],w=Math.max(1,Math.round(s*.15));let p;for(let i=0;i<=10;i++){const q=rp(lerp(a,b,i/10)-Math.PI/2,r);if(p)line(p,q,'#ff5a1f',w);p=q}}
function net(k){ // k: 0 idle, 0..1 while a ball drops through
  const s=P(0,0,10)[2];if(s<2.2)return;const sw=k?Math.sin(k*18)*(1-k)*.35:0,len=k?1.7+Math.sin(k*9)*.5*(1-k):1.7,c='rgba(255,250,240,.85)',N=8,lv=[[.95,0],[.75,.35],[.6,.7],[.55,1]];
  for(let l=0;l<3;l++)for(let i=0;i<N;i++){const a0=i/N*6.283+(l&1)*.39,[r0,z0]=lv[l],[r1,z1]=lv[l+1],m=rp(a0,r0,10-len*z0,sw*z0);
    line(m,rp(a0+.39,r1,10-len*z1,sw*z1),c);line(m,rp(a0-.39,r1,10-len*z1,sw*z1),c)}}
const hoopFront=k=>{net(k);ring(.95,0,Math.PI)};

/* ---- ball ---- */
function ball(x,y,z,spin,glow){const p=P(x,y,z);if(p[3]<1.5)return p;const r=Math.max(2,Math.round(p[2]*.5)),X=Math.round(p[0]),Y=Math.round(p[1]);disc(cx,X,Y,r,spin,glow);return p}
function disc(c,X,Y,r,spin,glow){for(const [q,f] of [[r+1,'#1a0d08'],[r,glow||'#f08030']]){c.fillStyle=f;for(let i=-q;i<=q;i++){const w=Math.round(Math.sqrt(q*q-i*i+.8));c.fillRect(X-w,Y+i,w*2+1,1)}}
  if(r<3)return;c.fillStyle='#5a2408';const a=spin,co=Math.cos(a),si=Math.sin(a);for(let i=-r;i<=r;i++){c.fillRect(Math.round(X+i*co),Math.round(Y+i*si),1,1);c.fillRect(Math.round(X-i*si),Math.round(Y+i*co),1,1);
    if(Math.abs(i)<r*.8)for(const s of [-1,1]){const k=s*(r*.45+i*i/r*.4);c.fillRect(Math.round(X+i*co-k*si),Math.round(Y+i*si+k*co),1,1)}}
  c.fillStyle='rgba(255,235,200,.75)';c.fillRect(X-Math.ceil(r*.5),Y-Math.ceil(r*.6),Math.max(1,r*.3|0),Math.max(1,r*.3|0))}

/* ---- people: hip-centred, limbs are [knee/elbow x,y, foot/hand x,y] ---- */
const mk=()=>{const c=document.createElement('canvas');c.width=130;c.height=130;return c.getContext('2d')},fx=mk(),ox=mk();
function limb(a,b,c,d,w,f){const n=Math.max(Math.abs(c-a),Math.abs(d-b),1);fx.fillStyle=f;for(let i=0;i<=n;i++)fx.fillRect(Math.round(a+(c-a)*i/n-w/2),Math.round(b+(d-b)*i/n-w/2),w,w)}
function fig(c,x,y,o,sc=1,rot=0){
  const {kit,look,view='b',la,ra,ll,rl,num=7,mo}=o,{sk,ha,hs,band,beard}=look,sh=kit[1],tr=kit[2],X=65,Y=70,q=(a,b,w,h,f)=>{fx.fillStyle=f;fx.fillRect(Math.round(X+a),Math.round(Y+b),w,h)},front=view==='f';
  fx.clearRect(0,0,130,130);
  for(const [hip,l] of [[-4,ll],[4,rl]]){limb(X+hip,Y+3,X+l[0],Y+l[1],6,sk);limb(X+l[0],Y+l[1],X+l[2],Y+l[3],5,sk);limb(X+lerp(l[0],l[2],.6),Y+lerp(l[1],l[3],.6),X+l[2],Y+l[3],5,'#f4efe6');q(l[2]-4,l[3]+1,8,4,'#f4efe6');q(l[2]-4,l[3]+4,8,1,sh);limb(X+hip,Y+1,X+lerp(hip,l[0],.85),Y+l[1]*.85,9,sh);limb(X+hip+(hip<0?-4:4),Y+1,X+lerp(hip,l[0],.85)+(hip<0?-4:4),Y+l[1]*.85,1,tr)}
  q(-9,-3,18,6,sh);q(-9,-3,18,1,tr);
  const arm=(s,l)=>{limb(X+s,Y-20,X+l[0],Y+l[1],5,sk);limb(X+l[0],Y+l[1],X+l[2],Y+l[3],4,sk);if(o.band2)q(l[2]-2,l[3]+(l[3]<l[1]?3:-4),5,2,tr)};
  if(!front){arm(-9,la);arm(9,ra)}
  q(-8,-23,16,21,sh);q(-8,-23,2,21,'rgba(0,0,0,.2)');q(-8,-23,1,8,tr);q(7,-23,1,8,tr);q(-4,-24,8,2,front?sk:tr);
  {const D={7:['111','001','001','010','010'],1:['010','110','010','010','111'],3:['111','001','111','001','111']}[num];D.forEach((l,j)=>[...l].forEach((v,i)=>v==='1'&&q(-3+i*2,-18+j*2,2,2,tr)))}
  if(front){arm(-9,la);arm(9,ra)}
  q(-3,-26,6,4,sk);q(-7,-38,14,13,sk);q(-8,-34,1,4,sk);q(7,-34,1,4,sk);
  if(hs!=='bald'){if(front){q(-7,-41,14,4,ha);if(hs!=='fade'){q(-8,-40,2,6,ha);q(6,-40,2,6,ha)}}else{q(-7,-41,14,hs==='fade'?8:11,ha);q(-8,-39,16,6,ha)}
    if(hs==='afro'){q(-10,-45,20,9,ha);q(-8,-47,16,3,ha);q(-11,-42,3,8,ha);q(8,-42,3,8,ha)}if(hs==='bun')q(-3,-46,6,6,ha)}
  if(band)q(-8,-38,16,2,'#f4efe6');
  if(front){q(-5,-34,3,3,'#fff');q(2,-34,3,3,'#fff');q(-4,-34,2,3,'#121018');q(2,-34,2,3,'#121018');if(beard){q(-7,-30,14,5,ha);q(-7,-32,1,3,ha);q(6,-32,1,3,ha)}if(mo)q(-3,-29,6,3,'#5a1420');else q(-2,-28,5,1,beard?sk:'#7a3a2a')}
  ox.globalCompositeOperation='source-over';ox.clearRect(0,0,130,130);ox.drawImage(fx.canvas,0,0);ox.globalCompositeOperation='source-in';ox.fillStyle='#0d0709';ox.fillRect(0,0,130,130);
  c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));c.rotate(rot);c.scale(sc,sc);
  if(sc>.35)for(const [a,b] of [[-1,0],[1,0],[0,-1],[0,1]])c.drawImage(ox.canvas,a-X,b-Y);c.drawImage(fx.canvas,-X,-Y);c.restore()}
const STAND={ll:[-5,12,-5,22],rl:[5,12,5,22]};
// person with feet at world (x,y), jumping j feet, k times normal size
function person(x,y,o,j=0,k=1){const p=P(x,y,0);if(p[3]<4)return;const sc=p[2]*.1*k;shadow(p[0],p[1],p[2]*3*k);fig(cx,p[0],p[1]-j*p[2]-27*sc,o,sc)}
function portrait(c,look,kit,t=0,zoom=0){const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);
  if(zoom)return fig(x,c.width/2,c.height+18,{kit,look,view:'f',la:[-13,-10,-13,1],ra:[13,-10,13,1],...STAND},1);
  const b=calm?0:Math.sin(t*2.4);fig(x,c.width/2,64,{kit,look,view:'f',band2:1,la:[-15,-12,-12,0],ra:[15,-13,18,-24+b],...STAND},1);disc(x,c.width/2+18,64-32+Math.round(b),6,t,0)}

/* ---- effects ---- */
let parts=[];
function burst(x,y,n,cols,v=70){for(let i=0;i<n;i++){const a=Math.random()*6.28,s=Math.random()*v;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-v*.5,g:90,l:.8+Math.random()*1.2,c:cols[Math.random()*cols.length|0],s:1+Math.random()*2|0})}}
function confetti(n,cols){for(let i=0;i<n;i++)parts.push({x:Math.random()*W,y:-Math.random()*90,vx:(Math.random()-.5)*20,vy:25+Math.random()*35,g:6,l:3+Math.random()*2,c:cols[Math.random()*cols.length|0],s:2})}
function begin(t,kit,hype,shake){cx.setTransform(1,0,0,1,0,0);cx.imageSmoothingEnabled=false;const fr=calm?0:(t*(hype?7:1.6)|0)%2;
  if(dirty||fr!==lastFr||kit[0]!==lastKit){paint(fr,kit,t);dirty=false;lastFr=fr;lastKit=kit[0]}else cx.drawImage(bgc,0,0);
  if(shake&&!calm){const a=(Math.random()-.5)*shake*2|0,b=(Math.random()-.5)*shake*2|0;cx.drawImage(bgc,a,b);cx.setTransform(1,0,0,1,a,b)}}
function end(dt){cx.setTransform(1,0,0,1,0,0);parts=parts.filter(p=>(p.l-=dt)>0);for(const p of parts){p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;R(p.x,p.y,p.s,p.s,p.c)}}
return{layout,cam,setCam,P,begin,end,hoopBack,hoopFront,ball,person,portrait,burst,confetti,STAND,R,clear(){parts=[]},trail(p){parts.push(p)},fontReady(){ads=null;dirty=true},get W(){return W},get H(){return H}}
})();
