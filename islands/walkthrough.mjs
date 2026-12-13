// Manual, local-only walkthrough. There is deliberately no path or remote
// server option. The ordinary app never imports these demonstration members.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { openStorage } from './storage.mjs'
import { createApp } from './server.mjs'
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

function populate(dir) {
  const store = openStorage({dir})
  try {
    let n=0
    for(const [craft,genre,second,...names] of subjects) {
      for(const name of names) {
        const [platform,format] = channels[n%channels.length]
        const {id} = store.addUser('island'+n+'@example.invalid','!fixture')
        const save = data => store.workspace.update(id,data)
        save({action:'setup',revision:0,consent:true,name:name+' · Demo',craft})
        save({action:'add',revision:1,platform,format,distribution:'organic',genres:[genre,second],handle:'@example'+n})
        save({action:'visibility',revision:2,listed:true})
        n++
      }
    }
  } finally { store.close() }
}

export function walkthrough() {
  const dir = mkdtempSync(join(tmpdir(),'faith-walkthrough-'))
  // Only a directory just created by this invocation can be removed here.
  const clean = () => rmSync(dir,{recursive:true,force:true,maxRetries:5})
  try {
    populate(dir)
    const server = createApp({dataDir:dir,fictionalOnly:true,temporary:true,providers:providerStatus({})})
    server.once('close',clean)
    return server
  } catch (error) {
    clean()
    throw error
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const server = walkthrough()
  server.once('error', error => {
    console.error(error.code==='EADDRINUSE' ? 'The walkthrough port 4319 is already in use.' : error.message)
    server.close()
    process.exitCode = 1
  })
  server.listen(4319,'127.0.0.1',() => {
    console.log('FAITH · Temporary fictional demo at http://127.0.0.1:4319/#create')
    console.log('Use invented details. Open Creators, then Member islands. Stop with Ctrl+C to erase this demo.')
  })
  for(const signal of ['SIGINT','SIGTERM','SIGHUP']) process.once(signal, () => {
    server.close()
    server.closeAllConnections()
  })
}
