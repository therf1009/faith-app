// Run from the full Git checkout. Package committed source only. The optional
// verification path is a clean extraction, before anyone has run either app.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const root=fileURLToPath(new URL('../',import.meta.url))
const git=(...args)=>execFileSync('git',args,{cwd:root,windowsHide:true,maxBuffer:128*1024*1024})
const sha=git('rev-parse','--verify','HEAD').toString().trim()
const tree=new Map()
for(const line of git('ls-tree','-rz','--full-tree',sha).toString().split('\0').filter(Boolean)) {
  const match=/^100(?:644|755) blob ([a-f0-9]+)\t(.+)$/u.exec(line)
  assert.ok(match,'Only ordinary files belong in the download.')
  const [,id,name]=match
  if(name!=='.env.example') assert.doesNotMatch(name,/(^|\/)(?:\.env(?:$|\.)|env$|\.git\/|artifacts\/|node_modules\/|private\/|faith-(?:data|backups)\/)|\.(?:sqlite.*|db|pem|key|pfx|zip|log)$/i)
  tree.set(name,id)
}

for(const required of ['start-faith.cmd','start-faith-demo.cmd','start-faith-pair.cmd','.env.example','engine.mjs','islands/server.mjs',
  'README.md','DEMO.md','AGENTS.md','CLAUDE.md','docs/phase-3-review/README.md','topic-insights.mjs',
  ...['PROTOCOL','ROADMAP','TASKS','API-CONTRACT','DECISIONS','HANDOVER','STATUS','PHASE-3'].map(n=>'docs/coordination/'+n+'.md'),
  'islands/studio.mjs','islands/preparation.mjs','islands/partnerships.mjs','islands/insights.mjs',
  'islands/public/topic-activity.js','islands/public/topic-example.json','islands/real.mjs',
  'islands/public/studio.js','islands/public/studio.css','islands/public/collab.js','islands/public/collab.css',
  'islands/studio-ui.test.mjs','qa/creator-journey.mjs','docs/creator-tools.md',
  'data/synthetic-creators/analysis.json','data/youtube/notOcto/2026-12-12/phase-3.json',
  'qa/creators.mjs','docs/phase-3-review/creator-audit.md',
  'data/youtube/notOcto/2026-12-12/FAITH-notOcto.pdf','docs/phase-2-review/creator-audit.md']) {
  assert.ok(tree.has(required),'Missing '+required)
}

// Compare against the actual Git objects, allowing Git's line ending conversion
// for text only. In particular every bundled font and image must be byte-exact.
const blob=b=>createHash(sha.length===40?'sha1':'sha256').update('blob '+b.length+'\0').update(b).digest('hex')
const digest=b=>createHash('sha256').update(b).digest('hex')
if(process.argv[2]) {
  const dir=resolve(process.argv[2])
  const paths=readdirSync(dir,{recursive:true}).map(s=>s.replaceAll('\\','/')).filter(name=>{
    const f=lstatSync(join(dir,name))
    assert.ok(f.isDirectory()||f.isFile(),'Unexpected link in the extraction')
    return f.isFile()
  })
  assert.deepEqual(paths.sort(),[...tree.keys()].sort(),'Unexpected or missing files in the extracted project.')
  for(const name of paths) {
    const data=readFileSync(join(dir,name))
    const id=tree.get(name)
    if(blob(data)===id) continue
    if(/\.(?:js|mjs|md|json|cmd|txt|css|html|example|gitignore|gitattributes)$/i.test(name)) {
      assert.equal(blob(Buffer.from(data.toString('utf8').replaceAll('\r\n','\n'))),id,name)
    } else throw Error('Binary mismatch in '+name)
  }
  console.log('Verified all '+paths.length+' tracked files against '+sha)
} else {
  assert.equal(git('status','--porcelain').length,0,'Commit or isolate pending changes before building.')
  const folder=join(root,'artifacts')
  mkdirSync(folder,{recursive:true})
  const path=join(folder,'FAITH-Phase-3-'+sha.slice(0,8)+'.zip')
  const bytes=git('archive','--format=zip','--prefix=FAITH-Phase-3/',sha)
  if(existsSync(path)) assert.equal(digest(readFileSync(path)),digest(bytes),'Different archive at the same path')
  else writeFileSync(path,bytes,{flag:'wx'})
  console.log(JSON.stringify({commit:sha,files:tree.size,bytes:bytes.length,sha256:digest(bytes),path}))
}
