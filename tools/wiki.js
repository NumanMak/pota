// Batched, cached, polite Wikipedia reader
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const D=path.join(require('os').tmpdir(),'full-court-cache');fs.mkdirSync(D,{recursive:true});const f=t=>path.join(D,crypto.createHash('md5').update(t).digest('hex')+'.json');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function api(p,tries=0){
  const r=await fetch('https://en.wikipedia.org/w/api.php',{method:'POST',headers:{'User-Agent':'NBATriviaBuilder/1.0','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({format:'json',formatversion:'2',maxlag:'5',...p})});
  const t=await r.text();let j;try{j=JSON.parse(t)}catch{}
  if(!j||j.error){if(tries>6)throw Error(t.slice(0,200));const w=Math.max(+(r.headers.get('retry-after')||0),20*(tries+1));console.error('wait',w,'s',r.status);await sleep(w*1000);return api(p,tries+1)}
  await sleep(1000);return j}
async function pages(titles){
  const need=[...new Set(titles)].filter(t=>!fs.existsSync(f(t)));
  for(let i=0;i<need.length;i+=45){const b=need.slice(i,i+45);let cont={},got={},map={};
    do{const j=await api({action:'query',prop:'revisions',rvprop:'content',rvslots:'main',redirects:'1',titles:b.join('|'),...cont});
      for(const k of ['normalized','redirects'])for(const x of j.query[k]||[])map[x.from]=x.to;
      for(const p of j.query.pages)if(p.revisions)got[p.title]=p.revisions[0].slots.main.content;
      cont=j.continue||null}while(cont);
    for(const t of b){let x=t;for(let k=0;k<4&&map[x];k++)x=map[x];fs.writeFileSync(f(t),JSON.stringify({title:x,text:got[x]??null}))}
    console.error(i+b.length+'/'+need.length)}
  return Object.fromEntries(titles.map(t=>[t,JSON.parse(fs.readFileSync(f(t),'utf8'))]))}
module.exports={pages,api,sleep,D};
if(require.main===module)pages(process.argv.slice(2)).then(r=>{for(const t in r)console.log('#### '+t+' -> '+r[t].title+'\n'+r[t].text)});
