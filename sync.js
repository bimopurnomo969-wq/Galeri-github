const L=require('./lib.js');
const SB='https://umjheyyhijgbplhhiejk.supabase.co';
const{SUPABASE_SECRET_KEY:key,GITHUB_TOKEN:tok}=process.env;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
  if(!key?.startsWith('sb_secret_'))throw new Error('SUPABASE_SECRET_KEY kosong atau salah (harus sb_secret_...)');
  const headers={accept:'application/vnd.github+json','user-agent':'nemu-sync',...(tok&&{authorization:'Bearer '+tok})};
  const jobs=[...new Map([0,1,2,3,4,5].flatMap(h=>L.plan(Date.now()+h*36e5)).map(x=>[x[1],x])).values()];
  const rows=new Map();
  for(const[g,q]of jobs)for(let page=1;page<=3;page++){
    const r=await fetch(`https://api.github.com/search/repositories?sort=stars&per_page=100&page=${page}&q=${encodeURIComponent(q)}`,{headers,signal:AbortSignal.timeout(15000)}).catch(e=>({status:e.message}));
    await wait(tok?2200:6500);
    if(!r.ok){console.warn('GitHub',r.status,q);break}
    const{items}=await r.json();
    for(const v of items){const x=L.fromGh(v,g);if(x&&!rows.has(x.n))rows.set(x.n,L.toRow(x))}
    if(items.length<100)break}
  const all=[...rows.values()];
  if(!all.length)throw new Error('Tidak ada data dari GitHub');
  for(let i=0;i<all.length;i+=500){
    const r=await fetch(SB+'/rest/v1/repos?on_conflict=name',{method:'POST',headers:{apikey:key,'content-type':'application/json',prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(all.slice(i,i+500)),signal:AbortSignal.timeout(30000)});
    if(!r.ok)throw new Error('Supabase '+r.status+' '+await r.text())}
  console.log('tersimpan',all.length)}
main().catch(e=>{console.error(e.message);process.exit(1)});
