// Manual local packaging only. Read committed objects, never the owner's
// checkout data, provider file, Git configuration, login or browser history.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../',import.meta.url))
const git = (...args) => execFileSync('git',args,{cwd:root,encoding:'utf8',windowsHide:true}).trim()
const commit = git('rev-parse','--verify','HEAD')
const entries = git('ls-tree','-r','--full-tree',commit).split('\n')
const tracked = new Set(entries.filter(row=>/^100(644|755) blob /.test(row)).map(row=>row.split('\t')[1]))
const runtime = [
  'DEMO.md','start-faith-demo.cmd','start-faith-pair.cmd',
  ...['cases','engine','faith','integrity','market','matching','potential','scenario','traffic','topic-insights'].map(n=>n+'.mjs'),
  ...['analysis','assets','auth','creators','design','feed','forum','members','migrations','places','providers',
    'seed','server','storage','walkthrough','workspace','preparation','insights','partnerships','studio'].map(n=>'islands/'+n+'.mjs'),
  'islands/public/index.html','islands/public/wall.webp',
  'islands/public/reply-example.json','islands/public/reply-disclosure-example.json','islands/public/topic-example.json',
  'islands/public/vendor/LICENSE-three.txt','islands/public/vendor/three.js',
  'islands/public/art/CREDITS.md','islands/public/fonts/LICENSE-archivo.txt',
  'islands/public/fonts/LICENSE-permanent-marker.txt','islands/public/fonts/LICENSE-space-mono.txt',
  'data/synthetic-creators/creators.json',
]
const roster=JSON.parse(git('show',commit+':data/synthetic-creators/creators.json'))
if (roster.length!==20) throw Error('Review the fictional roster before changing the demo.')
for(const p of roster) {
  if(!/^[a-z0-9-]+$/.test(p.id) || p.dataset!=='datasets/'+p.id+'.json') throw Error('Unexpected fictional path.')
  const file='data/synthetic-creators/'+p.dataset
  if (JSON.parse(git('show',commit+':'+file)).fictional!==true) throw Error('This package takes only invented examples.')
  runtime.push(file,'islands/public/stamps/'+p.id+'.webp')
}
for(const path of tracked) {
  if (/^islands\/public\/(?:[\w-]+\.(?:js|css)|art\/[\w-]+\.webp|fonts\/[\w-]+\.woff2)$/.test(path)) runtime.push(path)
}
for(const path of runtime) if (!tracked.has(path)) throw Error('Missing tracked dependency '+path)
const folder=join(root,'artifacts')
mkdirSync(folder,{recursive:true})
const name='FAITH-Demo-'+commit.slice(0,8)+'.zip'
const out=join(folder,name)
const bytes=execFileSync('git',['archive','--format=zip','--prefix=FAITH-Demo/',commit,'--',...runtime],
  {cwd:root,windowsHide:true,maxBuffer:64*1024*1024})
const hash = data => createHash('sha256').update(data).digest('hex')
const digest = hash(bytes)
try { writeFileSync(out,bytes,{flag:'wx'}) }
catch(err) {
  if (err.code!=='EEXIST' || hash(readFileSync(out))!==digest) throw err
}
console.log(JSON.stringify({commit,files:runtime.length,bytes:bytes.length,sha256:digest,path:out}))
