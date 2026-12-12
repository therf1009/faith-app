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
const milk = 0xfff6df, oak = 0xb45f2d, honey = 0xffc172, gold = 0xffc029
const fir = 0x15594d, lime = 0xbae83a, jade = 0x37b482, jam = 0xfb334f
const { sin, cos, PI, hypot } = Math
const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i * PI * 2 / n, i))
const circle = (r, n = 20) => list(n, a => [r * cos(a), r * sin(a)])
const plus = (p, off) => p.map((x, i) => x + off[i])
const cross = ([x,y,z], [a,b,c]) => [y*c-z*b, z*a-x*c, x*b-y*a]
const unit = v => v.map(x => x / hypot(...v))

export function sculpt({ seed, motif, palette, landform, accents }) {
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

  function studio() {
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

  function garden() {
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
    plant(-.98,-1.04,1.28,4.91,colour,3)
    plant(2.35,-.28,.91,3.23,oak,1)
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

function stage() {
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

  function arcade() {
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
    const sprite = seed%2 ? ['0110110','1111111','1111111','0111110','0011100','0001000'] : ['0100010','0011100','0111110','1101011','1111111','0100010']
    sprite.forEach((row,j)=>[...row].forEach((v,i)=>{
      if(v==='1') plank(-.4+(i-3)*.255,3.84-j*.255,-.065,.253,.251,.084,j<4?pop:second)
    }))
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

  function kitchen() {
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

function trail() {
    // Paper peaks, a pitched tent, a trail and spruce silhouettes.
    for(const [x,z,r,h,tint] of [[-1.42,-1.49,2.4,5.08,ink],[1.16,-1.47,1.93,3.83,colour]]) {
      pot(x,.01,z,r,h*.68,tint,r*.32,7)
      pot(x,.01+.68*h,z,r*.32,h*.32,milk,0,7)
    }
    for(const [x,z,h] of [[-3.27,.13,2.94],[-2.65,1.4,2.17],[2.65,-.49,3.34],[3.3,.49,2.21]]) {
      pot(x,.03,z,.14,h*.44,oak)
      for(let j=0;j<3;j++) pot(x,h*(.24+j*.2),z,h*(.29-j*.049),h*.43,[fir,jade,lime][j],0,7)
    }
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

  ;({ studio,garden,stage,arcade,kitchen,trail })[motif]()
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
