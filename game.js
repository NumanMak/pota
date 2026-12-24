{
prepare(Q);
const byId=Object.fromEntries(Q.map(x=>[x.id,x]));
/* ---- shot results, by how rare the answer is ---- */
const T=[
 {k:'block',n:'Blocked!',c:'#ff6a5a',e:'⬛',d:'No answer, no basket.'},
 {k:'roll',n:'Rolls in',c:'#8fc7ff',e:'🟦',d:'Everybody has that one.'},
 {k:'bank',n:'Off the glass',c:'#7be08c',e:'🟩',d:'Bank is open.'},
 {k:'swish',n:'Swish!',c:'#ffe07a',e:'🟨',d:'Nothing but net.'},
 {k:'fire',n:'On fire!',c:'#ffa04a',e:'🟧',d:'Somebody call the fire department.'},
 {k:'dagger',n:'Dagger!',c:'#ff7bb0',e:'🟥',d:'Lights out. Drive home safely.'}];
const tier=p=>p<1?0:p<25?1:p<50?2:p<70?3:p<85?4:5;
const V=[[620,'Hall of Famer','Hang that jersey in the rafters.'],[450,'MVP','You carried the whole franchise.'],[310,'All-Star','See you in February.'],[190,'Starter','Coach trusts you in the fourth.'],[90,'Sixth man','Instant offense off the bench.'],[0,'Garbage time','Get up some shots tonight.']];
const MODES=[['daily',"Today's game",'Same 7 for everyone'],['quick','Quick game','7 random shots'],['endless','Endless','Shoot until you quit']];
const LEVELS=[['r','Rookie','Stars, recent drafts, big moments'],['a','All-Star','Older eras, role players, deep cuts']];
const TOPICS=[['all','Everything'],['careers','Careers'],['draft','Draft'],['champions','Champions'],['awards','Awards'],['records','Records'],['teams','Teams']];

const $=i=>document.getElementById(i),KEY='fullcourt1';
let S={lang:'en',kit:0,look:0,mode:'daily',level:'r',topic:'all',mute:false,done:{},streak:0,last:null,n:0,sum:0,best:0,seen:{}};
try{S={...S,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{}
if(!KITS[S.kit])S.kit=0;if(!LOOKS[S.look])S.look=0;if(!MODES.some(m=>m[0]===S.mode))S.mode='daily';if(!LEVELS.some(l=>l[0]===S.level))S.level='r';if(!TOPICS.some(m=>m[0]===S.topic))S.topic='all';
if(S.lang!=='tr')S.lang='en';
/* ---- language ---- */
const L=t=>S.lang==='tr'?TR[t]||t:t,tk=(en,tr)=>S.lang==='tr'?tr:en,qt=q=>S.lang==='tr'?q.tr??=trQ(q):q;
const fromSpot=s=>tk('from the '+s.n.toLowerCase(),FROM[s.n]);
const TAGGED=[...document.querySelectorAll('[data-t]')].map(e=>[e,e.textContent]),ATTRS=['aria-label','placeholder'].flatMap(a=>[...document.querySelectorAll(`[${a}]`)].map(e=>[e,a,e.getAttribute(a)]));
function language(){document.documentElement.lang=S.lang;TAGGED.forEach(([e,t])=>e.textContent=L(t));ATTRS.forEach(([e,a,t])=>e.setAttribute(a,L(t)));
  $('lang').innerHTML=[['tr','TR','Türkçe'],['en','EN','English']].map(o=>`<button role="radio" data-v="${o[0]}" aria-checked="${o[0]===S.lang}" aria-label="${o[2]}" lang="${o[0]}">${o[1]}</button>`).join('');sndT()}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const dayN=()=>{const d=new Date();return Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(2026,11,23))/864e5)};
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuf(a,r=Math.random){a=[...a];for(let i=a.length-1;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}

/* ---- sound ---- */
let AC;
const au=()=>{try{AC??=new(window.AudioContext||webkitAudioContext)();AC.resume()}catch{}};
function beep(f,d=.08,type='square',v=.05,at=0,to){if(S.mute||!AC)return;const t=AC.currentTime+at,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d)}
function noise(v,d,f0,q=.6){if(S.mute||!AC)return;const n=AC.sampleRate*d|0,b=AC.createBuffer(1,n,AC.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=Math.random()*2-1;const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime;s.buffer=b;f.type='bandpass';f.frequency.value=f0;f.Q.value=q;g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(v,t+Math.min(.2,d*.2));g.gain.linearRampToValueAtTime(.001,t+d);s.connect(f).connect(g).connect(AC.destination);s.start()}
const thud=(v=.12)=>beep(110,.09,'sine',v,0,55),buzzer=()=>{beep(155,.7,'sawtooth',.06);beep(158,.7,'square',.04)};

/* ---- shot scene ---- */
const REL=.55; // ball leaves the hand
let M=null,phase='home',left=24,tickS=24,shot=null,camFrom=null,camT=1,lastBounce=0;
const spotNow=()=>SPOTS[M?.spot??4];
const flight=s=>s.k==='block'?.35:.75+s.spot.r*.0105+(s.k==='dagger'?.35:0);
const landAt=s=>REL+flight(s),endAt=s=>landAt(s)+(s.k==='roll'?1.5:s.k==='block'?1.3:1.05);
function once(n,f){if(!shot.ev[n]){shot.ev[n]=1;f()}}
const at=(sp,r,side=0)=>[Math.sin(sp.a)*r-Math.cos(sp.a)*side,Math.cos(sp.a)*r+Math.sin(sp.a)*side]; // polar spot, side = screen right
function ballAt(s){ // -> [x,y,z,progress of the drop 0..1, in front of hoop?]
  const f=flight(s),t=(s.t-REL)/f,[x0,y0]=at(s.spot,s.spot.r-.6,.4),z0=8.6,after=s.t-REL-f;
  if(s.k==='block'){const [bx,by]=at(s.spot,s.spot.r-3.6,.6);if(t<1)return[lerp(x0,bx,t),lerp(y0,by,t),lerp(z0,10.4,t),0];
    const [ex,ey]=at(s.spot,s.spot.r+4,-9*s.side),q=after/.9;return[lerp(bx,ex,q),lerp(by,ey,q),Math.max(.5,10.4+after*5-after*after*17),0]}
  const arc=4+s.spot.r*.16+(s.k==='dagger'?4:0),tgt=s.k==='bank'?[s.side*1.1,-.8,11.4]:s.k==='roll'?[Math.sin(s.spot.a)*.8,Math.cos(s.spot.a)*.8,10.5]:[0,0,10.2];
  if(t<1)return[lerp(x0,tgt[0],t),lerp(y0,tgt[1],t),lerp(z0,tgt[2],t)+4*arc*t*(1-t),0];
  let a=after;
  if(s.k==='bank'){if(a<.22){const q=a/.22;return[lerp(tgt[0],0,q),lerp(tgt[1],0,q),lerp(11.4,10.2,q)+Math.sin(q*3.14)*.3,0]}a-=.22}
  if(s.k==='roll'){if(a<.8){const q=a/.8,w=s.spot.a+q*9,r=.8*(1-q*q*.8);return[Math.sin(w)*r,Math.cos(w)*r,10.5-q*.2,0]}a-=.8}
  let z=10.2-2*a-16*a*a,b=Math.min(1,a/.32);if(z<.5){const ft=.74,c=a-ft,h=Math.max(0,3.4*Math.abs(Math.sin(c*5.2))*Math.exp(-c*1.6));z=.5+h}
  return[Math.sin(s.spot.a)*a*.8,Math.cos(s.spot.a)*a*.8,z,Math.max(.001,b)]}
function camera(dt){const sp=shot?shot.spot:spotNow(),want=[sp.r+12,sp.a];
  if(phase==='home'||phase==='end'){Court.setCam(33,Math.sin(performance.now()/9000)*(calm?0:.5));return}
  if(camFrom&&camT<1){camT=Math.min(1,camT+dt/(calm?.01:.9));const q=smooth(camT);Court.setCam(lerp(camFrom[0],want[0],q),lerp(camFrom[1],want[1],q));return}
  if(shot&&shot.k!=='block'&&want[0]>18){const q=smooth(cl((shot.t-REL)/(flight(shot)*1.12)))**1.6;Court.setCam(lerp(want[0],17,q),want[1]);return}
  Court.setCam(...want)}
function scene(t,dt){
  camera(dt);const s=shot,kit=KITS[S.kit],look=LOOKS[S.look],land=s?landAt(s):0,good=s&&s.k!=='block',hype=good&&s.t>land,c=s?T[s.tr].c:'#fff';
  const shake=s&&s.t>land&&s.t<land+.25?{block:4,roll:0,bank:1,swish:0,fire:3,dagger:4}[s.k]:0;
  Court.begin(t,kit,hype,shake);
  const lit=s&&(s.k==='dagger'||s.k==='fire')&&s.t>land&&(calm||(s.t*8|0)%2===0),b=s?ballAt(s):null,drop=b?b[3]:0;
  Court.hoopBack(lit);
  const flying=s&&s.t>=REL,inNet=flying&&drop>0&&b[2]>7.6,behind=flying&&(inNet||(good&&s.t>land));
  const paintBall=()=>{const p=Court.ball(b[0],b[1],b[2],s.t*9,s.k==='fire'&&s.t<land+.4?'#ff5a1f':0);
    if(s.t<land+.1&&(s.tr>=3||s.k==='block')&&p[3]>2&&!calm)Court.trail({x:p[0]-1,y:p[1],vx:0,vy:s.k==='fire'?-14:0,g:0,l:.35,c:s.k==='fire'?['#ff8a3d','#ffd36b','#ff4d3d'][Math.random()*3|0]:c,s:s.k==='fire'?4:2})};
  if(behind)paintBall();
  Court.hoopFront(good&&s.t>land?cl((s.t-land-(s.k==='roll'?.8:s.k==='bank'?.22:0))/.6):0);
  if(phase==='home'||phase==='end'){Court.end(dt);return}
  const sp=s?s.spot:spotNow(),idle=calm?0:Math.sin(t*3);
  // defender on the weak side
  const away={0:'White',1:'#efeae0',2:kit[1]},dl={sk:'#7a4a2e',ha:'#17100d',hs:'fade'},dr=Math.min(sp.r*.55,sp.r-2.2);
  const [dx,dy]=at(sp,Math.max(1.6,dr),-5.5),dj=s&&s.t>REL&&s.t<REL+.6&&good?Math.sin((s.t-REL)/.6*3.14)*1.6:0;
  if((!camFrom||camT>.8)&&!(flying&&Court.cam.r-dr<9))Court.person(dx,dy,{kit:away,look:dl,view:'f',num:3,mo:dj>0,la:[-15,-26,-19,-40+idle],ra:dj?[14,-28,16,-44]:[16,-18,24,-24-idle],ll:[-8,11,-9,22],rl:[8,11,9,22]},dj,1);
  if(flying&&!behind&&Math.hypot(b[0],b[1])<sp.r*.5)paintBall();
  // the big fella who eats bad shots
  if(s&&s.k==='block'){const q=smooth(cl(s.t/.45)),[gx,gy]=at(sp,sp.r-4.4,lerp(-14,.8,q)),j=Math.max(0,Math.sin(cl((s.t-.35)/.8)*3.14))*2;
    Court.person(gx,gy,{kit:['','#15151a','#ff4b3a'],look:{sk:'#5f3a26',ha:'#17100d',hs:'bald',beard:1},view:'f',num:1,mo:1,la:[-15,-28,-13,-45],ra:[15,-28,13,-46],ll:[-7,11,-8,22],rl:[7,11,8,22]},j,1.35)}
  // shooter
  const [px,py]=at(sp,sp.r,-1.6),P={kit,look,view:'b',num:7,band2:1};
  if(!s){const bt=(t*1.9)%1,bz=calm?2.6:.6+3*Math.abs(Math.cos(bt*Math.PI)),hand=bz>2.6;
    if(phase==='ask'&&!calm&&Math.floor(t*1.9+.5)!==lastBounce){lastBounce=Math.floor(t*1.9+.5);thud(.05)}
    Court.person(px,py,{...P,la:[-13,-11,-14,-2+idle],ra:[14,-13,19,hand?-9:-3],ll:[-7,11,-8,22],rl:[7,11,8,22]});
    const [bx,by]=at(sp,sp.r-.3,.7);Court.ball(bx,by,bz,t*5)}
  else{const cr=cl(s.t/.3),up=cl((s.t-.3)/.25),j=s.t>.3?Math.max(0,Math.sin(cl((s.t-.3)/.62)*3.14))*1.7:0;let pose;
    if(s.t<.3)pose={la:[-13,-15,-3,-17-cr*9],ra:[13,-15,5,-17-cr*9],ll:[-9,10-cr*2,-6,22],rl:[9,10-cr*2,6,22]};
    else if(s.t<land+.35||!good)pose={la:[-11,-30,-5,-42-up*2],ra:[11,-31,8,-46-up*3],...Court.STAND};
    else pose={la:[-15,-29,-19,-44],ra:[15,-29,19,-44],...Court.STAND};
    if(s.k==='block'&&s.t>land+.5)pose={la:[-14,-24,-5,-36],ra:[14,-24,5,-36],...Court.STAND};
    const cel=good&&s.t>land+.35&&!calm?Math.abs(Math.sin(s.t*6))*.8:0;
    if(!flying){const [bx,by]=at(sp,sp.r-.9,.2-1.2*(1-up)*.2);Court.ball(bx,by,s.t<.3?4.6+cr*.9:lerp(5.5,8.6,up)+j*.4,s.t*4)}
    Court.person(px,py,{...P,...pose},j+cel);
    if(flying&&!behind&&Math.hypot(b[0],b[1])>=sp.r*.5)paintBall();
    // events
    if(s.t>.3)once('jump',()=>noise(.04,.12,2400,2));
    if(s.t>land)once('land',()=>{const p=Court.P(b[0],b[1],b[2]);
      if(s.k==='block'){beep(90,.25,'square',.14,0,40);[330,294,262,196].forEach((f,i)=>beep(f,.2,'square',.05,.3+i*.18));Court.burst(p[0],p[1],20,['#ffd36b','#fff'],70);return}
      if(s.k==='roll'){beep(620,.12,'triangle',.12);beep(560,.12,'triangle',.1,.25);beep(500,.1,'triangle',.08,.5)}
      if(s.k==='bank')beep(210,.14,'triangle',.18,0,120);
      setTimeout(()=>noise(.16,.35,3800,1.2),s.k==='roll'?800:s.k==='bank'?220:0);
      noise({roll:.05,bank:.08,swish:.12,fire:.17,dagger:.25}[s.k],s.k==='dagger'?3.2:1.9,700);
      [523,659,784,1047,1319].slice(0,s.tr).forEach((f,i)=>beep(f,.14,'square',.045,.15+i*.09));
      Court.burst(p[0],p[1],{roll:6,bank:14,swish:22,fire:46,dagger:70}[s.k],[c,'#fff'],s.k==='dagger'?110:70);
      if(s.k==='fire')Court.confetti(50,[c,kit[1],kit[2],'#fff']);if(s.k==='dagger'){buzzer();Court.confetti(170,[c,kit[1],kit[2],'#fff'])}})}
  Court.end(dt)}

/* ---- question picking ---- */
const pool=(lv,tp)=>Q.filter(q=>q.m===lv&&(tp==='all'||q.c===tp));
// alternate topics so a game never feels like one long list
function weave(l){const g={};l.forEach(q=>(g[q.c]??=[]).push(q));const o=[],k=Object.values(g).sort((a,b)=>b.length-a.length);while(o.length<l.length)for(const x of k)if(x.length)o.push(x.shift());return o}
function daily(){const r=rng(S.level==='a'?77:7),d=dayN()+3650,by={};for(const q of pool(S.level,'all'))(by[q.c]??=[]).push(q);
  const al=(k,n)=>{const a=shuf(by[k],r);return Array.from({length:n},(_,i)=>a[(d*n+i)%a.length])};
  const small=shuf([...by.teams,...by.records],r)[d%(by.teams.length+by.records.length)];
  return shuf(weave([...al('careers',2),...al('draft',1),...al('champions',1),...al('awards',2),small]),rng(d))}
function random(){const c=q=>S.seen[q.id]||0,a=shuf(pool(S.level,S.topic));return[...new Set(a.map(c))].sort((x,y)=>x-y).flatMap(n=>weave(a.filter(q=>c(q)===n)))} // least seen first

/* ---- screens ---- */
const show=i=>{for(const x of['home','game','end'])$(x).hidden=x!==i;$(i).scrollTop=0;camT=1};
const key=()=>dayN()+S.level,total=()=>M.log.reduce((a,l)=>a+l.pts,0),lbl=()=>'#'+dayN()+(S.level==='a'?' All-Star':' '+L('Rookie'));
const radios=(id,list,cur,html)=>{$(id).innerHTML=list.map((o,i)=>`<button role="radio" data-v="${o[0]}" aria-checked="${o[0]===cur}" ${html(o,i)}</button>`).join('')};
function setup(){
  const dl=S.mode==='daily';
  radios('modes',MODES,S.mode,o=>`><b>${L(o[1])}</b>${L(o[2])}`);
  radios('levels',LEVELS,S.level,o=>`><b>${L(o[1])}</b>${L(o[2])}`);
  radios('topics',TOPICS,dl?'all':S.topic,o=>`class="c"><b>${L(o[1])}</b>${pool(S.level,o[0]).length} ${L('questions')}`);
  $('note').textContent=dl?L("Today's game mixes every topic. Picking one switches you to a quick game."):'';
  $('play').textContent=L(dl&&S.done[key()]?"See today's result":'Tip off');
  $('looks').innerHTML=LOOKS.map((l,i)=>`<button role="radio" data-v="${i}" aria-checked="${i===S.look}" aria-label="${L(l.n)}"><canvas width="44" height="40"></canvas></button>`).join('');
  $('looks').querySelectorAll('canvas').forEach((c,i)=>Court.portrait(c,LOOKS[i],KITS[S.kit],0,1));
  $('kits').innerHTML=KITS.map((k,i)=>`<button role="radio" data-v="${i}" aria-checked="${i===S.kit}" aria-label="${L(k[0])}" title="${L(k[0])}" style="--a:${k[1]};--z:${k[2]}"></button>`).join('');
  $('heroName').textContent=L(LOOKS[S.look].n);
  const live=S.last!==null&&S.last>=dayN()-1;
  $('stats').innerHTML=[[live?S.streak:0,'day streak'],[S.n,'games'],[S.n?Math.round(S.sum/S.n):0,'average'],[S.best,'best']].map(a=>`<div><b>${a[0]}</b><span>${L(a[1])}</span></div>`).join('')}
function home(){phase='home';shot=null;M=null;Court.clear();show('home');setup()}
const choose=(id,f)=>$(id).onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;au();beep(520,.05);f(b.dataset.v);save();setup();$(id).querySelector(`[data-v="${b.dataset.v}"]`)?.focus()};
choose('lang',v=>{S.lang=v;language()});choose('modes',v=>S.mode=v);choose('levels',v=>S.level=v);choose('topics',v=>{S.topic=v;if(S.mode==='daily'&&v!=='all')S.mode='quick'});choose('looks',v=>S.look=+v);choose('kits',v=>S.kit=+v);

function start(){au();const m=S.mode,qs=m==='daily'?daily():random(),n=m==='endless'?Infinity:Math.min(7,qs.length);
  M={mode:m,qs,n,i:0,spot:0,log:[],key:key(),lbl:lbl(),day:dayN()};show('game');$('quit').textContent=L(m==='endless'?'End game':'Quit');buzzer();ask()}
const mt=s=>(s.ft*.3048).toFixed(1).replace('.',',').replace(',0','');
function hud(){$('made').textContent=M.log.filter(l=>l.p).length;$('score').textContent=total();$('pn').textContent=tk(`Shot ${M.i+1}`+(M.n===Infinity?'':` of ${M.n}`),`Şut ${M.i+1}`+(M.n===Infinity?'':`/${M.n}`));
  const sp=SPOTS[M.spot],names=['Layup','FT','Mid','Corner','Deep','Half','Full'];$('spots').innerHTML=names.map((n,i)=>`<i class="${i===M.spot?'on':i<M.spot?'was':''}">${L(n)}</i>`).join('');$('spots').setAttribute('aria-label',tk(`${sp.n}, ${sp.ft} feet, points times ${sp.x}`,`${L(sp.n)}, ${mt(sp)} metre, puan çarpı ${sp.x}`))}
function ask(){const from=[Court.cam.r,Court.cam.a];shot=null;Court.clear();phase='ask';left=tickS=24;const q=M.q=M.qs[M.i%M.qs.length];S.seen[q.id]=(S.seen[q.id]||0)+1;save();
  if(M.i){camFrom=from;camT=0}
  const sp=SPOTS[M.spot];$('q').textContent=qt(q).q;$('sub').textContent=[`${L(sp.n)}, ${tk(sp.ft+' ft',mt(sp)+' m')}, x${sp.x}`,qt(q).s].filter(Boolean).join(' · ');$('msg').textContent='';$('ans').value='';$('ans').className='';$('res').hidden=true;$('ask').hidden=false;hud();clock();$('ans').focus({preventScroll:true})}
function clock(){const n=Math.max(0,Math.ceil(left));$('clock').textContent=n;$('clock').parentNode.classList.toggle('low',n<=5)}
function answer(o,why){const p=o?o.p:0,tr=tier(p),sp=SPOTS[M.spot],pts=Math.round(p*sp.x);phase='shot';M.log.push({id:M.q.id,n:o?o.n:null,p,pts,spot:M.spot});
  $('ask').hidden=true;$('ans').blur();Court.clear();camT=1;shot={k:T[tr].k,t:0,side:Math.random()<.5?-1:1,ev:{},o,why,tr,spot:sp,pts}}
function reveal(){phase='res';const {o,tr,why,pts,spot}=shot,t=T[tr],A=M.q.A,last=M.log.length>=M.n;$('res').style.setProperty('--c',t.c);$('res').hidden=false;
  const was=M.spot,step=o?(o.p>=70?2:1):0;M.spot=Math.min(6,M.spot+step);hud();
  const rarer=o?A.filter(a=>a!==o&&a.p<o.p).length:0;
  $('rt').textContent=L(t.n);$('rp').textContent='+'+pts;$('ra').textContent=o?o.n:L(why);
  $('rd').textContent=o?`${tk(`Rarity ${o.p}, times ${spot.x} ${fromSpot(spot)}.`,`Nadirlik ${o.p}, ${fromSpot(spot)} x${spot.x}.`)} ${o===A.at(-1)?L('Nobody goes rarer than that.'):o===A[0]?L('The most obvious answer there is.'):tk(`Rarer than ${rarer} of ${A.length-1} other answers.`,`Diğer ${A.length-1} cevabın ${rarer} tanesinden daha nadir.`)}${!last&&step===2&&M.spot-was===2?' '+L('Rare one: step back two spots.'):''}`:`${L(t.d)} ${tk('Easiest','En kolayı')}: ${A[0].n}. ${tk('Rarest','En nadiri')}: ${A.at(-1).n}.`;
  $('next').textContent=last?L('Final score'):M.spot>was?tk(`Step back to ${SPOTS[M.spot].n.toLowerCase()}`,`Geri çekil: ${L(SPOTS[M.spot].n)}`):L(o?'Next shot':'Stay here, next shot');$('next').focus({preventScroll:true})}
function next(){if(phase!=='res')return;beep(660,.06);if(M.log.length>=M.n)return finish();M.i++;ask()}
function finish(){const tot=total();
  if(M.mode==='daily'&&!S.done[M.key]){S.done[M.key]=M.log;if(S.last!==M.day){S.streak=S.last===M.day-1?S.streak+1:1;S.last=M.day}for(const k in S.done)if(parseInt(k)<M.day-7)delete S.done[k]}
  if(M.mode!=='endless'){S.n++;S.sum+=tot;S.best=Math.max(S.best,tot)}save();report()}
const row=l=>{const q=byId[l.id],t=T[tier(l.p)];if(!q)return'';return`<div class="row" style="--c:${t.c}"><div>${qt(q).q}<br><b>${l.n?`${l.n}: ${tk(t.n.replace('!','').toLowerCase()+' '+fromSpot(SPOTS[l.spot]),fromSpot(SPOTS[l.spot])+', '+L(t.n).replace('!','').toLowerCase())}`:L('No answer')}</b></div><div class="pt">${l.pts}</div><details><summary>${tk(`See all ${q.A.length} answers`,`${q.A.length} cevabın hepsini gör`)}</summary><div class="all">${q.A.map(a=>`<span style="--c:${T[tier(a.p)].c}">${a.n} ${a.p}</span>`).join('')}</div></details></div>`};
function report(){phase='end';shot=null;Court.clear();show('end');const G=M.log,tot=total(),v=V.find(x=>(M.mode==='endless'?tot/G.length*7:tot)>=x[0]),mx=Math.max(100,...G.map(l=>l.pts));
  $('et').textContent=M.mode==='endless'?tk(`Endless, ${G.length} shot${G.length>1?'s':''}`,`Sınırsız, ${G.length} şut`):M.mode==='daily'?L("Today's game")+' '+M.lbl:L('Quick game');$('total').textContent=tot;$('verdict').textContent=L(v[1]);$('vt').textContent=L(v[2]);
  $('cols').innerHTML=G.slice(-14).map(l=>`<div style="--c:${T[tier(l.p)].c};--h:${l.pts/mx*82}%"><span>${l.pts}</span></div>`).join('');
  $('log').innerHTML=G.map(row).join('');$('share').textContent=L('Copy result');$('again').textContent=L(M.mode==='daily'?'Play a quick game':'Play again')}
$('f').onsubmit=e=>{e.preventDefault();if(phase!=='ask')return;au();const v=$('ans').value;if(!v.trim())return;const o=match(M.q,v);
  if(o)return answer(o);beep(140,.18,'sawtooth',.06);$('msg').textContent=L('Not on the list. Try another.');$('ans').className='';void $('ans').offsetWidth;$('ans').className='bad';$('ans').select()};
$('ans').oninput=()=>{$('ans').className='';$('msg').textContent=''};
$('skip').onclick=()=>phase==='ask'&&answer(null,'You passed');
$('next').onclick=next;$('menu').onclick=home;
$('play').onclick=()=>{const d=S.mode==='daily'&&S.done[key()];if(d){M={mode:'daily',log:d,lbl:lbl(),n:7};report()}else start()};
$('again').onclick=()=>{if(M.mode==='daily'){S.mode='quick';save()}start()};
let sure=0;
$('quit').onclick=()=>{if(M.mode==='endless')return M.log.length?finish():home();
  if(sure){clearTimeout(sure);sure=0;return home()}
  $('quit').textContent=L('Sure?');sure=setTimeout(()=>{sure=0;$('quit').textContent=L('Quit')},3000)};
function sndT(){$('snd').textContent=L(S.mute?'Sound off':'Sound on')}$('snd').onclick=()=>{S.mute=!S.mute;save();sndT();au();beep(660)};
$('share').onclick=async()=>{const x=`FULL COURT ${M.mode==='daily'?M.lbl:L(M.mode==='quick'?'Quick game':'Endless')} · ${total()} ${tk('pts','puan')}\n${M.log.map(l=>T[tier(l.p)].e).join('')}\n${$('verdict').textContent}${location.protocol==='https:'?'\n'+location.origin+location.pathname:''}`;
  try{await navigator.clipboard.writeText(x);$('share').textContent=L('Copied')}catch{$('share').textContent=L('Copy failed')}};
// skip the animation with Enter or a tap
const skipAnim=()=>{if(phase==='shot'&&shot.t>.25)shot.t=Math.max(shot.t,endAt(shot))};
addEventListener('keydown',e=>{if(e.key==='Enter'&&phase==='shot'&&!e.repeat){e.preventDefault();skipAnim()}});
$('game').addEventListener('pointerdown',e=>{if(!e.target.closest('button'))skipAnim()});
addEventListener('resize',Court.layout);

let prev=performance.now();
function loop(now){const real=Math.max(0,(now-prev)/1000),dt=Math.min(.05,real);prev=now;
  if(phase==='ask'){left-=Math.min(1,real);const n=Math.ceil(left);if(n!==tickS){tickS=n;clock();if(n<=5&&n>0)beep(n%2?520:440,.06)}if(left<=0){buzzer();answer(null,'Shot clock violation')}}
  if(shot){const land=landAt(shot);shot.t+=Math.min(.5,real)*(shot.k==='dagger'&&shot.t>land-.5&&shot.t<land?.55:1);if(phase==='shot'&&shot.t>endAt(shot))reveal()}
  scene(now/1000,dt);if(phase==='home')Court.portrait($('hero'),LOOKS[S.look],KITS[S.kit],now/1000);requestAnimationFrame(loop)}
Court.layout();language();home();document.fonts?.load('13px "Jersey 10"').then(Court.fontReady).catch(()=>{});requestAnimationFrame(loop);
}
