/* Nemu: satu sumber untuk situs, fungsi Netlify, dan tes. */
(function(root,make){if(typeof module==='object'&&module.exports)module.exports=make();else root.NemuLib=make()})(typeof self!=='undefined'?self:this,function(){
const DAY=864e5,lg=Math.log10;
const BAD=/\b(exploit|malware|ransom|keylog|botnet|crack|stealer|phish|ddos|nsfw|porn|hentai|nude|xxx)/i;
const days=(a,now)=>{const t=new Date(a).getTime();return isNaN(t)?9999:(now-t)/DAY};
const clean=s=>String(s||'').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,'').replace(/\s+/g,' ').trim();
const QUERIES=[['ai','topic:llm stars:>5000'],['ai','topic:machine-learning stars:200..2500'],['cli','topic:cli stars:>5000'],['cli','topic:cli stars:150..1500'],['web','topic:ui-components stars:>3000'],['web','topic:react stars:150..1500'],['devops','topic:devops stars:>4000'],['devops','topic:docker stars:150..1500'],['selfhost','topic:self-hosted stars:>5000'],['selfhost','topic:self-hosted stars:150..1500'],['belajar','topic:roadmap stars:>3000'],['belajar','topic:tutorial stars:150..2000'],['security','topic:security stars:>4000'],['security','topic:privacy stars:150..2000'],['game','topic:game-engine stars:>2000'],['game','topic:gamedev stars:150..1500'],['produktif','topic:productivity stars:>3000'],['produktif','topic:note-taking stars:150..2000'],['indonesia','topic:indonesia stars:>80']];
const CYCLE=6;
const pick=h=>QUERIES.filter((_,i)=>i%CYCLE===((h%CYCLE)+CYCLE)%CYCLE);
const plan=(now=Date.now())=>{const d=n=>new Date(now-n*DAY).toISOString().slice(0,10);
return[['new','created:>'+d(7)+' stars:>30'],['new','created:>'+d(30)+' stars:>300'],...pick(Math.floor(now/36e5))].map(([g,q])=>[g,q+' pushed:>'+d(150)])};
function scoreRepo(r,now=Date.now()){
const s=r.s||0,f=r.f||0,dp=days(r.p,now),ag=days(r.c,now),spd=s/Math.max(30,ag);
const b=[dp<=14?25:dp<=60?20:dp<=180?12:dp<=365?5:0,20*Math.min(1,lg(s+1)/5),20*Math.min(1,lg(1+spd)/2),(r.k&&r.k!=='NOASSERTION'?8:0)+((r.t||[]).length>=3?4:0)+(r.h?4:0)+(r.d?4:0),15*Math.min(1,lg(f+1)/4)].map(Math.round);
const sc=b.reduce((a,x)=>a+x,0),bd=[];
if(ag<=45)bd.push('new');if(ag<400&&spd>=3)bd.push('trend');if(s<1500&&sc>=62)bd.push('gem');if(ag>1800&&s>=10000)bd.push('landmark');if(dp<=14)bd.push('shield');
return{b,sc,rt:Math.min(5,Math.max(1,Math.round(sc/10)/2)),spd,bd}}
const KW=[
[/\bllms?\b|language model|gpt|openai|claude|gemini|ollama/i,'memakai model bahasa besar (LLM)'],
[/\bagents?\b|autonomous/i,'membangun agen AI yang bekerja otomatis'],
[/machine.?learning|deep.?learning|neural|pytorch|tensorflow|diffusion/i,'melatih dan menjalankan model machine learning'],
[/\brag\b|embedding|vector (db|database|search|store)|semantic search/i,'pencarian semantik dan RAG'],
[/scrap(e|er|ing)\b|crawl/i,'mengambil data dari situs web'],
[/docker|container|kubernetes|k8s|helm/i,'mengelola container dan kluster'],
[/ci\/cd|github actions|pipeline|deploy|terraform|infrastructure/i,'otomasi build, deploy, dan infrastruktur'],
[/monitor|observab|metrics|logging|uptime/i,'memantau server dan aplikasi'],
[/database|\bsql|postgres|redis|mongo/i,'mengelola dan menyimpan data'],
[/authenticat|authoriz|\bauth\b|oauth|\blogin\b|\bsso\b|password/i,'autentikasi dan pengelolaan akses'],
[/security|vulnerab|encrypt|privacy|\bvpn\b|firewall/i,'keamanan dan privasi'],
[/\bnotes?\b|notebook|markdown|knowledge|wiki|obsidian/i,'mencatat dan mengelola pengetahuan'],
[/todo|\btasks?\b|kanban|project management/i,'mengatur tugas dan proyek'],
[/component|design system|tailwind|\bcss\b|\bui\b/i,'membuat tampilan antarmuka'],
[/\breact\b|\bvue\b|svelte|next\.?js|front-?end/i,'membangun aplikasi web'],
[/\bapi\b|\brest(ful)?\b|graphql|backend|\bserver/i,'membangun layanan API dan backend'],
[/\beditor\b|\bide\b|\bvim\b|neovim|vscode/i,'menulis kode dengan editor'],
[/\bgames?\b|gamedev|godot|unity|\b3d\b/i,'membuat game dan grafis 3D'],
[/mobile|android|\bios\b|flutter|react native/i,'membuat aplikasi seluler'],
[/video|audio|image|ffmpeg|media|\bstream/i,'mengolah video, audio, dan gambar'],
[/\bpdf\b|\bdocuments?\b|\bocr\b/i,'mengolah dokumen dan PDF'],
[/automat|workflow|\bbots?\b|no-?code/i,'otomasi pekerjaan dan alur kerja'],
[/\btest(s|ing)?\b|\blint|formatter|code quality/i,'menguji dan menjaga kualitas kode'],
[/\bsearch|\bindex/i,'pencarian cepat'],
[/analytics|chart|visuali|dashboard/i,'analisis dan visualisasi data'],
[/\bchat|messag|email|notification/i,'pesan dan notifikasi'],
[/finance|payment|crypto(currency)?\b|blockchain/i,'keuangan dan pembayaran'],
[/indonesia/i,'kebutuhan di Indonesia']];
const KIND=[
[/roadmap|tutorial|\bcourses?\b|\blearn\b|interview|cheat.?sheet|\bbooks?\b|handbook|curriculum/i,'Bahan belajar'],
[/self.?host|homelab/i,'Aplikasi self-hosted'],
[/\bcli\b|command.?line|terminal/i,'Alat baris perintah (CLI)'],
[/template|boilerplate|starter/i,'Template awal proyek'],
[/framework/i,'Framework'],
[/\bsdk\b|librar(y|ies)|\blib\b|toolkit/i,'Pustaka (library)'],
[/plugin|extension|add-?on/i,'Ekstensi'],
[/\bengine\b/i,'Mesin (engine)'],
[/\bapp\b|application|platform|dashboard/i,'Aplikasi']];
const CATK={ai:'Proyek AI',cli:'Alat baris perintah (CLI)',web:'Alat dan komponen web',devops:'Alat DevOps',selfhost:'Aplikasi self-hosted',belajar:'Bahan belajar',security:'Alat keamanan dan privasi',game:'Proyek game',produktif:'Alat produktivitas',indonesia:'Proyek dari Indonesia',lain:'Proyek open source'};
const CATRE=[['indonesia',/indonesia/i],['selfhost',/self.?host|homelab/i],['cli',/\bcli\b|command.?line|terminal/i],['devops',/devops|docker|kubernetes|terraform|\bci\/cd\b/i],['security',/security|privacy|encrypt|\bvpn\b/i],['game',/\bgames?\b|gamedev|game engine/i],['ai',/\bllm|machine.?learning|deep.?learning|\bai\b|\bagents?\b|gpt|neural/i],['belajar',/tutorial|roadmap|\bcourses?\b|\blearn\b|interview|awesome|\bbooks?\b/i],['web',/\breact\b|\bvue\b|svelte|frontend|\bcss\b|\bui\b|component|\bweb\b/i],['produktif',/productiv|\bnotes?\b|todo|\btasks?\b|editor/i]];
const hayOf=r=>[r.n,(r.t||[]).join(' '),r.d].join(' ');
const guessCat=r=>(CATRE.find(([,x])=>x.test(hayOf(r)))||['lain'])[0];
function idDesc(r,now=Date.now()){
const t=r.t||[],name=(r.n||'').split('/')[1]||r.n||'',hay=hayOf(r);
const kind=/^awesome/i.test(name)||t.includes('awesome')?'Daftar sumber daya pilihan':((KIND.find(([x])=>x.test(hay))||[])[1]||CATK[r.g]||'Proyek open source');
const ps=[];for(const[x,p]of KW){if(x.test(hay)&&!ps.includes(p)){ps.push(p);if(ps.length===2)break}}
const ag=days(r.c,now),dp=days(r.p,now),spd=(r.s||0)/Math.max(30,ag);
const st=ag<=45?'Repo baru.':ag<400&&spd>=3?'Sedang naik daun.':dp<=14?'Aktif dirawat.':dp>365?'Jarang diperbarui.':'';
const li=r.k&&r.k!=='NOASSERTION'?'Berlisensi '+r.k+'.':'Lisensi belum dicantumkan.';
return[kind+(r.l?' berbasis '+r.l:'')+(ps.length?' untuk '+ps.join(' dan '):'')+'.',st,li].filter(Boolean).join(' ')}
function fromGh(i,g){const d=clean(i.description);
if(!d||i.archived||i.fork||BAD.test([i.full_name,d,...(i.topics||[])].join(' ')))return null;
const r={n:i.full_name,d:d.length>300?d.slice(0,297)+'…':d,s:i.stargazers_count||0,f:i.forks_count||0,l:i.language||null,t:(i.topics||[]).slice(0,4),p:i.pushed_at,c:i.created_at,k:(i.license&&i.license.spdx_id)||null,h:i.homepage?1:0};
r.g=g==='new'||g==='lain'?guessCat(r):g;return r}
const toRow=r=>({name:r.n,description:r.d,stars:r.s,forks:r.f,language:r.l||null,topics:r.t||[],pushed_at:r.p,created_at:r.c,license:r.k||null,homepage:!!r.h,category:r.g||'lain',synced_at:new Date().toISOString()});
const fromRow=x=>({n:x.name,d:x.description,s:x.stars,f:x.forks,l:x.language,t:x.topics||[],p:x.pushed_at,c:x.created_at,k:x.license,h:x.homepage?1:0,g:x.category});
// saring terjemahan mesin yang ngawur
function okTr(src,out){if(!out)return false;if(src===out)return true;
if(src.trim().split(/\s+/).length<5||out.length>src.length*2+30)return false;
return![/[\w-]+\.(com|net|org|co|id)\b|@\w/i,/[,;!?-]{3,}|,\s*,|\.{4,}|,\./,/(?<!\p{L})(\p{L}{2,})(?:[\s,.]+\1(?!\p{L})){2,}/iu].some(p=>p.test(out)&&!p.test(src))}
// saring repo berbahaya/penipuan, termasuk baris lama di database
const SPAM=/\b(keygen|aimbot|wallhack|mod.?menu|wallet.?drainer|pre-?activated|cracked)\b/i;
const spam=r=>{const h=[r.n,r.d,...(r.t||[])].join(' ');return BAD.test(h)||SPAM.test(h)};
return{okTr,spam,scoreRepo,idDesc,guessCat,clean,fromGh,toRow,fromRow,plan,pick,QUERIES,CYCLE,BAD}});
