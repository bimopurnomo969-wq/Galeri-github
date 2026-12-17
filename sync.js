const fs=require('fs'),L=require('./lib.js');
const SB='https://umjheyyhijgbplhhiejk.supabase.co';
const COLS=['name','description','stars','forks','language','topics','pushed_at','created_at','license','homepage','category','synced_at','description_id'];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const req=async(url,opt={})=>{const r=await fetch(url,{...opt,signal:AbortSignal.timeout(30000)});if(!r.ok)throw new Error(new URL(url).host+' '+r.status+' '+(await r.text()).slice(0,200));return r};
const foreign=s=>/[\u0400-\u04ff\u0600-\u06ff\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(s);
const indo=s=>(s.match(/\b(yang|untuk|dengan|dari|dan)\b/gi)||[]).length>1;
// tahap 1: tanpa kunci rahasia
async function collect(){
  const tok=process.env.GITHUB_TOKEN;
  const headers={accept:'application/vnd.github+json','user-agent':'nemu-sync',...(tok&&{authorization:'Bearer '+tok})};
  const jobs=[...new Map([0,1,2,3,4,5].flatMap(h=>L.plan(Date.now()+h*36e5)).map(x=>[x[1],x])).values()];
  const rows=new Map();
  for(const[g,q]of jobs)for(let page=1;page<=3;page++){
    let items;
    try{items=(await(await req(`https://api.github.com/search/repositories?sort=stars&per_page=100&page=${page}&q=${encodeURIComponent(q)}`,{headers})).json()).items}catch(e){console.warn(e.message);break}
    finally{await wait(tok?2200:6500)}
    for(const v of items){const x=L.fromGh(v,g);if(x&&!rows.has(x.n))rows.set(x.n,L.toRow(x))}
    if(items.length<100)break}
  if(!rows.size)throw new Error('Tidak ada data dari GitHub');
  const key=fs.readFileSync(__dirname+'/app.js','utf8').match(/sb_publishable_[\w-]+/)[0],old=new Map();
  for(let o=0;;){const a=await(await req(SB+'/rest/v1/repos?select=name,description,description_id&order=name&limit=1000&offset='+o,{headers:{apikey:key}})).json();if(!a.length)break;a.forEach(x=>old.set(x.name,x));o+=a.length}
  const todo=[];
  for(const r of rows.values()){const p=old.get(r.name);
    r.description_id=(p&&p.description===r.description&&p.description_id)||(indo(r.description)?r.description:null);
    if(!r.description_id&&!foreign(r.description))todo.push(r)}
  try{
    const{pipeline,env}=await import('@huggingface/transformers');env.cacheDir='.hf';
    const tr=await pipeline('translation','Xenova/opus-mt-en-id',{dtype:'q8'}),list=todo.slice(0,3000);
    for(let i=0;i<list.length;i+=16){const b=list.slice(i,i+16),out=await tr(b.map(r=>r.description),{max_new_tokens:256});
      b.forEach((r,j)=>{const t=out[j].translation_text.trim();if(t&&t.length<r.description.length*2.5+40&&!/(\S+)(\s+\1){3}/i.test(t))r.description_id=t})}
    console.log('diterjemahkan',list.length)
  }catch(e){console.warn('::warning::Terjemahan gagal:',e.message)}
  fs.writeFileSync('rows.json',JSON.stringify([...rows.values()]));console.log('terkumpul',rows.size)}
// tahap 2: kunci rahasia, tanpa paket pihak ketiga
async function upload(){
  const key=process.env.SUPABASE_SECRET_KEY;
  if(!key?.startsWith('sb_secret_'))throw new Error('SUPABASE_SECRET_KEY kosong atau salah (harus sb_secret_...)');
  const text=v=>v===null||(typeof v==='string'&&v.length<=800);
  const rows=JSON.parse(fs.readFileSync('rows.json','utf8')).filter(r=>r&&/^[\w-]+\/[\w.-]+$/.test(r.name)&&Number.isInteger(r.stars)&&text(r.description)&&text(r.description_id)).slice(0,10000).map(r=>Object.fromEntries(COLS.map(c=>[c,r[c]])));
  if(!rows.length)throw new Error('rows.json kosong');
  for(let i=0;i<rows.length;i+=500)await req(SB+'/rest/v1/repos?on_conflict=name',{method:'POST',headers:{apikey:key,'content-type':'application/json',prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(rows.slice(i,i+500))});
  console.log('tersimpan',rows.length)}
(process.argv[2]==='upload'?upload:collect)().catch(e=>{console.error(e.message);process.exit(1)});
