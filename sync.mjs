import L from '../../lib.js';
const SB='https://umjheyyhijgbplhhiejk.supabase.co';
export default async()=>{
  const{SUPABASE_SECRET_KEY:key,GITHUB_TOKEN:tok}=process.env;
  if(!key?.startsWith('sb_secret_')){console.error('SUPABASE_SECRET_KEY belum benar');return new Response('config',{status:500})}
  const headers={accept:'application/vnd.github+json','user-agent':'nemu-sync',...(tok&&{authorization:'Bearer '+tok})};
  const t0=Date.now(),page=1+Math.floor(t0/36e5)%3;
  const jobs=tok?[...new Map([0,1,2,3,4,5].flatMap(h=>L.plan(t0+h*36e5)).map(x=>[x[1],x])).values()]:L.plan();
  const res=[];
  for(let i=0;i<jobs.length&&Date.now()-t0<14000;i+=4)
    res.push(...await Promise.allSettled(jobs.slice(i,i+4).map(async([g,q])=>{
      const r=await fetch(`https://api.github.com/search/repositories?sort=stars&per_page=100&page=${g==='new'?1:page}&q=${encodeURIComponent(q)}`,{headers,signal:AbortSignal.timeout(6000)});
      if(!r.ok)throw new Error('GitHub '+r.status);
      return(await r.json()).items.map(v=>L.fromGh(v,g)).filter(Boolean)})));
  const rows=new Map();
  for(const x of res){if(x.status!=='fulfilled'){console.warn(x.reason.message);continue}
    for(const v of x.value)if(!rows.has(v.n))rows.set(v.n,L.toRow(v))}
  if(!rows.size)return new Response('kosong',{status:502});
  const r=await fetch(SB+'/rest/v1/repos?on_conflict=name',{method:'POST',headers:{apikey:key,'content-type':'application/json',prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify([...rows.values()]),signal:AbortSignal.timeout(8000)});
  if(!r.ok){console.error('Supabase',r.status,await r.text());return new Response('db',{status:502})}
  console.log('tersimpan',rows.size);return new Response('ok')};
export const config={schedule:'@hourly'};
