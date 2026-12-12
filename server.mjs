import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { catalog } from './cases.mjs'
import { analyze } from './engine.mjs'

const assets = new Map([
  ['/', ['index.html','text/html']], ['/index.html',['index.html','text/html']],
  ['/style.css',['style.css','text/css']], ['/type.css',['type.css','text/css']],
  ['/app.js',['app.js','text/javascript']]
])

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
    if(req.method==='POST' && route==='/api/analyze') {
      if(req.headers['content-type']?.split(';')[0]!=='application/json')
        return json(415,{error:'Use JSON for the review controls.'})
      try {
        let body=''
        req.setEncoding('utf8')
        for await(const part of req) {
          body+=part
          if(body.length>4096) return json(413,{error:'Only case controls are accepted.'})
        }
        const data=JSON.parse(body)
        if(!data || Object.keys(data).some(k=>!['consent','id','decisions','excludeGenerated'].includes(k)))
          return json(400,{error:'Only fictional cases and review decisions are supported.'})
        return json(200,analyze(data))
      } catch(error) {
        return json(400,{error:error instanceof SyntaxError?'Invalid JSON.':error.message})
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
