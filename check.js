// Question bank check: node check.js
const {prepare,match,norm}=require('./match'),raw=require('./questions'),{TR,trQ}=require('./tr'),fs=require('fs');
let bad=0,n=0;const err=(...m)=>{bad++;console.log('ERROR',...m)},ids=new Set(),texts=new Set();
for(const q of raw)for(const f of[ids.has(q.id)&&'duplicate id',texts.has(q.q+q.s)&&'duplicate question',!'ra'.includes(q.m)&&'bad level',q.a.length<3&&'too few answers'])if(f)err(f,q.id);else{ids.add(q.id);texts.add(q.q+q.s)}
const trs=new Set();for(const q of raw){const t=trQ(q);if(!t.q||t.s===null||t.s===undefined)err('no Turkish text',q.id,q.q,q.s);if(trs.has(t.q+t.s))err('duplicate Turkish question',q.id);trs.add(t.q+t.s)}
for(const m of fs.readFileSync(__dirname+'/index.html','utf8').matchAll(/ data-t>([^<]+)</g))if(!TR[m[1]])err('no Turkish text',m[1]);
const topics={};
for(const q of prepare(raw)){(topics[q.c]??={r:0,a:0})[q.m]++;const names=new Set();
  for(const o of q.A){n++;if(names.has(norm(o.n)))err('answer listed twice',q.id,o.n);names.add(norm(o.n));
    if(!(o.p>=1&&o.p<=100))err('points',q.id,o.n,o.p);if(match(q,o.n)!==o)err('full name goes elsewhere',q.id,o.n);
    for(const k of o.k)if(match(q,k)!==o)err('spelling goes elsewhere',q.id,k)}}
console.table(topics);console.log(raw.length+' questions, '+n+' answers, '+bad+' errors');process.exit(bad||raw.length<200?1:0);
