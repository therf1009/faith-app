import { dice } from './basics.js'

/*
 * A little tabletop set, in the coordinates of the original FAITH worlds.
 * The record describes decoration only. No handles, counts or scores enter
 * this module. Make the same mesh for a directory print and for turning it.
 * Each palette is paper, ink, main colour, highlight, second highlight.
 */
export const inks = {
  lagoon: [0xaff3df, 0x143746, 0x0b967e, 0xffc241, 0xff5d58],
  coral:  [0xffd0b1, 0x472940, 0xff614c, 0xffd54e, 0x13bcb4],
  iris:   [0xdbcbff, 0x29214d, 0x7752e6, 0xb9fb5f, 0xff66a9],
  honey:  [0xffe6a3, 0x492342, 0xff9f22, 0xfe4265, 0x564ec2],
  forest: [0xd7e9ac, 0x143c36, 0x479863, 0xffc63f, 0xfd7648],
  dusk:   [0xb4cdfd, 0x171b43, 0x2846c5, 0xff7058, 0xfaabe1],
}
/*
 * Three scenes for each subject, with outlines that differ at the size of a card. The first is the
 * original one. The words are the alternative text, so they name only what every version contains.
 */
export const scenes = {
  studio: [['easel', 'an easel, brushes and paint'], ['lamp', 'a desk lamp over an open sketchbook, and a jar of pencils'], ['books', 'a stack of books under a jar of pencils, and a tube of paint']],
  garden: [['pots', 'a flower garden and watering can'], ['greenhouse', 'a greenhouse with seedlings and a watering can'], ['tree', 'a blossoming tree, a birdhouse and a bed of flowers']],
  stage: [['synth', 'a keyboard and two speakers'], ['drums', 'a drum kit with two cymbals'], ['guitar', 'a guitar, an amplifier and a microphone']],
  kitchen: [['cake', 'a layer cake and a cup of coffee'], ['oven', 'a domed bread oven with a chimney, and loaves'], ['mixer', 'a stand mixer with a bowl, eggs and a rolling pin']],
  arcade: [['cabinet', 'an arcade cabinet with a joystick'], ['handheld', 'a giant handheld console and game cartridges'], ['computer', 'a computer with lines of code, a keyboard and a mouse']],
  trail: [['tent', 'a hiking tent below snowy peaks'], ['tower', 'a lookout tower among spruces, and a campfire'], ['balloon', 'a hot-air balloon above snowy hills']],
}
/** The seed alone decides, with a roll of its own that moves no other detail. */
export const sceneOf = ({ seed, motif }) => scenes[motif][Math.floor(dice(seed ^ 0x5ce9e)(3))]

const milk = 0xfff6df, oak = 0xb45f2d, honey = 0xffc172, gold = 0xffc029
const fir = 0x15594d, lime = 0xbae83a, jade = 0x37b482, jam = 0xfb334f
const { sin, cos, PI, hypot } = Math
const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i * PI * 2 / n, i))
const circle = (r, n = 20) => list(n, a => [r * cos(a), r * sin(a)])
const plus = (p, off) => p.map((x, i) => x + off[i])
const cross = ([x,y,z], [a,b,c]) => [y*c-z*b, z*a-x*c, x*b-y*a]
const unit = v => v.map(x => x / hypot(...v))

