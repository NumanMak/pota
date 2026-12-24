// Builds questions.js from Wikipedia: node tools/build.js questions.js (cached in the temp folder; the first run takes a few minutes)
const fs=require('fs'),{pages,api}=require('./wiki'),{C,champ,aw,oly,drafts,lists,stars}=require('./seeds');
const VF=require('path').join(require('./wiki').D,'views.json');
const warn=(...m)=>console.log('WARN',...m);
const clean=t=>t.replace(/<ref[^>]*\/>/g,'').replace(/<ref[\s\S]*?<\/ref>/g,'').replace(/<!--[\s\S]*?-->/g,'');
const links=t=>[...t.matchAll(/\[\[([^\]|#]+)(?:[^\]]*)\]\]/g)].map(m=>m[1].trim().replace(/_/g,' '));
const sorts=t=>[...t.matchAll(/\{\{\s*sort\s?name\s*\|([^{}]*)\}\}/gi)].map(m=>{const a=[],o={};for(const p of m[1].split('|')){const e=p.match(/^\s*(\w+)\s*=(.*)$/);if(e)o[e[1]]=e[2].trim();else a.push(p.trim())}
  const n=(a[0]+' '+a[1]).trim();return a[2]||(o.dab?`${n} (${o.dab})`:n)});
(async()=>{
const S=await pages([...aw,...oly,...lists,...Object.keys(C).map(y=>champ(+y)),...drafts,...stars]);
const T=t=>clean(S[t].text);
const rows=[],add=(id,c,m,q,s,list,x={})=>{list=[...new Set(list)];rows.push({id,c,m,q,s,list,...x})};
const byYear=t=>{const r=[];for(const l of T('Template:'+t).split('\n')){const m=l.match(/^\s*\*\s*'*\[*\(?(\d{4})/);if(!m)continue;for(const k of links(l).filter(k=>!/^\d{4}|NBA|season|Contest|lockout/.test(k)))r.push([+m[1],k])}if(!r.length)warn('empty template',t);return r};
const A={mvp:byYear('NBA MVPs'),fmvp:byYear('NBA Finals MVPs'),dpoy:byYear('NBA Defensive Players of the Year'),roy:byYear('NBA Rookies of the Year'),six:byYear('NBA Sixth Man of the Year Award Winners'),mip:byYear('NBA Most Improved Players'),coy:byYear('NBA Coaches of the Year'),asg:byYear('NBA All-Star Game MVP Award'),dunk:byYear('Slam Dunk Contest Winners'),three:byYear('Three-Point Shootout Winners'),pts:byYear('NBA scoring leaders'),ast:byYear('NBA assists leaders'),reb:byYear('NBA rebounding leaders'),blk:byYear('NBA blocks leaders'),stl:byYear('NBA steals leaders'),one:byYear('NBA NumberOne Draft Picks')};
for(const k in A)console.log(k,A[k].length,A[k][0],A[k].at(-1));
const span=(k,a,b)=>A[k].filter(x=>x[0]>=a&&x[0]<=b).map(x=>x[1]);
const aq=(k,m,a,b,q)=>add(`aw-${k}-${a}`,'awards',m,q,a<1960?`All winners through ${b}`:`${a} to ${b}`,span(k,a,b));
const E=2026;
aq('mvp','r',1956,E,'Name an NBA MVP');aq('mvp','r',2000,E,'Name an NBA MVP from this century');aq('mvp','a',1970,1989,'Name an NBA MVP from the 1970s or 1980s');
aq('fmvp','r',2000,E,'Name a Finals MVP from this century');aq('fmvp','a',1969,1999,'Name a Finals MVP from before 2000');
aq('dpoy','r',2005,E,'Name a Defensive Player of the Year');aq('dpoy','a',1983,2004,'Name an early Defensive Player of the Year');
aq('roy','r',2005,E,'Name a Rookie of the Year');aq('roy','a',1980,2004,'Name a Rookie of the Year from 1980 to 2004');
aq('six','r',2005,E,'Name a Sixth Man of the Year');aq('six','a',1983,2004,'Name an early Sixth Man of the Year');
aq('mip','a',2005,E,'Name a Most Improved Player winner');aq('mip','a',1986,2004,'Name an early Most Improved Player winner');
aq('coy','a',2000,E,'Name a Coach of the Year');aq('coy','a',1980,1999,'Name a Coach of the Year from the 1980s or 1990s');
aq('asg','r',2000,E,'Name an All-Star Game MVP');aq('asg','a',1980,1999,'Name an All-Star Game MVP from the 1980s or 1990s');
aq('dunk','r',2000,E,'Name a Slam Dunk Contest winner');aq('dunk','a',1984,1999,'Name an early Slam Dunk Contest winner');
aq('three','r',2000,E,'Name a Three-Point Contest winner');aq('three','a',1986,1999,'Name an early Three-Point Contest winner');
aq('pts','r',1990,E,'Name a player who led the NBA in scoring average');aq('pts','a',1960,1989,'Name a scoring champion from before 1990');
aq('ast','r',1990,E,'Name a player who led the NBA in assists');aq('ast','a',1960,1989,'Name an assists leader from before 1990');
aq('reb','r',1990,E,'Name a player who led the NBA in rebounding');aq('reb','a',1960,1989,'Name a rebounding leader from before 1990');
aq('blk','a',1990,E,'Name a player who led the NBA in blocks');aq('stl','a',1990,E,'Name a player who led the NBA in steals');
aq('one','r',2000,E,'Name a No. 1 overall draft pick');aq('one','a',1980,1999,'Name a No. 1 overall pick from the 1980s or 1990s');
const set=k=>new Set(A[k].map(x=>x[1])),both=(a,b)=>[...set(a)].filter(x=>set(b).has(x)),times=(k,n)=>{const c={};A[k].forEach(x=>c[x[1]]=(c[x[1]]||0)+1);return Object.keys(c).filter(x=>c[x]>=n)};
add('cx-mvp-fmvp','awards','r','Name a player with both an MVP and a Finals MVP','Any seasons, through 2026',both('mvp','fmvp'));
add('cx-mvp-roy','awards','a','Name an MVP who was also Rookie of the Year','Any seasons, through 2026',both('mvp','roy'));
add('cx-one-mvp','awards','r','Name a No. 1 overall pick who won MVP','Through 2026',both('one','mvp'));
add('cx-one-roy','awards','a','Name a No. 1 overall pick who won Rookie of the Year','Through 2026',both('one','roy'));
add('cx-mvp2','awards','r','Name a player with two or more MVP awards','Regular season MVP, through 2026',times('mvp',2));
add('cx-dpoy2','awards','a','Name a multiple Defensive Player of the Year winner','Two or more, through 2026',times('dpoy',2));
add('cx-fmvp2','awards','a','Name a player with two or more Finals MVPs','Through 2026',times('fmvp',2));
add('cx-asg2','awards','a','Name a player with two or more All-Star Game MVPs','Shared awards count, through 2026',times('asg',2));
add('cx-pts3','awards','a','Name a player with three or more scoring titles','Through 2026',times('pts',3));
add('cx-six2','awards','a','Name a multiple Sixth Man of the Year winner','Two or more, through 2026',times('six',2));
add('cx-dunk2','awards','a','Name a player who won two or more Dunk Contests','Through 2026',times('dunk',2));
add('nba75','awards','r','Name a player on the NBA 75th Anniversary Team','76 players, picked in 2021',links(T('Template:NBA75').split('list1')[1].split(/\n\s*\|/)[0]).filter(l=>!/:|NBA|List of/.test(l)));
// drafts
for(const t of drafts){const y=+t.slice(0,4),p=[];for(const r of T(t).split(/\n\|-/)){const at=r.search(/\{\{\s*sort\s?name|\[\[(?!File)/i);if(at<0)continue;const n=sorts(r.slice(at,at+200))[0]&&/^\{\{/.test(r.slice(at))?sorts(r.slice(at))[0]:links(r.slice(at))[0];const h=(r.slice(0,at)+'|').replace(/bgcolor\s*=\s*"[^"]*"/g,'').replace(/\{\{(?:nts|sort)\|(\d+)[^}]*\}\}/g,'$1');const d=[...h.matchAll(/\|\s*'*(\d+)'*\s*(?=\||\n|$)/g)].map(m=>+m[1]);if(d.length>=2&&d[0]===1&&!p.some(x=>x[0]===d[1]))p.push([d[1],n])}
  p.sort((a,b)=>a[0]-b[0]);const exp=y<1988?[23,24]:y<1989?[25]:y<1995?[27]:y<2004?[28,29]:y<2005?[29]:[30,29,28];if(!exp.includes(p.length))warn(t,p.length,p.map(x=>x[0]).join());
  if(p.length>=20)add('dr-'+y,'draft',y>=2003?'r':'a',`Name a first-round pick from the ${y} draft`,`${p.length} players, any team`,p.map(x=>x[1]))}
// champions
for(const y in C){const t=T(champ(+y)),b=t.match(/\|\s*list1\s*=([\s\S]*?)\n\s*\|/);const p=(b?b[1]:'').split('\n').filter(l=>/^\s*\*/.test(l)).map(l=>links(l)[0]).filter(Boolean);if(p.length<11||p.length>19)warn('champ',y,p.length);
  add('ch-'+y,'champions',+y>=2008?'r':'a',`Name a player from the ${y} champion ${C[y]}`,`${+y-1}-${+y===2000?2000:String(y).slice(2)} title roster`,p)}
// All-Stars
const as={},cnt={};for(const r of T('List of NBA All-Stars').split(/\n\|-/)){const n=sorts(r)[0];if(!n)continue;const cells=r.split('||'),yc=cells.find((c,i)=>i>0&&/\d{4}/.test(c));if(!yc)continue;const cc=cells.find((c,i)=>i>0&&/^[^a-z]*\d{1,2}\s*$/i.test(c.replace(/align=\S+\|/,'').trim()));
  const tx=yc.replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g,'$1').replace(/\{\{nasg\|(\d{4})[^}]*\}\}/g,'$1');const ys=new Set();for(const m of tx.matchAll(/(\d{4})(?:\s*[–-]\s*(\d{4}))?/g))for(let y=+m[1];y<=+(m[2]||m[1]);y++)if(y!==1999)ys.add(y);
  cnt[n]=ys.size;const said=cc&&+cc.match(/(\d{1,2})\s*$/)[1];if(said&&said!==ys.size)warn('allstar count',n,said,ys.size);for(const y of ys)(as[y]??=[]).push(n)}
for(let y=1992;y<=2026;y+=1)if(as[y]&&(y>=2009?y%2===0:y%3===0)){if(as[y].length<23||as[y].length>32)warn('allstar',y,as[y].length);add('as-'+y,'awards',y>=2010?'r':'a',`Name a ${y} NBA All-Star`,'Selected to the game, injured picks included',as[y])}
add('as-10','awards','r','Name a player with 10 or more All-Star selections','NBA only, through 2026',Object.keys(cnt).filter(n=>cnt[n]>=10));
const one=Object.keys(cnt).filter(n=>cnt[n]===1&&Object.keys(as).some(y=>y>=2000&&as[y].includes(n)));add('as-1','awards','a','Name a one-time All-Star picked since 2000','Exactly one selection as of 2026',one);
// career lists
const top=(t,n)=>[...new Set(sorts(T(t)))].slice(0,n);
for(const [id,t,n,m,w] of [['pts','List of NBA career scoring leaders',50,'r','points'],['3pt','List of NBA career 3-point scoring leaders',50,'r','three-pointers made'],['ast','List of NBA career assists leaders',50,'a','assists'],['reb','List of NBA career rebounding leaders',50,'a','rebounds'],['blk','List of NBA career blocks leaders',50,'a','blocks'],['stl','List of NBA career steals leaders',50,'a','steals'],['gp','List of NBA career games played leaders',50,'a','games played']]){const l=top(t,n);console.log(t,l.length,l.slice(0,3),l.at(-1));add('rec-'+id,'records',m,`Name a player in the career top ${n} for ${w}`,'Regular season, December 2026',l)}
add('rec-td','records','r','Name a player in the career top 25 for triple-doubles','Regular season, December 2026',top('List of NBA career triple-double leaders',25));
add('rec-60','records','r','Name a player who scored 60 or more in a game','Regular season or playoffs',sorts(T('List of NBA single-game scoring leaders').split(/==\s*See also/)[0]));
add('rec-coach','champions','a','Name a head coach who won an NBA title','1947 to 2026',sorts(T('List of NBA championship head coaches').split(/==\s*(?:Multi|See also)/)[0]));
add('rec-rings','champions','a','Name a player with five or more championships','As a player, through 2026',(()=>{let c=0;const o=[];for(const r of T('List of NBA players with most championships').split(/==\s*See also/)[0].split(/\n\|-/)){const m=r.match(/\|\s*'*(\d{1,2})'*\s*\n/),n=sorts(r)[0];if(m&&/'''/.test(r.split('sortname')[0]))c=+m[1];if(n&&c>=5)o.push(n)}return o})());
// Olympics
for(const t of oly){const y=t.match(/\d{4}/)[0],p=[...T(t).matchAll(/\|\s*p\d+\s*=\s*(\[\[[^\]]+\]\])/g)].map(m=>links(m[1])[0]);if(p.length!==12)warn(t,p.length);add('ol-'+y,'champions',+y>=2008||y==='1992'?'r':'a',y==='1992'?'Name a member of the 1992 Dream Team':`Name a player from Team USA at the ${y} Olympics`,`Men's team, 12 players`,p)}
// retired numbers
{let team=null,left=0;const R={};for(const r of T('List of NBA retired numbers').split('===Honored numbers===')[0].split(/\n\|-/)){const hd=r.match(/rowspan\s*=\s*"?(\d+)"?\s*\|\s*\[\[([^\]|]+)\]\]/);if(hd){if(left>0)warn('retired drift',team,left);team=hd[2];left=+hd[1]}else if(left<=0){const l=links(r).find(l=>NICK[l]);if(l&&/\|/.test(r))team=l;left=1}left--;const n=sorts(r)[0]||(links(r)[0]&&!NICK[links(r)[0]]?links(r)[0]:null);if(!n||/will be retired/.test(r))continue;
  const cells=r.split('\n').slice(1).filter(c=>/^\|/.test(c)),pos=cells.map(c=>c.replace(/^\|[^|]*align[^|]*\|/,'|').replace(/\|/g,'').trim()).find(c=>/^(G|F|C|PG|SG|SF|PF|G\/F|F\/G|F\/C|C\/F|G-F|F-C|C-F|F-G|SG\/SF|SF\/SG|PG\/SG|SG\/PG|SF\/PF|PF\/SF|PF\/C|C\/PF|—|–|-)$/.test(c));
  if(!pos)warn('retired pos?',team,n);else if(!/^[—–-]$/.test(pos))(R[team]??=[]).push(n)}
 for(const t in R){console.log('retired',t,R[t].length,R[t].join(', '));if(new Set(R[t]).size>=5)add('rt-'+t.replace(/\W+/g,'-').toLowerCase(),'teams',/Lakers|Celtics|Bulls|Spurs|Heat|Knicks|Warriors|Pistons|Rockets|Mavericks/.test(t)?'r':'a',`Name a player whose number the ${t} retired`,'Players only, no coaches or owners',R[t])}}
// careers
for(const s of stars){const t=T(s),yr={},tm={};for(const m of t.matchAll(/\|\s*(years|team)(\d+)\s*=\s*(.*)/g))(m[1]==='team'?tm:yr)[m[2]]??=m[3];
  const g={};for(const k in tm){if(/→/.test(tm[k]))continue;const raw=links(tm[k])[0]||tm[k].replace(/[\[\]]/g,'').trim(),n=raw.trim();if(!NICK[n])continue;
    const y=(yr[k]||'').replace(/\{\{nbay\|(\d{4})([^}]*)\}\}/g,(_,a,b)=>/full/.test(b)?`${a} ${+a+1}`:/end/.test(b)?+a+1:a).replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g,'$1').replace(/present/,'2027'),nums=[...y.matchAll(/\d{4}/g)].map(x=>+x[0]);if(!nums.length)warn('years',s,n,yr[k]);
    const len=nums.length>1?Math.max(.6,Math.max(...nums)-Math.min(...nums)):.45,key=GROUP(n);(g[key]??={names:[],len:0}).len+=len;if(!g[key].names.includes(n))g[key].names.push(n)}
  if(s==='Kevin Durant'){if(!g['Seattle SuperSonics'])warn('KD');g['Oklahoma City Thunder']={names:['Oklahoma City Thunder'],len:8};g['Seattle SuperSonics'].len=1} // Wikipedia puts both on one line
  const L=Object.keys(g);if(L.length<3){console.log('skip career',s,L.length);continue}
  rows.push({id:'ca-'+s.replace(/\s*\(.*/,'').normalize('NFD').replace(/[^\w ]/g,'').replace(/ +/g,'-').toLowerCase(),c:'careers',star:s,q:`Name an NBA team ${s.replace(/\s*\(.*/,'')} played for`,s:`${L.length} franchises`,teams:L.map(k=>({names:g[k].names,key:k,len:g[k].len}))})}
// popularity
const all=[...new Set(rows.flatMap(r=>r.list||[]).concat(stars))];let V={};try{V=JSON.parse(fs.readFileSync(VF))}catch{}
const need=all.filter(t=>!V[t]);console.log('titles',all.length,'need',need.length);
for(let i=0;i<need.length;i+=50){const b=need.slice(i,i+50);let c={},map={},v={};do{const j=await api({action:'query',prop:'pageviews',pvipdays:'60',redirects:'1',titles:b.join('|'),...c});for(const k of ['normalized','redirects'])for(const x of j.query[k]||[])map[x.from]=x.to;for(const p of j.query.pages){if(p.missing)v[p.title]??=null;else if(p.pageviews)v[p.title]=Object.values(p.pageviews).reduce((a,x)=>a+(x||0),0)}c=j.continue}while(c);
  for(const t of b){let x=t;for(let k=0;k<4&&map[x];k++)x=map[x];V[t]={t:x,v:v[x]??0}}fs.writeFileSync(VF,JSON.stringify(V));}
for(const t of all)if(!V[t].v)warn('no views',t,V[t].t);
const out=[],names={};const disp=t=>t==='Hot Rod Williams (basketball)'?'Hot Rod Williams':t.replace(/\s*\([^)]*\)$/,'');
const cv=stars.map(s=>V[s].v).sort((a,b)=>b-a);
for(const r of rows){let a;
  if(r.teams){const mx=Math.max(...r.teams.map(t=>t.len)),n=r.teams.length;const sc=r.teams.map(t=>({t,p:Math.round(Math.min(97,5+27*Math.log(mx/t.len)))})).sort((x,y)=>x.p-y.p);let last=-9;
    a=sc.map(({t,p},i)=>{p=Math.min(98,Math.max(p,last+(i?5:0),4));last=p;return[t.names.join(' / '),p,...new Set([...t.names,...ALIAS(t.key,t.names)])]});
    r.m=V[r.star].v>=cv[Math.floor(cv.length*.5)]?'r':'a'}
  else{const m=new Map();for(const l of r.list){const x=V[l];if(!m.has(x.t))m.set(x.t,x.v||50)}const L=[...m].sort((a,b)=>b[1]-a[1]),n=L.length;if(n<4){warn('too few',r.id,n);continue}
    const l=x=>Math.log(x+1),hi=l(L[0][1]),lo=l(L.at(-1)[1]),cap=Math.min(97,50+n*4);
    a=L.map(([t,v],i)=>{const x=(hi-l(v))/(hi-lo||1),rk=i/(n-1),ab=Math.max(0,Math.min(1,(l(6e5)-l(v))/(l(6e5)-l(2500))));return[disp(t),Math.max(2,Math.round(3+(cap-3)*(.4*x+.35*rk+.25*ab))),...(PAL[disp(t)]||[])]})}
  out.push({id:r.id,c:r.c,m:r.m,...(r.teams?{t:'team'}:{}),q:r.q,s:r.s,a})}
for(const x of require('./manual')(NICKS))out.push(x);
fs.writeFileSync(process.argv[2],`/* FULL COURT questions, generated from Wikipedia (December 2026) by tools/build.js.\n   id: stable key, c: topic, m: r rookie / a all-star, t:'team' when answers are not people.\n   a: [answer, points 1-100 (rarer is higher), ...other accepted spellings]. Check with: node check.js */\nconst Q=[\n${out.map(x=>JSON.stringify(x)).join(',\n')}\n];\nif(typeof module!=='undefined')module.exports=Q;\n`);
const c={};out.forEach(x=>c[x.c+x.m]=(c[x.c+x.m]||0)+1);console.log(out.length,c);
})();
const NICKS={'Atlanta Hawks':['Hawks','Atlanta','ATL'],'Boston Celtics':['Celtics','Boston','Celts','BOS'],'Brooklyn Nets':['Nets','Brooklyn','BKN'],'Charlotte Hornets':['Hornets','Charlotte','CHA'],'Chicago Bulls':['Bulls','Chicago','CHI'],'Cleveland Cavaliers':['Cavaliers','Cavs','Cleveland','CLE'],'Dallas Mavericks':['Mavericks','Mavs','Dallas','DAL'],'Denver Nuggets':['Nuggets','Nugs','Denver','DEN'],'Detroit Pistons':['Pistons','Detroit','DET'],'Golden State Warriors':['Warriors','Golden State','Dubs','GSW'],'Houston Rockets':['Rockets','Houston','HOU'],'Indiana Pacers':['Pacers','Indiana','IND'],'Los Angeles Clippers':['Clippers','LA Clippers','Clips','LAC'],'Los Angeles Lakers':['Lakers','LA Lakers','LAL','Los Angeles','LA'],'Memphis Grizzlies':['Grizzlies','Grizz','Memphis','MEM'],'Miami Heat':['Heat','Miami','MIA'],'Milwaukee Bucks':['Bucks','Milwaukee','MIL'],'Minnesota Timberwolves':['Timberwolves','Wolves','T-Wolves','Minnesota','MIN'],'New Orleans Pelicans':['Pelicans','Pels','New Orleans','NOP'],'New York Knicks':['Knicks','New York','Knickerbockers','NYK'],'Oklahoma City Thunder':['Thunder','OKC','Oklahoma City','Oklahoma'],'Orlando Magic':['Magic','Orlando','ORL'],'Philadelphia 76ers':['76ers','Sixers','Philadelphia','Philly','PHI'],'Phoenix Suns':['Suns','Phoenix','PHX'],'Portland Trail Blazers':['Trail Blazers','Blazers','Portland','POR'],'Sacramento Kings':['Kings','Sacramento','SAC'],'San Antonio Spurs':['Spurs','San Antonio','SAS'],'Toronto Raptors':['Raptors','Raps','Toronto','TOR'],'Utah Jazz':['Jazz','Utah','UTA'],'Washington Wizards':['Wizards','Wiz','Washington','WAS']};
const OLD={'New Jersey Nets':['Brooklyn Nets','New Jersey'],'New York Nets':['Brooklyn Nets','New York Nets'],'Charlotte Bobcats':['Charlotte Hornets','Bobcats'],'New Orleans Hornets':['New Orleans Pelicans','New Orleans Hornets','NOLA Hornets'],'New Orleans/Oklahoma City Hornets':['New Orleans Pelicans','Hornets'],'Washington Bullets':['Washington Wizards','Bullets'],'Capital Bullets':['Washington Wizards','Bullets'],'Baltimore Bullets':['Washington Wizards','Baltimore'],'Baltimore Bullets (1963–1973)':['Washington Wizards','Baltimore'],'Vancouver Grizzlies':['Memphis Grizzlies','Vancouver'],'Seattle SuperSonics':['Seattle SuperSonics','SuperSonics','Sonics','Supersonics','Seattle'],'New Orleans Jazz':['Utah Jazz','New Orleans Jazz'],'San Diego Clippers':['Los Angeles Clippers','San Diego'],'Buffalo Braves':['Los Angeles Clippers','Braves','Buffalo'],'Kansas City Kings':['Sacramento Kings','Kansas City'],'Kansas City–Omaha Kings':['Sacramento Kings','Kansas City'],'San Diego Rockets':['Houston Rockets','San Diego'],'San Francisco Warriors':['Golden State Warriors','San Francisco'],'Philadelphia Warriors':['Golden State Warriors','Philadelphia'],'St. Louis Hawks':['Atlanta Hawks','St Louis'],'Minneapolis Lakers':['Los Angeles Lakers','Minneapolis'],'LA Clippers':['Los Angeles Clippers','LA Clippers']};
const NICK={...NICKS,...OLD};
function GROUP(n){return OLD[n]?OLD[n][0]:n}
function ALIAS(key,names){const r=[...(NICKS[key]||[]),key];if(key==='New Orleans Pelicans')r.push('New Orleans Hornets','Hornets');for(const n of names)if(OLD[n])r.push(...OLD[n].slice(1));if(key==='Brooklyn Nets')r.push('New Jersey Nets','New Jersey','NJ Nets');if(key==='Washington Wizards')r.push('Washington Bullets','Bullets');if(key==='Charlotte Hornets')r.push('Charlotte Bobcats','Bobcats');return r.filter(x=>x!==names[0])}
const PAL={'LeBron James':['LeBron','King James','Bron'],'Michael Jordan':['MJ','Air Jordan'],'Kobe Bryant':['Kobe','Black Mamba'],"Shaquille O'Neal":['Shaq','Shaquille'],'Stephen Curry':['Steph','Steph Curry'],'Kevin Durant':['KD'],'Magic Johnson':['Magic','Earvin Johnson'],'Kareem Abdul-Jabbar':['Kareem','Jabbar','Lew Alcindor','Alcindor'],'Giannis Antetokounmpo':['Giannis','Greek Freak'],'Nikola Jokić':['Joker'],'Luka Dončić':['Luka'],'Shai Gilgeous-Alexander':['SGA','Shai','Gilgeous Alexander'],'Victor Wembanyama':['Wemby'],'Dirk Nowitzki':['Dirk'],'Hakeem Olajuwon':['Hakeem','Akeem Olajuwon'],'Wilt Chamberlain':['Wilt'],'Allen Iverson':['AI','The Answer'],'Dwyane Wade':['D Wade','Dwayne Wade'],'Kevin Garnett':['KG'],'Chris Paul':['CP3'],'Carmelo Anthony':['Melo','Carmelo'],'Tracy McGrady':['T Mac','TMac'],'Julius Erving':['Dr J','Doctor J'],'Penny Hardaway':['Penny','Anfernee Hardaway'],'Metta World Peace':['Ron Artest','Artest','Metta','World Peace','Metta Sandiford-Artest'],'Metta Sandiford-Artest':['Ron Artest','Artest','Metta World Peace','World Peace','Metta'],'Nate Archibald':['Tiny Archibald'],'Kawhi Leonard':['Kawhi'],'Russell Westbrook':['Russ'],'James Harden':['The Beard'],'Anthony Davis':['AD'],'Kyrie Irving':['Kyrie'],'Karl-Anthony Towns':['KAT'],'Manu Ginóbili':['Manu'],'Amar\'e Stoudemire':['Amare'],'Dikembe Mutombo':['Mutombo','Dikembe'],'Zion Williamson':['Zion'],'Enes Kanter Freedom':['Enes Kanter','Kanter'],'Enes Freedom':['Enes Kanter','Kanter'],'Nenê':['Nene Hilario'],'Yao Ming':['Yao'],'Pau Gasol':['Pau'],'Toni Kukoč':['Kukoc'],'Damian Lillard':['Dame'],'Paul George':['PG13'],'Tyrese Haliburton':['Hali'],'Jimmy Butler':['Jimmy Buckets'],'Nate Thurmond':['Nate the Great'],'George Gervin':['Iceman'],'Clyde Drexler':['Clyde the Glide'],'Gary Payton':['The Glove'],'David Robinson':['The Admiral'],'Oscar Robertson':['Big O'],'Glen Davis':['Big Baby'],'Vernon Maxwell':['Mad Max'],'Vince Carter':['Vinsanity'],'Yi Jianlian':['Yi'],'Hedo Türkoğlu':['Hedo','Hidayet Turkoglu'],'P. J. Tucker':['PJ Tucker'],'Bam Adebayo':['Bam'],'Jokić':[]};
