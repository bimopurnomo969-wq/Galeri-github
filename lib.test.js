const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),L=require('./lib.js');
test('repo terarsip dan berbahaya ditolak',()=>{const i={full_name:'a/b',description:'alat'};
  assert(L.fromGh(i,'cli'));assert.strictEqual(L.fromGh({...i,archived:true},'cli'),null);
  assert.strictEqual(L.fromGh({...i,description:'keylogger'},'cli'),null)});
test('tidak ada kunci rahasia di file',()=>{for(const f of['index.html','app.js','lib.js','sync.js','schema.sql'].filter(f=>fs.existsSync(__dirname+'/'+f)))
  assert(!/sb_secret_\w|ghp_\w{20}|github_pat_\w/.test(fs.readFileSync(__dirname+'/'+f,'utf8')),f)});
test('kata mirip tidak salah dikenali',()=>{const d=L.idDesc({n:'a/b',d:'research documentation on cryptography',t:[]});
  assert(!/pencarian cepat|PDF|keuangan/.test(d),d)});
test('tidak ada skrip inline di index.html (harus eksternal, sesuai CSP script-src self)',()=>{const h=fs.readFileSync(__dirname+'/index.html','utf8');
  assert.deepStrictEqual([...h.matchAll(/<script\b([^>]*)>/g)].map(m=>m[1]).filter(a=>!/\bsrc=|ld\+json/.test(a)),[])});
test('terjemahan ngawur ditolak, yang wajar lolos',()=>{
  assert(!L.okTr('Reverse engineer anything','Reimaginain segalanya.@idws.co.id ---,net'));
  assert(L.okTr('A fast tool to manage your Node.js projects','Alat cepat untuk mengelola proyek Node.js Anda'))});
test('spam ditolak, repo biasa lolos',()=>{
  assert(L.spam({n:'a/b',d:'Game aimbot free'}));assert(!L.spam({n:'a/b',d:'Docker cheat sheet'}))});
test('semua fungsi L.* yang dipanggil ada di lib.js',()=>{for(const f of['app.js','sync.js'])
  for(const[,n]of fs.readFileSync(__dirname+'/'+f,'utf8').matchAll(/\bL\.(\w+)/g))assert(n in L,f+': L.'+n)});