export function sculpt(design) {
  const { seed, motif, palette, landform, accents } = design
  const rand = dice(seed), faces = []
  const [paper, ink, colour, pop, second] = inks[palette]
  const triangle = (a,b,c,tint) => faces.push([a,b,c,tint])
  const cap = (loop, centre, tint) => loop.forEach((v,i) => triangle(centre,v,loop[(i+1)%loop.length],tint))
  const band = (a,b,tint) => a.forEach((v,i) => {
    const j = (i+1)%a.length
    triangle(v,a[j],b[i],tint)
    triangle(b[i],a[j],b[j],tint)
  })
  function plank(x,y,z,w,h,d,tint,angle = 0) {
    const edge = height => [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v]) =>
      [x + (u*w*cos(angle)-v*h*sin(angle))/2, y + (u*w*sin(angle)+v*h*cos(angle))/2, z+height])
    const top = edge(d/2), bottom = edge(-d/2)
    band(top,bottom,tint)
    for (const q of [top,bottom]) {
      triangle(q[0],q[1],q[2],tint)
      triangle(q[0],q[2],q[3],tint)
    }
  }
  function rod(a,b,r,tint,taper = r,n = 10) {
    const axis = unit(b.map((v,i) => v-a[i]))
    const u = unit(cross(axis,Math.abs(axis[1]) > .95 ? [0,0,1] : [0,1,0]))
    const v = cross(axis,u)
    const ring = (centre,radius) => list(n,t => centre.map((c,i) => c+radius*(u[i]*cos(t)+v[i]*sin(t))))
    const lower = ring(a,r), upper = ring(b,taper)
    cap(lower,a,tint)
    band(lower,upper,tint)
    if (taper) cap(upper,b,tint)
  }
  function pot(x,y,z,r,h,tint,top = r,n = 18) {
    rod([x,y,z],[x,y+h,z],r,tint,top,n)
  }
  function bead(x,y,z,rx,ry,rz,tint,n = 10) {
    let prev
    const steps = Math.ceil(n/2)
    for (let j = 0; j <= steps; j++) {
      const t = j*PI/steps
      const ring = list(n, a => [x+rx*cos(a)*sin(t),y+ry*cos(t),z+rz*sin(a)*sin(t)])
      if (prev) band(prev,ring,tint)
      prev = ring
    }
  }
  function cut(path,x,y,z,tint,d = .1) {
    const front = path.map(([u,v]) => [x+u,y+v,z+d/2])
    const back = path.map(([u,v]) => [x+u,y+v,z-d/2])
    cap(front,[x,y,z+d/2],tint)
    cap(back,[x,y,z-d/2],tint)
    band(front,back,tint)
  }
  function star(x,y,z,r,tint,n = 5) {
    cut(list(n*2,(a,i) => [sin(a)*r*(i%2?.43:1),cos(a)*r*(i%2?.43:1)]),x,y,z,tint)
  }
  function leaf(at,tip,width,tint) {
    const [x,y,z] = tip.map((p,i) => p-at[i])
    const across = unit(cross([x,y,z], Math.abs(z) > Math.abs(y) ? [0,1,0] : [0,0,1]))
    const mid = plus(at,[x*.55,y*.65,z*.55])
    const spine = plus(mid,[0,.06,.12])
    for (const side of [-1,1]) {
      const l = plus(mid,across.map(x => x*side*width))
      triangle(at,l,spine,tint)
      triangle(l,tip,spine,tint)
    }
  }
  function petals(x,y,z,r,tint,n = 7) {
    list(n,a => bead(x+cos(a)*r*.66,y+sin(a)*r*.66,z,r*.38,r*.38,r*.18,tint,7))
    bead(x,y,z+r*.16,r*.43,r*.43,r*.28,gold,9)
  }

  /** Moves everything built since a mark. Corners stay shared, so the renderer projects each one once. */
  function settle(from,move) {
    const moved = new Map()
    const at = p => moved.get(p) ?? moved.set(p,move(p)).get(p)
    for(let i=from;i<faces.length;i++) faces[i] = [at(faces[i][0]),at(faces[i][1]),at(faces[i][2]),faces[i][3]]
  }
  /** A striped balloon, widest above its middle. */
  function globe(x,y,z,r,h,tints,n = 16) {
    let prev
    for(let j=0;j<=10;j++) {
      const t = j/10, k = t<.45 ? .27+.73*sin(t/.45*PI/2) : cos((t-.45)/.55*PI/2)
      const ring = list(n,a => [x+r*k*cos(a),y+h*t,z+r*k*sin(a)])
      if(prev) prev.forEach((v,i) => {
        const q=(i+1)%n, tint=tints[Math.floor(i/2)%tints.length]
        triangle(v,prev[q],ring[i],tint)
        triangle(ring[i],prev[q],ring[q],tint)
      })
      prev = ring
    }
  }

  // Coloured card, a cream lip and a dark foot, like the handmade map.
  const sides = 48
  const outline = list(sides,(a,i) => {
    const dx = cos(a), dz = sin(a)
    const rect = 1 / Math.pow(dx**6+dz**6,1/6)
    const r = landform === 'ridge' ? 4.65 * rect * (i%6 ? 1 : .98) :
      landform === 'terrace' ? 4.62*rect * (i%2 ? 1 : 1.035) :
      5.05 + .21 * cos(5*a+seed%10) + rand(-.08,.08)
    return [dx*r, dz*r*.86]
  })
  const edge = (y,k) => outline.map(([x,z]) => [k*x,y,k*z])
  let bottom = edge(-.86,.87)
  cap(bottom,[0,-.86,0],ink)
  for (const [y,k,tint] of [[-.61,.965,ink],[-.50,1,second],[-.4,1,milk],[-.19,.99,colour],[-.1,1.015,milk],[0,1,milk]]) {
    const row = edge(y,k)
    band(bottom,row,tint)
    bottom = row
  }
  const rim = edge(.001,.947)
  band(bottom,rim,colour)
  band(rim,edge(0,.923),milk)
  cap(edge(0,.924),[0,0,0],paper)
  // Printed marks follow the edge. Numbers and activity never drive them.
  for (let i=0;i<outline.length;i+=2) {
    const [x,z] = outline[i]
    pot(x*.874,.005,z*.874,.056,.014,colour,.056,6)
  }
  for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) {
    if (i*i+j*j < 10) {
      plank(i,.012,j,.2,.01,.039,milk)
      plank(i,.012,j,.039,.01,.2,milk)
    }
  }

  function easel() {
    // Paper landscape on an easel with a paintbox and three brushes.
    for (const s of [-1,1]) rod([-.6+s*1.52,0,-.5],[-.6+s*.18,4.87,-1.23],.15,oak,.15,6)
    rod([-.6,4.2,-1.32],[-.6,0,-2.5],.15,oak)
    plank(-.6,2.77,-.88,4.45,3.55,.29,milk)
    plank(-.6,2.77,-.72,4.06,3.15,.04,colour)
    const sun = rand(-2,-.63)
    rod([sun,3.48,-.68],[sun,3.48,-.58],.51,pop,.51,22)
    const hill = (x,h,r,z,tint) => cut([[-r,-h/2],[0,h/2],[r,-h/2]],x,1.22+h/2,z,tint)
    hill(-.05,rand(1.7,2.35),1.43,-.56,paper)
    hill(-1.36,1.6,1.24,-.43,second)
    hill(.25,1.34,1.15,-.35,ink)
    plank(-.6,1,-.60,4.92,.17,.89,honey)
    plank(-.6,4.56,-.68,.78,.26,.56,oak)
    pot(2.62,0,-.3,.57,1.43,second,.75)
    pot(2.62,1.4,-.3,.8,.14,milk)
    pot(2.62,1.54,-.3,.65,.02,ink)
    for(let i=-1;i<=1;i++) {
      const x=2.61+i*.72, y=rand(2.8,3.61), z=-.21+i*.25
      rod([2.62+i*.17,.65,-.3],[x,y,z],.085,honey)
      rod([x,y,z],[x+i*.07,y+.36,z],.13,ink)
      bead(x+i*.12,y+.53,z,.17,.34,.17,[gold,milk,colour][i+1])
    }
    bead(-.68,.12,1.84,1.85,.13,1.03,milk,18)
    ;[jam,gold,colour,second,ink].forEach((t,i) => bead(-.68+(i-2)*.61,.26,1.42+.17*(i-2)**2,.25,.09,.22,t,8))
    pot(-.72,.24,2.26,.24,.033,oak)
  }

  function jar(x,y,z,tint) {
    pot(x,y,z,.77,1.5,tint,.95)
    pot(x,y+1.1,z,.94,.2,milk,.97)
    pot(x,y+1.5,z,.81,.02,ink)
    ;[[-.52,.1,2.5,pop],[-.05,-.35,3.1,colour],[.34,.22,2.15,second],[.62,-.22,2.75,gold]].forEach(([u,v,h,t]) => {
      const tall = h+rand(-.15,.3), lean = u*1.5
      rod([x+u*.5,y+.4,z+v*.5],[x+lean,y+tall,z+v],.19,t,.19,6)
      rod([x+lean,y+tall,z+v],[x+lean*1.13,y+tall+.45,z+v*1.05],.19,honey,.06,6)
      bead(x+lean*1.14,y+tall+.47,z+v*1.05,.075,.1,.075,ink,6)
    })
  }

  function lamp() {
    pot(-2.1,0,-.9,1.12,.3,colour,.98,24)
    bead(-2.1,.35,-.9,.36,.3,.36,ink)
    rod([-2.1,.3,-.9],[-2.85,2.75,-1.1],.13,milk)
    bead(-2.85,2.75,-1.1,.27,.27,.27,ink)
    const reach = rand(-.7,-.25)
    rod([-2.85,2.75,-1.1],[reach-.5,4.75,-.75],.13,milk)
    rod([reach-.75,4.95,-.82],[reach+.75,3.72,-.2],.42,colour,1.28,20)
    bead(reach+.78,3.7,-.18,.5,.42,.5,gold)
    // The pages lie open under the light and show one small landscape.
    for(const s of [-1,1]) {
      plank(.2+s*1.16,.2,1.25,2.4,.12,3,ink,-s*.05)
      plank(.2+s*1.12,.36,1.25,2.2,.22,2.8,milk,-s*.08)
    }
    for(let i=0;i<4;i++) plank(-.93,.56,.5+i*.46,1.5-.4*(i%2),.06,.12,i%2?second:colour,.08)
    pot(1.78,.47,.6,.36,.06,pop)
    for(const [x,z,q,t] of [[.95,1.7,.62,colour],[1.6,1.85,.5,second]]) {
      const n = faces.length
      cut([[-q,-q*.6],[0,q],[q,-q*.6]],0,0,0,t,.06)
      settle(n,([u,v,k]) => [x+u,.53-.08*(x+u-1.3)+k,z-v])
    }
    jar(2.55,0,-1.55,second)
  }

  function books() {
    let y = 0
    for(const [w,h,d,x,tint] of [[4.1,.72,2.9,-.85,colour],[3.5,.58,2.6,-1.02,second],[3.7,.66,2.5,-.72,ink]]) {
      const n = faces.length, a = rand(-.2,.2)
      plank(0,y+h/2,0,w,h,d,tint)
      plank(.14,y+h/2,.1,w,h*.62,d,milk)
      plank(-w/2+.5,y+h/2,0,.2,h+.02,d+.03,pop)
      settle(n,([u,v,k]) => [x+u*cos(a)+k*sin(a),v,-.75+k*cos(a)-u*sin(a)])
      y += h
    }
    jar(-.8,y,-.75,pop)
    // One tube of paint stands on its cap.
    const oval = (h,u,v) => list(18,a => [2.35+u*cos(a),h,.2+v*sin(a)])
    pot(2.35,0,.2,.42,.5,ink)
    const rows = [oval(.5,.4,.4),oval(.82,.92,.66),oval(2.1,.98,.5),oval(3.25,1.02,.09)]
    rows.slice(1).forEach((row,i) => band(rows[i],row,i===1?colour:milk))
    plank(2.35,3.36,.2,2.1,.32,.26,milk)
    const q = []
    for(const s of [-1,1]) for(let i=0;i<2;i++) q.push([-1.6+s*.55+i*.2,1.9+i*.5])
    for(const [i,[x,z]] of q.entries()) bead(x,.15,z,.33,.14,.28,[jam,gold,second,colour][i])
    bead(1.2,.12,2.35,.62,.11,.42,colour)
  }

  const plant = (x,z,r,h,tint,count) => {
      pot(x,.03,z,r*.68,r*1.35,tint,r)
      pot(x,r*1.25,z,r*1.08,r*.24,tint)
      pot(x,r*1.01,z,r*.94,.12,milk)
      pot(x,r*1.49,z,r*.88,.04,0x552d22)
      list(11,(a,i) => {
        const extent = rand(1.05,1.82)*r
        leaf([x,1.48*r,z],[x+cos(a)*extent,r*1.5+rand(.35,1.45)*r,z+sin(a)*extent],.46*r,[lime, jade, fir][i%3])
      })
      for(let i=0;i<count;i++) {
        const u=(i-(count-1)/2)*.91*r, height=h-(i%2 ? .03 : .6)*r
        rod([x,1.36*r,z],[x+u,height,z-.08],.064*r,fir)
        leaf([x+u*.58,height*.68,z],[x+u+.67*r,height*.96,z-.26],.3*r,jade)
        petals(x+u,height,z+.07,.66*r,[milk,second,pop][i%3])
      }
    }
  function can() {
    // An enamel watering can, complete with bail and rose.
    pot(-.3,.04,1.73,.79,1.23,second,.72)
    pot(-.3,1.27,1.73,.59,.04,ink)
    rod([.19,.28,1.73],[1.68,1.55,1.73],.2,second,.11)
    rod([1.62,1.53,1.73],[1.95,1.85,1.73],.12,gold,.34)
    for (let i=0;i<10;i++) {
      const p=a => [-1-.6*sin(a),.73+.58*cos(a),1.73]
      rod(p(i*PI/10),p((i+1)*PI/10),.094,second)
    }
  }

  function pots() {
    plant(-.98,-1.04,1.28,4.91,colour,3)
    plant(2.35,-.28,.91,3.23,oak,1)
    can()
  }

  function greenhouse() {
    const [x0,x1,z0,z1,wall,roof] = [-2.75,2.45,-2.45,-.05,2.55,4.5], mid = (z0+z1)/2
    plank((x0+x1)/2,.35,mid,x1-x0,.7,z1-z0,colour)
    plank((x0+x1)/2,.74,mid,x1-x0+.2,.14,z1-z0+.2,milk)
    plank((x0+x1)/2,1.65,z0,x1-x0,1.8,.07,paper)
    // The front half of the roof is open, so that the seedlings can be seen.
    const n = faces.length
    plank(0,0,0,x1-x0,hypot(roof-wall,mid-z0),.07,paper)
    const tilt = Math.atan2(mid-z0,roof-wall)
    settle(n,([u,v,k]) => [(x0+x1)/2+u,(roof+wall)/2+v*cos(tilt)-k*sin(tilt),(mid+z0)/2+v*sin(tilt)+k*cos(tilt)])
    for(let i=0;i<5;i++) {
      const x = x0+(x1-x0)*i/4
      for(const z of [z0,z1]) {
        rod([x,.7,z],[x,wall,z],.085,milk,.085,6)
        rod([x,wall,z],[x,roof,mid],.085,milk,.085,6)
      }
    }
    for(const [y,z] of [[wall,z0],[wall,z1],[roof,mid]]) rod([x0-.12,y,z],[x1+.12,y,z],.12,second,.12,6)
    for(const x of [x0,x1]) rod([x,wall,z0],[x,wall,z1],.085,milk,.085,6)
    for(let i=0;i<4;i++) {
      const x = x0+.72+i*1.26, h = rand(1.75,3.1)
      pot(x,.8,-.85,.36,.5,oak,.46,12)
      rod([x,1.2,-.85],[x,h,-.85],.07,fir,.07,6)
      for(let j=0;j<4;j++) leaf([x,1.35+j*(h-1.3)*.25,-.85],[x+(j%2?-.62:.62),1.75+j*(h-1.3)*.25,-.65],.22,j%2?lime:jade)
      petals(x,h+.1,-.8,.42,[pop,second,milk][i%3],6)
    }
    can()
    plant(2.7,1.35,.62,2.3,pop,1)
  }

  function tree() {
    rod([-.75,0,-1],[-.6,2.5,-1],.5,oak,.31)
    for(const [x,y,z] of [[-1.75,3.3,-.8],[.5,3.4,-.9],[-.5,3.9,-1.3]]) rod([-.63,2,-1],[x,y,z],.24,oak,.12)
    const crown = [[-1.95,3.35,-.95,1.12],[-.6,4.15,-1.2,1.45],[.72,3.4,-.95,1.15],[-.6,3.15,-.35,1.05]]
    crown.forEach(([x,y,z,r],i) => bead(x,y,z,r,r*.86,r,[jade,lime,fir,jade][i],12))
    for(let i=0;i<13;i++) {
      const [x,y,z,r] = crown[i%4], a = rand(-1.2,1.2), b = rand(-.35,.85)
      petals(x+r*sin(a)*cos(b),y+r*.86*sin(b),z+r*cos(a)*cos(b)+.05,.34,[milk,second,pop][i%3],6)
    }
    // A birdhouse on a pole, and a bed of tulips.
    rod([2.75,0,-.5],[2.75,2.2,-.5],.11,oak)
    plank(2.75,2.65,-.5,1.06,1.1,1,colour)
    cut([[-.86,0],[0,.75],[.86,0]],2.75,3.2,-.5,second,1.3)
    rod([2.75,2.72,.0],[2.75,2.72,.06],.25,ink)
    rod([2.75,2.32,0],[2.75,2.32,.35],.06,milk)
    plank(.35,.22,1.85,4.7,.42,1.35,oak)
    plank(.35,.43,1.85,4.35,.06,1.05,0x552d22)
    for(let i=0;i<7;i++) {
      const x = -1.55+i*.64, z = 1.65+(i%2)*.42, h = rand(1.15,1.75)
      rod([x,.4,z],[x,h,z],.06,fir,.06,6)
      leaf([x,.45,z],[x+(i%2?.32:-.32),h*.85,z+.1],.15,jade)
      pot(x,h-.12,z,.13,.42,[pop,second,colour][i%3],.27,7)
    }
  }

  function synth() {
    // Synth, twin monitor stacks and VU lamps.
    for(const s of [-1,1]) {
      const x = s*2.7
      plank(x,1.72,-1.43,1.72,3.44,1.6,ink)
      plank(x,1.72,-.61,1.54,3.24,.09,colour)
      for(const [y,r] of [[1.05,.69],[2.58,.46]]) {
        rod([x,y,-.55],[x,y,-.42],r,milk,r,18)
        rod([x,y,-.42],[x,y,-.27],r*.9,ink,r*.85,18)
        bead(x,y,-.26,r*.37,r*.37,.16,pop,11)
      }
      rod([s*1.89,.02,.69],[-s*1.23,1.38,.69],.094,ink)
      rod([s*1.89,.02,1.64],[-s*1.23,1.38,1.64],.094,ink)
    }
    plank(0,1.7,-1.66,3.7,3.34,.57,ink)
    for(let i=0;i<8;i++) {
      const bars = Math.floor(rand(2,7))
      for(let j=0;j<bars;j++) plank((i-3.5)*.406,1.61+.28*j,-1.34,.29,.19,.09,j<3?colour:j<5?pop:second)
    }
    plank(0,1.49,1.09,5.02,.37,2.4,colour)
    plank(0,1.75,.41,4.97,.16,.95,ink)
    for(let i=0;i<13;i++) {
      const x = (i-6)*.33
      plank(x,1.76,1.62,.31,.16,1.47,milk)
      if (![2,6,9,12].includes(i)) plank(x+.16,1.93,1.37,.19,.23,.94,ink)
      if (i<4) pot(x,1.78,.44,.12,.19,i===1?pop:second)
      else plank(x,1.855,.42,.13,.06,.36,paper)
    }
    for (let i=0;i<6;i++) plank((i-2.5)*.47,.08,2.96,.28,.11,.21,i%2?pop:colour)
  }

  function drums() {
    const lean = rand(-.12,.12)
    // The big drum faces the front. Everything else stands around it.
    rod([0,1.5,-.95],[0,1.5,.55],1.42,colour,1.42,28)
    for(const z of [-.92,.5]) rod([0,1.5,z],[0,1.5,z+.13],1.55,milk,1.55,28)
    rod([0,1.5,.62],[0,1.5,.67],1.36,paper,1.36,28)
    star(0,1.5,.74,.82,pop)
    for(const s of [-1,1]) {
      rod([s*.35,2.6,-.5],[s*.75,3.2,-.5],.09,ink)
      const n = faces.length
      pot(0,-.4,0,.74,.78,second,.74,20)
      pot(0,.36,0,.8,.1,milk,.8,20)
      pot(0,-.44,0,.8,.1,milk,.8,20)
      settle(n,([x,y,z]) => [s*.86+x-s*y*.12,3.35+y*.96-z*.24,-.45+z*.96+y*.24])
      // Cymbals at two heights make the outline.
      const x = s*2.45, h = s<0 ? 4.35 : 3.75
      rod([x,0,-1.35],[x,h,-1.35],.07,ink)
      for(let i=0;i<3;i++) rod([x,.55,-1.35],[x+.55*sin(i*2.1),0,-1.35+.55*cos(i*2.1)],.06,ink,.06,6)
      const k = faces.length
      pot(0,0,0,1.18,.06,gold,1.12,24)
      pot(0,.05,0,.32,.14,gold,.12)
      settle(k,([u,v,z]) => [x+u,h+v-s*u*(.16+lean)+z*-.12,-1.35+z])
    }
    for(const [x,z,r,y,h,t] of [[-2.15,.75,.86,1.15,.5,milk],[2.15,.6,.98,.55,1.4,colour]]) {
      for(let i=0;i<3;i++) rod([x+r*.8*sin(i*2.1+.5),0,z+r*.8*cos(i*2.1+.5)],[x+r*.8*sin(i*2.1+.5),y+.2,z+r*.8*cos(i*2.1+.5)],.06,ink,.06,6)
      pot(x,y,z,r,h,t,r,22)
      pot(x,y+h-.04,z,r*1.07,.12,second,r*1.07,22)
      pot(x,y+h+.07,z,r*.98,.02,paper,r*.98,22)
    }
    for(const s of [-1,1]) rod([-2.15+s*.5,1.8,1.35],[-2.15-s*.35,1.85,.1],.07,honey)
  }

  function guitar() {
    const n = faces.length
    const shape = k => list(40,a => {
      const r = k*(1.35+.42*cos(2*a)-.15*cos(a)-.22*cos(4*a))
      return [r*sin(a)*1.14,r*cos(a)]
    })
    cut(shape(1.06),0,1.75,0,milk,.5)
    cut(shape(1),0,1.75,.02,colour,.56)
    rod([0,2.02,.3],[0,2.02,.34],.48,ink,.48,22)
    plank(0,.95,.35,1.05,.2,.12,ink)
    plank(0,4.1,.16,.44,2.9,.3,oak)
    for(let i=0;i<6;i++) plank(0,3.1+i*.4,.33,.44,.05,.03,milk)
    plank(0,5.75,.12,.72,.85,.26,second)
    for(const s of [-1,1]) for(let i=0;i<3;i++) bead(s*.46,5.45+i*.28,.12,.13,.1,.1,gold,6)
    for(let i=-1;i<=1;i++) rod([i*.12,.95,.43],[i*.12,5.5,.38],.02,milk,.02,4)
    const lean = rand(.06,.16)
    settle(n,([x,y,z]) => [-1.15+x*cos(lean)-y*sin(lean)*.6,.12+y*.84,-.55+z-y*.07])
    for(const s of [-1,1]) rod([-1.15+s*.75,.02,.35],[-1.2,1.1,-.95],.1,ink)
    // The amplifier and a microphone.
    plank(1.85,1.28,-.9,2.5,2.5,1.5,ink)
    plank(1.85,1.02,-.12,2.15,1.7,.08,second)
    for(let i=0;i<5;i++) plank(1.85,.4+i*.32,-.05,2.05,.08,.06,milk)
    plank(1.85,2.2,-.12,2.15,.4,.08,milk)
    for(let i=0;i<5;i++) rod([1.1+i*.37,2.2,-.08],[1.1+i*.37,2.2,.06],.11,i%2?pop:colour)
    plank(1.85,2.68,-.9,.95,.16,.28,oak)
    pot(1.15,0,1.75,.62,.14,ink)
    rod([1.15,.1,1.75],[1.15,2.35,1.75],.07,milk)
    rod([1.15,2.35,1.75],[.95,2.75,1.8],.16,ink,.22)
    bead(.9,2.88,1.82,.32,.34,.32,gold)
  }

  const sprite = seed%2 ? ['0110110','1111111','1111111','0111110','0011100','0001000'] : ['0100010','0011100','0111110','1101011','1111111','0100010']
  const pixels = (x,y,z,size,split) => sprite.forEach((row,j)=>[...row].forEach((v,i)=>{
    if(v==='1') plank(x+(i-3)*size,y-j*size,z,size-.002,size-.004,.084,j<split?pop:second)
  }))

  function handheld() {
    const x = -.7, n = faces.length
    plank(0,2.6,0,3.5,4.9,.95,colour)
    plank(0,2.6,0,3.7,4.5,.75,colour)
    plank(0,3.65,.49,2.95,2.3,.08,ink)
    plank(0,3.68,.55,2.45,1.85,.06,paper)
    pixels(0,4.28,.6,.25,3)
    for(const [w,h] of [[1.05,.36],[.36,1.05]]) plank(-.92,1.63,.52,w,h,.2,ink)
    for(const [u,v] of [[.62,1.4],[1.2,1.85]]) rod([u,v,.45],[u,v,.66],.29,u<1?pop:second,.27,14)
    for(let i=0;i<3;i++) plank(.72+i*.27,.6,.5,.12,.5,.06,ink,-.4)
    for(const s of [-1,1]) plank(-.25+s*.28,.62,.5,.4,.14,.08,milk,.35)
    const lean = rand(-.05,.07)
    settle(n,([u,v,z]) => [x+u*cos(lean)-(v-.2)*sin(lean),.04+v*cos(lean)+u*sin(lean),-.75+z-v*.07])
    plank(x,.14,-.75,3.1,.28,1.7,ink)
    // Cartridges, with a label each.
    for(const [u,v,z,t] of [[2.45,.95,-.5,second],[2.75,.8,.55,pop]]) {
      plank(u,v,z,1.35,v*2-.1,.36,t)
      plank(u,v+.1,z+.2,.95,v*.95,.05,milk)
      star(u,v+.12,z+.25,.27,ink,5)
      plank(u,v*2-.2,z+.2,1,.08,.04,ink)
    }
    const flat = faces.length
    plank(0,0,0,1.5,1.35,.3,gold)
    plank(0,.1,.17,1.05,.75,.05,milk)
    const spin = rand(-.5,.5)
    settle(flat,([u,v,z]) => [.95+u*cos(spin)-v*sin(spin),.18+z,2.1-v*cos(spin)-u*sin(spin)])
  }

  function computer() {
    plank(-.3,.28,-.95,3.2,.5,2.2,ink)
    plank(-.3,2.5,-.95,4.4,3.7,2.2,milk)
    plank(-.3,2.5,-1.9,3.4,2.8,1,second)
    plank(-.3,2.68,.18,3.75,2.75,.12,ink)
    plank(-.3,2.68,.25,3.45,2.45,.06,colour)
    // Code on the screen. Its lines are as long as the seed makes them.
    for(let i=0;i<5;i++) {
      const left = -1.8+[0,.35,.7,.35,0][i], w = rand(.7,1.9), y = 3.6-i*.43
      plank(left+.17,y,.31,.22,.19,.05,pop)
      plank(left+.4+w/2,y,.31,w,.19,.05,i%2?milk:paper)
    }
    plank(-.3,.95,.18,3.9,.36,.1,paper)
    for(let i=0;i<3;i++) rod([1+i*.28,.95,.2],[1+i*.28,.95,.32],.09,[jam,gold,lime][i])
    rod([-1.3,4.35,-1],[-2.1,5.25,-1.1],.05,ink)
    rod([-.7,4.35,-1],[-.1,5.4,-1.1],.05,ink)
    for(const [x,y] of [[-2.1,5.3],[-.1,5.45]]) bead(x,y,-1.1,.17,.17,.17,pop,8)
    plank(-.6,.2,2.05,4.1,.34,1.6,second)
    for(let j=0;j<3;j++) for(let i=0;i<9;i++) plank(-2.36+i*.44,.44,1.55+j*.44,.35,.16,.34,(i+j)%7===0?pop:milk)
    bead(2.45,.2,2,.46,.3,.64,milk,14)
    plank(2.45,.46,1.72,.07,.1,.45,ink)
    rod([2.45,.15,1.4],[1.9,.12,.4],.05,ink)
    for(let i=0;i<3;i++) {
      plank(2.75,.35+i*.42,-.55,1.25,.34,1.35,[pop,colour,ink][i],0)
      plank(2.75,.35+i*.42,.15,.7,.16,.05,milk)
    }
  }

  function cabinet() {
    plank(-.4,1.01,-.64,3.47,2,2.75,colour)
    plank(-.4,2.93,-1.13,3.46,2.88,1.73,ink)
    plank(-.4,3.2,-.25,3,2.13,.14,paper)
    plank(-.4,3.2,-.16,2.8,1.91,.12,ink)
    plank(-.4,4.72,-.6,3.72,.8,2.8,colour)
    plank(-.4,4.71,.82,3.34,.51,.08,pop)
    for(const s of [-1,1]) {
      plank(-.4+s*1.76,3.36,-.87,.2,2.63,2.31,second)
      plank(-.4+s*1.76,1.18,-.21,.2,1.97,2.93,second)
      star(-.4+s*1.23,4.72,.91,.2,ink)
    }
    pixels(-.4,3.84,-.065,.255,4)
    plank(-.4,1.91,.55,3.57,.35,1.55,ink)
    plank(-.4,.99,.78,1.13,1.13,.14,ink)
    plank(-.4,1.15,.88,.57,.17,.08,milk)
    pot(-1.45,2.08,.87,.34,.1,milk)
    rod([-1.45,2.17,.87],[-1.59,2.79,1],.094,ink)
    bead(-1.59,2.86,1,.29,.29,.29,jam,13)
    for(let i=0;i<3;i++) pot(.04+i*.42,2.08,.8,.18,.15,i%2?pop:second)
    for(let i=0;i<3;i++) {
      const x=2.36+(i%2)*.94,y=.44+Math.floor(i/2)*.88
      plank(x,y,.76,.87,.87,.87,i%2?colour:pop)
      star(x,y,1.21,.31,milk,4)
    }
    for(const [x,z] of [[-2.33,2.02],[-1.38,2.47],[1.27,2.22]]) {
      pot(x,.03,z,.41,.13,oak)
      pot(x,.16,z,.42,.07,gold)
      pot(x,.23,z,.26,.024,honey)
    }
  }

  const loaf = (x,y,z,w,tint) => {
    bead(x,y,z,w,w*.5,w*.56,tint,12)
    for(let i=-1;i<=1;i++) plank(x+i*w*.42,y+w*.46-Math.abs(i)*w*.07,z,.09,.07,w*.6,milk,.1)
  }

  function oven() {
    const x = -.5, z = -.95
    plank(x,.62,z,4.7,1.24,3.3,second)
    plank(x,1.3,z,5,.2,3.6,milk)
    bead(x,1.35,z,2.2,2.35,1.6,colour,22)
    pot(x+.95,2.9,z-.35,.5,1.75,oak,.46)
    pot(x+.95,4.6,z-.35,.66,.24,milk)
    const arch = k => [...Array.from({length:13},(_,i)=>[k*cos(i*PI/12),k*sin(i*PI/12)]),[-k,-.02],[k,-.02]]
    cut(arch(1.4),x,1.41,z+1.42,milk,.5)
    cut(arch(1.08),x,1.42,z+1.5,ink,.5)
    for(const [u,h,t] of [[-.5,.5,jam],[0,.78,gold],[.45,.55,jam]]) rod([x+u,1.42,z+1.82],[x+u+rand(-.1,.1),1.42+h,z+1.82],.21,t,0,7)
    for(let i=0;i<3;i++) rod([x-1.35+i*1.2,.55,z+1.66],[x-1.35+i*1.2,.55,z+1.8],.36,i%2?ink:oak)
    // Bread on a wooden paddle, and more of it on a board.
    plank(-1.45,.1,2.1,2.2,.14,1.6,honey)
    rod([-.4,.1,2.1],[1.5,.1,2.65],.12,honey)
    loaf(-1.5,.52,2.1,.86,0xd98a3d)
    plank(2.75,.5,.55,1.45,1,1.7,milk)
    plank(2.75,1.04,.55,1.6,.12,1.85,colour)
    loaf(2.75,1.4,.95,.62,honey)
    loaf(2.75,1.4,.05,.62,0xd98a3d)
  }

  function mixer() {
    plank(-.35,.22,-.65,4.6,.42,2.3,colour)
    plank(1.15,1.95,-.65,1.15,3.2,1.35,colour)
    rod([1.95,3.95,-.65],[-.4,3.95,-.65],.95,colour,.9,20)
    bead(1.95,3.95,-.65,.42,.95,.95,colour,18)
    bead(-.4,3.95,-.65,1.15,.9,.9,colour,18)
    rod([-1.48,3.95,-.65],[-1.7,3.95,-.65],.38,pop,.34)
    plank(.75,3.95,.28,1.6,.16,.1,milk)
    rod([1.15,2.4,.02],[1.15,2.4,.2],.22,second)
    const x = -1, z = -.65
    pot(x,.42,z,.75,.16,ink)
    pot(x,.56,z,.85,1.45,milk,1.5,28)
    pot(x,1.95,z,1.56,.14,second,1.56,28)
    bead(x,2,z,1.36,.42,1.36,[paper,milk][seed%2],18)
    rod([x,3.3,z],[x,2.75,z],.14,ink)
    for(let i=0;i<4;i++) {
      const a = i*PI/4, at = t => [x+.52*sin(t)*cos(a),2.85-.85*(1-cos(t))/2,z+.52*sin(t)*sin(a)]
      for(let j=-5;j<5;j++) rod(at(j*PI/5),at((j+1)*PI/5),.035,ink,.035,5)
    }
    // A box of eggs, a bag of flour and a rolling pin.
    plank(2.5,.2,1.35,1.85,.36,1.15,second)
    for(let i=0;i<6;i++) bead(1.92+(i%3)*.57,.56,1.07+Math.floor(i/3)*.55,.23,.33,.23,i%2?honey:milk,9)
    const roll = rand(-.22,.12)
    rod([-2.5,.36,2.1],[.35,.36,2.1+roll],.34,honey,.34,14)
    rod([-3.1,.36,2.1],[.95,.36,2.1+roll*1.3],.12,jam)
    plank(2.95,.95,-.85,1.15,1.85,.85,paper)
    plank(2.95,1.92,-.85,1.2,.16,.35,milk)
    star(2.95,.98,-.38,.35,pop)
  }

  function cake() {
    // Buttercream, sponge and strawberry jam on a turned stand.
    const x=-.65, z=-.43
    pot(x,0,z,1.61,.27,colour,1.32,26)
    pot(x,.25,z,.87,.66,colour,.48)
    pot(x,.87,z,2.29,.19,milk,2.38,36)
    pot(x,1.06,z,2.4,.14,second,2.4,36)
    for(const [i,r] of [2,1.3].entries()) {
      const y=1.2+i*1.13
      pot(x,y,z,r,1.06,honey,r,30)
      pot(x,y+.38,z,r+.016,.13,jam,r,30)
      pot(x,y+.51,z,r+.01,.19,milk,r+.01,30)
      pot(x,y+.96,z,r+.04,.22,milk,r+.06,30)
      list(i?14:20,(a,j) => {
        bead(x+cos(a)*r,y+.99,z+sin(a)*r,.18,j%3===0?.37:.23,.18,milk,6)
      })
    }
    list(6,a => {
      const u=x+.9*cos(a), v=z+.9*sin(a)
      pot(u,3.48,v,.27,.54,jam,.1,10)
      star(u,4,v,.23,fir)
    })
    for(let i=-1;i<=1;i++) {
      const y=4.23+(i===0?.25:0)
      pot(x+i*.4,3.5,z,.082,y-3.5,colour)
      bead(x+i*.4,y+.17,z,.105,.23,.105,gold)
    }
    pot(2.6,.02,.76,1,.11,milk)
    pot(2.6,.12,.76,.56,1,colour,.78)
    pot(2.6,1.12,.76,.77,.1,milk)
    pot(2.6,1.22,.76,.66,.01,0x522719)
    for(let i=0;i<8;i++) {
      const at = a => [3.19+.45*sin(a),.73+.4*cos(a),.76]
      rod(at(i*PI/8),at((i+1)*PI/8),.12,colour)
    }
    for(let i=0;i<4;i++) {
      const x=i*.89-1.82,z=2.59-(i-2)**2*.115
      for(const j of [0,1,2]) bead(x,.15+.17*j,z,.39,j===1?.11:.165,.4,j===1?milk:[pop,colour,second,jam][i])
    }
  }

  const spruce = (x,z,h) => {
    pot(x,.03,z,.14,h*.44,oak)
    for(let j=0;j<3;j++) pot(x,h*(.24+j*.2),z,h*(.29-j*.049),h*.43,[fir,jade,lime][j],0,7)
  }

  function tower() {
    const x = -.35, z = -.95, floor = 2.65
    for(const u of [-1,1]) for(const v of [-1,1]) rod([x+u*1.35,0,z+v*1.15],[x+u*.95,floor,z+v*.8],.15,oak,.15,6)
    for(const s of [-1,1]) {
      rod([x-s*1.28,.5,z+1.1],[x+s*1.02,2.2,z+.87],.08,honey,.08,6)
      rod([x-s*1.28,.5,z-1.1],[x+s*1.02,2.2,z-.87],.08,honey,.08,6)
    }
    plank(x,floor,z,3.3,.2,2.9,honey)
    plank(x,floor+.85,z-.1,2.1,1.6,1.7,colour)
    plank(x-.45,floor+.95,z+.78,.7,.7,.06,gold)
    plank(x+.5,floor+.72,z+.78,.6,1.25,.06,ink)
    for(let i=0;i<7;i++) rod([x-1.55+i*.516,floor+.1,z+1.36],[x-1.55+i*.516,floor+.68,z+1.36],.05,milk,.05,6)
    rod([x-1.6,floor+.68,z+1.36],[x+1.6,floor+.68,z+1.36],.07,milk,.07,6)
    const n = faces.length
    pot(0,0,0,1.95,1.15,second,0,4)
    settle(n,([u,v,k]) => [x+(u-k)*.74,floor+1.62+v,z+(u+k)*.66])
    // A ladder up to the deck, and a flag on the roof.
    for(const s of [-1,1]) rod([x+.5+s*.27,0,z+2.25],[x+.5+s*.27,floor,z+1.45],.06,ink,.06,6)
    for(let i=1;i<7;i++) rod([x+.2,i*.39,z+2.25-i*.118],[x+.8,i*.39,z+2.25-i*.118],.045,ink,.045,6)
    rod([x,floor+2.6,z],[x,floor+3.3,z],.04,ink)
    cut([[0,-.2],[0,.2],[.6,0]],x,floor+3.08,z,pop)
    for(const [u,v,h] of [[-3.15,-.5,3.3],[-2.75,1.15,2.15],[2.6,-1.05,3.65],[3.15,.3,2.45]]) spruce(u,v,h+rand(-.2,.2))
    for(let i=0;i<7;i++) bead(1.55+.62*cos(i*.9),.12,1.95+.5*sin(i*.9),.2,.15,.18,i%2?ink:milk,7)
    for(const [u,h,t] of [[-.17,.75,jam],[.16,.62,gold],[0,1.05,pop]]) rod([1.55+u,.1,1.95],[1.55+u*.5,h,1.95],.22,t,0,7)
    rod([-1.95,.2,2.35],[-.65,.2,2.6],.2,oak)
  }

  function balloon() {
    const x = rand(-.45,.1), z = -.45
    for(const [u,v,r,h,tint] of [[-2.45,-1.35,1.45,2.35,ink],[2.35,-1.45,1.6,2.75,colour],[.2,-2.3,1.35,1.75,fir]]) {
      pot(u,.01,v,r,h*.66,tint,r*.34,7)
      pot(u,.01+.66*h,v,r*.34,h*.34,milk,0,7)
    }
    globe(x,1.95,z,1.82,3.65,[colour,milk,pop,milk])
    pot(x,1.85,z,.5,.14,ink,.5,16)
    plank(x,.98,z,1.02,.75,.95,honey)
    plank(x,1.36,z,1.16,.12,1.08,oak)
    plank(x,.62,z,1.1,.1,1.02,oak)
    for(const u of [-1,1]) for(const v of [-1,1]) {
      rod([x+u*.46,1.36,z+v*.42],[x+u*.36,1.95,z+v*.34],.035,ink,.035,5)
      rod([x+u*.46,.7,z+v*.42],[x+u*1.5,.05,z+v*1.25],.03,ink,.03,5)
      pot(x+u*1.5,.02,z+v*1.25,.12,.2,pop)
      bead(x+u*.62,.95,z+v*.3,.16,.22,.16,second,7)
    }
    for(const [u,v,h] of [[-3.2,.35,2.05],[3.1,.5,2.3],[2.5,1.4,1.5]]) spruce(u,v,h+rand(-.15,.2))
    for(let i=0;i<5;i++) bead(-1.9+.6*i,.083,2.25+.35*sin(i*1.4),.28,.081,.2,i%2?milk:oak,8)
  }

  function tent() {
    // Paper peaks, a pitched tent, a trail and spruce silhouettes.
    for(const [x,z,r,h,tint] of [[-1.42,-1.49,2.4,5.08,ink],[1.16,-1.47,1.93,3.83,colour]]) {
      pot(x,.01,z,r,h*.68,tint,r*.32,7)
      pot(x,.01+.68*h,z,r*.32,h*.32,milk,0,7)
    }
    for(const [x,z,h] of [[-3.27,.13,2.94],[-2.65,1.4,2.17],[2.65,-.49,3.34],[3.3,.49,2.21]]) spruce(x,z,h)
    cut([[-1.69,-1.11],[0,1.11],[1.69,-1.11]],.14,1.13,.77,pop,2.3)
    cut([[-1.24,-.96],[0,.96],[1.24,-.96]],.14,.99,1.95,milk,.08)
    cut([[-.91,-.76],[0,.76],[.91,-.76]],.14,.79,2.04,ink,.1)
    rod([.14,2.16,.83],[.14,3.43,.83],.04,ink)
    cut([[-.32,-.32],[-.32,.32],[.79,0]],.5,3.12,.83,second)
    for(let i=0;i<4;i++) bead(-.09+.43*i,.083,2.4+.31*i,.28,.081,.17,oak,8)
    pot(2.42,0,1.25,.12,1.64,oak)
    plank(2.39,1.4,1.39,1.04,.43,.15,milk)
    plank(2.35,1.4,1.48,.57,.11,.08,ink)
    cut([[-.12,.18],[-.12,-.18],[.15,0]],2.63,1.4,1.48,ink)
  }

  const start = faces.length, scene = sceneOf(design)[0]
  ;({
    easel,lamp,books, pots,greenhouse,tree, synth,drums,guitar,
    cake,oven,mixer, cabinet,handheld,computer, tent,tower,balloon,
  })[scene]()
  // Half of the sets are built the other way round, except where it would be wrong:
  // piano keys, lines of code and the buttons of a console.
  if(!['synth','computer','handheld'].includes(scene) && dice(seed ^ 0x2f1b)() < .5) settle(start,([x,y,z]) => [-x,y,z])
  // A pair of cut-outs, attached at the back corners of the card.
  accents.forEach((accent,i) => {
    const sign = i===0 ? -1 : 1
    const x = sign*rand(2.65,3.2), y = rand(3.68,4.35), z = -2.05
    const tint = i===0 ? pop : second
    if(accent === 'flags') {
      rod([x,0,z],[x,y+.39,z],.05,ink)
      cut([[-.28,-.35],[-.28,.35],[.59,0]].map(([u,v])=>[u*sign,v]),x+.32*sign,y,z,tint)
    } else if (accent === 'stones') {
      let height = 0
      for(let j=0;j<4;j++) {
        const r = .69-.1*j
        bead(x,height+r*.55,z,r,r*.57,r,[ink,colour,milk,pop][j],8)
        height+=r*1.03
      }
    } else if (accent === 'leaves') {
      rod([x,0,z],[x,y,z],.05,fir)
      for(let j=0;j<5;j++) leaf([x,1.43+j*.48,z],[x+(j%2?-.74:.74),2.04+j*.48,z],.27,j%2?lime:jade)
    } else if (accent === 'notes') {
      for(let j=0;j<2;j++) {
        const a=x+j*.68
        bead(a-.19,y-.6+.12*j,z,.29,.2,.13,tint)
        plank(a,y+.12*j,z,.13,1.21,.16,tint)
      }
      plank(x+.34,y+.57,z,.8,.29,.17,tint,.16)
    } else if(accent === 'stars') {
      star(x,y,z,.69,tint)
      star(x+sign*.71,y+.74,z,.27,milk,4)
    } else if(accent === 'prints') {
      plank(x,y,z,1.14,1.34,.1,milk,-.22)
      plank(x,y+.08,z+.07,.91,.94,.06,tint,-.22)
      star(x,y+.13,z+.16,.39,colour,4)
    } else if(accent === 'rings') {
      const ring = circle(.52)
      ring.forEach(([u,v],j) => {
        const [r,s] = ring[(j+1)%ring.length]
        rod([x+u,y+v,z],[x+r,y+s,z],.098,tint)
      })
    } else if(accent === 'tiles') {
      for(let j=0;j<3;j++) plank(x+(j-1)*.52,y+(j%2)*.49,z,.64,.64,.13,j%2?milk:tint,.785)
    }
  })
  return faces
}
