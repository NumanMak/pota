// Answer matching. Shared by the game and by check.js.
const norm=s=>s.toLowerCase().replace(/ı/g,'i').replace(/đ/g,'d').replace(/ø/g,'o').replace(/ß/g,'ss').replace(/ł/g,'l').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/['’`.]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const bare=s=>s.replace(/ (jr|sr|ii|iii|iv|v)$/,'');
// Q rows: {id,c:topic,m:level,q,s:sub,a:[[name,points,...aliases]]} -> adds A:[{n,p,k:[keys]}]
function prepare(Q){
  for(const x of Q){
    x.A=x.a.map(([n,p,...al])=>({n,p,k:[...new Set([n,...al].map(norm).flatMap(k=>[k,bare(k)]))]}));
    const add=(o,k)=>{if(k&&!o.k.includes(k))o.k.push(k)};
    if(x.t!=='team'){ // a surname alone is enough; a shared one goes to the best-known player
      const own=new Set(x.A.flatMap(o=>o.k)),by={};
      for(const o of x.A){const w=bare(norm(o.n)).split(' ');for(let i=1;i<w.length;i++)(by[w.slice(i).join(' ')]??=[]).push(o)}
      for(const l in by)if(!own.has(l))add(by[l].sort((a,b)=>a.p-b.p)[0],l)}
    const seen={};x.A.forEach(o=>o.k.forEach((k,j)=>(seen[k]??=[]).push([o,j])));
    for(const k in seen)if(seen[k].length>1){const w=(seen[k].find(y=>!y[1])||seen[k].sort((a,b)=>a[0].p-b[0].p)[0])[0];seen[k].forEach(([o])=>{if(o!==w)o.k=o.k.filter(z=>z!==k)})}
    x.A.sort((a,b)=>a.p-b.p)}
  return Q}
function lev(a,b){let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];for(let j=1;j<=b.length;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=c}return p[b.length]}
function match(x,raw){const s=bare(norm(raw)),z=t=>t.replace(/ /g,'');if(!s)return null;
  for(const v of [norm(raw),s])for(const o of x.A)for(const k of o.k)if(z(k)===z(v))return o;
  let best=null,bd=9,tie=false;
  for(const o of x.A)for(const k of o.k){const L=Math.min(k.length,s.length),lim=L>=11?2:L>=5?1:0;if(!lim||Math.abs(k.length-s.length)>lim)continue;
    const d=lev(s,k);if(d<=lim){if(d<bd){bd=d;best=o;tie=false}else if(d===bd&&o!==best)tie=true}}
  return tie?null:best}
if(typeof module!=='undefined')module.exports={norm,prepare,match};
