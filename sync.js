const fs=require('fs'),L=require('./lib.js');
const SB='https://umjheyyhijgbplhhiejk.supabase.co';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const say=(lv,m)=>console.log(`::${lv}::${String(m).replace(/\s+/g,' ').slice(0,400)}`);
const req=async(url,opt={})=>{const r=await fetch(url,{...opt,signal:AbortSignal.timeout(30000)});if(!r.ok){const b=(await r.text()).slice(0,300),e=new Error(`${new URL(url).host} ${r.status} ${b}`);e.status=r.status;e.body=b;throw e}return r};
const secret=()=>(process.env.SUPABASE_SECRET_KEY||'').trim().replace(/^["']|["']$/g,'');
const noCol=e=>/description_id/.test(e.body||'')&&/column|PGRST204|42703/i.test(e.body);
const hint=e=>e.status===401||/Invalid API key/i.test(e.body||'')?'Kunci Supabase salah atau sudah dihapus. Buat secret key BARU di Supabase, lalu ganti isi secret SUPABASE_SECRET_KEY di GitHub.':/42501|permission denied/i.test(e.body||'')?'Izin tabel belum ada. Jalankan ulang schema.sql di SQL Editor Supabase.':/PGRST205|42P01|find the table/i.test(e.body||'')?'Tabel repos belum ada. Jalankan schema.sql di SQL Editor Supabase.':e.message;
const needKey=()=>{const k=secret();if(!k.startsWith('sb_secret_'))throw new Error('Secret SUPABASE_SECRET_KEY kosong atau bukan kunci sb_secret_... (jangan pakai sb_publishable_). Cek namanya harus persis SUPABASE_SECRET_KEY.');return k};
const foreign=s=>/[\u0400-\u04ff\u0600-\u06ff\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(s);
const indo=s=>(s.match(/\b(yang|untuk|dengan|dari|dan)\b/gi)||[]).length>1;
// tahap 0: cek cepat kunci dan tabel
async function cek(){
  const key=needKey(),h={headers:{apikey:key}};
  try{await req(SB+'/rest/v1/repos?select=name&limit=1',h)}catch(e){e.message=hint(e);throw e}
  try{await req(SB+'/rest/v1/repos?select=description_id&limit=1',h)}catch(e){if(!noCol(e))throw e;say('warning','Kolom description_id belum ada, terjemahan belum bisa disimpan. Jalankan: alter table public.repos add column if not exists description_id text;')}
  say('notice','Kunci Supabase dan tabel repos OK')}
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
    for(const v of items){const x=L.fromGh(v,g);if(x&&!L.spam(x)&&!rows.has(x.n))rows.set(x.n,L.toRow(x))}
    if(items.length<100)break}
  if(!rows.size)throw new Error('Tidak ada data dari GitHub (kemungkinan dibatasi sementara, coba lagi nanti)');
  const key=fs.readFileSync(__dirname+'/app.js','utf8').match(/sb_publishable_[\w-]+/)[0],old=new Map();
  try{for(let o=0;;){const a=await(await req(SB+'/rest/v1/repos?select=name,description,description_id&order=name&limit=1000&offset='+o,{headers:{apikey:key}})).json();if(!a.length)break;a.forEach(x=>old.set(x.name,x));o+=a.length}}
  catch(e){say('warning','Terjemahan lama tidak terbaca: '+e.message.slice(0,150))}
  const todo=[];
  for(const r of rows.values()){const p=old.get(r.name);
    r.description_id=(p&&p.description===r.description&&p.description_id)||(indo(r.description)?r.description:null);
    if(r.description_id&&!L.okTr(r.description,r.description_id))r.description_id=null;
    if(!r.description_id&&!foreign(r.description)&&r.description.trim().split(/\s+/).length>=5)todo.push(r)}
  try{
    const{pipeline,env}=await import('@huggingface/transformers');env.cacheDir='.hf';
    const tr=await pipeline('translation','Xenova/opus-mt-en-id',{dtype:'q8'}),list=todo.slice(0,3000),t0=Date.now();let n=0;
    for(let i=0;i<list.length&&Date.now()-t0<8*6e4;i+=16){const b=list.slice(i,i+16),out=await tr(b.map(r=>r.description),{max_new_tokens:256,no_repeat_ngram_size:3});n+=b.length;
      b.forEach((r,j)=>{const t=out[j].translation_text.trim();if(L.okTr(r.description,t))r.description_id=t})}
    say('notice','Diterjemahkan '+n+' deskripsi')
  }catch(e){say('warning','Terjemahan dilewati: '+e.message.slice(0,150))}
  fs.writeFileSync('rows.json',JSON.stringify([...rows.values()]));say('notice','Terkumpul '+rows.size+' repo')}
// tahap 2: kunci rahasia, tanpa paket pihak ketiga
async function upload(){
  const key=needKey(),text=v=>v===null||(typeof v==='string'&&v.length<=800);
  const rows=JSON.parse(fs.readFileSync('rows.json','utf8')).filter(r=>r&&/^[\w-]+\/[\w.-]+$/.test(r.name)&&Number.isInteger(r.stars)&&text(r.description)&&text(r.description_id)).slice(0,10000).map(r=>({name:r.name,description:r.description||'',stars:r.stars,forks:Math.max(0,r.forks|0),language:r.language||null,topics:Array.isArray(r.topics)?r.topics.filter(t=>typeof t==='string'):[],pushed_at:r.pushed_at||null,created_at:r.created_at||null,license:r.license||null,homepage:!!r.homepage,category:r.category||'lain',synced_at:r.synced_at||new Date().toISOString(),description_id:r.description_id||null}));
  if(!rows.length)throw new Error('rows.json kosong');
  const strip=b=>b.map(({description_id,...o})=>o);
  const post=b=>req(SB+'/rest/v1/repos?on_conflict=name',{method:'POST',headers:{apikey:key,'content-type':'application/json',prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify(b)});
  let skip=false;
  for(let i=0;i<rows.length;i+=500){let b=rows.slice(i,i+500);
    try{await post(skip?strip(b):b)}catch(e){
      if(!skip&&noCol(e)){skip=true;say('warning','Kolom description_id belum ada, repo disimpan tanpa terjemahan.');await post(strip(b))}
      else{e.message=hint(e);throw e}}}
  say('notice','Tersimpan '+rows.length+' repo')}
const SITE='https://chronoxstar.my.id/';
const CAT={ai:'AI & ML',cli:'CLI',web:'Web & UI',devops:'DevOps',selfhost:'Self-hosted',belajar:'Belajar',security:'Keamanan',game:'Game',produktif:'Produktivitas',indonesia:'Indonesia',lain:'Lainnya'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function pages(rows,at,dir){
  const day=(at||new Date().toISOString()).slice(0,10),urls=[''];
  for(const[g,name]of Object.entries(CAT)){
    const list=rows.filter(r=>r.category===g).map(r=>{const x=L.fromRow(r);return{...x,sc:L.scoreRepo(x).sc,di:L.okTr(x.d,r.description_id)?r.description_id:''}}).sort((a,b)=>b.sc-a.sc||b.s-a.s).slice(0,30);
    if(!list.length)continue;
    const file=`kategori-${g}.html`,url=SITE+file,title=`Repo GitHub ${name} Terbaik — Nemu`,desc=`${list.length} repo GitHub ${name} pilihan dengan penjelasan bahasa Indonesia, diurutkan menurut skor kualitas.`;
    const ld=JSON.stringify({'@context':'https://schema.org','@type':'ItemList',name:title,itemListElement:list.map((x,i)=>({'@type':'ListItem',position:i+1,name:x.n,url:'https://github.com/'+x.n}))}).replace(/</g,'\\u003c');
    urls.push(file);
    fs.writeFileSync(`${dir}/${file}`,`<!doctype html><html lang="id"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src 'self'"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}"><link rel="icon" href="icon-192.png"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}og.png"><script type="application/ld+json">${ld}</script><style>:root{color-scheme:light dark}body{font:16px/1.6 system-ui,sans-serif;max-width:720px;margin:auto;padding:16px;overflow-wrap:anywhere}li{margin-bottom:14px}nav a{margin-right:12px}</style></head><body><p><a href="./">← Nemu</a></p><h1>Repo GitHub ${esc(name)} terbaik</h1><p>${esc(desc)} Diperbarui ${day}.</p><p><a href="./?cat=${g}">Saring, urutkan, dan cari di Nemu</a></p><ol>${list.map(x=>`<li><a href="https://github.com/${esc(x.n)}" rel="noopener noreferrer">${esc(x.n)}</a> (★ ${x.s.toLocaleString('id-ID')})<br>${esc(x.di||L.idDesc(x))}</li>`).join('')}</ol><nav>${Object.entries(CAT).filter(([k])=>k!==g).map(([k,v])=>`<a href="kategori-${k}.html">${esc(v)}</a>`).join('')}</nav></body></html>`)}
  fs.writeFileSync(dir+'/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u=>`<url><loc>${SITE+u}</loc><lastmod>${day}</lastmod></url>`).join('\n')}\n</urlset>\n`)}
// tahap 3: terbitkan situs + data statis (kunci publik saja)
async function publish(){
  const key=fs.readFileSync(__dirname+'/app.js','utf8').match(/sb_publishable_[\w-]+/)[0],all=[];
  for(;;){const a=await(await req(SB+'/rest/v1/repos?select=name,description,description_id,stars,forks,language,topics,pushed_at,created_at,license,homepage,category,synced_at&order=stars.desc,name&limit=1000&offset='+all.length,{headers:{apikey:key}})).json();if(!a.length)break;all.push(...a)}
  if(!all.length)throw new Error('Tabel kosong, situs tidak diterbitkan');
  const at=all.reduce((m,r)=>r.synced_at>m?r.synced_at:m,'');
  const rows=all.map(({synced_at,...r})=>r).filter(r=>!L.spam({n:r.name,d:r.description,t:r.topics||[]}));
  const by=(k,a)=>[...a].sort((x,y)=>String(y[k]||'').localeCompare(String(x[k]||'')));
  const top=[...new Set([...rows.slice(0,500),...by('created_at',rows).slice(0,200),...by('pushed_at',rows.filter(r=>r.stars<1500)).slice(0,300)])];
  fs.mkdirSync('_site',{recursive:true});
  for(const f of fs.readdirSync('.'))if(/\.(html|png|xml|webmanifest)$/.test(f)||['app.js','lib.js','robots.txt','llms.txt'].includes(f))fs.copyFileSync(f,'_site/'+f);
  pages(rows,at,'_site');
  fs.writeFileSync('_site/data-top.json',JSON.stringify({at,total:rows.length,rows:top}));
  fs.writeFileSync('_site/data-all.json',JSON.stringify({rows}));
  say('notice','Diterbitkan '+rows.length+' repo')}
({cek,upload,collect,publish}[process.argv[2]]||collect)().catch(e=>{say('error',e.message);process.exit(1)});
