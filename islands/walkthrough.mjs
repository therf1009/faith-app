// Manual, local-only walkthrough. There is deliberately no path or remote
// server option. The ordinary app never imports these demonstration members.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { randomBytes } from 'node:crypto'
import { createAuth } from './auth.mjs'
import { openStorage } from './storage.mjs'
import { createApp, openWhenReady } from './server.mjs'
import { providerStatus } from './providers.mjs'

// Only the invented names are curated. Ordinary member sorting gives each
// full demo page two artists per subject. Every island still uses the real
// generator, a new member id and the same three options as an empty install.
const subjects = [
  ['Printmaker', 'Art', 'Illustration', 'Paper Fern', 'Red Pencil', 'Inkwell', 'Two Dots', 'Blue Linen', 'Fold & Cut', 'Window Press'],
  ['Garden maker', 'Gardening', 'Flowers', 'Orchid Notes', 'Daisy Club', 'Seed Box', 'Fern House', 'Velvet Moss', 'Little Sprout'],
  ['Musician', 'Music', 'Live', 'Side B', 'Eight Bars', 'Copper Key', 'Rooftop Choir', 'Lamp Radio', 'Green Chord'],
  ['Game maker', 'Gaming', 'Coding', 'Dot Island', 'Arcade Lantern', 'Pixel Pond', 'Lilac Games', 'One More Coin', 'Tiny Circuit'],
  ['Outdoor filmmaker', 'Hiking', 'Travel', 'North Loop', 'Birch Trail', 'Dawn Camp', 'Juniper Pass', 'Slate Peak', 'Valley Light'],
  ['Baker', 'Baking', 'Recipes', 'Sugar Finch', 'Bread Lab', 'Golden Crumb', 'Oat Cottage', 'Zest Kitchen', 'Warm Oven', 'Jam Jar'],
]
const channels = [['YouTube','Shorts'],['Instagram','Reels'],['TikTok','Video'],['Threads','Posts']]

function populate(dir, pair = []) {
  const store = openStorage({dir})
  try {
    let n=0
    for(const [craft,genre,second,...names] of subjects) {
      for(const name of names) {
        const [platform,format] = channels[n%channels.length]
        const role=pair[n]
        const {id} = role ? store.user(role.email) : store.addUser('island'+n+'@example.invalid','!fixture')
        const save = data => store.workspace.update(id,data)
        save({action:'setup',revision:0,consent:true,name:name+' · Demo',craft})
        save({action:'add',revision:1,platform,format,distribution:'organic',genres:[genre,second],handle:'@example'+n})
        save({action:'visibility',revision:2,listed:true})
        if (role) {
          store.workspace.studio.change(id,{action:'example',revision:3})
          store.workspace.studio.change(id,{action:'settings',revision:4,kind:role.kind,interests:['Illustration'],collab:true})
        }
        n++
      }
    }
  } finally { store.close() }
}

function sandbox() {
  const dir = mkdtempSync(join(tmpdir(),'faith-walkthrough-'))
  // Only a directory just created by this invocation can be removed here.
  const clean = () => rmSync(dir,{recursive:true,force:true,maxRetries:5})
  function start(pair) {
    populate(dir,pair)
    const server = createApp({dataDir:dir,fictionalOnly:true,temporary:true,providers:providerStatus({})})
    server.once('close',clean)
    return server
  }
  return {dir,clean,start}
}

export function walkthrough() {
  const {start,clean}=sandbox()
  try { return start() } catch (error) { clean(); throw error }
}

// Two ordinary logins in the optional temporary walkthrough only. Nothing
// is sent to either user. The testers must initiate and accept the invitation.
export async function pairedWalkthrough() {
  const {dir,start,clean}=sandbox()
  const pair=['artist','brand'].map(kind=>({
    email:kind+'@example.invalid',kind,password:randomBytes(12).toString('base64url'),
  }))
  try {
    const store=openStorage({dir})
    try {
      const auth=createAuth(store)
      for (const {email,password} of pair) {
        const login=await auth.register({email,password,role:'creator'},{address:'127.0.0.1'})
        auth.logout(login.token)
      }
    } finally {store.close()}
    return {server:start(pair),pair}
  } catch (error) {
    clean()
    throw error
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const {server,pair}=process.argv.includes('--pair') ? await pairedWalkthrough() : {server:walkthrough()}
  server.once('error', error => {
    console.error(error.code==='EADDRINUSE' ? 'Port 4319 is busy. This demo did not start. Stop the previous demo with Ctrl+C and try again.' : error.message)
    server.close()
    process.exitCode = 1
  })
  if(process.argv.includes('--open')) openWhenReady(server,pair?'#signin':'#create')
  server.listen(4319,'127.0.0.1',() => {
    if (pair) {
      console.log('FAITH Collab · Open http://127.0.0.1:4319/#signin in two separate browser profiles.')
      console.log('Use these temporary details only in this fictional demo. Leave this console open.')
      for (const p of pair) console.log(p.kind+'   '+p.email+'   '+p.password)
      console.log('Open My space, then Creator tools and Collab. Stop with Ctrl+C to erase the demo.')
      return
    }
    console.log('FAITH · Temporary fictional demo at http://127.0.0.1:4319/#create')
    console.log('Use invented details. Open Creators, then Member islands. Stop with Ctrl+C to erase this demo.')
  })
  for(const signal of ['SIGINT','SIGTERM','SIGHUP']) process.once(signal, () => {
    server.close()
    server.closeAllConnections()
  })
}
