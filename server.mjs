import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { cases, catalog, windows } from './cases.mjs'
import { fields, label, scenarioError } from './scenario.mjs'
import { analyze } from './engine.mjs'
import { classifyIntent } from './matching.mjs'

const assets = new Map([
  ['/', ['index.html','text/html']], ['/index.html',['index.html','text/html']],
  ['/style.css',['style.css','text/css']], ['/type.css',['type.css','text/css']],
  ['/app.js',['app.js','text/javascript']]
])

const controlLimit = 4096
const scenarioLimit = 1024*1024

export function createApp() {
  return createServer(async (req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'")
    const json=(status,data)=>{
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'})
      res.end(JSON.stringify(data))
    }
    const route=req.url.split('?')[0]
    if(req.method==='GET' && route==='/api/cases') return json(200,catalog)
    if(req.method==='GET' && route==='/api/template') {
      const profile = structuredClone(cases[0])
      profile.id='demo'
      profile.fictional=true
      profile.periods.forEach((p,i)=>{p.start ??= windows[i]})
      return json(200,profile)
    }
    if(req.method==='POST' && (route==='/api/analyze'||route==='/api/intent')) {
      if(req.headers['content-type']?.split(';')[0].trim().toLowerCase()!=='application/json')
        return json(415,{error:'Use JSON for the review controls.'})
      const tooLarge=()=>json(413,{error:'Limit controls to 4 KiB or include a fictional scenario up to 1 MiB total.'})
      if(Number(req.headers['content-length'])>scenarioLimit) return tooLarge()
      let data, bytes=0
      try {
        const parts=[]
        for await(const part of req) {
          bytes+=part.length
          if(bytes>scenarioLimit) return tooLarge()
          parts.push(part)
        }
        data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(parts)))
      } catch {
        return bytes>controlLimit ? tooLarge() : json(400,{error:'Invalid JSON.'})
      }
      if(route==='/api/intent') {
        if(bytes>controlLimit) return tooLarge()
        if(!fields(data,['text','fictional']) || data.fictional!==true || !label(data.text) || data.text.length>500)
          return json(400,{error:'Use a fictional example of 1–500 characters.'})
        return json(200,classifyIntent(data.text))
      }
      if(data?.scenario===undefined && bytes>controlLimit) return tooLarge()
      if(!fields(data,['consent','id','decisions','excludeGenerated','scenario']))
        return json(400,{error:'Only fictional cases and review decisions are supported.'})
      if(data.consent!==true) return json(400,{error:'Confirm simulated permission to continue.'})
      const {scenario,...controls}=data
      if(scenario!==undefined) {
        if(controls.id!=='demo') return json(400,{error:'Use the demo ID for a fictional scenario.'})
        const error=scenarioError(scenario)
        if(error) return json(400,{error})
      }
      try {
        return json(200,analyze(controls,scenario===undefined ? cases : [scenario]))
      } catch {
        return json(400,{error:'Check the fictional case ID and review controls.'})
      }
    }
    if(req.method==='GET' && assets.has(route)) {
      const [file,type]=assets.get(route)
      try {
        const bytes=await readFile(new URL(file,import.meta.url))
        res.writeHead(200,{'Content-Type':type+'; charset=utf-8'})
        return res.end(bytes)
      } catch {
        return json(500,{error:'A required frontend file is missing.'})
      }
    }
    return json(404,{error:'Not found.'})
  })
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const host=process.env.HOST||'127.0.0.1'
  const server=createApp()
  server.listen(Number(process.env.PORT||4317),host,()=>{
    console.log('FAITH Engine running at http://'+host+':'+server.address().port)
  })
}
