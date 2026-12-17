const test=require('node:test'),assert=require('node:assert'),fs=require('fs'),L=require('./lib.js');
test('repo terarsip dan berbahaya ditolak',()=>{const i={full_name:'a/b',description:'alat'};
  assert(L.fromGh(i,'cli'));assert.strictEqual(L.fromGh({...i,archived:true},'cli'),null);
  assert.strictEqual(L.fromGh({...i,description:'keylogger'},'cli'),null)});
test('tidak ada kunci rahasia di file',()=>{for(const f of['index.html','app.js','lib.js','sync.js','schema.sql'])
  assert(!/sb_secret_\w|ghp_\w{20}|github_pat_\w/.test(fs.readFileSync(__dirname+'/'+f,'utf8')),f)});
test('kata mirip tidak salah dikenali',()=>{const d=L.idDesc({n:'a/b',d:'research documentation on cryptography',t:[]});
  assert(!/pencarian cepat|PDF|keuangan/.test(d),d)});
